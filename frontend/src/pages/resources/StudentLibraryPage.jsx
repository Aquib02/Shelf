import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, Download, History, KeyRound, Trash2 } from 'lucide-react';
import { studentService } from '../../services/student.service';
import ChangePasswordCard from '../../components/ChangePasswordCard';

export default function StudentLibraryPage() {
  const [tab, setTab] = useState('bookmarks');
  const [bookmarks, setBookmarks] = useState([]);
  const [recent, setRecent] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [searches, setSearches] = useState([]);

  const loadAll = () => {
    Promise.all([
      studentService.getBookmarks(),
      studentService.getRecentlyViewed(),
      studentService.getDownloads(),
      studentService.getSearchHistory(),
    ]).then(([b, r, d, s]) => {
      setBookmarks(b.data.bookmarks || []);
      setRecent(r.data.items || []);
      setDownloads(d.data.items || []);
      setSearches(s.data.items || []);
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const tabs = [
    { key: 'bookmarks', label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
    { key: 'recent', label: `Recently Viewed (${recent.length})`, icon: Clock },
    { key: 'downloads', label: `Downloads (${downloads.length})`, icon: Download },
    { key: 'searches', label: `Search History (${searches.length})`, icon: History },
    { key: 'security', label: 'Account Security', icon: KeyRound },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My Library</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your bookmarked resources, recently viewed documents, downloads, and search history.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold ${
                tab === t.key ? 'bg-indigo-600 text-white' : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {tab === 'bookmarks' &&
          (bookmarks.length === 0 ? (
            <p className="text-sm text-slate-500">No bookmarks yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {bookmarks.map((b) => (
                <li key={b._id} className="flex items-center justify-between py-3">
                  <Link to={`/resources/${b.resource._id}`} className="font-medium text-indigo-600 hover:underline">
                    {b.resource.title}
                  </Link>
                  <button
                    onClick={async () => {
                      await studentService.removeBookmark(b.resource._id);
                      loadAll();
                    }}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'recent' &&
          (recent.length === 0 ? (
            <p className="text-sm text-slate-500">No recently viewed documents.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-3">
                  <Link to={`/resources/${item.resource._id}`} className="font-medium text-indigo-600 hover:underline">
                    {item.resource.title}
                  </Link>
                  <span className="text-xs text-slate-500">{new Date(item.viewedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'downloads' &&
          (downloads.length === 0 ? (
            <p className="text-sm text-slate-500">No downloads recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {downloads.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-3">
                  <Link to={`/resources/${item.resource._id}`} className="font-medium text-indigo-600 hover:underline">
                    {item.resource.title}
                  </Link>
                  <span className="text-xs text-slate-500">{new Date(item.downloadedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'searches' && (
          <div>
            {searches.length > 0 && (
              <div className="mb-3 flex justify-end">
                <button
                  onClick={async () => {
                    await studentService.clearSearchHistory();
                    loadAll();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear History
                </button>
              </div>
            )}
            {searches.length === 0 ? (
              <p className="text-sm text-slate-500">No recent searches.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {searches.map((s) => (
                  <li key={s._id} className="flex items-center justify-between py-2.5 text-sm">
                    <Link to={`/resources?q=${encodeURIComponent(s.query)}`} className="text-indigo-600 hover:underline">
                      {s.query}
                    </Link>
                    <span className="text-xs text-slate-500">{new Date(s.searchedAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'security' && <ChangePasswordCard />}
      </div>
    </div>
  );
}
