import assert from 'node:assert/strict';
import test from 'node:test';
import type { Credit } from '../types/credit.ts';
import {
  buildDirectorySearch,
  EMPTY_DIRECTORY_FILTERS,
  filterDirectoryClients,
  getClientPeers,
  getDirectoryFilterOptions,
  parseDirectoryFilters,
} from '../utils/clients/clientDirectory.ts';

function credit(id: string, overrides: Partial<Credit> = {}): Credit {
  return {
    id,
    name: `Cliente ${id}`,
    phone: '9231234567',
    product: 'Semanal',
    promoter: 'Ana Ruiz',
    bank: 'Choapas',
    balance: 1000,
    installment: 200,
    term: 5,
    pending: false,
    ...overrides,
  } as Credit;
}

test('directory filters round-trip through the URL query and drop invalid values', () => {
  assert.equal(buildDirectorySearch(EMPTY_DIRECTORY_FILTERS), '');

  const filters = {
    query: 'Ana María',
    status: 'active' as const,
    advisor: 'Ana Ruiz',
    branch: 'Choapas',
    product: 'Semanal',
  };
  const search = buildDirectorySearch(filters);
  assert.equal(parseDirectoryFilters(new URLSearchParams(search.slice(1))).query, 'Ana María');

  const parsed = parseDirectoryFilters(new URLSearchParams(search.slice(1)));
  assert.deepEqual(parsed, filters);
  assert.equal(buildDirectorySearch(parsed), search);

  const invalid = parseDirectoryFilters(new URLSearchParams('q=&estado=desconocido&otro=1'));
  assert.deepEqual(invalid, EMPTY_DIRECTORY_FILTERS);
});

test('directory filtering matches name, folio or phone and applies manager filters only for managers', () => {
  const clients = [
    credit('MC-1', { name: 'Mariana Torres', phone: '9231234567', bank: 'Choapas' }),
    credit('MC-2', { name: 'Jorge Méndez', phone: '9231234568', bank: 'Agua Dulce', product: 'Diario', balance: 0 }),
    credit('MC-3', { name: 'Elena Navarro', phone: '9231234569', pending: true }),
  ];

  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, query: '  jorge ' }, true).map(c => c.id),
    ['MC-2'],
  );
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, query: '4569' }, true).map(c => c.id),
    ['MC-3'],
  );
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, query: 'mc-1' }, true).map(c => c.id),
    ['MC-1'],
  );
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, status: 'settled' }, true).map(c => c.id),
    ['MC-2'],
  );
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, branch: 'Agua Dulce', product: 'Diario' }, true).map(c => c.id),
    ['MC-2'],
  );
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, branch: 'Agua Dulce', product: 'Semanal' }, true),
    [],
  );
  // Promoters only search their own scope; manager-only filters are ignored.
  assert.deepEqual(
    filterDirectoryClients(clients, { ...EMPTY_DIRECTORY_FILTERS, branch: 'Agua Dulce' }, false).map(c => c.id),
    ['MC-1', 'MC-2', 'MC-3'],
  );
});

test('directory filter options list unique sorted advisors, branches and products', () => {
  const clients = [
    credit('MC-1', { promoter: 'Zoe Ruiz', bank: 'Choapas', product: 'Semanal' }),
    credit('MC-2', { promoter: 'Ana Ruiz', bank: 'Agua Dulce', product: 'Diario' }),
    credit('MC-3', { promoter: 'Ana Ruiz', bank: 'Choapas', product: 'Semanal' }),
    credit('MC-4', { promoter: null, bank: null, product: 'Quincenal' }),
  ];

  assert.deepEqual(getDirectoryFilterOptions(clients), {
    advisors: ['Ana Ruiz', 'Zoe Ruiz'],
    branches: ['Agua Dulce', 'Choapas'],
    products: ['Diario', 'Quincenal', 'Semanal'],
  });
});

test('directory peers follow the visible order and clamp at both ends', () => {
  const clients = [credit('A'), credit('B'), credit('C')];

  assert.deepEqual(getClientPeers(clients, clients, 'A'), { position: 0, total: 3, previousId: null, nextId: 'B' });
  assert.deepEqual(getClientPeers(clients, clients, 'B'), { position: 1, total: 3, previousId: 'A', nextId: 'C' });
  assert.deepEqual(getClientPeers(clients, clients, 'C'), { position: 2, total: 3, previousId: 'B', nextId: null });
  assert.deepEqual(getClientPeers(clients, clients, 'Z'), { position: -1, total: 0, previousId: null, nextId: null });
});

test('directory peers move within filtered results and fall back when the client is filtered out', () => {
  const clients = [credit('A'), credit('B'), credit('C'), credit('D')];
  const visible = [clients[1], clients[3]];

  assert.deepEqual(getClientPeers(clients, visible, 'B'), { position: 0, total: 2, previousId: null, nextId: 'D' });
  assert.deepEqual(getClientPeers(clients, visible, 'D'), { position: 1, total: 2, previousId: 'B', nextId: null });
  assert.deepEqual(getClientPeers(clients, visible, 'A'), { position: 0, total: 4, previousId: null, nextId: 'B' });
});

test('directory peers treat several credits with the same CURP as one person', () => {
  const first = credit('MC-1', { name: 'Mariana Torres', startDate: '2025-01-10', dueDate: '2025-06-10', balance: 0, curp: 'TORG900314MDFRRN05' });
  const current = credit('MC-2', { name: 'Mariana Torres', startDate: '2026-11-06', dueDate: '2026-12-11', balance: 3720, curp: 'TORG900314MDFRRN05' });
  const other = credit('MC-3', { name: 'Jorge Méndez', curp: 'MENJ880722HVZRRN08' });
  const clients = [first, current, other];

  assert.deepEqual(getClientPeers(clients, clients, 'MC-1'), { position: 0, total: 2, previousId: null, nextId: 'MC-3' });
  assert.deepEqual(getClientPeers(clients, clients, 'MC-2'), { position: 0, total: 2, previousId: null, nextId: 'MC-3' });
  assert.deepEqual(getClientPeers(clients, clients, 'MC-3'), { position: 1, total: 2, previousId: 'MC-2', nextId: null });
});
