import type { Credit, CreditStatus, Payment } from '@/types/credit';
import type { RoleScope } from '@/types/roles';

export function isBusinessDay(date: string, holidays: string[]): boolean {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return weekday >= 1 && weekday <= 5 && !holidays.includes(date);
}

export function calculateInstallment(principal: number, ratePerThousand: number): number {
  return Math.round((Math.round(principal * 100) * ratePerThousand) / 1000) / 100;
}

export function nextPaymentDate(date: string, intervalDays: number, holidays: string[]): string {
  const nextDate = new Date(`${date}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + intervalDays);

  while (!isBusinessDay(nextDate.toISOString().slice(0, 10), holidays)) {
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  }

  return nextDate.toISOString().slice(0, 10);
}

export function getScheduledEndDate(
  credit: Pick<Credit, 'startDate' | 'term'>,
  intervalDays: number | undefined,
  holidays: string[],
): string | null {
  const { startDate, term } = credit;
  if (!startDate || !Number.isFinite(Date.parse(`${startDate}T00:00:00Z`))) return null;
  if (!term || !Number.isInteger(term) || term < 1 || !intervalDays || !Number.isInteger(intervalDays) || intervalDays < 1) {
    return null;
  }

  let paymentDate = startDate;
  for (let index = 0; index < term; index += 1) {
    paymentDate = nextPaymentDate(paymentDate, intervalDays, holidays);
  }
  return paymentDate;
}

export function getCreditTotal(credit: Pick<Credit, 'installment' | 'term'>): number | null {
  if (!credit.term || !Number.isInteger(credit.term) || credit.term < 1) return null;
  return Math.round(credit.installment * credit.term * 100) / 100;
}

export function getCreditStatus(credit: Credit, today: string): CreditStatus {
  if (credit.statusCode === 'settled') return 'settled';
  if (credit.pending || !credit.balance) return 'healthy';
  if (!credit.dueDate || credit.dueDate < today) return 'overdue';
  return 'healthy';
}

/**
 * Amount needed to get out of mora; zero while the credit is healthy.
 * Overdue credits include every unpaid installment due to date when the
 * portfolio view provides it, never less than the pending installment.
 */
export function getRegularizationAmount(credit: Credit, today: string): number {
  if (getCreditStatus(credit, today) !== 'overdue') return 0;
  return Math.max(credit.regularizationAmount ?? 0, getPendingAmount(credit));
}

/**
 * Amount the client has already paid toward the installment still pending.
 * A positive value is a partial payment (incomplete installment or abono while overdue).
 */
export function getPartialPaymentAmount(
  credit: Pick<Credit, 'id' | 'balance' | 'paymentNumber' | 'pending'>,
  payments: Payment[],
): number {
  if (credit.pending || credit.balance <= 0 || credit.paymentNumber === undefined) return 0;

  const paid = payments.reduce(
    (total, payment) =>
      payment.creditId === credit.id && payment.installmentNumber === credit.paymentNumber
        ? total + payment.amount
        : total,
    0,
  );
  return Math.round(paid * 100) / 100;
}

export function getPendingAmount(credit: Credit): number {
  return Math.min(credit.remainingInstallment ?? credit.installment, credit.balance);
}

export function getDaysOverdue(credit: Credit, today: string): number | null {
  if (credit.balance <= 0) return 0;
  if (!credit.dueDate) return null;

  const dueTime = Date.parse(`${credit.dueDate}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  return Math.max(0, (todayTime - dueTime) / 86_400_000);
}

export function getBusinessDaysOverdue(
  dueDate: string | null,
  today: string,
  holidays: string[],
): number {
  if (!dueDate || dueDate >= today) return 0;

  const current = new Date(`${dueDate}T00:00:00Z`);
  const end = new Date(`${today}T00:00:00Z`);
  let businessDays = 0;

  current.setUTCDate(current.getUTCDate() + 1);
  while (current <= end) {
    const date = current.toISOString().slice(0, 10);
    if (isBusinessDay(date, holidays)) businessDays += 1;
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return businessDays;
}

export function getNextPaymentNumber(credit: Credit, amount: number): number | undefined {
  if (credit.paymentNumber === undefined || amount !== getPendingAmount(credit) || amount >= credit.balance) {
    return credit.paymentNumber;
  }

  return credit.paymentNumber + 1;
}

function matchesScope(item: Pick<Credit, 'promoter' | 'bank'>, scope: RoleScope): boolean {
  if (scope.type === 'all') return true;
  if (scope.type === 'promoter') return item.promoter === scope.promoterName;
  if (scope.type === 'bank') return item.bank === scope.bank;
  return false;
}

export function filterByScope<T extends Pick<Credit, 'promoter' | 'bank'>>(items: T[], scope: RoleScope): T[] {
  return items.filter(item => matchesScope(item, scope));
}

export function creditsForScope(
  credits: Credit[],
  scope: RoleScope,
): { active: Credit[]; requests: Credit[] } {
  const visibleCredits = filterByScope(credits, scope);
  return {
    active: visibleCredits.filter(credit => !credit.pending),
    requests: visibleCredits.filter(credit => credit.pending),
  };
}

export function activateCredit(
  credit: Credit,
  today: string,
  intervalDays: number,
  holidays: string[],
): Credit {
  if (!credit.pending) return credit;

  const requestedStartDate = credit.startDate ?? today;
  const startDate = requestedStartDate < today ? today : requestedStartDate;

  return {
    ...credit,
    pending: false,
    startDate,
    dueDate: nextPaymentDate(startDate, intervalDays, holidays),
    paymentNumber: 1,
  };
}

export function normalizeCurp(value: string): string {
  return value.trim().toUpperCase();
}

const CURP_ALPHABET = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
export const CURP_PATTERN = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;

/** Official CURP check digit computed from the first 17 characters. */
export function getCurpCheckDigit(value: string): string | null {
  const curp = normalizeCurp(value);
  if (curp.length !== 17) return null;

  let sum = 0;
  for (let index = 0; index < 17; index += 1) {
    const alphabetIndex = CURP_ALPHABET.indexOf(curp[index]);
    if (alphabetIndex < 0) return null;
    sum += (18 - index) * alphabetIndex;
  }

  return String((10 - (sum % 10)) % 10);
}

export function isValidCurp(value: string): boolean {
  const curp = normalizeCurp(value);
  if (!CURP_PATTERN.test(curp)) return false;
  return getCurpCheckDigit(curp.slice(0, 17)) === curp[17];
}

export function isValidPhone(value: string): boolean {
  return /^\d{10}$/.test(value.trim());
}

export function isValidPostalCode(value: string): boolean {
  return /^\d{5}$/.test(value.trim());
}
