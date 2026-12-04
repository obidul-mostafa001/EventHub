import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useEventHub } from '../context/EventHubContext';
import { STITCH_IMAGES } from '../data/seed';

type OrganizerView = 'overview' | 'create' | 'events' | 'participants' | 'checkin';

const VIEW_TITLES: Record<OrganizerView, string> = {
  overview: 'Organizer Overview & Analytics',
  create: 'Create Event',
  events: 'My Events',
  participants: 'Participants',
  checkin: 'Demo QR Check-In',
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
    switchRole,
    events,
    venues,
    participants,
    createOrganizerEvent,
    verifyQrPassCode,
    showToast,
  } = useEventHub();

  const [view, setView] = useState<OrganizerView>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // 6-Step Create Event Builder State
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Tech Conference');
  const [coverImage, setCoverImage] = useState(STITCH_IMAGES.heroTechConference);
  const [eventDate, setEventDate] = useState('2026-12-28');
  const [timeRange, setTimeRange] = useState('10:00 AM – 2:00 PM');
  const [selectedVenue, setSelectedVenue] = useState('Grand Innovation Hall (450)');
  const [capacity, setCapacity] = useState(150);
  const [isFree, setIsFree] = useState(true);

  // Participants Search
  const [participantSearch, setParticipantSearch] = useState('');

  // QR Check-In
  const [codeInput, setCodeInput] = useState('DEMO-PASS-8492');
  const [checkinResult, setCheckinResult] = useState<{ valid: boolean; message: string }>({
    valid: true,
    message: 'Valid Pass · Tariq Al-Mansoor (Demo Verification)',
  });

  const publishedCount = events.filter((e) => e.status === 'Published').length;
  const pendingCount = events.filter((e) => e.status === 'Pending Approval').length;
  const totalRegs = events.reduce((sum, e) => sum + e.booked, 0);
  const totalCap = events.reduce((sum, e) => sum + e.capacity, 0);
  const avgUtil = totalCap > 0 ? Math.round((totalRegs / totalCap) * 100) : 89;

  const filteredParticipants = participants.filter((p) => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.department.toLowerCase().includes(q) ||
      p.passId.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    const headers = ['Participant', 'Email', 'Department', 'Batch', 'Event', 'Pass ID', 'Check-in'];
    const rows = filteredParticipants.map((p) => [
      p.name,
      p.email,
      p.department,
      p.batch,
      p.eventTitle,
      p.passId,
      p.checkInStatus,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eventhub-participants-roster.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredParticipants.length} participants to CSV`);
  };

  const handleCreateSubmit = (asDraft = false) => {
    createOrganizerEvent(
      {
        title: title || 'Distributed Systems Colloquium',
        description:
          description ||
          'Structured technical colloquium covering distributed storage, consensus, and campus engineering projects.',
        category,
        venue: selectedVenue,
        date: eventDate,
        timeRange,
        capacity,
        free: isFree,
        coverImage,
      },
      asDraft,
    );
    setTitle('');
    setDescription('');
    setStep(0);
    setView('events');
  };

  const handleVerifyCode = () => {
    const res = verifyQrPassCode(codeInput);
    setCheckinResult({ valid: res.valid, message: res.message });
  };

  const navBtnClass = (active: boolean) =>
    active
      ? 'flex items-center gap-3 px-3 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md text-left cursor-pointer'
      : 'flex items-center gap-3 px-3 py-2.5 rounded text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:bg-light-surface-card dark:hover:bg-dark-surface-card font-label text-label-md text-left cursor-pointer';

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

        <nav aria-label="Organizer navigation" className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setView('overview');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'overview')}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              analytics
            </span>
            <span>Overview &amp; Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('create');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'create')}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add_circle
            </span>
            <span>Create Event</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('events');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'events')}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              event_note
            </span>
            <span>My Events</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('participants');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'participants')}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              groups
            </span>
            <span>Participants</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('checkin');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'checkin')}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              qr_code_scanner
            </span>
            <span>QR Check-in</span>
          </button>
        </nav>
      </div>

      <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2">
        <div className="px-2 flex flex-col">
          <span className="font-label text-label-md">Omar Khalid</span>
          <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
            CS Society · Organizer
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              switchRole('participant', true);
              navigate('participant');
            }}
            className="flex-1 text-center py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm hover:border-brand-violet cursor-pointer"
          >
            Participant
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
      <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 min-h-screen bg-light-surface-secondary dark:bg-dark-surface-secondary border-r border-light-outline dark:border-dark-outline p-4">
        {sidebarContent}
      </aside>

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
              Organizer Demo Mode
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
                    Total Events
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {events.length}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Published
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {publishedCount}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Pending Approval
                  </span>
                  <div className="font-headline text-headline-md text-warning tabular-nums mt-1">
                    {pendingCount}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Total Registrations
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {totalRegs.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5 col-span-2 lg:col-span-1">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Seat Utilization
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {avgUtil}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Weekly Registration Trend</h2>
                  <div className="flex items-end gap-3 h-40 pt-4">
                    {[
                      { label: 'W1', pct: 45, teal: false },
                      { label: 'W2', pct: 62, teal: false },
                      { label: 'W3', pct: 78, teal: false },
                      { label: 'W4', pct: 94, teal: true },
                    ].map((bar) => (
                      <div key={bar.label} className="flex-1 h-full flex flex-col items-center justify-end gap-2">
                        <div
                          className={`w-full rounded-t ${bar.teal ? 'bg-brand-teal' : 'bg-brand-violet'}`}
                          style={{ height: `${bar.pct}%` }}
                        />
                        <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Event Seat Utilization</h2>
                  <div className="flex flex-col gap-3">
                    {events.slice(0, 3).map((ev, i) => {
                      const pct = Math.min(100, Math.round((ev.booked / ev.capacity) * 100));
                      return (
                        <div key={ev.id}>
                          <div className="flex justify-between font-label text-label-sm mb-1">
                            <span>{ev.title}</span>
                            <span className="tabular-nums">{pct}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                            <div
                              className={`h-full rounded-full ${i === 2 ? 'bg-brand-violet' : 'bg-brand-teal'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Create Event (Multi-Step Form) */}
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
                  handleCreateSubmit(false);
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5"
              >
                {step === 0 && (
                  <>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Event Title</span>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Distributed Systems Colloquium"
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Description</span>
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe the event agenda, speakers, and target audience..."
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Category</span>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      >
                        <option>Tech Conference</option>
                        <option>AI &amp; ML Workshop</option>
                        <option>Hackathon</option>
                        <option>Entrepreneurship</option>
                      </select>
                    </label>
                  </>
                )}

                {step === 1 && (
                  <div className="flex flex-col gap-3">
                    <span className="font-label text-label-md">Select Cover Image</span>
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
                      <span className="font-label text-label-md">Time Window</span>
                      <input
                        type="text"
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                      />
                    </label>
                  </div>
                )}

                {step === 3 && (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Campus Venue</span>
                    <select
                      value={selectedVenue}
                      onChange={(e) => setSelectedVenue(e.target.value)}
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2.5 text-body-md"
                    >
                      {venues.map((v) => (
                        <option key={v.id} value={`${v.name} (${v.capacity})`}>
                          {v.name} ({v.capacity})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {step === 4 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md">Maximum Seats</span>
                      <input
                        type="number"
                        value={capacity}
                        min={10}
                        max={500}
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
                        <span className="font-medium">
                          {title || 'Distributed Systems Colloquium'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Category
                        </span>
                        <span>{category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Venue
                        </span>
                        <span>{selectedVenue}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          Schedule
                        </span>
                        <span className="tabular-nums">
                          {eventDate} · {timeRange}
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
                        className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                      >
                        Submit for Approval (Demo)
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCreateSubmit(true)}
                    className="px-4 py-2.5 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer"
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {events.map((ev) => (
                      <tr
                        key={ev.id}
                        onClick={() => navigate('event-details', { eventId: ev.id })}
                        className="hover:bg-light-surface-secondary/60 dark:hover:bg-dark-surface-secondary/60 cursor-pointer"
                      >
                        <td className="py-3.5 px-4 font-headline text-title-md">{ev.title}</td>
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
                                  : 'bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface-secondary dark:text-dark-on-surface-secondary'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Participants */}
          {view === 'participants' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  placeholder="Search participant name, department, or pass ID..."
                  className="w-full max-w-sm rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3.5 py-2 text-body-md"
                />
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                >
                  Export CSV (Demo)
                </button>
              </div>
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Participant</th>
                      <th className="py-3 px-4 font-label text-label-md">Department</th>
                      <th className="py-3 px-4 font-label text-label-md">Batch</th>
                      <th className="py-3 px-4 font-label text-label-md">Pass ID</th>
                      <th className="py-3 px-4 font-label text-label-md">Check-in</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {filteredParticipants.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 px-4 font-medium">{p.name}</td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {p.department}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">{p.batch}</td>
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
                  Simulated Frontend Check-In
                </span>
                <h2 className="font-headline text-title-lg">Verify Demonstration QR Pass</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    className="flex-1 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyCode}
                    className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
                <div
                  className={`p-4 rounded font-label text-label-md ${
                    checkinResult.valid
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                      : 'bg-error text-on-error'
                  }`}
                >
                  {checkinResult.message}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
