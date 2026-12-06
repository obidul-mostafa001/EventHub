import { useEffect, useState } from 'react';
import { DashboardSidebar, type SidebarNavItem } from '../components/DashboardSidebar';
import { SafeImage } from '../components/SafeImage';
import { useEventHub, type QrCheckResult } from '../context/EventHubContext';
import { useSidebarState } from '../hooks/useSidebarState';
import { STITCH_IMAGES } from '../data/seed';
import { ApiError } from '../lib/api';

type OrganizerView = 'overview' | 'create' | 'events' | 'venues' | 'participants' | 'checkin';

const VIEW_TITLES: Record<OrganizerView, string> = {
  overview: 'Organizer Overview & Analytics',
  create: 'Create Event',
  events: 'My Events',
  venues: 'Add Venue & Submissions',
  participants: 'Participants',
  checkin: 'QR Check-In Desk',
};

const BUILDER_STEPS = [
  '1. Details',
  '2. Cover Image',
  '3. Schedule',
  '4. Venue',
  '5. Registration',
  '6. Review',
];

const COVER_PRESETS = [
  { label: 'Tech Conference Stage', src: STITCH_IMAGES.heroTechConference },
  { label: 'AI & ML Lab Workshop', src: STITCH_IMAGES.eventAiWorkshop },
  { label: 'Campus Hackathon Floor', src: STITCH_IMAGES.eventHackathon },
  { label: 'Entrepreneurship Pitch', src: STITCH_IMAGES.eventEntrepreneurship },
];

export function OrganizerDashboard() {
  const {
    theme,
    toggleTheme,
    navigate,
    user,
    role,
    logout,
    categories,
    venues,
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
    withdrawPendingVenue,
    submitPendingVenue,
    exportEventParticipantsCsv,
    verifyQrPassCode,
    confirmQrCheckIn,
    uploadImage,
    showToast,
  } = useEventHub();

  const sidebar = useSidebarState();

  const [view, setView] = useState<OrganizerView>('overview');

  // 6-Step Create Event Builder State
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [coverImage, setCoverImage] = useState(STITCH_IMAGES.heroTechConference);
  const [eventDate, setEventDate] = useState('2026-12-28');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('14:00');
  const [deadlineDate, setDeadlineDate] = useState('2026-12-27');
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [capacity, setCapacity] = useState(150);
  const [isFree, setIsFree] = useState(true);
  const [builderSubmitting, setBuilderSubmitting] = useState(false);

  // Venue Proposal Form State
  const [venueName, setVenueName] = useState('');
  const [venueLocation, setVenueLocation] = useState('');
  const [venueZone, setVenueZone] = useState('Engineering Block A');
  const [venueCap, setVenueCap] = useState(120);
  const [venueDesc, setVenueDesc] = useState('');
  const [venueFeatures, setVenueFeatures] = useState('AV Equipped, Campus Wi-Fi, Accessible Seating');
  const [venueImage, setVenueImage] = useState(STITCH_IMAGES.venueInnovationHall);
  const [venueSubmitting, setVenueSubmitting] = useState(false);

  // Participants
  const [participantSearch, setParticipantSearch] = useState('');
  const [participantEventFilter, setParticipantEventFilter] = useState('all');

  // QR Check-In
  const [codeInput, setCodeInput] = useState('');
  const [checkinResult, setCheckinResult] = useState<QrCheckResult | null>(null);
  const [checkinBusy, setCheckinBusy] = useState(false);

  useEffect(() => {
    void loadOrganizerDashboard();
  }, [loadOrganizerDashboard]);

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
    if (!selectedVenueId && venues.length > 0) {
      setSelectedVenueId(venues[0].id);
    }
  }, [categories, venues, categoryId, selectedVenueId]);

  const selectedVenueObj = venues.find((v) => v.id === selectedVenueId) ?? venues[0];
  const selectedCategoryObj = categories.find((c) => c.id === categoryId) ?? categories[0];

  const filteredParticipants = organizerParticipants.filter((p) => {
    if (participantEventFilter !== 'all' && p.eventId !== participantEventFilter) return false;
    const q = participantSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.department.toLowerCase().includes(q) ||
      p.passId.toLowerCase().includes(q)
    );
  });

  const handleImageUpload = async (file: File | undefined, onUrl: (url: string) => void) => {
    if (!file) return;
    try {
      const url = await uploadImage(file);
      onUrl(url);
      showToast('Image uploaded successfully');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Image upload failed.');
    }
  };

  const resetBuilder = () => {
    setEditingEventId(null);
    setTitle('');
    setShortDesc('');
    setDescription('');
    setStep(0);
    setCoverImage(STITCH_IMAGES.heroTechConference);
    setCapacity(150);
    setIsFree(true);
  };

  const startEditEvent = (ev: (typeof organizerEvents)[number]) => {
    setEditingEventId(ev.id);
    setTitle(ev.title);
    setShortDesc(ev.shortDesc);
    setDescription(ev.fullDesc);
    setCategoryId(ev.categoryId);
    setSelectedVenueId(ev.venueId);
    setCoverImage(ev.image);
    setCapacity(ev.capacity);
    setIsFree(ev.free);
    if (ev.startAt) {
      const d = new Date(ev.startAt);
      setEventDate(d.toISOString().slice(0, 10));
      setStartTime(d.toISOString().slice(11, 16));
    }
    if (ev.endAt) {
      setEndTime(new Date(ev.endAt).toISOString().slice(11, 16));
    }
    setStep(0);
    setView('create');
  };

  const handleCreateSubmit = async (asDraft = false) => {
    if (!title.trim() || !categoryId || !selectedVenueId) {
      showToast('Please complete event title, category, and venue before saving.');
      return;
    }
    const startIso = new Date(`${eventDate}T${startTime}:00`).toISOString();
    const endIso = new Date(`${eventDate}T${endTime}:00`).toISOString();
    const deadlineIso = new Date(`${deadlineDate}T23:59:00`).toISOString();

    setBuilderSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        shortDescription:
          shortDesc.trim() ||
          description.trim().slice(0, 180) ||
          'Campus workshop and technical collaboration session.',
        fullDescription:
          description.trim() ||
          shortDesc.trim() ||
          'Structured university session led by student organizers.',
        categoryId,
        venueId: selectedVenueId,
        coverImage,
        startAt: startIso,
        endAt: endIso,
        registrationDeadline: deadlineIso,
        capacity,
        isFree,
        asDraft,
      };
      if (editingEventId) {
        await updateOrganizerEvent(editingEventId, payload);
        if (!asDraft) {
          await submitOrganizerEvent(editingEventId);
        }
      } else {
        await createOrganizerEvent(payload);
      }
      resetBuilder();
      setView('events');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to save event.');
    } finally {
      setBuilderSubmitting(false);
    }
  };

  const handleVenueProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venueName.trim() || !venueLocation.trim() || !venueDesc.trim()) {
      showToast('Please enter venue name, location, and description.');
      return;
    }
    setVenueSubmitting(true);
    try {
      await proposeVenue({
        name: venueName.trim(),
        location: venueLocation.trim(),
        zone: venueZone.trim() || venueLocation.trim(),
        capacity: venueCap,
        description: venueDesc.trim(),
        features: venueFeatures
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        image: venueImage,
      });
      setVenueName('');
      setVenueLocation('');
      setVenueDesc('');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to submit venue proposal.');
    } finally {
      setVenueSubmitting(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!codeInput.trim()) return;
    setCheckinBusy(true);
    try {
      const res = await verifyQrPassCode(codeInput.trim());
      setCheckinResult(res);
    } finally {
      setCheckinBusy(false);
    }
  };

  const handleConfirmCheckIn = async () => {
    if (!codeInput.trim()) return;
    setCheckinBusy(true);
    try {
      const res = await confirmQrCheckIn(codeInput.trim());
      setCheckinResult(res);
    } finally {
      setCheckinBusy(false);
    }
  };

  const maxTrend = Math.max(1, ...organizerTrends.map((t) => t.count));

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Overview & Analytics',
      icon: 'analytics',
      active: view === 'overview',
      onClick: () => setView('overview'),
    },
    {
      id: 'create',
      label: editingEventId ? 'Edit Event' : 'Create Event',
      icon: 'add_circle',
      active: view === 'create',
      onClick: () => {
        if (view !== 'create') resetBuilder();
        setView('create');
      },
    },
    {
      id: 'events',
      label: 'My Events',
      icon: 'event_note',
      active: view === 'events',
      onClick: () => setView('events'),
    },
    {
      id: 'venues',
      label: 'Add Venue & Status',
      icon: 'apartment',
      active: view === 'venues',
      onClick: () => setView('venues'),
    },
    {
      id: 'participants',
      label: 'Participants',
      icon: 'groups',
      active: view === 'participants',
      onClick: () => setView('participants'),
    },
    {
      id: 'checkin',
      label: 'QR Check-In',
      icon: 'qr_code_scanner',
      active: view === 'checkin',
      onClick: () => setView('checkin'),
    },
    {
      id: 'my-bookings',
      label: 'My Bookings',
      icon: 'confirmation_number',
      active: false,
      onClick: () => navigate('participant'),
    },
  ];

  if (role === 'SUPERUSER') {
    const bookingsIndex = navItems.findIndex((item) => item.id === 'my-bookings');
    if (bookingsIndex >= 0) navItems.splice(bookingsIndex, 1);

    navItems.push({
      id: 'admin-panel',
      label: 'Admin Panel',
      icon: 'admin_panel_settings',
      active: false,
      onClick: () => navigate('admin'),
    });
  }

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased flex">
      <DashboardSidebar
        brandTitle="EventHub"
        brandIcon="event_available"
        onBrandClick={() => navigate('home')}
        navAriaLabel={
          role === 'SUPERUSER' ? 'Superuser event hosting navigation' : 'Organizer navigation'
        }
        items={navItems}
        userName={user?.fullName || 'Organizer'}
        userSubtitle={
          role === 'SUPERUSER'
            ? 'System Superuser · Event Host'
            : `${user?.clubName || user?.department || 'Society'} · Organizer`
        }
        onLogout={() => void logout()}
        isCollapsed={sidebar.isCollapsed}
        isDesktopOpen={sidebar.isDesktopOpen}
        isMobileOpen={sidebar.isMobileOpen}
        onToggleCollapse={sidebar.toggleCollapsed}
        onCloseDesktop={sidebar.closeDesktop}
        onCloseMobile={sidebar.closeMobile}
      />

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
            <h1 className="font-headline text-title-lg">{VIEW_TITLES[view]}</h1>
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
              Organizer Role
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
          {/* VIEW: Overview & Analytics */}
          {view === 'overview' && (
            <section className="flex flex-col gap-8">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    My Events
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {organizerStats?.totalEvents ?? organizerEvents.length}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Published
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {organizerStats?.publishedEvents ?? 0}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Pending Approval
                  </span>
                  <div className="font-headline text-headline-md text-warning tabular-nums mt-1">
                    {organizerStats?.pendingEvents ?? 0}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Total Registrations
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {(organizerStats?.totalRegistrations ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 col-span-2 lg:col-span-1">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Seat Utilization
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {organizerStats?.seatUtilization ?? 0}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Weekly Registration Trend</h2>
                  <div className="flex items-end gap-3 h-40 pt-4">
                    {(organizerTrends.length > 0
                      ? organizerTrends
                      : [
                          { label: 'W1', count: 0 },
                          { label: 'W2', count: 0 },
                          { label: 'W3', count: 0 },
                          { label: 'W4', count: 0 },
                        ]
                    ).map((bar, idx) => {
                      const pct = Math.max(8, Math.round((bar.count / maxTrend) * 100));
                      return (
                        <div
                          key={bar.label}
                          className="flex-1 h-full flex flex-col items-center justify-end gap-2"
                        >
                          <span className="font-label text-label-sm tabular-nums text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {bar.count}
                          </span>
                          <div
                            className={`w-full rounded-t ${idx === 3 ? 'bg-brand-teal' : 'bg-brand-violet'}`}
                            style={{ height: `${pct}%` }}
                          />
                          <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {bar.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Event Seat Utilization</h2>
                  <div className="flex flex-col gap-3">
                    {organizerEvents.slice(0, 4).map((ev, i) => {
                      const pct = Math.min(100, Math.round((ev.booked / ev.capacity) * 100));
                      return (
                        <div key={ev.id}>
                          <div className="flex justify-between font-label text-label-sm mb-1">
                            <span className="truncate pr-2">{ev.title}</span>
                            <span className="tabular-nums">{pct}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                            <div
                              className={`h-full rounded-full ${i % 2 === 1 ? 'bg-brand-violet' : 'bg-brand-teal'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {organizerEvents.length === 0 && (
                      <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        Create your first event to track live seat utilization.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Create / Edit Event (Multi-Step Form) */}
          {view === 'create' && (
            <section className="max-w-3xl flex flex-col gap-6">
              <div className="flex flex-wrap gap-2">
                {BUILDER_STEPS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setStep(idx)}
                    className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                      step === idx
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface-secondary dark:text-dark-on-surface-secondary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreateSubmit(false);
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5"
              >
                {step === 0 && (
                  <>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Event Title</span>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Distributed Systems Colloquium"
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Short Summary</span>
                      <input
                        type="text"
                        value={shortDesc}
                        onChange={(e) => setShortDesc(e.target.value)}
                        placeholder="One-line summary shown on event discovery cards"
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Full Description</span>
                      <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe the event agenda, speakers, and target audience..."
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Category</span>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {step === 1 && (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-md">
                        Select Cover Preset or Upload Custom Image
                      </span>
                      <label className="px-3 py-1.5 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer hover:border-brand-violet">
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={(e) =>
                            void handleImageUpload(e.target.files?.[0], setCoverImage)
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {COVER_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setCoverImage(preset.src)}
                          className={`rounded-md overflow-hidden border text-left cursor-pointer ${
                            coverImage === preset.src
                              ? 'border-brand-violet ring-2 ring-brand-violet/40'
                              : 'border-light-outline dark:border-dark-outline'
                          }`}
                        >
                          <div className="aspect-video overflow-hidden">
                            <SafeImage src={preset.src} alt={preset.label} />
                          </div>
                          <div className="p-2.5 font-label text-label-sm">{preset.label}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Event Date</span>
                      <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Registration Deadline</span>
                      <input
                        type="date"
                        value={deadlineDate}
                        onChange={(e) => setDeadlineDate(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Start Time</span>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">End Time</span>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      />
                    </label>
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Approved Campus Venue</span>
                      <select
                        value={selectedVenueId}
                        onChange={(e) => setSelectedVenueId(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      >
                        {venues.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.capacity} capacity · {v.location})
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => setView('venues')}
                      className="self-start font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
                    >
                      Need a new campus space? Propose a venue for Superuser approval →
                    </button>
                  </div>
                )}

                {step === 4 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">
                        Maximum Seats (max {selectedVenueObj?.capacity ?? 500})
                      </span>
                      <input
                        type="number"
                        value={capacity}
                        min={5}
                        max={selectedVenueObj?.capacity ?? 1000}
                        onChange={(e) => setCapacity(Number(e.target.value))}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        checked={isFree}
                        onChange={(e) => setIsFree(e.target.checked)}
                        className="rounded text-brand-violet"
                      />
                      <span className="font-body text-body-md">Free campus student entry</span>
                    </label>
                  </div>
                )}

                {step === 5 && (
                  <div className="flex flex-col gap-3 text-body-md">
                    <h2 className="font-headline text-title-lg">Review Event Proposal</h2>
                    <div className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Title
                        </span>
                        <span className="font-medium">{title || 'Untitled Event'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Category
                        </span>
                        <span>{selectedCategoryObj?.name || 'Category'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Venue
                        </span>
                        <span>{selectedVenueObj?.name || 'Venue'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Schedule
                        </span>
                        <span className="tabular-nums">
                          {eventDate} · {startTime} – {endTime}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Maximum Seats
                        </span>
                        <span className="tabular-nums">{capacity} seats</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap gap-2">
                    {step > 0 && (
                      <button
                        type="button"
                        onClick={() => setStep((s) => s - 1)}
                        className="px-4 py-2.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer"
                      >
                        Back
                      </button>
                    )}
                    {step < BUILDER_STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setStep((s) => s + 1)}
                        className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={builderSubmitting}
                        className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer disabled:opacity-60"
                      >
                        {builderSubmitting ? 'Submitting...' : 'Submit for Approval'}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={builderSubmitting}
                    onClick={() => void handleCreateSubmit(true)}
                    className="px-4 py-2.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer disabled:opacity-60"
                  >
                    Save Draft
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* VIEW: My Events */}
          {view === 'events' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Event</th>
                      <th className="py-3 px-4 font-label text-label-md">Venue</th>
                      <th className="py-3 px-4 font-label text-label-md">Registrations</th>
                      <th className="py-3 px-4 font-label text-label-md">Status</th>
                      <th className="py-3 px-4 font-label text-label-md text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {organizerEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-headline text-title-md">{ev.title}</div>
                          {ev.rejectionReason && (
                            <div className="font-body text-body-md text-error mt-0.5">
                              Note: {ev.rejectionReason}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {ev.venue}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {ev.booked} / {ev.capacity}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                              ev.status === 'Published'
                                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                : ev.status === 'Pending Approval'
                                  ? 'bg-warning text-on-warning'
                                  : ev.status === 'Rejected'
                                    ? 'bg-error text-on-error'
                                    : 'bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface-secondary dark:text-dark-on-surface-secondary'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => navigate('event-details', { eventId: ev.id })}
                              className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                            >
                              View
                            </button>
                            {(ev.rawStatus === 'DRAFT' || ev.rawStatus === 'REJECTED') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditEvent(ev)}
                                  className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void submitOrganizerEvent(ev.id)}
                                  className="px-2.5 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                                >
                                  Submit
                                </button>
                              </>
                            )}
                            {['DRAFT', 'REJECTED', 'PENDING_APPROVAL'].includes(
                              ev.rawStatus || '',
                            ) && (
                              <button
                                type="button"
                                onClick={() => void deleteOrganizerEvent(ev.id)}
                                className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {organizerEvents.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                        >
                          You haven’t created any events yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Add Venue & Submissions */}
          {view === 'venues' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleVenueProposalSubmit}
                className="lg:col-span-5 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                    Requires Superuser Approval
                  </span>
                  <h2 className="font-headline text-title-lg">Propose a New Campus Venue</h2>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Venue Name</span>
                  <input
                    type="text"
                    required
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="e.g. Robotics Innovation Studio"
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Location / Wing</span>
                    <input
                      type="text"
                      required
                      value={venueLocation}
                      onChange={(e) => setVenueLocation(e.target.value)}
                      placeholder="Robotics Wing, L1"
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Capacity</span>
                    <input
                      type="number"
                      min={10}
                      max={2000}
                      value={venueCap}
                      onChange={(e) => setVenueCap(Number(e.target.value))}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md tabular-nums"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Campus Zone</span>
                  <input
                    type="text"
                    value={venueZone}
                    onChange={(e) => setVenueZone(e.target.value)}
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Description</span>
                  <textarea
                    rows={3}
                    required
                    value={venueDesc}
                    onChange={(e) => setVenueDesc(e.target.value)}
                    placeholder="Describe seating, AV capabilities, and room accessibility..."
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Features (comma-separated)</span>
                  <input
                    type="text"
                    value={venueFeatures}
                    onChange={(e) => setVenueFeatures(e.target.value)}
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm">Venue Image</span>
                  <label className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm cursor-pointer">
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) => void handleImageUpload(e.target.files?.[0], setVenueImage)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={venueSubmitting}
                  className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer disabled:opacity-60"
                >
                  {venueSubmitting ? 'Submitting...' : 'Submit Venue for Approval'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">My Submitted Venues</h2>
                <div className="divide-y divide-light-outline dark:divide-dark-outline">
                  {submittedVenues.length > 0 ? (
                    submittedVenues.map((v) => (
                      <div key={v.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-headline text-title-md">{v.name}</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                                v.status === 'ACTIVE'
                                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                  : v.status === 'PENDING_APPROVAL'
                                    ? 'bg-warning text-on-warning'
                                    : 'bg-error text-on-error'
                              }`}
                            >
                              {v.status.replace('_', ' ')}
                            </span>
                          </div>
                          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {v.location} · {v.capacity} seats
                          </span>
                          {v.rejectionReason && (
                            <span className="font-body text-body-md text-error">
                              Rejection note: {v.rejectionReason}
                            </span>
                          )}
                        </div>
                        {(v.status === 'PENDING_APPROVAL' || v.status === 'REJECTED') && (
                          <div className="flex gap-2 shrink-0">
                            {v.status === 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => void submitPendingVenue(v.id)}
                                className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                              >
                                Resubmit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void withdrawPendingVenue(v.id)}
                              className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                            >
                              Withdraw
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                      No custom venue submissions yet. Approved venues are listed in the event
                      builder.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Participants */}
          {view === 'participants' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <input
                    type="search"
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                    placeholder="Search participant name, department, or pass ID..."
                    className="w-full max-w-sm rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3.5 py-2 text-body-md"
                  />
                  <select
                    aria-label="Filter participants by event"
                    value={participantEventFilter}
                    onChange={(e) => setParticipantEventFilter(e.target.value)}
                    className="rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  >
                    <option value="all">All My Events</option>
                    {organizerEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
                {participantEventFilter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const ev = organizerEvents.find((e) => e.id === participantEventFilter);
                      if (ev) void exportEventParticipantsCsv(ev.id, ev.title);
                    }}
                    className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                  >
                    Export Event CSV
                  </button>
                ) : organizerEvents[0] ? (
                  <button
                    type="button"
                    onClick={() =>
                      void exportEventParticipantsCsv(
                        organizerEvents[0].id,
                        organizerEvents[0].title,
                      )
                    }
                    className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                  >
                    Export First Event CSV
                  </button>
                ) : null}
              </div>

              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Participant</th>
                      <th className="py-3 px-4 font-label text-label-md">Event</th>
                      <th className="py-3 px-4 font-label text-label-md">Department</th>
                      <th className="py-3 px-4 font-label text-label-md">Pass ID</th>
                      <th className="py-3 px-4 font-label text-label-md">Check-in</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {filteredParticipants.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-medium">{p.name}</div>
                          <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {p.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-body-md">{p.eventTitle}</td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {p.department} · {p.batch}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-label text-label-sm">
                          {p.passId}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                              p.checkInStatus === 'Checked In'
                                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                : 'bg-light-surface-elevated dark:bg-dark-surface-elevated'
                            }`}
                          >
                            {p.checkInStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredParticipants.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                        >
                          No matching participants found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: QR Check-in */}
          {view === 'checkin' && (
            <section className="max-w-xl flex flex-col gap-5">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Cryptographic Venue Verification
                </span>
                <h2 className="font-headline text-title-lg">Verify &amp; Check In QR Pass</h2>
                <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  Paste or scan the full attendee QR token payload (`EVH1:...`) to verify
                  authenticity and record attendance.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="EVH1:EVH-XXXX-XXXX:..."
                    className="flex-1 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                  />
                  <button
                    type="button"
                    disabled={checkinBusy}
                    onClick={() => void handleVerifyCode()}
                    className="px-4 py-2.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer disabled:opacity-60"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    disabled={checkinBusy}
                    onClick={() => void handleConfirmCheckIn()}
                    className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer disabled:opacity-60"
                  >
                    Confirm Check-In
                  </button>
                </div>
                {checkinResult && (
                  <div
                    className={`p-4 rounded flex flex-col gap-1 font-label text-label-md ${
                      checkinResult.valid
                        ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                        : 'bg-error text-on-error'
                    }`}
                  >
                    <span>
                      [{checkinResult.status}] {checkinResult.message}
                    </span>
                    {checkinResult.participant && (
                      <span className="font-body text-body-md opacity-90">
                        {checkinResult.participant.fullName} · {checkinResult.participant.department}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
