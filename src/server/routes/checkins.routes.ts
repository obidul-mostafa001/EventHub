import { desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  checkIns,
  events,
  registrationHistory,
  registrations,
  users,
  venues,
} from '../../db/schema.ts';
import {
  authenticateUser,
  requireOrganizerOrSuperuser,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createNotification } from '../utils/audit.ts';
import { parseQrInput, safeEqualHex, sha256Hex } from '../utils/crypto.ts';
import { AppError, sendSuccess } from '../utils/response.ts';

const router = Router();
router.use(authenticateUser, requireOrganizerOrSuperuser);

const verifyPassSchema = z.object({
  qrPayload: z.string().trim().min(6, 'QR pass payload or token is required'),
});

async function lookupAndEvaluatePass(
  rawInput: string,
  actor: NonNullable<AuthenticatedRequest['user']>,
) {
  const parsed = parseQrInput(rawInput);
  if (!parsed.token) {
    return {
      status: 'INVALID' as const,
      valid: false,
      message: 'Malformed QR pass token.',
    };
  }

  const submittedHash = sha256Hex(parsed.token);
  const rows = await db
    .select({
      reg: registrations,
      ev: events,
      ven: venues,
      participant: {
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        department: users.department,
        batch: users.batch,
      },
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .innerJoin(venues, eq(events.venueId, venues.id))
    .innerJoin(users, eq(registrations.userId, users.id))
    .where(
      parsed.passCode
        ? eq(registrations.passCode, parsed.passCode)
        : eq(registrations.qrTokenHash, submittedHash),
    )
    .limit(1);

  const match = rows[0];
  if (!match) {
    return {
      status: 'INVALID' as const,
      valid: false,
      message: 'Invalid QR pass. No matching registration found.',
    };
  }

  // Enforce ownership BEFORE leaking registration details
  if (actor.role !== 'SUPERUSER' && match.ev.organizerId !== actor.id) {
    return {
      status: 'UNAUTHORIZED' as const,
      valid: false,
      message: 'You are not authorized to verify passes for this event.',
    };
  }

  if (!safeEqualHex(submittedHash, match.reg.qrTokenHash)) {
    return {
      status: 'INVALID' as const,
      valid: false,
      message: 'QR pass signature is invalid or has been rotated.',
    };
  }

  if (match.reg.status === 'CANCELLED') {
    return {
      status: 'CANCELLED' as const,
      valid: false,
      message: `Pass ${match.reg.passCode} was cancelled and cannot be checked in.`,
      passCode: match.reg.passCode,
    };
  }

  if (match.reg.status === 'CHECKED_IN') {
    return {
      status: 'ALREADY_CHECKED_IN' as const,
      valid: false,
      message: `Pass ${match.reg.passCode} was already checked in.`,
      passCode: match.reg.passCode,
      checkedInAt: match.reg.checkedInAt,
      participant: match.participant,
      eventTitle: match.ev.title,
    };
  }

  return {
    status: 'VALID' as const,
    valid: true,
    message: `Valid Pass · ${match.participant.fullName} (${match.ev.title})`,
    registrationId: match.reg.id,
    passCode: match.reg.passCode,
    eventId: match.ev.id,
    eventTitle: match.ev.title,
    venue: match.ven.name,
    participant: match.participant,
  };
}

router.post(
  '/checkins/verify',
  validateBody(verifyPassSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const evaluation = await lookupAndEvaluatePass(req.body.qrPayload, req.user!);
      if (evaluation.status === 'UNAUTHORIZED') {
        throw new AppError(403, 'UNAUTHORIZED', evaluation.message);
      }
      return sendSuccess(res, evaluation.message, evaluation);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/checkins/confirm',
  validateBody(verifyPassSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const actor = req.user!;
      const evaluation = await lookupAndEvaluatePass(req.body.qrPayload, actor);

      if (evaluation.status === 'UNAUTHORIZED') {
        throw new AppError(403, 'UNAUTHORIZED', evaluation.message);
      }
      if (!evaluation.valid || !evaluation.registrationId) {
        return sendSuccess(res, evaluation.message, evaluation, evaluation.status === 'ALREADY_CHECKED_IN' ? 409 : 400);
      }

      const registrationId = evaluation.registrationId;
      const now = new Date();

      const txResult = await db.transaction(async (tx) => {
        const lockedRows = await tx
          .select()
          .from(registrations)
          .where(eq(registrations.id, registrationId))
          .for('update');

        const reg = lockedRows[0];
        if (!reg) {
          throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration not found.');
        }

        if (reg.status === 'CHECKED_IN') {
          return {
            status: 'ALREADY_CHECKED_IN' as const,
            valid: false,
            message: `Pass ${reg.passCode} was already checked in.`,
            passCode: reg.passCode,
          };
        }

        if (reg.status === 'CANCELLED') {
          return {
            status: 'CANCELLED' as const,
            valid: false,
            message: `Pass ${reg.passCode} has been cancelled.`,
            passCode: reg.passCode,
          };
        }

        await tx.insert(checkIns).values({
          registrationId: reg.id,
          eventId: reg.eventId,
          participantId: reg.userId,
          checkedInBy: actor.id,
          checkedInAt: now,
        });

        await tx
          .update(registrations)
          .set({
            status: 'CHECKED_IN',
            checkedInAt: now,
            checkedInBy: actor.id,
            updatedAt: now,
          })
          .where(eq(registrations.id, reg.id));

        await tx.insert(registrationHistory).values({
          registrationId: reg.id,
          previousStatus: 'ACTIVE',
          newStatus: 'CHECKED_IN',
          changedBy: actor.id,
          reason: 'QR pass verified and checked in at venue',
        });

        return {
          status: 'VALID' as const,
          valid: true,
          checkedIn: true,
          message: `Checked in ${evaluation.participant.fullName} (${reg.passCode})`,
          passCode: reg.passCode,
          participant: evaluation.participant,
          eventId: evaluation.eventId,
          eventTitle: evaluation.eventTitle,
          checkedInAt: now,
        };
      });

      if (txResult.status === 'ALREADY_CHECKED_IN') {
        return sendSuccess(res, txResult.message, txResult, 409);
      }
      if (txResult.status === 'CANCELLED') {
        return sendSuccess(res, txResult.message, txResult, 400);
      }

      await createNotification({
        userId: evaluation.participant.id,
        title: 'Checked in at event',
        message: `You have been checked in for "${evaluation.eventTitle}". Enjoy the session!`,
        type: 'CHECKIN',
        relatedEventId: evaluation.eventId,
      });

      return sendSuccess(res, txResult.message, txResult);
    } catch (err) {
      next(err);
    }
  },
);

router.get('/events/:eventId/checkins', async (req: AuthenticatedRequest, res, next) => {
  try {
    const eventId = String(req.params.eventId);
    const [ev] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'SUPERUSER' && ev.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You are not authorized to view check-ins for this event.');
    }

    const rows = await db
      .select({
        checkIn: checkIns,
        participant: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          department: users.department,
        },
        passCode: registrations.passCode,
      })
      .from(checkIns)
      .innerJoin(users, eq(checkIns.participantId, users.id))
      .innerJoin(registrations, eq(checkIns.registrationId, registrations.id))
      .where(eq(checkIns.eventId, eventId))
      .orderBy(desc(checkIns.checkedInAt));

    return sendSuccess(res, 'Check-ins loaded.', { checkIns: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
