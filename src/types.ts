export type UserRole = 'PARTICIPANT' | 'ORGANIZER' | 'SUPERUSER';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export type PageRoute =
  | 'home'
  | 'events'
  | 'event-details'
  | 'venues'
  | 'auth'
  | 'signup'
  | 'participant'
  | 'organizer'
  | 'admin'
  | 'unauthorized';

export type AdminSubRoute =
  | 'overview'
  | 'users'
  | 'events'
  | 'pending-approvals'
  | 'organizer-requests'
  | 'venues'
  | 'categories'
  | 'registrations'
  | 'checkins'
  | 'analytics'
  | 'settings'
  | 'audit-logs';

export type EventStatus =
  | 'Published'
  | 'Pending Approval'
  | 'Draft'
  | 'Rejected'
  | 'Cancelled'
  | 'Completed';

export interface AgendaItem {
  time: string;
  title: string;
  speaker: string;
}

export interface CampusEvent {
  id: string;
  slug?: string;
  title: string;
  categoryId: string;
  category: string;
  filterCategory: string;
  dateBadge: string;
  dateFull: string;
  timeRange: string;
  scheduleShort: string;
  deadline: string;
  dateWindow: 'today' | 'week' | 'upcoming' | 'past';
  startAt?: string;
  endAt?: string;
  venueId: string;
  venue: string;
  venueDetails: string;
  venueImage: string;
  booked: number;
  capacity: number;
  free: boolean;
  popular: boolean;
  featured?: boolean;
  status: EventStatus;
  rawStatus?: string;
  rejectionReason?: string | null;
  organizerId?: string;
  organizerName: string;
  organizerClub: string;
  organizerInitials: string;
  organizerBio: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  agenda: AgendaItem[];
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  active: boolean;
  eventCount?: number;
}

export interface CampusVenue {
  id: string;
  name: string;
  location: string;
  zone: string;
  capacity: number;
  status: 'PENDING_APPROVAL' | 'ACTIVE' | 'REJECTED' | 'INACTIVE';
  demandStatus?: 'Available' | 'High Demand';
  description: string;
  features: string[];
  upcomingCount: number;
  image: string;
  rejectionReason?: string | null;
  creatorName?: string;
}

export interface BookingRecord {
  id: string;
  passId: string;
  passCode: string;
  qrPayload: string | null;
  eventId: string;
  eventTitle: string;
  schedule: string;
  venue: string;
  image: string;
  status: 'Active' | 'Completed' | 'Cancelled';
  rawStatus: string;
  checkedIn: boolean;
  participantName: string;
  startAt?: string;
  endAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  department: string;
  batch: string;
  eventId: string;
  eventTitle: string;
  passId: string;
  checkInStatus: 'Checked In' | 'Registered';
}

export interface OrganizerRequestRecord {
  id: string;
  userId?: string;
  applicant?: string;
  email?: string;
  department?: string;
  clubName: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNotes?: string | null;
  createdAt?: string;
}

export interface PlatformUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  department: string;
  batch: string;
  clubName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  remindersEnabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  administrator: string;
  action: string;
  resourceType?: string;
  resource: string;
  timestamp: string;
}

export interface PlatformSettings {
  platformName: string;
  defaultTimezone: string;
  requireAdminApproval: boolean;
  allow24hCancellation: boolean;
  cancellationPolicy: string;
  autoGenerateQrPasses: boolean;
}

export interface PublicStats {
  publishedEvents: number;
  totalRegistrations: number;
  totalVenues: number;
  totalOrganizers: number;
  seatUtilization: number;
}
