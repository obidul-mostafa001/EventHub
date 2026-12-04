import { useEffect, useRef, useState } from 'react';
import { useEventHub } from '../context/EventHubContext';
import type { DemoRole, PageRoute } from '../types';

const ROLE_LABELS: Record<DemoRole, string> = {
  guest: 'Login / Register',
  participant: 'Tariq A. · Participant',
  organizer: 'Omar K. · Organizer',
  admin: 'Dr. Hassan · Admin',
};

export function PublicHeader() {
  const {
    route,
    navigate,
    theme,
    toggleTheme,
    role,
    switchRole,
    notifications,
    markAllNotificationsRead,
  } = useEventHub();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRoleChange = (nextRole: DemoRole) => {
    switchRole(nextRole);
  };

  const handleCtaClick = () => {
    if (role === 'guest') navigate('auth');
    else if (role === 'participant') navigate('participant');
    else if (role === 'organizer') navigate('organizer');
    else navigate('admin');
  };

  const go = (target: PageRoute) => {
    setMobileOpen(false);
    navigate(target);
  };

  const linkClass = (active: boolean) =>
    active
      ? 'font-label text-label-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 cursor-pointer'
      : 'font-label text-label-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <header className="sticky top-0 z-40 bg-light-surface-secondary dark:bg-dark-surface-secondary border-b border-light-outline dark:border-dark-outline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Nav Links */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet rounded shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                event_available
              </span>
            </div>
            <span className="font-headline text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              EventHub
            </span>
          </button>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6">
            <button type="button" onClick={() => go('home')} className={linkClass(route === 'home')}>
              Home
            </button>
            <button
              type="button"
              onClick={() => go('events')}
              className={linkClass(route === 'events' || route === 'event-details')}
            >
              Browse Events
            </button>
            <button
              type="button"
              onClick={() => go('venues')}
              className={linkClass(route === 'venues')}
            >
              Venues
            </button>
            {role === 'participant' && (
              <button
                type="button"
                onClick={() => go('participant')}
                className={linkClass(route === 'participant')}
              >
                My Bookings
              </button>
            )}
            {role !== 'guest' && (
              <button
                type="button"
                onClick={() => go('organizer')}
                className={linkClass(route === 'organizer')}
              >
                Host an Event
              </button>
            )}
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => go('admin')}
                className="font-label text-label-lg text-light-secondary dark:text-dark-secondary hover:opacity-80 transition-opacity duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin
              </button>
            )}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Demo Role Switcher */}
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline">
            <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary whitespace-nowrap">
              Demo Role:
            </span>
            <select
              aria-label="Switch demo role"
              value={role}
              onChange={(e) => handleRoleChange(e.target.value as DemoRole)}
              className="bg-transparent border-0 p-0 pr-1 font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:outline-none cursor-pointer"
            >
              <option value="guest" className="bg-light-surface-card dark:bg-dark-surface-card">
                Guest
              </option>
              <option value="participant" className="bg-light-surface-card dark:bg-dark-surface-card">
                Participant
              </option>
              <option value="organizer" className="bg-light-surface-card dark:bg-dark-surface-card">
                Organizer
              </option>
              <option value="admin" className="bg-light-surface-card dark:bg-dark-surface-card">
                Admin
              </option>
            </select>
          </div>

          {/* Notification Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                notifications
              </span>
              {unreadCount > 0 && (
                <span
                  role="status"
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-teal"
                />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-md bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-4 z-50 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-light-outline dark:border-dark-outline">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Notifications
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                      {unreadCount} unread
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
                <div className="divide-y divide-light-outline dark:divide-dark-outline max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {n.title}
                        </span>
                        {n.unread && <span className="w-2 h-2 rounded-full bg-brand-teal shrink-0" />}
                      </div>
                      <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                        {n.body}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark or light theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline transition-colors duration-state-change hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {/* Auth / Profile */}
          <button
            type="button"
            onClick={handleCtaClick}
            className="hidden sm:inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{ROLE_LABELS[role]}</span>
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => go('home')}
              className="text-left font-label text-label-lg text-light-on-surface dark:text-dark-on-surface py-1 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => go('events')}
              className="text-left font-label text-label-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary py-1 cursor-pointer"
            >
              Browse Events
            </button>
            <button
              type="button"
              onClick={() => go('venues')}
              className="text-left font-label text-label-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary py-1 cursor-pointer"
            >
              Venues
            </button>
            {role === 'participant' && (
              <button
                type="button"
                onClick={() => go('participant')}
                className="text-left font-label text-label-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary py-1 cursor-pointer"
              >
                My Bookings
              </button>
            )}
            <button
              type="button"
              onClick={() => go('organizer')}
              className="text-left font-label text-label-lg text-light-on-surface-secondary dark:text-dark-on-surface-secondary py-1 cursor-pointer"
            >
              Host an Event
            </button>
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => go('admin')}
                className="text-left font-label text-label-lg text-light-secondary dark:text-dark-secondary py-1 cursor-pointer"
              >
                Admin Dashboard
              </button>
            )}
            <div className="pt-2 border-t border-light-outline dark:border-dark-outline flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                Demo Role
              </span>
              <select
                aria-label="Switch demo role on mobile"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as DemoRole)}
                className="rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-2.5 py-1 font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="guest">Guest</option>
                <option value="participant">Participant</option>
                <option value="organizer">Organizer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                handleCtaClick();
              }}
              className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
            >
              {ROLE_LABELS[role]}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
