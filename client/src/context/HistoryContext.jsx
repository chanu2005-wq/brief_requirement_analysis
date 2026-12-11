import { createContext, useContext, useCallback, useEffect, useState } from 'react';

const HistoryContext = createContext(null);

const STORAGE_KEY = 'briefready-analyses';

/**
 * MVP history layer: stores analyses in localStorage.
 * Clearly communicated to the user on the History page.
 * Backend replacement: swap these methods for fetchAnalyses / deleteAnalysis
 * from src/services/api.js once endpoints exist.
 */
export function HistoryProvider({ children }) {
  const [analyses, setAnalyses] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setAnalyses(Array.isArray(parsed) ? parsed : []);
    } catch (err) {
      console.warn('Failed to read history from localStorage:', err);
      setAnalyses([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  const save = useCallback((items) => {
    setAnalyses(items);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      console.warn('Failed to write history to localStorage:', err);
    }
  }, []);

  const addAnalysis = useCallback((analysis) => {
    const item = {
      id: analysis.id || crypto.randomUUID?.(),
      request: analysis.request,
      summary: analysis.summary || '',
      createdAt: analysis.createdAt || new Date().toISOString(),
      ...analysis,
    };
    const next = [item, ...analyses].slice(0, 200);
    save(next);
    return item;
  }, [analyses, save]);

  const removeAnalysis = useCallback((id) => {
    const next = analyses.filter((a) => a.id !== id);
    save(next);
  }, [analyses, save]);

  const getAnalysis = useCallback(
    (id) => analyses.find((a) => a.id === id),
    [analyses]
  );

  /**
   * Merge partial updates into an existing analysis and persist to localStorage.
   * Used by the Client Questions and Project Brief Editor pages so user edits
   * survive navigation and page refreshes.
   */
  const updateAnalysis = useCallback(
    (id, updates) => {
      const next = analyses.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      );
      save(next);
      return next.find((a) => a.id === id);
    },
    [analyses, save]
  );

  const value = {
    analyses,
    loaded,
    addAnalysis,
    removeAnalysis,
    getAnalysis,
    updateAnalysis,
    clearHistory: useCallback(() => save([]), [save]),
  };

  return <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>;
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used within HistoryProvider');
  return ctx;
}

export default HistoryContext;
