import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_EVENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORG_REQUESTS,
  INITIAL_PARTICIPANTS,
  INITIAL_PROFILE,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  INITIAL_VENUES,
  STITCH_IMAGES,
} from '../data/seed';
import type {
  AuditLogEntry,
  BookingRecord,
  CampusEvent,
  CampusVenue,
  DemoRole,
  NotificationItem,
  OrganizerRequest,
  PageRoute,
  ParticipantRow,
  PlatformSettings,
  PlatformUser,
  UserProfile,
} from '../types';

export interface CreateEventDraft {
  title: string;
  description: string;
  category: string;
  venue: string;
  date: string;
  timeRange: string;
  capacity: number;
  free: boolean;
  coverImage: string;
}

interface EventHubContextValue {
  route: PageRoute;
  selectedEventId: string;
  discoveryCategoryPreset: string;
  discoveryVenuePreset: string;
  navigate: (route: PageRoute, opts?: { eventId?: string; category?: string; venue?: string }) => void;

  theme: 'dark' | 'light';
  toggleTheme: () => void;

  role: DemoRole;
  switchRole: (role: DemoRole, silent?: boolean) => void;

  events: CampusEvent[];
  venues: CampusVenue[];
  bookings: BookingRecord[];
  savedEventIds: string[];
  notifications: NotificationItem[];
  participants: ParticipantRow[];
  organizerRequests: OrganizerRequest[];
  users: PlatformUser[];
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
  profile: UserProfile;
  categories: string[];

  qrModalBooking: BookingRecord | null;
  openQrModalForEvent: (eventId: string) => void;
  openQrModalForBooking: (booking: BookingRecord) => void;
  closeQrModal: () => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;

  registerForEvent: (eventId: string) => BookingRecord | null;
  cancelBooking: (bookingIdOrEventId: string) => void;
  toggleSaveEvent: (eventId: string) => void;
  markAllNotificationsRead: () => void;
  updateProfile: (next: UserProfile) => void;

  createOrganizerEvent: (draft: CreateEventDraft, asDraft?: boolean) => CampusEvent;
  verifyQrPassCode: (code: string) => { valid: boolean; message: string; passCode: string };

  approveEvent: (eventId: string) => void;
  approveOrganizerRequest: (reqId: string) => void;
  submitOrganizerSignupRequest: (applicant: string, email: string, department: string, clubName: string) => void;
  updateSettings: (next: PlatformSettings) => void;
  addVenue: (name: string, location: string, capacity: number) => void;
  addCategory: (name: string) => void;
}

const EventHubContext = createContext<EventHubContextValue | null>(null);

const STORAGE_KEY = 'eventhub-app-state-v1';

const ROUTE_FROM_HASH: Record<string, PageRoute> = {
  home: 'home',
  events: 'events',
  'event-details': 'event-details',
  venues: 'venues',
  auth: 'auth',
  signup: 'signup',
  participant: 'participant',
  organizer: 'organizer',
  admin: 'admin',
};

function getInitialRoute(): PageRoute {
  try {
    const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    if (raw && ROUTE_FROM_HASH[raw]) return ROUTE_FROM_HASH[raw];
  } catch {
    // ignore
  }
  return 'home';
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

interface PersistedState {
  role: DemoRole;
  events: CampusEvent[];
  venues: CampusVenue[];
  bookings: BookingRecord[];
  savedEventIds: string[];
  notifications: NotificationItem[];
  participants: ParticipantRow[];
  organizerRequests: OrganizerRequest[];
  users: PlatformUser[];
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
  profile: UserProfile;
  categories: string[];
}

function loadPersistedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export function EventHubProvider({ children }: { children: React.ReactNode }) {
  const persisted = loadPersistedState();

  const [route, setRoute] = useState<PageRoute>(getInitialRoute);
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-summit');
  const [discoveryCategoryPreset, setDiscoveryCategoryPreset] = useState<string>('all');
  const [discoveryVenuePreset, setDiscoveryVenuePreset] = useState<string>('all');

  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [role, setRole] = useState<DemoRole>(persisted.role ?? 'participant');

  const [events, setEvents] = useState<CampusEvent[]>(persisted.events ?? INITIAL_EVENTS);
  const [venues, setVenues] = useState<CampusVenue[]>(persisted.venues ?? INITIAL_VENUES);
  const [bookings, setBookings] = useState<BookingRecord[]>(persisted.bookings ?? INITIAL_BOOKINGS);
  const [savedEventIds, setSavedEventIds] = useState<string[]>(
    persisted.savedEventIds ?? ['evt-codesprint'],
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    persisted.notifications ?? INITIAL_NOTIFICATIONS,
  );
  const [participants, setParticipants] = useState<ParticipantRow[]>(
    persisted.participants ?? INITIAL_PARTICIPANTS,
  );
  const [organizerRequests, setOrganizerRequests] = useState<OrganizerRequest[]>(
    persisted.organizerRequests ?? INITIAL_ORG_REQUESTS,
  );
  const [users, setUsers] = useState<PlatformUser[]>(persisted.users ?? INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    persisted.auditLogs ?? INITIAL_AUDIT_LOGS,
  );
  const [settings, setSettings] = useState<PlatformSettings>(
    persisted.settings ?? INITIAL_SETTINGS,
  );
  const [profile, setProfile] = useState<UserProfile>(persisted.profile ?? INITIAL_PROFILE);
  const [categories, setCategories] = useState<string[]>(
    persisted.categories ?? ['Tech Conferences', 'AI & ML Workshops', 'Hackathons', 'Entrepreneurship'],
  );

  const [qrModalBooking, setQrModalBooking] = useState<BookingRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('eventhub-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        role,
        events,
        venues,
        bookings,
        savedEventIds,
        notifications,
        participants,
        organizerRequests,
        users,
        auditLogs,
        settings,
        profile,
        categories,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    role,
    events,
    venues,
    bookings,
    savedEventIds,
    notifications,
    participants,
    organizerRequests,
    users,
    auditLogs,
    settings,
    profile,
    categories,
  ]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialRoute();
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback(
    (
      nextRoute: PageRoute,
      opts?: { eventId?: string; category?: string; venue?: string },
    ) => {
      if (opts?.eventId) setSelectedEventId(opts.eventId);
      if (opts?.category !== undefined) setDiscoveryCategoryPreset(opts.category);
      if (opts?.venue !== undefined) setDiscoveryVenuePreset(opts.venue);
      setRoute(nextRoute);
      try {
        window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`;
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const switchRole = useCallback(
    (nextRole: DemoRole, silent?: boolean) => {
      setRole(nextRole);
      if (!silent) {
        const label = nextRole.charAt(0).toUpperCase() + nextRole.slice(1);
        showToast(`Switched to ${label} demo view`);
      }
    },
    [showToast],
  );

  const registerForEvent = useCallback(
    (eventId: string): BookingRecord | null => {
      const existing = bookings.find(
        (b) => b.eventId === eventId && b.status === 'Active',
      );
      if (existing) {
        setQrModalBooking(existing);
        return existing;
      }

      const ev = events.find((e) => e.id === eventId);
      if (!ev) return null;

      if (ev.booked >= ev.capacity) {
        showToast(`${ev.title} is currently at full capacity`);
        return null;
      }

      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      const passId = `DEMO-${eventId.replace('evt-', '').toUpperCase().slice(0, 6)}-${randomDigits}`;
      const newBooking: BookingRecord = {
        id: `bkg-${Date.now()}`,
        passId,
        eventId: ev.id,
        eventTitle: ev.title,
        schedule: `${ev.dateFull} · ${ev.venue}`,
        venue: ev.venue,
        image: ev.image,
        status: 'Active',
        checkedIn: false,
        participantName: profile.fullName,
      };

      setBookings((prev) => [newBooking, ...prev]);
      setEvents((prev) =>
        prev.map((item) =>
          item.id === eventId ? { ...item, booked: Math.min(item.capacity, item.booked + 1) } : item,
        ),
      );
      setParticipants((prev) => [
        {
          id: `prt-${Date.now()}`,
          name: profile.fullName,
          email: profile.email,
          department: profile.department,
          batch: profile.batch,
          eventId: ev.id,
          eventTitle: ev.title,
          passId,
          checkInStatus: 'Registered',
        },
        ...prev,
      ]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: 'Registration confirmed',
          body: `Demo pass ${passId} ready for ${ev.title}.`,
          unread: true,
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      showToast(`Registered for ${ev.title} (Demo)`);
      return newBooking;
    },
    [bookings, events, profile, showToast],
  );

  const cancelBooking = useCallback(
    (bookingIdOrEventId: string) => {
      const target = bookings.find(
        (b) =>
          (b.id === bookingIdOrEventId || b.eventId === bookingIdOrEventId) &&
          b.status === 'Active',
      );
      if (!target) return;

      setBookings((prev) =>
        prev.map((b) => (b.id === target.id ? { ...b, status: 'Cancelled' } : b)),
      );
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === target.eventId ? { ...ev, booked: Math.max(0, ev.booked - 1) } : ev,
        ),
      );
      showToast(`Cancelled booking for ${target.eventTitle}`);
    },
    [bookings, showToast],
  );

  const toggleSaveEvent = useCallback(
    (eventId: string) => {
      setSavedEventIds((prev) => {
        const exists = prev.includes(eventId);
        showToast(exists ? 'Removed from Saved Events' : 'Saved event to your list');
        return exists ? prev.filter((id) => id !== eventId) : [...prev, eventId];
      });
    },
    [showToast],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast('All notifications marked as read');
  }, [showToast]);

  const updateProfile = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      showToast('Profile preferences saved (Demo)');
    },
    [showToast],
  );

  const openQrModalForEvent = useCallback(
    (eventId: string) => {
      const found = bookings.find((b) => b.eventId === eventId && b.status === 'Active');
      if (found) {
        setQrModalBooking(found);
      }
    },
    [bookings],
  );

  const openQrModalForBooking = useCallback((booking: BookingRecord) => {
    setQrModalBooking(booking);
  }, []);

  const closeQrModal = useCallback(() => {
    setQrModalBooking(null);
  }, []);

  const createOrganizerEvent = useCallback(
    (draft: CreateEventDraft, asDraft?: boolean): CampusEvent => {
      const venueObj = venues.find((v) => draft.venue.includes(v.name)) ?? venues[0];
      const dateObj = draft.date ? new Date(`${draft.date}T12:00:00`) : new Date('2026-12-28T12:00:00');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const dateBadge = `${monthNames[dateObj.getMonth()]} ${String(dateObj.getDate()).padStart(2, '0')}`;
      const dateFull = `${dateBadge}, ${dateObj.getFullYear()}`;
      const status = asDraft
        ? 'Draft'
        : settings.requireAdminApproval
          ? 'Pending Approval'
          : 'Published';

      const newEvent: CampusEvent = {
        id: `evt-${Date.now()}`,
        title: draft.title.trim() || 'Distributed Systems Colloquium',
        category: draft.category || 'Technology Conference',
        filterCategory:
          draft.category.includes('AI')
            ? 'AI & ML'
            : draft.category.includes('Hackathon')
              ? 'Hackathon'
              : 'Tech Conference',
        dateBadge,
        dateFull,
        timeRange: draft.timeRange || '10:00 AM – 2:00 PM',
        scheduleShort: `${dateFull} · ${draft.timeRange.split('–')[0]?.trim() || '10:00 AM'}`,
        deadline: dateFull,
        dateWindow: 'upcoming',
        venue: venueObj.name,
        venueDetails: venueObj.description,
        venueImage: venueObj.image,
        booked: 0,
        capacity: Math.max(10, draft.capacity || 150),
        free: draft.free,
        popular: false,
        status,
        organizerName: 'Omar Khalid',
        organizerClub: 'CS Society',
        organizerInitials: 'CS',
        organizerBio:
          'Verified student organization hosting technical summits, weekly coding labs, and annual hackathons.',
        shortDesc:
          draft.description.trim() ||
          'Campus technical session curated by student organizers and faculty mentors.',
        fullDesc:
          draft.description.trim() ||
          'Campus technical session curated by student organizers and faculty mentors.',
        image: draft.coverImage || STITCH_IMAGES.heroTechConference,
        agenda: [
          {
            time: draft.timeRange || '10:00 AM – 12:00 PM',
            title: 'Main Session & Technical Walkthrough',
            speaker: 'Omar Khalid · CS Society',
          },
        ],
      };

      setEvents((prev) => [newEvent, ...prev]);
      showToast(
        asDraft
          ? `Saved "${newEvent.title}" as Draft`
          : status === 'Pending Approval'
            ? `Submitted "${newEvent.title}" for Admin Approval`
            : `Published "${newEvent.title}"`,
      );
      return newEvent;
    },
    [venues, settings.requireAdminApproval, showToast],
  );

  const verifyQrPassCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const matchedBooking = bookings.find(
        (b) => b.passId.toUpperCase() === normalized && b.status === 'Active',
      );
      const matchedParticipant = participants.find(
        (p) => p.passId.toUpperCase() === normalized,
      );

      if (matchedBooking || matchedParticipant) {
        const holder = matchedBooking?.participantName ?? matchedParticipant?.name ?? 'Tariq Al-Mansoor';
        setBookings((prev) =>
          prev.map((b) => (b.passId.toUpperCase() === normalized ? { ...b, checkedIn: true } : b)),
        );
        setParticipants((prev) =>
          prev.map((p) =>
            p.passId.toUpperCase() === normalized ? { ...p, checkInStatus: 'Checked In' } : p,
          ),
        );
        return {
          valid: true,
          message: `Valid Pass · ${holder} (Demo Verification)`,
          passCode: normalized,
        };
      }

      return {
        valid: false,
        message: 'Invalid Demo Code · Try DEMO-PASS-8492',
        passCode: normalized,
      };
    },
    [bookings, participants],
  );

  const approveEvent = useCallback(
    (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      if (!target) return;
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? { ...ev, status: 'Published' } : ev)),
      );
      const now = new Date();
      const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          administrator: 'Dr. Hassan Raza',
          action: 'Approved Event',
          resource: target.title,
          timestamp: ts,
        },
        ...prev,
      ]);
      showToast(`Approved "${target.title}" for publication`);
    },
    [events, showToast],
  );

  const approveOrganizerRequest = useCallback(
    (reqId: string) => {
      const target = organizerRequests.find((r) => r.id === reqId);
      if (!target) return;
      setOrganizerRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Approved' } : r)),
      );
      setUsers((prev) => {
        const exists = prev.some((u) => u.email === target.email);
        if (exists) {
          return prev.map((u) => (u.email === target.email ? { ...u, role: 'Organizer' } : u));
        }
        return [
          {
            id: `usr-${Date.now()}`,
            name: target.applicant,
            email: target.email,
            department: target.department,
            batch: '2026',
            role: 'Organizer',
            status: 'Active',
          },
          ...prev,
        ];
      });
      const now = new Date();
      const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          administrator: 'Dr. Hassan Raza',
          action: 'Approved Organizer Role',
          resource: `${target.applicant} (${target.clubName})`,
          timestamp: ts,
        },
        ...prev,
      ]);
      showToast(`Approved organizer access for ${target.applicant}`);
    },
    [organizerRequests, showToast],
  );

  const submitOrganizerSignupRequest = useCallback(
    (applicant: string, email: string, department: string, clubName: string) => {
      setOrganizerRequests((prev) => [
        {
          id: `req-${Date.now()}`,
          applicant,
          email,
          department,
          clubName: clubName || 'Campus Society',
          reason: `${clubName || 'Student Club'} Event Programming`,
          status: 'Pending',
        },
        ...prev,
      ]);
    },
    [],
  );

  const updateSettings = useCallback(
    (next: PlatformSettings) => {
      setSettings(next);
      const now = new Date();
      const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          administrator: 'Dr. Hassan Raza',
          action: 'Updated Platform Settings',
          resource: 'Governance Policy',
          timestamp: ts,
        },
        ...prev,
      ]);
      showToast('Platform settings saved (Demo)');
    },
    [showToast],
  );

  const addVenue = useCallback(
    (name: string, location: string, capacity: number) => {
      const nextVenue: CampusVenue = {
        id: `ven-${Date.now()}`,
        name: name.trim(),
        location: location.trim(),
        zone: location.trim(),
        capacity,
        status: 'Available',
        description: `${location.trim()} · Managed university venue with AV and accessible seating.`,
        features: [`${capacity} seats`, 'AV Equipped', 'Campus Wi-Fi'],
        upcomingCount: 0,
        image: STITCH_IMAGES.venueInnovationHall,
      };
      setVenues((prev) => [...prev, nextVenue]);
      showToast(`Added venue "${nextVenue.name}"`);
    },
    [showToast],
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || categories.includes(trimmed)) return;
      setCategories((prev) => [...prev, trimmed]);
      showToast(`Added category "${trimmed}"`);
    },
    [categories, showToast],
  );

  return (
    <EventHubContext.Provider
      value={{
        route,
        selectedEventId,
        discoveryCategoryPreset,
        discoveryVenuePreset,
        navigate,
        theme,
        toggleTheme,
        role,
        switchRole,
        events,
        venues,
        bookings,
        savedEventIds,
        notifications,
        participants,
        organizerRequests,
        users,
        auditLogs,
        settings,
        profile,
        categories,
        qrModalBooking,
        openQrModalForEvent,
        openQrModalForBooking,
        closeQrModal,
        toastMessage,
        showToast,
        registerForEvent,
        cancelBooking,
        toggleSaveEvent,
        markAllNotificationsRead,
        updateProfile,
        createOrganizerEvent,
        verifyQrPassCode,
        approveEvent,
        approveOrganizerRequest,
        submitOrganizerSignupRequest,
        updateSettings,
        addVenue,
        addCategory,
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
