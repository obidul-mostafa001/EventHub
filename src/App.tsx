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

function EventHubRouter() {
  const { route } = useEventHub();

  return (
    <>
      {route === 'home' && <HomePage />}
      {route === 'events' && <EventDiscoveryPage />}
      {route === 'event-details' && <EventDetailsPage />}
      {route === 'venues' && <VenuesPage />}
      {route === 'auth' && <AuthPage />}
      {route === 'signup' && <SignUpPage />}
      {route === 'participant' && <ParticipantDashboard />}
      {route === 'organizer' && <OrganizerDashboard />}
      {route === 'admin' && <AdminDashboard />}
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
