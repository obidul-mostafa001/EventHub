import { useState } from 'react';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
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

export function ParticipantDashboard() {
  const {
    theme,
    toggleTheme,
    navigate,
    switchRole,
    events,
    bookings,
    savedEventIds,
    notifications,
    profile,
    cancelBooking,
    toggleSaveEvent,
    markAllNotificationsRead,
    updateProfile,
    showToast,
  } = useEventHub();

  const [view, setView] = useState<ParticipantView>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [bookingFilter, setBookingFilter] = useState<'all' | 'Active' | 'Completed' | 'Cancelled'>('all');
  const [selectedPassId, setSelectedPassId] = useState<string | null>(null);

  const [draftProfile, setDraftProfile] = useState(profile);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const activeBookings = bookings.filter((b) => b.status === 'Active');
  const completedCount = bookings.filter((b) => b.status === 'Completed').length + 6;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length + 1;

  const filteredBookings =
    bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);

  const activePassBooking: BookingRecord | undefined =
    bookings.find((b) => b.id === selectedPassId) ?? activeBookings[0] ?? bookings[0];

  const savedEvents = events.filter((e) => savedEventIds.includes(e.id));

  const openView = (next: ParticipantView, passBookingId?: string) => {
    if (passBookingId) setSelectedPassId(passBookingId);
    setView(next);
    setMobileSidebarOpen(false);
  };

  const handleDownloadIcs = (b: BookingRecord) => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//EventHub//Campus Event//EN',
      'BEGIN:VEVENT',
      `UID:${b.passId}@eventhub.campus`,
      `SUMMARY:${b.eventTitle}`,
      `LOCATION:${b.venue}`,
      `DESCRIPTION:EventHub Demo Pass ${b.passId}`,
      'DTSTART:20261214T093000Z',
      'DTEND:20261214T170000Z',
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

  const navBtnClass = (active: boolean) =>
    active
      ? 'flex items-center justify-between gap-3 px-3 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md text-left cursor-pointer'
      : 'flex items-center justify-between gap-3 px-3 py-2.5 rounded text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:bg-light-surface-card dark:hover:bg-dark-surface-card font-label text-label-md text-left cursor-pointer';

  const sidebarContent = (
    <>
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5 px-2 py-1 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              event_available
            </span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            EventHub
          </span>
        </button>

        <nav aria-label="Participant navigation" className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => openView('overview')}
            className={navBtnClass(view === 'overview')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                dashboard
              </span>
              <span>Overview</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('events')}
            className={navBtnClass(false)}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                explore
              </span>
              <span>Browse Events</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => openView('bookings')}
            className={navBtnClass(view === 'bookings')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                confirmation_number
              </span>
              <span>My Bookings</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => openView('pass')}
            className={navBtnClass(view === 'pass')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                qr_code_2
              </span>
              <span>My QR Passes</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => openView('saved')}
            className={navBtnClass(view === 'saved')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                bookmark
              </span>
              <span>Saved Events</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => openView('notifications')}
            className={navBtnClass(view === 'notifications')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                notifications
              </span>
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-brand-teal text-on-success font-label text-label-sm tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => openView('profile')}
            className={navBtnClass(view === 'profile')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                person
              </span>
              <span>Profile &amp; Settings</span>
            </span>
          </button>
        </nav>
      </div>

      <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2">
        <div className="px-2 flex flex-col">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            {profile.fullName}
          </span>
          <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
            {profile.department} · Batch {profile.batch} (Demo)
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              switchRole('organizer', true);
              navigate('organizer');
            }}
            className="flex-1 text-center py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm hover:border-brand-violet cursor-pointer"
          >
            Organizer
          </button>
          <button
            type="button"
            onClick={() => {
              switchRole('admin', true);
              navigate('admin');
            }}
            className="flex-1 text-center py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm hover:border-brand-violet cursor-pointer"
          >
            Admin
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 min-h-screen bg-light-surface-secondary dark:bg-dark-surface-secondary border-r border-light-outline dark:border-dark-outline p-4">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSidebarOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 lg:hidden flex"
        >
          <aside className="flex flex-col justify-between w-64 h-full bg-light-surface-secondary dark:bg-dark-surface-secondary border-r border-light-outline dark:border-dark-outline p-4 overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-h-screen flex flex-col min-w-0">
        <header className="h-16 border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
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
              Participant Demo Mode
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
                    Upcoming Events
                  </span>
                  <span className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
                    {activeBookings.length}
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
                      activeBookings.slice(0, 3).map((b) => (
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

                <div className="lg:col-span-5 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Recent Activity
                  </h2>
                  <div className="flex flex-col gap-3 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    <div className="p-3 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-start gap-2.5">
                      <span
                        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-title-md"
                        aria-hidden="true"
                      >
                        qr_code_2
                      </span>
                      <span>
                        Demo QR pass generated for{' '}
                        {activeBookings[0]?.eventTitle || 'Annual Campus Tech Summit'}.
                      </span>
                    </div>
                    <div className="p-3 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-start gap-2.5">
                      <span
                        className="material-symbols-outlined text-light-primary dark:text-dark-on-primary-container text-title-md"
                        aria-hidden="true"
                      >
                        bookmark
                      </span>
                      <span>Bookmarked {savedEvents[0]?.title || 'Campus CodeSprint 2026'}.</span>
                    </div>
                  </div>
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
                      label: `Completed (${bookings.filter((b) => b.status === 'Completed').length})`,
                    },
                    {
                      key: 'Cancelled',
                      label: `Cancelled (${bookings.filter((b) => b.status === 'Cancelled').length})`,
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
                            {b.status}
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
                          <button
                            type="button"
                            onClick={() => cancelBooking(b.id)}
                            className="px-3.5 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                          >
                            Cancel Booking
                          </button>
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
            </section>
          )}

          {/* VIEW: QR Pass */}
          {view === 'pass' && activePassBooking && (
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
                    Demonstration QR Pass
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                    {activePassBooking.status}
                  </span>
                </div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {activePassBooking.eventTitle}
                </h2>
                <div className="p-6 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline flex flex-col items-center gap-3">
                  <div className="p-3 rounded bg-white">
                    <QrCodeSvg passId={activePassBooking.passId} size={144} />
                  </div>
                  <span className="font-label text-label-md tabular-nums">
                    {activePassBooking.passId}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center">
                    Frontend demonstration pass only. Contains no private data and is not
                    backend-verified.
                  </span>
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
          )}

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
                          onClick={() => toggleSaveEvent(ev.id)}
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
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline">
                {notifications.map((n) => (
                  <div key={n.id} className="p-4 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-headline text-title-md">{n.title}</h3>
                      <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        {n.body}
                      </p>
                    </div>
                    {n.unread && (
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-teal mt-1.5 shrink-0" />
                    )}
                  </div>
                ))}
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
                  updateProfile(draftProfile);
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Full Name</span>
                    <input
                      type="text"
                      value={draftProfile.fullName}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, fullName: e.target.value })
                      }
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Email</span>
                    <input
                      type="email"
                      value={draftProfile.email}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, email: e.target.value })
                      }
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Department</span>
                    <input
                      type="text"
                      value={draftProfile.department}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, department: e.target.value })
                      }
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Batch</span>
                    <input
                      type="text"
                      value={draftProfile.batch}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, batch: e.target.value })
                      }
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    checked={draftProfile.remindersEnabled}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, remindersEnabled: e.target.checked })
                    }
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
                  Save Preferences (Demo)
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
