import Papa from 'papaparse';
import type { ReportPayment } from './types';

const requiredColumns = ['run_id', 'payment_reference', 'reported_amount_usd'];

function parseAmountToCents(value: string, rowNumber: number): number {
  const match = value.trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) {
    throw new Error(
      `Row ${rowNumber}: reported_amount_usd must be a USD amount with no more than two decimal places.`,
    );
  }
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export function parseReport(
  csv: string,
  expectedRunId: string,
): ReportPayment[] {
  const parsed = Papa.parse<string[]>(csv, { skipEmptyLines: true });
  if (parsed.errors.length > 0) {
    throw new Error(`Could not parse the CSV: ${parsed.errors[0].message}.`);
  }

  const [headerRow, ...dataRows] = parsed.data;
  const missingColumns = requiredColumns.filter(
    (column) => !headerRow?.includes(column),
  );
  if (missingColumns.length > 0) {
    throw new Error(
      `Missing required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}.`,
    );
  }
  if (dataRows.length === 0) {
    throw new Error('The report must contain at least one data row.');
  }

  const columnIndex = Object.fromEntries(
    headerRow.map((column, index) => [column, index]),
  );
  return dataRows.map((row, index) => {
    const rowNumber = index + 2;
    const runId = row[columnIndex.run_id]?.trim();
    const paymentReference = row[columnIndex.payment_reference]?.trim();
    if (runId !== expectedRunId) {
      throw new Error(`Row ${rowNumber}: run_id must match ${expectedRunId}.`);
    }
    if (!paymentReference) {
      throw new Error(`Row ${rowNumber}: payment_reference cannot be empty.`);
    }
    return {
      paymentReference,
      reportedAmountCents: parseAmountToCents(
        row[columnIndex.reported_amount_usd] ?? '',
        rowNumber,
      ),
    };
  });
}
