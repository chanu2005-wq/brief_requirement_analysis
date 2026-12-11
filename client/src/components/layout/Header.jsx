import { Menu } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function Header({ title, description, onMenuClick }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-border dark:border-slate-700 bg-surface dark:bg-ink px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-surface-hover dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-ink dark:text-white">
            {title}
          </h1>

          <p className="mt-0.5 hidden text-sm text-muted dark:text-slate-400 sm:block">
            {description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-surface-active dark:hover:bg-slate-700 transition-colors"
        >
          {isDark ? <span className="text-[16px]">☀️</span> : <span className="text-[16px]">🌙</span>}
          <span className="sr-only">{isDark ? 'Dark mode' : 'Light mode'}</span>
        </button>
      </div>
    </header>
  );
}
