import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { Clock, Trash2, Search, RefreshCw } from 'lucide-react';
import Button from '../components/ui/Button';
import Table, {
  TableHeader,
  TableRow,
  TableHead,
  TableCell,
} from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Loader from '../components/ui/Loader';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import { fetchAnalyses, deleteAnalysis } from '../services/api';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 350;

export default function History() {
  const [toasts, toast, dismiss] = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [analyses, setAnalyses] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestRef = useRef(0);

  // Debounce the search input and reset to page 1 when the term changes.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === debouncedQuery) return undefined;

    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Search and pagination run in MongoDB. The request id guard prevents a
  // slower, older response from replacing a newer search result.
  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestRef.current;

    const params = { page, limit: PAGE_SIZE };
    if (debouncedQuery) params.search = debouncedQuery;

    setLoading(true);
    setError(null);

    fetchAnalyses(params)
      .then((data) => {
        if (cancelled || requestId !== requestRef.current) return;
        setAnalyses(data?.items || []);
        setTotal(typeof data?.total === 'number' ? data.total : 0);
        setTotalPages(typeof data?.totalPages === 'number' ? data.totalPages : 0);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || requestId !== requestRef.current) return;
        setLoading(false);
        setError(
          err.response?.data?.error?.message ||
            err.message ||
            'Failed to load history.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, page, reloadToken]);

  const handleRetry = () => {
    setReloadToken((value) => value + 1);
  };

  const handleDelete = async (_id) => {
    if (!window.confirm('Delete this analysis? This cannot be undone.')) {
      return;
    }
    setDeletingId(_id);
    try {
      await deleteAnalysis(_id);
      toast({ message: 'Analysis deleted.', type: 'success' });

      // Keep pagination valid after deleting the last row on a page.
      if (analyses.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        setReloadToken((value) => value + 1);
      }
    } catch (err) {
      toast({
        message:
          err.response?.data?.error?.message ||
          err.message ||
          'Failed to delete analysis.',
        type: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const searchActive = query.trim().length > 0;
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ink dark:text-white">History</h1>
        <p className="text-muted dark:text-slate-400">
          Past analyses are stored in MongoDB.
        </p>
      </div>

      {/* Search bar */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search analyses…"
            aria-label="Search analyses"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="block w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 pl-10 pr-3 text-ink dark:text-white placeholder-text-muted dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo focus:border-transparent"
          />
        </div>
        <p className="text-xs text-muted dark:text-slate-500 mt-2">
          Search runs in MongoDB across request text, summary, and brief title.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Loader size="lg" message="Loading history…" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-300 mb-1">
                Failed to load history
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
      ) : analyses.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-10 w-10 text-muted" />}
          title={searchActive ? 'No matching analyses' : 'No analyses yet'}
          description={
            searchActive
              ? 'Try adjusting your search terms.'
              : 'Start by creating a new analysis from the Dashboard.'
          }
          actionLabel="New Analysis"
          actionHref={ROUTES.NEW_ANALYSIS}
        />
      ) : (
        <>
          <div className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableHead>Request</TableHead>
                <TableHead className="text-center">Created</TableHead>
                <TableHead className="text-center">Requirements</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableHeader>
              <tbody>
                {analyses.map((a) => {
                  const reqText = a.request || '';
                  return (
                    <TableRow key={a._id}>
                      <TableCell className="max-w-xs truncate">
                        {reqText.length > 80 ? `${reqText.slice(0, 80)}…` : reqText}
                      </TableCell>
                      <TableCell className="text-center text-xs text-muted dark:text-slate-500">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-center text-xs">
                        <Badge variant="neutral" className="text-[10px]">
                          {a.functionalRequirements?.length || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          to={ROUTES.ANALYSIS(a._id)}
                          className="text-indigo-600 dark:text-indigo-400 text-sm font-medium hover:underline mr-3"
                        >
                          Open
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(a._id)}
                          disabled={deletingId === a._id}
                          className="text-red-600 dark:text-red-400 text-sm hover:underline disabled:opacity-50"
                        >
                          <Trash2 size={16} className="inline mr-1" />
                          {deletingId === a._id ? 'Deleting…' : 'Delete'}
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </tbody>
            </Table>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted dark:text-slate-400">
              Showing {startItem}–{endItem} of {total}{' '}
              {total === 1 ? 'analysis' : 'analyses'}
              {searchActive ? ` matching “${query.trim()}”` : ''}
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1 || loading}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted dark:text-slate-400">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  disabled={page >= totalPages || loading}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
