import type { Credit, Payment } from '../../types/credit.ts';
// Pure utils are also executed directly by `node --test`, so values use explicit relative paths.

export interface PaymentRow {
  id: string;
  credit_id: string;
  amount: number | string;
  payment_date: string;
}

/**
 * Payment rows reference the credit UUID while portfolio credits are keyed by
 * credit number, so resolve the UUID before exposing payments to the UI.
 */
export function mapPaymentRows(
  rows: PaymentRow[],
  creditNumbersById: ReadonlyMap<string, string>,
  creditsById: ReadonlyMap<string, Credit>,
): Payment[] {
  return rows.map(row => {
    const creditNumber = creditNumbersById.get(row.credit_id);
    const credit = creditNumber ? creditsById.get(creditNumber) : undefined;
    return {
      id: row.id,
      creditId: credit?.id ?? row.credit_id,
      clientName: credit?.name ?? '',
      date: row.payment_date,
      amount: Number(row.amount ?? 0),
      method: 'Efectivo' as const,
      advisor: credit?.promoter ?? null,
    };
  });
}
