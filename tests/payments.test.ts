import assert from 'node:assert/strict';
import test from 'node:test';
import type { Credit } from '../types/credit.ts';
import { getDaysLate, getPaymentTiming } from '../utils/payments/movement.ts';
import { mapPaymentRows } from '../utils/payments/paymentRows.ts';

test('payment timing measures days late against the installment due date', () => {
  assert.deepEqual(getPaymentTiming({ date: '2026-12-11', dueDate: '2026-12-11' }), {
    daysLate: 0,
    timing: 'onTime',
    label: 'En tiempo',
  });

  assert.deepEqual(getPaymentTiming({ date: '2026-12-14', dueDate: '2026-12-11' }), {
    daysLate: 3,
    timing: 'late',
    label: 'Atrasado',
  });

  assert.deepEqual(getPaymentTiming({ date: '2026-12-09', dueDate: '2026-12-11' }), {
    daysLate: -2,
    timing: 'early',
    label: 'Anticipado',
  });

  assert.equal(getDaysLate({ date: '2027-01-04', dueDate: '2026-12-31' }), 4);
  assert.equal(getDaysLate({ date: '2026-12-11' }), null);
  assert.deepEqual(getPaymentTiming({ date: '2026-12-11' }), {
    daysLate: null,
    timing: 'unknown',
    label: 'Sin fecha',
  });
});

test('payment rows map credit UUIDs to portfolio credit numbers', () => {
  const credit = {
    id: 'MC000001',
    name: 'Susana Estrada',
    promoter: 'Ana López',
    bank: 'Choapas',
    product: 'Quincenal',
    principal: 2400,
    installment: 300,
    balance: 900,
    dueDate: '2027-01-07',
  } as Credit;
  const creditsById = new Map([[credit.id, credit]]);
  const creditNumbersById = new Map([['credit-uuid', credit.id]]);

  assert.deepEqual(
    mapPaymentRows(
      [
        { id: 'payment-1', credit_id: 'credit-uuid', amount: '300.00', payment_date: '2026-12-29' },
        { id: 'payment-2', credit_id: 'missing-uuid', amount: 150, payment_date: '2026-12-28' },
      ],
      creditNumbersById,
      creditsById,
    ),
    [
      {
        id: 'payment-1',
        creditId: 'MC000001',
        clientName: 'Susana Estrada',
        date: '2026-12-29',
        amount: 300,
        method: 'Efectivo',
        advisor: 'Ana López',
      },
      {
        id: 'payment-2',
        creditId: 'missing-uuid',
        clientName: '',
        date: '2026-12-28',
        amount: 150,
        method: 'Efectivo',
        advisor: null,
      },
    ],
  );
});
