import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  FileCheck2,
  PlusCircle,
  Layout as LayoutIcon,
  FileText,
  History,
  Settings,
  X,
  LogOut,
} from 'lucide-react';
import { ROUTES } from '../../utils/constants';

const baseLink =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150';

const inactiveStyle =
  'text-slate-600 dark:text-slate-400 hover:bg-surface-hover dark:hover:bg-slate-800 hover:text-ink dark:hover:text-white';

const activeStyle =
  'bg-indigo-50 dark:bg-indigo-900/20 text-navy dark:text-indigo-400';

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();

  const navItems = [
    {
      href: ROUTES.DASHBOARD,
      icon: <LayoutIcon size={19} className="shrink-0" />,
      label: 'Dashboard',
    },
    {
      href: ROUTES.NEW_ANALYSIS,
      icon: <PlusCircle size={19} className="shrink-0" />,
      label: 'New Analysis',
    },
    {
      href: ROUTES.HISTORY,
      icon: <History size={19} className="shrink-0" />,
      label: 'History',
    },
    {
      href: ROUTES.SETTINGS,
      icon: <Settings size={19} className="shrink-0" />,
      label: 'Settings',
    },
  ];

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50
        flex w-64 flex-col justify-between
        border-r border-border dark:border-slate-700 bg-surface dark:bg-ink
        transition-transform duration-200 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
      `}
    >
      <div className="flex flex-col gap-8 p-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            onClick={onClose}
            className="flex min-w-0 items-center gap-3 rounded"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
              <FileCheck2 size={20} />
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-bold text-navy dark:text-white">
                BriefReady
              </span>
              <span className="text-[11px] text-muted dark:text-slate-400">
                AI Requirement Analyzer
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted dark:text-slate-400 hover:bg-surface-hover dark:hover:bg-slate-800 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <NavLink
                key={item.label}
                to={item.href}
                onClick={onClose}
                end={item.href === '/'}
                className={({ isActive: navActive }) =>
                  `${baseLink} ${navActive ? activeStyle : inactiveStyle}`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Sidebar bottom section */}
      <div className="mt-auto border-t border-border dark:border-slate-700 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-hover dark:bg-slate-800 text-muted dark:text-slate-300 text-xs font-medium font-mono">
            BR
          </div>
          <div className="min-w-0 flex-col">
            <p className="font-mono text-xs text-muted dark:text-slate-400">
              BriefReady v1.0
            </p>
            <p className="mt-1 text-xs text-muted dark:text-slate-400">
              Hackathon Edition
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted dark:text-slate-300 hover:bg-surface-hover dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
