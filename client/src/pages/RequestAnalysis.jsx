import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit2, Play } from 'lucide-react';
import Button from '../components/ui/Button';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import RequirementCard from '../components/requirements/RequirementCard';
import {
  DEMO_CONFIRMED,
  DEMO_UNCLEAR,
  DEMO_MISSING,
  DEMO_QUESTIONS,
} from '../utils/demoData';

/**
 * Request Analysis page — shows original request, confirmed/unclear/missing
 * counts, evidence-backed requirement cards, missing-information list, and a
 * Generate Project Brief action.
 */
export default function RequestAnalysis() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isGenerating, setIsGenerating] = useState(false);

  const request = (location.state && location.state.request) || '';
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(request);

  const handleGenerateBrief = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      navigate('/questions', { state: { request } });
    }, 800);
  };

  const handleEditRequest = () => setEditing(true);
  const handleSaveEdit = () => {
    setEditing(false);
  };

  return (
    <>
      <div className="max-w-5xl mx-auto px-4 md:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-indigo hover:underline mb-4"
            >
              <ArrowLeft size={16} /> Back to New Brief
            </Link>
            <h1 className="text-2xl font-bold text-ink">Request Analysis</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              onClick={handleGenerateBrief}
              disabled={isGenerating}
            >
              <Play size={18} /> {isGenerating ? 'Generating...' : 'Generate Project Brief'}
            </Button>
          </div>
        </div>

        {/* Original request card */}
        <Card className="overflow-hidden">
          <CardHeader>
            <h2 className="text-sm font-semibold text-ink">Original Request</h2>
          </CardHeader>
          <CardBody className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-sm font-medium text-muted">
                "
              </div>
              <div className="flex-1">
                {editing ? (
                  <textarea
                    className="w-full min-h-[100px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-indigo"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                  />
                ) : (
                  <p className="text-ink leading-relaxed whitespace-pre-wrap">{request}</p>
                )}
              </div>
            </div>
            {editing && (
              <div className="mt-3 flex gap-2">
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 text-xs font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={handleEditRequest}
                  className="px-3 py-1.5 text-xs font-medium text-muted hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
            {!editing && (
              <button
                onClick={handleEditRequest}
                className="mt-3 text-xs font-medium text-indigo hover:underline flex items-center gap-1"
              >
                <Edit2 size={14} className="sr-only" /> Edit Request
              </button>
            )}
          </CardBody>
        </Card>

        {/* Summary counts */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 font-bold text-sm">
                2
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Confirmed</p>
                <p className="text-lg font-bold text-ink">{DEMO_CONFIRMED.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 font-bold text-sm">
                3
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Unclear</p>
                <p className="text-lg font-bold text-ink">{DEMO_UNCLEAR.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 font-bold text-sm">
                4
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Missing</p>
                <p className="text-lg font-bold text-ink">{DEMO_MISSING.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Requirements grid */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-lg font-bold text-ink">Confirmed Requirements</h2>
              <Badge variant="confirmed">Confirmed</Badge>
            </div>
            <div className="space-y-3">
              {DEMO_CONFIRMED.map((item) => (
                <RequirementCard
                  key={item.id}
                  type="confirmed"
                  requirement={item.requirement}
                  evidence={item.evidence}
                />
              ))}
            </div>
          </div>

          <div className="md:col-span-1">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <h2 className="text-lg font-bold text-ink">Unclear</h2>
                  <Badge variant="unclear">Unclear</Badge>
                </div>
                <div className="space-y-3">
                  {DEMO_UNCLEAR.map((item) => (
                    <RequirementCard
                      key={item.id}
                      type="unclear"
                      requirement={item.requirement}
                      evidence={item.evidence}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 mb-4">
                  <h2 className="text-lg font-bold text-ink">Missing Information</h2>
                  <Badge variant="missing">Missing</Badge>
                </div>
                <ul className="space-y-2">
                  {DEMO_MISSING.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 px-3 py-2 bg-slate-50 rounded-lg">
                      <span className="mt-0.5 text-red-500">×</span>
                      <span className="text-sm text-ink">{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted">
                  Marked "To be confirmed" in the brief.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Demo data notice */}
        <div className="mt-8 p-4 rounded-lg bg-amber-50 border border-amber-100">
          <p className="text-xs text-amber-700">
            <strong>Demo data:</strong> These results are illustrative mock output,
            not live AI analysis. Backend AI integration is not implemented yet.
          </p>
        </div>
      </div>
    </>
  );
}
