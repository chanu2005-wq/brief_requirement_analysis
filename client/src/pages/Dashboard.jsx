import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { fetchAnalyses } from '../services/api';
import { FileText, Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import Loader from '../components/ui/Loader';

export default function Dashboard() {
  const [analyses, setAnalyses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalyses = useCallback(async (isCancelled = () => false) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAnalyses({ page: 1, limit: 100 });
      if (!isCancelled()) {
        const items = data?.items || [];
        setAnalyses(items);
        setTotalCount(typeof data?.total === 'number' ? data.total : items.length);
        setLoading(false);
      }
    } catch (err) {
      if (!isCancelled()) {
        setLoading(false);
        setError(
          err.response?.data?.error?.message ||
            err.message ||
            'Failed to load analyses.'
        );
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadAnalyses(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadAnalyses]);

  const handleRetry = () => {
    loadAnalyses();
  };

  const total = totalCount;
  const confirmedCount = analyses.reduce(
    (sum, a) => sum + (a.functionalRequirements?.filter((r) => r.status === 'confirmed').length || 0),
    0
  );
  const unclearCount = analyses.reduce(
    (sum, a) => sum + (a.functionalRequirements?.filter((r) => r.status === 'unclear').length || 0),
    0
  );
  const missingCount = analyses.reduce(
    (sum, a) => sum + (a.risksAndClarifications?.filter((r) => r.status === 'to-be-confirmed').length || 0),
    0
  );

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Loader size="lg" message="Loading dashboard…" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-ink dark:text-white mb-2">Dashboard</h1>
          <p className="text-muted dark:text-slate-400 text-lg">
            Overview of your analyses and quick shortcuts to get started.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-300 mb-1">
                Failed to load analyses
              </h3>
              <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <Button variant="primary" onClick={handleRetry} size="sm">
              <RefreshCw size={14} className="mr-2" />
              Retry
            </Button>
          </div>
        </div>

        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Get started
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Paste raw requirements and let BriefReady extract structured output
              with evidence traceability.
            </p>
            <Link to={ROUTES.NEW_ANALYSIS} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              New Analysis <span aria-hidden="true">→</span>
            </Link>
          </Card>
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Past work
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Review and reuse previous analyses from your history.
            </p>
            <Link to={ROUTES.HISTORY} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              View History <span aria-hidden="true">→</span>
            </Link>
          </Card>
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Preferences
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Set your theme and default options.
            </p>
            <Link to={ROUTES.SETTINGS} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              Open Settings <span aria-hidden="true">→</span>
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-ink dark:text-white mb-2">Dashboard</h1>
          <p className="text-muted dark:text-slate-400 text-lg">
            Overview of your analyses and quick shortcuts to get started.
          </p>
        </div>

        <EmptyState
          icon={<FileText className="h-12 w-12 text-muted" />}
          title="No analyses yet"
          description={
            "You haven't created any analyses yet. Start by pasting a client request or uploading a document."
          }
          actionLabel="Start a New Analysis"
          actionHref={ROUTES.NEW_ANALYSIS}
        />

        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Get started
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Paste raw requirements and let BriefReady extract structured output
              with evidence traceability.
            </p>
            <Link to={ROUTES.NEW_ANALYSIS} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              New Analysis <span aria-hidden="true">→</span>
            </Link>
          </Card>
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Past work
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Review and reuse previous analyses from your history.
            </p>
            <Link to={ROUTES.HISTORY} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              View History <span aria-hidden="true">→</span>
            </Link>
          </Card>
          <Card className="p-8 flex flex-col h-full">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider mb-6">
              Preferences
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
              Set your theme and default options.
            </p>
            <Link to={ROUTES.SETTINGS} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
              Open Settings <span aria-hidden="true">→</span>
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-ink dark:text-white mb-2">Dashboard</h1>
        <p className="text-muted dark:text-slate-400 text-lg">
          Overview of recent analyses, quick stats, and shortcuts to start a new analysis.
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-10">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-sm">
              {total}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                Total Analyses
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">{total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-confirmed-100 dark:bg-emerald-900/20 flex items-center justify-center text-confirmed-600 dark:text-emerald-400 font-bold text-sm">
              {confirmedCount}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                Confirmed Requirements
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">{confirmedCount}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-unclear-100 dark:bg-amber-900/20 flex items-center justify-center text-unclear-600 dark:text-amber-400 font-bold text-sm">
              {unclearCount}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                Unclear Requirements
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">{unclearCount}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-missing-100 dark:bg-rose-900/20 flex items-center justify-center text-missing-600 dark:text-rose-400 font-bold text-sm">
              {missingCount}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                Items To Be Confirmed
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">{missingCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent analyses */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-ink dark:text-white">Recent Analyses</h2>
          <Link
            to={ROUTES.HISTORY}
            className="text-sm text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            View all {total}
          </Link>
        </div>

        <div className="space-y-3">
          {analyses.slice(0, 5).map((a) => {
            const reqText = a.request || '';
            return (
            <Card
              key={a._id}
              className="p-5 hover:shadow-md transition-shadow group"
              onClick={() => {}}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink dark:text-white truncate">
                    {reqText.length > 60 ? `${reqText.slice(0, 60)}…` : reqText}
                  </p>
                  <p className="text-xs text-muted dark:text-slate-400 mt-1">
                    {new Date(a.createdAt).toLocaleDateString()} •{' '}
                    {a.functionalRequirements?.length || 0} requirements
                  </p>
                </div>
                <Link
                  to={ROUTES.ANALYSIS(a._id)}
                  className="text-indigo-600 dark:text-indigo-400 text-sm font-semibold hover:underline"
                >
                  Open <span className="sr-only">analysis</span>
                </Link>
              </div>
            </Card>
            );
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-8 flex flex-col h-full">
          <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-6">
            <FileText size={24} />
          </div>
          <h3 className="text-lg font-bold text-ink dark:text-white mb-3">New Analysis</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
            Paste raw requirements or upload a document to begin.
          </p>
          <Link to={ROUTES.NEW_ANALYSIS} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
            Start <span aria-hidden="true">→</span>
          </Link>
        </Card>
        <Card className="p-8 flex flex-col h-full">
          <div className="w-12 h-12 rounded-lg bg-surface-hover dark:bg-slate-800 flex items-center justify-center text-muted dark:text-slate-400 mb-6">
            <Clock size={24} />
          </div>
          <h3 className="text-lg font-bold text-ink dark:text-white mb-3">History</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 mb-8 flex-1">
            Browse past analyses stored in MongoDB.
          </p>
          <Link to={ROUTES.HISTORY} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1.5">
            View <span aria-hidden="true">→</span>
          </Link>
        </Card>
        <Card className="p-8 flex flex-col h-full border-dashed border-border dark:border-slate-700">
          <div className="w-12 h-12 rounded-lg bg-unclear-100 dark:bg-amber-900/20 flex items-center justify-center text-unclear-600 dark:text-amber-400 mb-6">
            <AlertCircle size={24} />
          </div>
          <h3 className="text-lg font-bold text-ink dark:text-white mb-3">Demo Mode</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 text-center">
            Analysis is generated by backend deterministic demo logic (_demo: true),
            not a live AI model.
          </p>
        </Card>
      </div>
    </div>
  );
}
