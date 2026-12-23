import assert from 'node:assert/strict';
import test from 'node:test';
import type { Promoter } from '../types/credit.ts';
import {
  buildPromoterSearch,
  EMPTY_PROMOTER_FILTERS,
  filterPromoters,
  getPromoterFilterOptions,
  parsePromoterFilters,
} from '../utils/promoters/promoterDirectory.ts';

function promoter(id: string, overrides: Partial<Promoter> = {}): Promoter {
  return {
    id,
    employeeNumber: `EMP-${id.slice(-3)}`,
    name: `Ejecutivo ${id}`,
    birthDate: '1990-03-14',
    curp: 'RUMA900314MVZZRN05',
    phone: '9231234567',
    street: 'Av. Juárez 120',
    neighborhood: 'Centro',
    municipality: 'Minatitlán',
    postalCode: '96700',
    branch: 'Choapas',
    product: 'Semanal',
    ...overrides,
  };
}

const PROMOTERS = [
  promoter('PR-001', { name: 'Ana Ruiz', branch: 'Choapas', product: 'Semanal' }),
  promoter('PR-002', { name: 'Luis Vega', branch: 'Agua Dulce', product: 'Diario', phone: '9232345678', curp: 'VEGL850622HVZGRS09', municipality: 'Agua Dulce' }),
  promoter('PR-003', { name: 'Mariana Solís', branch: 'Choapas', product: 'Bisemanal', phone: '9223456789', municipality: 'Coatzacoalcos' }),
];

test('promoter filters round-trip through the URL query and drop unknown keys', () => {
  const filters = { query: 'Ana', branch: 'Choapas', product: 'Semanal' };
  const search = buildPromoterSearch(filters);
  const params = new URLSearchParams(search);

  assert.deepEqual(parsePromoterFilters(params), filters);
  assert.equal(buildPromoterSearch(EMPTY_PROMOTER_FILTERS), '');
  assert.deepEqual(parsePromoterFilters(new URLSearchParams('?otro=1')), EMPTY_PROMOTER_FILTERS);
});

test('promoter filter options list unique sorted branches and products', () => {
  assert.deepEqual(getPromoterFilterOptions(PROMOTERS), {
    branches: ['Agua Dulce', 'Choapas'],
    products: ['Bisemanal', 'Diario', 'Semanal'],
  });
  assert.deepEqual(getPromoterFilterOptions([]), { branches: [], products: [] });
});

test('filtering matches name, folio, CURP or phone and applies branch and product filters', () => {
  assert.deepEqual(filterPromoters(PROMOTERS, EMPTY_PROMOTER_FILTERS).map(item => item.id), ['PR-001', 'PR-002', 'PR-003']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: 'luis', branch: '', product: '' }).map(item => item.id), ['PR-002']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: 'PR-003', branch: '', product: '' }).map(item => item.id), ['PR-003']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: 'vegl', branch: '', product: '' }).map(item => item.id), ['PR-002']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: '9223', branch: '', product: '' }).map(item => item.id), ['PR-003']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: 'minatitlán', branch: '', product: '' }).map(item => item.id), ['PR-001']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: '', branch: 'Agua Dulce', product: '' }).map(item => item.id), ['PR-002']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: '', branch: '', product: 'Bisemanal' }).map(item => item.id), ['PR-003']);
  assert.deepEqual(filterPromoters(PROMOTERS, { query: '', branch: 'Choapas', product: 'Diario' }), []);
});
