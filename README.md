# Payment Reconciliation Demo

A browser app for comparing a health plan’s expected provider payments with a processor report. Using one fictional payment run, an administrator can identify discrepancies, inspect the original report, and request review of an individual payment or the report as a whole.

Built with React, TypeScript, and Vite. Papa Parse reads the CSV files.

![Payment reconciliation for RUN-001 showing a $20 discrepancy, two reported amounts for PAY-004, and one unexpected reference in the uploaded report.](docs/screenshots/reconciliation.png)

## Setup

From the project directory, install the dependencies and start the development server:

```bash
npm install
npm run dev
```

Open the local URL printed in the terminal.

To run the tests and create a production build:

```bash
npm test
npm run build
```

## Demo walkthrough

1. Download the [all-cases sample CSV](public/samples/run-001-all-cases.csv). In the app, choose **Select CSV**, select the file, and click **Upload report**.
2. Find `PAY-004` in **Expected payments**. The plan expected one payment of **$73.25**, and the report lists that amount twice. The app preserves both rows because the report alone cannot establish whether money moved twice. Click **Request review** on that payment.
3. Under **Uploaded reports**, click **View report**. The report flags `PAY-999`, a **$42.00** entry with no corresponding expected payment in this run. Click **Request report review**, then close the report.
4. Open **Review queue**. You should see two requests tied to the original upload: a payment review for `PAY-004` and a report review identifying `PAY-999`.
5. Return to reconciliation and upload the [all-matched sample CSV](public/samples/run-001-matched.csv). The main page now shows **All payments matched**. Reopen the queue to see that both earlier requests still point to the all-cases report that prompted them.

## Scope

The demo uses fictional data for payment run `RUN-001`. CSV files are processed locally in the browser. Payments are matched by reference, and amounts are compared in integer cents.

Upload history and review requests are held in memory for the current session. Refreshing the page clears both.
