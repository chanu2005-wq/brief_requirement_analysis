import { CheckCircle2, AlertCircle, MinusCircle } from 'lucide-react';
import Card from '../ui/Card';

const ICONS = {
  confirmed: CheckCircle2,
  unclear: AlertCircle,
  missing: MinusCircle,
};

const COLORS = {
  confirmed: 'text-green-600 bg-green-100 border-green-100',
  unclear: 'text-amber-600 bg-amber-100 border-amber-100',
  missing: 'text-red-600 bg-red-100 border-red-100',
};

export default function OutcomeCard({ type, count, label, evidenceList }) {
  const Icon = ICONS[type];
  const color = COLORS[type];

  return (
    <Card className="border-l-4">
      <div className="px-6 py-4">
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-2 rounded-lg ${color}`}>
            <Icon size={20} />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </span>
            <h3 className="text-2xl font-bold text-ink">{count}</h3>
          </div>
        </div>
        <p className="text-sm text-muted mb-4">{label}</p>
        {evidenceList && evidenceList.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Evidence
            </p>
            {evidenceList.map((e, i) => (
              <div key={i} className="flex items-start gap-2 px-3 py-2 bg-slate-50 rounded-lg text-xs text-slate-600">
                <span className="mt-0.5">"&ldquo;"</span>
                {e}
                <span className="mt-0.5">"&rdquo;"</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
