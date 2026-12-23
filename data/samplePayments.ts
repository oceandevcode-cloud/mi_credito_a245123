import { DEMO_CATALOG } from '@/data/demoData';
import { SAMPLE_CREDITS } from '@/data/sampleCredits';
import type { Payment, PaymentMethod } from '@/types/credit';
import { isBusinessDay, nextPaymentDate } from '@/utils/credits/credit';

type PaymentSeed = Omit<Payment, 'id'>;

function previousBusinessDay(date: string, holidays: string[]): string {
  const previous = new Date(`${date}T00:00:00Z`);
  do {
    previous.setUTCDate(previous.getUTCDate() - 1);
  } while (!isBusinessDay(previous.toISOString().slice(0, 10), holidays));
  return previous.toISOString().slice(0, 10);
}

/**
 * Deterministic demo mix: every third payment is late, the next one is
 * paid early and the rest are on time, so all timing badges are visible.
 */
function getSamplePaymentDate(dueDate: string, index: number): string {
  if (index % 3 === 2) return nextPaymentDate(dueDate, 1, DEMO_CATALOG.holidays);
  if (index % 3 === 1) return previousBusinessDay(dueDate, DEMO_CATALOG.holidays);
  return dueDate;
}

/**
 * Rebuilds the installments each demo client has already covered from the
 * credit's `paymentNumber`, so the seeded history matches the shown balance.
 */
function buildSamplePayments(): Payment[] {
  const payments: PaymentSeed[] = [];

  for (const credit of SAMPLE_CREDITS) {
    if (credit.pending || !credit.startDate) continue;

    const intervalDays = DEMO_CATALOG.products.find(product => product.name === credit.product)?.intervalDays;
    const totalInstallments = credit.term ?? 0;
    const isSettled = credit.balance <= 0;
    const paidInstallments = isSettled ? totalInstallments : Math.max(0, (credit.paymentNumber ?? 1) - 1);
    if (!intervalDays || paidInstallments < 1) continue;

    let date = credit.startDate;
    for (let index = 0; index < paidInstallments; index += 1) {
      date = nextPaymentDate(date, intervalDays, DEMO_CATALOG.holidays);
      const method: PaymentMethod = index % 5 === 3 ? 'Transferencia' : 'Efectivo';
      payments.push({
        creditId: credit.id,
        clientName: credit.name,
        date: getSamplePaymentDate(date, index),
        dueDate: date,
        installmentNumber: index + 1,
        advisor: credit.promoter,
        amount: credit.installment,
        method,
      });
    }
  }

  return payments
    .sort((first, second) => first.date.localeCompare(second.date) || first.creditId.localeCompare(second.creditId))
    .map((payment, index) => ({ ...payment, id: `PAY-${String(index + 1).padStart(3, '0')}` }))
    .reverse();
}

export const SAMPLE_PAYMENTS: Payment[] = buildSamplePayments();
