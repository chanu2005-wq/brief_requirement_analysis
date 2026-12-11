import React, { useState } from 'react';

/**
 * Simple, accessible tab group.
 *
 * Usage:
 * <UncontrolledTabs defaultValue="summary" onChange={(key) => console.log(key)}>
 *   <Tab value="summary">Summary</Tab>
 *   <Tab value="functional">Functional Requirements</Tab>
 *   <TabPanel value="summary">...</TabPanel>
 *   <TabPanel value="functional">...</TabPanel>
 * </UncontrolledTabs>
 */
export function UncontrolledTabs({ defaultValue, onChange, children }) {
  const [active, setActive] = useState(defaultValue);

  const tabs = [];
  const panels = [];

  const raw = Array.isArray(children) ? children : [children];
  raw.forEach((child) => {
    if (!child || !child.type) return;
    if (child.type.displayName === 'Tab') tabs.push(child);
    if (child.type.displayName === 'TabPanel') panels.push(child);
  });

  const handleTabClick = (val) => {
    setActive(val);
    onChange?.(val);
  };

  const renderedTabs = tabs.map((child) =>
    child.type.displayName === 'Tab'
      ? React.cloneElement(child, {
          active: child.props.value === active,
          onClick: () => handleTabClick(child.props.value),
        })
      : child
  );

  const renderedPanels = panels.map((child) =>
    child.type.displayName === 'TabPanel'
      ? React.cloneElement(child, { active: child.props.value === active })
      : child
  );

  return (
    <div>
      <div
        role="tablist"
        className="flex border-b border-slate-200 dark:border-slate-700"
      >
        {renderedTabs}
      </div>
      <div className="mt-4">{renderedPanels}</div>
    </div>
  );
}

export function Tab({ value, children, className = '', active, onClick }) {
  const base = 'flex items-center gap-1 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors border-b-2';
  const activeStyle = active
    ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
    : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800';
  return (
    <button
      role="tab"
      onClick={onClick}
      className={`${base} ${activeStyle} ${className}`}
    >
      {children}
    </button>
  );
}
Tab.displayName = 'Tab';

export function TabPanel({ value, children, className = '', active }) {
  if (!active) return null;
  return <div className={`mt-4 ${className}`}>{children}</div>;
}
TabPanel.displayName = 'TabPanel';

export default UncontrolledTabs;
