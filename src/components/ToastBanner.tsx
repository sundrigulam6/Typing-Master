export function ToastBanner({
  message,
  tone = 'success',
  onClose,
}: {
  message: string | null;
  tone?: 'success' | 'error';
  onClose?: () => void;
}) {
  if (!message) return null;
  const styles =
    tone === 'error'
      ? 'bg-error-tint text-error border-error/30 dark:bg-red-950/60 dark:text-red-200'
      : 'bg-success-tint text-success border-success/30 dark:bg-green-950/60 dark:text-green-200';

  return (
    <div
      role="status"
      className={`fixed bottom-20 lg:bottom-6 end-4 z-50 flex items-center gap-2 px-4 py-3 rounded-md border shadow-lg text-label-lg ${styles}`}
    >
      <span className="material-symbols-outlined text-[20px]">
        {tone === 'error' ? 'error' : 'check_circle'}
      </span>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="ms-2 opacity-75 hover:opacity-100">
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      )}
    </div>
  );
}
