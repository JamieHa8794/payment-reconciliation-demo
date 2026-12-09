import type { ExpectedPayment } from './data/paymentRun';
import { currencyFormatter, formatDifference } from './formatters';
import type { ReconciliationResult } from './reconcilePayments';
import type { PaymentReviewRequest, UploadedReport } from './types';

type ExpectedPaymentsTableProps = {
  expectedPayments: ExpectedPayment[];
  currentUpload?: UploadedReport;
  paymentReviewRequests: PaymentReviewRequest[];
  onRequestReview: (uploadId: string, result: ReconciliationResult) => void;
};

export function ExpectedPaymentsTable({
  expectedPayments,
  currentUpload,
  paymentReviewRequests,
  onRequestReview,
}: ExpectedPaymentsTableProps) {
  return (
    <div className="table-container expected-payments-container">
    <table className="expected-payments-table">
      <caption>
        <span className="table-heading">Expected payments</span>
        <span className="table-heading-secondary">
          {currentUpload ? currentUpload.filename : 'No report uploaded'} · USD
        </span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Reference</th>
          <th scope="col">Provider</th>
          <th scope="col" className="amount">
            Expected
          </th>
          <th scope="col" className="amount">
            Reported
          </th>
          <th scope="col" className="amount">
            Difference
          </th>
          <th scope="col">Comparison result</th>
          <th scope="col">Review</th>
        </tr>
      </thead>
      <tbody>
        {expectedPayments.map((payment) => {
          const result = currentUpload?.comparison.find(
            (item) => item.paymentReference === payment.paymentReference,
          );
          const reviewRequested =
            result && currentUpload
              ? paymentReviewRequests.some(
                  (request) =>
                    request.uploadId === currentUpload.id &&
                    request.paymentReference === result.paymentReference,
                )
              : false;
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
                        {currencyFormatter.format(
                          reportedRow.reportedAmountCents / 100,
                        )}
                      </div>
                    ))
                  : '—'}
              </td>
              <td className="amount">
                {formatDifference(result?.differenceCents)}
              </td>
              <td>
                {result ? (
                  <span
                    className={`status-chip status-${result.status.replace(/ /g, '-')}`}
                  >
                    {result.status}
                  </span>
                ) : (
                  '—'
                )}
              </td>
              <td>
                {result && result.status !== 'matched' ? (
                  reviewRequested ? (
                    <span className="status-badge status-awaiting">
                      Review requested
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        currentUpload &&
                        onRequestReview(currentUpload.id, result)
                      }
                    >
                      Request review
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
    </div>
  );
}
