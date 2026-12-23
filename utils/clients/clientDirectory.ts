import type { Credit } from '../../types/credit.ts';
// Pure utils are also executed directly by `node --test`, so values use explicit relative paths.
import { CLIENT_STATUS_OPTIONS, getClientStatus, type ClientStatus } from '../../constants/clients/clientStatus.ts';
import { getClientCredits, pickCurrentCredit } from './clientDetail.ts';

/** Directory search and filters, mirrored in the URL so the detail view can restore them. */
export interface DirectoryFilters {
  query: string;
  status: ClientStatus | '';
  advisor: string;
  branch: string;
  product: string;
}

export interface DirectoryFilterOptions {
  advisors: string[];
  branches: string[];
  products: string[];
}

function uniqueSorted(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))))
    .sort((first, second) => first.localeCompare(second, 'es-MX'));
}

/** Filter choices shared by the clients table and the quick search inside a detail view. */
export function getDirectoryFilterOptions(clients: Credit[]): DirectoryFilterOptions {
  return {
    advisors: uniqueSorted(clients.map(client => client.promoter)),
    branches: uniqueSorted(clients.map(client => client.bank)),
    products: uniqueSorted(clients.map(client => client.product)),
  };
}

export const EMPTY_DIRECTORY_FILTERS: DirectoryFilters = {
  query: '',
  status: '',
  advisor: '',
  branch: '',
  product: '',
};

function normalizeStatus(value: string | null): ClientStatus | '' {
  return CLIENT_STATUS_OPTIONS.find(option => option === value) ?? '';
}

export function parseDirectoryFilters(params: { get(name: string): string | null }): DirectoryFilters {
  return {
    query: params.get('q') ?? '',
    status: normalizeStatus(params.get('estado')),
    advisor: params.get('ejecutivo') ?? '',
    branch: params.get('sucursal') ?? '',
    product: params.get('producto') ?? '',
  };
}

/** Returns `''` or a normalized query string (`?q=...&estado=...`). */
export function buildDirectorySearch(filters: DirectoryFilters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.status) params.set('estado', filters.status);
  if (filters.advisor) params.set('ejecutivo', filters.advisor);
  if (filters.branch) params.set('sucursal', filters.branch);
  if (filters.product) params.set('producto', filters.product);

  const search = params.toString();
  return search ? `?${search}` : '';
}

export function filterDirectoryClients(
  clients: Credit[],
  filters: DirectoryFilters,
  managerView: boolean,
): Credit[] {
  const query = filters.query.trim().toLowerCase();

  return clients.filter(client => {
    if (query) {
      const matchesQuery = [client.name, client.id, client.phone ?? ''].some(value =>
        value.toLowerCase().includes(query),
      );
      if (!matchesQuery) return false;
    }

    if (!managerView) return true;

    if (filters.status && getClientStatus(client) !== filters.status) return false;
    if (filters.advisor && client.promoter !== filters.advisor) return false;
    if (filters.branch && client.bank !== filters.branch) return false;
    if (filters.product && client.product !== filters.product) return false;
    return true;
  });
}

export interface ClientPeers {
  /** 0-based position of the current client in the list, or -1 when unknown. */
  position: number;
  total: number;
  previousId: string | null;
  nextId: string | null;
}

function canonicalClientId(credit: Credit, allClients: Credit[]): string {
  return pickCurrentCredit(getClientCredits(credit, allClients))?.id ?? credit.id;
}

/** Canonical ids in list order, collapsing several credits that belong to the same person. */
function uniqueClientIds(credits: Credit[], allClients: Credit[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];

  for (const credit of credits) {
    const id = canonicalClientId(credit, allClients);
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }

  return ids;
}

/**
 * Previous and next clients in the directory order (after the active search and filters).
 * When the current client is filtered out, navigation falls back to the full directory so
 * the pager never strands the user.
 */
export function getClientPeers(
  allClients: Credit[],
  visibleClients: Credit[],
  creditId: string,
): ClientPeers {
  const target = allClients.find(credit => credit.id === creditId);
  if (!target) return { position: -1, total: 0, previousId: null, nextId: null };

  const currentId = canonicalClientId(target, allClients);
  let ids = uniqueClientIds(visibleClients, allClients);
  if (!ids.includes(currentId)) ids = uniqueClientIds(allClients, allClients);

  const index = ids.indexOf(currentId);
  return {
    position: index,
    total: ids.length,
    previousId: index > 0 ? ids[index - 1] : null,
    nextId: index >= 0 && index < ids.length - 1 ? ids[index + 1] : null,
  };
}
