import type { Payment } from '../../types/credit.ts';
// Pure utils are also executed directly by `node --test`, so values use explicit relative paths.

export type PaymentTiming = 'onTime' | 'late' | 'early' | 'unknown';

export interface PaymentTimingSummary {
  /** Positive means late, 0 on time and negative means paid ahead of the due date. */
  daysLate: number | null;
  timing: PaymentTiming;
  label: string;
}

const DAY_IN_MS = 86_400_000;

export function getDaysLate(payment: Pick<Payment, 'date' | 'dueDate'>): number | null {
  if (!payment.dueDate) return null;

  const paidTime = Date.parse(`${payment.date}T00:00:00Z`);
  const dueTime = Date.parse(`${payment.dueDate}T00:00:00Z`);
  if (!Number.isFinite(paidTime) || !Number.isFinite(dueTime)) return null;

  return Math.round((paidTime - dueTime) / DAY_IN_MS);
}

export function getPaymentTiming(payment: Pick<Payment, 'date' | 'dueDate'>): PaymentTimingSummary {
  const daysLate = getDaysLate(payment);
  if (daysLate === null) return { daysLate: null, timing: 'unknown', label: 'Sin fecha' };
  if (daysLate > 0) return { daysLate, timing: 'late', label: 'Atrasado' };
  if (daysLate < 0) return { daysLate, timing: 'early', label: 'Anticipado' };
  return { daysLate: 0, timing: 'onTime', label: 'En tiempo' };
}
