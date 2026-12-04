export type PageRoute =
  | 'home'
  | 'events'
  | 'event-details'
  | 'venues'
  | 'auth'
  | 'signup'
  | 'participant'
  | 'organizer'
  | 'admin';

export type DemoRole = 'guest' | 'participant' | 'organizer' | 'admin';

export type EventStatus = 'Published' | 'Pending Approval' | 'Draft';

export interface AgendaItem {
  time: string;
  title: string;
  speaker: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  category: string;
  filterCategory: string;
  dateBadge: string;
  dateFull: string;
  timeRange: string;
  scheduleShort: string;
  deadline: string;
  dateWindow: 'today' | 'week' | 'upcoming' | 'past';
  venue: string;
  venueDetails: string;
  venueImage: string;
  booked: number;
  capacity: number;
  free: boolean;
  popular: boolean;
  featured?: boolean;
  status: EventStatus;
  organizerName: string;
  organizerClub: string;
  organizerInitials: string;
  organizerBio: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  agenda: AgendaItem[];
}

export interface CampusVenue {
  id: string;
  name: string;
  location: string;
  zone: string;
  capacity: number;
  status: 'Available' | 'High Demand';
  description: string;
  features: string[];
  upcomingCount: number;
  image: string;
}

export interface BookingRecord {
  id: string;
  passId: string;
  eventId: string;
  eventTitle: string;
  schedule: string;
  venue: string;
  image: string;
  status: 'Active' | 'Completed' | 'Cancelled';
  checkedIn: boolean;
  participantName: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  unread: boolean;
  timestamp: string;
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

export interface OrganizerRequest {
  id: string;
  applicant: string;
  email: string;
  department: string;
  clubName: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Declined';
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  department: string;
  batch: string;
  role: 'Participant' | 'Organizer' | 'Admin';
  status: 'Active' | 'Suspended';
}

export interface AuditLogEntry {
  id: string;
  administrator: string;
  action: string;
  resource: string;
  timestamp: string;
}

export interface PlatformSettings {
  requireAdminApproval: boolean;
  allow24hCancellation: boolean;
  autoGenerateQrPasses: boolean;
}

export interface UserProfile {
  fullName: string;
  email: string;
  department: string;
  batch: string;
  mobile: string;
  remindersEnabled: boolean;
}
