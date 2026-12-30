import type { CreditStatus, CreditStatusFilter } from '@/types/credit';

export const STATUS_LABELS: Record<CreditStatus, string> = {
  healthy: 'Sano',
  overdue: 'Mora',
  settled: 'Liquidado',
};

export const STATUS_OPTIONS: CreditStatusFilter[] = ['healthy', 'overdue'];
