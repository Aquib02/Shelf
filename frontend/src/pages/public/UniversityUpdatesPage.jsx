import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, Calendar, ExternalLink, FileText, Search, Sparkles, X } from 'lucide-react';
import { monitoringService } from '../../services/monitoring.service';
import { universityService } from '../../services/university.service';

export default function UniversityUpdatesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category') || '';
  const universityId = searchParams.get('universityId') || '';
  const branch = searchParams.get('branch') || '';
  const from = searchParams.get('from') || '';
  const search = searchParams.get('search') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [universityInput, setUniversityInput] = useState(universityId);
  const [branchInput, setBranchInput] = useState(branch);
  const [fromInput, setFromInput] = useState(from);

  const [updates, setUpdates] = useState([]);
  const [categories, setCategories] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeUpdate, setActiveUpdate] = useState(null);

  useEffect(() => {
    setSearchInput(search);
    setUniversityInput(universityId);
    setBranchInput(branch);
    setFromInput(from);
  }, [search, universityId, branch, from]);

  useEffect(() => {
    Promise.all([monitoringService.listCategories(), universityService.list({ limit: 100 })])
      .then(([cRes, uRes]) => {
        setCategories(cRes.data.categories || []);
        setUniversities(uRes.data.universities || []);
      })
      .catch(() => {});
  }, []);

  const applyFilters = (overrides = {}, resetPage = true) => {
    const next = {
      category,
      universityId: universityInput,
      branch: branchInput.trim(),
      from: fromInput,
      search: searchInput.trim(),
      page: resetPage ? 1 : page,
      ...overrides,
    };
    const clean = {};
    if (next.category) clean.category = next.category;
    if (next.universityId) clean.universityId = next.universityId;
    if (next.branch) clean.branch = next.branch;
    if (next.from) clean.from = next.from;
    if (next.search) clean.search = next.search;
    if (next.page && next.page > 1) clean.page = String(next.page);
    setSearchParams(clean);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    monitoringService
      .listPublishedUpdates({
        category: category || undefined,
        universityId: universityId || undefined,
        branch: branch || undefined,
        from: from || undefined,
        search: search.trim() || undefined,
        page,
        limit: 12,
      })
      .then((res) => {
        if (cancelled) return;
        setUpdates(res.data.updates || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
      })
      .catch(() => {
        if (cancelled) return;
        setUpdates([]);
        setTotalPages(1);
        setErrorMsg('Failed to load updates. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category, universityId, branch, from, search, page]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">University Updates</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified circulars, syllabi, exam schedules, results, calendars, and student updates.
        </p>
      </div>

      {/* Category Pills */}
      <div className="mt-5 flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => applyFilters({ category: '' })}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            category === '' ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
          }`}
        >
          Latest Updates
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => applyFilters({ category: c.slug })}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              category === c.slug ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters();
        }}
        className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-6"
      >
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search circulars, syllabus, exams..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={universityInput}
          onChange={(e) => setUniversityInput(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Universities</option>
          {universities.map((u) => (
            <option key={u._id} value={u._id}>
              {u.shortName} – {u.name}
            </option>
          ))}
        </select>
        <input
          placeholder="Branch (CSE, ECE...)"
          value={branchInput}
          onChange={(e) => setBranchInput(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={fromInput}
          onChange={(e) => setFromInput(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Filter
        </button>
      </form>

      {errorMsg && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : updates.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          No published updates found for the selected filters.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {updates.map((u) => (
            <div
              key={u._id}
              onClick={() => setActiveUpdate(u)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {u.university?.shortName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {u.category.replace(/-/g, ' ')}
                  </span>
                  {u.isRevised ? (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                      Revised (v{u.version})
                    </span>
                  ) : (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      New
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(u.publishedDate || u.publishedAt || u.detectedAt).toLocaleDateString()}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-slate-900 flex items-center gap-2">
                <Bell className="h-4 w-4 text-indigo-600 shrink-0" />
                {u.title}
              </h2>

              {u.aiSummary && (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-indigo-50/70 p-2.5 text-xs text-indigo-950">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>AI Summary:</strong> {u.aiSummary}
                  </span>
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-slate-500">
                <span>
                  {[u.affectedCourse, u.branch, u.semester].filter(Boolean).join(' • ') || 'General Update'}
                </span>
                <span className="font-semibold text-indigo-600 inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> View Details & Document →
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => applyFilters({ page: page - 1 }, false)}
            className="rounded border px-3 py-1 text-sm disabled:opacity-40"
          >
            Prev
          </button>
          <span className="px-3 py-1 text-sm text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => applyFilters({ page: page + 1 }, false)}
            className="rounded border px-3 py-1 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Detail & Document Preview Modal */}
      {activeUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                  {activeUpdate.university?.name}
                </span>
                {activeUpdate.isRevised && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                    Revised v{activeUpdate.version}
                  </span>
                )}
              </div>
              <button onClick={() => setActiveUpdate(null)} className="rounded p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{activeUpdate.title}</h2>
            {activeUpdate.aiSummary && (
              <div className="rounded-lg bg-indigo-50 p-3 text-xs text-indigo-950">
                <strong>AI-Generated Summary (verify with official document):</strong> {activeUpdate.aiSummary}
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 max-h-60 overflow-y-auto whitespace-pre-line">
              {activeUpdate.description || 'Open the official document below for complete details.'}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex gap-3">
                {activeUpdate.documentUrl && (
                  <a
                    href={activeUpdate.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Open / Download Document ({activeUpdate.documentFormat?.toUpperCase()})
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={activeUpdate.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Official Source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <button
                onClick={() => setActiveUpdate(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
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
