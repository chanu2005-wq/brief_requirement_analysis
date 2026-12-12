import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from '../components/ui/Toast';
import {
  fetchAnalysisById,
  deleteAnalysis,
  updateAnalysis,
} from '../services/api';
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
  Plus,
  Trash2,
  Save,
  Edit,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import { verifyEvidence, verifyRequirements } from '../utils/evidenceVerification';
import { MOSCOW_PRIORITIES } from '../utils/constants';

/**
 * Maps a status string to a Badge variant. Handles null/undefined/empty
 * and unknown status values gracefully by returning 'neutral'.
 *
 * Supported mappings:
 *   confirmed, completed, accepted → 'confirmed'
 *   unclear, pending, 'in progress' → 'unclear'
 *   missing, 'to be confirmed', 'to-be-confirmed', rejected → 'missing'
 *   anything else → 'neutral'
 */
export function getStatusVariant(status) {
  const normalized = String(status ?? '')
    .trim()
    .toLowerCase();

  const variants = {
    confirmed: 'confirmed',
    completed: 'confirmed',
    accepted: 'confirmed',
    unclear: 'unclear',
    pending: 'unclear',
    'in progress': 'unclear',
    missing: 'missing',
    'to be confirmed': 'missing',
    'to-be-confirmed': 'missing',
    rejected: 'missing',
  };

  return variants[normalized] ?? 'neutral';
}

const PRIORITY_LEVELS = ['High', 'Medium', 'Low'];
const MOSCOW_CATEGORIES = ['Must have', 'Should have', 'Could have', "Won't have"];
const RISK_TYPES = ['clarification', 'risk'];
const IMPACT_LEVELS = ['Low', 'Medium', 'High'];
const LIKELIHOOD_LEVELS = ['Low', 'Medium', 'High'];
const STATUS_LEVELS = ['confirmed', 'unclear', 'to-be-confirmed'];
const NFR_CATEGORIES = [
  'Performance', 'Security', 'Scalability', 'Availability',
  'Accessibility', 'Usability', 'Compatibility', 'Reliability',
];

export default function AnalysisResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toasts, toast, dismiss] = useToast();
  const [activeTab, setActiveTab] = useState('summary');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [savingSection, setSavingSection] = useState(null);
  const [editData, setEditData] = useState(null);

  useEffect(() => {
    let cancelled = false;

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
          setEditData(null);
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

  const startEditing = useCallback((section) => {
    setEditData(JSON.parse(JSON.stringify(analysis?.[section] || [])));
    setEditingSection(section);
  }, [analysis]);

  const stopEditing = useCallback(() => {
    setEditingSection(null);
    setEditData(null);
    setSavingSection(null);
  }, []);

  const handleSectionChange = useCallback((section, newData) => {
    setEditData(newData);
  }, []);

  const saveSection = useCallback(async (section) => {
    if (!analysis || !editData) return;

    setSavingSection(section);
    try {
      const payload = { [section]: editData };
      const updated = await updateAnalysis(id, payload);
      if (updated) {
        setAnalysis(updated);
        setEditData(null);
        setEditingSection(null);
        setSavingSection(null);
        toast({ message: `${section} saved.`, type: 'success' });
      }
    } catch (err) {
      setSavingSection(null);
      const serverError = err.response?.data?.error;
      toast({
        message: serverError?.message || `Failed to save ${section}.`,
        type: 'error',
      });
    }
  }, [analysis, editData, id, toast]);

  const deleteAnalysisItem = async () => {
    if (!window.confirm('Delete this analysis?')) return;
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
        <p className="text-muted dark:text-slate-400 mb-6">{error}</p>
        <div className="flex gap-3 justify-center">
          <Button variant="primary" onClick={() => window.location.reload()}>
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
            onClick={deleteAnalysisItem}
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
          <EditableSectionPanel
            section="functionalRequirements"
            label="Functional Requirements"
            items={verifiedFunctional}
            analysis={analysis}
            editing={editingSection === 'functionalRequirements'}
            editData={editData}
            onChange={(data) => handleSectionChange('functionalRequirements', data)}
            onSave={() => saveSection('functionalRequirements')}
            onStartEditing={() => startEditing('functionalRequirements')}
            onStopEditing={stopEditing}
            saving={savingSection === 'functionalRequirements'}
            itemType="functional"
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="nonFunctional">
          <EditableSectionPanel
            section="nonFunctionalRequirements"
            label="Non-Functional Requirements"
            items={verifiedNonFunctional}
            analysis={analysis}
            editing={editingSection === 'nonFunctionalRequirements'}
            editData={editData}
            onChange={(data) => handleSectionChange('nonFunctionalRequirements', data)}
            onSave={() => saveSection('nonFunctionalRequirements')}
            onStartEditing={() => startEditing('nonFunctionalRequirements')}
            onStopEditing={stopEditing}
            saving={savingSection === 'nonFunctionalRequirements'}
            itemType="nonFunctional"
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="userStories">
          <EditableSectionPanel
            section="userStories"
            label="User Stories"
            items={verifiedUserStories}
            analysis={analysis}
            editing={editingSection === 'userStories'}
            editData={editData}
            onChange={(data) => handleSectionChange('userStories', data)}
            onSave={() => saveSection('userStories')}
            onStartEditing={() => startEditing('userStories')}
            onStopEditing={stopEditing}
            saving={savingSection === 'userStories'}
            itemType="userStory"
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="acceptance">
          <EditableSectionPanel
            section="acceptanceCriteria"
            label="Acceptance Criteria"
            items={verifiedAcceptance}
            analysis={analysis}
            editing={editingSection === 'acceptanceCriteria'}
            editData={editData}
            onChange={(data) => handleSectionChange('acceptanceCriteria', data)}
            onSave={() => saveSection('acceptanceCriteria')}
            onStartEditing={() => startEditing('acceptanceCriteria')}
            onStopEditing={stopEditing}
            saving={savingSection === 'acceptanceCriteria'}
            itemType="acceptance"
            handleCopy={handleCopy}
          />
        </TabPanel>
        <TabPanel value="moscow">
          <MoscowPanel analysis={analysis} />
        </TabPanel>
        <TabPanel value="risks">
          <EditableSectionPanel
            section="risksAndClarifications"
            label="Risks and Clarifications"
            items={analysis.risksAndClarifications || []}
            analysis={analysis}
            editing={editingSection === 'risksAndClarifications'}
            editData={editData}
            onChange={(data) => handleSectionChange('risksAndClarifications', data)}
            onSave={() => saveSection('risksAndClarifications')}
            onStartEditing={() => startEditing('risksAndClarifications')}
            onStopEditing={stopEditing}
            saving={savingSection === 'risksAndClarifications'}
            itemType="risk"
            handleCopy={handleCopy}
          />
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
                  <p className="text-xs text-missing-700 dark:text-rose-300 font-medium">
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

/* ---------- Shared Editable Section Panel ---------- */

function EditableSectionPanel({
  section,
  label,
  items,
  analysis,
  editing,
  editData,
  onChange,
  onSave,
  onStartEditing,
  onStopEditing,
  saving,
  itemType,
  handleCopy,
}) {
  const [localEditData, setLocalEditData] = useState(editData || items);

  useEffect(() => {
    if (!editing && editData !== localEditData) {
      setLocalEditData(items);
    }
  }, [editing, items, localEditData]);

  if (!editing) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-ink dark:text-white">{label}</h3>
          <Button variant="outline" size="sm" onClick={onStartEditing}>
            <Edit size={14} className="mr-1" /> Edit
          </Button>
        </div>
        {items.length === 0 ? (
          <EmptyState
            icon={<CheckCircle size={24} className="text-muted" />}
            title={`No ${label}`}
            description={`No ${label.toLowerCase()} were extracted.`}
          />
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <RequirementCard
                key={item.id}
                item={item}
                itemType={itemType}
                analysis={analysis}
                handleCopy={handleCopy}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-ink dark:text-white">{label}</h3>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onStopEditing();
              setLocalEditData(items);
            }}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onSave}
            disabled={saving}
          >
            <Save size={14} className="mr-1" />
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>
      {localEditData.length === 0 ? (
        <EmptyState
          icon={<Plus size={24} className="text-muted" />}
          title="No items"
          description="Add items below."
        />
      ) : (
        <div className="space-y-2">
          {localEditData.map((item, idx) => (
            <EditableRequirementCard
              key={item.id}
              index={idx}
              item={item}
              itemType={itemType}
              analysis={analysis}
              onUpdate={(updated) => {
                const next = [...localEditData];
                next[index] = updated;
                setLocalEditData(next);
                onChange(next);
              }}
              onRemove={() => {
                const next = localEditData.filter((_, i) => i !== index);
                setLocalEditData(next);
                onChange(next);
              }}
              handleCopy={handleCopy}
            />
          ))}
          <div className="pt-3 border-t border-border dark:border-slate-700">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const newItem = {
                  id: itemType === 'functional' ? `FR-${Date.now()}` :
                    itemType === 'nonFunctional' ? `NFR-${Date.now()}` :
                    itemType === 'userStory' ? `US-${Date.now()}` :
                    itemType === 'acceptance' ? `AC-${Date.now()}` :
                    `RC-${Date.now()}`,
                  requirement: '',
                  description: '',
                  story: '',
                  criterion: '',
                  category: '',
                  evidence: '',
                  status: 'to-be-confirmed',
                  priority: 'Medium',
                  question: '',
                  risk: '',
                  relatedRequirement: '',
                  relatedRequirementIds: [],
                  given: '',
                  when: '',
                  then: '',
                  verificationStatus: 'to-be-confirmed',
                  impact: 'Medium',
                  likelihood: 'Medium',
                  reason: '',
                };
                const next = [...localEditData, newItem];
                setLocalEditData(next);
                onChange(next);
              }}
            >
              <Plus size={14} className="mr-1" /> Add item
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function RequirementCard({ item, itemType, analysis, handleCopy }) {
  const isUnverified = !item._evidenceVerified;
  const isRisk = itemType === 'risk';

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1">
          <p className={`text-sm font-medium ${isUnverified ? 'text-missing-700 dark:text-rose-300' : 'text-ink dark:text-white'}`}>
            {item.requirement || item.story || item.criterion || item.description || item.question || item.risk || ''}
          </p>
          {item.evidence && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1 italic font-mono">
              Evidence: “{item.evidence}”
            </p>
          )}
          {item.category && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1">
              Category: {item.category}
            </p>
          )}
          {item.given && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1">
              Given: {item.given}
            </p>
          )}
          {item.when && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1">
              When: {item.when}
            </p>
          )}
          {item.then && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1">
              Then: {item.then}
            </p>
          )}
          {item.relatedRequirement && (
            <p className="text-xs text-muted dark:text-slate-400 mt-1">
              Related: {item.relatedRequirement}
            </p>
          )}
          {isUnverified && (
            <p className="text-xs text-missing-600 dark:text-rose-400 mt-1 font-medium">
              ⚠ Evidence could not be verified against the original request
            </p>
          )}
        </div>
        <Badge variant={getStatusVariant(item.status)} className="text-xs">
          {item.status ? String(item.status).replace('-', ' ') : 'Unknown'}
        </Badge>
      </div>
      <div className="flex justify-end">
        <button
          onClick={() => handleCopy(`${item.requirement || item.story || item.criterion || ''}\nEvidence: ${item.evidence || ''}`)}
          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Copy
        </button>
      </div>
    </Card>
  );
}

function EditableRequirementCard({ index, item, itemType, analysis, onUpdate, onRemove, handleCopy }) {
  const [localItem, setLocalItem] = useState({ ...item });

  const handleChange = (field, value) => {
    setLocalItem(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              {item.id || `Item ${index + 1}`}
            </span>
            <button
              onClick={() => onRemove()}
              className="text-[10px] text-muted hover:text-red-600 dark:hover:text-red-400 underline"
            >
              Delete
            </button>
          </div>
          <div className="space-y-2">
            {itemType === 'functional' || itemType === 'nonFunctional' || itemType === 'userStory' || itemType === 'acceptance' ? (
              <>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Requirement / Story / Criterion
                  </label>
                  <input
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.requirement || localItem.story || localItem.criterion || ''}
                    onChange={(e) => handleChange('requirement', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Evidence
                  </label>
                  <input
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none font-mono"
                    value={localItem.evidence || ''}
                    onChange={(e) => handleChange('evidence', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Status
                  </label>
                  <select
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.status || 'to-be-confirmed'}
                    onChange={(e) => handleChange('status', e.target.value)}
                  >
                    {STATUS_LEVELS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Priority
                  </label>
                  <select
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.priority || 'Medium'}
                    onChange={(e) => handleChange('priority', e.target.value)}
                  >
                    {PRIORITY_LEVELS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Description
                  </label>
                  <textarea
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.description || localItem.risk || ''}
                    onChange={(e) => handleChange('description', e.target.value)}
                    rows={2}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Type
                  </label>
                  <select
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.type || 'clarification'}
                    onChange={(e) => handleChange('type', e.target.value)}
                  >
                    {RISK_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                    Question / Risk
                  </label>
                  <input
                    className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                    value={localItem.question || ''}
                    onChange={(e) => handleChange('question', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                      Impact
                    </label>
                    <select
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                      value={localItem.impact || 'Medium'}
                      onChange={(e) => handleChange('impact', e.target.value)}
                    >
                      {IMPACT_LEVELS.map(l => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted dark:text-slate-400 uppercase tracking-wider">
                      Likelihood
                    </label>
                    <select
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-ink dark:text-white focus:ring-2 focus:ring-indigo outline-none"
                      value={localItem.likelihood || 'Medium'}
                      onChange={(e) => handleChange('likelihood', e.target.value)}
                    >
                      {LIKELIHOOD_LEVELS.map(l => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
            <div className="mt-2 pt-2 border-t border-amber-300 dark:border-amber-700 flex justify-between">
              <button
                onChange={undefined}
                onClick={() => onUpdate(localItem)}
                className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
              >
                Update item
              </button>
              <button
                onClick={() => onRemove()}
                className="text-[10px] text-red-600 dark:text-red-400 hover:underline font-medium"
              >
                Remove
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    </Card>
  );
}

/* ---------- Existing Tab Panels (unchanged) ---------- */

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
                  <li key={i || item.id}>
                    {typeof item === 'string' ? item : item.requirement}
                  </li>
                ))}
              </ul>
            )}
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
      lines.push(`- ${r.requirement || r.description}`);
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
      lines.push(`- ${c.criterion || `${c.given} / ${c.when} / ${c.then}`}`);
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
        items.forEach((i) => {
          const text = typeof i === 'string' ? i : i.requirement;
          lines.push(`- ${text}`);
        });
        lines.push('');
      }
    });
  }

  if (a.risksAndClarifications?.length) {
    lines.push('## Risks and Clarifications');
    lines.push('');
    a.risksAndClarifications.forEach((r) => {
      lines.push(`- [${r.type}] ${r.question || r.risk || r.description} — ${r.status}`);
    });
    lines.push('');
  }

  lines.push('> Generated by BriefReady.');
  return lines.join('\n');
}
