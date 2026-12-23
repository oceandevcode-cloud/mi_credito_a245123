'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildDirectorySearch,
  parseDirectoryFilters,
  type DirectoryFilters,
} from '@/utils/clients/clientDirectory';

/**
 * Keeps the client directory search and filters in the URL so they survive
 * opening a client detail and coming back. Local state drives the controls
 * immediately; the URL updates with history.replaceState.
 */
export function useClientDirectory() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlFilters = useMemo(() => parseDirectoryFilters(searchParams), [searchParams]);
  const urlSearch = buildDirectorySearch(urlFilters);

  const [filters, setFilters] = useState<DirectoryFilters>(urlFilters);
  // Last search string known to match the URL, whether written by us or read from it.
  const syncedSearchRef = useRef(urlSearch);

  // Adopt external URL changes (browser history, links back to /clients?q=...).
  useEffect(() => {
    if (urlSearch === syncedSearchRef.current) return;
    syncedSearchRef.current = urlSearch;
    setFilters(urlFilters);
  }, [urlSearch, urlFilters]);

  const update = useCallback(
    (patch: Partial<DirectoryFilters>) => {
      const next = { ...filters, ...patch };
      const search = buildDirectorySearch(next);
      syncedSearchRef.current = search;
      window.history.replaceState(null, '', `${pathname}${search}`);
      setFilters(next);
    },
    [filters, pathname],
  );

  return {
    filters,
    setQuery: useCallback((query: string) => update({ query }), [update]),
    setStatus: useCallback((status: DirectoryFilters['status']) => update({ status }), [update]),
    setAdvisor: useCallback((advisor: string) => update({ advisor }), [update]),
    setBranch: useCallback((branch: string) => update({ branch }), [update]),
    setProduct: useCallback((product: string) => update({ product }), [update]),
  };
}
