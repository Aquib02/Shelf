import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, MapPin, Search } from 'lucide-react';
import { universityService } from '../../services/university.service';

export default function UniversitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearch(q);
    setLoading(true);
    universityService
      .list({ search: q, limit: 50 })
      .then((res) => setUniversities(res.data.universities || []))
      .catch(() => setUniversities([]))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(search.trim() ? { search: search.trim() } : {});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Universities</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Select a university to explore its courses, branches, semesters, subjects, and free resources.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex w-full sm:w-80 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter universities..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : universities.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          No universities matched your search.
        </div>
      ) : (
        <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-3 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {universities.map((uni) => (
            <Link
              key={uni._id}
              to={`/universities/${uni.slug}`}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {uni.code}
                </span>
              </div>
              <h2 className="mt-3 sm:mt-4 text-base sm:text-lg font-bold text-slate-900">{uni.name}</h2>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {uni.city}, {uni.state}, {uni.country}
              </p>
              {uni.description && (
                <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 line-clamp-2">{uni.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
