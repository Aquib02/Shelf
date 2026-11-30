import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { noticeService } from '../../services/notice.service';

export default function AdminNoticesPage({ defaultCategory = '', pageTitle = 'Notice Management' }) {
  const [notices, setNotices] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    university: '',
    category: defaultCategory || 'exam_notification',
    officialSourceUrl: '',
    deadlineDate: '',
    publicationStatus: 'published',
    verificationStatus: 'verified',
  });

  const loadAll = async () => {
    setError('');
    const [nRes, uRes] = await Promise.allSettled([
      noticeService.adminList(defaultCategory ? { category: defaultCategory } : {}),
      adminService.listUniversities(),
    ]);

    if (nRes.status === 'fulfilled') setNotices(nRes.value.data.notices || []);
    if (uRes.status === 'fulfilled') {
      const unis = uRes.value.data.universities || [];
      setUniversities(unis);
      if (unis[0]) {
        setForm((p) => ({ ...p, university: p.university || unis[0]._id }));
      }
    }

    const failed = [nRes, uRes].find((r) => r.status === 'rejected');
    if (failed) {
      setError(
        failed.reason?.response?.data?.message ||
          'Some notice data failed to load. Make sure the backend server is running and restarted.'
      );
    }
  };

  useEffect(() => {
    loadAll();
  }, [defaultCategory]);

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    await noticeService.createManual({
      ...form,
      deadlineDate: form.deadlineDate || null,
    });
    setForm((p) => ({ ...p, title: '', description: '', officialSourceUrl: '', deadlineDate: '' }));
    setMsg('Notice created.');
    loadAll();
  };

  const handleVerifyPublish = async (id) => {
    await noticeService.verifyPublish(id, {
      verificationStatus: 'verified',
      publicationStatus: 'published',
      notify: true,
    });
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
          <p className="text-sm text-slate-600">
            Add and publish verified notices or external notice links manually.
          </p>
        </div>
        <span className="rounded-lg bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700">
          Total Notices ({notices.length})
        </span>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleCreateNotice} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-indigo-600" /> Add Manual Notice / External Link
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Notice Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              />
              <select
                required
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {universities.map((u) => (
                  <option key={u._id} value={u._id}>{u.shortName} – {u.name}</option>
                ))}
              </select>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="exam_notification">Exam Notification</option>
                <option value="timetable">Timetable</option>
                <option value="admit_card">Admit Card</option>
                <option value="result">Result</option>
                <option value="registration_deadline">Registration Deadline</option>
                <option value="academic_calendar">Academic Calendar</option>
                <option value="revaluation">Revaluation</option>
                <option value="circular">Circular</option>
              </select>
              <input
                type="url"
                placeholder="External Link / Official URL (optional)"
                value={form.officialSourceUrl}
                onChange={(e) => setForm({ ...form, officialSourceUrl: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={form.deadlineDate}
                onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Notice description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Publish Verified Notice
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">University</th>
                  <th className="py-2 pr-4">Source</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notices.map((n) => (
                  <tr key={n._id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{n.title}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{n.university?.shortName}</td>
                    <td className="py-2.5 pr-4 uppercase text-xs text-slate-500">{n.discoveryMethod}</td>
                    <td className="py-2.5 pr-4 text-xs">
                      {n.verificationStatus} / {n.publicationStatus}
                    </td>
                    <td className="py-2.5 text-right space-x-2">
                      {n.publicationStatus !== 'published' && (
                        <button
                          onClick={() => handleVerifyPublish(n._id)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Publish
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          await noticeService.deleteNotice(n._id);
                          loadAll();
                        }}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
    </div>
  );
}
