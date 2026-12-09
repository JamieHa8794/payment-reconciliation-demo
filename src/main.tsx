import { ChangeEvent, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Papa from 'papaparse';
import './index.css';
import { paymentRun } from './data/paymentRun';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

type ReportPayment = {
  paymentReference: string;
  reportedAmountCents: number;
};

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

function App() {
  const [report, setReport] = useState<ReportPayment[]>([]);
  const [error, setError] = useState('');

  const handleReportChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setReport([]);
    setError('');

    if (!file) return;

    try {
      const csv = await file.text();
      const parsed = Papa.parse<string[]>(csv, { skipEmptyLines: true });

      if (parsed.errors.length > 0) {
        throw new Error(
          `Could not parse the CSV: ${parsed.errors[0].message}.`,
        );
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
      const parsedReport = dataRows.map((row, index) => {
        const rowNumber = index + 2;
        const runId = row[columnIndex.run_id]?.trim();
        const paymentReference = row[columnIndex.payment_reference]?.trim();

        if (runId !== paymentRun.runId) {
          throw new Error(
            `Row ${rowNumber}: run_id must match ${paymentRun.runId}.`,
          );
        }

        if (!paymentReference) {
          throw new Error(
            `Row ${rowNumber}: payment_reference cannot be empty.`,
          );
        }

        return {
          paymentReference,
          reportedAmountCents: parseAmountToCents(
            row[columnIndex.reported_amount_usd] ?? '',
            rowNumber,
          ),
        };
      });

      setReport(parsedReport);
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : 'The report could not be read.',
      );
    }
  };

  return (
    <main>
      <h1>Payment Reconciliation</h1>
      <p>Payment run {paymentRun.runId}</p>
      <p>{report.length > 0 ? 'Ready to compare' : 'Awaiting report'}</p>

      <section aria-labelledby="processor-report-heading">
        <h2 id="processor-report-heading">Processor report</h2>
        <label htmlFor="report-csv">Choose report CSV</label>
        <input
          id="report-csv"
          type="file"
          accept=".csv"
          onChange={handleReportChange}
        />
        <a href="/samples/run-001-matched.csv" download>
          Download sample CSV
        </a>
        {error && <p role="alert">{error}</p>}
        {report.length > 0 && (
          <>
            <table>
              <caption>Report preview</caption>
              <thead>
                <tr>
                  <th scope="col">Payment reference</th>
                  <th scope="col" className="amount">
                    Reported amount (USD)
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.map((payment, index) => (
                  <tr key={`${payment.paymentReference}-${index}`}>
                    <td>{payment.paymentReference}</td>
                    <td className="amount">
                      {currencyFormatter.format(
                        payment.reportedAmountCents / 100,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <table>
        <caption>Expected payments</caption>
        <thead>
          <tr>
            <th scope="col">Payment reference</th>
            <th scope="col">Provider</th>
            <th scope="col" className="amount">
              Expected amount (USD)
            </th>
          </tr>
        </thead>
        <tbody>
          {paymentRun.expectedPayments.map((payment) => (
            <tr key={payment.paymentReference}>
              <td>{payment.paymentReference}</td>
              <td>{payment.providerName}</td>
              <td className="amount">
                {currencyFormatter.format(payment.expectedAmountCents / 100)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
