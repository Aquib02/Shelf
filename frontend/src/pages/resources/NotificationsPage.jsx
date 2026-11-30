import { useEffect, useState } from 'react';
import { Bell, Check, Mail } from 'lucide-react';
import { noticeService } from '../../services/notice.service';
import { universityService } from '../../services/university.service';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [subscribedUnis, setSubscribedUnis] = useState([]);
  const [savedMsg, setSavedMsg] = useState('');

  const loadData = () => {
    Promise.all([
      noticeService.listNotifications(),
      noticeService.getPreferences(),
      universityService.list({ limit: 100 }),
    ]).then(([nRes, pRes, uRes]) => {
      setNotifications(nRes.data.notifications || []);
      const pref = pRes.data.preferences;
      setEmailEnabled(pref?.emailEnabled ?? true);
      setSubscribedUnis((pref?.subscribedUniversities || []).map((u) => u._id || u));
      setUniversities(uRes.data.universities || []);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleUni = (id) => {
    setSubscribedUnis((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const savePrefs = async () => {
    await noticeService.updatePreferences({
      emailEnabled,
      subscribedUniversities: subscribedUnis,
    });
    setSavedMsg('Notification preferences saved.');
    loadData();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Bell className="h-6 w-6 text-indigo-600" />
          Notification Center
        </h1>
        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No notifications yet.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`rounded-xl border p-4 ${
                  n.isRead ? 'border-slate-200 bg-white' : 'border-indigo-200 bg-indigo-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{n.title}</div>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    <span className="mt-2 inline-block text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={async () => {
                        await noticeService.markRead(n._id);
                        loadData();
                      }}
                      className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <Check className="h-3 w-3" /> Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Mail className="h-4 w-4 text-indigo-600" />
          Preferences
        </h2>
        {savedMsg && <p className="text-xs font-medium text-emerald-700">{savedMsg}</p>}
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={emailEnabled}
            onChange={(e) => setEmailEnabled(e.target.checked)}
          />
          Enable Email Notifications
        </label>
        <div>
          <div className="text-xs font-semibold uppercase text-slate-500 mb-2">
            Subscribed Universities
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {universities.map((u) => (
              <label key={u._id} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={subscribedUnis.includes(u._id)}
                  onChange={() => toggleUni(u._id)}
                />
                {u.shortName} – {u.name}
              </label>
            ))}
          </div>
        </div>
        <button
          onClick={savePrefs}
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
