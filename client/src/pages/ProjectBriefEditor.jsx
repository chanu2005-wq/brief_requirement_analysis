import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { fetchAnalysisById, updateAnalysis } from '../services/api';
import { verifyRequirements } from '../utils/evidenceVerification';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import {
  ArrowLeft,
  Copy,
  FileText,
  Plus,
  Check,
  ChevronRight,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Save,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Loader from '../components/ui/Loader';
import { useClipboard } from '../hooks/useClipboard';
import {
  getCanonicalQuestions,
  sanitizeQuestionsPayload,
} from '../utils/questions';

const EMPTY_EDITOR = {
  title: 'Project Brief',
  overview: '',
  confirmedScope: [],
  deliverables: [],
  constraints: 'To be confirmed.',
  missingInfo: [],
  questions: [],
};

function mapQuestionsList(list) {
  return (list || []).map((q, idx) => ({
    id: String(q.id || `q-${idx + 1}`),
    question: String(q.question ?? ''),
    priority: String(q.priority || 'Medium'),
    relatedRequirement: String(q.relatedRequirement ?? ''),
    ...(q.sourceItemId ? { sourceItemId: String(q.sourceItemId) } : {}),
    ...(q.sourceType ? { sourceType: String(q.sourceType) } : {}),
    ...(q.evidence !== undefined ? { evidence: String(q.evidence) } : {}),
    ...(q.why !== undefined ? { why: String(q.why) } : {}),
  }));
}

function buildEditorFromAnalysis(analysis) {
  if (!analysis) return EMPTY_EDITOR;

  const saved = analysis.briefEditor;
  const hasSavedBrief =
    saved &&
    typeof saved === 'object' &&
    (saved.title !== undefined ||
      saved.overview !== undefined ||
      saved.constraints !== undefined ||
      Array.isArray(saved.confirmedScope) ||
      Array.isArray(saved.deliverables) ||
      Array.isArray(saved.missingInfo) ||
      Array.isArray(saved.questions));

  if (hasSavedBrief) {
    return {
      title: saved.title ?? 'Project Brief',
      overview: saved.overview ?? '',
      confirmedScope: (saved.confirmedScope || []).map((item, idx) => ({
        id: String(item.id || `scope-${idx + 1}`),
        text: item.text ?? '',
        evidence: item.evidence ?? '',
      })),
      deliverables: (saved.deliverables || []).map((d, idx) => ({
        id: String(d.id || `deliv-${idx + 1}`),
        text: d.text ?? '',
        checked: Boolean(d.checked),
      })),
      constraints: saved.constraints ?? 'To be confirmed.',
      missingInfo: (saved.missingInfo || []).map((item, idx) => ({
        id: String(item.id || `missing-${idx + 1}`),
        text: item.text ?? '',
      })),
      questions: mapQuestionsList(getCanonicalQuestions(analysis)),
    };
  }

  const verifiedFunctional = verifyRequirements(
    analysis.request || '',
    analysis.functionalRequirements || []
  );
  const confirmedReqs = verifiedFunctional.filter(
    (r) => r.status === 'confirmed' && r._evidenceVerified
  );
  const unclearReqs = (analysis.nonFunctionalRequirements || []).filter(
    (r) => r.status === 'unclear'
  );
  const missingItems = (analysis.risksAndClarifications || []).filter(
    (r) => r.status === 'to-be-confirmed'
  );

  return {
    title: analysis.summary
      ? `Project Brief — ${new Date(analysis.createdAt).toLocaleDateString()}`
      : 'Project Brief',
    overview: analysis.summary || '',
    confirmedScope: confirmedReqs.map((r) => ({
      id: r.id,
      text: r.requirement,
      evidence: r.evidence || '',
    })),
    deliverables: confirmedReqs.map((r) => ({
      id: `deliv-${r.id}`,
      text: r.requirement,
      checked: false,
    })),
    constraints:
      unclearReqs.length > 0
        ? unclearReqs.map((r) => `• ${r.requirement}`).join('\n')
        : 'To be confirmed.',
    missingInfo: missingItems.map((r) => ({
      id: r.id,
      text: r.type === 'clarification' ? r.question : r.risk || r.requirement,
    })),
    questions: mapQuestionsList(getCanonicalQuestions(analysis)),
  };
}

function sanitizeBriefEditorPayload(editor) {
  return {
    briefEditor: {
      title: String(editor.title ?? '').trim(),
      overview: String(editor.overview ?? ''),
      confirmedScope: (editor.confirmedScope || []).map((item, idx) => ({
        id: String(item.id || `scope-${idx + 1}`),
        text: String(item.text ?? ''),
        evidence: String(item.evidence ?? ''),
      })),
      deliverables: (editor.deliverables || []).map((d, idx) => ({
        id: String(d.id || `deliv-${idx + 1}`),
        text: String(d.text ?? ''),
        checked: Boolean(d.checked),
      })),
      constraints: String(editor.constraints ?? ''),
      missingInfo: (editor.missingInfo || []).map((item, idx) => ({
        id: String(item.id || `missing-${idx + 1}`),
        text: String(item.text ?? ''),
      })),
    },
  };
}

function getApiErrorMessage(err, fallback) {
  const details = err?.response?.data?.error?.details;
  if (Array.isArray(details) && details[0]?.message) {
    return details[0].message;
  }
  return err?.response?.data?.error?.message || err?.message || fallback;
}

/**
 * Project Brief Editor.
 *
 * Builds an evidence-only, editable project brief from the current analysis.
 * Only verified Confirmed requirements enter the confirmed scope. Unclear and
 * Missing items remain explicitly marked "To be confirmed".
 *
 * Loads persisted briefEditor data from MongoDB and saves edits via
 * PATCH /api/analyses/:id (updateAnalysis).
 */
export default function ProjectBriefEditor() {
  const { id } = useParams();
  const [toasts, toast, dismiss] = useToast();
  const [copyBriefText, copiedBrief] = useClipboard();
  const [copyQuestionsText, copiedQuestions] = useClipboard();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [editor, setEditor] = useState(EMPTY_EDITOR);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [dirty, setDirty] = useState(false);

  const editVersionRef = useRef(0);
  const saveSeqRef = useRef(0);
  const questionsDirtyRef = useRef(false);
  const questionsVersionRef = useRef(0);

  const isDemo = analysis?._demo === true;

  const loadAnalysis = useCallback(
    async (isCancelled = () => false) => {
      if (!/^[0-9a-fA-F]{24}$/.test(id || '')) {
        if (!isCancelled()) {
          setLoadError('Invalid analysis ID format.');
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setLoadError(null);
        const data = await fetchAnalysisById(id);
        if (isCancelled()) return;

        setAnalysis(data);
        setEditor(buildEditorFromAnalysis(data));
        questionsDirtyRef.current = false;
        setDirty(false);
        setLoading(false);
      } catch (err) {
        if (isCancelled()) return;
        setLoading(false);
        const serverError = err?.response?.data?.error;
        if (serverError?.code === 'NOT_FOUND' || err?.response?.status === 404) {
          setLoadError('not-found');
        } else {
          setLoadError(
            getApiErrorMessage(err, 'Failed to load project brief.')
          );
        }
      }
    },
    [id]
  );

  useEffect(() => {
    let cancelled = false;
    loadAnalysis(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadAnalysis]);

  const updateEditor = useCallback((updater) => {
    editVersionRef.current += 1;
    setDirty(true);
    setSaveError(null);
    setEditor((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  }, []);

  const handleSaveBrief = useCallback(async () => {
    if (saving || !analysis) return;

    if (!String(editor.title ?? '').trim()) {
      const msg = 'Brief title cannot be empty.';
      setSaveError(msg);
      toast({ message: msg, type: 'error' });
      return;
    }

    const reqSeq = ++saveSeqRef.current;
    const versionAtSave = editVersionRef.current;
    const includeQuestions = questionsDirtyRef.current;
    const qVersionAtSave = questionsVersionRef.current;
    setSaving(true);
    setSaveError(null);

    try {
      const payload = sanitizeBriefEditorPayload(editor);
      if (includeQuestions) {
        payload.questions = sanitizeQuestionsPayload(editor.questions);
      }
      const updated = await updateAnalysis(id, payload);
      if (reqSeq !== saveSeqRef.current) return;

      setAnalysis(updated);
      if (questionsVersionRef.current === qVersionAtSave) {
        questionsDirtyRef.current = false;
      }
      if (editVersionRef.current === versionAtSave) {
        setEditor(buildEditorFromAnalysis(updated));
        setDirty(false);
      }
      toast({ message: 'Brief saved.', type: 'success' });
    } catch (err) {
      if (reqSeq !== saveSeqRef.current) return;
      const message = getApiErrorMessage(
        err,
        'Failed to save brief. Your edits have been preserved.'
      );
      setSaveError(message);
      toast({ message, type: 'error' });
    } finally {
      if (reqSeq === saveSeqRef.current) {
        setSaving(false);
      }
    }
  }, [analysis, editor, id, saving, toast]);

  // ---- Section editors ---------------------------------------------------

  const handleTitleChange = (e) =>
    updateEditor((prev) => ({ ...prev, title: e.target.value }));

  const handleOverviewChange = (e) =>
    updateEditor((prev) => ({ ...prev, overview: e.target.value }));

  const handleConfirmedChange = (index, e) => {
    const value = e.target.value;
    updateEditor((prev) => ({
      ...prev,
      confirmedScope: prev.confirmedScope.map((item, i) =>
        i === index ? { ...item, text: value } : item
      ),
    }));
  };

  const handleConstraintsChange = (e) =>
    updateEditor((prev) => ({ ...prev, constraints: e.target.value }));

  const toggleDeliverable = (delivId) => {
    updateEditor((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) =>
        d.id === delivId ? { ...d, checked: !d.checked } : d
      ),
    }));
  };

  const removeDeliverable = (delivId) => {
    updateEditor((prev) => ({
      ...prev,
      deliverables: prev.deliverables.filter((d) => d.id !== delivId),
    }));
  };

  const addDeliverable = (e) => {
    e.preventDefault();
    const input = e.target.elements.delivText;
    const text = input.value.trim();
    if (!text) return;
    updateEditor((prev) => ({
      ...prev,
      deliverables: [
        ...prev.deliverables,
        { id: `deliv-${Date.now()}`, text, checked: false },
      ],
    }));
    input.value = '';
  };

  const handleQuestionPriority = (index, value) => {
    if (index < 0) return;
    questionsVersionRef.current += 1;
    questionsDirtyRef.current = true;
    updateEditor((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === index ? { ...q, priority: value } : q
      ),
    }));
  };

  const removeQuestion = (qId) => {
    if (!window.confirm('Remove this question from the brief?')) return;
    questionsVersionRef.current += 1;
    questionsDirtyRef.current = true;
    updateEditor((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== qId),
    }));
  };

  // ---- Clipboard ---------------------------------------------------------

  const handleCopyBrief = async () => {
    const text = buildBriefText(editor);
    const ok = await copyBriefText(text);
    if (ok) {
      toast({ message: 'Brief copied to clipboard.', type: 'success' });
    } else {
      toast({
        message: 'Could not copy brief to clipboard.',
        type: 'error',
      });
    }
  };

  const handleCopyQuestions = async () => {
    const text = editor.questions
      .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`)
      .join('\n') || 'No clarification questions.';
    const ok = await copyQuestionsText(text);
    if (ok) {
      toast({ message: 'Questions copied to clipboard.', type: 'success' });
    } else {
      toast({
        message: 'Could not copy questions to clipboard.',
        type: 'error',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Loader size="lg" message="Loading project brief…" />
      </div>
    );
  }

  if (loadError === 'not-found') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-surface-hover dark:bg-slate-800 flex items-center justify-center mb-6">
          <AlertTriangle size={28} className="text-muted" />
        </div>
        <h3 className="text-xl font-bold text-ink dark:text-white mb-3">
          Analysis not found
        </h3>
        <p className="text-muted dark:text-slate-400 mb-6">
          This analysis may have been deleted or does not exist.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            to={ROUTES.HISTORY}
            className="px-6 py-3 bg-indigo text-white rounded-lg font-semibold hover:bg-indigo/90 transition-colors"
          >
            View History
          </Link>
          <Link
            to={ROUTES.NEW_ANALYSIS}
            className="px-6 py-3 border border-border dark:border-slate-700 rounded-lg font-semibold text-slate-700 dark:text-slate-300 hover:bg-surface-hover dark:hover:bg-slate-800 transition-colors"
          >
            New Analysis
          </Link>
        </div>
      </div>
    );
  }

  if (loadError || !analysis) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-6">
          <AlertCircle size={28} className="text-red-600 dark:text-red-400" />
        </div>
        <h3 className="text-xl font-bold text-ink dark:text-white mb-3">
          Failed to load project brief
        </h3>
        <p className="text-muted dark:text-slate-400 mb-6">
          {loadError || 'Unable to retrieve this analysis from the server.'}
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="primary" onClick={() => loadAnalysis()}>
            <RefreshCw size={14} className="mr-1" />
            Retry
          </Button>
          <Link
            to={ROUTES.HISTORY}
            className="px-6 py-3 border border-border dark:border-slate-700 rounded-lg font-semibold text-slate-700 dark:text-slate-300 hover:bg-surface-hover dark:hover:bg-slate-800 transition-colors"
          >
            View History
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <Link
            to={ROUTES.ANALYSIS(id)}
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo hover:underline mb-4"
          >
            <ArrowLeft size={16} /> Back to Analysis
          </Link>
          <h1 className="text-2xl font-bold text-ink dark:text-white">
            Your Project Brief
          </h1>
          <p className="text-sm text-muted dark:text-slate-400 mt-1">
            Editable, evidence-only project brief ready to copy or share with
            your client.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && !saving && (
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium mr-1">
              Unsaved changes
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveBrief}
            disabled={saving}
            className="flex items-center gap-2"
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save Brief'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyQuestions}
            disabled={copiedQuestions}
            className="flex items-center gap-2"
          >
            <Copy size={16} />
            {copiedQuestions ? 'Copied!' : 'Copy Questions'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyBrief}
            disabled={copiedBrief}
            className="flex items-center gap-2"
          >
            <FileText size={16} />
            {copiedBrief ? 'Copied!' : 'Copy Brief'}
          </Button>
        </div>
      </div>

      {/* Save error banner */}
      {saveError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 flex items-start gap-3"
        >
          <AlertCircle size={18} className="text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
          <div className="text-sm text-red-700 dark:text-red-300 flex-1">
            {saveError}
          </div>
          <button
            type="button"
            onClick={() => setSaveError(null)}
            className="text-xs text-red-600 dark:text-red-400 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Demo / sample banner */}
      {isDemo && (
        <div className="mb-6 p-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="text-sm">
              <p className="text-amber-700 dark:text-amber-300 font-medium">
                Sample Brief
              </p>
              <p className="text-amber-600 dark:text-amber-400 text-xs mt-1">
                This brief was built from analysis data generated by the
                backend&apos;s deterministic demo logic (<code>_demo: true</code>),
                not by a live AI model. Only confirmed requirements are shown as
                confirmed scope.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Brief status banner */}
      <div className="mb-6 p-4 rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-900/20">
        <div className="flex items-start gap-3">
          <FileText size={18} className="text-indigo-600 dark:text-indigo-400 mt-0.5" />
          <div className="text-sm">
            <p className="text-indigo-700 dark:text-indigo-300 font-medium">
              Draft — Requires client confirmation
            </p>
            <p className="text-indigo-600 dark:text-indigo-400 text-xs mt-1">
              This document is an editable draft, not a final agreement. Only
              verified Confirmed requirements appear in the confirmed scope.
              Unclear and Missing items remain "To be confirmed".
            </p>
          </div>
        </div>
      </div>

      {/* Two-column layout: editor (left) + actions (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: editable document sheet */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Project Overview */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <FileText size={16} />
                1. Project Overview
              </h2>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label
                  className="block text-xs font-medium text-muted dark:text-slate-400 mb-1.5"
                >
                  Brief title
                </label>
                <input
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                  value={editor.title}
                  onChange={handleTitleChange}
                />
              </div>
              <div>
                <label
                  className="block text-xs font-medium text-muted dark:text-slate-400 mb-1.5"
                >
                  Overview
                </label>
                <textarea
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                  value={editor.overview}
                  onChange={handleOverviewChange}
                  rows="4"
                />
              </div>
            </div>
          </Card>

          {/* 2. Confirmed Scope */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <Check size={16} className="text-confirmed-600 dark:text-confirmed-400" />
                2. Confirmed Scope
              </h2>
              <span className="ml-auto text-xs font-semibold bg-confirmed-100 text-confirmed-700 dark:bg-confirmed-900/20 dark:text-confirmed-400 px-2 py-0.5 rounded">
                Verified — Confirmed only
              </span>
            </div>
            <div className="px-6 py-4 space-y-3">
              {editor.confirmedScope.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400 italic">
                  No confirmed requirements identified. To be confirmed.
                </p>
              ) : (
                editor.confirmedScope.map((item, i) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <Badge variant="confirmed" className="shrink-0 mt-0.5">
                      Confirmed
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <label
                        className="block text-xs font-medium text-muted dark:text-slate-400 mb-1"
                      >
                        Scope description
                      </label>
                      <input
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                        value={item.text}
                        onChange={(e) => handleConfirmedChange(i, e)}
                      />
                      <p className="text-xs text-muted dark:text-slate-500 mt-1 italic font-mono">
                        Evidence: “{item.evidence}”
                      </p>
                    </div>
                  </div>
                ))
              )}
              <p className="text-[10px] text-muted dark:text-slate-500 mt-2 italic">
                Only verified Confirmed requirements enter this scope. Unclear
                and Missing items are never promoted here.
              </p>
            </div>
          </Card>

          {/* 3. Features and Deliverables */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <FileText size={16} />
                3. Features and Deliverables
              </h2>
            </div>
            <div className="px-6 py-4 space-y-4">
              <form onSubmit={addDeliverable} className="flex items-end gap-2">
                <input
                  name="delivText"
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                  placeholder="Add a deliverable…"
                />
                <Button variant="primary" size="sm" type="submit">
                  <Plus size={14} />
                </Button>
              </form>
              {editor.deliverables.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400 italic">
                  No deliverables yet. Add confirmed requirements as checklist
                  items.
                </p>
              ) : (
                <div className="space-y-2">
                  {editor.deliverables.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={d.checked}
                        onChange={() => toggleDeliverable(d.id)}
                        className="mt-0.5 shrink-0 text-indigo focus:ring-indigo"
                      />
                      <div className="flex-1 min-w-0">
                        <label className="block text-sm text-ink dark:text-white">
                          <input
                            className="sr-only"
                            readOnly
                            defaultValue={d.text}
                          />
                          {d.text}
                        </label>
                        <button
                          type="button"
                          onClick={() => removeDeliverable(d.id)}
                          className="text-xs text-muted hover:text-red-600 dark:hover:text-red-400 underline underline-offset-4"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* 5. Missing Information */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <AlertTriangle size={16} className="text-missing-600 dark:text-missing-400" />
                5. Missing Information
              </h2>
            </div>
            <div className="px-6 py-4 space-y-3">
              {editor.missingInfo.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400 italic">
                  No specific missing information identified.
                </p>
              ) : (
                editor.missingInfo.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 p-3 rounded-lg border border-missing-200 dark:border-missing-800 bg-missing-50 dark:bg-missing-900/10"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-missing-700 dark:text-missing-400 font-medium">
                        {item.text}
                      </p>
                      <span className="text-[10px] font-semibold bg-missing-100 text-missing-700 dark:bg-missing-900/20 dark:text-missing-400 px-2 py-0.5 rounded">
                        To be confirmed
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right: actions + unresolved sections */}
        <div className="lg:col-span-4 space-y-6">
          {/* 4. Constraints and Responsibilities */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <FileText size={16} />
                4. Constraints &amp; Responsibilities
              </h2>
            </div>
            <div className="px-6 py-4">
              <textarea
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                value={editor.constraints}
                onChange={handleConstraintsChange}
                rows="6"
              />
              {editor.constraints.trim() === '' || /to be confirmed/i.test(editor.constraints) ? (
                <p className="text-[10px] font-semibold text-missing-600 dark:text-missing-400 mt-2">
                  Unresolved constraints and responsibilities remain "To be
                  confirmed".
                </p>
              ) : null}
            </div>
          </Card>

          {/* 6. Client Clarification Questions */}
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
              <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
                <FileText size={16} />
                6. Client Clarification Questions
              </h2>
            </div>
            <div className="px-6 py-4 space-y-3">
              {editor.questions.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400 italic">
                  No clarification questions.
                </p>
              ) : (
                editor.questions.map((q) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-sm font-medium text-ink dark:text-white">
                        {q.question}
                      </span>
                      <Badge
                        variant={q.priority === 'High' ? 'priority-high' : q.priority === 'Medium' ? 'priority-medium' : 'priority-low'}
                        className="text-[10px]"
                      >
                        {q.priority}
                      </Badge>
                    </div>
                    {q.relatedRequirement && (
                      <p className="text-[10px] text-muted dark:text-slate-400">
                        Related: {q.relatedRequirement}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <select
                        value={q.priority}
                        onChange={(e) => handleQuestionPriority(
                          editor.questions.findIndex((x) => x.id === q.id),
                          e.target.value
                        )}
                        className="text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1 py-0.5 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                      >
                        {['High', 'Medium', 'Low'].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        className="text-[10px] text-muted hover:text-red-600 dark:hover:text-red-400 underline underline-offset-4"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
              <div className="pt-3 border-t border-border dark:border-slate-700">
                <Link
                  to={ROUTES.QUESTIONS(id)}
                  className="text-xs font-medium text-indigo hover:underline flex items-center gap-1"
                >
                  Edit all questions <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/**
 * Build a clean, readable plain-text version of the edited brief.
 * Never includes internal UI labels or React markup.
 */
function buildBriefText(e) {
  const lines = [];
  lines.push(e.title);
  lines.push('============================================================');
  lines.push('');
  lines.push('1. PROJECT OVERVIEW');
  lines.push('');
  lines.push(e.overview || 'To be confirmed.');
  lines.push('');

  lines.push('2. CONFIRMED SCOPE');
  lines.push('');
  if (e.confirmedScope.length === 0) {
    lines.push('No confirmed requirements identified. To be confirmed.');
  } else {
    e.confirmedScope.forEach((item) => {
      lines.push(`- ${item.text}`);
    });
  }
  lines.push('');

  lines.push('3. FEATURES AND DELIVERABLES');
  lines.push('');
  if (e.deliverables.length === 0) {
    lines.push('No deliverables defined. To be confirmed.');
  } else {
    e.deliverables.forEach((d) => {
      lines.push(`- [${d.checked ? 'x' : ' '}] ${d.text}`);
    });
  }
  lines.push('');

  lines.push('4. CONSTRAINTS AND RESPONSIBILITIES');
  lines.push('');
  lines.push(e.constraints || 'To be confirmed.');
  lines.push('');

  lines.push('5. MISSING INFORMATION (To be confirmed)');
  lines.push('');
  if (e.missingInfo.length === 0) {
    lines.push('No specific missing information identified.');
  } else {
    e.missingInfo.forEach((item) => {
      lines.push(`- ${item.text} — To be confirmed.`);
    });
  }
  lines.push('');

  lines.push('6. CLIENT CLARIFICATION QUESTIONS');
  lines.push('');
  if (e.questions.length === 0) {
    lines.push('No clarification questions.');
  } else {
    e.questions.forEach((q, i) => {
      lines.push(`${i + 1}. [${q.priority}] ${q.question}`);
      if (q.relatedRequirement) {
        lines.push(`   Related: ${q.relatedRequirement}`);
      }
    });
  }
  lines.push('');

  return lines.join('\n');
}
