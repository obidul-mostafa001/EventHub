import { useState } from 'react';
import { PublicFooter } from '../components/PublicFooter';
import { PublicHeader } from '../components/PublicHeader';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
import { STITCH_IMAGES } from '../data/seed';

export function HomePage() {
  const {
    events,
    featuredEvent: contextFeatured,
    venues,
    categories,
    publicStats,
    bookings,
    user,
    role,
    navigate,
    registerForEvent,
    openQrModalForEvent,
  } = useEventHub();

  const [homeFilter, setHomeFilter] = useState<'all' | 'AI & ML' | 'Hackathon' | 'Entrepreneurship'>('all');

  const publishedEvents = events.filter((e) => e.status === 'Published');
  const featuredEvent = contextFeatured ?? publishedEvents[0] ?? null;

  const cardPool = publishedEvents.filter((e) => e.id !== featuredEvent?.id);
  const filteredHomeCards =
    homeFilter === 'all'
      ? cardPool.slice(0, 3)
      : cardPool.filter(
          (e) =>
            e.filterCategory.toLowerCase().includes(homeFilter.toLowerCase()) ||
            e.category.toLowerCase().includes(homeFilter.toLowerCase()),
        );

  const featuredPct = featuredEvent
    ? Math.min(100, Math.round((featuredEvent.booked / featuredEvent.capacity) * 100))
    : 0;
  const featuredRemaining = featuredEvent
    ? Math.max(0, featuredEvent.capacity - featuredEvent.booked)
    : 0;

  const isEventBooked = (eventId: string) =>
    bookings.some((b) => b.eventId === eventId && b.status === 'Active');

  const handleEventPrimaryAction = (eventId: string) => {
    if (!user) {
      navigate('auth');
      return;
    }
    if (isEventBooked(eventId)) {
      openQrModalForEvent(eventId);
    } else {
      void registerForEvent(eventId);
    }
  };

  const handleHostCta = () => {
    if (role === 'ORGANIZER') navigate('organizer');
    else if (role === 'PARTICIPANT') navigate('participant');
    else if (role === 'SUPERUSER') navigate('organizer');
    else navigate('signup');
  };

  const hostCtaLabel =
    role === 'ORGANIZER'
      ? 'Host an Event'
      : role === 'PARTICIPANT'
        ? 'Apply to Host'
        : role === 'SUPERUSER'
          ? 'Host an Event'
          : 'Host an Event';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative min-h-[calc(100svh-4rem)] flex items-center border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Layer 1: Architectural event-stage grid with soft radial vignette */}
            <div className="hero-bg-grid absolute inset-0" />

            {/* Layer 2: Ambient stage spotlight mesh orbs */}
            <div className="hero-orb-a absolute -top-44 -left-32 w-[34rem] h-[34rem] sm:w-[44rem] sm:h-[44rem] rounded-full blur-3xl" />
            <div className="hero-orb-b absolute -bottom-48 -right-24 w-[32rem] h-[32rem] sm:w-[42rem] sm:h-[42rem] rounded-full blur-3xl" />
            <div className="hero-orb-c absolute top-1/4 right-1/4 w-[24rem] h-[24rem] sm:w-[30rem] sm:h-[30rem] rounded-full blur-3xl" />

            {/* Layer 3: Animated stage beacon rings, flowing light-beams, and subtle bokeh particles */}
            <svg
              className="hero-wave-layer w-full h-full opacity-40 dark:opacity-35"
              viewBox="0 0 1440 720"
              fill="none"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <linearGradient id="heroBeamViolet" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7167F5" stopOpacity="0" />
                  <stop offset="50%" stopColor="#7167F5" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#35C7B0" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="heroBeamTeal" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#35C7B0" stopOpacity="0" />
                  <stop offset="50%" stopColor="#35C7B0" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#F5B95F" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Concentric stage spotlight rings behind right-side showcase */}
              <g className="hero-ring-breathe" transform="translate(1070, 340)">
                <circle cx="0" cy="0" r="190" stroke="#7167F5" strokeWidth="1" strokeDasharray="6 10" opacity="0.45" />
                <circle cx="0" cy="0" r="275" stroke="#35C7B0" strokeWidth="1" strokeDasharray="4 14" opacity="0.35" />
                <circle cx="0" cy="0" r="360" stroke="#7167F5" strokeWidth="0.8" opacity="0.22" />
              </g>

              {/* Base atmospheric wave tracks */}
              <path
                d="M-80 560 C 220 440, 480 680, 820 520 C 1120 380, 1320 520, 1540 420"
                stroke="#7167F5"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.35"
              />
              <path
                d="M-80 610 C 260 490, 520 710, 880 560 C 1180 430, 1360 560, 1540 470"
                stroke="#35C7B0"
                strokeWidth="1.25"
                strokeLinecap="round"
                opacity="0.3"
              />
              <path
                d="M-60 180 C 240 100, 460 280, 780 150 C 1080 30, 1300 180, 1520 90"
                stroke="#7167F5"
                strokeWidth="1.25"
                strokeLinecap="round"
                opacity="0.25"
              />

              {/* Flowing light-pulse beams traveling along the tracks */}
              <path
                className="hero-beam-flow"
                d="M-80 560 C 220 440, 480 680, 820 520 C 1120 380, 1320 520, 1540 420"
                stroke="url(#heroBeamViolet)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                className="hero-beam-flow-delayed"
                d="M-60 180 C 240 100, 460 280, 780 150 C 1080 30, 1300 180, 1520 90"
                stroke="url(#heroBeamTeal)"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Preserved subtle geometric accents */}
              <g transform="translate(1220, 140)">
                <path d="M0 -68 C 24 -44, 24 -12, 0 0 C -24 -12, -24 -44, 0 -68 Z" fill="#7167F5" fillOpacity="0.28" />
                <path d="M64 -22 C 48 10, 18 18, 0 0 C 12 -24, 38 -36, 64 -22 Z" fill="#35C7B0" fillOpacity="0.24" />
                <path d="M40 56 C 8 52, -8 24, 0 0 C 26 2, 44 26, 40 56 Z" fill="#7167F5" fillOpacity="0.22" />
                <path d="M-40 56 C -44 26, -26 2, 0 0 C 8 24, -8 52, -40 56 Z" fill="#35C7B0" fillOpacity="0.22" />
                <path d="M-64 -22 C -38 -36, -12 -24, 0 0 C -18 18, -48 10, -64 -22 Z" fill="#7167F5" fillOpacity="0.25" />
                <circle cx="0" cy="0" r="10" fill="#F5B95F" fillOpacity="0.55" />
              </g>
              <g transform="translate(180, 560) scale(0.85)">
                <path d="M0 -68 C 24 -44, 24 -12, 0 0 C -24 -12, -24 -44, 0 -68 Z" fill="#35C7B0" fillOpacity="0.25" />
                <path d="M64 -22 C 48 10, 18 18, 0 0 C 12 -24, 38 -36, 64 -22 Z" fill="#7167F5" fillOpacity="0.22" />
                <path d="M40 56 C 8 52, -8 24, 0 0 C 26 2, 44 26, 40 56 Z" fill="#35C7B0" fillOpacity="0.2" />
                <path d="M-40 56 C -44 26, -26 2, 0 0 C 8 24, -8 52, -40 56 Z" fill="#7167F5" fillOpacity="0.2" />
                <path d="M-64 -22 C -38 -36, -12 -24, 0 0 C -18 18, -48 10, -64 -22 Z" fill="#35C7B0" fillOpacity="0.24" />
                <circle cx="0" cy="0" r="9" fill="#F5B95F" fillOpacity="0.5" />
              </g>

              {/* Floating ambient event-node bokeh particles */}
              <circle className="hero-particle" cx="310" cy="145" r="3.5" fill="#7167F5" />
              <circle className="hero-particle-slow" cx="670" cy="110" r="3" fill="#35C7B0" />
              <circle className="hero-particle-mid" cx="890" cy="590" r="4" fill="#7167F5" />
              <circle className="hero-particle" cx="1310" cy="490" r="3.5" fill="#35C7B0" />
              <circle className="hero-particle-slow" cx="510" cy="610" r="3" fill="#F5B95F" />
              <circle className="hero-particle-mid" cx="1010" cy="130" r="2.5" fill="#F5B95F" />
            </svg>

            {/* Layer 4: Smooth top/bottom atmospheric edge vignette */}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-light-surface dark:from-dark-surface to-transparent" />
          </div>

          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 xl:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 flex flex-col gap-6 sm:gap-7 min-w-0">
                <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-brand-teal" />
                  <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Campus Event Management
                  </span>
                </div>

                <h1 className="font-display text-display-lg-mobile sm:text-[42px] sm:leading-[48px] md:text-display-lg xl:text-[58px] xl:leading-[64px] text-light-on-surface dark:text-dark-on-surface text-balance">
                  Campus events
                  <span className="block text-light-primary dark:text-dark-secondary">
                    made effortless
                  </span>
                </h1>

                <p className="font-body text-body-lg lg:text-[17px] lg:leading-[27px] text-light-on-surface-secondary dark:text-dark-on-surface-secondary max-w-xl text-pretty">
                  From workshops and hackathons to academic summits and career fairs, discover what’s
                  on, register in one tap, and walk in with a verified QR pass.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 sm:gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('events')}
                    className="group hero-cta-btn hero-cta-primary inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full text-light-on-primary dark:text-dark-on-primary font-label text-label-lg tracking-[0.01em] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface dark:focus-visible:ring-offset-dark-surface"
                  >
                    <span>Browse Events</span>
                    <span
                      className="material-symbols-outlined text-title-md transition-transform duration-200 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </button>

                  {role !== 'SUPERUSER' && (
                    <button
                      type="button"
                      onClick={handleHostCta}
                      className="hero-cta-btn hero-cta-secondary inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-full text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline font-label text-label-lg tracking-[0.01em] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface dark:focus-visible:ring-offset-dark-surface"
                    >
                      <span>{hostCtaLabel}</span>
                    </button>
                  )}
                </div>

                {/* Summary Statistics */}
                <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-7 border-t border-light-outline dark:border-dark-outline">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-light-primary dark:text-dark-on-primary-container text-title-md"
                        aria-hidden="true"
                      >
                        event
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {publicStats.publishedEvents || publishedEvents.length}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Events
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-title-md"
                        aria-hidden="true"
                      >
                        group
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {publicStats.totalRegistrations.toLocaleString()}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Registrations
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-light-primary dark:text-dark-on-primary-container text-title-md"
                        aria-hidden="true"
                      >
                        apartment
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {publicStats.totalVenues || venues.length}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Venues
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Collage Composition */}
              <div className="lg:col-span-6 relative min-w-0">
                <div className="grid grid-cols-12 gap-4 sm:gap-5 items-center">
                  <div className="col-span-5 flex flex-col gap-4 sm:gap-5">
                    <div className="rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card aspect-[4/3] shadow-sm">
                      <SafeImage
                        src={STITCH_IMAGES.eventHackathon}
                        alt="Students collaborating at a campus hackathon"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('events')}
                      className="rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card p-3.5 sm:p-4 flex items-center gap-3 text-left shadow-sm hover:border-brand-violet hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          check_circle
                        </span>
                      </div>
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        Register in One Tap
                      </span>
                    </button>
                  </div>

                  <div className="col-span-7 flex flex-col gap-4 sm:gap-5">
                    {featuredEvent && (
                      <div className="rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card shadow-md">
                        <div className="aspect-video overflow-hidden">
                          <SafeImage src={featuredEvent.image} alt={featuredEvent.title} />
                        </div>
                        <div className="p-4 sm:p-5 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">
                              Featured
                            </span>
                            <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                              {featuredEvent.dateBadge}
                            </span>
                          </div>
                          <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {featuredEvent.title}
                          </h2>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                              {featuredEvent.booked} / {featuredEvent.capacity} booked
                            </span>
                            <button
                              type="button"
                              onClick={() => navigate('event-details', { eventId: featuredEvent.id })}
                              className="font-label text-label-md text-light-secondary dark:text-dark-secondary hover:opacity-80 cursor-pointer"
                            >
                              Inspect →
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center">
                      <button
                        type="button"
                        onClick={() => navigate(user ? 'participant' : 'auth')}
                        className="col-span-7 rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card p-3 sm:p-3.5 flex items-center gap-2.5 text-left shadow-sm hover:border-brand-violet hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            qr_code_2
                          </span>
                        </div>
                        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          Get Your QR Pass
                        </span>
                      </button>
                      <div className="col-span-5 rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card aspect-[4/3] shadow-sm">
                        <SafeImage
                          src={STITCH_IMAGES.eventAiWorkshop}
                          alt="Students in an AI workshop"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Event Spotlight */}
        {featuredEvent && (
          <section
            id="featured-event"
            className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                    Featured Event
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Flagship university conference curated for engineering, product, and research teams.
                  </p>
                </div>
                <span className="font-label text-label-md text-light-secondary dark:text-dark-secondary tabular-nums">
                  Registration closes {featuredEvent.deadline}
                </span>
              </div>

              <article className="rounded-lg overflow-hidden bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 aspect-video lg:aspect-auto overflow-hidden">
                  <SafeImage
                    src={featuredEvent.image}
                    alt={featuredEvent.title}
                  />
                </div>
                <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                        {featuredEvent.category}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md">
                        {featuredEvent.free ? 'Free Entry' : 'Ticketed'}
                      </span>
                    </div>

                    <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {featuredEvent.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-pretty">
                      {featuredEvent.fullDesc}
                    </p>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="flex items-center gap-2 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          calendar_today
                        </span>
                        <span className="font-body text-body-md tabular-nums">
                          {featuredEvent.dateFull}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          schedule
                        </span>
                        <span className="font-body text-body-md tabular-nums">
                          {featuredEvent.timeRange}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-light-on-surface-secondary dark:text-dark-on-surface-secondary col-span-2">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          location_on
                        </span>
                        <span className="font-body text-body-md">{featuredEvent.venue}</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-2">
                      <div className="flex items-center justify-between font-label text-label-md tabular-nums">
                        <span className="text-light-on-surface dark:text-dark-on-surface">
                          {featuredRemaining} seats remaining
                        </span>
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {featuredEvent.booked} / {featuredEvent.capacity}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                        <div
                          className="h-full bg-brand-teal rounded-full transition-all"
                          style={{ width: `${featuredPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-light-outline dark:border-dark-outline">
                    {role !== 'SUPERUSER' && (
                      <button
                        type="button"
                        disabled={!isEventBooked(featuredEvent.id) && featuredRemaining <= 0}
                        onClick={() => handleEventPrimaryAction(featuredEvent.id)}
                        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isEventBooked(featuredEvent.id)
                            ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                            : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        }`}
                      >
                        <span>
                          {isEventBooked(featuredEvent.id)
                            ? 'View Pass'
                            : featuredRemaining <= 0
                              ? 'Full Capacity'
                              : 'Register Now'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('event-details', { eventId: featuredEvent.id })}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-brand-violet transition-colors duration-state-change cursor-pointer"
                    >
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </section>
        )}

        {/* Upcoming Events */}
        <section
          id="upcoming-events"
          className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Upcoming Events
                </h2>
                <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  Reserve your seat in one click and receive an instant verified QR pass.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'AI & ML', label: 'AI & ML' },
                    { key: 'Hackathon', label: 'Hackathons' },
                    { key: 'Entrepreneurship', label: 'Entrepreneurship' },
                  ] as const
                ).map((chip) => {
                  const active = homeFilter === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setHomeFilter(chip.key)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-md cursor-pointer transition-colors ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:border-brand-violet'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredHomeCards.map((ev) => {
                const booked = isEventBooked(ev.id);
                const left = Math.max(0, ev.capacity - ev.booked);
                const pct = Math.min(100, Math.round((ev.booked / ev.capacity) * 100));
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
                            {booked ? 'Registered' : left <= 0 ? 'Full' : 'Open'}
                          </span>
                        </div>
                        <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                          {ev.title}
                        </h3>
                        <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {ev.shortDesc}
                        </p>
                        <div className="flex flex-col gap-1.5 text-body-md font-body text-light-on-surface-secondary dark:text-dark-on-surface-secondary pt-1">
                          <div className="flex items-center gap-2 tabular-nums">
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              schedule
                            </span>
                            <span>
                              {ev.dateFull} · {ev.timeRange}
                            </span>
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
                          disabled={!booked && left <= 0}
                          onClick={() => handleEventPrimaryAction(ev.id)}
                          className={`px-4 py-2 rounded font-label text-label-md hover:opacity-90 transition-opacity duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            booked
                              ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                              : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          }`}
                        >
                          {booked ? 'View Pass' : left <= 0 ? 'Full' : 'Register'}
                        </button>
                      ) : (
                        <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Superuser View
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate('event-details', { eventId: ev.id })}
                        className="px-3 py-2 rounded border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated transition-colors duration-state-change cursor-pointer"
                      >
                        View Details
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Browse by Category */}
        <section className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-1">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Browse by Category
              </h2>
              <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                Explore campus programming across academic, technical, and career tracks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate('events', { category: cat.id, venue: 'all' })}
                  className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 flex items-center justify-between gap-3 hover:border-brand-violet transition-colors duration-state-change text-left cursor-pointer"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {cat.name}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                      {cat.eventCount ?? 0} published events
                    </span>
                  </div>
                  <span
                    className="material-symbols-outlined text-light-secondary dark:text-dark-secondary"
                    aria-hidden="true"
                  >
                    {cat.icon || 'category'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Venues */}
        <section
          id="popular-venues"
          className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Popular Venues
                </h2>
                <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  Equipped campus auditoriums, engineering labs, and enterprise conference spaces.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('venues')}
                className="font-label text-label-md text-light-secondary dark:text-dark-secondary hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                All Venues →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {venues.slice(0, 2).map((v) => (
                <article
                  key={v.id}
                  onClick={() => navigate('venues')}
                  className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col hover:border-brand-violet transition-colors cursor-pointer"
                >
                  <div className="aspect-video overflow-hidden">
                    <SafeImage src={v.image} alt={v.name} />
                  </div>
                  <div className="p-6 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {v.name}
                      </h3>
                      <span className="font-label text-label-md text-light-secondary dark:text-dark-secondary tabular-nums">
                        {v.capacity} capacity
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      {v.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How EventHub Works */}
        <section className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  How EventHub Works
                </h2>
                <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  From discovery to venue check-in in three clear steps.
                </p>
              </div>
              <button
                type="button"
                onClick={handleHostCta}
                className="font-label text-label-md text-light-secondary dark:text-dark-secondary hover:opacity-80 transition-opacity duration-state-change cursor-pointer self-start sm:self-auto"
              >
                For Organizers &amp; Campus Leads →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <article className="h-full rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col">
                <div className="aspect-video overflow-hidden border-b border-light-outline dark:border-dark-outline">
                  <SafeImage
                    src={STITCH_IMAGES.stepDiscoverEvents}
                    alt="University student browsing campus events on a laptop"
                  />
                </div>
                <div className="p-5 flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-light-secondary dark:text-dark-secondary mt-0.5"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Find events by track, date, or venue
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Filter campus conferences, labs, and competitions with live seat counts.
                    </p>
                  </div>
                </div>
              </article>

              <article className="h-full rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col">
                <div className="aspect-video overflow-hidden border-b border-light-outline dark:border-dark-outline">
                  <SafeImage
                    src={STITCH_IMAGES.stepQrPass}
                    alt="Student holding smartphone with digital event QR pass at auditorium entrance"
                  />
                </div>
                <div className="p-5 flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-light-secondary dark:text-dark-secondary mt-0.5"
                    aria-hidden="true"
                  >
                    qr_code_2
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Reserve a seat &amp; receive a QR pass
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-balance">
                      Bookings appear immediately in My Bookings with a cryptographically signed QR
                      pass and calendar export.
                    </p>
                  </div>
                </div>
              </article>

              <article className="h-full rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col">
                <div className="aspect-video overflow-hidden border-b border-light-outline dark:border-dark-outline">
                  <SafeImage
                    src={STITCH_IMAGES.stepCheckIn}
                    alt="Campus organizer checking in attendees with a tablet at the event desk"
                  />
                </div>
                <div className="p-5 flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-light-secondary dark:text-dark-secondary mt-0.5"
                    aria-hidden="true"
                  >
                    fact_check
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Manage attendance &amp; approvals
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Organizers track registrations, verify QR passes at the door, and export CSV
                      rosters under Superuser governance.
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* For Campus Organizers */}
        <section
          id="organizer-promo"
          className="py-16 border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 flex flex-col gap-5">
                <span className="self-start px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                  For Campus Organizers &amp; Governance
                </span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Launch structured university events with built-in governance
                </h2>
                <p className="font-body text-body-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary max-w-prose text-pretty">
                  Submit event proposals through a 6-step builder, monitor seat utilization metrics,
                  export participant rosters, and verify attendee QR passes at the door.
                </p>

                <div
                  id="platform-stats"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-light-outline dark:border-dark-outline"
                >
                  <div className="p-3.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline">
                    <div className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {publicStats.seatUtilization}%
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Seat utilization
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline">
                    <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
                      {publicStats.totalOrganizers}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Active organizers
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline">
                    <div className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {publicStats.publishedEvents}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Published events
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline">
                    <div className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {publicStats.totalVenues}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      Campus venues
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleHostCta}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change cursor-pointer"
                  >
                    <span>{hostCtaLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('venues')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated transition-colors duration-state-change cursor-pointer"
                  >
                    <span>Explore Venues</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-lg overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card">
                  <div className="aspect-video overflow-hidden">
                    <SafeImage
                      src={STITCH_IMAGES.organizerGovernance}
                      alt="University event organizers reviewing registration analytics and venue seating layouts"
                    />
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary"
                        aria-hidden="true"
                      >
                        edit_calendar
                      </span>
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        6-Step Builder
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary"
                        aria-hidden="true"
                      >
                        download
                      </span>
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        CSV Roster Export
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary"
                        aria-hidden="true"
                      >
                        qr_code_scanner
                      </span>
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        Verified QR Check-In
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-16 bg-light-surface-secondary dark:bg-dark-surface-secondary">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-5">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Ready to explore campus events?
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary max-w-prose">
              Create your university account to reserve seats, manage digital QR passes, or apply to
              host campus events.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('events')}
                className="px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change cursor-pointer"
              >
                Browse Events
              </button>
              {role !== 'SUPERUSER' && (
                <button
                  type="button"
                  onClick={handleHostCta}
                  className="px-5 py-3 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated transition-colors duration-state-change cursor-pointer"
                >
                  {hostCtaLabel}
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
