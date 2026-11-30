import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, BookOpen, Download, FileText, FolderOpen, GitBranch, ShieldAlert, Users } from 'lucide-react';
import { adminService } from '../../services/admin.service';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getStats()
      .then((res) => {
        setStats(res.data.stats);
        setActivity(res.data.recentActivity || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Universities', value: stats?.totalUniversities ?? 0, icon: Building2 },
    { label: 'Total Courses', value: stats?.totalCourses ?? 0, icon: GitBranch },
    { label: 'Total Subjects', value: stats?.totalSubjects ?? 0, icon: BookOpen },
    { label: 'Total Resources', value: stats?.totalResources ?? 0, icon: FolderOpen },
    { label: 'Total Books', value: stats?.totalBooks ?? 0, icon: BookOpen },
    { label: 'Total PYQs', value: stats?.totalPyqs ?? 0, icon: FileText },
    { label: 'Pending Verification', value: stats?.pendingVerification ?? 0, icon: ShieldAlert },
    { label: 'Total Downloads', value: stats?.totalDownloads ?? 0, icon: Download },
    { label: 'Registered Students', value: stats?.totalStudents ?? 0, icon: Users },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Super Admin Dashboard</h1>
          <p className="text-sm text-slate-600">Live platform metrics from MongoDB.</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/universities"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Manage Universities
          </Link>
          <Link
            to="/admin/academic-structure"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Academic Structure
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{c.label}</span>
                  <Icon className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-3xl font-bold text-slate-900">{c.value}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Admin Activity</h2>
          <Link to="/admin/audit-logs" className="text-sm font-semibold text-indigo-600 hover:underline">
            View all logs
          </Link>
        </div>
        {activity.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No admin activity recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5 pr-4">Target</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activity.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{log.action}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{log.actorEmail}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{log.targetModel}</td>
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
