import type { ExpectedPayment } from './data/paymentRun';

export type ValidatedReportRow = {
  paymentReference: string;
  reportedAmountCents: number;
};

export type ReconciliationStatus =
  | 'missing from report'
  | 'matched'
  | 'reported amount higher'
  | 'reported amount lower'
  | 'multiple report rows'
  | 'unexpected report reference';

export type ReconciliationResult = {
  paymentReference: string;
  status: ReconciliationStatus;
  expectedPayment?: ExpectedPayment;
  reportRows: ValidatedReportRow[];
  differenceCents?: number;
};

export function reconcilePayments(
  expectedPayments: ExpectedPayment[],
  reportRows: ValidatedReportRow[],
): ReconciliationResult[] {
  const rowsByReference = new Map<string, ValidatedReportRow[]>();

  for (const row of reportRows) {
    const rows = rowsByReference.get(row.paymentReference) ?? [];
    rows.push(row);
    rowsByReference.set(row.paymentReference, rows);
  }

  const results: ReconciliationResult[] = expectedPayments.map(
    (expectedPayment) => {
      const associatedRows =
        rowsByReference.get(expectedPayment.paymentReference) ?? [];

      if (associatedRows.length === 0) {
        return {
          paymentReference: expectedPayment.paymentReference,
          status: 'missing from report' as const,
          expectedPayment,
          reportRows: [],
        };
      }

      if (associatedRows.length > 1) {
        return {
          paymentReference: expectedPayment.paymentReference,
          status: 'multiple report rows' as const,
          expectedPayment,
          reportRows: associatedRows,
        };
      }

      const differenceCents =
        associatedRows[0].reportedAmountCents -
        expectedPayment.expectedAmountCents;
      return {
        paymentReference: expectedPayment.paymentReference,
        status:
          differenceCents === 0
            ? ('matched' as const)
            : differenceCents > 0
              ? ('reported amount higher' as const)
              : ('reported amount lower' as const),
        expectedPayment,
        reportRows: associatedRows,
        ...(differenceCents === 0 ? {} : { differenceCents }),
      };
    },
  );

  const expectedReferences = new Set(
    expectedPayments.map((payment) => payment.paymentReference),
  );
  for (const [paymentReference, associatedRows] of rowsByReference) {
    if (!expectedReferences.has(paymentReference)) {
      results.push({
        paymentReference,
        status: 'unexpected report reference',
        reportRows: associatedRows,
      });
    }
  }

  return results;
}
