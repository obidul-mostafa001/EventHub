import { and, desc, eq, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  auditLogs,
  categories,
  checkIns,
  events,
  organizerRequests,
  platformSettings,
  registrationHistory,
  registrations,
  users,
  venues,
} from '../../db/schema.ts';
import {
  authenticateUser,
  requireSuperuser,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createNotification, recordAuditLog } from '../utils/audit.ts';
import { verifyPassword } from '../utils/crypto.ts';
import {
  getPlatformSettings,
  sanitizeUser,
  slugify,
} from '../utils/domain.ts';
import { AppError, sendSuccess } from '../utils/response.ts';
import { hydrateEvents } from './public.routes.ts';

const router = Router();
router.use(authenticateUser, requireSuperuser);

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      allUsers,
      allEvents,
      allVenues,
      allRegistrations,
      allCheckIns,
      allCategories,
      pendingOrgRequests,
      recentAudit,
      settings,
    ] = await Promise.all([
      db.select().from(users),
      db.select().from(events),
      db.select().from(venues),
      db.select().from(registrations),
      db.select().from(checkIns),
      db.select().from(categories),
      db
        .select()
        .from(organizerRequests)
        .where(eq(organizerRequests.status, 'PENDING')),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(25),
      getPlatformSettings(),
    ]);

    const totalMembers = allUsers.length;
    const totalParticipants = allUsers.filter((u) => u.role === 'PARTICIPANT').length;
    const totalOrganizers = allUsers.filter((u) => u.role === 'ORGANIZER').length;
    const totalEvents = allEvents.length;
    const pendingEvents = allEvents.filter((e) => e.status === 'PENDING_APPROVAL').length;
    const publishedEvents = allEvents.filter((e) => e.status === 'PUBLISHED').length;
    const totalVenues = allVenues.length;
    const pendingVenues = allVenues.filter((v) => v.status === 'PENDING_APPROVAL').length;
    const activeBookings = allRegistrations.filter(
      (r) => r.status === 'ACTIVE' || r.status === 'CHECKED_IN',
    ).length;
    const cancelledBookings = allRegistrations.filter((r) => r.status === 'CANCELLED').length;

    // Monthly registration trends across last 4 months
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const trendMonths = [3, 2, 1, 0].map((offset) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
      return {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth(),
        label: monthNames[d.getUTCMonth()],
        count: 0,
      };
    });
    for (const r of allRegistrations) {
      const bucket = trendMonths.find(
        (m) =>
          m.year === r.registeredAt.getUTCFullYear() &&
          m.month === r.registeredAt.getUTCMonth(),
      );
      if (bucket) bucket.count += 1;
    }

    // Popular categories
    const catStats = allCategories.map((cat) => {
      const catEventIds = new Set(
        allEvents.filter((e) => e.categoryId === cat.id).map((e) => e.id),
      );
      const count = allRegistrations.filter(
        (r) => catEventIds.has(r.eventId) && r.status !== 'CANCELLED',
      ).length;
      return {
        id: cat.id,
        name: cat.name,
        registrations: count,
      };
    });
    const totalCatRegs = catStats.reduce((s, c) => s + c.registrations, 0) || 1;
    const popularCategories = catStats
      .sort((a, b) => b.registrations - a.registrations)
      .slice(0, 5)
      .map((c) => ({
        ...c,
        percentage: Math.round((c.registrations / totalCatRegs) * 100),
      }));

    // Venue utilization
    const venueUtilization = allVenues.map((v) => {
      const vEvents = allEvents.filter((e) => e.venueId === v.id);
      const vCap = vEvents.reduce((s, e) => s + e.capacity, 0);
      const vEventIds = new Set(vEvents.map((e) => e.id));
      const vRegs = allRegistrations.filter(
        (r) => vEventIds.has(r.eventId) && r.status !== 'CANCELLED',
      ).length;
      return {
        id: v.id,
        name: v.name,
        eventCount: vEvents.length,
        utilization: vCap > 0 ? Math.min(100, Math.round((vRegs / vCap) * 100)) : 0,
      };
    });

    // Organizer activity
    const organizerActivity = allUsers
      .filter((u) => u.role === 'ORGANIZER')
      .map((org) => ({
        id: org.id,
        name: org.fullName,
        clubName: org.clubName || org.department,
        eventsHosted: allEvents.filter((e) => e.organizerId === org.id).length,
      }))
      .sort((a, b) => b.eventsHosted - a.eventsHosted)
      .slice(0, 5);

    return sendSuccess(res, 'Admin dashboard loaded.', {
      stats: {
        totalMembers,
        totalParticipants,
        totalOrganizers,
        totalEvents,
        publishedEvents,
        pendingEvents,
        totalVenues,
        pendingVenues,
        activeBookings,
        cancelledBookings,
        totalCheckIns: allCheckIns.length,
        pendingOrganizerRequests: pendingOrgRequests.length,
      },
      registrationTrends: trendMonths.map((t) => ({ label: t.label, count: t.count })),
      popularCategories,
      venueUtilization,
      organizerActivity,
      recentAuditLogs: recentAudit,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

// User Management
router.get('/users', async (_req, res, next) => {
  try {
    const list = await db.select().from(users).orderBy(desc(users.createdAt));
    return sendSuccess(res, 'Users loaded.', {
      users: list.map(sanitizeUser),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!u) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }
    return sendSuccess(res, 'User loaded.', { user: sanitizeUser(u) });
  } catch (err) {
    next(err);
  }
});

const adminUpdateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  batch: z.string().trim().min(1).max(40).optional(),
  clubName: z.string().trim().max(120).nullable().optional(),
});

router.patch(
  '/users/:id',
  validateBody(adminUpdateUserSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [existing] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!existing) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
      }

      const [updated] = await db
        .update(users)
        .set({
          ...(req.body.fullName !== undefined ? { fullName: req.body.fullName } : {}),
          ...(req.body.department !== undefined ? { department: req.body.department } : {}),
          ...(req.body.batch !== undefined ? { batch: req.body.batch } : {}),
          ...(req.body.clubName !== undefined ? { clubName: req.body.clubName } : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Updated User Profile',
        resourceType: 'USER',
        resourceId: id,
        description: `Updated user ${updated.email}`,
      });

      return sendSuccess(res, 'User updated.', { user: sanitizeUser(updated) });
    } catch (err) {
      next(err);
    }
  },
);

const changeRoleSchema = z.object({
  role: z.enum(['PARTICIPANT', 'ORGANIZER', 'SUPERUSER']),
  currentPassword: z.string().optional(),
});

router.patch(
  '/users/:id/role',
  validateBody(changeRoleSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const nextRole = req.body.role;

      if (id === req.user!.id && nextRole !== 'SUPERUSER') {
        throw new AppError(
          400,
          'SELF_DEMOTION_FORBIDDEN',
          'You cannot demote your own Superuser account.',
        );
      }

      const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!target) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
      }

      // Granting SUPERUSER requires reauthentication
      if (nextRole === 'SUPERUSER' && target.role !== 'SUPERUSER') {
        if (!req.body.currentPassword) {
          throw new AppError(
            400,
            'REAUTH_REQUIRED',
            'Reauthentication password is required to grant Superuser privileges.',
          );
        }
        const [actorRow] = await db
          .select({ passwordHash: users.passwordHash })
          .from(users)
          .where(eq(users.id, req.user!.id))
          .limit(1);

        const validPass = actorRow
          ? await verifyPassword(req.body.currentPassword, actorRow.passwordHash)
          : false;
        if (!validPass) {
          throw new AppError(403, 'REAUTH_FAILED', 'Invalid Superuser password confirmation.');
        }
      }

      if (target.role === 'SUPERUSER' && nextRole !== 'SUPERUSER') {
        const activeSuperusers = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(users)
          .where(and(eq(users.role, 'SUPERUSER'), eq(users.accountStatus, 'ACTIVE')));
        if (Number(activeSuperusers[0]?.count ?? 0) <= 1) {
          throw new AppError(
            400,
            'LAST_SUPERUSER',
            'Cannot remove the last active Superuser account.',
          );
        }
      }

      const [updated] = await db
        .update(users)
        .set({ role: nextRole, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Changed User Role',
        resourceType: 'USER',
        resourceId: id,
        description: `Changed ${updated.email} role from ${target.role} to ${nextRole}`,
        metadata: { previousRole: target.role, newRole: nextRole },
      });

      await createNotification({
        userId: id,
        title: 'Account role updated',
        message: `Your EventHub role has been updated to ${nextRole}.`,
        type: 'ROLE_UPDATE',
      });

      return sendSuccess(res, `User role updated to ${nextRole}.`, {
        user: sanitizeUser(updated),
      });
    } catch (err) {
      next(err);
    }
  },
);

const changeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

router.patch(
  '/users/:id/status',
  validateBody(changeStatusSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const nextStatus = req.body.status;

      if (id === req.user!.id && nextStatus === 'SUSPENDED') {
        throw new AppError(
          400,
          'SELF_SUSPENSION_FORBIDDEN',
          'You cannot suspend your own Superuser account.',
        );
      }

      const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!target) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
      }

      if (target.role === 'SUPERUSER' && nextStatus === 'SUSPENDED') {
        const activeSuperusers = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(users)
          .where(and(eq(users.role, 'SUPERUSER'), eq(users.accountStatus, 'ACTIVE')));
        if (Number(activeSuperusers[0]?.count ?? 0) <= 1) {
          throw new AppError(
            400,
            'LAST_SUPERUSER',
            'Cannot suspend the last active Superuser account.',
          );
        }
      }

      const [updated] = await db
        .update(users)
        .set({ accountStatus: nextStatus, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: nextStatus === 'SUSPENDED' ? 'Suspended User' : 'Reactivated User',
        resourceType: 'USER',
        resourceId: id,
        description: `${nextStatus === 'SUSPENDED' ? 'Suspended' : 'Reactivated'} account ${updated.email}`,
      });

      return sendSuccess(res, `Account status set to ${nextStatus}.`, {
        user: sanitizeUser(updated),
      });
    } catch (err) {
      next(err);
    }
  },
);

// Organizer Requests
router.get('/organizer-requests', async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        req: organizerRequests,
        applicant: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          department: users.department,
          role: users.role,
        },
      })
      .from(organizerRequests)
      .innerJoin(users, eq(organizerRequests.userId, users.id))
      .orderBy(desc(organizerRequests.createdAt));

    return sendSuccess(res, 'Organizer requests loaded.', {
      requests: rows.map((r) => ({
        id: r.req.id,
        userId: r.req.userId,
        applicant: r.applicant.fullName,
        email: r.applicant.email,
        department: r.applicant.department,
        clubName: r.req.clubName,
        reason: r.req.reason,
        status: r.req.status,
        reviewNotes: r.req.reviewNotes,
        reviewedBy: r.req.reviewedBy,
        reviewedAt: r.req.reviewedAt,
        createdAt: r.req.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/organizer-requests/:id/approve', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [request] = await db
      .select()
      .from(organizerRequests)
      .where(eq(organizerRequests.id, id))
      .limit(1);

    if (!request) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Organizer request not found.');
    }
    if (request.status !== 'PENDING') {
      throw new AppError(400, 'ALREADY_REVIEWED', 'This request has already been reviewed.');
    }

    const now = new Date();
    const [applicant] = await db.transaction(async (tx) => {
      await tx
        .update(organizerRequests)
        .set({
          status: 'APPROVED',
          reviewedBy: req.user!.id,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(organizerRequests.id, id));

      return tx
        .update(users)
        .set({
          role: 'ORGANIZER',
          clubName: request.clubName,
          updatedAt: now,
        })
        .where(eq(users.id, request.userId))
        .returning();
    });

    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Approved Organizer Role',
      resourceType: 'ORGANIZER_REQUEST',
      resourceId: id,
      description: `Approved organizer access for ${applicant.fullName} (${request.clubName})`,
    });

    await createNotification({
      userId: applicant.id,
      title: 'Organizer request approved',
      message: `Your application for "${request.clubName}" was approved. You can now host events and propose venues.`,
      type: 'ORGANIZER_REQUEST',
      sendEmail: true,
    });

    return sendSuccess(res, `Approved organizer access for ${applicant.fullName}.`, {
      user: sanitizeUser(applicant),
    });
  } catch (err) {
    next(err);
  }
});

const rejectNoteSchema = z.object({
  reason: z.string().trim().max(400).optional(),
});

router.post(
  '/organizer-requests/:id/reject',
  validateBody(rejectNoteSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [request] = await db
        .select()
        .from(organizerRequests)
        .where(eq(organizerRequests.id, id))
        .limit(1);

      if (!request) {
        throw new AppError(404, 'REQUEST_NOT_FOUND', 'Organizer request not found.');
      }
      if (request.status !== 'PENDING') {
        throw new AppError(400, 'ALREADY_REVIEWED', 'This request has already been reviewed.');
      }

      const now = new Date();
      await db
        .update(organizerRequests)
        .set({
          status: 'REJECTED',
          reviewNotes: req.body.reason || 'Application declined by administrator.',
          reviewedBy: req.user!.id,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(organizerRequests.id, id));

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Rejected Organizer Role',
        resourceType: 'ORGANIZER_REQUEST',
        resourceId: id,
        description: `Rejected organizer request for ${request.clubName}`,
      });

      await createNotification({
        userId: request.userId,
        title: 'Organizer request rejected',
        message: `Your organizer application for "${request.clubName}" was not approved. You retain Participant access.`,
        type: 'ORGANIZER_REQUEST',
        sendEmail: true,
      });

      return sendSuccess(res, 'Organizer request rejected.', { id });
    } catch (err) {
      next(err);
    }
  },
);

// Event Moderation
router.get('/events', async (_req, res, next) => {
  try {
    const rows = await db.select().from(events).orderBy(desc(events.createdAt));
    const hydrated = await hydrateEvents(rows);
    return sendSuccess(res, 'All events loaded.', { events: hydrated });
  } catch (err) {
    next(err);
  }
});

router.get('/events/pending', async (_req, res, next) => {
  try {
    const rows = await db
      .select()
      .from(events)
      .where(eq(events.status, 'PENDING_APPROVAL'))
      .orderBy(events.startAt);
    const hydrated = await hydrateEvents(rows);
    return sendSuccess(res, 'Pending events loaded.', { events: hydrated });
  } catch (err) {
    next(err);
  }
});

router.post('/events/:id/approve', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!ev) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const now = new Date();
    const [updated] = await db
      .update(events)
      .set({
        status: 'PUBLISHED',
        rejectionReason: null,
        approvedBy: req.user!.id,
        approvedAt: now,
        updatedAt: now,
      })
      .where(eq(events.id, id))
      .returning();

    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Approved Event',
      resourceType: 'EVENT',
      resourceId: id,
      description: `Approved and published event "${updated.title}"`,
    });

    await createNotification({
      userId: updated.organizerId,
      title: 'Event approved and published',
      message: `Your event "${updated.title}" has been approved and is now live for campus registration.`,
      type: 'EVENT_MODERATION',
      relatedEventId: updated.id,
      sendEmail: true,
    });

    const [hydrated] = await hydrateEvents([updated]);
    return sendSuccess(res, `Approved "${updated.title}" for publication.`, {
      event: hydrated,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/events/:id/reject',
  validateBody(rejectNoteSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
      if (!ev) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }

      const [updated] = await db
        .update(events)
        .set({
          status: 'REJECTED',
          rejectionReason: req.body.reason || 'Event did not meet campus guidelines.',
          updatedAt: new Date(),
        })
        .where(eq(events.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Rejected Event',
        resourceType: 'EVENT',
        resourceId: id,
        description: `Rejected event "${updated.title}"`,
      });

      await createNotification({
        userId: updated.organizerId,
        title: 'Event proposal rejected',
        message: `"${updated.title}" was not approved: ${updated.rejectionReason}`,
        type: 'EVENT_MODERATION',
        relatedEventId: updated.id,
        sendEmail: true,
      });

      const [hydrated] = await hydrateEvents([updated]);
      return sendSuccess(res, `Rejected "${updated.title}".`, { event: hydrated });
    } catch (err) {
      next(err);
    }
  },
);

const eventStatusSchema = z.object({
  status: z.enum([
    'DRAFT',
    'PENDING_APPROVAL',
    'PUBLISHED',
    'REJECTED',
    'CANCELLED',
    'COMPLETED',
  ]),
});

router.patch(
  '/events/:id/status',
  validateBody(eventStatusSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
      if (!ev) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }

      const [updated] = await db
        .update(events)
        .set({ status: req.body.status, updatedAt: new Date() })
        .where(eq(events.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Updated Event Status',
        resourceType: 'EVENT',
        resourceId: id,
        description: `Changed "${updated.title}" status from ${ev.status} to ${req.body.status}`,
      });

      if (req.body.status === 'CANCELLED') {
        const affected = await db
          .select({ userId: registrations.userId })
          .from(registrations)
          .where(
            and(
              eq(registrations.eventId, id),
              or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')),
            ),
          );
        for (const r of affected) {
          await createNotification({
            userId: r.userId,
            title: 'Event cancelled',
            message: `"${updated.title}" has been cancelled by campus administration.`,
            type: 'EVENT_CANCELLED',
            relatedEventId: updated.id,
          });
        }
      }

      const [hydrated] = await hydrateEvents([updated]);
      return sendSuccess(res, `Event status updated to ${req.body.status}.`, {
        event: hydrated,
      });
    } catch (err) {
      next(err);
    }
  },
);

const featuredSchema = z.object({
  isFeatured: z.boolean(),
});

router.patch(
  '/events/:id/featured',
  validateBody(featuredSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [updated] = await db
        .update(events)
        .set({ isFeatured: req.body.isFeatured, updatedAt: new Date() })
        .where(eq(events.id, id))
        .returning();

      if (!updated) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }

      await recordAuditLog({
        superuserId: req.user!.id,
        action: req.body.isFeatured ? 'Featured Event' : 'Unfeatured Event',
        resourceType: 'EVENT',
        resourceId: id,
        description: `${req.body.isFeatured ? 'Featured' : 'Unfeatured'} "${updated.title}"`,
      });

      const [hydrated] = await hydrateEvents([updated]);
      return sendSuccess(res, 'Event featured status updated.', { event: hydrated });
    } catch (err) {
      next(err);
    }
  },
);

// Venue Management (Superuser)
const adminVenueSchema = z.object({
  name: z.string().trim().min(2).max(140),
  location: z.string().trim().min(2).max(140),
  zone: z.string().trim().min(2).max(100).optional(),
  capacity: z.coerce.number().int().min(10).max(5000),
  description: z.string().trim().min(5).max(1000).optional(),
  features: z.array(z.string().trim().min(1)).optional(),
  image: z.string().trim().min(1).max(1000).optional(),
  status: z.enum(['PENDING_APPROVAL', 'ACTIVE', 'REJECTED', 'INACTIVE']).optional(),
});

router.get('/venues', async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        venue: venues,
        creatorName: users.fullName,
        creatorEmail: users.email,
      })
      .from(venues)
      .leftJoin(users, eq(venues.createdBy, users.id))
      .orderBy(desc(venues.createdAt));

    return sendSuccess(res, 'All venues loaded.', {
      venues: rows.map((r) => ({
        ...r.venue,
        creatorName: r.creatorName ?? 'System',
        creatorEmail: r.creatorEmail ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/venues', validateBody(adminVenueSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const now = new Date();
    const status = req.body.status ?? 'ACTIVE';
    const [created] = await db
      .insert(venues)
      .values({
        name: req.body.name,
        location: req.body.location,
        zone: req.body.zone || req.body.location,
        capacity: req.body.capacity,
        description:
          req.body.description ||
          `${req.body.location} · Managed university venue with AV and accessible seating.`,
        features:
          req.body.features && req.body.features.length > 0
            ? req.body.features
            : [`${req.body.capacity} seats`, 'AV Equipped', 'Campus Wi-Fi'],
        image:
          req.body.image ||
          'https://lh3.googleusercontent.com/aida/ALJJyrBYJESMjg98f9M3uNwZmeKPjUn72htIPtz9TUbYBIEcPUwvPKyQHcKnLsH1T3L9nDdOHVIrmBSGfQAoWIcWmnSfo3BWRbhuyHcJoIGrcCQA4sGbxrq1uk5Sj2MetwvChKWR0DmRXlBhZSG_vdDIodCYh-bqWJRLQwczh6KtelefNhzb40CNexxMfAHXPR8WggZFO2z6T3iS0HeCU2osJiI_GDXS85HptiDrEngp0E7eh8_IxZmtJJfaYC5NBZEKDg',
        status,
        createdBy: req.user!.id,
        approvedBy: status === 'ACTIVE' ? req.user!.id : null,
        approvedAt: status === 'ACTIVE' ? now : null,
      })
      .returning();

    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Created Venue',
      resourceType: 'VENUE',
      resourceId: created.id,
      description: `Created venue "${created.name}" (${created.status})`,
    });

    return sendSuccess(res, `Added venue "${created.name}".`, { venue: created }, 201);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/venues/:id',
  validateBody(adminVenueSchema.partial()),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
      if (!existing) {
        throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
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
          ...(req.body.status !== undefined ? { status: req.body.status } : {}),
          updatedAt: new Date(),
        })
        .where(eq(venues.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Updated Venue',
        resourceType: 'VENUE',
        resourceId: id,
        description: `Updated venue "${updated.name}"`,
      });

      return sendSuccess(res, `Updated venue "${updated.name}".`, { venue: updated });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/venues/:id/approve', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }

    const now = new Date();
    const [updated] = await db
      .update(venues)
      .set({
        status: 'ACTIVE',
        rejectionReason: null,
        approvedBy: req.user!.id,
        approvedAt: now,
        updatedAt: now,
      })
      .where(eq(venues.id, id))
      .returning();

    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Approved Venue',
      resourceType: 'VENUE',
      resourceId: id,
      description: `Approved venue "${updated.name}" for campus scheduling`,
    });

    if (updated.createdBy) {
      await createNotification({
        userId: updated.createdBy,
        title: 'Venue proposal approved',
        message: `Your submitted venue "${updated.name}" is now ACTIVE and available for event scheduling.`,
        type: 'VENUE_MODERATION',
        sendEmail: true,
      });
    }

    return sendSuccess(res, `Approved venue "${updated.name}".`, { venue: updated });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/venues/:id/reject',
  validateBody(rejectNoteSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
      if (!existing) {
        throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
      }

      const [updated] = await db
        .update(venues)
        .set({
          status: 'REJECTED',
          rejectionReason: req.body.reason || 'Venue proposal did not meet requirements.',
          updatedAt: new Date(),
        })
        .where(eq(venues.id, id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Rejected Venue',
        resourceType: 'VENUE',
        resourceId: id,
        description: `Rejected venue "${updated.name}"`,
      });

      if (updated.createdBy) {
        await createNotification({
          userId: updated.createdBy,
          title: 'Venue proposal rejected',
          message: `Your venue "${updated.name}" was rejected: ${updated.rejectionReason}`,
          type: 'VENUE_MODERATION',
          sendEmail: true,
        });
      }

      return sendSuccess(res, `Rejected venue "${updated.name}".`, { venue: updated });
    } catch (err) {
      next(err);
    }
  },
);

router.delete('/venues/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [existing] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
    if (!existing) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }

    const linkedEvents = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.venueId, id));

    if (Number(linkedEvents[0]?.count ?? 0) > 0) {
      throw new AppError(
        409,
        'VENUE_HAS_EVENTS',
        'Cannot delete venue with linked historical or upcoming events. Deactivate it instead.',
      );
    }

    await db.delete(venues).where(eq(venues.id, id));
    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Deleted Venue',
      resourceType: 'VENUE',
      resourceId: id,
      description: `Deleted venue "${existing.name}"`,
    });

    return sendSuccess(res, `Deleted venue "${existing.name}".`, { id });
  } catch (err) {
    next(err);
  }
});

// Category Management
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(60).optional(),
  active: z.boolean().optional(),
});

router.post(
  '/categories',
  validateBody(categorySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const slug = slugify(req.body.name);
      const existing = await db
        .select()
        .from(categories)
        .where(or(eq(categories.name, req.body.name), eq(categories.slug, slug)))
        .limit(1);

      if (existing.length > 0) {
        throw new AppError(409, 'CATEGORY_EXISTS', 'Category already exists.');
      }

      const [created] = await db
        .insert(categories)
        .values({
          name: req.body.name,
          slug,
          description: req.body.description ?? '',
          icon: req.body.icon ?? 'category',
          active: req.body.active ?? true,
        })
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Added Category',
        resourceType: 'CATEGORY',
        resourceId: created.id,
        description: `Created category "${created.name}"`,
      });

      return sendSuccess(res, `Added category "${created.name}".`, { category: created }, 201);
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  '/categories/:id',
  validateBody(categorySchema.partial()),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      const [updated] = await db
        .update(categories)
        .set({
          ...(req.body.name !== undefined
            ? { name: req.body.name, slug: slugify(req.body.name) }
            : {}),
          ...(req.body.description !== undefined ? { description: req.body.description } : {}),
          ...(req.body.icon !== undefined ? { icon: req.body.icon } : {}),
          ...(req.body.active !== undefined ? { active: req.body.active } : {}),
        })
        .where(eq(categories.id, id))
        .returning();

      if (!updated) {
        throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
      }

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Updated Category',
        resourceType: 'CATEGORY',
        resourceId: id,
        description: `Updated category "${updated.name}"`,
      });

      return sendSuccess(res, 'Category updated.', { category: updated });
    } catch (err) {
      next(err);
    }
  },
);

router.delete('/categories/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const linked = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.categoryId, id));

    if (Number(linked[0]?.count ?? 0) > 0) {
      throw new AppError(
        409,
        'CATEGORY_IN_USE',
        'Cannot delete category assigned to existing events.',
      );
    }

    const [deleted] = await db.delete(categories).where(eq(categories.id, id)).returning();
    if (!deleted) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    await recordAuditLog({
      superuserId: req.user!.id,
      action: 'Deleted Category',
      resourceType: 'CATEGORY',
      resourceId: id,
      description: `Deleted category "${deleted.name}"`,
    });

    return sendSuccess(res, 'Category deleted.', { id });
  } catch (err) {
    next(err);
  }
});

// Registrations & Check-ins Inspection
router.get('/registrations', async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        reg: registrations,
        eventTitle: events.title,
        participantName: users.fullName,
        participantEmail: users.email,
        department: users.department,
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .innerJoin(users, eq(registrations.userId, users.id))
      .orderBy(desc(registrations.registeredAt));

    return sendSuccess(res, 'All registrations loaded.', {
      registrations: rows.map((r) => ({
        id: r.reg.id,
        eventId: r.reg.eventId,
        eventTitle: r.eventTitle,
        participantName: r.participantName,
        participantEmail: r.participantEmail,
        department: r.department,
        passCode: r.reg.passCode,
        status: r.reg.status,
        registeredAt: r.reg.registeredAt,
        checkedInAt: r.reg.checkedInAt,
        cancelledAt: r.reg.cancelledAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/registrations/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const [reg] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, id))
      .limit(1);

    if (!reg) {
      throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration not found.');
    }

    const history = await db
      .select()
      .from(registrationHistory)
      .where(eq(registrationHistory.registrationId, id))
      .orderBy(desc(registrationHistory.createdAt));

    return sendSuccess(res, 'Registration details loaded.', {
      registration: {
        id: reg.id,
        eventId: reg.eventId,
        userId: reg.userId,
        passCode: reg.passCode,
        status: reg.status,
        registeredAt: reg.registeredAt,
        cancelledAt: reg.cancelledAt,
        checkedInAt: reg.checkedInAt,
      },
      history,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/checkins', async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        checkIn: checkIns,
        eventTitle: events.title,
        participantName: users.fullName,
        participantEmail: users.email,
        passCode: registrations.passCode,
      })
      .from(checkIns)
      .innerJoin(events, eq(checkIns.eventId, events.id))
      .innerJoin(users, eq(checkIns.participantId, users.id))
      .innerJoin(registrations, eq(checkIns.registrationId, registrations.id))
      .orderBy(desc(checkIns.checkedInAt));

    return sendSuccess(res, 'All check-in records loaded.', { checkIns: rows });
  } catch (err) {
    next(err);
  }
});

// Platform Settings
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getPlatformSettings();
    return sendSuccess(res, 'Platform settings loaded.', { settings });
  } catch (err) {
    next(err);
  }
});

const updateSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(100).optional(),
  defaultTimezone: z.string().trim().min(2).max(80).optional(),
  requireAdminApproval: z.boolean().optional(),
  allow24hCancellation: z.boolean().optional(),
  cancellationPolicy: z.string().trim().min(5).max(500).optional(),
  autoGenerateQrPasses: z.boolean().optional(),
});

router.patch(
  '/settings',
  validateBody(updateSettingsSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const current = await getPlatformSettings();
      const [updated] = await db
        .update(platformSettings)
        .set({
          ...(req.body.platformName !== undefined ? { platformName: req.body.platformName } : {}),
          ...(req.body.defaultTimezone !== undefined
            ? { defaultTimezone: req.body.defaultTimezone }
            : {}),
          ...(req.body.requireAdminApproval !== undefined
            ? { requireAdminApproval: req.body.requireAdminApproval }
            : {}),
          ...(req.body.allow24hCancellation !== undefined
            ? { allow24hCancellation: req.body.allow24hCancellation }
            : {}),
          ...(req.body.cancellationPolicy !== undefined
            ? { cancellationPolicy: req.body.cancellationPolicy }
            : {}),
          ...(req.body.autoGenerateQrPasses !== undefined
            ? { autoGenerateQrPasses: req.body.autoGenerateQrPasses }
            : {}),
          updatedBy: req.user!.id,
          updatedAt: new Date(),
        })
        .where(eq(platformSettings.id, current.id))
        .returning();

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Updated Platform Settings',
        resourceType: 'SETTINGS',
        resourceId: String(current.id),
        description: 'Updated governance and platform settings',
      });

      return sendSuccess(res, 'Platform settings saved.', { settings: updated });
    } catch (err) {
      next(err);
    }
  },
);

// Audit Logs (read-only)
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        log: auditLogs,
        administrator: users.fullName,
        adminEmail: users.email,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.superuserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);

    return sendSuccess(res, 'Audit logs loaded.', {
      auditLogs: rows.map((r) => ({
        id: r.log.id,
        administrator: r.administrator,
        adminEmail: r.adminEmail,
        action: r.log.action,
        resourceType: r.log.resourceType,
        resourceId: r.log.resourceId,
        resource: r.log.description,
        timestamp: r.log.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// Platform-wide notifications
const broadcastSchema = z.object({
  title: z.string().trim().min(2).max(140),
  message: z.string().trim().min(4).max(600),
  roleFilter: z.enum(['ALL', 'PARTICIPANT', 'ORGANIZER']).optional().default('ALL'),
});

router.post(
  '/notifications/broadcast',
  validateBody(broadcastSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const targetUsers =
        req.body.roleFilter === 'ALL'
          ? await db
              .select({ id: users.id })
              .from(users)
              .where(eq(users.accountStatus, 'ACTIVE'))
          : await db
              .select({ id: users.id })
              .from(users)
              .where(
                and(
                  eq(users.accountStatus, 'ACTIVE'),
                  eq(users.role, req.body.roleFilter),
                ),
              );

      for (const u of targetUsers) {
        await createNotification({
          userId: u.id,
          title: req.body.title,
          message: req.body.message,
          type: 'ANNOUNCEMENT',
        });
      }

      await recordAuditLog({
        superuserId: req.user!.id,
        action: 'Broadcast Notification',
        resourceType: 'NOTIFICATION',
        resourceId: req.body.roleFilter,
        description: `Sent "${req.body.title}" to ${targetUsers.length} users`,
      });

      return sendSuccess(res, `Notification sent to ${targetUsers.length} users.`, {
        recipientCount: targetUsers.length,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
