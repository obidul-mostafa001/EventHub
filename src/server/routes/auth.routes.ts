import { and, eq, gt, isNull } from 'drizzle-orm';
import { Router, type CookieOptions, type Request, type Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  organizerRequests,
  passwordResetTokens,
  refreshTokens,
  users,
} from '../../db/schema.ts';
import { config } from '../config.ts';
import { authenticateUser, type AuthenticatedRequest } from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { createNotification, notifySuperusers } from '../utils/audit.ts';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  signAccessToken,
  verifyPassword,
} from '../utils/crypto.ts';
import { sanitizeUser } from '../utils/domain.ts';
import { sendEmailIfConfigured } from '../utils/mailer.ts';
import { AppError, sendSuccess } from '../utils/response.ts';

const router = Router();

const REFRESH_COOKIE_NAME = 'eventhub_refresh_token';

function isSecureContext(req: Request): boolean {
  return (
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.COOKIE_SECURE === 'true'
  );
}

function setRefreshCookie(req: Request, res: Response, rawToken: string) {
  const secure = isSecureContext(req);
  const maxAgeMs = config.refreshTokenDays * 24 * 60 * 60 * 1000;

  if (secure) {
    const cookieOpts = {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api/v1/auth',
      maxAge: maxAgeMs,
      partitioned: true,
    } as CookieOptions & { partitioned?: boolean };
    res.cookie(REFRESH_COOKIE_NAME, rawToken, cookieOpts);
  } else {
    res.cookie(REFRESH_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: maxAgeMs,
    });
  }
}

function clearRefreshCookie(req: Request, res: Response) {
  const secure = isSecureContext(req);
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
}

async function issueSessionTokens(
  req: Request,
  res: Response,
  user: { id: string; email: string; role: 'PARTICIPANT' | 'ORGANIZER' | 'SUPERUSER' },
) {
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  const rawRefresh = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawRefresh);
  const expiresAt = new Date(Date.now() + config.refreshTokenDays * 24 * 60 * 60 * 1000);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  setRefreshCookie(req, res, rawRefresh);
  return accessToken;
}

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Valid email address is required').max(180),
    mobile: z.string().trim().min(5, 'Mobile number is required').max(40),
    department: z.string().trim().min(2, 'Department is required').max(120),
    batch: z.string().trim().min(1, 'Batch is required').max(40),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(8),
    wantsOrganizer: z.boolean().optional().default(false),
    clubName: z.string().trim().max(120).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

router.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const emailNormalized = req.body.email.toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (existing.length > 0) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(req.body.password);

    // Public signup ALWAYS assigns PARTICIPANT role regardless of any client input
    const [createdUser] = await db
      .insert(users)
      .values({
        fullName: req.body.fullName,
        email: emailNormalized,
        passwordHash,
        mobile: req.body.mobile,
        department: req.body.department,
        batch: req.body.batch,
        clubName: req.body.clubName || null,
        role: 'PARTICIPANT',
        accountStatus: 'ACTIVE',
      })
      .returning();

    let createdOrganizerRequest = null;
    if (req.body.wantsOrganizer) {
      const clubName = req.body.clubName?.trim() || `${req.body.department} Society`;
      const reason =
        req.body.reason?.trim() || `Organizer role application for ${clubName}`;

      const [orgReq] = await db
        .insert(organizerRequests)
        .values({
          userId: createdUser.id,
          clubName,
          reason,
          status: 'PENDING',
        })
        .returning();

      createdOrganizerRequest = orgReq;

      await createNotification({
        userId: createdUser.id,
        title: 'Organizer request submitted',
        message: `Your organizer access application for "${clubName}" is pending Superuser review. You currently have Participant access.`,
        type: 'ORGANIZER_REQUEST',
      });

      await notifySuperusers({
        title: 'New Organizer Application',
        message: `${createdUser.fullName} (${createdUser.department}) requested Organizer access for "${clubName}".`,
        type: 'ADMIN_ALERT',
      });
    } else {
      await createNotification({
        userId: createdUser.id,
        title: 'Welcome to EventHub',
        message: 'Your campus participant account is active. Browse upcoming events to reserve seats.',
        type: 'WELCOME',
      });
    }

    const accessToken = await issueSessionTokens(req, res, createdUser);

    return sendSuccess(
      res,
      req.body.wantsOrganizer
        ? 'Account created as Participant and Organizer application submitted for Superuser approval.'
        : 'Account registered successfully.',
      {
        accessToken,
        user: sanitizeUser(createdUser),
        organizerRequest: createdOrganizerRequest,
      },
      201,
    );
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const emailNormalized = req.body.email.toLowerCase();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const passwordMatches = await verifyPassword(req.body.password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (user.accountStatus !== 'ACTIVE') {
      throw new AppError(
        403,
        'ACCOUNT_SUSPENDED',
        'Your account has been suspended. Please contact a Superuser administrator.',
      );
    }

    const accessToken = await issueSessionTokens(req, res, user);

    return sendSuccess(res, 'Signed in successfully.', {
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof rawRefresh === 'string' && rawRefresh.length > 0) {
      const tokenHash = sha256Hex(rawRefresh);
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.tokenHash, tokenHash));
    }
    clearRefreshCookie(req, res);
    return sendSuccess(res, 'Signed out successfully.', {});
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof rawRefresh !== 'string' || !rawRefresh) {
      throw new AppError(401, 'REFRESH_MISSING', 'Refresh session not found.');
    }

    const tokenHash = sha256Hex(rawRefresh);
    const now = new Date();
    const [stored] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now),
        ),
      )
      .limit(1);

    if (!stored) {
      clearRefreshCookie(req, res);
      throw new AppError(401, 'REFRESH_INVALID', 'Refresh token is invalid or expired.');
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, stored.userId))
      .limit(1);

    if (!user || user.accountStatus !== 'ACTIVE') {
      clearRefreshCookie(req, res);
      throw new AppError(
        403,
        'ACCOUNT_SUSPENDED',
        'User account is unavailable or suspended.',
      );
    }

    // Rotate refresh token
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, stored.id));

    const accessToken = await issueSessionTokens(req, res, user);

    return sendSuccess(res, 'Session refreshed.', {
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
    }
    if (req.user.accountStatus !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'Your account is currently suspended.');
    }

    const latestRequest = await db
      .select()
      .from(organizerRequests)
      .where(eq(organizerRequests.userId, req.user.id))
      .limit(1);

    return sendSuccess(res, 'Authenticated user profile loaded.', {
      user: req.user,
      organizerRequest: latestRequest[0] ?? null,
    });
  } catch (err) {
    next(err);
  }
});

const forgotSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
});

router.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotSchema),
  async (req, res, next) => {
    try {
      const emailNormalized = req.body.email.toLowerCase();
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, emailNormalized))
        .limit(1);

      let emailSent = false;
      if (user && user.accountStatus === 'ACTIVE') {
        const rawReset = generateOpaqueToken(24);
        const tokenHash = sha256Hex(rawReset);
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

        await db.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash,
          expiresAt,
        });

        const baseUrl = process.env.APP_URL || process.env.CLIENT_ORIGIN || 'http://localhost:3000';
        const resetUrl = `${baseUrl}/reset-password?token=${rawReset}`;

        const mailRes = await sendEmailIfConfigured({
          to: user.email,
          subject: 'EventHub Password Reset Instructions',
          text: `Use the following reset token/link within 1 hour: ${resetUrl}\nToken: ${rawReset}`,
        });
        emailSent = mailRes.sent;
      }

      return sendSuccess(
        res,
        emailSent
          ? 'Password reset instructions were sent to your email address.'
          : 'If an active account matches that email, a password reset request has been logged. Contact an administrator if SMTP email is not configured.',
        { emailSent },
      );
    } catch (err) {
      next(err);
    }
  },
);

const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(10, 'Reset token is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

router.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      const tokenHash = sha256Hex(req.body.token);
      const now = new Date();
      const [stored] = await db
        .select()
        .from(passwordResetTokens)
        .where(
          and(
            eq(passwordResetTokens.tokenHash, tokenHash),
            isNull(passwordResetTokens.usedAt),
            gt(passwordResetTokens.expiresAt, now),
          ),
        )
        .limit(1);

      if (!stored) {
        throw new AppError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or expired.');
      }

      const passwordHash = await hashPassword(req.body.newPassword);

      await db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({ passwordHash, updatedAt: new Date() })
          .where(eq(users.id, stored.userId));

        await tx
          .update(passwordResetTokens)
          .set({ usedAt: new Date() })
          .where(eq(passwordResetTokens.id, stored.id));

        await tx
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(eq(refreshTokens.userId, stored.userId));
      });

      return sendSuccess(res, 'Password has been reset successfully. Please sign in.', {});
    } catch (err) {
      next(err);
    }
  },
);

export default router;
