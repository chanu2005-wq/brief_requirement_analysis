import { TrendingUp } from 'lucide-react';

export default function CharacterCount({ value, maxLength = 5000 }) {
  const length = value.length;
  const isOver = length > maxLength;
  const pct = Math.round((length / maxLength) * 100);

  return (
    <div className="flex items-center gap-2 pt-1">
      <TrendingUp size={14} className="text-muted" />
      <span className={`text-xs font-medium ${isOver ? 'text-red-600' : 'text-muted'}`}>
        {length} / {maxLength}
      </span>
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full bg-indigo transition-all duration-300 ${isOver ? 'bg-missing' : ''}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}
