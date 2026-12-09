export type ExpectedPayment = {
  paymentReference: string
  providerName: string
  expectedAmountCents: number
}

export type PaymentRun = {
  runId: string
  expectedPayments: ExpectedPayment[]
}

export const paymentRun: PaymentRun = {
  runId: 'RUN-001',
  expectedPayments: [
    {
      paymentReference: 'PAY-001',
      providerName: 'Maple Grove Clinic',
      expectedAmountCents: 12500,
    },
    {
      paymentReference: 'PAY-002',
      providerName: 'Maple Grove Clinic',
      expectedAmountCents: 9876,
    },
    {
      paymentReference: 'PAY-003',
      providerName: 'Riverside Health Center',
      expectedAmountCents: 45000,
    },
    {
      paymentReference: 'PAY-004',
      providerName: 'Northstar Family Practice',
      expectedAmountCents: 7325,
    },
    {
      paymentReference: 'PAY-005',
      providerName: 'Harborview Wellness Clinic',
      expectedAmountCents: 21000,
    },
  ],
}
