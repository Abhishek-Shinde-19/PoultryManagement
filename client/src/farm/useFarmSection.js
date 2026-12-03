import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadFarmSection } from './loadFarmSection.js';

export function useFarmSection(api, ownerId, section, rangeDays, search = '') {
  const query = useMemo(
    () => ({ api, ownerId, section, rangeDays, search }),
    [api, ownerId, section, rangeDays, search],
  );
  const [result, setResult] = useState(null);
  const currentLoad = useRef(null);

  useEffect(() => {
    if (!query.ownerId) return;
    let controller;
    async function request() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const values = await loadFarmSection(
          query.api,
          query.section,
          query.rangeDays,
          signal,
          query.search,
        );
        if (!signal.aborted) setResult({ query, ...values });
      } catch (cause) {
        if (signal.aborted) return;
        const loadError = cause.response?.data?.error?.message || 'Could not load this page.';
        setResult((previous) => ({
          ...(previous?.query === query ? previous : {}),
          query,
          loadError,
        }));
      }
    }

    currentLoad.current = request;
    request();
    return () => {
      controller?.abort();
      currentLoad.current = null;
    };
  }, [query]);

  const reload = useCallback(() => currentLoad.current?.(), []);
  return { ...(result?.query === query ? result : {}), reload };
}
