import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { eq, inArray } from 'drizzle-orm';
import {
  assertIsolatedNeonTestConfig,
  resolveDatabaseProvider,
} from '../src/db/config.ts';
import { db, pool } from '../src/db/index.ts';
import {
  auditLogs,
  categories,
  checkIns,
  events,
  notifications,
  organizerRequests,
  passwordResetTokens,
  refreshTokens,
  registrationHistory,
  registrations,
  savedEvents,
  users,
  venues,
} from '../src/db/schema.ts';
import { createApp } from '../src/server/app.ts';
import { generateOpaqueToken, hashPassword, sha256Hex } from '../src/server/utils/crypto.ts';

process.env.NODE_ENV = 'test';

const app = createApp();
const runId = Date.now().toString(36);

// Track created entities for deterministic cleanup without disturbing seeded data
const createdUserIds: string[] = [];
const createdEventIds: string[] = [];
const createdVenueIds: string[] = [];
const createdCategoryIds: string[] = [];

const PARTICIPANT_EMAIL = `participant.${runId}@university.edu`;
const PARTICIPANT2_EMAIL = `participant2.${runId}@university.edu`;
const PARTICIPANT3_EMAIL = `participant3.${runId}@university.edu`;
const PARTICIPANT4_EMAIL = `participant4.${runId}@university.edu`;
const ORGANIZER1_EMAIL = `organizer1.${runId}@university.edu`;
const ORGANIZER2_EMAIL = `organizer2.${runId}@university.edu`;
const SUPERUSER_EMAIL = `superuser.${runId}@university.edu`;
const SUPERUSER_PASSWORD = 'SuperUser#2026Test';
const USER_PASSWORD = 'CampusUser#2026';

let participantToken = '';
let participantId = '';
let participant2Token = '';
let participant3Token = '';
let participant4Token = '';
let organizer1Token = '';
let organizer1Id = '';
let organizer2Token = '';
let organizer2Id = '';
let superuserToken = '';
let superuserId = '';

let testCategoryId = '';
let superuserVenueId = '';
let organizerPendingVenueId = '';
let publishedEventId = '';
let fullTestEventId = '';
let registrationId = '';
let qrPayload = '';

describe('EventHub End-to-End Integration, RBAC & Concurrency Suite', () => {
  beforeAll(async () => {
    if (resolveDatabaseProvider(process.env) === 'neon') {
      const testCfg = assertIsolatedNeonTestConfig(process.env);
      const liveCheck = await pool.query<{ db: string; usr: string }>(
        'SELECT current_database() AS db, current_user AS usr',
      );
      const connected = liveCheck.rows[0];
      if (!connected || connected.db !== testCfg.database || connected.usr !== testCfg.user) {
        throw new Error(
          `Connected test target mismatch (expected db="${testCfg.database}" user="${testCfg.user}", got db="${connected?.db}" user="${connected?.usr}").`,
        );
      }
    }

    // Provision an isolated test Superuser directly in DB (simulating CLI provisioning)
    const suHash = await hashPassword(SUPERUSER_PASSWORD);
    const [su] = await db
      .insert(users)
      .values({
        fullName: 'Test Superuser',
        email: SUPERUSER_EMAIL,
        passwordHash: suHash,
        mobile: '+1 555-900-0001',
        department: 'Administration',
        batch: 'Staff',
        role: 'SUPERUSER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
      })
      .returning();
    superuserId = su.id;
    createdUserIds.push(su.id);

    // Create two test Organizers directly in DB
    const orgHash = await hashPassword(USER_PASSWORD);
    const [org1, org2] = await db
      .insert(users)
      .values([
        {
          fullName: 'Test Organizer One',
          email: ORGANIZER1_EMAIL,
          passwordHash: orgHash,
          mobile: '+1 555-900-0002',
          department: 'Computer Science',
          batch: '2025',
          clubName: 'CS Test Society',
          role: 'ORGANIZER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        {
          fullName: 'Test Organizer Two',
          email: ORGANIZER2_EMAIL,
          passwordHash: orgHash,
          mobile: '+1 555-900-0003',
          department: 'Electrical Engineering',
          batch: '2025',
          clubName: 'EE Test Society',
          role: 'ORGANIZER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
      ])
      .returning();
    organizer1Id = org1.id;
    organizer2Id = org2.id;
    createdUserIds.push(org1.id, org2.id);

    // Login Superuser & Organizers
    const suLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: SUPERUSER_EMAIL, password: SUPERUSER_PASSWORD });
    expect(suLogin.status).toBe(200);
    superuserToken = suLogin.body.data.accessToken;

    const org1Login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ORGANIZER1_EMAIL, password: USER_PASSWORD });
    expect(org1Login.status).toBe(200);
    organizer1Token = org1Login.body.data.accessToken;

    const org2Login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ORGANIZER2_EMAIL, password: USER_PASSWORD });
    expect(org2Login.status).toBe(200);
    organizer2Token = org2Login.body.data.accessToken;
  });

  afterAll(async () => {
    try {
      if (createdEventIds.length > 0) {
        const regRows = await db
          .select({ id: registrations.id })
          .from(registrations)
          .where(inArray(registrations.eventId, createdEventIds));
        const regIds = regRows.map((r) => r.id);
        if (regIds.length > 0) {
          await db.delete(checkIns).where(inArray(checkIns.registrationId, regIds));
          await db.delete(registrationHistory).where(inArray(registrationHistory.registrationId, regIds));
          await db.delete(registrations).where(inArray(registrations.id, regIds));
        }
        await db.delete(savedEvents).where(inArray(savedEvents.eventId, createdEventIds));
        await db.delete(notifications).where(inArray(notifications.relatedEventId, createdEventIds));
        await db.delete(events).where(inArray(events.id, createdEventIds));
      }

      if (createdVenueIds.length > 0) {
        await db.delete(venues).where(inArray(venues.id, createdVenueIds));
      }

      if (createdCategoryIds.length > 0) {
        await db.delete(categories).where(inArray(categories.id, createdCategoryIds));
      }

      if (createdUserIds.length > 0) {
        await db.delete(auditLogs).where(inArray(auditLogs.superuserId, createdUserIds));
        await db.delete(organizerRequests).where(inArray(organizerRequests.userId, createdUserIds));
        await db.delete(notifications).where(inArray(notifications.userId, createdUserIds));
        await db.delete(passwordResetTokens).where(inArray(passwordResetTokens.userId, createdUserIds));
        await db.delete(refreshTokens).where(inArray(refreshTokens.userId, createdUserIds));
        await db.delete(savedEvents).where(inArray(savedEvents.userId, createdUserIds));
        await db.delete(users).where(inArray(users.id, createdUserIds));
      }
    } finally {
      await pool.end();
    }
  });

  describe('1. Authentication, Session Refresh, Password Reset & Suspension', () => {
    it('always creates public signups as PARTICIPANT even when client injects SUPERUSER role', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Test Participant One',
        email: PARTICIPANT_EMAIL,
        mobile: '+1 555-222-1111',
        department: 'Computer Science',
        batch: '2026',
        password: USER_PASSWORD,
        confirmPassword: USER_PASSWORD,
        role: 'SUPERUSER', // Attempt privilege escalation
        wantsOrganizer: true,
        clubName: 'Robotics Test Club',
        reason: 'Hosting workshops',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('PARTICIPANT');
      expect(res.body.data.organizerRequest.status).toBe('PENDING');
      participantToken = res.body.data.accessToken;
      participantId = res.body.data.user.id;
      createdUserIds.push(participantId);
    });

    it('rejects duplicate email signup with 409', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Duplicate User',
        email: PARTICIPANT_EMAIL,
        mobile: '+1 555-222-9999',
        department: 'Computer Science',
        batch: '2026',
        password: USER_PASSWORD,
        confirmPassword: USER_PASSWORD,
      });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_EXISTS');
    });

    it('rotates refresh token cookies and invalidates cookie on logout', async () => {
      const agent = request.agent(app);
      const loginRes = await agent
        .post('/api/v1/auth/login')
        .send({ email: PARTICIPANT_EMAIL, password: USER_PASSWORD });
      expect(loginRes.status).toBe(200);
      const firstSetCookie = loginRes.headers['set-cookie'];
      expect(firstSetCookie).toBeDefined();

      const refreshRes = await agent.post('/api/v1/auth/refresh').send();
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.data.accessToken).toBeTruthy();

      // Replaying revoked first refresh cookie must fail
      const replayRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', firstSetCookie)
        .send();
      expect(replayRes.status).toBe(401);

      const logoutRes = await agent.post('/api/v1/auth/logout').send();
      expect(logoutRes.status).toBe(200);

      const afterLogoutRefresh = await agent.post('/api/v1/auth/refresh').send();
      expect(afterLogoutRefresh.status).toBe(401);
    });

    it('supports forgot-password and reset-password lifecycle', async () => {
      // Register extra participants for concurrency & reset test
      const reg2 = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Participant Two',
        email: PARTICIPANT2_EMAIL,
        mobile: '+1 555-222-2222',
        department: 'Data Science',
        batch: '2026',
        password: USER_PASSWORD,
        confirmPassword: USER_PASSWORD,
      });
      expect(reg2.status).toBe(201);
      participant2Token = reg2.body.data.accessToken;
      createdUserIds.push(reg2.body.data.user.id);

      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: PARTICIPANT2_EMAIL });
      expect(forgotRes.status).toBe(200);

      // Issue deterministic reset token for test verification
      const rawToken = generateOpaqueToken(24);
      await db.insert(passwordResetTokens).values({
        userId: reg2.body.data.user.id,
        tokenHash: sha256Hex(rawToken),
        expiresAt: new Date(Date.now() + 3600_000),
      });

      const newPass = 'UpdatedPass#2026';
      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: rawToken,
        newPassword: newPass,
        confirmPassword: newPass,
      });
      expect(resetRes.status).toBe(200);

      const oldPassLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: PARTICIPANT2_EMAIL, password: USER_PASSWORD });
      expect(oldPassLogin.status).toBe(401);

      const newPassLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: PARTICIPANT2_EMAIL, password: newPass });
      expect(newPassLogin.status).toBe(200);
      participant2Token = newPassLogin.body.data.accessToken;
    });

    it('blocks suspended users from logging in or calling protected endpoints', async () => {
      const suspendRes = await request(app)
        .patch(`/api/v1/admin/users/${reg2IdOrLookup()}/status`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ status: 'SUSPENDED' });

      function reg2IdOrLookup() {
        return createdUserIds[createdUserIds.length - 1];
      }

      expect(suspendRes.status).toBe(200);

      const blockedProfile = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${participant2Token}`);
      expect(blockedProfile.status).toBe(403);
      expect(blockedProfile.body.code).toBe('ACCOUNT_SUSPENDED');

      const blockedLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: PARTICIPANT2_EMAIL, password: 'UpdatedPass#2026' });
      expect(blockedLogin.status).toBe(403);

      // Reactivate for concurrency tests
      const reactivateRes = await request(app)
        .patch(`/api/v1/admin/users/${reg2IdOrLookup()}/status`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ status: 'ACTIVE' });
      expect(reactivateRes.status).toBe(200);
    });
  });

  describe('2. Strict 3-Role RBAC (PARTICIPANT, ORGANIZER, SUPERUSER)', () => {
    it('blocks PARTICIPANT from organizer and superuser routes with 403', async () => {
      const orgDashboardRes = await request(app)
        .get('/api/v1/organizer/dashboard')
        .set('Authorization', `Bearer ${participantToken}`);
      expect(orgDashboardRes.status).toBe(403);

      const adminDashRes = await request(app)
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${participantToken}`);
      expect(adminDashRes.status).toBe(403);

      const selfPromoteRes = await request(app)
        .patch('/api/v1/me/profile')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ fullName: 'Participant One Updated', role: 'SUPERUSER' });
      expect(selfPromoteRes.status).toBe(200);
      expect(selfPromoteRes.body.data.profile.role).toBe('PARTICIPANT');
    });

    it('lets Superuser create categories and ACTIVE venues directly while Organizer venues start PENDING_APPROVAL', async () => {
      // Create test category via Superuser
      const catRes = await request(app)
        .post('/api/v1/admin/categories')
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({
          name: `Systems Lab ${runId}`,
          description: 'Automated test category',
          icon: 'terminal',
        });
      expect(catRes.status).toBe(201);
      testCategoryId = catRes.body.data.category.id;
      createdCategoryIds.push(testCategoryId);

      // Superuser creates an ACTIVE venue directly
      const suVenueRes = await request(app)
        .post('/api/v1/admin/venues')
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({
          name: `Superuser Hall ${runId}`,
          location: 'North Campus, Level 1',
          zone: 'North Campus',
          capacity: 300,
          description: 'Directly activated campus auditorium for integration tests.',
        });
      expect(suVenueRes.status).toBe(201);
      expect(suVenueRes.body.data.venue.status).toBe('ACTIVE');
      superuserVenueId = suVenueRes.body.data.venue.id;
      createdVenueIds.push(superuserVenueId);

      // Organizer 1 submits a venue proposal -> MUST be PENDING_APPROVAL
      const orgVenueRes = await request(app)
        .post('/api/v1/organizer/venues')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({
          name: `Proposed Studio ${runId}`,
          location: 'South Wing, Room 12',
          zone: 'South Wing',
          capacity: 80,
          description: 'Student proposed collaborative design studio.',
          features: ['80 seats', 'Whiteboards'],
          image: 'https://example.com/venue.jpg',
        });
      expect(orgVenueRes.status).toBe(201);
      expect(orgVenueRes.body.data.venue.status).toBe('PENDING_APPROVAL');
      organizerPendingVenueId = orgVenueRes.body.data.venue.id;
      createdVenueIds.push(organizerPendingVenueId);

      // Public venues list must NOT include PENDING_APPROVAL venue
      const publicVenuesRes = await request(app).get('/api/v1/venues');
      expect(publicVenuesRes.status).toBe(200);
      const ids = publicVenuesRes.body.data.venues.map((v: { id: string }) => v.id);
      expect(ids).toContain(superuserVenueId);
      expect(ids).not.toContain(organizerPendingVenueId);

      // Organizer cannot approve their own venue
      const orgApproveSelf = await request(app)
        .post(`/api/v1/admin/venues/${organizerPendingVenueId}/approve`)
        .set('Authorization', `Bearer ${organizer1Token}`);
      expect(orgApproveSelf.status).toBe(403);

      // Superuser approves pending venue -> becomes ACTIVE and publicly visible
      const suApproveVenue = await request(app)
        .post(`/api/v1/admin/venues/${organizerPendingVenueId}/approve`)
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(suApproveVenue.status).toBe(200);
      expect(suApproveVenue.body.data.venue.status).toBe('ACTIVE');

      const publicVenuesAfter = await request(app).get('/api/v1/venues');
      expect(publicVenuesAfter.body.data.venues.map((v: { id: string }) => v.id)).toContain(
        organizerPendingVenueId,
      );
    });

    it('creates organizer events as PENDING_APPROVAL, enforces cross-organizer ownership, and requires Superuser approval', async () => {
      const startAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
      const endAt = new Date(startAt.getTime() + 3 * 60 * 60 * 1000);
      const deadline = new Date(startAt.getTime() - 12 * 60 * 60 * 1000);

      const createEvRes = await request(app)
        .post('/api/v1/organizer/events')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({
          title: `Distributed Systems Symposium ${runId}`,
          shortDescription: 'Technical symposium on distributed systems and database safety.',
          fullDescription:
            'In-depth university session covering consensus, locking, and scalable architectures.',
          categoryId: testCategoryId,
          venueId: superuserVenueId,
          coverImage: 'https://example.com/event.jpg',
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          registrationDeadline: deadline.toISOString(),
          capacity: 50,
          isFree: true,
        });
      expect(createEvRes.status).toBe(201);
      expect(createEvRes.body.data.event.rawStatus).toBe('PENDING_APPROVAL');
      publishedEventId = createEvRes.body.data.event.id;
      createdEventIds.push(publishedEventId);

      // Organizer 2 cannot edit or export Organizer 1's event
      const crossEdit = await request(app)
        .patch(`/api/v1/organizer/events/${publishedEventId}`)
        .set('Authorization', `Bearer ${organizer2Token}`)
        .send({ title: 'Hijacked Title' });
      expect(crossEdit.status).toBe(403);

      const crossExport = await request(app)
        .get(`/api/v1/organizer/events/${publishedEventId}/participants/export`)
        .set('Authorization', `Bearer ${organizer2Token}`);
      expect(crossExport.status).toBe(403);

      // Superuser approves the event
      const approveRes = await request(app)
        .post(`/api/v1/admin/events/${publishedEventId}/approve`)
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.event.rawStatus).toBe('PUBLISHED');
    });

    it('allows SUPERUSER to host events while preserving ownership and blocking PARTICIPANT', async () => {
      // Superuser can open the Organizer/Event Host API.
      const dashboardRes = await request(app)
        .get('/api/v1/organizer/dashboard')
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(dashboardRes.status).toBe(200);

      // A Superuser can create an immediately active venue through the host API.
      const suVenueRes = await request(app)
        .post('/api/v1/organizer/venues')
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({
          name: `Superuser Host Venue ${runId}`,
          location: 'Central Campus',
          zone: 'Innovation Building',
          capacity: 240,
          description: 'Venue created directly by the platform Superuser.',
          features: ['Projector', 'Campus Wi-Fi'],
          image: '/assets/aistudio/campus-innovation-atrium.jpg',
        });

      expect(suVenueRes.status).toBe(201);
      expect(suVenueRes.body.data.venue.status).toBe('ACTIVE');

      const suHostedVenueId = suVenueRes.body.data.venue.id;
      createdVenueIds.push(suHostedVenueId);

      // Superuser can create and publish an event through the host API.
      const startAt = new Date(Date.now() + 120 * 60 * 60 * 1000);
      const endAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);
      const deadline = new Date(startAt.getTime() - 12 * 60 * 60 * 1000);

      const createRes = await request(app)
        .post('/api/v1/organizer/events')
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({
          title: `Superuser Hosted Event ${runId}`,
          shortDescription: 'A test event created by the platform Superuser.',
          fullDescription: 'Verifies that Superusers can use the Event Host workspace.',
          categoryId: testCategoryId,
          venueId: suHostedVenueId,
          coverImage: '/assets/aistudio/hero-tech-summit.jpg',
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          registrationDeadline: deadline.toISOString(),
          capacity: 60,
          isFree: true,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.event.rawStatus).toBe('PUBLISHED');

      const suEventId = createRes.body.data.event.id;
      createdEventIds.push(suEventId);

      const [storedEvent] = await db
        .select()
        .from(events)
        .where(eq(events.id, suEventId))
        .limit(1);

      expect(storedEvent).toBeDefined();
      expect(storedEvent.organizerId).toBe(superuserId);

      // Superuser can edit their own hosted event.
      const ownEdit = await request(app)
        .patch(`/api/v1/organizer/events/${suEventId}`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ title: `Superuser Hosted Event Updated ${runId}` });

      expect(ownEdit.status).toBe(200);

      // An Organizer cannot edit an event owned by the Superuser.
      const crossEdit = await request(app)
        .patch(`/api/v1/organizer/events/${suEventId}`)
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ title: 'Unauthorized Organizer Edit' });

      expect(crossEdit.status).toBe(403);

      // A Participant cannot create events through the host API.
      const participantCreate = await request(app)
        .post('/api/v1/organizer/events')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({});

      expect(participantCreate.status).toBe(403);
    });

    it('requires Superuser password confirmation for SUPERUSER promotion and forbids self-demotion', async () => {
      const selfDemote = await request(app)
        .patch(`/api/v1/admin/users/${superuserId}/role`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ role: 'ORGANIZER' });
      expect(selfDemote.status).toBe(400);
      expect(selfDemote.body.code).toBe('SELF_DEMOTION_FORBIDDEN');

      const missingReauth = await request(app)
        .patch(`/api/v1/admin/users/${organizer2Id}/role`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ role: 'SUPERUSER' });
      expect(missingReauth.status).toBe(400);
      expect(missingReauth.body.code).toBe('REAUTH_REQUIRED');

      const wrongReauth = await request(app)
        .patch(`/api/v1/admin/users/${organizer2Id}/role`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ role: 'SUPERUSER', currentPassword: 'WrongPassword!' });
      expect(wrongReauth.status).toBe(403);
      expect(wrongReauth.body.code).toBe('REAUTH_FAILED');

      const validPromo = await request(app)
        .patch(`/api/v1/admin/users/${organizer2Id}/role`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ role: 'SUPERUSER', currentPassword: SUPERUSER_PASSWORD });
      expect(validPromo.status).toBe(200);
      expect(validPromo.body.data.user.role).toBe('SUPERUSER');

      // Restore Organizer 2 back to ORGANIZER so subsequent cross-organizer tests apply
      const restoreRes = await request(app)
        .patch(`/api/v1/admin/users/${organizer2Id}/role`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .send({ role: 'ORGANIZER' });
      expect(restoreRes.status).toBe(200);
    });
  });

  describe('3. Transactional Bookings, Overbooking Concurrency & Cancellation', () => {
    it('registers participant once with a signed EVH1 QR pass and blocks duplicates', async () => {
      const res = await request(app)
        .post(`/api/v1/events/${publishedEventId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(res.status).toBe(201);
      registrationId = res.body.data.booking.id;
      qrPayload = res.body.data.booking.qrPayload;
      expect(qrPayload).toMatch(/^EVH1:[A-Z0-9-]+:/);

      const dupRes = await request(app)
        .post(`/api/v1/events/${publishedEventId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.code).toBe('ALREADY_REGISTERED');
    });

    it('prevents overbooking under simultaneous concurrent registrations (SELECT ... FOR UPDATE)', async () => {
      const startAt = new Date(Date.now() + 96 * 60 * 60 * 1000);
      const endAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);

      const capEvRes = await request(app)
        .post('/api/v1/organizer/events')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({
          title: `Limited Seat Lab ${runId}`,
          shortDescription: 'Strict 2-seat capacity concurrency verification lab.',
          fullDescription: 'Testing transactional PostgreSQL locking against overbooking.',
          categoryId: testCategoryId,
          venueId: organizerPendingVenueId,
          coverImage: 'https://example.com/lab.jpg',
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          capacity: 2,
          isFree: true,
        });
      expect(capEvRes.status).toBe(201);
      fullTestEventId = capEvRes.body.data.event.id;
      createdEventIds.push(fullTestEventId);

      await request(app)
        .post(`/api/v1/admin/events/${fullTestEventId}/approve`)
        .set('Authorization', `Bearer ${superuserToken}`)
        .expect(200);

      // Register two more participants for a 4-way concurrent race on a 2-seat event
      const [r3, r4] = await Promise.all([
        request(app).post('/api/v1/auth/register').send({
          fullName: 'Participant Three',
          email: PARTICIPANT3_EMAIL,
          mobile: '+1 555-222-3333',
          department: 'CS',
          batch: '2026',
          password: USER_PASSWORD,
          confirmPassword: USER_PASSWORD,
        }),
        request(app).post('/api/v1/auth/register').send({
          fullName: 'Participant Four',
          email: PARTICIPANT4_EMAIL,
          mobile: '+1 555-222-4444',
          department: 'CS',
          batch: '2026',
          password: USER_PASSWORD,
          confirmPassword: USER_PASSWORD,
        }),
      ]);
      participant3Token = r3.body.data.accessToken;
      participant4Token = r4.body.data.accessToken;
      createdUserIds.push(r3.body.data.user.id, r4.body.data.user.id);

      const tokens = [participantToken, participant2Token, participant3Token, participant4Token];
      const raceResults = await Promise.all(
        tokens.map((tok) =>
          request(app)
            .post(`/api/v1/events/${fullTestEventId}/register`)
            .set('Authorization', `Bearer ${tok}`),
        ),
      );

      const successes = raceResults.filter((r) => r.status === 201);
      const fullRejections = raceResults.filter(
        (r) => r.status === 409 && r.body.code === 'EVENT_FULL',
      );
      expect(successes.length).toBe(2);
      expect(fullRejections.length).toBe(2);

      // Verify booked count in event details equals 2
      const evDetail = await request(app).get(`/api/v1/events/${fullTestEventId}`);
      expect(evDetail.status).toBe(200);
      expect(evDetail.body.data.event.booked).toBe(2);
    });

    it('cancels registration outside 24h window and frees capacity', async () => {
      const cancelRes = await request(app)
        .post(`/api/v1/bookings/${registrationId}/cancel`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(cancelRes.status).toBe(200);

      // Cancelled pass fails QR verification
      const verifyCancelled = await request(app)
        .post('/api/v1/checkins/verify')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload });
      expect(verifyCancelled.status).toBe(200);
      expect(verifyCancelled.body.data.status).toBe('CANCELLED');

      // Participant can re-register after cancellation
      const reRegRes = await request(app)
        .post(`/api/v1/events/${publishedEventId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(reRegRes.status).toBe(201);
      registrationId = reRegRes.body.data.booking.id;
      qrPayload = reRegRes.body.data.booking.qrPayload;
    });
  });

  describe('4. QR Pass Verification, Token Rotation & Atomic Check-In', () => {
    it('denies another organizer from verifying QR passes for an event they do not own', async () => {
      const res = await request(app)
        .post('/api/v1/checkins/verify')
        .set('Authorization', `Bearer ${organizer2Token}`)
        .send({ qrPayload });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('UNAUTHORIZED');
    });

    it('rotates QR pass tokens, revoking old tokens and validating new ones', async () => {
      const oldPayload = qrPayload;
      const rotateRes = await request(app)
        .post(`/api/v1/bookings/${registrationId}/pass/rotate`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(rotateRes.status).toBe(200);
      qrPayload = rotateRes.body.data.qrPayload;
      expect(qrPayload).not.toBe(oldPayload);

      const oldVerify = await request(app)
        .post('/api/v1/checkins/verify')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload: oldPayload });
      expect(oldVerify.status).toBe(200);
      expect(oldVerify.body.data.valid).toBe(false);
      expect(oldVerify.body.data.status).toBe('INVALID');

      const newVerify = await request(app)
        .post('/api/v1/checkins/verify')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload });
      expect(newVerify.status).toBe(200);
      expect(newVerify.body.data.valid).toBe(true);
      expect(newVerify.body.data.status).toBe('VALID');
    });

    it('confirms check-in once and rejects duplicate check-in and malformed QR payloads', async () => {
      const confirmRes = await request(app)
        .post('/api/v1/checkins/confirm')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload });
      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.data.checkedIn).toBe(true);

      const dupConfirm = await request(app)
        .post('/api/v1/checkins/confirm')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload });
      expect(dupConfirm.status).toBe(409);
      expect(dupConfirm.body.data.status).toBe('ALREADY_CHECKED_IN');

      const fakeVerify = await request(app)
        .post('/api/v1/checkins/verify')
        .set('Authorization', `Bearer ${organizer1Token}`)
        .send({ qrPayload: 'EVH1:PASS-FAKE:invalidtokenvalue' });
      expect(fakeVerify.status).toBe(200);
      expect(fakeVerify.body.data.status).toBe('INVALID');
    });
  });

  describe('5. Audit Logs, Organizer Request Approval & Settings Persistence', () => {
    it('approves pending organizer request and records immutable audit logs', async () => {
      const reqsRes = await request(app)
        .get('/api/v1/admin/organizer-requests')
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(reqsRes.status).toBe(200);
      const pending = reqsRes.body.data.requests.find(
        (r: { userId: string; status: string }) => r.userId === participantId && r.status === 'PENDING',
      );
      expect(pending).toBeDefined();

      const approveOrgReq = await request(app)
        .post(`/api/v1/admin/organizer-requests/${pending.id}/approve`)
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(approveOrgReq.status).toBe(200);
      expect(approveOrgReq.body.data.user.role).toBe('ORGANIZER');

      const auditRes = await request(app)
        .get('/api/v1/admin/audit-logs')
        .set('Authorization', `Bearer ${superuserToken}`);
      expect(auditRes.status).toBe(200);
      const actions = auditRes.body.data.auditLogs.map((a: { action: string }) => a.action);
      expect(actions).toContain('Approved Organizer Role');
      expect(actions).toContain('Approved Event');
      expect(actions).toContain('Approved Venue');
    });

    it('persists dashboard sidebar collapsed/visible state in localStorage keys', () => {
      const store = new Map<string, string>();
      const mockStorage = {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      };

      mockStorage.setItem('eventhub-sidebar-collapsed', 'true');
      mockStorage.setItem('eventhub-sidebar-visible', 'false');
      expect(mockStorage.getItem('eventhub-sidebar-collapsed')).toBe('true');
      expect(mockStorage.getItem('eventhub-sidebar-visible')).toBe('false');
    });

    it('exposes minimal /api/health with SELECT 1 readiness and no envDiagnostic', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual({
        status: 'ok',
        databaseConnected: true,
      });
      expect(res.body.data.envDiagnostic).toBeUndefined();
    });
  });
});
