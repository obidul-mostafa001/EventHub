import { useEventHub } from '../context/EventHubContext';
import { QrCodeSvg } from './QrCodeSvg';

export function QrPassModal() {
  const { qrModalBooking, closeQrModal, navigate } = useEventHub();

  if (!qrModalBooking) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQrModal();
      }}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              Frontend Demonstration Pass
            </span>
            <h3
              id="qr-modal-title"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {qrModalBooking.eventTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeQrModal}
            aria-label="Close QR pass modal"
            className="w-8 h-8 rounded bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:opacity-80 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 rounded-md bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline flex flex-col items-center gap-3">
          <div className="p-3 rounded bg-white">
            <QrCodeSvg passId={qrModalBooking.passId} size={128} />
          </div>
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {qrModalBooking.passId}
          </span>
          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center">
            Simulated frontend pass for UI preview only. Not backend-verified.
          </span>
        </div>

        <div className="flex flex-col gap-1.5 text-body-md font-body text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
          <div className="flex justify-between">
            <span>Participant</span>
            <span className="text-light-on-surface dark:text-dark-on-surface font-medium">
              {qrModalBooking.participantName}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Schedule</span>
            <span className="text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {qrModalBooking.schedule.split('·')[0]?.trim() || qrModalBooking.schedule}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Venue</span>
            <span className="text-light-on-surface dark:text-dark-on-surface">
              {qrModalBooking.venue}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            closeQrModal();
            navigate('participant');
          }}
          className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-opacity duration-state-change cursor-pointer"
        >
          Open Participant Dashboard
        </button>
      </div>
    </div>
  );
}
