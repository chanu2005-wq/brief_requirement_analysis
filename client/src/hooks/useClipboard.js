import { useState, useCallback } from 'react';

/**
 * Clipboard hook using the browser Clipboard API.
 * Returns [copyText, copied] where copied is a boolean feedback state.
 */
export function useClipboard() {
  const [copied, setCopied] = useState(false);

  const copyText = useCallback(async (text) => {
    if (!text) {
      setCopied(false);
      return false;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      return true;
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      setCopied(false);
      return false;
    }
  }, []);

  return [copyText, copied];
}
