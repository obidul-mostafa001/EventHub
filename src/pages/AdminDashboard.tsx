import { useEffect, useState } from 'react';
import { DashboardSidebar, type SidebarNavItem } from '../components/DashboardSidebar';
import { useEventHub } from '../context/EventHubContext';
import { useSidebarState } from '../hooks/useSidebarState';
import { STITCH_IMAGES } from '../data/seed';
import { ApiError } from '../lib/api';
import type { AdminSubRoute, UserRole } from '../types';

const VIEW_TITLES: Record<AdminSubRoute, string> = {
  overview: 'Superuser Governance Overview',
  'pending-approvals': 'Pending Event & Venue Approvals',
  'organizer-requests': 'Organizer Applications',
  events: 'All Events Moderation',
  users: 'User & Role Governance',
  venues: 'Venues Management',
  categories: 'Event Categories',
  registrations: 'Platform Registrations',
  checkins: 'Platform Check-Ins',
  analytics: 'Platform Analytics',
  settings: 'Platform Settings & Broadcast',
  'audit-logs': 'Immutable Audit Logs',
};

export function AdminDashboard() {
  const {
    theme,
    toggleTheme,
    navigate,
    adminSubRoute,
    user,
    logout,
    adminStats,
    adminTrends,
    adminPopularCategories,
    adminVenueUtilization,
    adminOrganizerActivity,
    adminUsers,
    adminEvents,
    adminPendingEvents,
    adminOrganizerRequests,
    adminVenues,
    adminCategories,
    adminRegistrations,
    adminCheckIns,
    adminAuditLogs,
    adminSettings,
    loadAdminAllData,
    approveEvent,
    rejectEvent,
    updateEventStatus,
    toggleEventFeatured,
    approveOrganizerRequest,
    rejectOrganizerRequest,
    updateUserRole,
    updateUserStatus,
    addAdminVenue,
    approveVenue,
    rejectVenue,
    updateVenue,
    deleteVenue,
    addCategory,
    toggleCategory,
    deleteCategory,
    updateSettings,
    broadcastNotification,
    showToast,
  } = useEventHub();

  const sidebar = useSidebarState();

  const [draftSettings, setDraftSettings] = useState(adminSettings);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueLocation, setNewVenueLocation] = useState('');
  const [newVenueCap, setNewVenueCap] = useState(150);
  const [newVenueDesc, setNewVenueDesc] = useState('');
  const [newCatName, setNewCatName] = useState('');

  const [rejectTarget, setRejectTarget] = useState<{
    type: 'event' | 'request' | 'venue';
    id: string;
    label: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [promoteTarget, setPromoteTarget] = useState<{
    userId: string;
    fullName: string;
    nextRole: UserRole;
  } | null>(null);
  const [reauthPassword, setReauthPassword] = useState('');

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastRole, setBroadcastRole] = useState<'ALL' | 'PARTICIPANT' | 'ORGANIZER'>('ALL');

  useEffect(() => {
    void loadAdminAllData();
  }, [loadAdminAllData]);

  useEffect(() => {
    setDraftSettings(adminSettings);
  }, [adminSettings]);

  const setSubRoute = (sub: AdminSubRoute) => {
    navigate('admin', { adminSubRoute: sub });
  };

  const pendingVenues = adminVenues.filter((v) => v.status === 'PENDING_APPROVAL');
  const pendingApprovalCount = adminPendingEvents.length + pendingVenues.length;
  const pendingOrgReqCount = adminOrganizerRequests.filter((r) => r.status === 'PENDING').length;

  const handleActionError = (err: unknown, fallback: string) => {
    showToast(err instanceof ApiError ? err.message : fallback);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      if (rejectTarget.type === 'event') await rejectEvent(rejectTarget.id, rejectReason.trim() || undefined);
      else if (rejectTarget.type === 'request')
        await rejectOrganizerRequest(rejectTarget.id, rejectReason.trim() || undefined);
      else await rejectVenue(rejectTarget.id, rejectReason.trim() || undefined);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      handleActionError(err, 'Rejection failed.');
    }
  };

  const handleConfirmSuperuserPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteTarget) return;
    try {
      await updateUserRole(promoteTarget.userId, promoteTarget.nextRole, reauthPassword);
      setPromoteTarget(null);
      setReauthPassword('');
    } catch (err) {
      handleActionError(err, 'Unable to update role.');
    }
  };

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: 'dashboard',
      active: adminSubRoute === 'overview',
      onClick: () => setSubRoute('overview'),
    },
    {
      id: 'host-dashboard',
      label: 'Host an Event',
      icon: 'add_circle',
      active: false,
      onClick: () => navigate('organizer'),
    },
    {
      id: 'pending-approvals',
      label: 'Pending Approvals',
      icon: 'pending_actions',
      active: adminSubRoute === 'pending-approvals',
      badge: pendingApprovalCount,
      onClick: () => setSubRoute('pending-approvals'),
    },
    {
      id: 'organizer-requests',
      label: 'Organizer Requests',
      icon: 'badge',
      active: adminSubRoute === 'organizer-requests',
      badge: pendingOrgReqCount,
      onClick: () => setSubRoute('organizer-requests'),
    },
    {
      id: 'events',
      label: 'All Events',
      icon: 'event',
      active: adminSubRoute === 'events',
      onClick: () => setSubRoute('events'),
    },
    {
      id: 'users',
      label: 'Users & Roles',
      icon: 'group',
      active: adminSubRoute === 'users',
      onClick: () => setSubRoute('users'),
    },
    {
      id: 'venues',
      label: 'Venues',
      icon: 'apartment',
      active: adminSubRoute === 'venues',
      onClick: () => setSubRoute('venues'),
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: 'category',
      active: adminSubRoute === 'categories',
      onClick: () => setSubRoute('categories'),
    },
    {
      id: 'registrations',
      label: 'Registrations',
      icon: 'confirmation_number',
      active: adminSubRoute === 'registrations',
      onClick: () => setSubRoute('registrations'),
    },
    {
      id: 'checkins',
      label: 'Check-Ins',
      icon: 'fact_check',
      active: adminSubRoute === 'checkins',
      onClick: () => setSubRoute('checkins'),
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: 'monitoring',
      active: adminSubRoute === 'analytics',
      onClick: () => setSubRoute('analytics'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings',
      active: adminSubRoute === 'settings',
      onClick: () => setSubRoute('settings'),
    },
    {
      id: 'audit-logs',
      label: 'Audit Logs',
      icon: 'history',
      active: adminSubRoute === 'audit-logs',
      onClick: () => setSubRoute('audit-logs'),
    },
  ];

  const maxTrend = Math.max(1, ...adminTrends.map((t) => t.count));

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased flex">
      <DashboardSidebar
        brandTitle="EventHub Admin"
        brandIcon="admin_panel_settings"
        onBrandClick={() => navigate('home')}
        navAriaLabel="Superuser navigation"
        items={navItems}
        userName={user?.fullName || 'Superuser'}
        userSubtitle="System Superuser"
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
            <h1 className="font-headline text-title-lg">{VIEW_TITLES[adminSubRoute]}</h1>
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
              Superuser Console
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
          {adminSubRoute === 'overview' && (
            <section className="flex flex-col gap-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Total Members
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {(adminStats?.totalMembers ?? adminUsers.length).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Organizers
                  </span>
                  <div className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums mt-1">
                    {adminStats?.totalOrganizers ?? 0}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Pending Approvals
                  </span>
                  <div className="font-headline text-headline-md text-warning tabular-nums mt-1">
                    {pendingApprovalCount}
                  </div>
                </div>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-5">
                  <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    Active Bookings
                  </span>
                  <div className="font-headline text-headline-md tabular-nums mt-1">
                    {(adminStats?.activeBookings ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-title-lg">Monthly Registrations</h2>
                  <div className="flex items-end gap-3 h-40 pt-4">
                    {adminTrends.map((bar, idx) => {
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
                            className={`w-full rounded-t ${idx === adminTrends.length - 1 ? 'bg-brand-teal' : 'bg-brand-violet'}`}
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
                  <h2 className="font-headline text-title-lg">Popular Categories</h2>
                  <div className="flex flex-col gap-3">
                    {adminPopularCategories.slice(0, 4).map((cat, idx) => (
                      <div key={cat.id}>
                        <div className="flex justify-between font-label text-label-sm mb-1">
                          <span>{cat.name}</span>
                          <span className="tabular-nums">{cat.percentage}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0 ? 'bg-brand-violet' : idx === 1 ? 'bg-brand-teal' : 'bg-brand-amber'
                            }`}
                            style={{ width: `${cat.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Pending Approvals (Events + Venues) */}
          {adminSubRoute === 'pending-approvals' && (
            <section className="flex flex-col gap-8">
              <div className="flex flex-col gap-3">
                <h2 className="font-headline text-title-lg">Pending Event Proposals</h2>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                        <th className="py-3 px-4 font-label text-label-md">Event</th>
                        <th className="py-3 px-4 font-label text-label-md">Organizer</th>
                        <th className="py-3 px-4 font-label text-label-md">Venue &amp; Schedule</th>
                        <th className="py-3 px-4 font-label text-label-md text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                      {adminPendingEvents.length > 0 ? (
                        adminPendingEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="py-3.5 px-4 font-medium">{ev.title}</td>
                            <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                              {ev.organizerName} ({ev.organizerClub})
                            </td>
                            <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                              {ev.venue} · {ev.scheduleShort}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => void approveEvent(ev.id).catch((e) => handleActionError(e, 'Approve failed'))}
                                  className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRejectTarget({ type: 'event', id: ev.id, label: ev.title })
                                  }
                                  className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-8 px-4 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                          >
                            All event proposals have been reviewed.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <h2 className="font-headline text-title-lg">Pending Organizer Venue Proposals</h2>
                <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                        <th className="py-3 px-4 font-label text-label-md">Venue</th>
                        <th className="py-3 px-4 font-label text-label-md">Submitted By</th>
                        <th className="py-3 px-4 font-label text-label-md">Location &amp; Capacity</th>
                        <th className="py-3 px-4 font-label text-label-md text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                      {pendingVenues.length > 0 ? (
                        pendingVenues.map((v) => (
                          <tr key={v.id}>
                            <td className="py-3.5 px-4 font-medium">{v.name}</td>
                            <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                              {v.creatorName || 'Organizer'}
                            </td>
                            <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                              {v.location} · {v.capacity} seats
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => void approveVenue(v.id).catch((e) => handleActionError(e, 'Approve failed'))}
                                  className="px-3 py-1.5 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-sm cursor-pointer"
                                >
                                  Approve Venue
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRejectTarget({ type: 'venue', id: v.id, label: v.name })
                                  }
                                  className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-8 px-4 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                          >
                            No pending organizer venue proposals.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Organizer Requests */}
          {adminSubRoute === 'organizer-requests' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Applicant</th>
                      <th className="py-3 px-4 font-label text-label-md">Club / Dept</th>
                      <th className="py-3 px-4 font-label text-label-md">Reason</th>
                      <th className="py-3 px-4 font-label text-label-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {adminOrganizerRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-medium">{req.applicant}</div>
                          <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {req.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {req.clubName} · {req.department}
                        </td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {req.reason}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {req.status === 'PENDING' ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void approveOrganizerRequest(req.id).catch((e) =>
                                    handleActionError(e, 'Approval failed'),
                                  )
                                }
                                className="px-3 py-1.5 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-sm cursor-pointer"
                              >
                                Approve Role
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setRejectTarget({
                                    type: 'request',
                                    id: req.id,
                                    label: req.applicant || req.clubName,
                                  })
                                }
                                className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                                req.status === 'APPROVED'
                                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                  : 'bg-error text-on-error'
                              }`}
                            >
                              {req.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: All Events */}
          {adminSubRoute === 'events' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Event</th>
                      <th className="py-3 px-4 font-label text-label-md">Organizer</th>
                      <th className="py-3 px-4 font-label text-label-md">Seats</th>
                      <th className="py-3 px-4 font-label text-label-md">Featured</th>
                      <th className="py-3 px-4 font-label text-label-md">Moderation Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {adminEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => navigate('event-details', { eventId: ev.id })}
                            className="font-headline text-title-md hover:underline text-left cursor-pointer"
                          >
                            {ev.title}
                          </button>
                          <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {ev.venue} · {ev.scheduleShort}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{ev.organizerClub}</td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {ev.booked} / {ev.capacity}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              void toggleEventFeatured(ev.id, !ev.featured).catch((e) =>
                                handleActionError(e, 'Failed'),
                              )
                            }
                            className={`px-2.5 py-1 rounded font-label text-label-sm cursor-pointer ${
                              ev.featured
                                ? 'bg-warning text-on-warning'
                                : 'border border-light-outline dark:border-dark-outline'
                            }`}
                          >
                            {ev.featured ? 'Featured' : 'Feature'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Change status for ${ev.title}`}
                            value={ev.rawStatus || 'PUBLISHED'}
                            onChange={(e) =>
                              void updateEventStatus(ev.id, e.target.value).catch((err) =>
                                handleActionError(err, 'Status change failed'),
                              )
                            }
                            className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-2.5 py-1 text-label-sm font-label"
                          >
                            <option value="DRAFT">DRAFT</option>
                            <option value="PENDING_APPROVAL">PENDING APPROVAL</option>
                            <option value="PUBLISHED">PUBLISHED</option>
                            <option value="REJECTED">REJECTED</option>
                            <option value="CANCELLED">CANCELLED</option>
                            <option value="COMPLETED">COMPLETED</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Users */}
          {adminSubRoute === 'users' && (
            <section className="flex flex-col gap-4">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                      <th className="py-3 px-4 font-label text-label-md">Member</th>
                      <th className="py-3 px-4 font-label text-label-md">Email</th>
                      <th className="py-3 px-4 font-label text-label-md">Role</th>
                      <th className="py-3 px-4 font-label text-label-md">Status</th>
                      <th className="py-3 px-4 font-label text-label-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3.5 px-4 font-medium">
                          {u.fullName}
                          <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                            {u.department}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Change role for ${u.fullName}`}
                            value={u.role}
                            disabled={u.id === user?.id}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              if (nextRole === 'SUPERUSER') {
                                setPromoteTarget({
                                  userId: u.id,
                                  fullName: u.fullName,
                                  nextRole,
                                });
                              } else {
                                void updateUserRole(u.id, nextRole).catch((err) =>
                                  handleActionError(err, 'Role change failed'),
                                );
                              }
                            }}
                            className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-2.5 py-1 text-label-sm font-label disabled:opacity-60"
                          >
                            <option value="PARTICIPANT">PARTICIPANT</option>
                            <option value="ORGANIZER">ORGANIZER</option>
                            <option value="SUPERUSER">SUPERUSER</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                              u.accountStatus === 'ACTIVE'
                                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                : 'bg-error text-on-error'
                            }`}
                          >
                            {u.accountStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {u.id !== user?.id && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateUserStatus(
                                  u.id,
                                  u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                ).catch((err) => handleActionError(err, 'Status update failed'))
                              }
                              className="px-3 py-1 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                            >
                              {u.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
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

          {/* VIEW: Venues */}
          {adminSubRoute === 'venues' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">All Campus Venues</h2>
                <div className="divide-y divide-light-outline dark:divide-dark-outline">
                  {adminVenues.map((v) => (
                    <div key={v.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-headline text-title-md">{v.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                              v.status === 'ACTIVE'
                                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                : v.status === 'PENDING_APPROVAL'
                                  ? 'bg-warning text-on-warning'
                                  : 'bg-error text-on-error'
                            }`}
                          >
                            {v.status}
                          </span>
                        </div>
                        <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary tabular-nums">
                          {v.location} · {v.capacity} seats · Submitted by {v.creatorName || 'System'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {v.status === 'PENDING_APPROVAL' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void approveVenue(v.id)}
                              className="px-2.5 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRejectTarget({ type: 'venue', id: v.id, label: v.name })
                              }
                              className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void updateVenue(v.id, {
                                status: v.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                              })
                            }
                            className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                          >
                            {v.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void deleteVenue(v.id).catch((err) =>
                              handleActionError(err, 'Cannot delete venue'),
                            )
                          }
                          className="px-2.5 py-1 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newVenueName.trim() || !newVenueLocation.trim()) return;
                  try {
                    await addAdminVenue({
                      name: newVenueName.trim(),
                      location: newVenueLocation.trim(),
                      zone: newVenueLocation.trim(),
                      capacity: newVenueCap,
                      description:
                        newVenueDesc.trim() ||
                        `${newVenueLocation.trim()} · Approved campus venue equipped for conferences and labs.`,
                      features: [`${newVenueCap} seats`, 'AV Equipped', 'Campus Wi-Fi'],
                      image: STITCH_IMAGES.venueInnovationHall,
                    });
                    setNewVenueName('');
                    setNewVenueLocation('');
                    setNewVenueDesc('');
                  } catch (err) {
                    handleActionError(err, 'Failed to add venue');
                  }
                }}
                className="lg:col-span-5 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-3"
              >
                <h2 className="font-headline text-title-lg">Add Active Venue Directly</h2>
                <input
                  type="text"
                  required
                  value={newVenueName}
                  onChange={(e) => setNewVenueName(e.target.value)}
                  placeholder="Venue name"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                />
                <input
                  type="text"
                  required
                  value={newVenueLocation}
                  onChange={(e) => setNewVenueLocation(e.target.value)}
                  placeholder="Wing / Block"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                />
                <input
                  type="number"
                  min={10}
                  value={newVenueCap}
                  onChange={(e) => setNewVenueCap(Number(e.target.value))}
                  placeholder="Capacity"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md tabular-nums"
                />
                <textarea
                  rows={2}
                  value={newVenueDesc}
                  onChange={(e) => setNewVenueDesc(e.target.value)}
                  placeholder="Short venue description"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                />
                <button
                  type="submit"
                  className="self-start px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                >
                  Create Active Venue
                </button>
              </form>
            </section>
          )}

          {/* VIEW: Categories */}
          {adminSubRoute === 'categories' && (
            <section className="max-w-3xl rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5">
              <h2 className="font-headline text-title-lg">Manage Event Categories</h2>
              <div className="divide-y divide-light-outline dark:divide-dark-outline">
                {adminCategories.map((cat) => (
                  <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-headline text-title-md">{cat.name}</span>
                      <span className="ml-2 font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        ({cat.eventCount ?? 0} published events)
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleCategory(cat.id, !cat.active)}
                        className="px-3 py-1 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
                      >
                        {cat.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void deleteCategory(cat.id).catch((e) =>
                            handleActionError(e, 'Cannot delete category'),
                          )
                        }
                        className="px-3 py-1 rounded border border-light-outline dark:border-dark-outline text-error font-label text-label-sm cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newCatName.trim()) return;
                  try {
                    await addCategory({ name: newCatName.trim() });
                    setNewCatName('');
                  } catch (err) {
                    handleActionError(err, 'Failed to add category');
                  }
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
            </section>
          )}

          {/* VIEW: Registrations */}
          {adminSubRoute === 'registrations' && (
            <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                    <th className="py-3 px-4 font-label text-label-md">Participant</th>
                    <th className="py-3 px-4 font-label text-label-md">Event</th>
                    <th className="py-3 px-4 font-label text-label-md">Pass Code</th>
                    <th className="py-3 px-4 font-label text-label-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                  {adminRegistrations.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4">
                        <div className="font-medium">{r.participantName}</div>
                        <div className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {r.participantEmail}
                        </div>
                      </td>
                      <td className="py-3 px-4">{r.eventTitle}</td>
                      <td className="py-3 px-4 tabular-nums font-label text-label-sm">
                        {r.passCode}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* VIEW: Check-Ins */}
          {adminSubRoute === 'checkins' && (
            <section className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
                    <th className="py-3 px-4 font-label text-label-md">Participant</th>
                    <th className="py-3 px-4 font-label text-label-md">Event</th>
                    <th className="py-3 px-4 font-label text-label-md">Pass Code</th>
                    <th className="py-3 px-4 font-label text-label-md">Checked In At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                  {adminCheckIns.map((c) => (
                    <tr key={c.checkIn.id}>
                      <td className="py-3 px-4">{c.participantName}</td>
                      <td className="py-3 px-4">{c.eventTitle}</td>
                      <td className="py-3 px-4 tabular-nums font-label text-label-sm">
                        {c.passCode}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        {new Date(c.checkIn.checkedInAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {adminCheckIns.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary"
                      >
                        No check-ins recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          )}

          {/* VIEW: Analytics */}
          {adminSubRoute === 'analytics' && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">Venue Utilization</h2>
                <div className="flex flex-col gap-3">
                  {adminVenueUtilization.map((v) => (
                    <div key={v.id}>
                      <div className="flex justify-between font-label text-label-sm mb-1">
                        <span>
                          {v.name} ({v.eventCount} events)
                        </span>
                        <span className="tabular-nums">{v.utilization}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                        <div
                          className="h-full bg-brand-teal rounded-full"
                          style={{ width: `${v.utilization}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg">Active Campus Organizers</h2>
                <div className="divide-y divide-light-outline dark:divide-dark-outline">
                  {adminOrganizerActivity.map((o) => (
                    <div key={o.id} className="py-2.5 flex justify-between">
                      <span>
                        {o.name} ({o.clubName})
                      </span>
                      <span className="font-label text-label-sm tabular-nums text-light-secondary dark:text-dark-secondary">
                        {o.eventsHosted} events
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* VIEW: Audit Logs */}
          {adminSubRoute === 'audit-logs' && (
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
                    {adminAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4">{log.administrator}</td>
                        <td className="py-3 px-4 text-light-secondary dark:text-dark-secondary">
                          {log.action}
                        </td>
                        <td className="py-3 px-4">{log.resource}</td>
                        <td className="py-3 px-4 tabular-nums text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW: Platform Settings & Broadcast */}
          {adminSubRoute === 'settings' && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void updateSettings(draftSettings).catch((err) =>
                    handleActionError(err, 'Failed to save settings'),
                  );
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <h2 className="font-headline text-title-lg">Platform Governance Settings</h2>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Platform Name</span>
                  <input
                    type="text"
                    value={draftSettings.platformName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, platformName: e.target.value })
                    }
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Default Timezone</span>
                  <input
                    type="text"
                    value={draftSettings.defaultTimezone}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, defaultTimezone: e.target.value })
                    }
                    className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex items-center justify-between gap-4">
                  <span className="font-body text-body-md">
                    Require Superuser approval before publishing events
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
                <label className="flex items-center justify-between gap-4">
                  <span className="font-body text-body-md">
                    Auto-generate signed QR passes on registration
                  </span>
                  <input
                    type="checkbox"
                    checked={draftSettings.autoGenerateQrPasses}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        autoGenerateQrPasses: e.target.checked,
                      })
                    }
                    className="rounded text-brand-violet"
                  />
                </label>
                <button
                  type="submit"
                  className="self-start px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
                >
                  Save Settings
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
                  try {
                    await broadcastNotification(
                      broadcastTitle.trim(),
                      broadcastMsg.trim(),
                      broadcastRole,
                    );
                    setBroadcastTitle('');
                    setBroadcastMsg('');
                  } catch (err) {
                    handleActionError(err, 'Broadcast failed');
                  }
                }}
                className="rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
              >
                <h2 className="font-headline text-title-lg">Broadcast Campus Announcement</h2>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="Announcement title"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                />
                <textarea
                  rows={3}
                  required
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  placeholder="Message body delivered to user notifications..."
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                />
                <select
                  value={broadcastRole}
                  onChange={(e) =>
                    setBroadcastRole(e.target.value as 'ALL' | 'PARTICIPANT' | 'ORGANIZER')
                  }
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                >
                  <option value="ALL">All Active Users</option>
                  <option value="PARTICIPANT">Participants Only</option>
                  <option value="ORGANIZER">Organizers Only</option>
                </select>
                <button
                  type="submit"
                  className="self-start px-5 py-2.5 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-md cursor-pointer"
                >
                  Send Broadcast
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
          >
            <h3 className="font-headline text-title-lg">Reject: {rejectTarget.label}</h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Optional rejection reason or guidance..."
              className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-error text-on-error font-label text-label-sm cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Superuser Promotion Re-authentication Modal */}
      {promoteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPromoteTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmSuperuserPromote}
            className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-4"
          >
            <h3 className="font-headline text-title-lg">Confirm Superuser Grant</h3>
            <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Enter your current Superuser password to promote <strong>{promoteTarget.fullName}</strong>{' '}
              to SUPERUSER.
            </p>
            <input
              type="password"
              required
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              placeholder="Your Superuser password"
              className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPromoteTarget(null);
                  setReauthPassword('');
                }}
                className="px-4 py-2 rounded border border-light-outline dark:border-dark-outline font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
              >
                Confirm Promotion
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
