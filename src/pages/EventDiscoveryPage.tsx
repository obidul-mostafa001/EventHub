import { useEffect, useState } from 'react';
import { PublicFooter } from '../components/PublicFooter';
import { PublicHeader } from '../components/PublicHeader';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';

const PAGE_SIZE = 6;

export function EventDiscoveryPage() {
  const {
    events,
    categories,
    venues,
    bookings,
    user,
    role,
    discoveryCategoryPreset,
    discoveryVenuePreset,
    navigate,
    registerForEvent,
    openQrModalForEvent,
  } = useEventHub();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(discoveryCategoryPreset || 'all');
  const [venueFilter, setVenueFilter] = useState(discoveryVenuePreset || 'all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'upcoming' | 'popular' | 'recent'>('upcoming');
  const [quickMode, setQuickMode] = useState<'all' | 'free' | 'popular'>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setCategoryFilter(discoveryCategoryPreset || 'all');
    setVenueFilter(discoveryVenuePreset || 'all');
    setPage(1);
  }, [discoveryCategoryPreset, discoveryVenuePreset]);

  const publishedEvents = events.filter((e) => e.status === 'Published');

  let filtered = publishedEvents.filter((ev) => {
    const q = search.trim().toLowerCase();
    if (
      q &&
      !ev.title.toLowerCase().includes(q) &&
      !ev.shortDesc.toLowerCase().includes(q) &&
      !ev.venue.toLowerCase().includes(q) &&
      !ev.organizerClub.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (
      categoryFilter !== 'all' &&
      ev.categoryId !== categoryFilter &&
      !ev.filterCategory.toLowerCase().includes(categoryFilter.toLowerCase())
    ) {
      return false;
    }
    if (
      venueFilter !== 'all' &&
      ev.venueId !== venueFilter &&
      !ev.venue.toLowerCase().includes(venueFilter.toLowerCase())
    ) {
      return false;
    }
    if (dateFilter !== 'all' && ev.dateWindow !== dateFilter) return false;
    if (quickMode === 'free' && !ev.free) return false;
    if (quickMode === 'popular' && !ev.popular) return false;
    return true;
  });

  if (sortBy === 'popular') {
    filtered = [...filtered].sort((a, b) => b.booked / b.capacity - a.booked / a.capacity);
  } else if (sortBy === 'recent') {
    filtered = [...filtered].reverse();
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const isEventBooked = (eventId: string) =>
    bookings.some((b) => b.eventId === eventId && b.status === 'Active');

  const handleAction = (eventId: string) => {
    if (!user) {
      navigate('auth');
      return;
    }
    if (isEventBooked(eventId)) openQrModalForEvent(eventId);
    else void registerForEvent(eventId);
  };

  const resetAll = () => {
    setSearch('');
    setCategoryFilter('all');
    setVenueFilter('all');
    setDateFilter('all');
    setQuickMode('all');
    setSortBy('upcoming');
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <PublicHeader />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Discover Campus Events
            </h1>
            <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Search conferences, workshops, hackathons, and career fairs across every campus venue.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label
              htmlFor="sort-select"
              className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
            >
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'upcoming' | 'popular' | 'recent')}
              className="rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3 py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="upcoming">Upcoming first</option>
              <option value="popular">Most popular</option>
              <option value="recent">Recently added</option>
            </select>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <section
          aria-label="Search and filters"
          className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative flex items-center">
              <span
                className="material-symbols-outlined absolute left-3 text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-title-md"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by event title, topic, or organizer..."
                className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline pl-10 pr-3.5 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-secondary dark:placeholder:text-dark-on-surface-secondary focus:border-brand-violet focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                aria-label="Filter by venue"
                value={venueFilter}
                onChange={(e) => {
                  setVenueFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="all">All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="all">Any Date</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past Events</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline dark:border-dark-outline">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'all', label: 'Upcoming' },
                  { key: 'free', label: 'Free Events' },
                  { key: 'popular', label: 'Most Popular' },
                ] as const
              ).map((pill) => {
                const active = quickMode === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => {
                      setQuickMode(pill.key);
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-full font-label text-label-md cursor-pointer ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline text-light-on-surface-secondary dark:text-dark-on-surface-secondary'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-4">
              <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                Showing {filtered.length} of {publishedEvents.length} events
              </span>
              <button
                type="button"
                onClick={resetAll}
                className="font-label text-label-md text-light-secondary dark:text-dark-secondary hover:opacity-80 cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          </div>
        </section>

        {/* Event Grid */}
        <section aria-label="Event results">
          {paginated.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {paginated.map((ev) => {
                const pct = Math.min(100, Math.round((ev.booked / ev.capacity) * 100));
                const left = Math.max(0, ev.capacity - ev.booked);
                const isReg = isEventBooked(ev.id);
                return (
                  <article
                    key={ev.id}
                    className="h-full rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-video overflow-hidden">
                        <SafeImage src={ev.image} alt={ev.title} />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-dark-surface text-dark-on-surface font-label text-label-sm tabular-nums">
                          {ev.dateBadge}
                        </span>
                      </div>
                      <div className="p-5 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-light-primary dark:text-dark-on-primary-container">
                            {ev.category}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                            {isReg ? 'Registered' : left <= 0 ? 'Full' : 'Open'}
                          </span>
                        </div>
                        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                          {ev.title}
                        </h2>
                        <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {ev.shortDesc}
                        </p>
                        <div className="flex flex-col gap-1.5 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary pt-1">
                          <div className="flex items-center gap-2 tabular-nums">
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              schedule
                            </span>
                            <span>{ev.scheduleShort}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              location_on
                            </span>
                            <span>{ev.venue}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 pt-2">
                          <div className="flex items-center justify-between font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                            <span>{left} seats left</span>
                            <span>
                              {ev.booked} / {ev.capacity}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                            <div
                              className="h-full rounded-full bg-brand-teal transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <footer className="px-5 py-4 border-t border-light-outline dark:border-dark-outline flex items-center justify-between gap-2 bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      {role !== 'SUPERUSER' ? (
                        <button
                          type="button"
                          disabled={!isReg && left <= 0}
                          onClick={() => handleAction(ev.id)}
                          className={`px-4 py-2 rounded font-label text-label-md hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isReg
                              ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                              : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          }`}
                        >
                          {isReg ? 'View Pass' : left <= 0 ? 'Full' : 'Register'}
                        </button>
                      ) : (
                        <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Published
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate('event-details', { eventId: ev.id })}
                        className="px-3 py-2 rounded border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                      >
                        View Details
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-12 text-center flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  search_off
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  No matching events found
                </h2>
                <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  Try clearing one or more filters or searching with a broader keyword.
                </p>
              </div>
              <button
                type="button"
                onClick={resetAll}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </section>

        {/* Pagination */}
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between pt-4 border-t border-light-outline dark:border-dark-outline"
        >
          <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`px-3.5 py-2 rounded border border-light-outline dark:border-dark-outline font-label text-label-md ${
                safePage <= 1
                  ? 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-secondary dark:text-dark-on-surface-secondary cursor-not-allowed opacity-60'
                  : 'bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface cursor-pointer'
              }`}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-3.5 py-2 rounded font-label text-label-md tabular-nums cursor-pointer ${
                  num === safePage
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`px-3.5 py-2 rounded border border-light-outline dark:border-dark-outline font-label text-label-md ${
                safePage >= totalPages
                  ? 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-secondary dark:text-dark-on-surface-secondary cursor-not-allowed opacity-60'
                  : 'bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface cursor-pointer'
              }`}
            >
              Next
            </button>
          </div>
        </nav>
      </main>

      <PublicFooter />
    </div>
  );
}
