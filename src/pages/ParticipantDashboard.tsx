import { useEffect, useState } from 'react';
import { DashboardSidebar, type SidebarNavItem } from '../components/DashboardSidebar';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
import { useSidebarState } from '../hooks/useSidebarState';
import { ApiError } from '../lib/api';
import type { BookingRecord } from '../types';

type ParticipantView = 'overview' | 'bookings' | 'pass' | 'saved' | 'notifications' | 'profile';

const VIEW_TITLES: Record<ParticipantView, string> = {
  overview: 'Participant Overview',
  bookings: 'My Bookings',
  pass: 'My QR Passes',
  saved: 'Saved Events',
  notifications: 'Notifications',
  profile: 'Profile & Settings',
};

function formatIcsTimestamp(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function ParticipantDashboard() {
  const {
    theme,
    toggleTheme,
    navigate,
    user,
    role,
    logout,
    events,
    bookings,
    savedEventIds,
    notifications,
    organizerRequest,
    cancelBooking,
    rotatePassToken,
    toggleSaveEvent,
    markNotificationRead,
    markAllNotificationsRead,
    updateProfile,
    submitOrganizerRequest,
    showToast,
  } = useEventHub();

  const sidebar = useSidebarState();

  const [view, setView] = useState<ParticipantView>('overview');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'Active' | 'Completed' | 'Cancelled'>('all');
  const [selectedPassId, setSelectedPassId] = useState<string | null>(null);
  const [rotatingPass, setRotatingPass] = useState(false);

  const [draftFullName, setDraftFullName] = useState(user?.fullName ?? '');
  const [draftMobile, setDraftMobile] = useState(user?.mobile ?? '');
  const [draftDepartment, setDraftDepartment] = useState(user?.department ?? '');
  const [draftBatch, setDraftBatch] = useState(user?.batch ?? '');
  const [draftReminders, setDraftReminders] = useState(user?.remindersEnabled ?? true);

  const [orgClubName, setOrgClubName] = useState(user?.clubName ?? '');
  const [orgReason, setOrgReason] = useState('');
  const [orgSubmitting, setOrgSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setDraftFullName(user.fullName);
      setDraftMobile(user.mobile);
      setDraftDepartment(user.department);
      setDraftBatch(user.batch);
      setDraftReminders(user.remindersEnabled);
    }
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const activeBookings = bookings.filter((b) => b.status === 'Active');
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;

  const filteredBookings =
    bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);

  const activePassBooking: BookingRecord | undefined =
    bookings.find((b) => b.id === selectedPassId) ?? activeBookings[0] ?? bookings[0];

  const savedEvents = events.filter((e) => savedEventIds.includes(e.id));

  const openView = (next: ParticipantView, passBookingId?: string) => {
    if (passBookingId) setSelectedPassId(passBookingId);
    setView(next);
  };

  const handleDownloadIcs = (b: BookingRecord) => {
    const startUtc = formatIcsTimestamp(b.startAt);
    const endUtc = b.endAt
      ? formatIcsTimestamp(b.endAt)
      : b.startAt
        ? formatIcsTimestamp(new Date(new Date(b.startAt).getTime() + 2 * 60 * 60 * 1000).toISOString())
        : startUtc;
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//EventHub//Campus Event//EN',
      'BEGIN:VEVENT',
      `UID:${b.passId}@eventhub.campus`,
      `SUMMARY:${b.eventTitle}`,
      `LOCATION:${b.venue}`,
      `DESCRIPTION:EventHub Pass ${b.passId}`,
      `DTSTART:${startUtc}`,
      `DTEND:${endUtc}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${b.passId.toLowerCase()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Calendar file downloaded for ${b.eventTitle}`);
  };

  const handleOrganizerApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgClubName.trim() || !orgReason.trim()) {
      showToast('Please provide both your club/society name and reason.');
      return;
    }
    setOrgSubmitting(true);
    try {
      await submitOrganizerRequest(orgClubName.trim(), orgReason.trim());
      setOrgReason('');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit application.');
    } finally {
      setOrgSubmitting(false);
    }
  };

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: 'dashboard',
      active: view === 'overview',
      onClick: () => openView('overview'),
    },
    {
      id: 'browse',
      label: 'Browse Events',
      icon: 'explore',
      active: false,
      onClick: () => navigate('events'),
    },
    {
      id: 'bookings',
      label: 'My Bookings',
      icon: 'confirmation_number',
      active: view === 'bookings',
      onClick: () => openView('bookings'),
    },
    {
      id: 'pass',
      label: 'My QR Passes',
      icon: 'qr_code_2',
      active: view === 'pass',
      onClick: () => openView('pass'),
    },
    {
      id: 'saved',
      label: 'Saved Events',
      icon: 'bookmark',
      active: view === 'saved',
      onClick: () => openView('saved'),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'notifications',
      active: view === 'notifications',
      badge: unreadCount,
      onClick: () => openView('notifications'),
    },
    {
      id: 'profile',
      label: 'Profile & Settings',
      icon: 'person',
      active: view === 'profile',
      onClick: () => openView('profile'),
    },
    ...(role === 'ORGANIZER'
      ? [
          {
            id: 'organizer-studio',
            label: 'Organizer Studio',
            icon: 'event_note',
            active: false,
            onClick: () => navigate('organizer'),
          },
        ]
      : []),
  ];

  const qrPayloadValue =
    activePassBooking?.qrPayload || activePassBooking?.passCode || activePassBooking?.passId || '';

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased flex">
      <DashboardSidebar
        brandTitle="EventHub"
        brandIcon="event_available"
        onBrandClick={() => navigate('home')}
        navAriaLabel="Participant navigation"
        items={navItems}
        userName={user?.fullName || 'Participant'}
        userSubtitle={`${user?.department || 'Campus'} · Batch ${user?.batch || '2026'}`}
        onLogout={() => void logout()}
        isCollapsed={sidebar.isCollapsed}
        isDesktopOpen={sidebar.isDesktopOpen}
        isMobileOpen={sidebar.isMobileOpen}
        onToggleCollapse={sidebar.toggleCollapsed}
        onCloseDesktop={sidebar.closeDesktop}
        onCloseMobile={sidebar.closeMobile}
      />

      {/* Main Workspace */}
      <div className="flex-1 min-h-screen flex flex-col min-w-0">
        <header className="h-16 border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {!sidebar.isDesktopOpen && (
              <button
                type="button"
                onClick={sidebar.openDesktop}
                aria-label="Reopen sidebar"
                title="Show sidebar"
                className="hidden lg:flex w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  menu_open
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={sidebar.openMobile}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                menu
              </span>
            </button>
            <h1 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {VIEW_TITLES[view]}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <span>Public Site</span>
            </button>
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              {role === 'ORGANIZER' ? 'Organizer Account' : 'Participant Account'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 flex flex-col gap-8">
          {/* VIEW: Overview */}
          {view === 'overview' && (
            <section className="flex flex-col gap-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Active Bookings
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {activeBookings.length}
                  </span>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Saved Events
                  </span>
                  <span className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
                    {savedEvents.length}
                  </span>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Completed
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {completedCount}
                  </span>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Cancelled
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {cancelledCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Upcoming Registered Events
                    </h2>
                    <button
                      type="button"
                      onClick={() => openView('bookings')}
                      className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline dark:divide-dark-outline">
                    {activeBookings.length > 0 ? (
                      activeBookings.slice(0, 4).map((b) => (
                        <div key={b.id} className="py-3.5 flex items-center justify-between gap-4">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {b.eventTitle}
                            </span>
                            <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                              {b.schedule}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openView('pass', b.id)}
                            className="px-3 py-1.5 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-sm shrink-0 cursor-pointer"
                          >
                            View Pass
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        No active bookings yet.{' '}
                        <button
                          type="button"
                          onClick={() => navigate('events')}
                          className="text-light-primary dark:text-dark-primary underline cursor-pointer"
                        >
                          Browse campus events
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Organizer Role Application Status / Form */}
                <div className="lg:col-span-5 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Organizer Access
                  </h2>
                  {role === 'ORGANIZER' ? (
                    <div className="flex flex-col gap-3">
                      <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Your account has verified Organizer privileges. Launch the Organizer Studio
                        to create events, propose venues, and check in attendees.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('organizer')}
                        className="self-start px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                      >
                        Open Organizer Studio
                      </button>
                    </div>
                  ) : organizerRequest?.status === 'PENDING' ? (
                    <div className="p-4 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline flex flex-col gap-2">
                      <span className="self-start px-2.5 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">
                        Pending Superuser Review
                      </span>
                      <span className="font-headline text-title-md">{organizerRequest.clubName}</span>
                      <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        {organizerRequest.reason}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleOrganizerApply} className="flex flex-col gap-3">
                      {organizerRequest?.status === 'REJECTED' && (
                        <div className="p-3 rounded bg-error/15 border border-error text-body-md text-error">
                          Previous request was declined
                          {organizerRequest.reviewNotes ? `: ${organizerRequest.reviewNotes}` : '.'}{' '}
                          You may submit a new application below.
                        </div>
                      )}
                      <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Apply for Organizer privileges to host campus events and propose new venues.
                      </p>
                      <input
                        type="text"
                        value={orgClubName}
                        onChange={(e) => setOrgClubName(e.target.value)}
                        placeholder="Club, society, or department name"
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                      />
                      <textarea
                        rows={2}
                        value={orgReason}
                        onChange={(e) => setOrgReason(e.target.value)}
                        placeholder="Briefly describe the campus events you plan to host..."
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                      />
                      <button
                        type="submit"
                        disabled={orgSubmitting}
                        className="self-start px-4 py-2 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-md cursor-pointer disabled:opacity-60"
                      >
                        {orgSubmitting ? 'Submitting...' : 'Request Organizer Access'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* VIEW: My Bookings */}
          {view === 'bookings' && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: `All (${bookings.length})` },
                    { key: 'Active', label: `Active (${activeBookings.length})` },
                    {
                      key: 'Completed',
                      label: `Completed (${completedCount})`,
                    },
                    {
                      key: 'Cancelled',
                      label: `Cancelled (${cancelledCount})`,
                    },
                  ] as const
                ).map((chip) => {
                  const active = bookingFilter === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setBookingFilter(chip.key)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-md cursor-pointer ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {filteredBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredBookings.map((b) => (
                    <article
                      key={b.id}
                      className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-24 h-16 rounded overflow-hidden shrink-0">
                          <SafeImage src={b.image} alt={b.eventTitle} />
                        </div>
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                                b.status === 'Cancelled'
                                  ? 'bg-error text-on-error'
                                  : 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                              }`}
                            >
                              {b.checkedIn ? 'Checked In' : b.status}
                            </span>
                            <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                              ID: {b.passId}
                            </span>
                          </div>
                          <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {b.eventTitle}
                          </h3>
                          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                            {b.schedule}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-light-outline dark:border-dark-outline">
                        {b.status === 'Active' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openView('pass', b.id)}
                              className="px-3.5 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                            >
                              View QR Pass
                            </button>
                            {!b.checkedIn && (
                              <button
                                type="button"
                                onClick={() => void cancelBooking(b.id)}
                                className="px-3.5 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                              >
                                Cancel Booking
                              </button>
                            )}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadIcs(b)}
                          className="px-3.5 py-1.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                        >
                          Add to Calendar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-8 text-center">
                  <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    No bookings found for this filter.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* VIEW: QR Pass */}
          {view === 'pass' && activePassBooking ? (
            <section className="flex flex-col items-center py-4 gap-6">
              {activeBookings.length > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {activeBookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedPassId(b.id)}
                      className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                        activePassBooking.id === b.id
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline'
                      }`}
                    >
                      {b.eventTitle}
                    </button>
                  ))}
                </div>
              )}

              <div className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                    Verified Event QR Pass
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                    {activePassBooking.checkedIn ? 'Checked In' : activePassBooking.status}
                  </span>
                </div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {activePassBooking.eventTitle}
                </h2>
                <div className="p-6 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline flex flex-col items-center gap-3">
                  <div className="p-3 rounded bg-white">
                    <QrCodeSvg passId={qrPayloadValue} size={144} />
                  </div>
                  <span className="font-label text-label-md tabular-nums">
                    {activePassBooking.passCode || activePassBooking.passId}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center">
                    Cryptographically signed pass validated at venue check-in. Contains no private
                    PII.
                  </span>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(qrPayloadValue);
                          showToast('QR pass token copied to clipboard');
                        } catch {
                          showToast('Unable to copy token');
                        }
                      }}
                      className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card font-label text-label-sm cursor-pointer"
                    >
                      Copy Token
                    </button>
                    {activePassBooking.status === 'Active' && !activePassBooking.checkedIn && (
                      <button
                        type="button"
                        disabled={rotatingPass}
                        onClick={async () => {
                          setRotatingPass(true);
                          try {
                            await rotatePassToken(activePassBooking.id);
                          } finally {
                            setRotatingPass(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card font-label text-label-sm cursor-pointer disabled:opacity-60"
                      >
                        {rotatingPass ? 'Rotating...' : 'Rotate Pass'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  <div className="flex justify-between">
                    <span>Participant</span>
                    <span className="text-light-on-surface dark:text-dark-on-surface font-medium">
                      {activePassBooking.participantName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Schedule</span>
                    <span className="text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {activePassBooking.schedule.split('·')[0]?.trim() ||
                        activePassBooking.schedule}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Venue</span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {activePassBooking.venue}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openView('bookings')}
                  className="w-full py-2.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer"
                >
                  Back to My Bookings
                </button>
              </div>
            </section>
          ) : view === 'pass' ? (
            <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-8 text-center">
              <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                No passes available yet. Register for a campus event to generate your QR pass.
              </p>
            </section>
          ) : null}

          {/* VIEW: Saved Events */}
          {view === 'saved' && (
            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-title-lg">Saved Events</h2>
              {savedEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {savedEvents.map((ev) => (
                    <article
                      key={ev.id}
                      className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-20 h-14 rounded overflow-hidden shrink-0">
                          <SafeImage src={ev.image} alt={ev.title} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-headline text-title-md truncate">{ev.title}</h3>
                          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                            {ev.dateBadge} · {ev.venue}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void toggleSaveEvent(ev.id)}
                          aria-label="Remove saved event"
                          className="p-2 rounded border border-light-outline dark:border-dark-outline text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:text-error cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            bookmark_remove
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('event-details', { eventId: ev.id })}
                          className="px-3.5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                        >
                          Inspect
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-8 text-center">
                  <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    No saved events yet. Bookmark an event from its details page to keep track of
                    it here.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* VIEW: Notifications */}
          {view === 'notifications' && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg">Notifications</h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead()}
                    className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => !n.isRead && void markNotificationRead(n.id)}
                      className="w-full text-left p-4 flex items-start justify-between gap-4 hover:bg-light-surface-secondary/50 dark:hover:bg-dark-surface-secondary/50 cursor-pointer"
                    >
                      <div>
                        <h3 className="font-headline text-title-md">{n.title}</h3>
                        <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {n.message}
                        </p>
                      </div>
                      {!n.isRead && (
                        <span className="w-2.5 h-2.5 rounded-full bg-brand-teal mt-1.5 shrink-0" />
                      )}
                    </button>
                  ))
                ) : (
                  <div className="p-6 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    No notifications yet.
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VIEW: Profile & Settings */}
          {view === 'profile' && (
            <section className="flex flex-col gap-6 max-w-2xl">
              <h2 className="font-headline text-title-lg">Profile &amp; Account Settings</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void updateProfile({
                    fullName: draftFullName,
                    mobile: draftMobile,
                    department: draftDepartment,
                    batch: draftBatch,
                    remindersEnabled: draftReminders,
                  });
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Full Name</span>
                    <input
                      type="text"
                      value={draftFullName}
                      onChange={(e) => setDraftFullName(e.target.value)}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Email</span>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="rounded bg-light-surface-secondary/60 dark:bg-dark-surface-secondary/60 border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md opacity-80"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Mobile</span>
                    <input
                      type="tel"
                      value={draftMobile}
                      onChange={(e) => setDraftMobile(e.target.value)}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Department</span>
                    <input
                      type="text"
                      value={draftDepartment}
                      onChange={(e) => setDraftDepartment(e.target.value)}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Batch</span>
                    <input
                      type="text"
                      value={draftBatch}
                      onChange={(e) => setDraftBatch(e.target.value)}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    checked={draftReminders}
                    onChange={(e) => setDraftReminders(e.target.checked)}
                    className="rounded text-brand-violet"
                  />
                  <span className="font-body text-body-md">
                    Receive event reminder notifications
                  </span>
                </label>
                <button
                  type="submit"
                  className="self-start px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                >
                  Save Preferences
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
