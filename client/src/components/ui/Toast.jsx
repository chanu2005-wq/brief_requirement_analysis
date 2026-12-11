import { useEffect } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';

const ICONS = {
  info: <Info size={16} className="text-indigo-600 dark:text-indigo-400" />,
  success: <CheckCircle size={16} className="text-green-600 dark:text-green-400" />,
  warning: <AlertCircle size={16} className="text-amber-600 dark:text-amber-400" />,
  error: <AlertCircle size={16} className="text-red-600 dark:text-red-400" />,
};

const BG = {
  info: 'bg-indigo-50 dark:bg-indigo-900/20',
  success: 'bg-green-50 dark:bg-green-900/20',
  warning: 'bg-amber-50 dark:bg-amber-900/20',
  error: 'bg-red-50 dark:bg-red-900/20',
};

const TEXT = {
  info: 'text-indigo-700 dark:text-indigo-300',
  success: 'text-green-700 dark:text-green-300',
  warning: 'text-amber-700 dark:text-amber-300',
  error: 'text-red-700 dark:text-red-300',
};

export default function Toast({ toast, onDismiss }) {
  const { id, message, type = 'info' } = toast;

  // Auto-dismiss after 5s
  useEffect(() => {
    const t = setTimeout(() => onDismiss(id), 5000);
    return () => clearTimeout(t);
  }, [id, onDismiss]);

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-in fade-in slide-in-from-right-2 duration-300 ${
        BG[type]
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">{ICONS[type]}</div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${TEXT[type]}`}>{message}</p>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        className="flex-shrink-0 p-1.5 rounded-md text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        aria-label="Dismiss"
      >
        <span className="sr-only">Dismiss</span>
        <span className="block w-4 h-4">
          <svg
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            className="w-4 h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </span>
      </button>
    </div>
  );
}

/**
 * Toast container — renders a stack of toasts.
 * Usage: <ToastContainer toasts={toasts} onDismiss={dismiss} />
 */
export function ToastContainer({ toasts = [], onDismiss }) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
      <div className="pointer-events-auto w-0 h-0" />
    </div>
  );
}
