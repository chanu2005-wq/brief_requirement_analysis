import { useState } from 'react';
import { Copy, Check, X } from 'lucide-react';
import { useClipboard } from '../../hooks/useClipboard';
import Badge from '../ui/Badge';

const PRIORITY_VARIANT = {
  High: 'priority-high',
  Medium: 'priority-medium',
  Low: 'priority-low',
};

export default function QuestionItem({ question, onEdit, onSave, editing, onCopy }) {
  const [copyText, copied] = useClipboard();
  const [localValue, setLocalValue] = useState(question.question);

  const handleCopy = () => copyText(question.question);

  if (editing) {
    return (
      <div className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-white">
        <div className="flex-1">
          <textarea
            className="w-full min-h-[80px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-indigo"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            autoFocus
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onSave}
            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title="Save"
          >
            <Check size={14} />
          </button>
          <button
            onClick={onEdit}
            className="p-2 text-muted hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Cancel"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-white">
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-sm font-medium text-ink">{question.question}</span>
          <Badge variant={PRIORITY_VARIANT[question.priority] || 'neutral'}>
            {question.priority}
          </Badge>
        </div>
        <p className="text-xs text-muted">
          Related: {question.relatedRequirement}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={handleCopy}
          className="p-2 text-muted hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
          title="Copy question"
        >
          <Copy size={16} />
          <span className="sr-only">Copy</span>
        </button>
        {copied && (
          <span className="text-xs text-green-600 animate-pulse">Copied!</span>
        )}
      </div>
    </div>
  );
}
