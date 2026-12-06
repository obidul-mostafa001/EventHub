import { useEventHub } from '../context/EventHubContext';

export function PublicFooter() {
  const { navigate, role, user } = useEventHub();

  return (
    <footer className="border-t border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            EventHub
          </span>
          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
            University Event Discovery, Registration &amp; Campus Venue Governance
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-6 font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
          <button
            type="button"
            onClick={() => navigate('events')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            Browse Events
          </button>
          <button
            type="button"
            onClick={() => navigate('venues')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            Venues
          </button>
          {role === 'ORGANIZER' && (
            <button
              type="button"
              onClick={() => navigate('organizer')}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Organizer Portal
            </button>
          )}
          {role === 'SUPERUSER' && (
            <button
              type="button"
              onClick={() => navigate('organizer')}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Host an Event
            </button>
          )}
          {role === 'SUPERUSER' && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Admin Panel
            </button>
          )}
          {!user ? (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Sign In
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                navigate(
                  role === 'SUPERUSER'
                    ? 'admin'
                    : role === 'ORGANIZER'
                      ? 'organizer'
                      : 'participant',
                )
              }
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              My Dashboard
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
