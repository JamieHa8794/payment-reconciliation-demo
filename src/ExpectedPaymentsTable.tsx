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
    <table>
      <caption>
        Expected payments{currentUpload && ` — ${currentUpload.filename}`}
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
                    'Review requested'
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        currentUpload &&
                        onRequestReview(currentUpload.id, result)
                      }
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
  );
}
