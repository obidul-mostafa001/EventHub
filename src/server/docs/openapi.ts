export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EventHub API',
    version: '1.0.0',
    description:
      'University & Enterprise Event Management Platform REST API with strict 3-role RBAC (PARTICIPANT, ORGANIZER, SUPERUSER), transactional seat reservations, cryptographic QR check-ins, and Superuser audit logging.',
  },
  servers: [
    { url: '/api/v1', description: 'Current host API v1' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new PARTICIPANT account (optionally with an Organizer request)',
        responses: { '201': { description: 'Registered as PARTICIPANT' }, '409': { description: 'Email exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate with email and password',
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' }, '403': { description: 'Account suspended' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate HTTP-only refresh token and issue fresh JWT access token',
        responses: { '200': { description: 'Refreshed' }, '401': { description: 'Missing or invalid refresh cookie' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke refresh token and clear session cookie',
        responses: { '200': { description: 'Signed out' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        summary: 'Get authenticated user profile and organizer request status',
        responses: { '200': { description: 'Authenticated user' } },
      },
    },
    '/events': {
      get: {
        tags: ['Public Events'],
        summary: 'Browse, search, filter, sort, and paginate published events',
        responses: { '200': { description: 'Published events list' } },
      },
    },
    '/events/featured': {
      get: {
        tags: ['Public Events'],
        summary: 'Get featured published events',
        responses: { '200': { description: 'Featured events' } },
      },
    },
    '/events/{id}': {
      get: {
        tags: ['Public Events'],
        summary: 'Get event details',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Event details' }, '404': { description: 'Not found' } },
      },
    },
    '/events/{eventId}/register': {
      post: {
        tags: ['Registrations & Passes'],
        security: [{ bearerAuth: [] }],
        summary: 'Transactionally reserve a seat and generate a cryptographic QR pass',
        parameters: [{ name: 'eventId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Registration confirmed' }, '409': { description: 'Full or duplicate' } },
      },
    },
    '/me/bookings': {
      get: {
        tags: ['Participant'],
        security: [{ bearerAuth: [] }],
        summary: 'List authenticated user bookings',
        responses: { '200': { description: 'Bookings list' } },
      },
    },
    '/bookings/{id}/cancel': {
      post: {
        tags: ['Registrations & Passes'],
        security: [{ bearerAuth: [] }],
        summary: 'Cancel booking if permitted by cancellation policy',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Cancelled' } },
      },
    },
    '/bookings/{id}/pass': {
      get: {
        tags: ['Registrations & Passes'],
        security: [{ bearerAuth: [] }],
        summary: 'Get QR pass payload for a valid booking',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'QR pass payload' } },
      },
    },
    '/me/organizer-request': {
      post: {
        tags: ['Participant'],
        security: [{ bearerAuth: [] }],
        summary: 'Submit an application to upgrade from PARTICIPANT to ORGANIZER',
        responses: { '201': { description: 'Application submitted' }, '409': { description: 'Pending request already exists' } },
      },
    },
    '/organizer/events': {
      get: {
        tags: ['Organizer'],
        security: [{ bearerAuth: [] }],
        summary: 'List events owned by authenticated Organizer',
        responses: { '200': { description: 'Organizer events' }, '403': { description: 'Organizer role required' } },
      },
      post: {
        tags: ['Organizer'],
        security: [{ bearerAuth: [] }],
        summary: 'Create a new event (ORGANIZER or SUPERUSER)',
        responses: { '201': { description: 'Event created' }, '403': { description: 'Organizer role required' }, '409': { description: 'Venue conflict' } },
      },
    },
    '/organizer/venues': {
      post: {
        tags: ['Organizer'],
        security: [{ bearerAuth: [] }],
        summary: 'Propose a new campus venue (starts as PENDING_APPROVAL)',
        responses: { '201': { description: 'Venue submitted' } },
      },
    },
    '/checkins/verify': {
      post: {
        tags: ['Check-In'],
        security: [{ bearerAuth: [] }],
        summary: 'Verify a QR pass token without committing check-in',
        responses: { '200': { description: 'Verification status (VALID, ALREADY_CHECKED_IN, CANCELLED, INVALID)' } },
      },
    },
    '/checkins/confirm': {
      post: {
        tags: ['Check-In'],
        security: [{ bearerAuth: [] }],
        summary: 'Transactionally confirm attendee check-in and prevent duplicates',
        responses: { '200': { description: 'Checked in' }, '409': { description: 'Already checked in' } },
      },
    },
    '/admin/dashboard': {
      get: {
        tags: ['Superuser Admin'],
        security: [{ bearerAuth: [] }],
        summary: 'Platform-wide statistics and analytics (SUPERUSER only)',
        responses: { '200': { description: 'Admin dashboard metrics' }, '403': { description: 'SUPERUSER required' } },
      },
    },
    '/admin/organizer-requests/{id}/approve': {
      post: {
        tags: ['Superuser Admin'],
        security: [{ bearerAuth: [] }],
        summary: 'Approve a participant organizer request (SUPERUSER only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Approved' } },
      },
    },
    '/admin/venues/{id}/approve': {
      post: {
        tags: ['Superuser Admin'],
        security: [{ bearerAuth: [] }],
        summary: 'Approve an organizer-submitted venue (SUPERUSER only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Venue activated' } },
      },
    },
    '/admin/audit-logs': {
      get: {
        tags: ['Superuser Admin'],
        security: [{ bearerAuth: [] }],
        summary: 'View immutable Superuser audit log records',
        responses: { '200': { description: 'Audit logs' } },
      },
    },
  },
};
