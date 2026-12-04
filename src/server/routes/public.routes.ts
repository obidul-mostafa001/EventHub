import { and, desc, eq, gte, ilike, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { categories, events, registrations, users, venues } from '../../db/schema.ts';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { formatEventDisplayFields, getBookedCountMap } from '../utils/domain.ts';
import { AppError, sendSuccess } from '../utils/response.ts';

const router = Router();

function buildInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

async function hydrateEvents(
  rows: Array<typeof events.$inferSelect>,
) {
  if (rows.length === 0) return [];
  const [allCats, allVenues, allUsers, bookedMap] = await Promise.all([
    db.select().from(categories),
    db.select().from(venues),
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        clubName: users.clubName,
        department: users.department,
        bio: users.bio,
      })
      .from(users),
    getBookedCountMap(rows.map((r) => r.id)),
  ]);

  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const venueMap = new Map(allVenues.map((v) => [v.id, v]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  return rows.map((ev) => {
    const cat = catMap.get(ev.categoryId);
    const ven = venueMap.get(ev.venueId);
    const org = userMap.get(ev.organizerId);
    const booked = bookedMap.get(ev.id) ?? 0;
    const display = formatEventDisplayFields(ev.startAt, ev.endAt, ev.registrationDeadline);

    const statusLabel =
      ev.status === 'PUBLISHED'
        ? 'Published'
        : ev.status === 'PENDING_APPROVAL'
          ? 'Pending Approval'
          : ev.status === 'DRAFT'
            ? 'Draft'
            : ev.status === 'REJECTED'
              ? 'Rejected'
              : ev.status === 'CANCELLED'
                ? 'Cancelled'
                : 'Completed';

    return {
      id: ev.id,
      slug: ev.slug,
      title: ev.title,
      shortDesc: ev.shortDescription,
      fullDesc: ev.fullDescription,
      categoryId: ev.categoryId,
      category: cat?.name ?? 'Campus Event',
      filterCategory: cat?.name ?? 'Campus Event',
      categorySlug: cat?.slug ?? 'campus-event',
      organizerId: ev.organizerId,
      organizerName: org?.fullName ?? 'Campus Organizer',
      organizerClub: org?.clubName || `${org?.department ?? 'Campus'} Society`,
      organizerInitials: buildInitials(org?.clubName || org?.fullName || 'EH'),
      organizerBio:
        org?.bio ||
        'Verified campus organization hosting technical summits, labs, and university programming.',
      venueId: ev.venueId,
      venue: ven?.name ?? 'Campus Venue',
      venueDetails: ven ? `${ven.location} · Capacity ${ven.capacity} · ${ven.features.join(' · ')}` : '',
      venueImage: ven?.image ?? ev.coverImage,
      image: ev.coverImage,
      coverImage: ev.coverImage,
      startAt: ev.startAt,
      endAt: ev.endAt,
      registrationDeadline: ev.registrationDeadline,
      booked,
      capacity: ev.capacity,
      free: ev.isFree,
      isFree: ev.isFree,
      popular: booked >= Math.floor(ev.capacity * 0.65) || ev.isFeatured,
      featured: ev.isFeatured,
      isFeatured: ev.isFeatured,
      status: statusLabel,
      rawStatus: ev.status,
      rejectionReason: ev.rejectionReason,
      agenda: ev.agenda,
      speakers: ev.speakers,
      ...display,
    };
  });
}

router.get('/events/featured', async (_req, res, next) => {
  try {
    const featuredRows = await db
      .select()
      .from(events)
      .where(and(eq(events.status, 'PUBLISHED'), eq(events.isFeatured, true)))
      .orderBy(events.startAt)
      .limit(3);

    const rows =
      featuredRows.length > 0
        ? featuredRows
        : await db
            .select()
            .from(events)
            .where(eq(events.status, 'PUBLISHED'))
            .orderBy(events.startAt)
            .limit(1);

    const hydrated = await hydrateEvents(rows);
    return sendSuccess(res, 'Featured events loaded.', { events: hydrated });
  } catch (err) {
    next(err);
  }
});

router.get('/events', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'all';
    const venue = typeof req.query.venue === 'string' ? req.query.venue.trim() : 'all';
    const dateWindow =
      typeof req.query.dateWindow === 'string' ? req.query.dateWindow.trim() : 'all';
    const freeOnly = req.query.free === 'true';
    const popularOnly = req.query.popular === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'upcoming';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));

    const publishedRows = await db
      .select()
      .from(events)
      .where(eq(events.status, 'PUBLISHED'))
      .orderBy(sort === 'recent' ? desc(events.createdAt) : events.startAt);

    let hydrated = await hydrateEvents(publishedRows);

    if (search) {
      const q = search.toLowerCase();
      hydrated = hydrated.filter(
        (ev) =>
          ev.title.toLowerCase().includes(q) ||
          ev.shortDesc.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.organizerClub.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q),
      );
    }

    if (category && category !== 'all') {
      const catLower = category.toLowerCase();
      hydrated = hydrated.filter(
        (ev) =>
          ev.categoryId === category ||
          ev.category.toLowerCase() === catLower ||
          ev.categorySlug.toLowerCase() === catLower ||
          ev.category.toLowerCase().includes(catLower),
      );
    }

    if (venue && venue !== 'all') {
      const vLower = venue.toLowerCase();
      hydrated = hydrated.filter(
        (ev) => ev.venueId === venue || ev.venue.toLowerCase().includes(vLower),
      );
    }

    if (dateWindow && dateWindow !== 'all') {
      hydrated = hydrated.filter((ev) => ev.dateWindow === dateWindow);
    }

    if (freeOnly) {
      hydrated = hydrated.filter((ev) => ev.free);
    }

    if (popularOnly) {
      hydrated = hydrated.filter((ev) => ev.popular);
    }

    if (sort === 'popular') {
      hydrated.sort((a, b) => b.booked / b.capacity - a.booked / a.capacity);
    }

    const total = hydrated.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const paged = hydrated.slice((safePage - 1) * limit, safePage * limit);

    return sendSuccess(res, 'Published events loaded.', {
      events: paged,
      totalPublished: publishedRows.length,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [row] = await db.select().from(events).where(eq(events.id, id)).limit(1);
    if (!row) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const canViewUnpublished =
      row.status === 'PUBLISHED' ||
      req.user?.role === 'SUPERUSER' ||
      (req.user?.role === 'ORGANIZER' && req.user.id === row.organizerId);

    if (!canViewUnpublished) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const [hydrated] = await hydrateEvents([row]);
    return sendSuccess(res, 'Event details loaded.', { event: hydrated });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const activeCats = await db
      .select()
      .from(categories)
      .where(eq(categories.active, true))
      .orderBy(categories.name);

    const eventCounts = await db
      .select({
        categoryId: events.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(events)
      .where(eq(events.status, 'PUBLISHED'))
      .groupBy(events.categoryId);

    const countMap = new Map(eventCounts.map((r) => [r.categoryId, Number(r.count)]));

    return sendSuccess(res, 'Categories loaded.', {
      categories: activeCats.map((c) => ({
        ...c,
        eventCount: countMap.get(c.id) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/venues', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone.trim() : 'all';
    const minCapacity = Number(req.query.minCapacity || 0);

    const conditions = [eq(venues.status, 'ACTIVE')];
    if (zone && zone !== 'all') {
      conditions.push(eq(venues.zone, zone));
    }
    if (minCapacity > 0) {
      conditions.push(gte(venues.capacity, minCapacity));
    }
    if (search) {
      conditions.push(
        or(ilike(venues.name, `%${search}%`), ilike(venues.description, `%${search}%`))!,
      );
    }

    const activeVenues = await db
      .select()
      .from(venues)
      .where(and(...conditions))
      .orderBy(venues.name);

    const upcomingRows = await db
      .select({
        venueId: events.venueId,
        count: sql<number>`count(*)::int`,
      })
      .from(events)
      .where(eq(events.status, 'PUBLISHED'))
      .groupBy(events.venueId);

    const countMap = new Map(upcomingRows.map((r) => [r.venueId, Number(r.count)]));

    return sendSuccess(res, 'Active venues loaded.', {
      venues: activeVenues.map((v) => {
        const upcomingCount = countMap.get(v.id) ?? 0;
        return {
          ...v,
          upcomingCount,
          demandStatus: upcomingCount >= 2 ? 'High Demand' : 'Available',
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/venues/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const [venue] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
    if (!venue) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }

    const canView =
      venue.status === 'ACTIVE' ||
      req.user?.role === 'SUPERUSER' ||
      (req.user?.id && venue.createdBy === req.user.id);

    if (!canView) {
      throw new AppError(404, 'VENUE_NOT_FOUND', 'Venue not found.');
    }

    const upcomingRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(events)
      .where(and(eq(events.venueId, venue.id), eq(events.status, 'PUBLISHED')));

    const upcomingCount = Number(upcomingRows[0]?.count ?? 0);

    return sendSuccess(res, 'Venue details loaded.', {
      venue: {
        ...venue,
        upcomingCount,
        demandStatus: upcomingCount >= 2 ? 'High Demand' : 'Available',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (_req, res, next) => {
  try {
    const [pubEvents, activeRegs, activeVenues, organizerCount] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int`, totalCap: sql<number>`coalesce(sum(${events.capacity}), 0)::int` })
        .from(events)
        .where(eq(events.status, 'PUBLISHED')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(registrations)
        .where(or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN'))),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(venues)
        .where(eq(venues.status, 'ACTIVE')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'ORGANIZER')),
    ]);

    const publishedEvents = Number(pubEvents[0]?.count ?? 0);
    const totalCapacity = Number(pubEvents[0]?.totalCap ?? 0);
    const totalRegistrations = Number(activeRegs[0]?.count ?? 0);
    const totalVenues = Number(activeVenues[0]?.count ?? 0);
    const totalOrganizers = Number(organizerCount[0]?.count ?? 0);
    const seatUtilization =
      totalCapacity > 0 ? Math.min(100, Math.round((totalRegistrations / totalCapacity) * 100)) : 0;

    return sendSuccess(res, 'Platform public stats loaded.', {
      publishedEvents,
      totalRegistrations,
      totalVenues,
      totalOrganizers,
      seatUtilization,
    });
  } catch (err) {
    next(err);
  }
});

export { hydrateEvents };
export default router;
