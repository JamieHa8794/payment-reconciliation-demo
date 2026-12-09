import type { ReconciliationResult } from './reconcilePayments';

export type ReportPayment = {
  paymentReference: string;
  reportedAmountCents: number;
};

export type UploadedReport = {
  id: string;
  filename: string;
  uploadedAt: Date;
  rows: ReportPayment[];
  comparison: ReconciliationResult[];
};

export type ReportReviewRequest = {
  uploadId: string;
  paymentReferences: string[];
};

export type PaymentReviewRequest = {
  uploadId: string;
  paymentReference: string;
  status: ReconciliationResult['status'];
};
