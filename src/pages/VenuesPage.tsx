import { useState } from 'react';
import { PublicFooter } from '../components/PublicFooter';
import { PublicHeader } from '../components/PublicHeader';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
import type { CampusVenue } from '../types';

export function VenuesPage() {
  const { venues, navigate } = useEventHub();
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [capacityFilter, setCapacityFilter] = useState('0');
  const [modalVenue, setModalVenue] = useState<CampusVenue | null>(null);

  const zones = Array.from(new Set(venues.map((v) => v.zone).filter(Boolean)));

  const filtered = venues.filter((v) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      v.name.toLowerCase().includes(q) ||
      v.description.toLowerCase().includes(q) ||
      v.features.some((f) => f.toLowerCase().includes(q));
    const matchLoc = locationFilter === 'all' || v.zone === locationFilter;
    const matchCap = v.capacity >= Number(capacityFilter);
    return matchText && matchLoc && matchCap;
  });

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <PublicHeader />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Campus Venues
          </h1>
          <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
            Explore approved auditoriums, engineering labs, and conference halls available for
            university events.
          </p>
        </div>

        {/* Filters */}
        <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative flex items-center">
            <span
              className="material-symbols-outlined absolute left-3 text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-title-md"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search venues or facilities (e.g. 4K projection, labs)..."
              className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline pl-10 pr-3.5 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-brand-violet focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by campus zone"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">All Locations</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by capacity"
              value={capacityFilter}
              onChange={(e) => setCapacityFilter(e.target.value)}
              className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="0">Any Capacity</option>
              <option value="150">150+ seats</option>
              <option value="300">300+ seats</option>
            </select>
          </div>
        </section>

        {/* Venue Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((venue) => {
            const demand = venue.demandStatus || 'Available';
            return (
              <article
                key={venue.id}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video overflow-hidden">
                    <SafeImage src={venue.image} alt={venue.name} />
                  </div>
                  <div className="p-6 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {venue.name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          demand === 'High Demand'
                            ? 'bg-warning text-on-warning'
                            : 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                        }`}
                      >
                        {demand}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      {venue.description}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {venue.features.map((feat) => (
                        <span
                          key={feat}
                          className="px-2.5 py-1 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <footer className="px-6 py-4 border-t border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-center justify-between">
                  <span className="font-label text-label-md text-light-secondary dark:text-dark-secondary tabular-nums">
                    {venue.upcomingCount} upcoming events
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalVenue(venue)}
                    className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
                  >
                    View Details
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </main>

      {/* Venue Details Modal */}
      {modalVenue && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalVenue(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Venue Specifications
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {modalVenue.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalVenue(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-2 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              <div className="flex justify-between">
                <span>Location</span>
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium">
                  {modalVenue.location}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Maximum Capacity</span>
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium tabular-nums">
                  {modalVenue.capacity} seats
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const venueId = modalVenue.id;
                setModalVenue(null);
                navigate('events', { category: 'all', venue: venueId });
              }}
              className="w-full text-center py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
            >
              Browse Events at This Venue
            </button>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}
