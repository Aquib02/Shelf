import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { monitoringService } from '../../services/monitoring.service';

export default function AdminMonitoringPage() {
  const [tab, setTab] = useState('updates');
  const [dashboard, setDashboard] = useState(null);
  const [sources, setSources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Config
  const [intervalMinutes, setIntervalMinutes] = useState(15);
  const [cronEnabled, setCronEnabled] = useState(true);

  // Source Form
  const [sourceForm, setSourceForm] = useState({
    university: '',
    name: '',
    category: 'circulars-notices',
    pageUrl: '',
    sourceType: 'html_page',
    isActive: true,
  });

  // Category Form
  const [catName, setCatName] = useState('');
  const [catKeywords, setCatKeywords] = useState('');

  // Edit Update Modal
  const [editing, setEditing] = useState(null);

  const loadAll = async () => {
    setError('');
    const [dRes, sRes, cRes, uRes, upRes] = await Promise.allSettled([
      monitoringService.getDashboard(),
      monitoringService.listSources(),
      monitoringService.listAdminCategories(),
      adminService.listUniversities(),
      monitoringService.listUpdates({ status: statusFilter || undefined }),
    ]);

    if (dRes.status === 'fulfilled') {
      setDashboard(dRes.value.data);
      setIntervalMinutes(dRes.value.data.config?.intervalMinutes || 15);
      setCronEnabled(dRes.value.data.config?.cronEnabled ?? true);
    }
    if (sRes.status === 'fulfilled') setSources(sRes.value.data.sources || []);
    if (cRes.status === 'fulfilled') setCategories(cRes.value.data.categories || []);
    if (uRes.status === 'fulfilled') {
      const unis = uRes.value.data.universities || [];
      setUniversities(unis);
      if (unis[0]) setSourceForm((p) => ({ ...p, university: p.university || unis[0]._id }));
    }
    if (upRes.status === 'fulfilled') setUpdates(upRes.value.data.updates || []);
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleSyncNow = async () => {
    setSyncing(true);
    setMsg('');
    setError('');
    try {
      await monitoringService.syncAll();
      setMsg('Monitoring synchronization complete.');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const stats = dashboard?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">University Updates Monitoring</h1>
          <p className="text-sm text-slate-600">
            Automated AKTU & multi-university tracking with SHA-256 version detection & admin approval.
          </p>
        </div>
        <button
          onClick={handleSyncNow}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Manual Sync Now'}
        </button>
      </div>

      {msg && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{msg}</div>}
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Total Detected', val: stats.totalUpdates ?? 0 },
          { label: 'Pending', val: stats.pendingUpdates ?? 0 },
          { label: 'Published', val: stats.publishedUpdates ?? 0 },
          { label: 'Rejected', val: stats.rejectedUpdates ?? 0 },
          { label: 'Sources', val: stats.sourceCount ?? 0 },
          { label: 'Failed Sources', val: stats.failedSources ?? 0 },
          {
            label: 'Last Sync',
            val: stats.lastSuccessfulSync ? new Date(stats.lastSuccessfulSync).toLocaleTimeString() : 'Never',
          },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold uppercase text-slate-500">{c.label}</div>
            <div className="mt-1 text-xl font-bold text-slate-900">{c.val}</div>
          </div>
        ))}
      </div>

      {/* Cron Schedule Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 font-medium text-slate-700">
            <input type="checkbox" checked={cronEnabled} onChange={(e) => setCronEnabled(e.target.checked)} />
            Auto-Monitor Enabled
          </label>
          <label className="inline-flex items-center gap-2 text-slate-700">
            Interval (minutes):
            <input
              type="number"
              min={5}
              max={59}
              value={intervalMinutes}
              onChange={(e) => setIntervalMinutes(Number(e.target.value))}
              className="w-20 rounded border border-slate-300 px-2 py-1 text-sm"
            />
          </label>
        </div>
        <button
          onClick={async () => {
            await monitoringService.updateConfig({ intervalMinutes, cronEnabled });
            setMsg(`Monitoring schedule updated to every ${intervalMinutes} minutes.`);
          }}
          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          Save Schedule
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'updates', label: `Updates Queue (${updates.length})` },
          { key: 'sources', label: `Monitoring Sources (${sources.length})` },
          { key: 'categories', label: `Categories (${categories.length})` },
          { key: 'logs', label: 'Sync Logs' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${
              tab === t.key ? 'bg-indigo-600 text-white' : 'border border-slate-300 bg-white text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* UPDATES TAB */}
      {tab === 'updates' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {['pending', 'published', 'rejected', ''].map((st) => (
                <button
                  key={st || 'all'}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                    statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {st || 'All'}
                </button>
              ))}
            </div>
            {(stats.pendingUpdates ?? 0) > 0 && (
              <button
                onClick={async () => {
                  const res = await monitoringService.bulkApproveUpdates({ approveAllPending: true });
                  setMsg(res.message);
                  loadAll();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve All Pending ({stats.pendingUpdates})
              </button>
            )}
          </div>

          {updates.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No updates in this queue.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {updates.map((u) => (
                <div key={u._id} className="py-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                        {u.university?.shortName}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {u.category}
                      </span>
                      {u.isRevised && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                          Revised v{u.version}
                        </span>
                      )}
                      <span className="text-slate-400">
                        Detected: {new Date(u.detectedAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900">{u.title}</h3>
                    {u.aiSummary && (
                      <p className="text-xs text-indigo-900 bg-indigo-50/70 rounded p-2">
                        <strong>AI Summary:</strong> {u.aiSummary}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      <a href={u.sourceUrl} target="_blank" rel="noreferrer" className="text-slate-500 hover:underline inline-flex items-center gap-1">
                        Source Page <ExternalLink className="h-3 w-3" />
                      </a>
                      {u.documentUrl && (
                        <a href={u.documentUrl} target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1">
                          Preview / Download ({u.documentFormat}) <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {u.status !== 'published' && (
                      <button
                        onClick={async () => {
                          await monitoringService.approveUpdate(u._id);
                          loadAll();
                        }}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    )}
                    {u.status !== 'rejected' && (
                      <button
                        onClick={async () => {
                          await monitoringService.rejectUpdate(u._id);
                          loadAll();
                        }}
                        className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                    <button
                      onClick={() => setEditing(u)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SOURCES TAB */}
      {tab === 'sources' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await monitoringService.createSource(sourceForm);
              setSourceForm((p) => ({ ...p, name: '', pageUrl: '' }));
              setMsg('Monitoring source added.');
              loadAll();
            }}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <select
              required
              value={sourceForm.university}
              onChange={(e) => setSourceForm({ ...sourceForm, university: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select University *</option>
              {universities.map((u) => (
                <option key={u._id} value={u._id}>{u.shortName} – {u.name}</option>
              ))}
            </select>
            <input
              required
              placeholder="Source Name (e.g. AKTU Circulars)"
              value={sourceForm.name}
              onChange={(e) => setSourceForm({ ...sourceForm, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={sourceForm.sourceType}
              onChange={(e) => setSourceForm({ ...sourceForm, sourceType: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="homepage">Homepage Discovery</option>
              <option value="html_page">HTML Page</option>
              <option value="sitemap">XML Sitemap</option>
              <option value="api">JSON API</option>
            </select>
            <input
              required
              type="url"
              placeholder="https://aktu.ac.in/..."
              value={sourceForm.pageUrl}
              onChange={(e) => setSourceForm({ ...sourceForm, pageUrl: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
            />
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              <Plus className="h-4 w-4 inline mr-1" /> Add Source
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm divide-y divide-slate-100">
            {sources.map((s) => (
              <div key={s._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <strong>{s.name}</strong> ({s.university?.shortName} • {s.sourceType})
                  <div className="text-xs text-slate-500">{s.pageUrl}</div>
                  {s.lastError && <div className="text-xs text-rose-600">{s.lastError}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs">{s.monitoringStatus}</span>
                  <button
                    onClick={async () => {
                      await monitoringService.syncSource(s._id);
                      loadAll();
                    }}
                    className="rounded border px-2.5 py-1 text-xs font-medium"
                  >
                    Sync
                  </button>
                  <button
                    onClick={async () => {
                      await monitoringService.updateSource(s._id, { isActive: !s.isActive });
                      loadAll();
                    }}
                    className="rounded border px-2.5 py-1 text-xs font-medium"
                  >
                    {s.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={async () => {
                      await monitoringService.deleteSource(s._id);
                      loadAll();
                    }}
                    className="text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await monitoringService.createCategory({
                name: catName,
                keywords: catKeywords.split(',').map((k) => k.trim()).filter(Boolean),
              });
              setCatName('');
              setCatKeywords('');
              loadAll();
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              required
              placeholder="New Category Name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Keywords (comma separated)"
              value={catKeywords}
              onChange={(e) => setCatKeywords(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              Add Category
            </button>
          </form>
          <ul className="divide-y divide-slate-100 text-sm">
            {categories.map((c) => (
              <li key={c._id} className="py-2.5 flex justify-between">
                <span><strong>{c.name}</strong> ({c.slug})</span>
                <span className="text-xs text-slate-500">{(c.keywords || []).join(', ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* LOGS TAB */}
      {tab === 'logs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-slate-500 uppercase">
                <th className="py-2 pr-4">Source</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">New / Revised / Dup</th>
                <th className="py-2 pr-4">Error</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashboard?.recentLogs || []).map((l) => (
                <tr key={l._id}>
                  <td className="py-2 pr-4 font-medium">{l.source?.name || 'All'}</td>
                  <td className="py-2 pr-4">{l.status}</td>
                  <td className="py-2 pr-4">{l.newUpdatesCount} / {l.revisedUpdatesCount} / {l.duplicateCount}</td>
                  <td className="py-2 pr-4 text-rose-600">{l.errorMessage || '—'}</td>
                  <td className="py-2 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* EDIT MODAL */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await monitoringService.editUpdate(editing._id, {
                title: editing.title,
                category: editing.category,
                branch: editing.branch,
                semester: editing.semester,
                isRevised: editing.isRevised,
                aiSummary: editing.aiSummary,
              });
              setEditing(null);
              loadAll();
            }}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl space-y-3"
          >
            <h3 className="text-base font-bold">Edit Detected Update</h3>
            <input
              required
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full rounded border px-3 py-2 text-sm"
            />
            <select
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full rounded border bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Branch (e.g. CSE)"
                value={editing.branch || ''}
                onChange={(e) => setEditing({ ...editing, branch: e.target.value })}
                className="rounded border px-3 py-2 text-sm"
              />
              <input
                placeholder="Semester (e.g. Sem 5)"
                value={editing.semester || ''}
                onChange={(e) => setEditing({ ...editing, semester: e.target.value })}
                className="rounded border px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(editing.isRevised)}
                onChange={(e) => setEditing({ ...editing, isRevised: e.target.checked })}
              />
              Mark as Revised Document
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded border px-4 py-1.5 text-sm">
                Cancel
              </button>
              <button type="submit" className="rounded bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
