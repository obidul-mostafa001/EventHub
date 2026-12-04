import { useEffect, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
import type { CampusEvent } from '../types';

export function EventDetailsPage() {
  const {
    events,
    selectedEventId,
    bookings,
    savedEventIds,
    user,
    role,
    theme,
    toggleTheme,
    navigate,
    fetchEventById,
    registerForEvent,
    cancelBooking,
    toggleSaveEvent,
    openQrModalForEvent,
  } = useEventHub();

  const [fetchedEvent, setFetchedEvent] = useState<CampusEvent | null>(null);

  const listMatch = events.find((e) => e.id === selectedEventId);
  useEffect(() => {
    let active = true;
    if (!listMatch && selectedEventId) {
      void fetchEventById(selectedEventId).then((ev) => {
        if (active && ev) setFetchedEvent(ev);
      });
    } else {
      setFetchedEvent(null);
    }
    return () => {
      active = false;
    };
  }, [listMatch, selectedEventId, fetchEventById]);

  const ev = listMatch ?? fetchedEvent ?? events[0];

  if (!ev) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
        <div className="text-center flex flex-col gap-3">
          <span className="font-headline text-title-lg">Loading event details...</span>
          <button
            type="button"
            onClick={() => navigate('events')}
            className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
          >
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  const activeBooking = bookings.find((b) => b.eventId === ev.id && b.status === 'Active');
  const isRegistered = Boolean(activeBooking);
  const isSaved = savedEventIds.includes(ev.id);

  const seatsRemaining = Math.max(0, ev.capacity - ev.booked);
  const progressPct = Math.min(100, Math.round((ev.booked / ev.capacity) * 100));
  const relatedEvents = events.filter((e) => e.id !== ev.id && e.status === 'Published').slice(0, 3);

  const handlePrimaryClick = () => {
    if (!user) {
      navigate('auth');
      return;
    }
    if (isRegistered) openQrModalForEvent(ev.id);
    else void registerForEvent(ev.id);
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-light-surface-secondary dark:bg-dark-surface-secondary border-b border-light-outline dark:border-dark-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('events')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>All Events</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hidden sm:flex items-center gap-2 cursor-pointer"
            >
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                EventHub
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void toggleSaveEvent(ev.id)}
              aria-label={isSaved ? 'Remove bookmark' : 'Save event'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {isSaved ? 'bookmark' : 'bookmark_border'}
              </span>
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-10">
        {/* Cover Banner */}
        <div className="rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card">
          <div className="aspect-[21/9] overflow-hidden">
            <SafeImage src={ev.image} alt={ev.title} />
          </div>
        </div>

        {/* Main 12-Col Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Content (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                  {ev.category}
                </span>
                <span className="px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md">
                  {ev.status} · {ev.free ? 'Free Entry' : 'Ticketed'}
                </span>
              </div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {ev.title}
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-pretty">
                {ev.fullDesc}
              </p>
            </div>

            {/* Agenda */}
            <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Schedule &amp; Agenda
              </h2>
              <div className="divide-y divide-light-outline dark:divide-dark-outline">
                {ev.agenda.length > 0 ? (
                  ev.agenda.map((item, idx) => (
                    <div key={idx} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <span className="sm:col-span-3 font-label text-label-md text-light-secondary dark:text-dark-secondary tabular-nums">
                        {item.time}
                      </span>
                      <div className="sm:col-span-9 flex flex-col gap-0.5">
                        <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {item.title}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {item.speaker}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-3 font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Full session schedule will be posted by the organizer prior to doors opening.
                  </p>
                )}
              </div>
            </section>

            {/* Venue & Organizer */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Venue Information
                </h2>
                <div className="aspect-video rounded overflow-hidden">
                  <SafeImage src={ev.venueImage} alt={ev.venue} />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {ev.venue}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    {ev.venueDetails}
                  </span>
                </div>
              </section>

              <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Organizer Details
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-md">
                      {ev.organizerInitials}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {ev.organizerClub}
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Lead Organizer: {ev.organizerName}
                      </span>
                    </div>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    {ev.organizerBio}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('venues')}
                  className="self-start font-label text-label-md text-light-secondary dark:text-dark-secondary hover:opacity-80 cursor-pointer"
                >
                  Inspect Campus Venues →
                </button>
              </section>
            </div>
          </div>

          {/* Right Sticky Registration Card (4 cols) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                Instant Seat Reservation
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Reserve Your Seat
              </h2>
            </div>

            <div className="flex flex-col gap-3 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              <div className="flex items-center justify-between">
                <span>Date</span>
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium tabular-nums">
                  {ev.dateFull}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Time</span>
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium tabular-nums">
                  {ev.timeRange}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Deadline</span>
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium tabular-nums">
                  {ev.deadline}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Status</span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                  {isRegistered ? 'Registered' : seatsRemaining <= 0 ? 'Full' : 'Open'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline dark:border-dark-outline">
              <div className="flex items-center justify-between font-label text-label-md tabular-nums">
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  {seatsRemaining} seats remaining
                </span>
                <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  {ev.booked} / {ev.capacity}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                <div
                  className="h-full bg-brand-teal rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {role !== 'SUPERUSER' ? (
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={!isRegistered && (seatsRemaining <= 0 || ev.status !== 'Published')}
                  onClick={handlePrimaryClick}
                  className={`w-full py-3 rounded font-label text-label-lg hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isRegistered
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  }`}
                >
                  {isRegistered
                    ? 'View QR Pass'
                    : !user
                      ? 'Sign In to Register'
                      : seatsRemaining <= 0
                        ? 'Event Full'
                        : 'Register Now'}
                </button>
                {isRegistered && activeBooking && (
                  <button
                    type="button"
                    onClick={() => void cancelBooking(activeBooking.id)}
                    className="w-full py-2.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-md hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                  >
                    Cancel Registration
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                Signed in as Superuser. Manage this event in the Admin Panel.
              </div>
            )}

            <p className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Your QR entry pass is cryptographically signed upon registration and verified at venue
              check-in.
            </p>
          </aside>
        </div>

        {/* Related Events */}
        <section className="pt-8 border-t border-light-outline dark:border-dark-outline flex flex-col gap-6">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Related Events
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedEvents.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => navigate('event-details', { eventId: rel.id })}
                className="text-left rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden hover:border-brand-violet transition-colors cursor-pointer"
              >
                <div className="aspect-video overflow-hidden">
                  <SafeImage src={rel.image} alt={rel.title} />
                </div>
                <div className="p-4 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-on-primary-container">
                    {rel.category}
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {rel.title}
                  </h3>
                  <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                    {rel.dateBadge} · {rel.venue}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
