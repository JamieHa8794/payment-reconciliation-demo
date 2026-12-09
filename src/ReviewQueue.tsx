import { currencyFormatter } from './formatters';
import type { PaymentReviewRequest, ReportReviewRequest, UploadedReport } from './types';

type ReviewQueueProps = {
  uploads: UploadedReport[];
  paymentReviewRequests: PaymentReviewRequest[];
  reportReviewRequests: ReportReviewRequest[];
};

export function ReviewQueue({ uploads, paymentReviewRequests, reportReviewRequests }: ReviewQueueProps) {
  const entries = [
    ...paymentReviewRequests.map((request) => ({ type: 'Payment review', request })),
    ...reportReviewRequests.map((request) => ({ type: 'Report review', request })),
  ];

  if (entries.length === 0) return <p className="empty-state">No reviews requested.</p>;

  return <div className="table-container">
    <table className="review-queue-table" aria-labelledby="review-queue-heading">
      <thead><tr>
        <th scope="col">Type</th><th scope="col">Reason for review</th>
        <th scope="col">Source report</th><th scope="col">Uploaded</th>
      </tr></thead>
      <tbody>{entries.map(({ type, request }, index) => {
        const upload = uploads.find((item) => item.id === request.uploadId);
        if (!upload) return null;
        const isPaymentRequest = 'paymentReference' in request;
        const paymentResult = isPaymentRequest
          ? upload.comparison.find((result) => result.paymentReference === request.paymentReference)
          : undefined;
        const difference = paymentResult?.differenceCents;
        const reason = isPaymentRequest
          ? request.status === 'reported amount higher' || request.status === 'reported amount lower'
            ? `${request.paymentReference}: reported amount was ${currencyFormatter.format(Math.abs(difference ?? 0) / 100)} ${request.status === 'reported amount higher' ? 'higher' : 'lower'} than expected`
            : request.status === 'missing from report'
              ? `${request.paymentReference}: missing from report`
              : `${request.paymentReference}: multiple report rows`
          : `Unexpected ${request.paymentReferences.length === 1 ? 'reference' : 'references'}: ${request.paymentReferences.join(', ')}`;
        return <tr key={`${request.uploadId}-${type}-${index}`}>
          <td>{type}</td><td>{reason}</td><td>{upload.filename}</td><td>{upload.uploadedAt.toLocaleString()}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}
