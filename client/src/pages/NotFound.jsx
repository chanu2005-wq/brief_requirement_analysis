import { AlertCircle, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
      <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-6">
        <AlertCircle size={32} className="text-red-600 dark:text-red-400" />
      </div>
      <h1 className="text-3xl font-bold text-ink dark:text-white mb-2">404</h1>
      <p className="text-muted dark:text-slate-400 mb-8">
        The page you're looking for doesn't exist.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to={ROUTES.DASHBOARD}
          className="px-6 py-3 bg-indigo text-white rounded-lg font-semibold hover:bg-indigo/90 transition-colors"
        >
          <Home size={18} className="mr-2" /> Back to Dashboard
        </Link>
        <Button variant="outline" className="px-6 py-3">
          Start New Analysis
        </Button>
      </div>
    </div>
  );
}
