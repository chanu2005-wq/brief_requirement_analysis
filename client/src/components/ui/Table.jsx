import { forwardRef } from 'react';

/**
 * Simple data table with consistent styling.
 * Renders <table> with thead/tbody children.
 */
const Table = forwardRef(({ className = '', children, ...props }, ref) => {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table
        ref={ref}
        className="w-full text-sm text-left border-collapse"
        {...props}
      >
        {children}
      </table>
    </div>
  );
});

Table.displayName = 'Table';
export default Table;

export function TableHeader({ className = '', children }) {
  return (
    <thead>
      <tr className={`border-b border-slate-200 dark:border-slate-700 ${className}`}>
        {children}
      </tr>
    </thead>
  );
}

export function TableRow({ className = '', children, ...props }) {
  return (
    <tr
      className={`border-b border-slate-100 dark:border-slate-700 ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({ className = '', children, ...props }) {
  return (
    <th
      className={`px-4 py-3 font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 ${className}`}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({ className = '', children, ...props }) {
  return (
    <td
      className={`px-4 py-3 text-slate-700 dark:text-slate-200 ${className}`}
      {...props}
    >
      {children}
    </td>
  );
}
