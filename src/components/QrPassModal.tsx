import { useState } from 'react';
import { useEventHub } from '../context/EventHubContext';
import { QrCodeSvg } from './QrCodeSvg';

export function QrPassModal() {
  const { qrModalBooking, closeQrModal, navigate, rotatePassToken, showToast } = useEventHub();
  const [rotating, setRotating] = useState(false);

  if (!qrModalBooking) return null;

  const qrValue = qrModalBooking.qrPayload || qrModalBooking.passCode || qrModalBooking.passId;

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(qrValue);
      showToast('QR pass token copied to clipboard');
    } catch {
      showToast('Copy failed — please select and copy the token manually');
    }
  };

  const handleRotate = async () => {
    setRotating(true);
    try {
      await rotatePassToken(qrModalBooking.id);
    } finally {
      setRotating(false);
    }
  };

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
              Verified Digital Event Pass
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
            <QrCodeSvg passId={qrValue} size={136} />
          </div>
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {qrModalBooking.passCode || qrModalBooking.passId}
          </span>
          <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center">
            Cryptographically signed pass. Present at venue check-in; contains no private user
            data.
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyToken}
              className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card font-label text-label-sm hover:border-brand-violet cursor-pointer"
            >
              Copy QR Token
            </button>
            {qrModalBooking.status === 'Active' && !qrModalBooking.checkedIn && (
              <button
                type="button"
                disabled={rotating}
                onClick={handleRotate}
                className="px-3 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card font-label text-label-sm hover:border-brand-teal cursor-pointer disabled:opacity-60"
              >
                {rotating ? 'Rotating...' : 'Rotate Token'}
              </button>
            )}
          </div>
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
          Open My Bookings
        </button>
      </div>
    </div>
  );
}
