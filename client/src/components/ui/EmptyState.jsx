import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import Button from './Button';

/**
 * Generic empty state with optional illustration icon, title, description and CTA.
 */
export default function EmptyState({
  icon,
  title = 'No data',
  description,
  actionLabel,
  actionHref,
  className = '',
}) {
  const navigate = useNavigate();

  const handleAction = () => {
    if (actionHref) navigate(actionHref);
  };

  return (
    <div
      className={`flex flex-col items-center justify-center py-20 text-center ${className}`}
    >
      {icon && (
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-6">
          {icon}
        </div>
      )}
      <h3 className="text-xl font-bold text-ink dark:text-white mb-3">
        {title}
      </h3>
      {description && (
        <p className="text-muted dark:text-slate-400 mb-8 max-w-md">
          {description}
        </p>
      )}
      {actionLabel && (
        <Button
          variant="primary"
          onClick={handleAction}
          className={actionHref ? undefined : 'w-full sm:w-auto'}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
