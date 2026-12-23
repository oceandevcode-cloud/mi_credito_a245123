import type { DemoCatalog } from '@/types/credit';

/** Fixed "today" for the demo so screenshots and tests stay deterministic. */
export const DEMO_TODAY = '2026-12-11';

const DEMO_HOLIDAYS = ['2026-12-25', '2027-01-01'];

const DEMO_BANKS = ['Choapas', 'Agua Dulce'];

const DEMO_PRODUCTS = [
  { name: 'Diario', terms: [28], intervalDays: 1, ratesPerThousand: [50] },
  { name: 'Semanal', terms: [10, 12], intervalDays: 7, ratesPerThousand: [155, 134] },
  { name: 'Bisemanal', terms: [10, 12], intervalDays: 14, ratesPerThousand: [155] },
];

export const DEMO_CATALOG: DemoCatalog = {
  banks: DEMO_BANKS,
  holidays: DEMO_HOLIDAYS,
  products: DEMO_PRODUCTS,
};
