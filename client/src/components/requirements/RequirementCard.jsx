import Badge from '../ui/Badge';

export default function RequirementCard({ type, requirement, evidence, index }) {
  const colorMap = {
    confirmed: 'confirmed',
    unclear: 'unclear',
    missing: 'missing',
  };

  return (
    <div className="flex gap-3 p-3 rounded-lg border border-slate-100 bg-white hover:bg-slate-50 transition-colors group">
      <Badge variant={colorMap[type]} className="flex-shrink-0 mt-0.5">
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium text-ink">{requirement}</span>
          {evidence && (
            <span className="text-xs font-medium text-muted">—</span>
          )}
        </div>
        {evidence && (
          <p className="text-xs text-muted italic mt-0.5">
            Evidence: “{evidence}”
          </p>
        )}
      </div>
    </div>
  );
}
