import type { Credit } from '@/types/credit';

export type ClientStatus = 'active' | 'pending' | 'settled';

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  active: 'Activo',
  pending: 'Pendiente',
  settled: 'Liquidado',
};

export const CLIENT_STATUS_OPTIONS: ClientStatus[] = ['active', 'pending', 'settled'];

export function getClientStatus(credit: Credit): ClientStatus {
  if (credit.pending) return 'pending';
  if (credit.balance <= 0) return 'settled';
  return 'active';
}
