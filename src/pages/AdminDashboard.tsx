import { useState } from 'react';
import { useEventHub } from '../context/EventHubContext';

type AdminView =
  | 'overview'
  | 'approvals'
  | 'requests'
  | 'users'
  | 'venues'
  | 'audit'
  | 'settings';

const VIEW_TITLES: Record<AdminView, string> = {
  overview: 'Admin Overview',
  approvals: 'Pending Event Approvals',
  requests: 'Organizer Requests',
  users: 'User Management',
  venues: 'Venues & Categories',
  audit: 'Audit Logs',
  settings: 'Platform Settings',
};

export function AdminDashboard() {
  const {
    theme,
    toggleTheme,
    navigate,
    switchRole,
    events,
    venues,
    bookings,
    organizerRequests,
    users,
    auditLogs,
    settings,
    categories,
    approveEvent,
    approveOrganizerRequest,
    updateSettings,
    addVenue,
    addCategory,
  } = useEventHub();

  const [view, setView] = useState<AdminView>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [draftSettings, setDraftSettings] = useState(settings);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueLocation, setNewVenueLocation] = useState('');
  const [newVenueCap, setNewVenueCap] = useState(120);
  const [newCatName, setNewCatName] = useState('');

  const pendingEvents = events.filter((e) => e.status === 'Pending Approval');
  const totalOrganizers = 31 + organizerRequests.filter((r) => r.status === 'Approved').length;
  const activeBookingTotal = 3842 + Math.max(0, bookings.filter((b) => b.status === 'Active').length - 3);

  const navBtnClass = (active: boolean) =>
    active
      ? 'flex items-center justify-between gap-3 px-3 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md text-left cursor-pointer'
      : 'flex items-center justify-between gap-3 px-3 py-2 rounded text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:bg-light-surface-card dark:hover:bg-dark-surface-card font-label text-label-md text-left cursor-pointer';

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
              admin_panel_settings
            </span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            EventHub Admin
          </span>
        </button>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setView('overview');
              setMobileSidebarOpen(false);
            }}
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
            onClick={() => {
              setView('approvals');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'approvals')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                pending_actions
              </span>
              <span>Pending Approvals</span>
            </span>
            {pendingEvents.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm tabular-nums">
                {pendingEvents.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setView('requests');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'requests')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                badge
              </span>
              <span>Organizer Requests</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('users');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'users')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                group
              </span>
              <span>Users</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('venues');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'venues')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                apartment
              </span>
              <span>Venues &amp; Categories</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('audit');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'audit')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                history
              </span>
              <span>Audit Logs</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('settings');
              setMobileSidebarOpen(false);
            }}
            className={navBtnClass(view === 'settings')}
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                settings
              </span>
              <span>Platform Settings</span>
            </span>
          </button>
        </nav>
      </div>

      <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2">
        <div className="px-2 flex flex-col">
          <span className="font-label text-label-md">Dr. Hassan Raza</span>
          <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
            Platform Admin (Demo)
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
              switchRole('organizer', true);
              navigate('organizer');
            }}
            className="flex-1 text-center py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm hover:border-brand-violet cursor-pointer"
          >
            Organizer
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
              Admin Demo Mode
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
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Total Members
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {(2415 + users.length).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Total Organizers
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {totalOrganizers}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Pending Events
                  </span>
                  <div className="font-headline text-headline-md text-warning tabular-nums mt-1">
                    {pendingEvents.length}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Active Bookings
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {activeBookingTotal.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Monthly Registrations</h2>
                  <div className="flex items-end gap-3 h-40 pt-4">
                    {[
                      { label: 'Sep', pct: 38, teal: false },
                      { label: 'Oct', pct: 55, teal: false },
                      { label: 'Nov', pct: 76, teal: false },
                      { label: 'Dec', pct: 92, teal: true },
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
                  <h2 className="font-headline text-title-lg">Popular Categories</h2>
                  <div className="flex flex-col gap-3">
                    <div>
                      <div className="flex justify-between font-label text-label-sm mb-1">
                        <span>Tech Conferences</span>
                        <span className="tabular-nums">42%</span>
                      </div>
                      <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                        <div className="h-full bg-brand-violet rounded-full" style={{ width: '42%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-label text-label-sm mb-1">
                        <span>AI &amp; ML Workshops</span>
                        <span className="tabular-nums">28%</span>
                      </div>
                      <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                        <div className="h-full bg-brand-teal rounded-full" style={{ width: '28%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-label text-label-sm mb-1">
                        <span>Hackathons</span>
                        <span className="tabular-nums">19%</span>
                      </div>
                      <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                        <div className="h-full bg-brand-amber rounded-full" style={{ width: '19%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Pending Event Approvals */}
          {view === 'approvals' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Event</th>
                      <th className="py-3 px-4 font-label text-label-md">Organizer</th>
                      <th className="py-3 px-4 font-label text-label-md">Venue</th>
                      <th className="py-3 px-4 font-label text-label-md">Status</th>
                      <th className="py-3 px-4 font-label text-label-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {pendingEvents.length > 0 ? (
                      pendingEvents.map((ev) => (
                        <tr key={ev.id}>
                          <td className="py-3.5 px-4 font-medium">{ev.title}</td>
                          <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {ev.organizerClub}
                          </td>
                          <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {ev.venue}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">
                              Pending
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => approveEvent(ev.id)}
                              className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                            >
                              Approve
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-4 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                        >
                          All event proposals have been reviewed.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Organizer Requests */}
          {view === 'requests' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Applicant</th>
                      <th className="py-3 px-4 font-label text-label-md">Department</th>
                      <th className="py-3 px-4 font-label text-label-md">Reason</th>
                      <th className="py-3 px-4 font-label text-label-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {organizerRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="py-3.5 px-4 font-medium">{req.applicant}</td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {req.department}
                        </td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {req.reason}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {req.status === 'Approved' ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                              Approved
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => approveOrganizerRequest(req.id)}
                              className="px-3 py-1.5 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-sm cursor-pointer"
                            >
                              Approve Role
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Users */}
          {view === 'users' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Member</th>
                      <th className="py-3 px-4 font-label text-label-md">Email</th>
                      <th className="py-3 px-4 font-label text-label-md">Demo Role</th>
                      <th className="py-3 px-4 font-label text-label-md">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3.5 px-4 font-medium">{u.name}</td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-4">{u.role}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                            {u.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Venues & Categories */}
          {view === 'venues' && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">Managed Venues</h2>
                <div className="divide-y divide-light-outline dark:divide-dark-outline">
                  {venues.map((v) => (
                    <div key={v.id} className="py-2.5 flex justify-between">
                      <span>{v.name}</span>
                      <span className="tabular-nums text-light-secondary dark:text-dark-secondary">
                        {v.capacity} seats
                      </span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newVenueName.trim() || !newVenueLocation.trim()) return;
                    addVenue(newVenueName, newVenueLocation, newVenueCap);
                    setNewVenueName('');
                    setNewVenueLocation('');
                  }}
                  className="pt-3 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newVenueName}
                      onChange={(e) => setNewVenueName(e.target.value)}
                      placeholder="Venue name"
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                    <input
                      type="text"
                      value={newVenueLocation}
                      onChange={(e) => setNewVenueLocation(e.target.value)}
                      placeholder="Wing / Block"
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                    <input
                      type="number"
                      value={newVenueCap}
                      onChange={(e) => setNewVenueCap(Number(e.target.value))}
                      placeholder="Capacity"
                      className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="self-start px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                  >
                    Add Venue
                  </button>
                </form>
              </div>

              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">Event Categories</h2>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-3 py-1 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-sm"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCatName.trim()) return;
                    addCategory(newCatName);
                    setNewCatName('');
                  }}
                  className="pt-3 border-t border-light-outline dark:border-dark-outline flex gap-2"
                >
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="New category name..."
                    className="flex-1 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                  >
                    Add Category
                  </button>
                </form>
              </div>
            </section>
          )}

          {/* VIEW: Audit Logs */}
          {view === 'audit' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Administrator</th>
                      <th className="py-3 px-4 font-label text-label-md">Action</th>
                      <th className="py-3 px-4 font-label text-label-md">Resource</th>
                      <th className="py-3 px-4 font-label text-label-md">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4">{log.administrator}</td>
                        <td className="py-3 px-4 text-light-secondary dark:text-dark-secondary">
                          {log.action}
                        </td>
                        <td className="py-3 px-4">{log.resource}</td>
                        <td className="py-3 px-4 tabular-nums text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {log.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Platform Settings */}
          {view === 'settings' && (
            <section className="max-w-2xl flex flex-col gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateSettings(draftSettings);
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <h2 className="font-headline text-title-lg">Platform Governance Settings (Demo)</h2>
                <label className="flex items-center justify-between gap-4">
                  <span className="font-body text-body-md">
                    Require admin approval before publishing events
                  </span>
                  <input
                    type="checkbox"
                    checked={draftSettings.requireAdminApproval}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        requireAdminApproval: e.target.checked,
                      })
                    }
                    className="rounded text-brand-violet"
                  />
                </label>
                <label className="flex items-center justify-between gap-4">
                  <span className="font-body text-body-md">
                    Allow participants to cancel bookings up to 24h prior
                  </span>
                  <input
                    type="checkbox"
                    checked={draftSettings.allow24hCancellation}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        allow24hCancellation: e.target.checked,
                      })
                    }
                    className="rounded text-brand-violet"
                  />
                </label>
                <button
                  type="submit"
                  className="self-start px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                >
                  Save Settings (Demo)
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
