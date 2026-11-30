import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { noticeService } from '../../services/notice.service';

export default function AdminNotificationsPage() {
  const [universities, setUniversities] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('announcement');
  const [universityId, setUniversityId] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    adminService.listUniversities().then((r) => setUniversities(r.data.universities || []));
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    await noticeService.adminSendNotification({
      title,
      message,
      type,
      universityId: universityId || null,
    });
    setTitle('');
    setMessage('');
    setStatus('Notification dispatched to website & opted-in email subscribers.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Send Notifications</h1>
        <p className="text-sm text-slate-600">
          Target all students or subscribers of a specific university.
        </p>
      </div>

      {status && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {status}
        </div>
      )}

      <form onSubmit={handleSend} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <input
          required
          placeholder="Notification Title *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="announcement">Announcement</option>
            <option value="notice">Notice</option>
            <option value="timetable">Timetable</option>
            <option value="resource">New Resource</option>
          </select>
          <select
            value={universityId}
            onChange={(e) => setUniversityId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Universities (Platform-wide)</option>
            {universities.map((u) => (
              <option key={u._id} value={u._id}>{u.shortName} – {u.name}</option>
            ))}
          </select>
        </div>
        <textarea
          required
          rows={4}
          placeholder="Message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Send className="h-4 w-4" /> Dispatch Notification
        </button>
      </form>
    </div>
  );
}
