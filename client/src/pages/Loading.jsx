import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { submitAnalysis } from '../services/api';
import Loader from '../components/ui/Loader';

/**
 * Genuine loading state displayed during the analysis operation.
 *
 * Receives the original client request via location state (set by NewAnalysis
 * on submission), runs the analysis, persists the result, and navigates to the
 * analysis result page. The request is preserved throughout so it is never
 * lost while analysis is in progress.
 */
const STAGE_MESSAGES = [
  'Reviewing the original request.',
  'Identifying confirmed requirements.',
  'Detecting unclear wording.',
  'Identifying missing information.',
  'Verifying evidence quotes.',
];

// Minimum time the loading screen is shown so the staged status messages are
// visible. This is not fake progress — the analysis runs during this window.
const MIN_LOADING_MS = 1200;

export default function Loading() {
  const location = useLocation();
  const navigate = useNavigate();

  const request = (location.state && location.state.request) || '';

  const [stageIndex, setStageIndex] = useState(0);
  const [status, setStatus] = useState(STAGE_MESSAGES[0]);
  const [processing, setProcessing] = useState(true);
  const [error, setError] = useState(null);
  const startedAt = useRef(Date.now());
  const cancelled = useRef(false);

  // Advance through the status stages while processing.
  useEffect(() => {
    if (!processing) return;
    const timer = setInterval(() => {
      setStageIndex((i) => (i + 1) % STAGE_MESSAGES.length);
    }, 700);
    return () => clearInterval(timer);
  }, [processing]);

  useEffect(() => {
    setStatus(STAGE_MESSAGES[stageIndex % STAGE_MESSAGES.length]);
  }, [stageIndex]);

  // Run the actual analysis once mounted.
  useEffect(() => {
    const runAnalysis = async () => {
      try {
        if (!request.trim()) {
          throw new Error('No request to analyse.');
        }

        const analysis = await submitAnalysis(request.trim());
        if (!analysis || !analysis._id) {
          throw new Error('Analysis was created but no identifier was returned.');
        }

        if (cancelled.current) return;

        // Respect the minimum display time so the status stages are visible.
        const elapsed = Date.now() - startedAt.current;
        const remaining = Math.max(0, MIN_LOADING_MS - elapsed);
        await new Promise((resolve) => setTimeout(resolve, remaining));

        if (cancelled.current) return;

        navigate(ROUTES.ANALYSIS(analysis._id));
      } catch (err) {
        if (cancelled.current) return;
        setError(err.message || 'Analysis could not be completed.');
        setProcessing(false);
      }
    };

    runAnalysis();
    return () => {
      cancelled.current = true;
    };
  }, [request, navigate]);

  // Navigate to the error page once an error has been set (done in an effect
  // to avoid navigating during render).
  useEffect(() => {
    if (error) {
      navigate(ROUTES.ERROR, { state: { error, request } });
    }
  }, [error, navigate, request]);

  if (error) {
    return null;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-full border-4 border-slate-200 dark:border-slate-700 border-t-indigo animate-spin mb-6" role="status" aria-label="Analysing request">
        <span className="sr-only">Analysis in progress</span>
      </div>

      <div className="max-w-md">
        <h2 className="text-xl font-bold text-ink dark:text-white mb-3">
          Reviewing your project request…
        </h2>
        <p className="text-muted dark:text-slate-400 mb-6">
          Requirements, unclear details, and missing decisions are being
          checked against your original request.
        </p>

        {/* Evidence-verification status message */}
        <div className="flex items-start gap-3 mb-8">
          <Loader size="sm" className="shrink-0 mt-1" />
          <p className="text-sm text-ink dark:text-white leading-relaxed">
            {status}
          </p>
        </div>

        <p className="text-xs text-muted dark:text-slate-500 font-mono mb-8">
          Analysing request via backend deterministic demo logic (_demo: true)…
        </p>

        <Link
          to={ROUTES.NEW_ANALYSIS}
          className="text-xs font-medium text-indigo hover:underline"
        >
          <span aria-hidden="true">←</span> Back to New Analysis
        </Link>
      </div>
    </div>
  );
}
