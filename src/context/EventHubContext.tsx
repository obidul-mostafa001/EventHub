import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, apiFetch, getAccessToken, getApiBaseUrl, setAccessToken, tryRefreshToken } from '../lib/api';
import type {
  AdminSubRoute,
  AuditLogEntry,
  BookingRecord,
  CampusEvent,
  CampusVenue,
  CategoryRecord,
  NotificationItem,
  OrganizerRequestRecord,
  PageRoute,
  ParticipantRow,
  PlatformSettings,
  PlatformUser,
  PublicStats,
  UserRole,
} from '../types';

export interface CreateEventPayload {
  title: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: string;
  venueId: string;
  coverImage: string;
  startAt: string;
  endAt: string;
  registrationDeadline?: string;
  capacity: number;
  isFree: boolean;
  asDraft?: boolean;
  agenda?: Array<{ time: string; title: string; speaker: string }>;
}

export interface VenueDraftPayload {
  name: string;
  location: string;
  zone: string;
  capacity: number;
  description: string;
  features: string[];
  image: string;
}

export interface OrganizerDashboardStats {
  totalEvents: number;
  publishedEvents: number;
  pendingEvents: number;
  draftEvents: number;
  totalRegistrations: number;
  totalCheckedIn: number;
  seatUtilization: number;
  attendanceRate: number;
}

export interface AdminDashboardStats {
  totalMembers: number;
  totalParticipants: number;
  totalOrganizers: number;
  totalEvents: number;
  publishedEvents: number;
  pendingEvents: number;
  totalVenues: number;
  pendingVenues: number;
  activeBookings: number;
  cancelledBookings: number;
  totalCheckIns: number;
  pendingOrganizerRequests: number;
}

export interface QrCheckResult {
  status: 'VALID' | 'ALREADY_CHECKED_IN' | 'CANCELLED' | 'INVALID' | 'UNAUTHORIZED';
  valid: boolean;
  checkedIn?: boolean;
  message: string;
  passCode?: string;
  eventId?: string;
  eventTitle?: string;
  venue?: string;
  checkedInAt?: string;
  participant?: {
    id: string;
    fullName: string;
    email: string;
    department: string;
    batch?: string;
  };
}

export interface AdminRegistrationRow {
  id: string;
  eventId: string;
  eventTitle: string;
  participantName: string;
  participantEmail: string;
  department: string;
  passCode: string;
  status: string;
  registeredAt: string;
  checkedInAt: string | null;
  cancelledAt: string | null;
}

export interface AdminCheckInRow {
  checkIn: {
    id: string;
    registrationId: string;
    eventId: string;
    checkedInAt: string;
    notes: string | null;
  };
  eventTitle: string;
  participantName: string;
  participantEmail: string;
  passCode: string;
}

interface NavigateOptions {
  eventId?: string;
  category?: string;
  venue?: string;
  adminSubRoute?: AdminSubRoute;
}

interface EventHubContextValue {
  route: PageRoute;
  adminSubRoute: AdminSubRoute;
  selectedEventId: string;
  discoveryCategoryPreset: string;
  discoveryVenuePreset: string;
  navigate: (route: PageRoute, opts?: NavigateOptions) => void;

  theme: 'dark' | 'light';
  toggleTheme: () => void;

  user: PlatformUser | null;
  role: UserRole | null;
  authLoading: boolean;
  organizerRequest: OrganizerRequestRecord | null;

  events: CampusEvent[];
  featuredEvent: CampusEvent | null;
  venues: CampusVenue[];
  categories: CategoryRecord[];
  publicStats: PublicStats;
  bookings: BookingRecord[];
  savedEventIds: string[];
  notifications: NotificationItem[];

  // Auth
  login: (email: string, password: string) => Promise<PlatformUser>;
  register: (payload: {
    fullName: string;
    email: string;
    mobile: string;
    department: string;
    batch: string;
    password: string;
    confirmPassword: string;
    wantsOrganizer: boolean;
    clubName?: string;
    reason?: string;
  }) => Promise<{ user: PlatformUser; organizerRequest: OrganizerRequestRecord | null }>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ emailSent: boolean; message: string }>;
  resetPassword: (token: string, newPassword: string, confirmPassword: string) => Promise<void>;

  // Data refreshers
  refreshPublicData: () => Promise<void>;
  refreshParticipantData: () => Promise<void>;
  fetchEventById: (id: string) => Promise<CampusEvent | null>;

  // Participant actions
  registerForEvent: (eventId: string) => Promise<BookingRecord | null>;
  cancelBooking: (bookingIdOrEventId: string) => Promise<void>;
  rotatePassToken: (bookingId: string) => Promise<string | null>;
  toggleSaveEvent: (eventId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateProfile: (next: Partial<PlatformUser>) => Promise<void>;
  submitOrganizerRequest: (clubName: string, reason: string) => Promise<OrganizerRequestRecord>;

  // Organizer state & actions
  organizerStats: OrganizerDashboardStats | null;
  organizerTrends: Array<{ label: string; count: number }>;
  organizerEvents: CampusEvent[];
  organizerParticipants: ParticipantRow[];
  submittedVenues: CampusVenue[];
  loadOrganizerDashboard: () => Promise<void>;
  createOrganizerEvent: (payload: CreateEventPayload) => Promise<CampusEvent>;
  updateOrganizerEvent: (id: string, payload: Partial<CreateEventPayload>) => Promise<CampusEvent>;
  submitOrganizerEvent: (id: string) => Promise<CampusEvent>;
  deleteOrganizerEvent: (id: string) => Promise<void>;
  proposeVenue: (payload: VenueDraftPayload) => Promise<CampusVenue>;
  updatePendingVenue: (id: string, payload: Partial<VenueDraftPayload>) => Promise<CampusVenue>;
  submitPendingVenue: (id: string) => Promise<CampusVenue>;
  withdrawPendingVenue: (id: string) => Promise<void>;
  loadEventParticipants: (eventId: string) => Promise<ParticipantRow[]>;
  exportEventParticipantsCsv: (eventId: string, eventTitle: string) => Promise<void>;
  verifyQrPassCode: (qrPayload: string) => Promise<QrCheckResult>;
  confirmQrCheckIn: (qrPayload: string) => Promise<QrCheckResult>;
  uploadImage: (file: File) => Promise<string>;

  // Superuser Admin state & actions
  adminStats: AdminDashboardStats | null;
  adminTrends: Array<{ label: string; count: number }>;
  adminPopularCategories: Array<{ id: string; name: string; registrations: number; percentage: number }>;
  adminVenueUtilization: Array<{ id: string; name: string; eventCount: number; utilization: number }>;
  adminOrganizerActivity: Array<{ id: string; name: string; clubName: string; eventsHosted: number }>;
  adminUsers: PlatformUser[];
  adminEvents: CampusEvent[];
  adminPendingEvents: CampusEvent[];
  adminOrganizerRequests: OrganizerRequestRecord[];
  adminVenues: CampusVenue[];
  adminCategories: CategoryRecord[];
  adminRegistrations: AdminRegistrationRow[];
  adminCheckIns: AdminCheckInRow[];
  adminAuditLogs: AuditLogEntry[];
  adminSettings: PlatformSettings;
  loadAdminDashboard: () => Promise<void>;
  loadAdminAllData: () => Promise<void>;
  approveEvent: (eventId: string) => Promise<void>;
  rejectEvent: (eventId: string, reason?: string) => Promise<void>;
  updateEventStatus: (eventId: string, status: string) => Promise<void>;
  toggleEventFeatured: (eventId: string, isFeatured: boolean) => Promise<void>;
  approveOrganizerRequest: (reqId: string) => Promise<void>;
  rejectOrganizerRequest: (reqId: string, reason?: string) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole, currentPassword?: string) => Promise<void>;
  updateUserStatus: (userId: string, status: 'ACTIVE' | 'SUSPENDED') => Promise<void>;
  addAdminVenue: (payload: VenueDraftPayload) => Promise<CampusVenue>;
  approveVenue: (venueId: string) => Promise<void>;
  rejectVenue: (venueId: string, reason?: string) => Promise<void>;
  updateVenue: (venueId: string, payload: Partial<VenueDraftPayload> & { status?: string }) => Promise<void>;
  deleteVenue: (venueId: string) => Promise<void>;
  addCategory: (payload: { name: string; description?: string; icon?: string }) => Promise<void>;
  toggleCategory: (categoryId: string, active: boolean) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  updateSettings: (next: Partial<PlatformSettings>) => Promise<void>;
  broadcastNotification: (
    title: string,
    message: string,
    roleFilter: 'ALL' | 'PARTICIPANT' | 'ORGANIZER',
  ) => Promise<number>;

  qrModalBooking: BookingRecord | null;
  openQrModalForEvent: (eventId: string) => void;
  openQrModalForBooking: (booking: BookingRecord) => void;
  closeQrModal: () => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const EventHubContext = createContext<EventHubContextValue | null>(null);

const ADMIN_SUBROUTES: AdminSubRoute[] = [
  'overview',
  'users',
  'events',
  'pending-approvals',
  'organizer-requests',
  'venues',
  'categories',
  'registrations',
  'checkins',
  'analytics',
  'settings',
  'audit-logs',
];

function parseLocation(): {
  route: PageRoute;
  adminSubRoute: AdminSubRoute;
  eventId?: string;
} {
  try {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];

    const rawPath = pathname !== '/' ? pathname : hash ? `/${hash}` : '/';
    const parts = rawPath.split('/').filter(Boolean);

    if (parts.length === 0 || parts[0] === 'home') {
      return { route: 'home', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'events') {
      if (parts[1]) {
        return { route: 'event-details', adminSubRoute: 'overview', eventId: parts[1] };
      }
      return { route: 'events', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'event-details') {
      return { route: 'event-details', adminSubRoute: 'overview', eventId: parts[1] };
    }
    if (parts[0] === 'venues') {
      return { route: 'venues', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'login' || parts[0] === 'auth' || parts[0] === 'reset-password') {
      return { route: 'auth', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'signup') {
      return { route: 'signup', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'dashboard' || parts[0] === 'participant') {
      return { route: 'participant', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'organizer') {
      return { route: 'organizer', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'unauthorized') {
      return { route: 'unauthorized', adminSubRoute: 'overview' };
    }
    if (parts[0] === 'admin') {
      const sub = parts[1] as AdminSubRoute | undefined;
      return {
        route: 'admin',
        adminSubRoute: sub && ADMIN_SUBROUTES.includes(sub) ? sub : 'overview',
      };
    }
  } catch {
    // ignore
  }
  return { route: 'home', adminSubRoute: 'overview' };
}

function buildUrlForRoute(
  nextRoute: PageRoute,
  opts?: NavigateOptions,
  currentEventId?: string,
  currentAdminSub?: AdminSubRoute,
): string {
  switch (nextRoute) {
    case 'home':
      return '/';
    case 'events':
      return '/events';
    case 'event-details': {
      const eid = opts?.eventId || currentEventId;
      return eid ? `/events/${eid}` : '/events';
    }
    case 'venues':
      return '/venues';
    case 'auth':
      return '/login';
    case 'signup':
      return '/signup';
    case 'participant':
      return '/dashboard';
    case 'organizer':
      return '/organizer';
    case 'admin': {
      const sub = opts?.adminSubRoute ?? currentAdminSub ?? 'overview';
      return sub === 'overview' ? '/admin' : `/admin/${sub}`;
    }
    case 'unauthorized':
      return '/unauthorized';
  }
}

function getInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem('eventhub-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'EventHub Campus',
  defaultTimezone: 'Asia/Singapore',
  requireAdminApproval: true,
  allow24hCancellation: true,
  cancellationPolicy: 'Participants may cancel bookings up to 24 hours before event start.',
  autoGenerateQrPasses: true,
};

export function EventHubProvider({ children }: { children: React.ReactNode }) {
  const initialLoc = parseLocation();

  const [route, setRoute] = useState<PageRoute>(initialLoc.route);
  const [adminSubRoute, setAdminSubRoute] = useState<AdminSubRoute>(initialLoc.adminSubRoute);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialLoc.eventId ?? '');
  const [discoveryCategoryPreset, setDiscoveryCategoryPreset] = useState<string>('all');
  const [discoveryVenuePreset, setDiscoveryVenuePreset] = useState<string>('all');

  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [organizerRequest, setOrganizerRequest] = useState<OrganizerRequestRecord | null>(null);

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [featuredEvent, setFeaturedEvent] = useState<CampusEvent | null>(null);
  const [venues, setVenues] = useState<CampusVenue[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [publicStats, setPublicStats] = useState<PublicStats>({
    publishedEvents: 0,
    totalRegistrations: 0,
    totalVenues: 0,
    totalOrganizers: 0,
    seatUtilization: 0,
  });

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [savedEventIds, setSavedEventIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Organizer state
  const [organizerStats, setOrganizerStats] = useState<OrganizerDashboardStats | null>(null);
  const [organizerTrends, setOrganizerTrends] = useState<Array<{ label: string; count: number }>>([]);
  const [organizerEvents, setOrganizerEvents] = useState<CampusEvent[]>([]);
  const [organizerParticipants, setOrganizerParticipants] = useState<ParticipantRow[]>([]);
  const [submittedVenues, setSubmittedVenues] = useState<CampusVenue[]>([]);

  // Admin state
  const [adminStats, setAdminStats] = useState<AdminDashboardStats | null>(null);
  const [adminTrends, setAdminTrends] = useState<Array<{ label: string; count: number }>>([]);
  const [adminPopularCategories, setAdminPopularCategories] = useState<
    Array<{ id: string; name: string; registrations: number; percentage: number }>
  >([]);
  const [adminVenueUtilization, setAdminVenueUtilization] = useState<
    Array<{ id: string; name: string; eventCount: number; utilization: number }>
  >([]);
  const [adminOrganizerActivity, setAdminOrganizerActivity] = useState<
    Array<{ id: string; name: string; clubName: string; eventsHosted: number }>
  >([]);
  const [adminUsers, setAdminUsers] = useState<PlatformUser[]>([]);
  const [adminEvents, setAdminEvents] = useState<CampusEvent[]>([]);
  const [adminPendingEvents, setAdminPendingEvents] = useState<CampusEvent[]>([]);
  const [adminOrganizerRequests, setAdminOrganizerRequests] = useState<OrganizerRequestRecord[]>([]);
  const [adminVenues, setAdminVenues] = useState<CampusVenue[]>([]);
  const [adminCategories, setAdminCategories] = useState<CategoryRecord[]>([]);
  const [adminRegistrations, setAdminRegistrations] = useState<AdminRegistrationRow[]>([]);
  const [adminCheckIns, setAdminCheckIns] = useState<AdminCheckInRow[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditLogEntry[]>([]);
  const [adminSettings, setAdminSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);

  const [qrModalBooking, setQrModalBooking] = useState<BookingRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('eventhub-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocation();
      setRoute(parsed.route);
      setAdminSubRoute(parsed.adminSubRoute);
      if (parsed.eventId) setSelectedEventId(parsed.eventId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (nextRoute: PageRoute, opts?: NavigateOptions) => {
      if (opts?.eventId) setSelectedEventId(opts.eventId);
      if (opts?.category !== undefined) setDiscoveryCategoryPreset(opts.category);
      if (opts?.venue !== undefined) setDiscoveryVenuePreset(opts.venue);
      if (opts?.adminSubRoute) setAdminSubRoute(opts.adminSubRoute);
      setRoute(nextRoute);
      try {
        const nextUrl = buildUrlForRoute(nextRoute, opts, selectedEventId, adminSubRoute);
        if (window.location.pathname + window.location.search !== nextUrl) {
          window.history.pushState({}, '', nextUrl);
        }
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [selectedEventId, adminSubRoute],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const [eventsRes, featuredRes, venuesRes, catsRes, statsRes] = await Promise.all([
        apiFetch<{ events: CampusEvent[] }>('/api/v1/events?limit=50', { skipAuthRefresh: true }),
        apiFetch<{ events: CampusEvent[] }>('/api/v1/events/featured', { skipAuthRefresh: true }),
        apiFetch<{ venues: CampusVenue[] }>('/api/v1/venues', { skipAuthRefresh: true }),
        apiFetch<{ categories: CategoryRecord[] }>('/api/v1/categories', { skipAuthRefresh: true }),
        apiFetch<PublicStats>('/api/v1/stats', { skipAuthRefresh: true }),
      ]);
      setEvents(eventsRes.events);
      setFeaturedEvent(featuredRes.events[0] ?? eventsRes.events[0] ?? null);
      setVenues(venuesRes.venues);
      setCategories(catsRes.categories);
      setPublicStats(statsRes);
      setSelectedEventId((prev) => prev || featuredRes.events[0]?.id || eventsRes.events[0]?.id || '');
    } catch {
      // ignore initial transient errors
    }
  }, []);

  const refreshParticipantData = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const dash = await apiFetch<{
        bookings: BookingRecord[];
        savedEventIds: string[];
        notifications: NotificationItem[];
        organizerRequest: OrganizerRequestRecord | null;
      }>('/api/v1/me/dashboard');
      setBookings(dash.bookings);
      setSavedEventIds(dash.savedEventIds);
      setNotifications(dash.notifications);
      setOrganizerRequest(dash.organizerRequest);
    } catch {
      // ignore if logged out
    }
  }, []);

  // Bootstrap session + public data
  useEffect(() => {
    let active = true;
    (async () => {
      await refreshPublicData();
      const token = await tryRefreshToken();
      if (!active) return;
      if (token) {
        try {
          const me = await apiFetch<{
            user: PlatformUser;
            organizerRequest: OrganizerRequestRecord | null;
          }>('/api/v1/auth/me');
          if (!active) return;
          setUser(me.user);
          setOrganizerRequest(me.organizerRequest);
          await refreshParticipantData();
        } catch {
          setAccessToken(null);
          if (active) setUser(null);
        }
      }
      if (active) setAuthLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshPublicData, refreshParticipantData]);

  const fetchEventById = useCallback(async (id: string): Promise<CampusEvent | null> => {
    try {
      const res = await apiFetch<{ event: CampusEvent }>(`/api/v1/events/${id}`);
      return res.event;
    } catch {
      return null;
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<PlatformUser> => {
      const res = await apiFetch<{ accessToken: string; user: PlatformUser }>(
        '/api/v1/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
          skipAuthRefresh: true,
        },
      );
      setAccessToken(res.accessToken);
      setUser(res.user);
      await refreshParticipantData();
      return res.user;
    },
    [refreshParticipantData],
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      mobile: string;
      department: string;
      batch: string;
      password: string;
      confirmPassword: string;
      wantsOrganizer: boolean;
      clubName?: string;
      reason?: string;
    }) => {
      const res = await apiFetch<{
        accessToken: string;
        user: PlatformUser;
        organizerRequest: OrganizerRequestRecord | null;
      }>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuthRefresh: true,
      });
      setAccessToken(res.accessToken);
      setUser(res.user);
      setOrganizerRequest(res.organizerRequest);
      await refreshParticipantData();
      return { user: res.user, organizerRequest: res.organizerRequest };
    },
    [refreshParticipantData],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST', skipAuthRefresh: true });
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
    setOrganizerRequest(null);
    setBookings([]);
    setSavedEventIds([]);
    setNotifications([]);
    setOrganizerStats(null);
    setOrganizerEvents([]);
    setOrganizerParticipants([]);
    setSubmittedVenues([]);
    setAdminStats(null);
    setAdminUsers([]);
    setAdminEvents([]);
    setAdminPendingEvents([]);
    setAdminOrganizerRequests([]);
    setAdminAuditLogs([]);
    showToast('Signed out');
    navigate('home');
  }, [navigate, showToast]);

  const forgotPassword = useCallback(async (email: string) => {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/forgot-password`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'EventHub-Client',
      },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    if (!res.ok || json.success === false) {
      throw new ApiError(res.status, json.code || 'API_ERROR', json.message || 'Request failed');
    }
    return {
      emailSent: Boolean(json?.data?.emailSent),
      message: json.message as string,
    };
  }, []);

  const resetPassword = useCallback(
    async (token: string, newPassword: string, confirmPassword: string) => {
      await apiFetch('/api/v1/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword, confirmPassword }),
        skipAuthRefresh: true,
      });
    },
    [],
  );

  const registerForEvent = useCallback(
    async (eventId: string): Promise<BookingRecord | null> => {
      if (!user) {
        showToast('Please sign in to register for events');
        navigate('auth');
        return null;
      }
      if (user.role === 'SUPERUSER') {
        showToast('Superusers use the Admin Panel to manage events rather than registering as attendees.');
        return null;
      }
      const existing = bookings.find((b) => b.eventId === eventId && b.status === 'Active');
      if (existing) {
        setQrModalBooking(existing);
        return existing;
      }
      try {
        const res = await apiFetch<{ booking: BookingRecord }>(`/api/v1/events/${eventId}/register`, {
          method: 'POST',
        });
        await Promise.all([refreshParticipantData(), refreshPublicData()]);
        showToast(`Registered for ${res.booking.eventTitle}`);
        return res.booking;
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Unable to complete registration.';
        showToast(msg);
        return null;
      }
    },
    [user, bookings, navigate, refreshParticipantData, refreshPublicData, showToast],
  );

  const cancelBooking = useCallback(
    async (bookingIdOrEventId: string) => {
      const target = bookings.find(
        (b) =>
          (b.id === bookingIdOrEventId || b.eventId === bookingIdOrEventId) &&
          b.status === 'Active',
      );
      if (!target) return;
      try {
        await apiFetch(`/api/v1/bookings/${target.id}/cancel`, { method: 'POST' });
        await Promise.all([refreshParticipantData(), refreshPublicData()]);
        showToast(`Cancelled booking for ${target.eventTitle}`);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Cancellation failed.');
      }
    },
    [bookings, refreshParticipantData, refreshPublicData, showToast],
  );

  const rotatePassToken = useCallback(
    async (bookingId: string): Promise<string | null> => {
      try {
        const res = await apiFetch<{ qrPayload: string }>(`/api/v1/bookings/${bookingId}/pass/rotate`, {
          method: 'POST',
        });
        await refreshParticipantData();
        setQrModalBooking((prev) =>
          prev && prev.id === bookingId ? { ...prev, qrPayload: res.qrPayload } : prev,
        );
        showToast('QR pass token rotated. Previous token revoked.');
        return res.qrPayload;
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Unable to rotate QR pass.');
        return null;
      }
    },
    [refreshParticipantData, showToast],
  );

  const toggleSaveEvent = useCallback(
    async (eventId: string) => {
      if (!user) {
        showToast('Please sign in to save events');
        navigate('auth');
        return;
      }
      const isSaved = savedEventIds.includes(eventId);
      try {
        await apiFetch(`/api/v1/me/saved-events/${eventId}`, {
          method: isSaved ? 'DELETE' : 'POST',
        });
        setSavedEventIds((prev) =>
          isSaved ? prev.filter((id) => id !== eventId) : [...prev, eventId],
        );
        showToast(isSaved ? 'Removed from Saved Events' : 'Saved event to your list');
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not update saved events.');
      }
    },
    [user, savedEventIds, navigate, showToast],
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await apiFetch(`/api/v1/me/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    try {
      await apiFetch('/api/v1/me/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All notifications marked as read');
    } catch {
      // ignore
    }
  }, [user, showToast]);

  const updateProfile = useCallback(
    async (next: Partial<PlatformUser>) => {
      try {
        const res = await apiFetch<{ profile: PlatformUser }>('/api/v1/me/profile', {
          method: 'PATCH',
          body: JSON.stringify(next),
        });
        setUser(res.profile);
        showToast('Profile preferences saved');
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Failed to save profile.');
        throw err;
      }
    },
    [showToast],
  );

  const submitOrganizerRequest = useCallback(
    async (clubName: string, reason: string) => {
      const res = await apiFetch<{ request: OrganizerRequestRecord }>('/api/v1/me/organizer-request', {
        method: 'POST',
        body: JSON.stringify({ clubName, reason }),
      });
      setOrganizerRequest(res.request);
      await refreshParticipantData();
      showToast('Organizer application submitted for Superuser approval');
      return res.request;
    },
    [refreshParticipantData, showToast],
  );

  const openQrModalForEvent = useCallback(
    (eventId: string) => {
      const found = bookings.find((b) => b.eventId === eventId && b.status === 'Active');
      if (found) setQrModalBooking(found);
    },
    [bookings],
  );

  const openQrModalForBooking = useCallback((booking: BookingRecord) => {
    setQrModalBooking(booking);
  }, []);

  const closeQrModal = useCallback(() => {
    setQrModalBooking(null);
  }, []);

  // Organizer Methods
  const loadOrganizerDashboard = useCallback(async () => {
    const res = await apiFetch<{
      stats: OrganizerDashboardStats;
      trends: Array<{ label: string; count: number }>;
      events: CampusEvent[];
      participants: ParticipantRow[];
      submittedVenues: CampusVenue[];
    }>('/api/v1/organizer/dashboard');
    setOrganizerStats(res.stats);
    setOrganizerTrends(res.trends);
    setOrganizerEvents(res.events);
    setOrganizerParticipants(res.participants);
    setSubmittedVenues(res.submittedVenues);
  }, []);

  const createOrganizerEvent = useCallback(
    async (payload: CreateEventPayload) => {
      const res = await apiFetch<{ event: CampusEvent }>('/api/v1/organizer/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadOrganizerDashboard(), refreshPublicData()]);
      showToast(
        res.event.rawStatus === 'DRAFT'
          ? `Saved "${res.event.title}" as Draft`
          : res.event.rawStatus === 'PENDING_APPROVAL'
            ? `Submitted "${res.event.title}" for Superuser approval`
            : `Published "${res.event.title}"`,
      );
      return res.event;
    },
    [loadOrganizerDashboard, refreshPublicData, showToast],
  );

  const updateOrganizerEvent = useCallback(
    async (id: string, payload: Partial<CreateEventPayload>) => {
      const res = await apiFetch<{ event: CampusEvent }>(`/api/v1/organizer/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadOrganizerDashboard(), refreshPublicData()]);
      showToast(`Updated "${res.event.title}"`);
      return res.event;
    },
    [loadOrganizerDashboard, refreshPublicData, showToast],
  );

  const submitOrganizerEvent = useCallback(
    async (id: string) => {
      const res = await apiFetch<{ event: CampusEvent }>(`/api/v1/organizer/events/${id}/submit`, {
        method: 'POST',
      });
      await Promise.all([loadOrganizerDashboard(), refreshPublicData()]);
      showToast(`Submitted "${res.event.title}" for review`);
      return res.event;
    },
    [loadOrganizerDashboard, refreshPublicData, showToast],
  );

  const deleteOrganizerEvent = useCallback(
    async (id: string) => {
      await apiFetch(`/api/v1/organizer/events/${id}`, { method: 'DELETE' });
      await Promise.all([loadOrganizerDashboard(), refreshPublicData()]);
      showToast('Event deleted');
    },
    [loadOrganizerDashboard, refreshPublicData, showToast],
  );

  const proposeVenue = useCallback(
    async (payload: VenueDraftPayload) => {
      const res = await apiFetch<{ venue: CampusVenue }>('/api/v1/organizer/venues', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await loadOrganizerDashboard();
      showToast(`Venue "${res.venue.name}" submitted for Superuser approval`);
      return res.venue;
    },
    [loadOrganizerDashboard, showToast],
  );

  const updatePendingVenue = useCallback(
    async (id: string, payload: Partial<VenueDraftPayload>) => {
      const res = await apiFetch<{ venue: CampusVenue }>(`/api/v1/organizer/venues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await loadOrganizerDashboard();
      showToast(`Updated venue proposal "${res.venue.name}"`);
      return res.venue;
    },
    [loadOrganizerDashboard, showToast],
  );

  const submitPendingVenue = useCallback(
    async (id: string) => {
      const res = await apiFetch<{ venue: CampusVenue }>(`/api/v1/organizer/venues/${id}/submit`, {
        method: 'POST',
      });
      await loadOrganizerDashboard();
      showToast(`Resubmitted venue "${res.venue.name}"`);
      return res.venue;
    },
    [loadOrganizerDashboard, showToast],
  );

  const withdrawPendingVenue = useCallback(
    async (id: string) => {
      await apiFetch(`/api/v1/organizer/venues/${id}`, { method: 'DELETE' });
      await loadOrganizerDashboard();
      showToast('Withdrew venue submission');
    },
    [loadOrganizerDashboard, showToast],
  );

  const loadEventParticipants = useCallback(async (eventId: string) => {
    const res = await apiFetch<{ participants: ParticipantRow[] }>(
      `/api/v1/organizer/events/${eventId}/participants`,
    );
    return res.participants;
  }, []);

  const exportEventParticipantsCsv = useCallback(
    async (eventId: string, eventTitle: string) => {
      const token = getAccessToken();
      const res = await fetch(
        `${getApiBaseUrl()}/api/v1/organizer/events/${eventId}/participants/export`,
        {
          credentials: 'include',
          headers: {
            'X-Requested-With': 'EventHub-Client',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );
      if (!res.ok) {
        showToast('Failed to export participant roster CSV.');
        return;
      }
      const csv = await res.text();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported CSV roster for ${eventTitle}`);
    },
    [showToast],
  );

  const verifyQrPassCode = useCallback(async (qrPayload: string): Promise<QrCheckResult> => {
    try {
      return await apiFetch<QrCheckResult>('/api/v1/checkins/verify', {
        method: 'POST',
        body: JSON.stringify({ qrPayload }),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        return {
          status: err.code === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : 'INVALID',
          valid: false,
          message: err.message,
        };
      }
      return { status: 'INVALID', valid: false, message: 'Verification request failed.' };
    }
  }, []);

  const confirmQrCheckIn = useCallback(
    async (qrPayload: string): Promise<QrCheckResult> => {
      try {
        const res = await apiFetch<QrCheckResult>('/api/v1/checkins/confirm', {
          method: 'POST',
          body: JSON.stringify({ qrPayload }),
        });
        await loadOrganizerDashboard();
        showToast(res.message);
        return res;
      } catch (err) {
        if (err instanceof ApiError) {
          const errData = err.data as Partial<QrCheckResult> | undefined;
          return {
            status:
              errData?.status ??
              (err.code === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : 'INVALID'),
            valid: false,
            message: err.message,
            passCode: errData?.passCode,
            participant: errData?.participant,
            eventTitle: errData?.eventTitle,
          };
        }
        return { status: 'INVALID', valid: false, message: 'Check-in confirmation failed.' };
      }
    },
    [loadOrganizerDashboard, showToast],
  );

  const uploadImage = useCallback(async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await apiFetch<{ url: string }>('/api/v1/uploads/image', {
      method: 'POST',
      body: formData,
    });
    return res.url;
  }, []);

  // Admin / Superuser Methods
  const loadAdminDashboard = useCallback(async () => {
    const dash = await apiFetch<{
      stats: AdminDashboardStats;
      registrationTrends: Array<{ label: string; count: number }>;
      popularCategories: Array<{ id: string; name: string; registrations: number; percentage: number }>;
      venueUtilization: Array<{ id: string; name: string; eventCount: number; utilization: number }>;
      organizerActivity: Array<{ id: string; name: string; clubName: string; eventsHosted: number }>;
      recentAuditLogs: Array<{
        id: string;
        action: string;
        resourceType: string;
        description: string;
        createdAt: string;
      }>;
      settings: PlatformSettings;
    }>('/api/v1/admin/dashboard');

    setAdminStats(dash.stats);
    setAdminTrends(dash.registrationTrends);
    setAdminPopularCategories(dash.popularCategories);
    setAdminVenueUtilization(dash.venueUtilization);
    setAdminOrganizerActivity(dash.organizerActivity);
    setAdminSettings(dash.settings);
  }, []);

  const loadAdminAllData = useCallback(async () => {
    const [
      dash,
      usersRes,
      eventsRes,
      pendingRes,
      reqsRes,
      venuesRes,
      catsRes,
      regsRes,
      checkinsRes,
      auditRes,
    ] = await Promise.all([
      apiFetch<{
        stats: AdminDashboardStats;
        registrationTrends: Array<{ label: string; count: number }>;
        popularCategories: Array<{ id: string; name: string; registrations: number; percentage: number }>;
        venueUtilization: Array<{ id: string; name: string; eventCount: number; utilization: number }>;
        organizerActivity: Array<{ id: string; name: string; clubName: string; eventsHosted: number }>;
        settings: PlatformSettings;
      }>('/api/v1/admin/dashboard'),
      apiFetch<{ users: PlatformUser[] }>('/api/v1/admin/users'),
      apiFetch<{ events: CampusEvent[] }>('/api/v1/admin/events'),
      apiFetch<{ events: CampusEvent[] }>('/api/v1/admin/events/pending'),
      apiFetch<{ requests: OrganizerRequestRecord[] }>('/api/v1/admin/organizer-requests'),
      apiFetch<{ venues: CampusVenue[] }>('/api/v1/admin/venues'),
      apiFetch<{ categories: CategoryRecord[] }>('/api/v1/categories'),
      apiFetch<{ registrations: AdminRegistrationRow[] }>('/api/v1/admin/registrations'),
      apiFetch<{ checkIns: AdminCheckInRow[] }>('/api/v1/admin/checkins'),
      apiFetch<{ auditLogs: AuditLogEntry[] }>('/api/v1/admin/audit-logs'),
    ]);

    setAdminStats(dash.stats);
    setAdminTrends(dash.registrationTrends);
    setAdminPopularCategories(dash.popularCategories);
    setAdminVenueUtilization(dash.venueUtilization);
    setAdminOrganizerActivity(dash.organizerActivity);
    setAdminSettings(dash.settings);
    setAdminUsers(usersRes.users);
    setAdminEvents(eventsRes.events);
    setAdminPendingEvents(pendingRes.events);
    setAdminOrganizerRequests(reqsRes.requests);
    setAdminVenues(venuesRes.venues);
    setAdminCategories(catsRes.categories);
    setAdminRegistrations(regsRes.registrations);
    setAdminCheckIns(checkinsRes.checkIns);
    setAdminAuditLogs(auditRes.auditLogs);
  }, []);

  const approveEvent = useCallback(
    async (eventId: string) => {
      await apiFetch(`/api/v1/admin/events/${eventId}/approve`, { method: 'POST' });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Event approved and published');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const rejectEvent = useCallback(
    async (eventId: string, reason?: string) => {
      await apiFetch(`/api/v1/admin/events/${eventId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Event proposal rejected');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const updateEventStatus = useCallback(
    async (eventId: string, status: string) => {
      await apiFetch(`/api/v1/admin/events/${eventId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast(`Event status updated to ${status}`);
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const toggleEventFeatured = useCallback(
    async (eventId: string, isFeatured: boolean) => {
      await apiFetch(`/api/v1/admin/events/${eventId}/featured`, {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast(isFeatured ? 'Event featured' : 'Event unfeatured');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const approveOrganizerRequest = useCallback(
    async (reqId: string) => {
      await apiFetch(`/api/v1/admin/organizer-requests/${reqId}/approve`, { method: 'POST' });
      await loadAdminAllData();
      showToast('Organizer access approved');
    },
    [loadAdminAllData, showToast],
  );

  const rejectOrganizerRequest = useCallback(
    async (reqId: string, reason?: string) => {
      await apiFetch(`/api/v1/admin/organizer-requests/${reqId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await loadAdminAllData();
      showToast('Organizer request rejected');
    },
    [loadAdminAllData, showToast],
  );

  const updateUserRole = useCallback(
    async (userId: string, nextRole: UserRole, currentPassword?: string) => {
      await apiFetch(`/api/v1/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole, currentPassword }),
      });
      await loadAdminAllData();
      showToast(`User role updated to ${nextRole}`);
    },
    [loadAdminAllData, showToast],
  );

  const updateUserStatus = useCallback(
    async (userId: string, status: 'ACTIVE' | 'SUSPENDED') => {
      await apiFetch(`/api/v1/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAdminAllData();
      showToast(`Account status set to ${status}`);
    },
    [loadAdminAllData, showToast],
  );

  const addAdminVenue = useCallback(
    async (payload: VenueDraftPayload) => {
      const res = await apiFetch<{ venue: CampusVenue }>('/api/v1/admin/venues', {
        method: 'POST',
        body: JSON.stringify({ ...payload, status: 'ACTIVE' }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast(`Added active venue "${res.venue.name}"`);
      return res.venue;
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const approveVenue = useCallback(
    async (venueId: string) => {
      await apiFetch(`/api/v1/admin/venues/${venueId}/approve`, { method: 'POST' });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Venue approved and activated');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const rejectVenue = useCallback(
    async (venueId: string, reason?: string) => {
      await apiFetch(`/api/v1/admin/venues/${venueId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Venue proposal rejected');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const updateVenue = useCallback(
    async (venueId: string, payload: Partial<VenueDraftPayload> & { status?: string }) => {
      await apiFetch(`/api/v1/admin/venues/${venueId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Venue updated');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const deleteVenue = useCallback(
    async (venueId: string) => {
      await apiFetch(`/api/v1/admin/venues/${venueId}`, { method: 'DELETE' });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Venue deleted');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const addCategory = useCallback(
    async (payload: { name: string; description?: string; icon?: string }) => {
      await apiFetch('/api/v1/admin/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast(`Added category "${payload.name}"`);
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const toggleCategory = useCallback(
    async (categoryId: string, active: boolean) => {
      await apiFetch(`/api/v1/admin/categories/${categoryId}`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Category updated');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      await apiFetch(`/api/v1/admin/categories/${categoryId}`, { method: 'DELETE' });
      await Promise.all([loadAdminAllData(), refreshPublicData()]);
      showToast('Category deleted');
    },
    [loadAdminAllData, refreshPublicData, showToast],
  );

  const updateSettings = useCallback(
    async (next: Partial<PlatformSettings>) => {
      const res = await apiFetch<{ settings: PlatformSettings }>('/api/v1/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(next),
      });
      setAdminSettings(res.settings);
      await loadAdminAllData();
      showToast('Platform settings saved');
    },
    [loadAdminAllData, showToast],
  );

  const broadcastNotification = useCallback(
    async (title: string, message: string, roleFilter: 'ALL' | 'PARTICIPANT' | 'ORGANIZER') => {
      const res = await apiFetch<{ recipientCount: number }>(
        '/api/v1/admin/notifications/broadcast',
        {
          method: 'POST',
          body: JSON.stringify({ title, message, roleFilter }),
        },
      );
      await loadAdminAllData();
      showToast(`Broadcast sent to ${res.recipientCount} users`);
      return res.recipientCount;
    },
    [loadAdminAllData, showToast],
  );

  return (
    <EventHubContext.Provider
      value={{
        route,
        adminSubRoute,
        selectedEventId,
        discoveryCategoryPreset,
        discoveryVenuePreset,
        navigate,
        theme,
        toggleTheme,
        user,
        role: user?.role ?? null,
        authLoading,
        organizerRequest,
        events,
        featuredEvent,
        venues,
        categories,
        publicStats,
        bookings,
        savedEventIds,
        notifications,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        refreshPublicData,
        refreshParticipantData,
        fetchEventById,
        registerForEvent,
        cancelBooking,
        rotatePassToken,
        toggleSaveEvent,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
        submitOrganizerRequest,
        organizerStats,
        organizerTrends,
        organizerEvents,
        organizerParticipants,
        submittedVenues,
        loadOrganizerDashboard,
        createOrganizerEvent,
        updateOrganizerEvent,
        submitOrganizerEvent,
        deleteOrganizerEvent,
        proposeVenue,
        updatePendingVenue,
        submitPendingVenue,
        withdrawPendingVenue,
        loadEventParticipants,
        exportEventParticipantsCsv,
        verifyQrPassCode,
        confirmQrCheckIn,
        uploadImage,
        adminStats,
        adminTrends,
        adminPopularCategories,
        adminVenueUtilization,
        adminOrganizerActivity,
        adminUsers,
        adminEvents,
        adminPendingEvents,
        adminOrganizerRequests,
        adminVenues,
        adminCategories,
        adminRegistrations,
        adminCheckIns,
        adminAuditLogs,
        adminSettings,
        loadAdminDashboard,
        loadAdminAllData,
        approveEvent,
        rejectEvent,
        updateEventStatus,
        toggleEventFeatured,
        approveOrganizerRequest,
        rejectOrganizerRequest,
        updateUserRole,
        updateUserStatus,
        addAdminVenue,
        approveVenue,
        rejectVenue,
        updateVenue,
        deleteVenue,
        addCategory,
        toggleCategory,
        deleteCategory,
        updateSettings,
        broadcastNotification,
        qrModalBooking,
        openQrModalForEvent,
        openQrModalForBooking,
        closeQrModal,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </EventHubContext.Provider>
  );
}

export function useEventHub() {
  const ctx = useContext(EventHubContext);
  if (!ctx) throw new Error('useEventHub must be used within EventHubProvider');
  return ctx;
}
