/**
 * Status badge component.
 * Variants: confirmed, unclear, missing, neutral, priority-high, priority-medium, priority-low
 */
export default function Badge({ variant = 'neutral', children, className = '' }) {
  const variants = {
    confirmed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    unclear: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    missing: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    'priority-high': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    'priority-medium': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    'priority-low': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
