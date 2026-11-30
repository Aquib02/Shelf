import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Building2, BookOpen, FileText, ArrowRight, MapPin, Lock } from 'lucide-react';
import { universityService } from '../../services/university.service';
import { resourceService } from '../../services/resource.service';
import VerificationBadge from '../../components/VerificationBadge';
import { useSiteConfig } from '../../context/ThemeContext';

const DEFAULT_SECTION_LIST = [
  { key: 'hero', title: 'Hero & Global Search' },
  { key: 'categories', title: 'Explore Resource Categories' },
  { key: 'universities', title: 'Browse Universities' },
  { key: 'recent_resources', title: 'Recently Uploaded Resources' },
  { key: 'popular_pyqs', title: 'Popular Previous Year Papers' },
  { key: 'faq', title: 'Frequently Asked Questions' },
];

const FAQS = [
  {
    q: 'Is Shelf completely free for students?',
    a: 'Yes. Shelf has zero ads, zero paid subscriptions, and zero paid downloads.',
  },
  {
    q: 'Why do I need to sign in before opening or downloading a PDF?',
    a: 'Guests can explore universities and search all resource listings freely. Signing in protects document storage from automated scraping and enables bookmarks and history.',
  },
  {
    q: 'Which universities are supported?',
    a: 'Shelf is multi-university by design. Super Admins can add any university, course, branch, and academic structure dynamically.',
  },
];

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [popularPyqs, setPopularPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { pages, sections, loaded: cmsLoaded } = useSiteConfig();
  const homePage = pages?.home;

  useEffect(() => {
    if (homePage?.seoTitle) {
      document.title = homePage.seoTitle;
    }
  }, [homePage?.seoTitle]);

  useEffect(() => {
    Promise.all([
      universityService.list({ limit: 8 }),
      resourceService.listCategories(),
      resourceService.listPublished({ sort: 'latest', limit: 4 }),
      resourceService.listPublished({ categorySlug: 'pyqs', sort: 'popular', limit: 4 }),
    ])
      .then(([uRes, cRes, rRes, pRes]) => {
        setUniversities(uRes.data.universities || []);
        setCategories(cRes.data.categories || []);
        setRecentResources(rRes.data.resources || []);
        setPopularPyqs(pRes.data.resources || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      resourceService
        .suggestions(q)
        .then((res) => setSuggestions(res.data.suggestions || []))
        .catch(() => setSuggestions([]));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSuggestions([]);
    navigate(`/resources?q=${encodeURIComponent(search.trim())}`);
  };

  const activeSections = cmsLoaded ? sections : DEFAULT_SECTION_LIST;

  const renderSection = (section) => {
    switch (section.key) {
      case 'hero':
        return (
          <section key="hero" className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-blue-900 text-white">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:py-20 sm:px-6 lg:px-8 text-center">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-indigo-100 ring-1 ring-white/20">
                100% Free • Multi-University • No Ads
              </span>
              <h1 className="mt-4 sm:mt-5 text-2xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {homePage?.title || 'Your Academic World, All in One Place.'}
              </h1>
              <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-sm text-indigo-100 sm:text-lg whitespace-pre-line">
                {homePage?.publishedContent?.body ||
                  'Discover books, previous year papers, notes and official notices from one centralized platform.'}
              </p>

              <form onSubmit={handleSearch} className="relative mx-auto mt-8 max-w-2xl text-left">
                <div className="flex items-center rounded-2xl bg-white p-2 shadow-xl">
                  <Search className="ml-3 h-5 w-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder='Try "AKTU B.Tech CSE DBMS PYQ 2024" or subject code...'
                    className="w-full px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shrink-0"
                  >
                    Search
                  </button>
                </div>

                {suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 z-20 mt-2 rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
                    {suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSuggestions([]);
                          navigate(`/resources?q=${encodeURIComponent(s.query)}`);
                        }}
                        className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50"
                      >
                        <span className="truncate">{s.label}</span>
                        <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-[10px] uppercase text-slate-500">
                          {s.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </form>
            </div>
          </section>
        );

      case 'categories':
        return (
          <section key="categories" className="mx-auto max-w-7xl px-4 py-6 sm:py-12 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {section.title || 'Explore Resource Categories'}
              </h2>
              <Link to="/resources" className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 shrink-0">
                Browse all
              </Link>
            </div>
            <div className="mt-3 sm:mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/resources?categorySlug=${cat.slug}`}
                  className="flex sm:block items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm transition hover:border-indigo-300 hover:shadow"
                >
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="sm:mt-3 text-xs sm:text-sm font-semibold text-slate-800 line-clamp-2">{cat.name}</div>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'universities':
        return (
          <section key="universities" className="mx-auto max-w-7xl px-4 py-6 sm:py-12 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900">
                  {section.title || 'Browse Universities'}
                </h2>
                <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">Select a university to explore courses and subjects.</p>
              </div>
              <Link
                to="/universities"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 shrink-0"
              >
                View all <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
            </div>

            {loading ? (
              <div className="mt-4 sm:mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 sm:h-36 animate-pulse rounded-xl bg-slate-200" />
                ))}
              </div>
            ) : (
              <div className="mt-4 sm:mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {universities.map((uni) => (
                  <Link
                    key={uni._id}
                    to={`/universities/${uni.slug}`}
                    className="group rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-indigo-50 text-indigo-600">
                        <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <span className="rounded-md bg-slate-100 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-slate-700">
                        {uni.shortName}
                      </span>
                    </div>
                    <h3 className="mt-2.5 sm:mt-4 text-xs sm:text-base font-semibold text-slate-900 group-hover:text-indigo-600 line-clamp-2">
                      {uni.name}
                    </h3>
                    <p className="mt-1.5 sm:mt-2 flex items-center gap-1 text-[11px] sm:text-xs text-slate-500">
                      <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                      <span className="truncate">{uni.city}, {uni.state}</span>
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );

      case 'recent_resources':
        if (recentResources.length === 0) return null;
        return (
          <section key="recent_resources" className="mx-auto max-w-7xl px-4 pb-7 sm:pb-12 sm:px-6 lg:px-8">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {section.title || 'Recently Uploaded Resources'}
            </h2>
            <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recentResources.map((r) => (
                <Link
                  key={r._id}
                  to={`/resources/${r._id}`}
                  className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between gap-1">
                    <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
                    <VerificationBadge status={r.verificationStatus} />
                  </div>
                  <h3 className="mt-2 sm:mt-3 text-xs sm:text-base font-semibold text-slate-900 line-clamp-2">{r.title}</h3>
                  <p className="mt-1 text-[11px] sm:text-xs text-slate-500 truncate">
                    {r.university?.shortName} • {r.course?.shortName}
                  </p>
                  <div className="mt-2 sm:mt-3 flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-indigo-600">
                    <Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> View Resource
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'popular_pyqs':
        if (popularPyqs.length === 0) return null;
        return (
          <section key="popular_pyqs" className="mx-auto max-w-7xl px-4 pb-7 sm:pb-12 sm:px-6 lg:px-8">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {section.title || 'Popular Previous Year Papers'}
            </h2>
            <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {popularPyqs.map((r) => (
                <Link
                  key={r._id}
                  to={`/resources/${r._id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300"
                >
                  <VerificationBadge status={r.verificationStatus} />
                  <h3 className="mt-3 font-semibold text-slate-900 line-clamp-2">{r.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {r.university?.shortName} • {r.examYear || 'PYQ'}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'faq':
        return (
          <section key="faq" className="border-t border-slate-200 bg-white py-12">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold text-slate-900 text-center">
                {section.title || 'Frequently Asked Questions'}
              </h2>
              <div className="mt-6 space-y-4">
                {FAQS.map((item) => (
                  <div key={item.q} className="rounded-xl border border-slate-200 p-5">
                    <h3 className="font-semibold text-slate-900">{item.q}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{item.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      {activeSections.map(renderSection)}
      {activeSections.length === 0 && (
        <div className="mx-auto max-w-3xl px-4 py-20 text-center text-slate-600">
          <h1 className="text-2xl font-bold text-slate-900">
            {homePage?.title || 'Shelf'}
          </h1>
          <p className="mt-2 text-sm whitespace-pre-line">
            {homePage?.publishedContent?.body || 'All homepage sections are currently hidden in Website CMS.'}
          </p>
        </div>
      )}
    </div>
  );
}
