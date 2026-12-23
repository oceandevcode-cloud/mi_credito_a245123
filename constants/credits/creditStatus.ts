import type { CreditStatus } from '@/types/credit';

export const STATUS_LABELS: Record<CreditStatus, string> = {
  healthy: 'Sano',
  overdue: 'Mora',
};

export const STATUS_OPTIONS: CreditStatus[] = ['healthy', 'overdue'];
