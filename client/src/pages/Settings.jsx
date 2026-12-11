import { useTheme } from '../context/ThemeContext';
import Button from '../components/ui/Button';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import { Sun, Moon, AlertCircle, CheckCircle } from 'lucide-react';

export default function Settings() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [toasts, toast, dismiss] = useToast();
  const isDark = theme === 'dark';

  const themeCardBase =
    'relative flex items-center gap-3 p-3 rounded-lg border text-left transition-colors';

  const selectedCard =
    'border-indigo-600 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 ring-2 ring-indigo-500/30';

  const unselectedCard =
    'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 hover:bg-slate-100 dark:hover:bg-slate-800';

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-2xl">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ink dark:text-white">Settings</h1>
        <p className="text-muted dark:text-slate-400">
          Manage your appearance and preferences.
        </p>
      </div>

      {/* Theme */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-ink dark:text-white">Theme</h2>
            <p className="text-sm text-muted dark:text-slate-400">
              Choose your preferred color scheme. Your choice is saved in this
              browser.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleTheme()}
              aria-pressed={isDark}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="group" aria-label="Theme">
          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-pressed={!isDark}
            className={`${themeCardBase} ${!isDark ? selectedCard : unselectedCard}`}
          >
            <Sun size={18} className="text-yellow-500" />
            <div className="flex-1">
              <p className="text-sm font-medium text-ink dark:text-white">Light</p>
              <p className="text-xs text-muted dark:text-slate-400">
                White background, black text
              </p>
            </div>
            {!isDark && (
              <CheckCircle size={18} className="text-indigo-600 dark:text-indigo-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-pressed={isDark}
            className={`${themeCardBase} ${isDark ? selectedCard : unselectedCard}`}
          >
            <Moon size={18} className="text-indigo-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-ink dark:text-white">Dark</p>
              <p className="text-xs text-muted dark:text-slate-400">
                Black background, white text
              </p>
            </div>
            {isDark && (
              <CheckCircle size={18} className="text-indigo-600 dark:text-indigo-400" />
            )}
          </button>
        </div>
      </div>

      {/* Data / storage */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 mb-6 shadow-sm">
        <h2 className="text-lg font-bold text-ink dark:text-white mb-4">Data &amp; Storage</h2>
        <p className="text-sm text-muted dark:text-slate-400 mb-4">
          BriefReady stores your analysis records in <strong>MongoDB</strong> via
          the backend API. Only your theme preference is saved in this browser.
        </p>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              History storage
            </span>
            <span className="text-xs font-medium bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded">
              MongoDB (backend)
            </span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Analysis engine
            </span>
            <span className="text-xs font-medium bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-2 py-1 rounded">
              Deterministic demo logic (_demo: true)
            </span>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-bold text-ink dark:text-white mb-4">About</h2>
        <p className="text-sm text-muted dark:text-slate-400 mb-3">
          BriefReady v1.0 — Demo Edition
        </p>
        <p className="text-xs text-muted dark:text-slate-500">
          Structured project requirement analysis. Converts raw client requests
          into editable briefs with evidence traceability using deterministic demo
          logic (no live AI model integrated).
        </p>
      </div>
    </div>
  );
}
