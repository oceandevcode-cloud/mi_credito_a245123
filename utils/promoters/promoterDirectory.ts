import type { Promoter } from '../../types/credit.ts';

/** Directory search and assignment filters, mirrored in the URL. */
export interface PromoterFilters {
  query: string;
  branch: string;
  product: string;
}

export interface PromoterFilterOptions {
  branches: string[];
  products: string[];
}

export const EMPTY_PROMOTER_FILTERS: PromoterFilters = {
  query: '',
  branch: '',
  product: '',
};

function uniqueSorted(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))))
    .sort((first, second) => first.localeCompare(second, 'es-MX'));
}

export function getPromoterFilterOptions(promoters: Promoter[]): PromoterFilterOptions {
  return {
    branches: uniqueSorted(promoters.map(promoter => promoter.branch)),
    products: uniqueSorted(promoters.map(promoter => promoter.product)),
  };
}

export function parsePromoterFilters(params: { get(name: string): string | null }): PromoterFilters {
  return {
    query: params.get('q') ?? '',
    branch: params.get('sucursal') ?? '',
    product: params.get('producto') ?? '',
  };
}

/** Returns `''` or a normalized query string (`?q=...&sucursal=...`). */
export function buildPromoterSearch(filters: PromoterFilters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.branch) params.set('sucursal', filters.branch);
  if (filters.product) params.set('producto', filters.product);

  const search = params.toString();
  return search ? `?${search}` : '';
}

/** Matches name, folio, CURP, phone or municipality and applies the assignment filters. */
export function filterPromoters(promoters: Promoter[], filters: PromoterFilters): Promoter[] {
  const query = filters.query.trim().toLowerCase();

  return promoters.filter(promoter => {
    if (filters.branch && promoter.branch !== filters.branch) return false;
    if (filters.product && promoter.product !== filters.product) return false;
    if (!query) return true;

    return [promoter.name, promoter.id, promoter.curp, promoter.phone, promoter.municipality].some(value =>
      value.toLowerCase().includes(query),
    );
  });
}
