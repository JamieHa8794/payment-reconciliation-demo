import { useEffect } from 'react';
import { currencyFormatter } from './formatters';
import type { ReportReviewRequest, UploadedReport } from './types';

type ReportDetailModalProps = {
  upload: UploadedReport;
  reviewRequests: ReportReviewRequest[];
  onRequestReview: (upload: UploadedReport) => void;
  onClose: () => void;
};

export function ReportDetailModal({
  upload,
  reviewRequests,
  onRequestReview,
  onClose,
}: ReportDetailModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);
  const hasUnexpectedReferences = upload.comparison.some(
    (result) => result.status === 'unexpected report reference',
  );
  const reviewRequested = reviewRequests.some(
    (request) => request.uploadId === upload.id,
  );
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-heading"
      >
        <div className="modal-header">
          <h2 id="report-modal-heading">{upload.filename}</h2>
          <button type="button" onClick={onClose}>Close</button>
        </div>
        <div className="table-container">
        <table>
          <caption>Report preview</caption>
          <thead>
            <tr>
              <th scope="col">Payment reference</th>
              <th scope="col" className="amount">
                Reported amount (USD)
              </th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {upload.rows.map((payment, index) => {
              const isUnexpected = upload.comparison.some(
                (result) =>
                  result.paymentReference === payment.paymentReference &&
                  result.status === 'unexpected report reference',
              );
              return (
                <tr key={`${upload.id}-${index}`}>
                  <td>{payment.paymentReference}</td>
                  <td className="amount">
                    {currencyFormatter.format(
                      payment.reportedAmountCents / 100,
                    )}
                  </td>
                  <td className={isUnexpected ? 'unexpected-note' : 'ordinary-note'}>
                    {isUnexpected ? 'Unexpected reference' : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        {hasUnexpectedReferences && (
          <div className="modal-footer">
            {reviewRequested ? (
              <span className="status-badge status-awaiting">Review requested</span>
            ) : (
              <button
                className="primary-button"
                type="button"
                onClick={() => onRequestReview(upload)}
              >
                Request report review
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
