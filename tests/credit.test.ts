import assert from 'node:assert/strict';
import test from 'node:test';
import type { Credit, Payment } from '../types/credit.ts';
import {
  activateCredit,
  calculateInstallment,
  creditsForScope,
  filterByScope,
  getCreditStatus,
  getBusinessDaysOverdue,
  getCurpCheckDigit,
  getDaysOverdue,
  getNextPaymentNumber,
  getPartialPaymentAmount,
  getPendingAmount,
  getRegularizationAmount,
  getScheduledEndDate,
  isBusinessDay,
  isValidCurp,
  isValidPhone,
  isValidPostalCode,
  nextPaymentDate,
} from '../utils/credits/credit.ts';
import { summarizePortfolio } from '../utils/portfolio/summarizePortfolio.ts';

test('calculateInstallment rounds to cents', () => {
  assert.equal(calculateInstallment(3500, 50), 175);
  assert.equal(calculateInstallment(3000, 50) * 28, 4200);
  assert.equal(calculateInstallment(1000.1, 50), 50.01);
});

test('business days skip weekends and holidays', () => {
  assert.equal(isBusinessDay('2026-12-25', ['2026-12-25']), false);
  assert.equal(isBusinessDay('2026-12-26', []), false);
  assert.equal(isBusinessDay('2026-12-28', []), true);
  assert.equal(nextPaymentDate('2026-12-18', 7, ['2026-12-25']), '2026-12-28');
  assert.equal(nextPaymentDate('2026-12-18', 14, ['2027-01-01']), '2027-01-04');
  assert.equal(nextPaymentDate('2026-12-24', 1, ['2026-12-25']), '2026-12-28');
});

test('scope filters credits by promoter, bank or all', () => {
  const request = { id: 'MC-1', promoter: 'Ana Ruiz', bank: 'Choapas', pending: true, startDate: '2026-12-17' } as Credit;
  const otherCredit = { id: 'MC-2', promoter: 'Luis Vega', bank: 'Agua Dulce' } as Credit;
  const promoterScope = { type: 'promoter' as const, promoterName: 'Ana Ruiz' };
  const bankScope = { type: 'bank' as const, bank: 'Agua Dulce' };

  assert.deepEqual(creditsForScope([request, otherCredit], promoterScope), { active: [], requests: [request] });
  assert.deepEqual(creditsForScope([request, otherCredit], { type: 'all' }), { active: [otherCredit], requests: [request] });
  assert.deepEqual(filterByScope([request, otherCredit], bankScope), [otherCredit]);
});

test('activating a pending credit sets its first due date', () => {
  const request = { id: 'MC-1', promoter: 'Ana Ruiz', bank: 'Choapas', pending: true, startDate: '2026-12-17' } as Credit;
  const activated = activateCredit(request, '2026-12-18', 7, ['2026-12-25']);

  assert.equal(activated.dueDate, '2026-12-28');
  assert.equal(activated.startDate, '2026-12-18');
  assert.equal(activated.pending, false);
  assert.equal(activated.paymentNumber, 1);
  assert.equal(activateCredit(activated, '2026-12-18', 7, []), activated);
});

test('scheduled end dates follow every installment and skip non-business days', () => {
  const holidays = ['2026-12-25', '2027-01-01'];
  assert.equal(getScheduledEndDate({ startDate: '2026-12-18', term: 2 }, 7, holidays), '2027-01-04');
  assert.equal(getScheduledEndDate({ startDate: '2026-12-24', term: 2 }, 1, holidays), '2026-12-29');
  assert.equal(getScheduledEndDate({ startDate: '2026-12-18' }, 7, holidays), null);
  assert.equal(getScheduledEndDate({ term: 2 }, 7, holidays), null);
});

test('overdue days count calendar days and require a known due date', () => {
  const credit = { balance: 100, dueDate: '2026-12-11' } as Credit;
  assert.equal(getDaysOverdue(credit, '2026-12-14'), 3);
  assert.equal(getDaysOverdue(credit, '2026-12-11'), 0);
  assert.equal(getDaysOverdue(credit, '2026-12-10'), 0);
  assert.equal(getDaysOverdue({ ...credit, balance: 0 }, '2026-12-14'), 0);
  assert.equal(getDaysOverdue({ ...credit, dueDate: null }, '2026-12-14'), null);
});

test('payment number advances only when an installment is covered and another remains', () => {
  const credit = { balance: 900, installment: 500, remainingInstallment: 200, paymentNumber: 3 } as Credit;
  assert.equal(getNextPaymentNumber(credit, 100), 3);
  assert.equal(getNextPaymentNumber(credit, 200), 4);
  assert.equal(getNextPaymentNumber({ ...credit, balance: 200 }, 200), 3);
  assert.equal(getNextPaymentNumber({ ...credit, paymentNumber: undefined }, 200), undefined);
});

test('credit status only distinguishes healthy (Sano) from overdue (Mora)', () => {
  const today = '2026-12-11';
  assert.equal(getCreditStatus({ balance: 0, dueDate: '2026-12-10' } as Credit, today), 'healthy');
  assert.equal(getCreditStatus({ balance: 100, dueDate: '2026-12-10' } as Credit, today), 'overdue');
  assert.equal(getCreditStatus({ balance: 100, dueDate: today } as Credit, today), 'healthy');
  assert.equal(getCreditStatus({ balance: 100, dueDate: '2026-12-12' } as Credit, today), 'healthy');
  assert.equal(getCreditStatus({ balance: 500, dueDate: null, pending: true } as Credit, today), 'healthy');
});

test('regularization amount is the pending installment for Mora and zero for Sano', () => {
  const today = '2026-12-11';
  assert.equal(getRegularizationAmount({ balance: 900, installment: 500, dueDate: '2026-12-10' } as Credit, today), 500);
  assert.equal(
    getRegularizationAmount({ balance: 900, installment: 500, remainingInstallment: 200, dueDate: '2026-12-10' } as Credit, today),
    200,
  );
  assert.equal(getRegularizationAmount({ balance: 900, installment: 500, dueDate: today } as Credit, today), 0);
  assert.equal(getRegularizationAmount({ balance: 900, installment: 500, dueDate: '2026-12-12' } as Credit, today), 0);
  assert.equal(getRegularizationAmount({ balance: 0, installment: 500, dueDate: '2026-12-10' } as Credit, today), 0);
  assert.equal(
    getRegularizationAmount(
      { balance: 2000, installment: 500, remainingInstallment: 300, regularizationAmount: 1200, dueDate: '2026-12-10' } as Credit,
      today,
    ),
    1200,
  );
  assert.equal(
    getRegularizationAmount(
      { balance: 2000, installment: 500, remainingInstallment: 300, regularizationAmount: 100, dueDate: '2026-12-10' } as Credit,
      today,
    ),
    300,
  );
  assert.equal(
    getRegularizationAmount(
      { balance: 2000, installment: 500, regularizationAmount: 1200, dueDate: today } as Credit,
      today,
    ),
    0,
  );
});

test('business days overdue skip weekends and holidays', () => {
  assert.equal(getBusinessDaysOverdue('2026-12-11', '2026-12-14', []), 1);
  assert.equal(getBusinessDaysOverdue('2026-12-18', '2026-12-28', ['2026-12-25']), 5);
  assert.equal(getBusinessDaysOverdue('2026-12-14', '2026-12-14', []), 0);
  assert.equal(getBusinessDaysOverdue(null, '2026-12-14', []), 0);
});

test('partial payment sums what the client paid toward the pending installment', () => {
  const credit = { id: 'MC-1', balance: 900, paymentNumber: 4 } as Credit;
  const payments = [
    { id: 'P1', creditId: 'MC-1', installmentNumber: 3, amount: 500 },
    { id: 'P2', creditId: 'MC-1', installmentNumber: 4, amount: 300 },
    { id: 'P3', creditId: 'MC-1', installmentNumber: 4, amount: 50.25 },
    { id: 'P4', creditId: 'MC-2', installmentNumber: 4, amount: 500 },
  ] as Payment[];
  assert.equal(getPartialPaymentAmount(credit, payments), 350.25);
  assert.equal(getPartialPaymentAmount({ ...credit, balance: 0 }, payments), 0);
  assert.equal(getPartialPaymentAmount({ ...credit, paymentNumber: undefined }, payments), 0);
  assert.equal(getPartialPaymentAmount({ ...credit, pending: true }, payments), 0);
});

test('pending amount never exceeds the outstanding balance', () => {
  assert.equal(getPendingAmount({ installment: 500, balance: 300 } as Credit), 300);
  assert.equal(getPendingAmount({ installment: 500, balance: 900, remainingInstallment: 200 } as Credit), 200);
});

test('portfolio summary separates installments due now from outstanding balances and active client counts', () => {
  const credits = [
    { id: 'A', balance: 1000, installment: 100, dueDate: '2026-12-10' },
    { id: 'B', balance: 2000, installment: 200, dueDate: '2026-12-11' },
    { id: 'C', balance: 3000, installment: 300, dueDate: '2026-12-14' },
    { id: 'D', balance: 0, installment: 50, dueDate: '2026-12-10' },
  ] as Credit[];
  const summary = summarizePortfolio(credits, '2026-12-11');

  assert.equal(summary.totalBalance, 6000);
  assert.equal(summary.amountDueNow, 300);
  assert.equal(summary.dueNowCount, 2);
  assert.equal(summary.settledCredits, 1);
  assert.equal(summary.healthyBalance, 5000);
  assert.equal(summary.healthyCredits, 2);
  assert.equal(summary.overdueBalance, 1000);
  assert.equal(summary.overdueCredits, 1);
  assert.ok(Math.abs(summary.overdueShare - 100 / 600) < 1e-9);
  assert.ok(Math.abs(summary.dueTodayShare - 200 / 600) < 1e-9);
  assert.ok(Math.abs(summary.scheduledShare - 300 / 600) < 1e-9);
});

test('validators accept CURP with check digit, 10-digit phone and 5-digit postal code', () => {
  assert.equal(getCurpCheckDigit('ABCD900101HABXYZ1'), '8');
  assert.equal(getCurpCheckDigit('RUMA900314MVZZRN0'), '5');
  assert.equal(getCurpCheckDigit('too-short'), null);
  assert.equal(isValidCurp('ABCD900101HABXYZ18'), true);
  assert.equal(isValidCurp('abcd900101habxyz18'), true);
  assert.equal(isValidCurp('ABCD900101HABXYZ12'), false);
  assert.equal(isValidCurp('ABCD900101XABXYZ18'), false);
  assert.equal(isValidCurp('abc'), false);
  assert.equal(isValidPhone('9611234567'), true);
  assert.equal(isValidPhone('961123456'), false);
  assert.equal(isValidPhone('96112345678'), false);
  assert.equal(isValidPostalCode('29000'), true);
  assert.equal(isValidPostalCode('2900'), false);
  assert.equal(isValidPostalCode('123'), false);
});
