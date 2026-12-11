import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const pageDetails = {
  '/': {
    title: 'Dashboard',
    description:
      'Overview of recent analyses, quick stats, and shortcuts to start a new analysis.',
  },
  '/new-analysis': {
    title: 'New Analysis',
    description:
      'Paste raw requirements or upload a document (PDF/DOCX/TXT) to generate a structured analysis.',
  },
  '/analysis': {
    title: 'Analysis Result',
    description:
      'Review structured requirements, user stories, acceptance criteria, priorities, and risks.',
  },
  '/history': {
    title: 'History',
    description: 'Search and filter past analyses stored in MongoDB.',
  },
  '/settings': {
    title: 'Settings',
    description: 'Manage theme and preferences.',
  },
  '/loading': {
    title: 'Analysing Request',
    description: 'Please wait while your request is being reviewed.',
  },
  '/error': {
    title: 'Analysis Error',
    description: 'Review the error and try again.',
  },
  '/questions': {
    title: 'Client Questions',
    description: 'Review and edit clarification questions linked to missing and unclear items.',
  },
  '/brief': {
    title: 'Project Brief Editor',
    description: 'Edit and copy your evidence-only project brief.',
  },
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    pageDetails[location.pathname] || {
      title: 'BriefReady',
      description: 'Scope and project brief clarity.',
    };

  // Close mobile navigation after route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-bg dark:bg-ink">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar — fixed on desktop, drawer on mobile */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main application column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-64">
        <Header
          title={currentPage.title}
          description={currentPage.description}
          onMenuClick={() => setSidebarOpen(true)}
        />

        {/* Page content — flex-1 pushes footer to bottom */}
        <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-5xl">
            <Outlet />
          </div>
        </main>

        {/* Application footer — always at bottom via mt-auto */}
        <footer className="mt-auto border-t border-border dark:border-slate-700 bg-surface dark:bg-ink px-6 py-4">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-center text-xs text-muted dark:text-slate-400 sm:flex-row sm:text-left">
            <span>© {new Date().getFullYear()} BriefReady</span>
            <span>Built for freelancers and independent developers.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
