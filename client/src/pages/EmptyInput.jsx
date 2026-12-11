import { FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function EmptyInput() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-6">
        <FileText size={28} className="text-muted" />
      </div>
      <h3 className="text-xl font-bold text-ink mb-3">No request entered yet</h3>
      <p className="text-muted mb-8">
        Paste a client project request to get started.
      </p>
      <Link
        to="/"
        className="px-6 py-3 bg-indigo text-white rounded-lg font-semibold hover:bg-indigo/90 transition-colors"
      >
        Start a new brief
      </Link>
    </div>
  );
}
