'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { STATUS_OPTIONS } from '@/constants/credits/creditStatus';
import type { CreditStatusFilter } from '@/types/credit';

function parseStatus(value: string | null): CreditStatusFilter {
  return STATUS_OPTIONS.find(status => status === value) ?? '';
}

type FilterParam = 'q' | 'estado' | 'asesor' | 'sucursal';

function writeFilter(pathname: string, param: FilterParam, value: string) {
  const nextParams = new URLSearchParams(window.location.search);
  if (value) nextParams.set(param, value);
  else nextParams.delete(param);

  const queryString = nextParams.toString();
  const query = queryString ? `?${queryString}` : '';
  window.history.replaceState(null, '', `${pathname}${query}${window.location.hash}`);
}

/**
 * Keeps the portfolio filters in the URL.
 * The search input is controlled locally so fast typing never waits on the
 * router, while the URL is updated synchronously with history.replaceState.
 */
export function usePortfolioFilters() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const statusFilter = parseStatus(searchParams.get('estado'));
  const advisorFilter = searchParams.get('asesor') ?? '';
  const branchFilter = searchParams.get('sucursal') ?? '';

  const [searchQuery, setSearchQueryState] = useState(urlQuery);
  const searchQueryRef = useRef(urlQuery);
  // Values written by this hook can arrive later from the router; they are not external changes.
  const writtenQueriesRef = useRef(new Set<string>());

  useEffect(() => {
    if (urlQuery === searchQueryRef.current) return;
    if (writtenQueriesRef.current.has(urlQuery)) return;

    writtenQueriesRef.current.clear();
    searchQueryRef.current = urlQuery;
    setSearchQueryState(urlQuery);
  }, [urlQuery]);

  const setSearchQuery = useCallback(
    (value: string) => {
      writtenQueriesRef.current.add(value);
      searchQueryRef.current = value;
      setSearchQueryState(value);
      writeFilter(pathname, 'q', value);
    },
    [pathname],
  );

  const setStatusFilter = useCallback(
    (value: CreditStatusFilter) => writeFilter(pathname, 'estado', value),
    [pathname],
  );

  return {
    searchQuery,
    statusFilter,
    advisorFilter,
    branchFilter,
    setSearchQuery,
    setStatusFilter,
    setAdvisorFilter: (value: string) => writeFilter(pathname, 'asesor', value),
    setBranchFilter: (value: string) => writeFilter(pathname, 'sucursal', value),
  };
}
