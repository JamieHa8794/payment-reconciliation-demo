import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { paymentRun } from './data/paymentRun'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1>Payment Reconciliation</h1>
      <p>Payment run {paymentRun.runId}</p>
      <p>Awaiting report</p>

      <section aria-labelledby="processor-report-heading">
        <h2 id="processor-report-heading">Processor report</h2>
        <label htmlFor="report-csv">Choose report CSV</label>
        <input id="report-csv" type="file" accept=".csv" />
        <a href="/samples/run-001-matched.csv" download>
          Download sample CSV
        </a>
      </section>

      <table>
        <caption>Expected payments</caption>
        <thead>
          <tr>
            <th scope="col">Payment reference</th>
            <th scope="col">Provider</th>
            <th scope="col" className="amount">Expected amount (USD)</th>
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
  </StrictMode>,
)
