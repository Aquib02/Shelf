import { useEffect, useState } from 'react';
import { adminService } from '../../services/admin.service';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getAuditLogs({ limit: 50 })
      .then((res) => setLogs(res.data.logs || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Admin Audit Logs</h1>
      <p className="text-sm text-slate-600">Immutable record of administrative actions.</p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-sm text-slate-500">Loading logs...</p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-slate-500">No audit logs found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5 pr-4">Model</th>
                  <th className="py-2.5 pr-4">Details</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-800">{log.action}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{log.actorEmail}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{log.targetModel}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                      {JSON.stringify(log.details || {})}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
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
