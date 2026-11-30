import { useEffect, useState } from 'react';
import { Bell, Calendar, ExternalLink, Search, X } from 'lucide-react';
import { noticeService } from '../../services/notice.service';
import { universityService } from '../../services/university.service';
import VerificationBadge from '../../components/VerificationBadge';

const CATEGORIES = [
  { value: '', label: 'All Notices' },
  { value: 'exam_notification', label: 'Exam Notifications' },
  { value: 'timetable', label: 'Timetables' },
  { value: 'admit_card', label: 'Admit Cards' },
  { value: 'result', label: 'Results' },
  { value: 'registration_deadline', label: 'Registration' },
  { value: 'academic_calendar', label: 'Calendars' },
  { value: 'revaluation', label: 'Revaluation' },
  { value: 'circular', label: 'Circulars' },
];

export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [universityId, setUniversityId] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeNotice, setActiveNotice] = useState(null);

  useEffect(() => {
    universityService.list({ limit: 100 }).then((r) => setUniversities(r.data.universities || []));
  }, []);

  const loadNotices = () => {
    setLoading(true);
    noticeService
      .listPublished({
        universityId: universityId || undefined,
        category: category || undefined,
        search: search.trim() || undefined,
      })
      .then((res) => setNotices(res.data.notices || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotices();
  }, [universityId, category]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">University Notices & Timetables</h1>
        <p className="mt-1 text-sm text-slate-600">
          Filter by your university and category to read official notices directly inside Shelf.
        </p>
      </div>

      {/* Category Pills */}
      <div className="mt-5 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.value || 'all'}
            onClick={() => setCategory(c.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === c.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* University & Search Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadNotices();
        }}
        className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notice title or keyword..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={universityId}
          onChange={(e) => setUniversityId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Universities</option>
          {universities.map((u) => (
            <option key={u._id} value={u._id}>
              {u.shortName} – {u.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Search Notices
        </button>
      </form>

      {loading ? (
        <div className="mt-8 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          No published notices found for this university/category filter.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {notices.map((n) => (
            <div
              key={n._id}
              onClick={() => setActiveNotice(n)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {n.university?.shortName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {n.category.replace(/_/g, ' ')}
                  </span>
                  <VerificationBadge status={n.verificationStatus} />
                </div>
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(n.publicationDate || n.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-slate-900 flex items-center gap-2">
                <Bell className="h-4 w-4 text-indigo-600 shrink-0" />
                {n.title}
              </h2>
              {n.description && (
                <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{n.description}</p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-4">
                  {n.deadlineDate && (
                    <span className="font-semibold text-rose-600">
                      Deadline: {new Date(n.deadlineDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <span className="font-semibold text-indigo-600">Read Notice →</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In-App Notice Reader Modal */}
      {activeNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  {activeNotice.university?.shortName} – {activeNotice.university?.name}
                </span>
                <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                  {activeNotice.category.replace(/_/g, ' ')}
                </span>
                <VerificationBadge status={activeNotice.verificationStatus} />
              </div>
              <button
                onClick={() => setActiveNotice(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h2 className="text-xl font-bold text-slate-900">{activeNotice.title}</h2>
            <div className="text-xs text-slate-500">
              Published: {new Date(activeNotice.publicationDate || activeNotice.createdAt).toLocaleString()}
              {activeNotice.deadlineDate && (
                <span className="ml-4 font-semibold text-rose-600">
                  Deadline: {new Date(activeNotice.deadlineDate).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line max-h-72 overflow-y-auto">
              {activeNotice.description || 'No additional description provided for this notice.'}
            </div>

            <div className="flex items-center justify-between pt-2">
              {activeNotice.officialSourceUrl ? (
                <a
                  href={activeNotice.officialSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View Original Official Document <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span />
              )}
              <button
                onClick={() => setActiveNotice(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
