import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, LayoutGrid, List, Lock, Search } from 'lucide-react';
import { resourceService } from '../../services/resource.service';
import { universityService } from '../../services/university.service';
import { useAuth } from '../../context/AuthContext';
import VerificationBadge from '../../components/VerificationBadge';

export default function ResourcesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [universityId, setUniversityId] = useState(searchParams.get('universityId') || '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('categorySlug') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');
  const [viewMode, setViewMode] = useState('card');

  const [resources, setResources] = useState([]);
  const [parsedFilters, setParsedFilters] = useState({});
  const [universities, setUniversities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([universityService.list({ limit: 100 }), resourceService.listCategories()]).then(
      ([uRes, cRes]) => {
        setUniversities(uRes.data.universities || []);
        setCategories(cRes.data.categories || []);
      }
    );
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const u = searchParams.get('universityId') || '';
    const courseId = searchParams.get('courseId') || '';
    const branchId = searchParams.get('branchId') || '';
    const academicPeriodId = searchParams.get('academicPeriodId') || '';
    const sub = searchParams.get('subjectId') || '';
    const c = searchParams.get('categorySlug') || '';
    const s = searchParams.get('sort') || 'relevance';
    setQuery(q);
    setUniversityId(u);
    setCategorySlug(c);
    setSort(s);

    setLoading(true);
    resourceService
      .search({
        q,
        universityId: u || undefined,
        courseId: courseId || undefined,
        branchId: branchId || undefined,
        academicPeriodId: academicPeriodId || undefined,
        subjectId: sub || undefined,
        categorySlug: c || undefined,
        sort: s,
      })
      .then((res) => {
        setResources(res.data.resources || []);
        setParsedFilters(res.data.parsedFilters || {});
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  const applyFilters = (e) => {
    if (e) e.preventDefault();
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (universityId) next.universityId = universityId;
    if (categorySlug) next.categorySlug = categorySlug;
    if (sort) next.sort = sort;
    setSearchParams(next);
  };

  const handleAccessClick = (resourceId) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/resources/${resourceId}`)}`);
      return;
    }
    navigate(`/resources/${resourceId}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Academic Resources</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search across all universities. Sign in to preview or download documents.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('card')}
            className={`rounded-lg p-2 border ${
              viewMode === 'card' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300'
            }`}
            title="Card View"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`rounded-lg p-2 border ${
              viewMode === 'list' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300'
            }`}
            title="List View"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <form
        onSubmit={applyFilters}
        className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-5"
      >
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search e.g. "AKTU B.Tech CSE DBMS PYQ 2024"'
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={universityId}
          onChange={(e) => setUniversityId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Universities</option>
          {universities.map((u) => (
            <option key={u._id} value={u._id}>{u.shortName} – {u.name}</option>
          ))}
        </select>
        <select
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="relevance">Relevance</option>
            <option value="latest">Latest Uploads</option>
            <option value="popular">Most Downloaded</option>
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go
          </button>
        </div>
      </form>

      {/* Parsed NLP Filter Chips */}
      {(parsedFilters.university || parsedFilters.course || parsedFilters.categorySlug || parsedFilters.examYear) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold">Detected filters:</span>
          {parsedFilters.university && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700">
              University: {parsedFilters.university}
            </span>
          )}
          {parsedFilters.course && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700">
              Course: {parsedFilters.course}
            </span>
          )}
          {parsedFilters.categorySlug && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700">
              Category: {parsedFilters.categorySlug}
            </span>
          )}
          {parsedFilters.examYear && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700">
              Year: {parsedFilters.examYear}
            </span>
          )}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          No published resources matched your search.
        </div>
      ) : viewMode === 'card' ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((r) => (
            <div
              key={r._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                    <FileText className="h-3.5 w-3.5 text-indigo-600" />
                    {r.fileFormat}
                  </span>
                  <VerificationBadge status={r.verificationStatus} />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 line-clamp-2">{r.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600">
                  {r.university?.shortName} • {r.course?.shortName}
                  {r.subject ? ` • ${r.subject.name}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-500">{r.category?.name}</p>
              </div>
              <button
                onClick={() => handleAccessClick(r._id)}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {!isAuthenticated && <Lock className="h-3.5 w-3.5" />}
                {isAuthenticated ? 'Preview & Download' : 'Sign in to Access'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">University</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resources.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.title}</td>
                  <td className="px-4 py-3 text-slate-600">{r.university?.shortName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.category?.name}</td>
                  <td className="px-4 py-3">
                    <VerificationBadge status={r.verificationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleAccessClick(r._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      {!isAuthenticated && <Lock className="h-3 w-3" />}
                      Access
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
