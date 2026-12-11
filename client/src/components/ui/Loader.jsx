/**
 * Reusable spinner / loader.
 * Sizes: sm, md, lg. Variant: dots or ring.
 */
export default function Loader({
  size = 'md',
  variant = 'ring',
  className = '',
  message,
}) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 ${className}`}
    >
      {variant === 'ring' ? (
        <div
          className={`rounded-full border-2 border-slate-200 dark:border-slate-600 border-t-indigo-600 dark:border-t-indigo-400 animate-spin ${sizes[size]}`}
          role="status"
          aria-label="Loading"
        />
      ) : (
        <div
          className={`flex gap-1 ${sizes[size] === 'w-12 h-12' ? 'gap-2' : ''}`}
          role="status"
          aria-label="Loading"
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce ${
                i === 1 ? 'delay-75' : i === 2 ? 'delay-150' : ''
              }`}
            />
          ))}
        </div>
      )}
      {message && (
        <p className="text-sm text-muted dark:text-slate-400">{message}</p>
      )}
    </div>
  );
}
