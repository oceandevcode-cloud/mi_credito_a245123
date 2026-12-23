import assert from 'node:assert/strict';
import test from 'node:test';
import { getDaysLate, getPaymentTiming } from '../utils/payments/movement.ts';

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
