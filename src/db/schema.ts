import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['PARTICIPANT', 'ORGANIZER', 'SUPERUSER']);
export const accountStatusEnum = pgEnum('account_status', ['ACTIVE', 'SUSPENDED']);
export const eventStatusEnum = pgEnum('event_status', [
  'DRAFT',
  'PENDING_APPROVAL',
  'PUBLISHED',
  'REJECTED',
  'CANCELLED',
  'COMPLETED',
]);
export const venueStatusEnum = pgEnum('venue_status', [
  'PENDING_APPROVAL',
  'ACTIVE',
  'REJECTED',
  'INACTIVE',
]);
export const registrationStatusEnum = pgEnum('registration_status', [
  'ACTIVE',
  'CANCELLED',
  'CHECKED_IN',
]);
export const organizerRequestStatusEnum = pgEnum('organizer_request_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export interface EventAgendaItem {
  time: string;
  title: string;
  speaker: string;
}

export interface EventSpeaker {
  name: string;
  role: string;
}

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    mobile: text('mobile').notNull(),
    department: text('department').notNull(),
    batch: text('batch').notNull(),
    clubName: text('club_name'),
    bio: text('bio'),
    avatarUrl: text('avatar_url'),
    role: userRoleEnum('role').default('PARTICIPANT').notNull(),
    accountStatus: accountStatusEnum('account_status').default('ACTIVE').notNull(),
    emailVerified: boolean('email_verified').default(false).notNull(),
    remindersEnabled: boolean('reminders_enabled').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_email_unique_idx').on(table.email),
    index('users_role_idx').on(table.role),
    index('users_status_idx').on(table.accountStatus),
  ],
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('refresh_tokens_hash_idx').on(table.tokenHash),
    index('refresh_tokens_user_idx').on(table.userId),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('password_reset_tokens_hash_idx').on(table.tokenHash)],
);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description').default('').notNull(),
    icon: text('icon').default('category').notNull(),
    active: boolean('active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('categories_name_unique_idx').on(table.name),
    uniqueIndex('categories_slug_unique_idx').on(table.slug),
  ],
);

export const venues = pgTable(
  'venues',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    location: text('location').notNull(),
    zone: text('zone').notNull(),
    capacity: integer('capacity').notNull(),
    description: text('description').notNull(),
    features: jsonb('features').$type<string[]>().default([]).notNull(),
    image: text('image').notNull(),
    status: venueStatusEnum('status').default('PENDING_APPROVAL').notNull(),
    rejectionReason: text('rejection_reason'),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    approvedBy: uuid('approved_by').references(() => users.id, { onDelete: 'set null' }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('venues_status_idx').on(table.status),
    index('venues_created_by_idx').on(table.createdBy),
  ],
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    shortDescription: text('short_description').notNull(),
    fullDescription: text('full_description').notNull(),
    categoryId: uuid('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    organizerId: uuid('organizer_id')
      .references(() => users.id, { onDelete: 'restrict' })
      .notNull(),
    venueId: uuid('venue_id')
      .references(() => venues.id, { onDelete: 'restrict' })
      .notNull(),
    coverImage: text('cover_image').notNull(),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    registrationDeadline: timestamp('registration_deadline', { withTimezone: true }).notNull(),
    capacity: integer('capacity').notNull(),
    isFree: boolean('is_free').default(true).notNull(),
    status: eventStatusEnum('status').default('DRAFT').notNull(),
    isFeatured: boolean('is_featured').default(false).notNull(),
    rejectionReason: text('rejection_reason'),
    agenda: jsonb('agenda').$type<EventAgendaItem[]>().default([]).notNull(),
    speakers: jsonb('speakers').$type<EventSpeaker[]>().default([]).notNull(),
    approvedBy: uuid('approved_by').references(() => users.id, { onDelete: 'set null' }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('events_slug_unique_idx').on(table.slug),
    index('events_status_idx').on(table.status),
    index('events_organizer_idx').on(table.organizerId),
    index('events_venue_idx').on(table.venueId),
    index('events_category_idx').on(table.categoryId),
    index('events_start_at_idx').on(table.startAt),
  ],
);

export const registrations = pgTable(
  'registrations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventId: uuid('event_id')
      .references(() => events.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    passCode: text('pass_code').notNull(),
    qrSalt: text('qr_salt').notNull(),
    qrTokenHash: text('qr_token_hash').notNull(),
    status: registrationStatusEnum('status').default('ACTIVE').notNull(),
    registeredAt: timestamp('registered_at', { withTimezone: true }).defaultNow().notNull(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    checkedInBy: uuid('checked_in_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('registrations_event_user_unique_idx').on(table.eventId, table.userId),
    uniqueIndex('registrations_pass_code_unique_idx').on(table.passCode),
    uniqueIndex('registrations_qr_hash_unique_idx').on(table.qrTokenHash),
    index('registrations_user_idx').on(table.userId),
    index('registrations_event_status_idx').on(table.eventId, table.status),
  ],
);

export const registrationHistory = pgTable(
  'registration_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    registrationId: uuid('registration_id')
      .references(() => registrations.id, { onDelete: 'cascade' })
      .notNull(),
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('reg_history_registration_idx').on(table.registrationId)],
);

export const organizerRequests = pgTable(
  'organizer_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    clubName: text('club_name').notNull(),
    reason: text('reason').notNull(),
    status: organizerRequestStatusEnum('status').default('PENDING').notNull(),
    reviewNotes: text('review_notes'),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('org_requests_user_idx').on(table.userId),
    index('org_requests_status_idx').on(table.status),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    type: text('type').default('INFO').notNull(),
    isRead: boolean('is_read').default(false).notNull(),
    relatedEventId: uuid('related_event_id').references(() => events.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('notifications_user_read_idx').on(table.userId, table.isRead),
    index('notifications_created_idx').on(table.createdAt),
  ],
);

export const checkIns = pgTable(
  'check_ins',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    registrationId: uuid('registration_id')
      .references(() => registrations.id, { onDelete: 'cascade' })
      .notNull(),
    eventId: uuid('event_id')
      .references(() => events.id, { onDelete: 'cascade' })
      .notNull(),
    participantId: uuid('participant_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    checkedInBy: uuid('checked_in_by')
      .references(() => users.id, { onDelete: 'restrict' })
      .notNull(),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('check_ins_registration_unique_idx').on(table.registrationId),
    index('check_ins_event_idx').on(table.eventId),
  ],
);

export const savedEvents = pgTable(
  'saved_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    eventId: uuid('event_id')
      .references(() => events.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_events_user_event_unique_idx').on(table.userId, table.eventId)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    superuserId: uuid('superuser_id')
      .references(() => users.id, { onDelete: 'restrict' })
      .notNull(),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id').notNull(),
    description: text('description').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_superuser_idx').on(table.superuserId),
    index('audit_logs_created_idx').on(table.createdAt),
  ],
);

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  platformName: text('platform_name').default('EventHub').notNull(),
  defaultTimezone: text('default_timezone').default('Asia/Dhaka').notNull(),
  requireAdminApproval: boolean('require_admin_approval').default(true).notNull(),
  allow24hCancellation: boolean('allow_24h_cancellation').default(true).notNull(),
  cancellationPolicy: text('cancellation_policy')
    .default('Participants may cancel active bookings up to 24 hours prior to event start.')
    .notNull(),
  autoGenerateQrPasses: boolean('auto_generate_qr_passes').default(true).notNull(),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  organizedEvents: many(events, { relationName: 'organizerEvents' }),
  registrations: many(registrations, { relationName: 'participantRegistrations' }),
  organizerRequests: many(organizerRequests, { relationName: 'applicantRequests' }),
  notifications: many(notifications),
  savedEvents: many(savedEvents),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  category: one(categories, { fields: [events.categoryId], references: [categories.id] }),
  organizer: one(users, {
    fields: [events.organizerId],
    references: [users.id],
    relationName: 'organizerEvents',
  }),
  venue: one(venues, { fields: [events.venueId], references: [venues.id] }),
  registrations: many(registrations),
}));

export const registrationsRelations = relations(registrations, ({ one, many }) => ({
  event: one(events, { fields: [registrations.eventId], references: [events.id] }),
  user: one(users, {
    fields: [registrations.userId],
    references: [users.id],
    relationName: 'participantRegistrations',
  }),
  history: many(registrationHistory),
  checkIn: one(checkIns),
}));
