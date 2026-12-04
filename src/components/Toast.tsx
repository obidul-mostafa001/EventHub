import { useEventHub } from '../context/EventHubContext';

export function Toast() {
  const { toastMessage } = useEventHub();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-md flex items-center gap-2.5 shadow-lg"
    >
      <span
        className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-title-md"
        aria-hidden="true"
      >
        check_circle
      </span>
      <span>{toastMessage}</span>
    </div>
  );
}
