import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { fetchAnalysisById, updateAnalysis } from '../services/api';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import {
  ArrowLeft,
  Copy,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Loader from '../components/ui/Loader';
import { useClipboard } from '../hooks/useClipboard';
import {
  getCanonicalQuestions,
  sanitizeQuestionsPayload,
} from '../utils/questions';

const PRIORITY_LEVELS = ['High', 'Medium', 'Low'];

function explainWhy(question) {
  return question.why || 'Confirming this detail keeps the brief evidence-only.';
}

const PRIORITY_VARIANT = {
  High: 'priority-high',
  Medium: 'priority-medium',
  Low: 'priority-low',
};

function getApiErrorMessage(err, fallback) {
  const details = err?.response?.data?.error?.details;
  if (Array.isArray(details) && details[0]?.message) {
    return details[0].message;
  }
  return err?.response?.data?.error?.message || err?.message || fallback;
}

export default function ClientQuestions() {
  const { id } = useParams();
  const [toasts, toast, dismiss] = useToast();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [newQuestion, setNewQuestion] = useState({
    text: '',
    priority: 'Medium',
    related: '',
  });
  const [copyText, copied] = useClipboard();
  const saveSeqRef = useRef(0);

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
        setQuestions(getCanonicalQuestions(data));
        setLoading(false);
      } catch (err) {
        if (isCancelled()) return;
        setLoading(false);
        const serverError = err?.response?.data?.error;
        if (serverError?.code === 'NOT_FOUND' || err?.response?.status === 404) {
          setLoadError('not-found');
        } else {
          setLoadError(
            getApiErrorMessage(err, 'Failed to load clarification questions.')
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

  const persistQuestions = useCallback(
    async (nextQuestions, successMessage) => {
      if (saving) return false;
      const reqSeq = ++saveSeqRef.current;
      setSaving(true);
      setSaveError(null);

      try {
        const updated = await updateAnalysis(id, {
          questions: sanitizeQuestionsPayload(nextQuestions),
        });
        if (reqSeq !== saveSeqRef.current) return false;

        setAnalysis(updated);
        setQuestions(getCanonicalQuestions(updated));
        if (successMessage) {
          toast({ message: successMessage, type: 'success' });
        }
        return true;
      } catch (err) {
        if (reqSeq !== saveSeqRef.current) return false;
        const message = getApiErrorMessage(
          err,
          'Failed to save questions. Please try again.'
        );
        setSaveError(message);
        toast({ message, type: 'error' });
        return false;
      } finally {
        if (reqSeq === saveSeqRef.current) {
          setSaving(false);
        }
      }
    },
    [id, saving, toast]
  );

  const priorityCounts = questions.reduce(
    (acc, q) => {
      acc[q.priority] = (acc[q.priority] || 0) + 1;
      return acc;
    },
    { High: 0, Medium: 0, Low: 0 }
  );

  const handleEdit = (id_) => {
    if (saving) return;
    setSaveError(null);
    const q = questions.find((x) => x.id === id_);
    setEditingId(id_);
    setEditValue(q ? q.question : '');
  };

  const handleSave = async (id_) => {
    if (saving) return;
    const trimmed = editValue.trim();
    if (!trimmed) {
      const msg = 'Question text cannot be empty.';
      setSaveError(msg);
      toast({ message: msg, type: 'error' });
      return;
    }
    const next = questions.map((q) =>
      q.id === id_ ? { ...q, question: trimmed } : q
    );
    const ok = await persistQuestions(next, 'Question updated.');
    if (ok) {
      setEditingId(null);
      setEditValue('');
    }
  };

  const handleCancel = () => {
    if (saving) return;
    setSaveError(null);
    setEditingId(null);
    setEditValue('');
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (saving) return;
    const text = newQuestion.text.trim();
    if (!text) return;
    const next = [
      ...questions,
      {
        id: `q-${crypto.randomUUID?.() || Date.now()}`,
        question: text,
        priority: newQuestion.priority || 'Medium',
        relatedRequirement: newQuestion.related.trim() || 'New item',
        sourceItemId: `q-${Date.now()}`,
        sourceType: 'manual',
        evidence: '',
        why: 'Added manually during brief review.',
      },
    ];
    const ok = await persistQuestions(next, 'Question added.');
    if (ok) {
      setNewQuestion({ text: '', priority: 'Medium', related: '' });
    }
  };

  const handleDelete = async (id_) => {
    if (saving) return;
    if (!window.confirm('Remove this question?')) return;
    const next = questions.filter((q) => q.id !== id_);
    await persistQuestions(next, 'Question removed.');
  };

  const handleCopy = async (text) => {
    const ok = await copyText(text);
    if (ok) {
      toast({ message: 'Question copied to clipboard.', type: 'success' });
    } else {
      toast({
        message: 'Could not copy to clipboard. Please copy manually.',
        type: 'error',
      });
    }
  };

  const handleCopyAll = async () => {
    const all = questions.map((q) => `${q.priority} — ${q.question}`).join('\n');
    const ok = await copyText(all);
    if (ok) {
      toast({ message: 'All questions copied to clipboard.', type: 'success' });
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
        <Loader size="lg" message="Loading questions…" />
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
          Failed to load questions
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

  const hasQuestions = questions.length > 0;

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <Link
            to={ROUTES.ANALYSIS(id)}
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo hover:underline mb-4"
          >
            <ArrowLeft size={16} /> Back to Analysis
          </Link>
          <h1 className="text-2xl font-bold text-ink dark:text-white">
            Questions to ask your client
          </h1>
          <p className="text-sm text-muted dark:text-slate-400 mt-1">
            Resolve important uncertainties before starting development.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasQuestions ? (
            <Button
              variant="primary"
              onClick={handleCopyAll}
              disabled={copied}
              className="flex items-center gap-2"
            >
              <Copy size={16} />
              {copied ? 'Copied!' : 'Copy All Questions'}
            </Button>
          ) : null}
          <Link
            to={ROUTES.BRIEF(id)}
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo hover:underline"
          >
            Continue to Brief Editor <span aria-hidden="true">→</span>
          </Link>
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

      {/* Demo data banner */}
      {isDemo && (
        <div className="mb-6 p-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="text-sm">
              <p className="text-amber-700 dark:text-amber-300 font-medium">
                Demo data
              </p>
              <p className="text-amber-600 dark:text-amber-400 text-xs mt-1">
                These clarification questions were derived from the Missing and
                Unclear items generated by the backend&apos;s deterministic demo
                logic (<code>_demo: true</code>), not by a live AI model.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Count + explanatory label */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-medium text-ink dark:text-white">
          <span className="font-semibold">
            {questions.length} prioritised question{
              questions.length !== 1 ? 's' : ''
            }
          </span>
          <span className="text-muted dark:text-slate-400">
            ({priorityCounts.High} High • {priorityCounts.Medium} Medium • {priorityCounts.Low} Low)
          </span>
          {saving && (
            <span className="text-xs text-indigo-600 dark:text-indigo-400 animate-pulse ml-2">
              Saving…
            </span>
          )}
        </div>
        <p className="text-sm text-muted dark:text-slate-400 max-w-md sm:max-w-none sm:text-right">
          Questions are linked to the Missing and Unclear items identified in
          your analysis. Edit the text, or add / remove questions as needed.
        </p>
      </div>

      {!hasQuestions ? (
        <EmptyState
          icon={<Edit size={32} className="text-muted" />}
          title="No clarification questions"
          description={
            "No Missing or Unclear items were identified in this request, so there are no clarification questions to show. You can add one manually below."
          }
          actionLabel="Add a question"
          actionHref="#add"
          className="my-8"
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              q={q}
              editing={editingId === q.id}
              editValue={editingId === q.id ? editValue : ''}
              onEdit={() => handleEdit(q.id)}
              onSave={() => handleSave(q.id)}
              onCancel={handleCancel}
              onChange={(e) => setEditValue(e.target.value)}
              onCopy={() => handleCopy(q.question)}
              onDelete={() => handleDelete(q.id)}
              saving={saving}
            />
          ))}
        </div>
      )}

      {/* Add question form */}
      <div
        id="add"
        className="mt-10 p-6 rounded-xl border border-dashed border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50"
      >
        <h3 className="text-sm font-semibold text-ink dark:text-white mb-4 flex items-center gap-2">
          <Plus size={16} /> Add a clarification question
        </h3>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div className="col-span-4 sm:col-span-2">
            <label className="block text-xs font-medium text-muted dark:text-slate-400 mb-1.5">
              Question text
            </label>
            <input
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo focus:border-indigo outline-none"
              value={newQuestion.text}
              disabled={saving}
              onChange={(e) => setNewQuestion({ ...newQuestion, text: e.target.value })}
              placeholder="e.g. How many pages should the website include?"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-muted dark:text-slate-400 mb-1.5">
              Priority
            </label>
            <select
              value={newQuestion.priority}
              disabled={saving}
              onChange={(e) =>
                setNewQuestion({ ...newQuestion, priority: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
            >
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-4 sm:col-span-1">
            <label className="block text-xs font-medium text-muted dark:text-slate-400 mb-1.5">
              Related item (optional)
            </label>
            <input
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
              value={newQuestion.related}
              disabled={saving}
              onChange={(e) =>
                setNewQuestion({ ...newQuestion, related: e.target.value })
              }
              placeholder="e.g. Number of pages"
            />
          </div>
          <div className="col-span-4 sm:col-span-auto self-end">
            <Button
              variant="primary"
              type="submit"
              disabled={saving || !newQuestion.text.trim()}
            >
              {saving ? 'Saving…' : 'Add question'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function QuestionCard({
  q,
  editing,
  editValue,
  onEdit,
  onSave,
  onCancel,
  onChange,
  onCopy,
  onDelete,
  saving,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(q.question);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  };

  if (editing) {
    return (
      <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/20 p-4 shadow-sm">
        <textarea
          className="w-full min-h-[96px] rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
          value={editValue}
          disabled={saving}
          onChange={onChange}
          autoFocus
        />
        <div className="mt-3 flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={onSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-3 py-1.5 text-xs font-medium text-muted hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <span className="ml-auto text-xs text-muted dark:text-slate-500">
            Press Enter to save
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-2 mb-1">
          <span className="text-base font-medium text-ink dark:text-white truncate md:max-w-[38rem]">
            {q.question}
          </span>
          <Badge variant={PRIORITY_VARIANT[q.priority] || 'neutral'}>
            {q.priority}
          </Badge>
        </div>
        {q.relatedRequirement && (
          <p className="text-xs text-muted dark:text-slate-400 mb-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Related item:
            </span>{' '}
            {q.relatedRequirement}
          </p>
        )}
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
          {explainWhy(q)}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="p-2 text-muted hover:text-indigo dark:hover:text-indigo-400 hover:bg-indigo/50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors"
            title="Copy question"
            aria-label="Copy question"
          >
            <Copy size={16} />
            <span className="sr-only">Copy question</span>
          </button>
          {copied && (
            <span className="text-xs text-green-600 dark:text-green-400 animate-pulse">
              Copied!
            </span>
          )}
          <button
            type="button"
            onClick={onEdit}
            disabled={saving}
            className="p-2 text-muted hover:text-indigo dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-50"
            title="Edit question"
            aria-label="Edit question"
          >
            <Edit size={16} />
            <span className="sr-only">Edit question</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={saving}
            className="p-2 text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
            title="Delete question"
            aria-label="Delete question"
          >
            <Trash2 size={16} />
            <span className="sr-only">Delete question</span>
          </button>
        </div>
      </div>
    </div>
  );
}
