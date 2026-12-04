import { and, eq, gt, lt, ne, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { events, platformSettings, registrations, venues } from '../../db/schema.ts';
import { AppError } from './response.ts';

export async function getPlatformSettings() {
  const existing = await db.select().from(platformSettings).limit(1);
  if (existing.length > 0) return existing[0];

  const [created] = await db
    .insert(platformSettings)
    .values({
      platformName: 'EventHub',
      defaultTimezone: 'Asia/Dhaka',
      requireAdminApproval: true,
      allow24hCancellation: true,
      cancellationPolicy:
        'Participants may cancel active bookings up to 24 hours prior to event start.',
      autoGenerateQrPasses: true,
    })
    .returning();
  return created;
}

export async function assertVenueAvailableForEvent(params: {
  venueId: string;
  startAt: Date;
  endAt: Date;
  registrationDeadline: Date;
  capacity: number;
  excludeEventId?: string;
}) {
  const [venue] = await db
    .select()
    .from(venues)
    .where(eq(venues.id, params.venueId))
    .limit(1);

  if (!venue) {
    throw new AppError(404, 'VENUE_NOT_FOUND', 'Selected venue does not exist.');
  }

  if (venue.status !== 'ACTIVE') {
    throw new AppError(
      400,
      'VENUE_NOT_ACTIVE',
      `Venue "${venue.name}" is not active for event scheduling (status: ${venue.status}).`,
    );
  }

  if (params.endAt <= params.startAt) {
    throw new AppError(400, 'INVALID_TIME_RANGE', 'Event end time must be later than start time.');
  }

  if (params.registrationDeadline > params.endAt) {
    throw new AppError(
      400,
      'INVALID_DEADLINE',
      'Registration deadline cannot be after the event ends.',
    );
  }

  if (params.capacity < 1 || params.capacity > venue.capacity) {
    throw new AppError(
      400,
      'CAPACITY_EXCEEDS_VENUE',
      `Event capacity (${params.capacity}) exceeds venue capacity (${venue.capacity} seats).`,
    );
  }

  const conditions = [
    eq(events.venueId, params.venueId),
    or(eq(events.status, 'PUBLISHED'), eq(events.status, 'PENDING_APPROVAL')),
    lt(events.startAt, params.endAt),
    gt(events.endAt, params.startAt),
  ];

  if (params.excludeEventId) {
    conditions.push(ne(events.id, params.excludeEventId));
  }

  const overlapping = await db
    .select({ id: events.id, title: events.title, startAt: events.startAt, endAt: events.endAt })
    .from(events)
    .where(and(...conditions))
    .limit(1);

  if (overlapping.length > 0) {
    throw new AppError(
      409,
      'VENUE_TIME_CONFLICT',
      `Venue "${venue.name}" already has an overlapping event ("${overlapping[0].title}") during this time slot.`,
    );
  }

  return venue;
}

export async function getBookedCountMap(eventIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (eventIds.length === 0) return map;

  const rows = await db
    .select({
      eventId: registrations.eventId,
      count: sql<number>`count(*)::int`,
    })
    .from(registrations)
    .where(or(eq(registrations.status, 'ACTIVE'), eq(registrations.status, 'CHECKED_IN')))
    .groupBy(registrations.eventId);

  for (const row of rows) {
    map.set(row.eventId, Number(row.count));
  }
  return map;
}

export function sanitizeUser<
  T extends {
    id: string;
    fullName: string;
    email: string;
    mobile: string;
    department: string;
    batch: string;
    clubName: string | null;
    bio: string | null;
    avatarUrl: string | null;
    role: string;
    accountStatus: string;
    emailVerified: boolean;
    remindersEnabled: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
>(user: T) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    department: user.department,
    batch: user.batch,
    clubName: user.clubName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    remindersEnabled: user.remindersEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function formatEventDisplayFields(startAt: Date, endAt: Date, deadline: Date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtBadge = (d: Date) => `${months[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}`;
  const fmtFull = (d: Date) => `${fmtBadge(d)}, ${d.getUTCFullYear()}`;
  const fmtTime = (d: Date) => {
    const h24 = d.getUTCHours();
    const min = String(d.getUTCMinutes()).padStart(2, '0');
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${min} ${ampm}`;
  };

  const now = new Date();
  const diffDays = (startAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  let dateWindow: 'today' | 'week' | 'upcoming' | 'past' = 'upcoming';
  if (endAt < now) dateWindow = 'past';
  else if (diffDays <= 1 && diffDays >= -1) dateWindow = 'today';
  else if (diffDays <= 7) dateWindow = 'week';

  const dateBadge = fmtBadge(startAt);
  const dateFull = fmtFull(startAt);
  const startTimeStr = fmtTime(startAt);
  const endTimeStr = fmtTime(endAt);

  return {
    dateBadge,
    dateFull,
    timeRange: `${startTimeStr} – ${endTimeStr}`,
    scheduleShort: `${dateFull} · ${startTimeStr}`,
    deadline: fmtFull(deadline),
    dateWindow,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
