import { and, desc, eq, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  categories,
  checkIns,
  events,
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
import { createNotification, notifySuperusers } from '../utils/audit.ts';
import {
  assertVenueAvailableForEvent,
  getPlatformSettings,
  slugify,
} from '../utils/domain.ts';
import { AppError, sendSuccess } from '../utils/response.ts';
import { hydrateEvents } from './public.routes.ts';

const router = Router();
router.use(authenticateUser, requireOrganizerOrSuperuser);

const agendaItemSchema = z.object({
  time: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  speaker: z.string().trim().min(1).max(160),
});

const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(180),
  shortDescription: z.string().trim().min(10, 'Short description is required').max(400),
  fullDescription: z.string().trim().min(10, 'Full description is required').max(5000),
  categoryId: z.string().uuid('Valid category is required'),
  venueId: z.string().uuid('Valid venue is required'),
  coverImage: z.string().trim().min(1).max(1000),
  startAt: z.string().datetime('Valid start date/time is required'),
  endAt: z.string().datetime('Valid end date/time is required'),
  registrationDeadline: z.string().datetime().optional(),
  capacity: z.coerce.number().int().min(1).max(5000),
  isFree: z.boolean().optional().default(true),
  asDraft: z.boolean().optional().default(false),
  agenda: z.array(agendaItemSchema).optional().default([]),
  speakers: z
    .array(z.object({ name: z.string().trim().min(1), role: z.string().trim().min(1) }))
    .optional()
    .default([]),
});

router.get('/dashboard', async (req: AuthenticatedRequest, res, next) => {
  try {
    const organizerId = req.user!.id;
    const myEventRows = await db
      .select()
      .from(events)
      .where(eq(events.organizerId, organizerId))
      .orderBy(desc(events.createdAt));

    const hydrated = await hydrateEvents(myEventRows);
    const totalEvents = hydrated.length;
    const publishedEvents = hydrated.filter((e) => e.rawStatus === 'PUBLISHED').length;
    const pendingEvents = hydrated.filter((e) => e.rawStatus === 'PENDING_APPROVAL').length;
    const draftEvents = hydrated.filter((e) => e.rawStatus === 'DRAFT').length;
    const totalRegistrations = hydrated.reduce((sum, e) => sum + e.booked, 0);
    const totalCapacity = hydrated.reduce((sum, e) => sum + e.capacity, 0);
    const seatUtilization =
      totalCapacity > 0 ? Math.min(100, Math.round((totalRegistrations / totalCapacity) * 100)) : 0;

    const myEventIds = myEventRows.map((e) => e.id);
    let totalCheckedIn = 0;
    let participantRows: Array<{
      id: string;
      name: string;
      email: string;
      department: string;
      batch: string;
      eventId: string;
      eventTitle: string;
      passId: string;
      checkInStatus: 'Checked In' | 'Registered';
    }> = [];

    if (myEventIds.length > 0) {
      const regRows = await db
        .select({
          reg: registrations,
          usr: {
            fullName: users.fullName,
            email: users.email,
            department: users.department,
            batch: users.batch,
          },
          ev: {
            id: events.id,
            title: events.title,
            organizerId: events.organizerId,
          },
        })
        .from(registrations)
        .innerJoin(users, eq(registrations.userId, users.id))
        .innerJoin(events, eq(registrations.eventId, events.id))
        .where(
          and(
            eq(events.organizerId, organizerId),
            or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
          ),
        )
        .orderBy(desc(registrations.registeredAt));

      totalCheckedIn = regRows.filter((r) => r.reg.status === 'CHECKED_IN').length;
      participantRows = regRows.map((r) => ({
        id: r.reg.id,
        name: r.usr.fullName,
        email: r.usr.email,
        department: r.usr.department,
        batch: r.usr.batch,
        eventId: r.ev.id,
        eventTitle: r.ev.title,
        passId: r.reg.passCode,
        checkInStatus: r.reg.status === 'CHECKED_IN' ? 'Checked In' : 'Registered',
      }));
    }

    // Build registration trend buckets over last 4 weeks from real registrations
    const now = Date.now();
    const weekBuckets = [0, 0, 0, 0];
    const regDates = await db
      .select({ registeredAt: registrations.registeredAt })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .where(eq(events.organizerId, organizerId));

    for (const r of regDates) {
      const ageDays = Math.floor((now - r.registeredAt.getTime()) / (1000 * 60 * 60 * 24));
      if (ageDays < 7) weekBuckets[3] += 1;
      else if (ageDays < 14) weekBuckets[2] += 1;
      else if (ageDays < 21) weekBuckets[1] += 1;
      else weekBuckets[0] += 1;
    }

    const myVenues = await db
      .select()
      .from(venues)
      .where(eq(venues.createdBy, organizerId))
      .orderBy(desc(venues.createdAt));

    return sendSuccess(res, 'Organizer dashboard loaded.', {
      stats: {
        totalEvents,
        publishedEvents,
        pendingEvents,
        draftEvents,
        totalRegistrations,
        totalCheckedIn,
        seatUtilization,
        attendanceRate:
          totalRegistrations > 0
            ? Math.round((totalCheckedIn / totalRegistrations) * 100)
            : 0,
      },
      trends: [
        { label: 'W1', count: weekBuckets[0] },
        { label: 'W2', count: weekBuckets[1] },
        { label: 'W3', count: weekBuckets[2] },
        { label: 'W4', count: weekBuckets[3] },
      ],
      events: hydrated,
      participants: participantRows,
      submittedVenues: myVenues,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events', async (req: AuthenticatedRequest, res, next) => {
  try {
    const rows = await db
      .select()
      .from(events)
      .where(eq(events.organizerId, req.user!.id))
      .orderBy(desc(events.createdAt));
    const hydrated = await hydrateEvents(rows);
    return sendSuccess(res, 'Organizer events loaded.', { events: hydrated });
  } catch (err) {
    next(err);
  }
});

router.post('/events', validateBody(createEventSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const organizerId = req.user!.id;
    const startAt = new Date(req.body.startAt);
    const endAt = new Date(req.body.endAt);
    const registrationDeadline = req.body.registrationDeadline
      ? new Date(req.body.registrationDeadline)
      : startAt;

    const [cat] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, req.body.categoryId))
      .limit(1);
    if (!cat || !cat.active) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected category is invalid or inactive.');
    }

    await assertVenueAvailableForEvent({
      venueId: req.body.venueId,
      startAt,
      endAt,
      registrationDeadline,
      capacity: req.body.capacity,
    });

    const settings = await getPlatformSettings();
    const status = req.body.asDraft
      ? 'DRAFT'
      : req.user!.role === 'SUPERUSER'
        ? 'PUBLISHED'
        : settings.requireAdminApproval
          ? 'PENDING_APPROVAL'
          : 'PUBLISHED';

    const uniqueSlug = `${slugify(req.body.title) || 'event'}-${Date.now().toString(36)}`;

    const [created] = await db
      .insert(events)
      .values({
        slug: uniqueSlug,
        title: req.body.title,
        shortDescription: req.body.shortDescription,
        fullDescription: req.body.fullDescription,
        categoryId: req.body.categoryId,
        organizerId, // Strictly derived from authenticated user
        venueId: req.body.venueId,
        coverImage: req.body.coverImage,
        startAt,
        endAt,
        registrationDeadline,
        capacity: req.body.capacity,
        isFree: req.body.isFree,
        status,
        agenda: req.body.agenda,
        speakers: req.body.speakers,
      })
      .returning();

    if (status === 'PENDING_APPROVAL') {
      await notifySuperusers({
        title: 'Event awaiting approval',
        message: `"${created.title}" was submitted by ${req.user!.fullName} and awaits review.`,
        type: 'EVENT_MODERATION',
        relatedEventId: created.id,
      });
    } else if (status === 'PUBLISHED') {
      await createNotification({
        userId: organizerId,
        title: 'Event published',
        message: `Your event "${created.title}" is now live.`,
        type: 'EVENT_MODERATION',
        relatedEventId: created.id,
      });
    }

    const [hydrated] = await hydrateEvents([created]);
    return sendSuccess(
      res,
      status === 'DRAFT'
        ? 'Event saved as draft.'
        : status === 'PENDING_APPROVAL'
          ? 'Event submitted for Superuser approval.'
          : 'Event published successfully.',
      { event: hydrated },
      201,
    );
  } catch (err) {
    next(err);
  }
});

const updateEventSchema = createEventSchema.partial();

router.patch(
  '/events/:id',
  validateBody(updateEventSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [existing] = await db.select().from(events).where(eq(events.id, id)).limit(1);
      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (existing.organizerId !== req.user!.id) {
        throw new AppError(
          403,
          'FORBIDDEN',
          'You can only edit events that you created.',
        );
      }
      if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
        throw new AppError(
          400,
          'EVENT_LOCKED',
          `Cannot modify an event with status ${existing.status}.`,
        );
      }

      const startAt = req.body.startAt ? new Date(req.body.startAt) : existing.startAt;
      const endAt = req.body.endAt ? new Date(req.body.endAt) : existing.endAt;
      const registrationDeadline = req.body.registrationDeadline
        ? new Date(req.body.registrationDeadline)
        : existing.registrationDeadline;
      const venueId = req.body.venueId ?? existing.venueId;
      const capacity = req.body.capacity ?? existing.capacity;

      await assertVenueAvailableForEvent({
        venueId,
        startAt,
        endAt,
        registrationDeadline,
        capacity,
        excludeEventId: id,
      });

      const [updated] = await db
        .update(events)
        .set({
          ...(req.body.title !== undefined ? { title: req.body.title } : {}),
          ...(req.body.shortDescription !== undefined
            ? { shortDescription: req.body.shortDescription }
            : {}),
          ...(req.body.fullDescription !== undefined
            ? { fullDescription: req.body.fullDescription }
            : {}),
          ...(req.body.categoryId !== undefined ? { categoryId: req.body.categoryId } : {}),
          venueId,
          ...(req.body.coverImage !== undefined ? { coverImage: req.body.coverImage } : {}),
          startAt,
          endAt,
          registrationDeadline,
          capacity,
          ...(req.body.isFree !== undefined ? { isFree: req.body.isFree } : {}),
          ...(req.body.agenda !== undefined ? { agenda: req.body.agenda } : {}),
          ...(req.body.speakers !== undefined ? { speakers: req.body.speakers } : {}),
          updatedAt: new Date(),
        })
        .where(eq(events.id, id))
        .returning();

      const [hydrated] = await hydrateEvents([updated]);
      return sendSuccess(res, 'Event updated successfully.', { event: hydrated });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/events/:id/submit', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only submit your own events.');
    }
    if (existing.status !== 'DRAFT' && existing.status !== 'REJECTED') {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Only DRAFT or REJECTED events can be submitted (current status: ${existing.status}).`,
      );
    }

    await assertVenueAvailableForEvent({
      venueId: existing.venueId,
      startAt: existing.startAt,
      endAt: existing.endAt,
      registrationDeadline: existing.registrationDeadline,
      capacity: existing.capacity,
      excludeEventId: id,
    });

    const settings = await getPlatformSettings();
    const nextStatus =
      req.user!.role === 'SUPERUSER' || !settings.requireAdminApproval
        ? 'PUBLISHED'
        : 'PENDING_APPROVAL';

    const [updated] = await db
      .update(events)
      .set({
        status: nextStatus,
        rejectionReason: null,
        updatedAt: new Date(),
      })
      .where(eq(events.id, id))
      .returning();

    if (nextStatus === 'PENDING_APPROVAL') {
      await notifySuperusers({
        title: 'Event submitted for approval',
        message: `"${updated.title}" was submitted by ${req.user!.fullName}.`,
        type: 'EVENT_MODERATION',
        relatedEventId: updated.id,
      });
    }

    const [hydrated] = await hydrateEvents([updated]);
    return sendSuccess(
      res,
      nextStatus === 'PENDING_APPROVAL'
        ? 'Event submitted for Superuser approval.'
        : 'Event published.',
      { event: hydrated },
    );
  } catch (err) {
    next(err);
  }
});

router.delete('/events/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete your own events.');
    }
    if (!['DRAFT', 'REJECTED', 'PENDING_APPROVAL'].includes(existing.status)) {
      throw new AppError(
        400,
        'EVENT_CANNOT_BE_DELETED',
        'Published events cannot be deleted directly by organizers.',
      );
    }

    const regCount = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, id),
          or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
        ),
      );

    if (Number(regCount[0]?.count ?? 0) > 0) {
      throw new AppError(
        409,
        'HAS_ACTIVE_REGISTRATIONS',
        'Cannot delete an event with active registrations.',
      );
    }

    await db.delete(events).where(eq(events.id, id));
    return sendSuccess(res, 'Event deleted.', { id });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/participants', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (ev.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only view participants of your own events.');
    }

    const rows = await db
      .select({
        reg: registrations,
        usr: {
          fullName: users.fullName,
          email: users.email,
          department: users.department,
          batch: users.batch,
        },
      })
      .from(registrations)
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(
        and(
          eq(registrations.eventId, id),
          or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
        ),
      )
      .orderBy(desc(registrations.registeredAt));

    return sendSuccess(res, 'Event participants loaded.', {
      participants: rows.map((r) => ({
        id: r.reg.id,
        name: r.usr.fullName,
        email: r.usr.email,
        department: r.usr.department,
        batch: r.usr.batch,
        eventId: ev.id,
        eventTitle: ev.title,
        passId: r.reg.passCode,
        checkInStatus: r.reg.status === 'CHECKED_IN' ? 'Checked In' : 'Registered',
        registeredAt: r.reg.registeredAt,
        checkedInAt: r.reg.checkedInAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/participants/export', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (ev.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only export rosters for your own events.');
    }

    const rows = await db
      .select({
        reg: registrations,
        usr: {
          fullName: users.fullName,
          email: users.email,
          department: users.department,
          batch: users.batch,
        },
      })
      .from(registrations)
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(
        and(
          eq(registrations.eventId, id),
          or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
        ),
      );

    const headers = ['Participant', 'Email', 'Department', 'Batch', 'Event', 'Pass ID', 'Status'];
    const csvRows = rows.map((r) => [
      r.usr.fullName,
      r.usr.email,
      r.usr.department,
      r.usr.batch,
      ev.title,
      r.reg.passCode,
      r.reg.status === 'CHECKED_IN' ? 'Checked In' : 'Registered',
    ]);

    const csv = [headers, ...csvRows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${slugify(ev.title) || 'event'}-participants.csv"`,
    );
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/analytics', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (ev.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only view analytics for your own events.');
    }

    const regs = await db
      .select()
      .from(registrations)
      .where(eq(registrations.eventId, id));

    const active = regs.filter((r) => r.status === 'ACTIVE').length;
    const checkedIn = regs.filter((r) => r.status === 'CHECKED_IN').length;
    const cancelled = regs.filter((r) => r.status === 'CANCELLED').length;
    const booked = active + checkedIn;

    return sendSuccess(res, 'Event analytics loaded.', {
      analytics: {
        eventId: ev.id,
        title: ev.title,
        capacity: ev.capacity,
        booked,
        active,
        checkedIn,
        cancelled,
        seatUtilization: ev.capacity > 0 ? Math.round((booked / ev.capacity) * 100) : 0,
        attendanceRate: booked > 0 ? Math.round((checkedIn / booked) * 100) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/checkins', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (ev.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only view check-ins for your own events.');
    }

    const rows = await db
      .select({
        checkIn: checkIns,
        participant: {
          fullName: users.fullName,
          email: users.email,
          department: users.department,
        },
        passCode: registrations.passCode,
      })
      .from(checkIns)
      .innerJoin(users, eq(checkIns.participantId, users.id))
      .innerJoin(registrations, eq(checkIns.registrationId, registrations.id))
      .where(eq(checkIns.eventId, id))
      .orderBy(desc(checkIns.checkedInAt));

    return sendSuccess(res, 'Event check-ins loaded.', { checkIns: rows });
  } catch (err) {
    next(err);
  }
});

// Organizer Venue Submissions
const organizerVenueSchema = z.object({
  name: z.string().trim().min(2, 'Venue name is required').max(140),
  location: z.string().trim().min(2, 'Location is required').max(140),
  zone: z.string().trim().min(2, 'Building or zone is required').max(100),
  capacity: z.coerce.number().int().min(10).max(5000),
  description: z.string().trim().min(10, 'Description is required').max(1000),
  features: z.array(z.string().trim().min(1)).optional().default([]),
  image: z.string().trim().min(1).max(1000),
});

router.get('/venues', async (req: AuthenticatedRequest, res, next) => {
  try {
    const [submittedVenues, activeVenues] = await Promise.all([
      db
        .select()
        .from(venues)
        .where(eq(venues.createdBy, req.user!.id))
        .orderBy(desc(venues.createdAt)),
      db.select().from(venues).where(eq(venues.status, 'ACTIVE')).orderBy(venues.name),
    ]);

    return sendSuccess(res, 'Organizer venues loaded.', {
      submittedVenues,
      activeVenues,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/venues', validateBody(organizerVenueSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const isSuperuser = req.user!.role === 'SUPERUSER';
    const venueStatus = isSuperuser ? 'ACTIVE' : 'PENDING_APPROVAL';

    const [created] = await db
      .insert(venues)
      .values({
        name: req.body.name,
        location: req.body.location,
        zone: req.body.zone,
        capacity: req.body.capacity,
        description: req.body.description,
        features: req.body.features.length > 0 ? req.body.features : [`${req.body.capacity} seats`],
        image: req.body.image,
        status: venueStatus,
        createdBy: req.user!.id,
      })
      .returning();

    if (!isSuperuser) {
      await notifySuperusers({
        title: 'New venue proposal submitted',
        message: `${req.user!.fullName} submitted "${created.name}" (${created.capacity} seats) for Superuser approval.`,
        type: 'VENUE_MODERATION',
      });
    }

    return sendSuccess(
      res,
      isSuperuser
        ? 'Venue created and activated.'
        : 'Venue proposal submitted for Superuser approval.',
      { venue: created },
      201,
    );
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/venues/:id',
  validateBody(organizerVenueSchema.partial()),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
      if (!existing) {
        throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
      }
      if (existing.createdBy !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only edit your own venue submissions.');
      }
      if (existing.status !== 'PENDING_APPROVAL' && existing.status !== 'REJECTED') {
        throw new AppError(
          400,
          'VENUE_LOCKED',
          'Approved or active venues can only be edited by a Superuser.',
        );
      }

      const [updated] = await db
        .update(venues)
        .set({
          ...(req.body.name !== undefined ? { name: req.body.name } : {}),
          ...(req.body.location !== undefined ? { location: req.body.location } : {}),
          ...(req.body.zone !== undefined ? { zone: req.body.zone } : {}),
          ...(req.body.capacity !== undefined ? { capacity: req.body.capacity } : {}),
          ...(req.body.description !== undefined ? { description: req.body.description } : {}),
          ...(req.body.features !== undefined ? { features: req.body.features } : {}),
          ...(req.body.image !== undefined ? { image: req.body.image } : {}),
          updatedAt: new Date(),
        })
        .where(eq(venues.id, id))
        .returning();

      return sendSuccess(res, 'Pending venue submission updated.', { venue: updated });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/venues/:id/submit', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }
    if (existing.createdBy !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only submit your own venue proposals.');
    }
    if (existing.status !== 'REJECTED' && existing.status !== 'PENDING_APPROVAL') {
      throw new AppError(400, 'INVALID_VENUE_STATUS', 'Venue is already active or inactive.');
    }

    const [updated] = await db
      .update(venues)
      .set({
        status: 'PENDING_APPROVAL',
        rejectionReason: null,
        updatedAt: new Date(),
      })
      .where(eq(venues.id, id))
      .returning();

    return sendSuccess(res, 'Venue proposal submitted for review.', { venue: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/venues/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }
    if (existing.createdBy !== req.user!.id) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You cannot withdraw another organizer’s venue submission.',
      );
    }
    if (existing.status !== 'PENDING_APPROVAL' && existing.status !== 'REJECTED') {
      throw new AppError(
        400,
        'VENUE_CANNOT_WITHDRAW',
        'Only pending or rejected venue submissions can be withdrawn.',
      );
    }

    await db.delete(venues).where(eq(venues.id, id));
    return sendSuccess(res, 'Pending venue submission withdrawn.', { id });
  } catch (err) {
    next(err);
  }
});

export default router;
