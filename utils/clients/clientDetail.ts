import type { Credit, Payment } from '../../types/credit.ts';
// Pure utils are also executed directly by `node --test`, so values use explicit relative paths.
import { getCreditTotal } from '../credits/credit.ts';

export interface InstallmentProgress {
  total: number;
  paid: number;
  remaining: number;
  /** 1-based number of the installment due next; null when nothing is pending. */
  next: number | null;
}

export function getInstallmentProgress(
  credit: Pick<Credit, 'balance' | 'installment' | 'term'>,
): InstallmentProgress {
  const total = credit.term && credit.term > 0 ? credit.term : 0;
  if (total === 0 || credit.installment <= 0) {
    return { total, paid: 0, remaining: 0, next: total > 0 ? 1 : null };
  }

  if (credit.balance <= 0) {
    return { total, paid: total, remaining: 0, next: null };
  }

  const balanceCents = Math.round(credit.balance * 100);
  const installmentCents = Math.round(credit.installment * 100);
  const remaining = Math.min(total, Math.ceil(balanceCents / installmentCents));
  const paid = total - remaining;
  return { total, paid, remaining, next: paid + 1 };
}

/** Paid amount so far (total minus outstanding balance); null when the term is unknown. */
export function getPaidAmount(credit: Pick<Credit, 'balance' | 'installment' | 'term'>): number | null {
  const total = getCreditTotal(credit);
  if (total === null) return null;
  return Math.round(Math.max(0, total - credit.balance) * 100) / 100;
}

function normalizeCurp(value: string | undefined): string {
  return value?.trim().toUpperCase() ?? '';
}

/**
 * Credits that belong to the same person. CURP is the strongest key; when a
 * credit has no CURP or the candidate has none, name + phone are used instead.
 */
export function getClientCredits(credit: Credit, credits: Credit[]): Credit[] {
  const curp = normalizeCurp(credit.curp);
  const phone = credit.phone?.trim() ?? '';

  return credits.filter(candidate => {
    if (candidate.id === credit.id) return true;
    const candidateCurp = normalizeCurp(candidate.curp);
    if (curp && candidateCurp) return curp === candidateCurp;
    return phone !== '' && candidate.name === credit.name && candidate.phone?.trim() === phone;
  });
}

function byMostRecent(first: Credit, second: Credit): number {
  return (second.startDate ?? '').localeCompare(first.startDate ?? '') || second.id.localeCompare(first.id);
}

/** The credit to show as "actual": newest active, then newest pending, then newest settled. */
export function pickCurrentCredit(credits: Credit[]): Credit | undefined {
  const active = credits.filter(credit => !credit.pending && credit.balance > 0).sort(byMostRecent);
  if (active.length > 0) return active[0];

  const pending = credits.filter(credit => credit.pending).sort(byMostRecent);
  if (pending.length > 0) return pending[0];

  return [...credits].sort(byMostRecent)[0];
}

/** Orders the credit history with the current credit first and the rest newest first. */
export function sortClientCredits(credits: Credit[], currentId: string | undefined): Credit[] {
  return [...credits].sort((first, second) => {
    if (first.id === currentId) return -1;
    if (second.id === currentId) return 1;
    return byMostRecent(first, second);
  });
}

export function getPaymentsForCredits(credits: Credit[], payments: Payment[]): Payment[] {
  const creditIds = new Set(credits.map(credit => credit.id));
  return payments
    .filter(payment => creditIds.has(payment.creditId))
    .sort((first, second) => second.date.localeCompare(first.date) || second.id.localeCompare(first.id));
}

export function summarizePayments(payments: Payment[]): { count: number; total: number } {
  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);
  return { count: payments.length, total: Math.round(total * 100) / 100 };
}
