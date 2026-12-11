import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import { fetchAnalysisById, deleteAnalysis } from '../services/api';
import {
  UncontrolledTabs,
  Tab,
  TabPanel,
} from '../components/ui/Tabs';
import {
  Copy,
  FileText,
  Download,
  CheckCircle,
  AlertCircle,
  MinusCircle,
  Clock,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import { verifyEvidence, verifyRequirements } from '../utils/evidenceVerification';
import { MOSCOW_PRIORITIES } from '../utils/constants';

export default function AnalysisResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toasts, toast, dismiss] = useToast();
  const [activeTab, setActiveTab] = useState('summary');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Validate ObjectId format before making the API request.
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      setError('Invalid analysis ID format.');
      setLoading(false);
      return;
    }

    const fetchAnalysis = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchAnalysisById(id);
        if (!cancelled) {
          setAnalysis(data);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoading(false);
          const serverError = err.response?.data?.error;
          if (serverError?.code === 'NOT_FOUND' || err.statusCode === 404) {
            setError('not-found');
          } else {
            setError(serverError?.message || err.message || 'Failed to load analysis.');
          }
        }
      }
    };

    fetchAnalysis();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Loader size="lg" message="Loading analysis…" />
      </div>
    );
  }

  // Not found state
  if (error === 'not-found') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-surface-hover dark:bg-slate-800 flex items-center justify-center mb-6">
          <Clock size={28} className="text-muted" />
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
          <Link to={ROUTES.NEW_ANALYSIS} className="px-6 py-3 border border-border dark:border-slate-700 rounded-lg font-semibold text-slate-700 dark:text-slate-300 hover:bg-surface-hover dark:hover:bg-slate-800 transition-colors">
            New Analysis
          </Link>
        </div>
      </div>
    );
  }

  // Error state (network/server failure)
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-6">
          <AlertCircle size={28} className="text-red-600 dark:text-red-400" />
        </div>
        <h3 className="text-xl font-bold text-ink dark:text-white mb-3">
          Failed to load analysis
        </h3>
        <p className="text-muted dark:text-slate-400 mb-6">
          {error}
        </p>
        <div className="flex gap-3 justify-center">
          <Button
            variant="primary"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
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

  const isDemo = analysis._demo === true;
  const analysisId = analysis._id || id;

  // Verify evidence for all requirement arrays
  const verifiedFunctional = verifyRequirements(
    analysis.request,
    analysis.functionalRequirements || []
  );
  const verifiedNonFunctional = verifyRequirements(
    analysis.request,
    analysis.nonFunctionalRequirements || []
  );
  const verifiedUserStories = verifyRequirements(
    analysis.request,
    analysis.userStories || []
  );
  const verifiedAcceptance = verifyRequirements(
    analysis.request,
    analysis.acceptanceCriteria || []
  );

  const confirmedReqs = verifiedFunctional.filter(
    (r) => r.status === 'confirmed' && r._evidenceVerified
  );
  const unclearReqs = verifiedFunctional.filter(
    (r) => r.status === 'unclear' && r._evidenceVerified
  );
  const unverifiedReqs = verifiedFunctional.filter(
    (r) => !r._evidenceVerified
  );

  const statusVariant = {
    confirmed: 'confirmed',
    unclear: 'unclear',
    'to-be-confirmed': 'missing',
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text || '');
    toast({ message: 'Copied to clipboard', type: 'success' });
  };

  const handleExportMarkdown = () => {
    const md = toMarkdown(analysis);
    handleCopy(md);
    toast({
      message: 'Analysis exported as Markdown (copied to clipboard)',
      type: 'success',
    });
  };

  const handleExportPdf = () => {
    toast({
      message:
        'PDF export requires a backend endpoint or a client PDF library — not yet implemented.',
      type: 'warning',
    });
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this analysis?')) {
      return;
    }
    setDeleteLoading(true);
    try {
      await deleteAnalysis(id);
      toast({ message: 'Analysis deleted.', type: 'success' });
      navigate(ROUTES.HISTORY);
    } catch (err) {
      setDeleteLoading(false);
      toast({
        message: err.message || 'Failed to delete analysis.',
        type: 'error',
      });
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-ink dark:text-white">
            Analysis Result
          </h1>
          <p className="text-sm text-muted dark:text-slate-400 mt-1">
            {new Date(analysis.createdAt).toLocaleString()} •{' '}
            {analysis.request.length} chars
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={isDemo ? 'neutral' : 'confirmed'}
            className="text-xs"
          >
            {isDemo ? 'Demo' : 'Live'}
          </Badge>
          <Link
            to={ROUTES.QUESTIONS(analysisId)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border dark:border-slate-700 text-ink dark:text-white hover:bg-surface-hover dark:hover:bg-slate-800 transition-colors"
          >
            Client Questions
          </Link>
          <Link
            to={ROUTES.BRIEF(analysisId)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo text-white hover:bg-indigo/90 transition-colors"
          >
            Project Brief Editor
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            disabled={deleteLoading}
          >
            {deleteLoading ? (
              <Clock size={14} className="mr-2 animate-spin" />
            ) : (
              <Clock size={14} className="mr-1" />
            )}
            Delete
          </Button>
        </div>
      </div>

      {/* Original request */}
      <Card className="mb-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
          <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
            <FileText size={18} />
            Original Request
          </h2>
        </div>
        <div className="px-6 py-4">
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap font-mono text-sm">
            {analysis.request}
          </p>
          {analysis._uploadedFile && (
            <div className="mt-4 p-4 rounded-lg border border-unclear-200 dark:border-amber-800 bg-unclear-50 dark:bg-amber-900/10">
              <p className="text-xs text-unclear-700 dark:text-amber-300 font-medium mb-1">
                Uploaded file: {analysis._uploadedFile.name}
              </p>
              <p className="text-xs text-unclear-600 dark:text-amber-400">
                {analysis._uploadedFile.note}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Tabs */}
      <UncontrolledTabs defaultValue="summary" onChange={setActiveTab}>
        <Tab value="summary">Summary</Tab>
        <Tab value="functional">Functional Requirements</Tab>
        <Tab value="nonFunctional">Non-Functional Requirements</Tab>
        <Tab value="userStories">User Stories</Tab>
        <Tab value="acceptance">Acceptance Criteria</Tab>
        <Tab value="moscow">MoSCoW Priorities</Tab>
        <Tab value="risks">Risks and Clarifications</Tab>

        <TabPanel value="summary">
          <SummaryPanel
            analysis={analysis}
            confirmedReqs={confirmedReqs}
            unclearReqs={unclearReqs}
            unverifiedReqs={unverifiedReqs}
          />
        </TabPanel>
        <TabPanel value="functional">
          <FunctionalPanel
            analysis={analysis}
            reqs={verifiedFunctional}
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="nonFunctional">
          <NonFunctionalPanel
            analysis={analysis}
            reqs={verifiedNonFunctional}
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="userStories">
          <UserStoriesPanel
            analysis={analysis}
            stories={verifiedUserStories}
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="acceptance">
          <AcceptancePanel
            analysis={analysis}
            criteria={verifiedAcceptance}
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="moscow">
          <MoscowPanel analysis={analysis} />
        </TabPanel>
        <TabPanel value="risks">
          <RisksPanel analysis={analysis} handleCopy={handleCopy} />
        </TabPanel>
      </UncontrolledTabs>

      {/* Brief export + project brief preview */}
      <div className="mt-12">
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-border dark:border-slate-700 bg-surface-hover dark:bg-slate-800/50">
            <h2 className="text-sm font-semibold text-ink dark:text-white flex items-center gap-2">
              <FileText size={18} />
              Project Brief
            </h2>
          </div>
          <div className="px-6 py-4">
            <p className="text-sm text-muted dark:text-slate-400 mb-6">
              Only <strong>confirmed, verified</strong> requirements enter the
              final project brief. Unresolved items are marked{' '}
              <strong>"To be confirmed."</strong>
            </p>
            <div className="space-y-4">
              {analysis.briefSections.map((s) => (
                <div key={s.id}>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted dark:text-slate-400 mb-2">
                    {s.title}
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {s.content}
                  </p>
                </div>
              ))}
              {unverifiedReqs.length > 0 && (
                <div className="mt-4 p-3 rounded-lg border border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10">
                  <p className="text-xs text-missing-700 dark:text-rose-300 font-medium mb-1">
                    Unverified evidence
                  </p>
                  <p className="text-xs text-missing-600 dark:text-rose-400">
                    {unverifiedReqs.length} requirement(s) could not be verified
                    against the original request and are excluded from the
                    brief.
                  </p>
                </div>
              )}
            </div>
            <div className="mt-8 flex items-center gap-3">
              <Button
                variant="primary"
                onClick={handleExportMarkdown}
                className="flex-1 lg:w-auto"
              >
                <FileText size={18} className="mr-2" />
                Copy Brief (Markdown)
              </Button>
              <Button variant="outline" onClick={handleExportPdf} className="flex-1 lg:w-auto">
                <Download size={18} className="mr-2" />
                Export PDF
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {isDemo && (
        <div className="mt-8 p-5 rounded-lg border border-unclear-200 dark:border-amber-800 bg-unclear-50 dark:bg-amber-900/10">
          <p className="text-xs text-unclear-700 dark:text-amber-300">
            <strong>Demo mode:</strong> This analysis was generated by the
            backend&apos;s deterministic demo logic (<code>_demo: true</code>),
            not a live AI model. Evidence quotes are substrings of your input.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------- Tab Panels ---------- */

function SummaryPanel({ analysis, confirmedReqs, unclearReqs, unverifiedReqs }) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
            Summary
          </p>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {analysis.summary}
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-confirmed-100 dark:bg-emerald-900/20 flex items-center justify-center text-confirmed-600 dark:text-emerald-400 font-bold text-lg">
              {confirmedReqs.length}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Confirmed
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">
                {confirmedReqs.length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-unclear-100 dark:bg-amber-900/20 flex items-center justify-center text-unclear-600 dark:text-amber-400 font-bold text-lg">
              {unclearReqs.length}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Unclear
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">
                {unclearReqs.length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-missing-100 dark:bg-rose-900/20 flex items-center justify-center text-missing-600 dark:text-rose-400 font-bold text-lg">
              {unverifiedReqs.length}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Unverified
              </p>
              <p className="text-lg font-bold text-ink dark:text-white">
                {unverifiedReqs.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-border dark:border-slate-700">
          <h3 className="text-sm font-semibold text-ink dark:text-white">What to do next</h3>
        </div>
        <div className="px-6 py-4">
          <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-3 list-disc pl-5">
            <li>Review each requirement and its evidence quote.</li>
            <li>Flag unclear items "To be confirmed" in the brief.</li>
            <li>Send clarification questions to the client.</li>
            <li>Copy or export the final project brief.</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}

function FunctionalPanel({ analysis, reqs, handleCopy }) {
  if (!reqs || reqs.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle size={24} className="text-muted" />}
        title="No functional requirements"
        description="No confirmed or unclear functional requirements were extracted."
      />
    );
  }
  return (
    <div className="space-y-3">
      {reqs.map((r) => {
        const isUnverified = !r._evidenceVerified;
        return (
          <Card
            key={r.id}
            className={`p-4 hover:shadow-md transition-shadow ${
              isUnverified ? 'border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1">
                <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
                  {r.requirement}
                </p>
                <p className="text-xs text-muted dark:text-slate-400 mt-1 italic font-mono">
                  Evidence: “{r.evidence}”
                </p>
                {isUnverified && (
                  <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
                    ⚠ Evidence could not be verified against the original request
                  </p>
                )}
              </div>
              <Badge variant={statusVariant[r.status] || 'neutral'}>
                {r.status.replace('-', ' ')}
              </Badge>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() =>
                  handleCopy(
                    `Requirement: ${r.requirement}\nEvidence: ${r.evidence}`
                  )
                }
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Copy
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function NonFunctionalPanel({ analysis, reqs, handleCopy }) {
  if (!reqs || reqs.length === 0) {
    return (
      <EmptyState
        icon={<MinusCircle size={24} className="text-muted" />}
        title="No non-functional requirements"
        description="No non-functional requirements were extracted."
      />
    );
  }
  return (
    <div className="space-y-3">
      {reqs.map((r) => {
        const isUnverified = !r._evidenceVerified;
        return (
          <Card
            key={r.id}
            className={`p-4 hover:shadow-md transition-shadow ${
              isUnverified ? 'border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1">
                <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
                  {r.requirement}
                </p>
                <p className="text-xs text-muted dark:text-slate-400 mt-1 italic font-mono">
                  Evidence: “{r.evidence}”
                </p>
                {isUnverified && (
                  <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
                    ⚠ Evidence could not be verified against the original request
                  </p>
                )}
              </div>
              <Badge variant={statusVariant[r.status] || 'neutral'}>
                {r.status.replace('-', ' ')}
              </Badge>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() =>
                  handleCopy(`NFR: ${r.requirement}\nEvidence: ${r.evidence}`)
                }
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Copy
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function UserStoriesPanel({ analysis, stories, handleCopy }) {
  if (!stories || stories.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle size={24} className="text-muted" />}
        title="No user stories"
        description="No user stories were generated."
      />
    );
  }
  return (
    <div className="space-y-3">
      {stories.map((s) => {
        const isUnverified = !s._evidenceVerified;
        return (
          <Card
            key={s.id}
            className={`p-4 hover:shadow-md transition-shadow ${
              isUnverified ? 'border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1">
                <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
                  {s.story}
                </p>
                <p className="text-xs text-muted dark:text-slate-400 mt-1 italic font-mono">
                  Evidence: “{s.evidence}”
                </p>
                {isUnverified && (
                  <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
                    ⚠ Evidence could not be verified against the original request
                  </p>
                )}
              </div>
              <Badge variant={s.priority.toLowerCase() === 'high' ? 'missing' : s.priority.toLowerCase() === 'medium' ? 'unclear' : 'confirmed'}>
                {s.priority}
              </Badge>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() =>
                  handleCopy(
                    `User Story: ${s.story}\nEvidence: ${s.evidence}\nPriority: ${s.priority}`
                  )
                }
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Copy
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function AcceptancePanel({ analysis, criteria, handleCopy }) {
  if (!criteria || criteria.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle size={24} className="text-muted" />}
        title="No acceptance criteria"
        description="No acceptance criteria were generated."
      />
    );
  }
  return (
    <div className="space-y-3">
      {criteria.map((c) => {
        const isUnverified = !c._evidenceVerified;
        return (
          <Card
            key={c.id}
            className={`p-4 hover:shadow-md transition-shadow ${
              isUnverified ? 'border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1">
                <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
                  {c.criterion}
                </p>
                <p className="text-xs text-muted dark:text-slate-400 mt-1 italic font-mono">
                  Evidence: “{c.evidence}” • Linked story: {c.linkedUserStory}
                </p>
                {isUnverified && (
                  <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
                    ⚠ Evidence could not be verified against the original request
                  </p>
                )}
              </div>
              <Badge variant={statusVariant[c.status] || 'neutral'}>
                {c.status.replace('-', ' ')}
              </Badge>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() =>
                  handleCopy(
                    `Acceptance Criteria: ${c.criterion}\nEvidence: ${c.evidence}`
                  )
                }
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Copy
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function MoscowPanel({ analysis }) {
  const m = analysis.moscow || {};
  const sections = [
    {
      key: 'must',
      label: 'Must have',
      color: 'bg-missing-100 text-missing-700 dark:bg-missing-900/20 dark:text-missing-400',
    },
    {
      key: 'should',
      label: 'Should have',
      color: 'bg-unclear-100 text-unclear-700 dark:bg-unclear-900/20 dark:text-unclear-400',
    },
    {
      key: 'could',
      label: 'Could have',
      color: 'bg-confirmed-100 text-confirmed-700 dark:bg-confirmed-900/20 dark:text-confirmed-400',
    },
    {
      key: 'wont',
      label: "Won't have",
      color: 'bg-surface-hover text-slate-700 dark:bg-slate-800/20 dark:text-slate-400',
    },
  ];
  return (
    <div className="grid md:grid-cols-2 gap-6">
      {sections.map((sec) => {
        const items = m[sec.key] || [];
        return (
          <Card key={sec.key} className="p-6">
            <h3 className={`text-xs font-bold uppercase tracking-wider mb-4 ${sec.color}`}>
              {sec.label} ({items.length})
            </h3>
            {items.length === 0 ? (
              <p className="text-xs text-muted dark:text-slate-500 italic">None</p>
            ) : (
              <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-2 list-disc pl-5">
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function RisksPanel({ analysis, handleCopy }) {
  const risks = analysis.risksAndClarifications;
  if (!risks || risks.length === 0) {
    return (
      <EmptyState
        icon={<AlertCircle size={24} className="text-muted" />}
        title="No risks or clarifications"
        description="No risks or clarification questions were identified."
      />
    );
  }
  return (
    <div className="space-y-3">
      {risks.map((r) => {
        const isUnverified = !r._evidenceVerified;
        return (
          <Card
            key={r.id}
            className={`p-4 hover:shadow-md transition-shadow ${
              isUnverified ? 'border-missing-200 dark:border-rose-800 bg-missing-50 dark:bg-rose-900/10' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1">
                <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
                  {r.type === 'clarification' ? r.question : r.risk}
                </p>
                {r.relatedRequirement && (
                  <p className="text-xs text-muted dark:text-slate-400 mt-1">
                    Related: {r.relatedRequirement}
                  </p>
                )}
                <p className="text-xs text-muted dark:text-slate-400 mt-1 italic">
                  Status: {r.status.replace('-', ' ')}
                </p>
                {isUnverified && (
                  <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
                    ⚠ Evidence could not be verified against the original request
                  </p>
                )}
              </div>
              <Badge variant={r.priority.toLowerCase() === 'high' ? 'missing' : 'neutral'}>
                {r.priority}
              </Badge>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() =>
                  handleCopy(
                    `${r.type === 'clarification' ? 'Question' : 'Risk'}: ${r.type === 'clarification' ? r.question : r.risk}\nStatus: ${r.status}`
                  )
                }
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Copy
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Build a Markdown export of the analysis.
 */
function toMarkdown(a) {
  const lines = [
    `# Project Brief — ${new Date(a.createdAt).toLocaleDateString()}`,
    '',
    '## Original Request',
    '',
    a.request,
    '',
    '## Summary',
    '',
    a.summary,
    '',
  ];

  if (a.functionalRequirements?.length) {
    lines.push('## Functional Requirements');
    lines.push('');
    a.functionalRequirements.forEach((r) => {
      lines.push(`- [${r.status === 'confirmed' ? 'x' : ' '}] ${r.requirement}`);
      lines.push(`  - Evidence: “${r.evidence}”`);
    });
    lines.push('');
  }

  if (a.nonFunctionalRequirements?.length) {
    lines.push('## Non-Functional Requirements');
    lines.push('');
    a.nonFunctionalRequirements.forEach((r) => {
      lines.push(`- ${r.requirement}`);
      lines.push(`  - Evidence: “${r.evidence}”`);
    });
    lines.push('');
  }

  if (a.userStories?.length) {
    lines.push('## User Stories');
    lines.push('');
    a.userStories.forEach((s) => {
      lines.push(`- ${s.story} _(Priority: ${s.priority})_`);
    });
    lines.push('');
  }

  if (a.acceptanceCriteria?.length) {
    lines.push('## Acceptance Criteria');
    lines.push('');
    a.acceptanceCriteria.forEach((c) => {
      lines.push(`- ${c.criterion}`);
    });
    lines.push('');
  }

  if (a.moscow) {
    lines.push('## MoSCoW Priorities');
    lines.push('');
    Object.entries(MOSCOW_PRIORITIES).forEach(([key, label]) => {
      const items = a.moscow[key] || [];
      if (items.length) {
        lines.push(`### ${label}`);
        items.forEach((i) => lines.push(`- ${i}`));
        lines.push('');
      }
    });
  }

  if (a.risksAndClarifications?.length) {
    lines.push('## Risks and Clarifications');
    lines.push('');
    a.risksAndClarifications.forEach((r) => {
      lines.push(`- [${r.type}] ${r.type === 'clarification' ? r.question : r.risk} — ${r.status}`);
    });
    lines.push('');
  }

  lines.push('> Generated by BriefReady (demo mode — mock parser).');
  return lines.join('\n');
}
