import { useRef, useState } from 'react';
import { paymentRun } from './data/paymentRun';
import { reconcilePayments, type ReconciliationResult } from './reconcilePayments';
import { ExpectedPaymentsTable } from './ExpectedPaymentsTable';
import { ReportDetailModal } from './ReportDetailModal';
import { ReportUploadForm } from './ReportUploadForm';
import { ReviewQueue } from './ReviewQueue';
import { UploadedReportsTable } from './UploadedReportsTable';
import type { PaymentReviewRequest, ReportPayment, ReportReviewRequest, UploadedReport } from './types';

export function App() {
  const [uploads, setUploads] = useState<UploadedReport[]>([]);
  const [selectedUpload, setSelectedUpload] = useState<UploadedReport | null>(null);
  const [reviewRequests, setReviewRequests] = useState<ReportReviewRequest[]>([]);
  const [paymentReviewRequests, setPaymentReviewRequests] = useState<PaymentReviewRequest[]>([]);
  const [view, setView] = useState<'reconciliation' | 'queue'>('reconciliation');
  const openedByButton = useRef<HTMLButtonElement | null>(null);
  const currentUpload = uploads[uploads.length - 1];
  const allPaymentsMatched = currentUpload?.comparison.every((result) => result.status === 'matched');

  const handleSuccessfulUpload = (rows: ReportPayment[], filename: string) => {
    const comparison = reconcilePayments(paymentRun.expectedPayments, rows);
    setUploads((currentUploads) => [...currentUploads, {
      id: crypto.randomUUID(), filename, uploadedAt: new Date(), rows, comparison,
    }]);
  };

  const requestReportReview = (upload: UploadedReport) => {
    const paymentReferences = upload.comparison.filter((result) => result.status === 'unexpected report reference').map((result) => result.paymentReference);
    setReviewRequests((requests) => [...requests, { uploadId: upload.id, paymentReferences }]);
  };

  const requestPaymentReview = (uploadId: string, result: ReconciliationResult) => {
    setPaymentReviewRequests((requests) => [...requests, { uploadId, paymentReference: result.paymentReference, status: result.status }]);
  };

  const closeReportModal = () => {
    setSelectedUpload(null);
    openedByButton.current?.focus();
  };

  return <main>
    <div className="page-header">
      <div>
        <h1>Payment Reconciliation</h1>
        {view === 'reconciliation' && <p className="run-metadata">
          <span>Payment run {paymentRun.runId}</span>
          <span className={`status-badge ${!currentUpload ? 'status-awaiting' : allPaymentsMatched ? 'status-all-matched' : 'status-discrepancies'}`}>
            {!currentUpload ? 'Awaiting report' : allPaymentsMatched ? 'All payments matched' : 'Discrepancies found'}
          </span>
        </p>}
      </div>
      <button type="button" onClick={() => setView(view === 'reconciliation' ? 'queue' : 'reconciliation')}>
        {view === 'reconciliation' ? 'Review queue' : 'Back to reconciliation'}
      </button>
    </div>

    {view === 'reconciliation' ? <>
      <ReportUploadForm runId={paymentRun.runId} showInitialInstruction={!currentUpload} onUpload={handleSuccessfulUpload} />
      <ExpectedPaymentsTable expectedPayments={paymentRun.expectedPayments} currentUpload={currentUpload} paymentReviewRequests={paymentReviewRequests} onRequestReview={requestPaymentReview} />
      <UploadedReportsTable uploads={uploads} reviewRequests={reviewRequests} onOpen={(upload, button) => { openedByButton.current = button; setSelectedUpload(upload); }} />
      {selectedUpload && <ReportDetailModal upload={selectedUpload} reviewRequests={reviewRequests} onRequestReview={requestReportReview} onClose={closeReportModal} />}
    </> : <section aria-labelledby="review-queue-heading">
      <h2 id="review-queue-heading">Review queue</h2>
      <ReviewQueue uploads={uploads} paymentReviewRequests={paymentReviewRequests} reportReviewRequests={reviewRequests} />
    </section>}
  </main>;
}
