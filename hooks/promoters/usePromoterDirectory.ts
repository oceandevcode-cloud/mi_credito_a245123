'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPromoterSearch,
  parsePromoterFilters,
  type PromoterFilters,
} from '@/utils/promoters/promoterDirectory';

/**
 * Keeps the executives directory search and filters in the URL, mirroring the
 * clients directory hook so state survives navigation.
 */
export function usePromoterDirectory() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlFilters = useMemo(() => parsePromoterFilters(searchParams), [searchParams]);
  const urlSearch = buildPromoterSearch(urlFilters);

  const [filters, setFilters] = useState<PromoterFilters>(urlFilters);
  const syncedSearchRef = useRef(urlSearch);

  useEffect(() => {
    if (urlSearch === syncedSearchRef.current) return;
    syncedSearchRef.current = urlSearch;
    setFilters(urlFilters);
  }, [urlSearch, urlFilters]);

  const update = useCallback(
    (patch: Partial<PromoterFilters>) => {
      const next = { ...filters, ...patch };
      const search = buildPromoterSearch(next);
      syncedSearchRef.current = search;
      window.history.replaceState(null, '', `${pathname}${search}`);
      setFilters(next);
    },
    [filters, pathname],
  );

  return {
    filters,
    setQuery: useCallback((query: string) => update({ query }), [update]),
    setBranch: useCallback((branch: string) => update({ branch }), [update]),
    setProduct: useCallback((product: string) => update({ product }), [update]),
  };
}
