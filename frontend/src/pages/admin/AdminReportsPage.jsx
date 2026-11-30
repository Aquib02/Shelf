import { useEffect, useState } from 'react';
import { studentService } from '../../services/student.service';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = () => {
    setLoading(true);
    studentService
      .adminListReports()
      .then((res) => setReports(res.data.reports || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, []);

  const updateStatus = async (id, status) => {
    await studentService.adminUpdateReport(id, { status });
    loadReports();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Resource Reports</h1>
      <p className="text-sm text-slate-600">Review broken PDF, outdated, or incorrect resource reports from students.</p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-sm text-slate-500">Loading reports...</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-slate-500">No resource reports submitted.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Resource</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2 pr-4">Details</th>
                  <th className="py-2 pr-4">Reported By</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((rep) => (
                  <tr key={rep._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{rep.resource?.title || 'Deleted'}</td>
                    <td className="py-3 pr-4 capitalize text-slate-700">{rep.reason.replace(/_/g, ' ')}</td>
                    <td className="py-3 pr-4 text-slate-600">{rep.details || '—'}</td>
                    <td className="py-3 pr-4 text-slate-600">{rep.reportedBy?.email}</td>
                    <td className="py-3">
                      <select
                        value={rep.status}
                        onChange={(e) => updateStatus(rep._id, e.target.value)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
