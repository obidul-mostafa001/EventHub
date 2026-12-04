import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { verifyAccessToken } from '../utils/crypto.ts';
import { AppError } from '../utils/response.ts';

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  department: string;
  batch: string;
  clubName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: 'PARTICIPANT' | 'ORGANIZER' | 'SUPERUSER';
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  emailVerified: boolean;
  remindersEnabled: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

async function resolveUserFromAuthHeader(req: Request): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token.');
  }

  const [dbUser] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      mobile: users.mobile,
      department: users.department,
      batch: users.batch,
      clubName: users.clubName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      role: users.role,
      accountStatus: users.accountStatus,
      emailVerified: users.emailVerified,
      remindersEnabled: users.remindersEnabled,
    })
    .from(users)
    .where(eq(users.id, payload.sub))
    .limit(1);

  if (!dbUser) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
  }

  return dbUser;
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const user = await resolveUserFromAuthHeader(req);
    if (user && user.accountStatus === 'ACTIVE') {
      req.user = user;
    }
    next();
  } catch {
    next();
  }
}

export async function authenticateUser(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const user = await resolveUserFromAuthHeader(req);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireActiveAccount(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
  }
  if (req.user.accountStatus !== 'ACTIVE') {
    return next(
      new AppError(
        403,
        'ACCOUNT_SUSPENDED',
        'Your account is currently suspended. Contact an administrator.',
      ),
    );
  }
  next();
}

export function requireParticipant(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  requireActiveAccount(req, res, (err) => {
    if (err) return next(err);
    if (!req.user || !['PARTICIPANT', 'ORGANIZER', 'SUPERUSER'].includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Participant privileges required.'));
    }
    next();
  });
}

export function requireOrganizer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  requireActiveAccount(req, res, (err) => {
    if (err) return next(err);
    if (!req.user || req.user.role !== 'ORGANIZER') {
      return next(
        new AppError(
          403,
          'FORBIDDEN',
          'Only approved Organizer accounts can perform this action.',
        ),
      );
    }
    next();
  });
}

export function requireSuperuser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  requireActiveAccount(req, res, (err) => {
    if (err) return next(err);
    if (!req.user || req.user.role !== 'SUPERUSER') {
      return next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action.',
        ),
      );
    }
    next();
  });
}

export function requireOrganizerOrSuperuser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  requireActiveAccount(req, res, (err) => {
    if (err) return next(err);
    if (!req.user || (req.user.role !== 'ORGANIZER' && req.user.role !== 'SUPERUSER')) {
      return next(
        new AppError(403, 'FORBIDDEN', 'Organizer or Superuser privileges required.'),
      );
    }
    next();
  });
}
