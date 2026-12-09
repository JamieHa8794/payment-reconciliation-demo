import { describe, expect, it } from 'vitest';
import {
  reconcilePayments,
  type ValidatedReportRow,
} from './reconcilePayments';
import type { ExpectedPayment } from './data/paymentRun';

const expectedPayments: ExpectedPayment[] = [
  {
    paymentReference: 'PAY-001',
    providerName: 'Clinic A',
    expectedAmountCents: 1000,
  },
  {
    paymentReference: 'PAY-002',
    providerName: 'Clinic B',
    expectedAmountCents: 2000,
  },
  {
    paymentReference: 'PAY-003',
    providerName: 'Clinic C',
    expectedAmountCents: 3000,
  },
  {
    paymentReference: 'PAY-004',
    providerName: 'Clinic D',
    expectedAmountCents: 4000,
  },
];

const row = (
  paymentReference: string,
  reportedAmountCents: number,
): ValidatedReportRow => ({ paymentReference, reportedAmountCents });

describe('reconcilePayments', () => {
  it('preserves expected order and reports missing payments', () => {
    const results = reconcilePayments(expectedPayments, [row('PAY-003', 3000)]);
    expect(
      results.map((result) => [result.paymentReference, result.status]),
    ).toEqual([
      ['PAY-001', 'missing from report'],
      ['PAY-002', 'missing from report'],
      ['PAY-003', 'matched'],
      ['PAY-004', 'missing from report'],
    ]);
  });

  it('reports higher and lower amounts with differences in cents', () => {
    const results = reconcilePayments(expectedPayments, [
      row('PAY-001', 1000),
      row('PAY-002', 2250),
      row('PAY-003', 2750),
    ]);
    expect(results[0].status).toBe('matched');
    expect(results[1]).toMatchObject({
      status: 'reported amount higher',
      differenceCents: 250,
    });
    expect(results[2]).toMatchObject({
      status: 'reported amount lower',
      differenceCents: -250,
    });
  });

  it('preserves duplicate rows without comparing their amounts', () => {
    const duplicateRows = [row('PAY-001', 1000), row('PAY-001', 1050)];
    const [result] = reconcilePayments(expectedPayments, duplicateRows);
    expect(result).toMatchObject({
      paymentReference: 'PAY-001',
      status: 'multiple report rows',
      reportRows: duplicateRows,
    });
    expect(result.differenceCents).toBeUndefined();
  });

  it('appends unexpected references and preserves their rows', () => {
    const unexpectedRows = [row('PAY-999', 500), row('PAY-999', 600)];
    const results = reconcilePayments(expectedPayments, [
      row('PAY-002', 2000),
      ...unexpectedRows,
    ]);
    expect(results[results.length - 1]).toEqual({
      paymentReference: 'PAY-999',
      status: 'unexpected report reference',
      reportRows: unexpectedRows,
    });
  });
});
