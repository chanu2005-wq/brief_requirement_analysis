import { forwardRef } from 'react';

/**
 * Reusable button component.
 * Variants: primary, outline, ghost, danger
 * Sizes: sm, md, lg
 */
const Button = forwardRef(({ className = '', variant = 'primary', size = 'md', children, disabled, ...props }, ref) => {
  const base = 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-offset-2';

  const variants = {
    primary: 'bg-indigo text-white focus:ring-indigo hover:bg-indigo/90',
    outline:
      'border border-slate-200 dark:border-slate-700 text-ink dark:text-white bg-white dark:bg-slate-800 focus:ring-indigo hover:bg-slate-50 dark:hover:bg-slate-700',
    ghost:
      'text-muted dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:ring-indigo hover:text-ink dark:hover:text-white',
    danger:
      'bg-missing text-white focus:ring-missing hover:bg-missing/90',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      ref={ref}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;
