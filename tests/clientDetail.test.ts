import assert from 'node:assert/strict';
import test from 'node:test';
import type { Credit, Payment } from '../types/credit.ts';
import {
  getClientCredits,
  getInstallmentProgress,
  getPaidAmount,
  getPaymentsForCredits,
  pickCurrentCredit,
  sortClientCredits,
  summarizePayments,
} from '../utils/clients/clientDetail.ts';
import { formatMediumDate } from '../utils/common/formatDate.ts';
import { formatPhone } from '../utils/common/formatPhone.ts';
import { getCreditTotal } from '../utils/credits/credit.ts';

test('credit total and paid amount derive from installment, term and balance', () => {
  assert.equal(getCreditTotal({ installment: 620, term: 10 }), 6200);
  assert.equal(getCreditTotal({ installment: 125, term: 28 }), 3500);
  assert.equal(getCreditTotal({ installment: 620 }), null);
  assert.equal(getCreditTotal({ installment: 620, term: 0 }), null);

  assert.equal(getPaidAmount({ installment: 620, term: 10, balance: 3720 }), 2480);
  assert.equal(getPaidAmount({ installment: 620, term: 10, balance: 0 }), 6200);
  assert.equal(getPaidAmount({ installment: 620, balance: 100 }), null);
});

test('installment progress counts covered, next and remaining installments', () => {
  assert.deepEqual(getInstallmentProgress({ installment: 620, term: 10, balance: 3720 }), {
    total: 10, paid: 4, remaining: 6, next: 5,
  });
  assert.deepEqual(getInstallmentProgress({ installment: 100, term: 28, balance: 1400 }), {
    total: 28, paid: 14, remaining: 14, next: 15,
  });
  // A partial payment keeps the same installment open.
  assert.deepEqual(getInstallmentProgress({ installment: 620, term: 10, balance: 3420 }), {
    total: 10, paid: 4, remaining: 6, next: 5,
  });
  assert.deepEqual(getInstallmentProgress({ installment: 620, term: 10, balance: 0 }), {
    total: 10, paid: 10, remaining: 0, next: null,
  });
  // Balance above the plan never reports negative paid installments.
  assert.deepEqual(getInstallmentProgress({ installment: 620, term: 10, balance: 9000 }), {
    total: 10, paid: 0, remaining: 10, next: 1,
  });
  assert.deepEqual(getInstallmentProgress({ installment: 620, balance: 1000 }), {
    total: 0, paid: 0, remaining: 0, next: null,
  });
});

test('client credits group by CURP first and fall back to name plus phone', () => {
  const target = {
    id: 'MC-1', name: 'Mariana Torres', phone: '9231234567', curp: 'TORG900314MDFRRN05',
  } as Credit;
  const sameCurpNewName = { id: 'MC-2', name: 'Mariana Torres Ruiz', phone: '9999999999', curp: 'torg900314mdfrrn05' } as Credit;
  const sameNameOtherCurp = { id: 'MC-3', name: 'Mariana Torres', phone: '9231234567', curp: 'MENJ880722HVZRRN08' } as Credit;
  const other = { id: 'MC-4', name: 'Jorge Méndez', phone: '9231234568', curp: 'MENJ880722HVZRRN08' } as Credit;
  const credits = [target, sameCurpNewName, sameNameOtherCurp, other];

  assert.deepEqual(getClientCredits(target, credits).map(credit => credit.id), ['MC-1', 'MC-2']);

  const withoutCurp = { id: 'A', name: 'Elena Navarro', phone: '9231234569' } as Credit;
  const samePhone = { id: 'B', name: 'Elena Navarro', phone: '9231234569' } as Credit;
  const otherPhone = { id: 'C', name: 'Elena Navarro', phone: '9231234500' } as Credit;
  const noPhone = { id: 'D', name: 'Elena Navarro' } as Credit;
  assert.deepEqual(getClientCredits(withoutCurp, [withoutCurp, samePhone, otherPhone, noPhone]).map(credit => credit.id), ['A', 'B']);
  assert.deepEqual(getClientCredits(noPhone, [noPhone], ).map(credit => credit.id), ['D']);
});

test('current credit prefers active, then pending, then settled and history keeps it first', () => {
  const settledOld = { id: 'MC-1', balance: 0, dueDate: '2025-05-01', startDate: '2025-01-01' } as Credit;
  const settledNew = { id: 'MC-2', balance: 0, dueDate: '2026-05-01', startDate: '2026-01-01' } as Credit;
  const activeOld = { id: 'MC-3', balance: 500, dueDate: '2026-12-10', startDate: '2026-10-01' } as Credit;
  const activeNew = { id: 'MC-4', balance: 300, dueDate: '2026-12-20', startDate: '2026-12-01' } as Credit;
  const pending = { id: 'MC-5', balance: 1000, pending: true, dueDate: null, startDate: '2026-12-15' } as Credit;

  assert.equal(pickCurrentCredit([settledOld, settledNew])?.id, 'MC-2');
  assert.equal(pickCurrentCredit([activeOld, activeNew, pending])?.id, 'MC-4');
  assert.equal(pickCurrentCredit([activeOld, pending])?.id, 'MC-3');
  assert.equal(pickCurrentCredit([settledOld, pending])?.id, 'MC-5');
  assert.equal(pickCurrentCredit([]), undefined);

  const sorted = sortClientCredits([settledNew, activeOld, activeNew, settledOld], 'MC-3');
  assert.deepEqual(sorted.map(credit => credit.id), ['MC-3', 'MC-4', 'MC-2', 'MC-1']);
});

test('payments for a client include every credit, newest first, and summarize totals', () => {
  const credits = [{ id: 'MC-1' }, { id: 'MC-2' }] as Credit[];
  const payments = [
    { id: 'PAY-1', creditId: 'MC-1', clientName: 'A', date: '2026-11-13', amount: 620, method: 'Efectivo' },
    { id: 'PAY-2', creditId: 'MC-9', clientName: 'B', date: '2026-12-01', amount: 999, method: 'Efectivo' },
    { id: 'PAY-3', creditId: 'MC-2', clientName: 'A', date: '2026-12-04', amount: 125, method: 'Transferencia' },
    { id: 'PAY-4', creditId: 'MC-1', clientName: 'A', date: '2026-12-04', amount: 620, method: 'Efectivo' },
  ] as Payment[];

  const visible = getPaymentsForCredits(credits, payments);
  assert.deepEqual(visible.map(payment => payment.id), ['PAY-4', 'PAY-3', 'PAY-1']);
  assert.deepEqual(summarizePayments(visible), { count: 3, total: 1365 });
  assert.deepEqual(summarizePayments([]), { count: 0, total: 0 });
});

test('display helpers format phones and medium dates', () => {
  assert.equal(formatPhone('9231234567'), '923 123 4567');
  assert.equal(formatPhone('9231234501'), '923 123 4501');
  assert.equal(formatPhone('ext. 12'), 'ext. 12');
  const medium = formatMediumDate('2026-12-11');
  assert.ok(medium.startsWith('11'));
  assert.ok(medium.endsWith('2026'));
});
