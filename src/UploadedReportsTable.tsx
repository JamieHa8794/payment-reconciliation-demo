import type { ReportReviewRequest, UploadedReport } from './types';

type UploadedReportsTableProps = {
  uploads: UploadedReport[];
  reviewRequests: ReportReviewRequest[];
  onOpen: (upload: UploadedReport, button: HTMLButtonElement) => void;
};

export function UploadedReportsTable({
  uploads,
  reviewRequests,
  onOpen,
}: UploadedReportsTableProps) {
  return (
    <section aria-labelledby="uploaded-reports-heading">
      <h2 id="uploaded-reports-heading">Uploaded reports</h2>
      <div className="table-container">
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
                  {reviewRequested && (
                    <span className="status-badge status-awaiting review-requested-badge">
                      Review requested
                    </span>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    onClick={(event) => onOpen(upload, event.currentTarget)}
                  >
                    View report
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </section>
  );
}
