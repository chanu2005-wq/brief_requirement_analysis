import { Copy, Play } from 'lucide-react';
import Button from '../ui/Button';

export default function RequestTextarea({
  value,
  onChange,
  onLoadExample,
  onAnalyse,
  isAnalysing,
  disabled,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-ink">Client Request</label>
        <Button variant="outline" size="sm" onClick={onLoadExample} disabled={disabled}>
          <Copy size={16} /> Load Example
        </Button>
      </div>
      <div className="relative">
        <textarea
          className="block w-full min-h-[200px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-ink placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-indigo focus:border-transparent disabled:bg-slate-50 disabled:text-slate-400"
          placeholder="Paste the client project request here..."
          value={value}
          onChange={onChange}
          disabled={disabled}
          spellCheck={false}
        />
        {disabled && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center rounded-xl border border-slate-200 pointer-events-none">
            <span className="text-sm text-muted">Analyzing request...</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <Button
          variant="primary"
          size="lg"
          onClick={onAnalyse}
          disabled={disabled || !value.trim()}
        >
          <Play size={18} /> {isAnalysing ? 'Analysing...' : 'Analyse Request'}
        </Button>
      </div>
    </div>
  );
}
