import {
  ChangeEvent,
  StrictMode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import Papa from 'papaparse';
import './index.css';
import { paymentRun } from './data/paymentRun';
import {
  reconcilePayments,
  type ReconciliationResult,
} from './reconcilePayments';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

type ReportPayment = {
  paymentReference: string;
  reportedAmountCents: number;
};

type UploadedReport = {
  id: string;
  filename: string;
  uploadedAt: Date;
  rows: ReportPayment[];
  comparison: ReconciliationResult[];
};

type ReportReviewRequest = {
  uploadId: string;
  paymentReferences: string[];
};

type PaymentReviewRequest = {
  uploadId: string;
  paymentReference: string;
  status: ReconciliationResult['status'];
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

function formatDifference(cents: number | undefined): string {
  if (cents === undefined || cents === 0) return '—';
  const sign = cents > 0 ? '+' : '-';
  return `${sign}${currencyFormatter.format(Math.abs(cents) / 100)}`;
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [comparison, setComparison] = useState<ReconciliationResult[]>([]);
  const [comparisonFilename, setComparisonFilename] = useState('');
  const [comparisonUploadId, setComparisonUploadId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploads, setUploads] = useState<UploadedReport[]>([]);
  const [selectedUpload, setSelectedUpload] = useState<UploadedReport | null>(null);
  const [reviewRequests, setReviewRequests] = useState<ReportReviewRequest[]>([]);
  const [paymentReviewRequests, setPaymentReviewRequests] = useState<PaymentReviewRequest[]>([]);
  const openedByButton = useRef<HTMLButtonElement | null>(null);

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setSelectedFile(file ?? null);
    setError('');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setError('');

    try {
      const csv = await selectedFile.text();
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

      const uploadedComparison = reconcilePayments(
        paymentRun.expectedPayments,
        parsedReport,
      );
      const successfulUpload: UploadedReport = {
        id: crypto.randomUUID(),
        filename: selectedFile.name,
        uploadedAt: new Date(),
        rows: parsedReport,
        comparison: uploadedComparison,
      };

      setUploads((currentUploads) => [...currentUploads, successfulUpload]);
      setComparison(uploadedComparison);
      setComparisonFilename(selectedFile.name);
      setComparisonUploadId(successfulUpload.id);
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : 'The report could not be read.',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const closeReportModal = () => {
    setSelectedUpload(null);
    openedByButton.current?.focus();
  };

  const requestReportReview = (upload: UploadedReport) => {
    const paymentReferences = upload.comparison
      .filter((result) => result.status === 'unexpected report reference')
      .map((result) => result.paymentReference);

    setReviewRequests((requests) => [
      ...requests,
      { uploadId: upload.id, paymentReferences },
    ]);
  };

  const requestPaymentReview = (result: ReconciliationResult) => {
    setPaymentReviewRequests((requests) => [
      ...requests,
      {
        uploadId: comparisonUploadId,
        paymentReference: result.paymentReference,
        status: result.status,
      },
    ]);
  };

  useEffect(() => {
    if (!selectedUpload) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeReportModal();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedUpload]);

  return (
    <main>
      <h1>Payment Reconciliation</h1>
      <p>Payment run {paymentRun.runId}</p>
      <p>{comparison.length > 0 ? 'Comparison complete' : 'Awaiting report'}</p>

      <section aria-labelledby="processor-report-heading">
        <h2 id="processor-report-heading">Processor report</h2>
        <label htmlFor="report-csv">Choose report CSV</label>
        <input
          id="report-csv"
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
        />
        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || isProcessing}
        >
          {isProcessing ? 'Uploading report…' : 'Upload report'}
        </button>
        <a href="/samples/run-001-matched.csv" download>
          Download sample CSV
        </a>
        {error && <p role="alert">{error}</p>}
      </section>

      <table>
        <caption>
          Expected payments{comparisonFilename && ` — ${comparisonFilename}`}
        </caption>
        <thead>
          <tr>
            <th scope="col">Payment reference</th>
            <th scope="col">Provider</th>
            <th scope="col" className="amount">
              Expected amount (USD)
            </th>
            <th scope="col" className="amount">
              Reported amount(s) (USD)
            </th>
            <th scope="col" className="amount">Difference</th>
            <th scope="col">Comparison result</th>
            <th scope="col">Review</th>
          </tr>
        </thead>
        <tbody>
          {paymentRun.expectedPayments.map((payment) => {
            const result = comparison.find(
              (item) => item.paymentReference === payment.paymentReference,
            );

            return (
              <tr key={payment.paymentReference}>
                <td>{payment.paymentReference}</td>
                <td>{payment.providerName}</td>
                <td className="amount">
                  {currencyFormatter.format(payment.expectedAmountCents / 100)}
                </td>
                <td className="amount">
                  {result?.reportRows.length
                    ? result.reportRows.map((reportedRow, index) => (
                        <div key={index}>
                          {currencyFormatter.format(reportedRow.reportedAmountCents / 100)}
                        </div>
                      ))
                    : '—'}
                </td>
                <td className="amount">
                  {formatDifference(result?.differenceCents)}
                </td>
                <td>
                  {result ? (
                    <span className={`status-chip status-${result.status.replace(/ /g, '-')}`}>
                      {result.status}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {result && result.status !== 'matched' ? (
                    paymentReviewRequests.some(
                      (request) =>
                        request.uploadId === comparisonUploadId &&
                        request.paymentReference === result.paymentReference,
                    ) ? (
                      'Review requested'
                    ) : (
                      <button
                        type="button"
                        onClick={() => requestPaymentReview(result)}
                      >
                        Request payment review
                      </button>
                    )
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <section aria-labelledby="uploaded-reports-heading">
        <h2 id="uploaded-reports-heading">Uploaded reports</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Filename</th>
              <th scope="col">Uploaded</th>
              <th scope="col">Unexpected references</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {uploads.map((upload) => {
              const unexpectedCount = upload.comparison.filter(
                (result) => result.status === 'unexpected report reference',
              ).length;
              const reviewRequested = reviewRequests.some(
                (request) => request.uploadId === upload.id,
              );

              return (
                <tr key={upload.id}>
                  <td>{upload.filename}</td>
                  <td>{upload.uploadedAt.toLocaleString()}</td>
                  <td>
                    {unexpectedCount > 0
                      ? `${unexpectedCount} unexpected reference${unexpectedCount === 1 ? '' : 's'}`
                      : 'None'}
                    {reviewRequested && ' · Review requested'}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={(event) => {
                        openedByButton.current = event.currentTarget;
                        setSelectedUpload(upload);
                      }}
                    >
                      View report
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {selectedUpload && (
        <div className="modal-backdrop" role="presentation">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-heading"
          >
            <h2 id="report-modal-heading">{selectedUpload.filename}</h2>
            <button type="button" onClick={closeReportModal}>
              Close
            </button>
            {selectedUpload.comparison.some(
              (result) => result.status === 'unexpected report reference',
            ) && (
              reviewRequests.some((request) => request.uploadId === selectedUpload.id) ? (
                <p>Review requested</p>
              ) : (
                <button
                  type="button"
                  onClick={() => requestReportReview(selectedUpload)}
                >
                  Request report review
                </button>
              )
            )}
            <table>
              <caption>Report preview</caption>
              <thead>
                <tr>
                  <th scope="col">Payment reference</th>
                  <th scope="col" className="amount">Reported amount (USD)</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {selectedUpload.rows.map((payment, index) => {
                  const isUnexpected = selectedUpload.comparison.some(
                    (result) =>
                      result.paymentReference === payment.paymentReference &&
                      result.status === 'unexpected report reference',
                  );

                  return (
                    <tr key={`${selectedUpload.id}-${index}`}>
                      <td>{payment.paymentReference}</td>
                      <td className="amount">
                        {currencyFormatter.format(payment.reportedAmountCents / 100)}
                      </td>
                      <td>{isUnexpected ? 'Unexpected reference' : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}

    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
