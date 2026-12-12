import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import { DEMO_NOTICE } from '../utils/constants';
import { FileText, Upload, Play, Copy, AlertTriangle, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Textarea from '../components/ui/Textarea';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';
import { submitAnalysis } from '../services/api';

const ACCEPTED_TYPES = '.pdf,.docx,.doc,.txt';

export default function NewAnalysis() {
  const navigate = useNavigate();
  const [requestText, setRequestText] = useState('');
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const maxChars = 5000;
  const minChars = 20;

  const handleLoadExample = () => {
    setRequestText(
      'Hey, I need a modern website for my business as soon as possible. It should look professional and have a contact form. Let me know when it is ready.'
    );
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) return;
    if (
      !ACCEPTED_TYPES.split(',').some((t) =>
        selected.name.toLowerCase().endsWith(t.trim())
      )
    ) {
      setFile(null);
      e.target.value = '';
      alert('Please upload a PDF, DOCX, or TXT file.');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (!requestText.trim()) {
      alert('Please enter a request before analysing.');
      return;
    }

    if (requestText.trim().length < minChars) {
      alert(
        `Please enter at least ${minChars} characters so we can analyse the request properly.`
      );
      return;
    }

    // Prevent duplicate submissions while one is already in flight.
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const analysis = await submitAnalysis(requestText.trim());
      if (!analysis || !analysis._id) {
        throw new Error(
          'Analysis was created but no identifier was returned.'
        );
      }
      navigate(ROUTES.ANALYSIS(analysis._id));
    } catch (err) {
      setIsSubmitting(false);
      setSubmitError(
        err.message || 'Analysis could not be completed. Please try again.'
      );
    }
  };

  const charCount = requestText.trim().length;
  const isOver = charCount > maxChars;
  const isValid = charCount >= minChars && charCount <= maxChars;

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      {/* Hero section */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={18} className="text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            New Analysis
          </h2>
        </div>
        <h1 className="text-3xl font-bold text-ink dark:text-white mb-4">
          Turn requirements into a structured brief
        </h1>
        <p className="text-muted dark:text-slate-400 text-lg max-w-2xl">
          Paste a raw client project request, optionally attach a document, and
          generate a structured analysis with functional requirements, user
          stories, acceptance criteria, priorities, and risks.
        </p>
      </div>

      {/* Demo notice */}
      <div className="mb-8 p-5 rounded-lg border border-unclear-200 dark:border-amber-800 bg-unclear-50 dark:bg-amber-900/10">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-unclear-600 dark:text-amber-400 mt-0.5" />
          <div>
            <p className="text-sm text-unclear-700 dark:text-amber-300 font-medium">
              Demo mode
            </p>
            <p className="text-xs text-unclear-600 dark:text-amber-400 mt-1">
              {DEMO_NOTICE}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Request text */}
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <FileText size={20} className="text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-semibold text-ink dark:text-white">
                Client Request
              </h2>
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Paste your requirement text here
              </label>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadExample}
                disabled={isSubmitting}
              >
                <Copy size={16} /> Load Example
              </Button>
            </div>
            <Textarea
              placeholder="Paste the client's raw project request here…"
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              disabled={isSubmitting}
              className="min-h-[240px]"
            />
            <div className="flex items-center justify-between pt-3">
              <span className={`text-xs font-medium font-mono ${isOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                {charCount} / {maxChars}
              </span>
              {!isValid && charCount > 0 && charCount < minChars && (
                <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  Minimum {minChars} characters
                </span>
              )}
              {isSubmitting && (
                <span className="text-xs text-slate-500 dark:text-slate-400 animate-pulse">
                  Analysing…
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* File upload */}
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Upload size={20} className="text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-semibold text-ink dark:text-white">
                Document Upload (Optional)
              </h2>
            </div>
          </div>
          <div className="px-6 py-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              Upload a PDF, DOCX, or TXT file
            </label>
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors">
              <input
                id="file-upload"
                type="file"
                accept={ACCEPTED_TYPES}
                onChange={handleFileChange}
                className="sr-only"
              />
              <label
                htmlFor="file-upload"
                className="inline-flex items-center gap-2 cursor-pointer text-sm text-indigo-400 hover:underline"
              >
                <Upload size={18} />
                {file ? (
                  <span>Change file: {file.name}</span>
                ) : (
                  <span>Choose file</span>
                )}
              </label>
            </div>
            {file && (
              <div className="mt-4 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-medium text-slate-600 dark:text-slate-300">
                    {file.name.split('.').pop()?.toUpperCase()}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 font-medium truncate">
                    {file.name}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {(file.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Document parsing is not yet implemented. The file will be
                  recorded but not analysed until the backend supports it.
                </p>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Accepted: PDF, DOCX, DOC, TXT
            </p>
          </div>
        </Card>

        {/* Submit */}
        <div className="pt-6">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={
              isSubmitting ||
              (!requestText.trim() && !file) ||
              (requestText.trim().length < minChars && requestText.trim().length > 0)
            }
            className="w-full lg:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader size="sm" className="mr-2" />
                Analysing…
              </>
            ) : (
              <>
                <Play size={18} className="mr-2" />
                Analyse Request
              </>
            )}
          </Button>
          {!requestText.trim() && !file && (
            <p className="mt-3 text-xs text-muted dark:text-slate-400 text-center">
              Enter a request or upload a file to begin.
            </p>
          )}
          {submitError && (
            <div
              className="mt-6 p-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20"
            >
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-red-600 dark:text-red-400 mt-0.5" />
                <div>
                  <p className="text-sm text-red-700 dark:text-red-300 font-medium">
                    Analysis failed
                  </p>
                  <p className="text-red-600 dark:text-red-400 text-xs mt-1">
                    {submitError}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader size="sm" className="mr-2" />
                      Retrying…
                    </>
                  ) : (
                    <>
                      <Play size={14} className="mr-2" />
                      Retry Analysis
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </form>

      {/* How It Works */}
      <section className="mt-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-ink dark:text-white mb-3">
            How it works
          </h2>
          <p className="text-muted dark:text-slate-400 max-w-2xl mx-auto">
            From vague request to clear brief in three steps.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900/20 flex items-center justify-center mx-auto mb-4 text-indigo-600 dark:text-indigo-400">
              <Sparkles size={20} />
            </div>
            <h3 className="text-lg font-bold text-ink dark:text-white mb-2">
              Extract requirements
            </h3>
            <p className="text-sm text-muted dark:text-slate-400">
              Identify confirmed, unclear, and missing requirements from any
              client request.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-lg bg-surface-hover dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-600 dark:text-slate-400">
              <FileText size={20} />
            </div>
            <h3 className="text-lg font-bold text-ink dark:text-white mb-2">
              Generate brief
            </h3>
            <p className="text-sm text-muted dark:text-slate-400">
              Produce an editable project brief with evidence traceability.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-lg bg-confirmed-100 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-4 text-confirmed-600 dark:text-emerald-400">
              <CheckCircle2 size={20} />
            </div>
            <h3 className="text-lg font-bold text-ink dark:text-white mb-2">
              Share &amp; export
            </h3>
            <p className="text-sm text-muted dark:text-slate-400">
              Copy or export the final project brief for stakeholders.
            </p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="mt-16 p-8 rounded-xl border border-border dark:border-slate-700 bg-surface dark:bg-slate-900/50">
        <h2 className="text-lg font-bold text-ink dark:text-white mb-4">About BriefReady</h2>
        <p className="text-sm text-muted dark:text-slate-400 mb-6">
          BriefReady converts unclear client project requests into structured,
          editable project briefs. Every extracted requirement carries a
          verifiable evidence quote from the original request.
        </p>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="text-sm text-slate-700 dark:text-slate-300">
            <p className="font-medium text-ink dark:text-white mb-1">
              What we extract
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Functional requirements</li>
              <li>Non-functional requirements</li>
              <li>User stories</li>
              <li>Acceptance criteria</li>
              <li>MoSCoW priorities</li>
              <li>Risks and clarifications</li>
            </ul>
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-300">
            <p className="font-medium text-ink dark:text-white mb-1">
              How data is stored
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Analysis records are stored in <strong>MongoDB</strong> via the backend API
              </li>
              <li>
                Analysis generation uses Google Gemini via the backend API (not deterministic demo logic)
              </li>
              <li>Saved analyses can be viewed or deleted from History</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
