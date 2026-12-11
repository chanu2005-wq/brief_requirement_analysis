import { useState, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import { AlertCircle, RefreshCw, Copy } from 'lucide-react';
import Button from '../components/ui/Button';
import { submitAnalysis } from '../services/api';

/**
 * Genuine recoverable error state.
 *
 * Receives the failed error and the original (preserved) client request via
 * location state. Retry re-runs the analysis using the preserved request.
 * The original request is never lost, and raw stack traces are never exposed.
 */
export default function Error() {
  const location = useLocation();
  const navigate = useNavigate();
  const [toasts, toast, dismiss] = useToast();

  const state = location.state || {};
  const errorMessage = state.error || 'Analysis could not be completed.';
  const request = state.request || '';

  const [retrying, setRetrying] = useState(false);
  const cancelled = useRef(false);

  const isValidationError = /no request|too short|minimum|validation/i.test(
    errorMessage
  );
  const isNetworkError = /network|fetch|failed to fetch|offline/i.test(
    errorMessage
  );

  const handleRetry = async () => {
    setRetrying(true);
    cancelled.current = false;
    try {
      if (!request.trim()) {
        throw new Error('No request available to retry.');
      }

      const analysis = await submitAnalysis(request.trim());
      if (!analysis || !analysis._id) {
        throw new Error('Analysis was created but no identifier was returned.');
      }
      if (cancelled.current) return;

      toast({ message: 'Analysis completed.', type: 'success' });
      navigate(ROUTES.ANALYSIS(analysis._id));
    } catch (err) {
      if (cancelled.current) return;
      const message =
        err.message || 'Analysis could not be completed. Please try again.';
      toast({ message, type: 'error' });
      // Retain the request and display the error; stay on this page.
      // Force a re-render with the new message by navigating to self with state.
      navigate(ROUTES.ERROR, { state: { error: message, request } });
    } finally {
      setRetrying(false);
    }
  };

  const handleCopyRequest = async () => {
    if (!request) return;
    try {
      await navigator.clipboard.writeText(request);
      toast({ message: 'Request copied to clipboard.', type: 'success' });
    } catch (err) {
      toast({
        message: 'Could not copy request to clipboard.',
        type: 'error',
      });
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-md mx-auto">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <div
        role="alert"
        aria-live="polite"
        className="flex flex-col items-center justify-center min-h-[60vh] text-center"
      >
        <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-6">
          <AlertCircle size={32} className="text-red-600 dark:text-red-400" />
        </div>

        <h1 className="text-2xl font-bold text-ink dark:text-white mb-3">
          Analysis could not be completed
        </h1>

        <p className="text-muted dark:text-slate-400 mb-6 leading-relaxed">
          {errorMessage}
        </p>

        {/* Preserved request preview */}
        {request && (
          <div className="mb-6 w-full">
            <div className="flex justify-between mb-2">
              <h3 className="text-xs font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                Preserved request
              </h3>
              <button
                type="button"
                onClick={handleCopyRequest}
                className="text-xs text-indigo hover:text-indigo/80 dark:hover:text-indigo-400 hover:underline"
                title="Copy preserved request"
              >
                <Copy size={14} className="mr-1" />
                Copy
              </button>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap overflow-hidden text-left">
              {request}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
          <Button
            variant="primary"
            onClick={handleRetry}
            disabled={retrying}
            className="w-full sm:w-auto"
          >
            {retrying ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Retrying…
              </>
            ) : (
              <>
                <RefreshCw size={16} /> Retry Analysis
              </>
            )}
          </Button>
          <Link
            to={ROUTES.NEW_ANALYSIS}
            className="w-full sm:w-auto px-6 py-2 text-sm font-medium text-indigo hover:underline"
          >
            Return to New Analysis
          </Link>
        </div>

        {isNetworkError && (
          <p className="mt-4 text-xs text-muted dark:text-slate-500">
            This looks like a network issue. Please check your connection and
            retry.
          </p>
        )}
        {isValidationError && (
          <p className="mt-4 text-xs text-muted dark:text-slate-500">
            The request could not be validated. Please enter a longer request
            and try again.
          </p>
        )}
      </div>
    </div>
  );
}
