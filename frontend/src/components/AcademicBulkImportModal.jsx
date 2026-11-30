import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, X } from 'lucide-react';
import { adminService } from '../services/admin.service';

const LABELS = {
  courses: 'Courses',
  branches: 'Branches',
  periods: 'Academic Periods / Semesters',
  subjects: 'Subjects',
};

export default function AcademicBulkImportModal({ type, universityId, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDownloadTemplate = async () => {
    const blob = await adminService.downloadAcademicTemplate(type);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-import-template.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePreview = async (e) => {
    e.preventDefault();
    if (!file) return;
    setError('');
    setJob(null);
    setLoading(true);
    const fd = new FormData();
    fd.append('universityId', universityId);
    fd.append('spreadsheet', file);
    try {
      const res = await adminService.previewAcademicImport(type, fd);
      setPreview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to parse spreadsheet.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!file) return;
    setError('');
    setLoading(true);
    const fd = new FormData();
    fd.append('universityId', universityId);
    fd.append('spreadsheet', file);
    try {
      const res = await adminService.confirmAcademicImport(type, fd);
      setJob(res.data.job);
      setPreview(null);
      onImported();
    } catch (err) {
      setError(err.response?.data?.message || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
            Import {LABELS[type]} (Excel / CSV)
          </h3>
          <button onClick={onClose} className="rounded p-1 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <span>Supports `.xlsx`, `.xls`, and `.csv` files.</span>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
          >
            <Download className="h-3.5 w-3.5" /> Download Excel Template
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handlePreview} className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            required
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setPreview(null);
              setJob(null);
            }}
            className="flex-1 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !file}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Validating...' : 'Preview & Validate'}
          </button>
          {preview && preview.validCount > 0 && (
            <button
              type="button"
              disabled={loading}
              onClick={handleConfirm}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Confirm Import ({preview.validCount})
            </button>
          )}
        </form>

        {preview && (
          <div className="max-h-64 overflow-y-auto border-t pt-3 space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Preview: {preview.validCount} valid, {preview.invalidCount} invalid (Total {preview.totalRows})
            </div>
            {preview.rows.map((r) => (
              <div
                key={r.rowNumber}
                className={`flex items-center justify-between rounded border p-2 text-xs ${
                  r.valid ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'
                }`}
              >
                <span>
                  Row {r.rowNumber}: <strong>{r.label}</strong>
                </span>
                <span className="flex items-center gap-1 font-medium">
                  {r.valid ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Valid
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> {r.errors.join(', ')}
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        {job && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            Import finished ({job.status}): <strong>{job.successCount}</strong> imported,{' '}
            <strong>{job.failedCount}</strong> skipped.
          </div>
        )}
      </div>
    </div>
  );
}
