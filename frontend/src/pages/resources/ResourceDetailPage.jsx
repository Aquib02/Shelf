import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Bookmark, Download, ExternalLink, Flag, Lock } from 'lucide-react';
import { resourceService } from '../../services/resource.service';
import { studentService } from '../../services/student.service';
import { useAuth } from '../../context/AuthContext';
import VerificationBadge from '../../components/VerificationBadge';

export default function ResourceDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();

  const [resource, setResource] = useState(null);
  const [accessInfo, setAccessInfo] = useState(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState('');
  const [bookmarked, setBookmarked] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('broken_pdf');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    resourceService
      .getMetadata(id)
      .then((res) => setResource(res.data.resource))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated || !resource?._id) return;

    studentService.getBookmarks().then((res) => {
      setBookmarked(res.data.bookmarks.some((b) => b.resource?._id === resource._id));
    });

    resourceService.accessResource(resource._id).then(async (res) => {
      setAccessInfo(res.data);
      if (res.data.accessType === 'file' && res.data.fileFormat === 'pdf') {
        const blob = await resourceService.fetchFileBlob(resource._id, false);
        const url = URL.createObjectURL(blob);
        setPdfBlobUrl(url);
      }
    });

    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [isAuthenticated, resource?._id]);

  const handleDownload = async () => {
    if (accessInfo?.accessType === 'external_url') {
      await resourceService.accessResource(resource._id, true);
      window.open(accessInfo.sourceUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const blob = await resourceService.fetchFileBlob(resource._id, true);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = accessInfo?.originalFileName || `${resource.title}.${resource.fileFormat}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleBookmark = async () => {
    if (bookmarked) {
      await studentService.removeBookmark(resource._id);
      setBookmarked(false);
    } else {
      await studentService.addBookmark(resource._id);
      setBookmarked(true);
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    const res = await studentService.submitReport({
      resourceId: resource._id,
      reason: reportReason,
      details: reportDetails,
    });
    setReportMsg(res.message);
    setReportDetails('');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="text-slate-700 font-medium">Resource not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {resource.verificationStatus === 'outdated' && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>
            <strong>Outdated Resource Warning:</strong> This document may no longer match the current syllabus.
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <VerificationBadge status={resource.verificationStatus} />
          <span className="text-xs text-slate-500">
            Uploaded {new Date(resource.createdAt).toLocaleDateString()} • {resource.downloadCount} downloads
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">{resource.title}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {resource.university?.name} • {resource.course?.shortName}
          {resource.branch ? ` • ${resource.branch.shortName}` : ''}
          {resource.subject ? ` • ${resource.subject.code} ${resource.subject.name}` : ''}
        </p>
        {resource.description && <p className="mt-3 text-sm text-slate-700">{resource.description}</p>}

        {isAuthenticated && (
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {accessInfo?.accessType === 'external_url' ? (
                <>
                  <ExternalLink className="h-4 w-4" /> Open Official / External Resource
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" /> Download ({resource.fileFormat.toUpperCase()})
                </>
              )}
            </button>

            <button
              onClick={toggleBookmark}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${
                bookmarked
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>

            <button
              onClick={() => setReportOpen(!reportOpen)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Flag className="h-4 w-4" /> Report Issue
            </button>
          </div>
        )}
      </div>

      {/* Report Form */}
      {isAuthenticated && reportOpen && (
        <form onSubmit={submitReport} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Report Broken or Incorrect Resource</h2>
          {reportMsg && <p className="text-sm text-emerald-700">{reportMsg}</p>}
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="broken_pdf">Broken PDF</option>
            <option value="incorrect_document">Incorrect Document</option>
            <option value="duplicate">Duplicate Resource</option>
            <option value="wrong_subject_mapping">Wrong Subject Mapping</option>
            <option value="outdated">Outdated Document</option>
            <option value="invalid_external_link">Invalid External Link</option>
          </select>
          <textarea
            rows={2}
            placeholder="Additional details (optional)..."
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Submit Report
          </button>
        </form>
      )}

      {/* Login Gate or PDF Preview */}
      {!isAuthenticated ? (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-10 text-center">
          <Lock className="mx-auto h-10 w-10 text-indigo-600" />
          <h2 className="mt-3 text-xl font-bold text-slate-900">Sign in to Preview & Download</h2>
          <p className="mt-1 text-sm text-slate-600">
            Free student registration is required before opening or downloading academic documents.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to={`/login?redirect=${encodeURIComponent(`/resources/${id}`)}`}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Sign In
            </Link>
            <Link
              to={`/register?redirect=${encodeURIComponent(`/resources/${id}`)}`}
              className="rounded-lg border border-indigo-300 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      ) : pdfBlobUrl ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <iframe title={resource.title} src={pdfBlobUrl} className="h-[75vh] w-full" />
        </div>
      ) : null}
    </div>
  );
}
