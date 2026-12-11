import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function InvalidInput({ message, minLength }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-6">
        <AlertTriangle size={28} className="text-amber-600" />
      </div>
      <h3 className="text-xl font-bold text-ink mb-3">Request too short</h3>
      <p className="text-muted mb-8">
        {message ||
          `Please enter at least ${minLength} characters so we can analyze the request.`}
      </p>
      <Link
        to="/"
        className="px-6 py-3 bg-indigo text-white rounded-lg font-semibold hover:bg-indigo/90 transition-colors"
      >
        Go back and edit
      </Link>
    </div>
  );
}
