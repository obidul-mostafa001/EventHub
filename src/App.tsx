import { QrPassModal } from './components/QrPassModal';
import { Toast } from './components/Toast';
import { EventHubProvider, useEventHub } from './context/EventHubContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { EventDiscoveryPage } from './pages/EventDiscoveryPage';
import { HomePage } from './pages/HomePage';
import { OrganizerDashboard } from './pages/OrganizerDashboard';
import { ParticipantDashboard } from './pages/ParticipantDashboard';
import { SignUpPage } from './pages/SignUpPage';
import { VenuesPage } from './pages/VenuesPage';

function UnauthorizedScreen() {
  const { navigate, role, user } = useEventHub();
  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 sm:p-8 flex flex-col gap-4 text-center">
        <div className="w-12 h-12 mx-auto rounded-full bg-error/15 text-error flex items-center justify-center">
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            gpp_maybe
          </span>
        </div>
        <h1 className="font-headline text-headline-md">Access Restricted</h1>
        <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
          {user
            ? `Your current role (${role}) does not have permission to open this workspace.`
            : 'Please sign in with an authorized account to access this workspace.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-4 py-2 rounded border border-light-outline dark:border-dark-outline font-label text-label-md cursor-pointer"
          >
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) navigate('auth');
              else if (role === 'SUPERUSER') navigate('admin');
              else if (role === 'ORGANIZER') navigate('organizer');
              else navigate('participant');
            }}
            className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
          >
            {user ? 'Open My Dashboard' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EventHubRouter() {
  const { route, user, role, authLoading } = useEventHub();

  if (authLoading && (route === 'participant' || route === 'organizer' || route === 'admin')) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
        <span className="font-headline text-title-lg">Restoring session...</span>
      </div>
    );
  }

  let content: React.ReactNode = <HomePage />;

  if (route === 'events') content = <EventDiscoveryPage />;
  else if (route === 'event-details') content = <EventDetailsPage />;
  else if (route === 'venues') content = <VenuesPage />;
  else if (route === 'auth') content = <AuthPage />;
  else if (route === 'signup') content = <SignUpPage />;
  else if (route === 'unauthorized') content = <UnauthorizedScreen />;
  else if (route === 'participant') {
    if (!user) content = <AuthPage />;
    else if (role === 'PARTICIPANT' || role === 'ORGANIZER') content = <ParticipantDashboard />;
    else content = <UnauthorizedScreen />;
  } else if (route === 'organizer') {
    if (!user) content = <AuthPage />;
    else if (role === 'ORGANIZER' || role === 'SUPERUSER') content = <OrganizerDashboard />;
    else content = <UnauthorizedScreen />;
  } else if (route === 'admin') {
    if (!user) content = <AuthPage />;
    else if (role === 'SUPERUSER') content = <AdminDashboard />;
    else content = <UnauthorizedScreen />;
  }

  return (
    <>
      {content}
      <QrPassModal />
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <EventHubProvider>
      <EventHubRouter />
    </EventHubProvider>
  );
}
