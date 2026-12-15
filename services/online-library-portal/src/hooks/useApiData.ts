import { useCallback, useEffect, useRef, useState } from 'react';

export type DataStatus = 'loading' | 'error' | 'empty' | 'data';

export function useApiData<T>(load: () => Promise<T>, emptyCheck: (value: T) => boolean) {
  const [value, setValue] = useState<T | null>(null);
  const [status, setStatus] = useState<DataStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  const emptyCheckRef = useRef(emptyCheck);
  loadRef.current = load;
  emptyCheckRef.current = emptyCheck;

  const run = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const next = await loadRef.current();
      if (next === null) {
        setValue(null);
        setStatus('empty');
      } else if (emptyCheckRef.current(next)) {
        setValue(next);
        setStatus('empty');
      } else {
        setValue(next);
        setStatus('data');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The library service is temporarily unavailable.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void run();
  }, [run]);

  useEffect(() => {
    window.addEventListener('preview-state-change', run);
    return () => window.removeEventListener('preview-state-change', run);
  }, [run]);

  return { value, status, error, retry: run };
}
