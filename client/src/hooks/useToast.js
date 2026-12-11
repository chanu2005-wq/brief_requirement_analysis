import { useCallback, useState } from 'react';

/**
 * Simple toast manager.
 * Returns [toasts, toast, dismiss] where toast({ message, type }) adds a toast.
 * Consumers should render <ToastContainer toasts={toasts} onDismiss={dismiss} />.
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback(
    ({ message, type = 'info', duration = 4000 } = {}) => {
      if (!message) return;
      const id = crypto.randomUUID?.() || Date.now().toString();
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return [toasts, toast, dismiss];
}

export default useToast;
