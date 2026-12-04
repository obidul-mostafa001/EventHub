import { and, desc, eq, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  events,
  notifications,
  organizerRequests,
  registrationHistory,
  registrations,
  savedEvents,
  users,
  venues,
} from '../../db/schema.ts';
import {
  authenticateUser,
  requireActiveAccount,
  requireParticipant,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createNotification, notifySuperusers } from '../utils/audit.ts';
import {
  buildQrPayload,
  deriveQrToken,
  generateOpaqueToken,
  generatePassCode,
  sha256Hex,
} from '../utils/crypto.ts';
import {
  formatEventDisplayFields,
  getPlatformSettings,
  sanitizeUser,
} from '../utils/domain.ts';
import { AppError, sendSuccess } from '../utils/response.ts';
import { hydrateEvents } from './public.routes.ts';

const router = Router();

// Register for an event (transactional with row lock to prevent overbooking)
router.post(
  '/events/:eventId/register',
  authenticateUser,
  requireParticipant,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.user!.id;
      const eventId = String(req.params.eventId);

      const result = await db.transaction(async (tx) => {
        // Lock the event row to prevent concurrent overbooking
        const lockedRows = await tx
          .select()
          .from(events)
          .where(eq(events.id, eventId))
          .for('update');

        const ev = lockedRows[0];
        if (!ev) {
          throw new AppError(404, 'EVENT_NOT_FOUND', 'Event does not exist.');
        }

        if (ev.status !== 'PUBLISHED') {
          throw new AppError(
            400,
            'EVENT_NOT_PUBLISHED',
            'Registrations are only open for published events.',
          );
        }

        const now = new Date();
        if (ev.startAt <= now) {
          throw new AppError(
            400,
            'EVENT_ALREADY_STARTED',
            'Registration is closed because this event has already started.',
          );
        }

        if (ev.registrationDeadline < now) {
          throw new AppError(
            400,
            'DEADLINE_PASSED',
            'The registration deadline for this event has passed.',
          );
        }

        const existingRegRows = await tx
          .select()
          .from(registrations)
          .where(and(eq(registrations.eventId, eventId), eq(registrations.userId, userId)))
          .limit(1);

        const existingReg = existingRegRows[0];
        if (
          existingReg &&
          (existingReg.status === 'ACTIVE' || existingReg.status === 'CHECKED_IN')
        ) {
          throw new AppError(
            409,
            'ALREADY_REGISTERED',
            'You already have an active registration for this event.',
          );
        }

        const countResult = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(registrations)
          .where(
            and(
              eq(registrations.eventId, eventId),
              or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
            ),
          );

        const bookedCount = Number(countResult[0]?.count ?? 0);
        if (bookedCount >= ev.capacity) {
          throw new AppError(409, 'EVENT_FULL', 'This event has reached full capacity.');
        }

        const passCode = generatePassCode();
        const qrSalt = generateOpaqueToken(12);

        if (existingReg && existingReg.status === 'CANCELLED') {
          // Re-register on the existing unique (eventId, userId) row
          const rawToken = deriveQrToken(existingReg.id, passCode, qrSalt);
          const qrTokenHash = sha256Hex(rawToken);

          const [updated] = await tx
            .update(registrations)
            .set({
              passCode,
              qrSalt,
              qrTokenHash,
              status: 'ACTIVE',
              registeredAt: now,
              cancelledAt: null,
              checkedInAt: null,
              checkedInBy: null,
              updatedAt: now,
            })
            .where(eq(registrations.id, existingReg.id))
            .returning();

          await tx.insert(registrationHistory).values({
            registrationId: updated.id,
            previousStatus: 'CANCELLED',
            newStatus: 'ACTIVE',
            changedBy: userId,
            reason: 'Participant re-registered',
          });

          return {
            registration: updated,
            event: ev,
            qrPayload: buildQrPayload(passCode, rawToken),
          };
        }

        // Insert new registration row, then derive token using its UUID
        const tempTokenHash = sha256Hex(generateOpaqueToken(16));
        const [inserted] = await tx
          .insert(registrations)
          .values({
            eventId,
            userId,
            passCode,
            qrSalt,
            qrTokenHash: tempTokenHash,
            status: 'ACTIVE',
            registeredAt: now,
          })
          .returning();

        const rawToken = deriveQrToken(inserted.id, passCode, qrSalt);
        const finalHash = sha256Hex(rawToken);

        const [finalReg] = await tx
          .update(registrations)
          .set({ qrTokenHash: finalHash })
          .where(eq(registrations.id, inserted.id))
          .returning();

        await tx.insert(registrationHistory).values({
          registrationId: finalReg.id,
          previousStatus: null,
          newStatus: 'ACTIVE',
          changedBy: userId,
          reason: 'Initial event registration',
        });

        return {
          registration: finalReg,
          event: ev,
          qrPayload: buildQrPayload(passCode, rawToken),
        };
      });

      await createNotification({
        userId,
        title: 'Registration confirmed',
        message: `Your pass ${result.registration.passCode} is confirmed for "${result.event.title}".`,
        type: 'BOOKING',
        relatedEventId: eventId,
        sendEmail: true,
      });

      return sendSuccess(
        res,
        `Registered for ${result.event.title}.`,
        {
          booking: {
            id: result.registration.id,
            passId: result.registration.passCode,
            passCode: result.registration.passCode,
            qrPayload: result.qrPayload,
            eventId: result.event.id,
            eventTitle: result.event.title,
            status: 'Active',
            checkedIn: false,
            participantName: req.user!.fullName,
          },
        },
        201,
      );
    } catch (err) {
      next(err);
    }
  },
);

async function getHydratedUserBookings(userId: string) {
  const rows = await db
    .select({
      reg: registrations,
      ev: events,
      ven: venues,
      usr: {
        fullName: users.fullName,
      },
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .innerJoin(venues, eq(events.venueId, venues.id))
    .innerJoin(users, eq(registrations.userId, users.id))
    .where(eq(registrations.userId, userId))
    .orderBy(desc(registrations.registeredAt));

  const now = new Date();
  return rows.map(({ reg, ev, ven, usr }) => {
    const display = formatEventDisplayFields(ev.startAt, ev.endAt, ev.registrationDeadline);
    const isCompleted =
      reg.status !== 'CANCELLED' && (ev.status === 'COMPLETED' || ev.endAt < now);
    const uiStatus: 'Active' | 'Completed' | 'Cancelled' =
      reg.status === 'CANCELLED' ? 'Cancelled' : isCompleted ? 'Completed' : 'Active';

    const qrPayload =
      reg.status === 'ACTIVE' || reg.status === 'CHECKED_IN'
        ? buildQrPayload(reg.passCode, deriveQrToken(reg.id, reg.passCode, reg.qrSalt))
        : null;

    return {
      id: reg.id,
      passId: reg.passCode,
      passCode: reg.passCode,
      qrPayload,
      eventId: ev.id,
      eventTitle: ev.title,
      schedule: `${display.dateFull} · ${ven.name}`,
      dateFull: display.dateFull,
      timeRange: display.timeRange,
      startAt: ev.startAt,
      endAt: ev.endAt,
      venue: ven.name,
      image: ev.coverImage,
      status: uiStatus,
      rawStatus: reg.status,
      checkedIn: reg.status === 'CHECKED_IN' || Boolean(reg.checkedInAt),
      checkedInAt: reg.checkedInAt,
      cancelledAt: reg.cancelledAt,
      participantName: usr.fullName,
    };
  });
}

router.get(
  '/me/dashboard',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.user!.id;
      const [bookings, savedRows, notifRows, orgReqs] = await Promise.all([
        getHydratedUserBookings(userId),
        db.select().from(savedEvents).where(eq(savedEvents.userId, userId)),
        db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, userId))
          .orderBy(desc(notifications.createdAt))
          .limit(20),
        db
          .select()
          .from(organizerRequests)
          .where(eq(organizerRequests.userId, userId))
          .orderBy(desc(organizerRequests.createdAt))
          .limit(1),
      ]);

      const activeBookings = bookings.filter((b) => b.status === 'Active');
      const completedBookings = bookings.filter((b) => b.status === 'Completed');
      const cancelledBookings = bookings.filter((b) => b.status === 'Cancelled');
      const unreadNotifications = notifRows.filter((n) => !n.isRead).length;

      return sendSuccess(res, 'Participant dashboard loaded.', {
        stats: {
          activeBookings: activeBookings.length,
          upcomingEvents: activeBookings.length,
          completedEvents: completedBookings.length,
          cancelledBookings: cancelledBookings.length,
          savedEvents: savedRows.length,
          unreadNotifications,
        },
        bookings,
        savedEventIds: savedRows.map((s) => s.eventId),
        notifications: notifRows,
        organizerRequest: orgReqs[0] ?? null,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/me/bookings',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const bookings = await getHydratedUserBookings(req.user!.id);
      return sendSuccess(res, 'Bookings loaded.', { bookings });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/bookings/:id',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [reg] = await db
        .select()
        .from(registrations)
        .where(eq(registrations.id, id))
        .limit(1);

      if (!reg) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
      }

      if (reg.userId !== req.user!.id && req.user!.role !== 'SUPERUSER') {
        throw new AppError(403, 'FORBIDDEN', 'You cannot view another user’s booking.');
      }

      const history = await db
        .select()
        .from(registrationHistory)
        .where(eq(registrationHistory.registrationId, reg.id))
        .orderBy(desc(registrationHistory.createdAt));

      const qrPayload =
        reg.status === 'ACTIVE' || reg.status === 'CHECKED_IN'
          ? buildQrPayload(reg.passCode, deriveQrToken(reg.id, reg.passCode, reg.qrSalt))
          : null;

      return sendSuccess(res, 'Booking details loaded.', {
        booking: {
          id: reg.id,
          eventId: reg.eventId,
          userId: reg.userId,
          passCode: reg.passCode,
          status: reg.status,
          registeredAt: reg.registeredAt,
          cancelledAt: reg.cancelledAt,
          checkedInAt: reg.checkedInAt,
          qrPayload,
        },
        history,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/bookings/:id/cancel',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const userId = req.user!.id;

      const [row] = await db
        .select({
          reg: registrations,
          ev: events,
        })
        .from(registrations)
        .innerJoin(events, eq(registrations.eventId, events.id))
        .where(eq(registrations.id, id))
        .limit(1);

      if (!row) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
      }

      if (row.reg.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own booking.');
      }

      if (row.reg.status === 'CANCELLED') {
        throw new AppError(400, 'ALREADY_CANCELLED', 'This booking is already cancelled.');
      }

      if (row.reg.status === 'CHECKED_IN') {
        throw new AppError(
          400,
          'ALREADY_CHECKED_IN',
          'Cannot cancel a booking that has already been checked in.',
        );
      }

      const settings = await getPlatformSettings();
      if (settings.allow24hCancellation) {
        const msUntilStart = row.ev.startAt.getTime() - Date.now();
        if (msUntilStart < 24 * 60 * 60 * 1000) {
          throw new AppError(
            400,
            'CANCELLATION_WINDOW_CLOSED',
            'Bookings cannot be cancelled within 24 hours of event start.',
          );
        }
      }

      const now = new Date();
      await db.transaction(async (tx) => {
        await tx
          .update(registrations)
          .set({
            status: 'CANCELLED',
            cancelledAt: now,
            updatedAt: now,
          })
          .where(eq(registrations.id, id));

        await tx.insert(registrationHistory).values({
          registrationId: id,
          previousStatus: row.reg.status,
          newStatus: 'CANCELLED',
          changedBy: userId,
          reason: 'Cancelled by participant',
        });
      });

      await createNotification({
        userId,
        title: 'Booking cancelled',
        message: `Your registration for "${row.ev.title}" has been cancelled.`,
        type: 'BOOKING',
        relatedEventId: row.ev.id,
        sendEmail: true,
      });

      return sendSuccess(res, 'Booking cancelled successfully.', { bookingId: id });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/bookings/:id/pass',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [row] = await db
        .select({
          reg: registrations,
          ev: events,
          ven: venues,
          usr: { fullName: users.fullName },
        })
        .from(registrations)
        .innerJoin(events, eq(registrations.eventId, events.id))
        .innerJoin(venues, eq(events.venueId, venues.id))
        .innerJoin(users, eq(registrations.userId, users.id))
        .where(eq(registrations.id, id))
        .limit(1);

      if (!row) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
      }

      if (row.reg.userId !== req.user!.id && req.user!.role !== 'SUPERUSER') {
        throw new AppError(403, 'FORBIDDEN', 'You do not have access to this pass.');
      }

      if (row.reg.status === 'CANCELLED') {
        throw new AppError(400, 'PASS_CANCELLED', 'Cancelled bookings do not have an active pass.');
      }

      const rawToken = deriveQrToken(row.reg.id, row.reg.passCode, row.reg.qrSalt);
      const qrPayload = buildQrPayload(row.reg.passCode, rawToken);
      const display = formatEventDisplayFields(
        row.ev.startAt,
        row.ev.endAt,
        row.ev.registrationDeadline,
      );

      return sendSuccess(res, 'QR pass loaded.', {
        pass: {
          bookingId: row.reg.id,
          passCode: row.reg.passCode,
          status: row.reg.status,
          qrPayload,
          eventId: row.ev.id,
          eventTitle: row.ev.title,
          schedule: `${display.dateFull} · ${display.timeRange}`,
          venue: row.ven.name,
          participantName: row.usr.fullName,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/bookings/:id/pass/rotate',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [reg] = await db
        .select()
        .from(registrations)
        .where(eq(registrations.id, id))
        .limit(1);

      if (!reg) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
      }
      if (reg.userId !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only rotate your own QR pass.');
      }
      if (reg.status !== 'ACTIVE') {
        throw new AppError(
          400,
          'PASS_NOT_ROTATABLE',
          'Only active unused registrations can rotate QR tokens.',
        );
      }

      const newSalt = generateOpaqueToken(12);
      const newToken = deriveQrToken(reg.id, reg.passCode, newSalt);
      const newHash = sha256Hex(newToken);

      await db
        .update(registrations)
        .set({ qrSalt: newSalt, qrTokenHash: newHash, updatedAt: new Date() })
        .where(eq(registrations.id, id));

      return sendSuccess(res, 'QR pass token rotated. Previous token revoked.', {
        passCode: reg.passCode,
        qrPayload: buildQrPayload(reg.passCode, newToken),
      });
    } catch (err) {
      next(err);
    }
  },
);

// Saved Events
router.get(
  '/me/saved-events',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const rows = await db
        .select({ ev: events })
        .from(savedEvents)
        .innerJoin(events, eq(savedEvents.eventId, events.id))
        .where(eq(savedEvents.userId, req.user!.id))
        .orderBy(desc(savedEvents.createdAt));

      const hydrated = await hydrateEvents(rows.map((r) => r.ev));
      return sendSuccess(res, 'Saved events loaded.', {
        events: hydrated,
        eventIds: hydrated.map((e) => e.id),
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/me/saved-events/:eventId',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const eventId = String(req.params.eventId);
      const [ev] = await db.select({ id: events.id }).from(events).where(eq(events.id, eventId)).limit(1);
      if (!ev) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }

      await db
        .insert(savedEvents)
        .values({ userId: req.user!.id, eventId })
        .onConflictDoNothing();

      return sendSuccess(res, 'Event saved.', { eventId });
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/me/saved-events/:eventId',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const eventId = String(req.params.eventId);
      await db
        .delete(savedEvents)
        .where(and(eq(savedEvents.userId, req.user!.id), eq(savedEvents.eventId, eventId)));
      return sendSuccess(res, 'Removed from saved events.', { eventId });
    } catch (err) {
      next(err);
    }
  },
);

// Notifications
router.get(
  '/me/notifications',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const list = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, req.user!.id))
        .orderBy(desc(notifications.createdAt));
      return sendSuccess(res, 'Notifications loaded.', { notifications: list });
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  '/me/notifications/read-all',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, req.user!.id));
      return sendSuccess(res, 'All notifications marked as read.', {});
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  '/me/notifications/:id/read',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [notif] = await db
        .select()
        .from(notifications)
        .where(eq(notifications.id, id))
        .limit(1);

      if (!notif || notif.userId !== req.user!.id) {
        throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
      }

      await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
      return sendSuccess(res, 'Notification marked as read.', { id });
    } catch (err) {
      next(err);
    }
  },
);

// Profile
router.get(
  '/me/profile',
  authenticateUser,
  requireActiveAccount,
  (req: AuthenticatedRequest, res) => {
    return sendSuccess(res, 'Profile loaded.', { profile: req.user });
  },
);

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  mobile: z.string().trim().min(5).max(40).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  batch: z.string().trim().min(1).max(40).optional(),
  clubName: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  remindersEnabled: z.boolean().optional(),
});

router.patch(
  '/me/profile',
  authenticateUser,
  requireActiveAccount,
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const [updated] = await db
        .update(users)
        .set({
          ...(req.body.fullName !== undefined ? { fullName: req.body.fullName } : {}),
          ...(req.body.mobile !== undefined ? { mobile: req.body.mobile } : {}),
          ...(req.body.department !== undefined ? { department: req.body.department } : {}),
          ...(req.body.batch !== undefined ? { batch: req.body.batch } : {}),
          ...(req.body.clubName !== undefined ? { clubName: req.body.clubName } : {}),
          ...(req.body.bio !== undefined ? { bio: req.body.bio } : {}),
          ...(req.body.avatarUrl !== undefined ? { avatarUrl: req.body.avatarUrl } : {}),
          ...(req.body.remindersEnabled !== undefined
            ? { remindersEnabled: req.body.remindersEnabled }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.id, req.user!.id))
        .returning();

      return sendSuccess(res, 'Profile updated successfully.', {
        profile: sanitizeUser(updated),
      });
    } catch (err) {
      next(err);
    }
  },
);

// Organizer Application (for Participants)
router.get(
  '/me/organizer-request',
  authenticateUser,
  requireActiveAccount,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const list = await db
        .select()
        .from(organizerRequests)
        .where(eq(organizerRequests.userId, req.user!.id))
        .orderBy(desc(organizerRequests.createdAt));

      return sendSuccess(res, 'Organizer request status loaded.', {
        request: list[0] ?? null,
        history: list,
      });
    } catch (err) {
      next(err);
    }
  },
);

const organizerRequestSchema = z.object({
  clubName: z.string().trim().min(2, 'Club or department name is required').max(120),
  reason: z.string().trim().min(5, 'Please provide a brief reason').max(600),
});

router.post(
  '/me/organizer-request',
  authenticateUser,
  requireActiveAccount,
  validateBody(organizerRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      if (user.role !== 'PARTICIPANT') {
        throw new AppError(
          400,
          'ROLE_ALREADY_ELEVATED',
          `Your account already has ${user.role} privileges.`,
        );
      }

      const activePending = await db
        .select()
        .from(organizerRequests)
        .where(
          and(
            eq(organizerRequests.userId, user.id),
            eq(organizerRequests.status, 'PENDING'),
          ),
        )
        .limit(1);

      if (activePending.length > 0) {
        throw new AppError(
          409,
          'DUPLICATE_ORGANIZER_REQUEST',
          'You already have a pending organizer application under review.',
        );
      }

      const [created] = await db
        .insert(organizerRequests)
        .values({
          userId: user.id,
          clubName: req.body.clubName,
          reason: req.body.reason,
          status: 'PENDING',
        })
        .returning();

      await createNotification({
        userId: user.id,
        title: 'Organizer request submitted',
        message: `Your application for "${req.body.clubName}" is pending approval by a Superuser.`,
        type: 'ORGANIZER_REQUEST',
      });

      await notifySuperusers({
        title: 'New Organizer Application',
        message: `${user.fullName} requested Organizer privileges for "${req.body.clubName}".`,
        type: 'ADMIN_ALERT',
      });

      return sendSuccess(
        res,
        'Organizer application submitted for Superuser approval.',
        { request: created },
        201,
      );
    } catch (err) {
      next(err);
    }
  },
);

export default router;
