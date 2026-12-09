import { ChangeEvent, useState } from 'react';
import { parseReport } from './parseReport';
import type { ReportPayment } from './types';

type ReportUploadFormProps = {
  runId: string;
  showInitialInstruction: boolean;
  onUpload: (rows: ReportPayment[], filename: string) => void;
};

export function ReportUploadForm({
  runId,
  showInitialInstruction,
  onUpload,
}: ReportUploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(event.target.files?.[0] ?? null);
    setError('');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError('');
    try {
      const rows = parseReport(await selectedFile.text(), runId);
      onUpload(rows, selectedFile.name);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'The report could not be read.',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section aria-labelledby="processor-report-heading">
      <div className="upload-header">
        <h2 id="processor-report-heading">Processor report</h2>
        <a href="/samples/run-001-matched.csv" download>
          Download sample CSV
        </a>
      </div>
      <div className="upload-controls">
        <label className="file-picker" htmlFor="report-csv">
          Choose report CSV
          <input
            id="report-csv"
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
          />
        </label>
        <span className="selected-filename">
          {selectedFile?.name ?? 'No file selected'}
        </span>
        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || isProcessing}
        >
          {isProcessing ? 'Uploading report…' : 'Upload report'}
        </button>
      </div>
      {showInitialInstruction && (
        <p className="upload-instruction">
          Upload a processor CSV to compare these payments.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
