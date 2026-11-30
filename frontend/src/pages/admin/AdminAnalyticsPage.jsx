import { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { cmsService } from '../../services/cms.service';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const loadAnalytics = () => {
    cmsService
      .getAnalytics({ from: from || undefined, to: to || undefined })
      .then((res) => setData(res.data));
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleExport = async () => {
    const blob = await cmsService.exportAnalyticsCsv();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shelf-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-indigo-600" /> Platform Analytics
          </h1>
          <p className="text-sm text-slate-600">Real-time database aggregations and CSV export.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded border px-2.5 py-1.5 text-sm bg-white" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded border px-2.5 py-1.5 text-sm bg-white" />
          <button onClick={loadAnalytics} className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-semibold text-white">
            Apply
          </button>
          <button onClick={handleExport} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Most Downloaded Resources</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {data.mostDownloaded.map((r) => (
                <li key={r._id} className="flex justify-between py-2">
                  <span>{r.title}</span>
                  <strong className="text-indigo-600">{r.downloadCount}</strong>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Popular Universities</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {data.popularUniversities.map((u) => (
                <li key={u._id} className="flex justify-between py-2">
                  <span>{u.shortName || u.name} ({u.resourceCount} resources)</span>
                  <strong className="text-indigo-600">{u.totalDownloads} downloads</strong>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Top Search Queries</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {data.searchTrends.map((s) => (
                <li key={s._id} className="flex justify-between py-2">
                  <span>{s._id}</span>
                  <strong>{s.count}</strong>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Storage Usage</h2>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {(data.storageUsage.totalBytes / (1024 * 1024)).toFixed(2)} MB
            </p>
            <p className="text-xs text-slate-500">Across {data.storageUsage.totalResources} resources</p>
          </div>
        </div>
      )}
    </div>
  );
}
