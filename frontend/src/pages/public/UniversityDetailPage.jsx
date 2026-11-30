import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  GitBranch,
  GraduationCap,
  Lock,
  MapPin,
  ScrollText,
} from 'lucide-react';
import { universityService } from '../../services/university.service';
import { resourceService } from '../../services/resource.service';
import { noticeService } from '../../services/notice.service';
import { useAuth } from '../../context/AuthContext';
import VerificationBadge from '../../components/VerificationBadge';

const TABS = [
  { key: 'explore', label: 'Courses & Subjects', icon: GraduationCap },
  { key: 'pyqs', label: 'PYQs', icon: FileText },
  { key: 'syllabus', label: 'Syllabus', icon: ScrollText },
  { key: 'resources', label: 'Books, Notes & More', icon: FolderOpen },
  { key: 'updates', label: 'Circulars, Notices & Updates', icon: Bell },
];

export default function UniversityDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('explore');
  const [university, setUniversity] = useState(null);
  const [tree, setTree] = useState(null);
  const [allSubjects, setAllSubjects] = useState([]);
  const [resources, setResources] = useState([]);
  const [notices, setNotices] = useState([]);
  const [updateCatFilter, setUpdateCatFilter] = useState('');
  const [activeItem, setActiveItem] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');

    universityService
      .getByIdOrSlug(idOrSlug)
      .then(async (res) => {
        const uni = res.data.university;
        setUniversity(uni);
        const [structRes, subRes, resRes, notRes] = await Promise.allSettled([
          universityService.getStructure(uni._id),
          universityService.getSubjects(uni._id),
          resourceService.listPublished({ universityId: uni._id, limit: 200 }),
          noticeService.listPublished({ universityId: uni._id, limit: 50 }),
        ]);

        if (structRes.status === 'fulfilled') setTree(structRes.value.data);
        if (subRes.status === 'fulfilled') setAllSubjects(subRes.value.data.subjects || []);
        if (resRes.status === 'fulfilled') setResources(resRes.value.data.resources || []);
        if (notRes.status === 'fulfilled') setNotices(notRes.value.data.notices || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'University not found.'))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  const handleResourceAccess = (resourceId) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/resources/${resourceId}`)}`);
      return;
    }
    navigate(`/resources/${resourceId}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-40 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error || !university) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center">
        <p className="text-slate-700 font-medium">{error || 'University not found.'}</p>
        <Link to="/universities" className="mt-4 inline-block text-sm font-semibold text-indigo-600">
          Back to Universities
        </Link>
      </div>
    );
  }

  const courses = tree?.courses || [];
  const branches = tree?.branches || [];
  const periods = tree?.periods || [];

  const courseParam = searchParams.get('course') || '';
  const branchParam = searchParams.get('branch') || '';
  const periodParam = searchParams.get('period') || '';
  const subjectParam = searchParams.get('subject') || '';

  const selectedCourse = courses.find((c) => c._id === courseParam) || null;
  const selectedBranch = branches.find((b) => b._id === branchParam) || null;
  const selectedPeriod = periods.find((p) => p._id === periodParam) || null;
  const selectedSubject = allSubjects.find((s) => s._id === subjectParam) || null;

  const resetDrilldown = () => setSearchParams({});
  const selectCourse = (c) => setSearchParams(c ? { course: c._id } : {});
  const selectBranch = (b) => {
    if (!courseParam) return;
    setSearchParams(b ? { course: courseParam, branch: b._id } : { course: courseParam });
  };
  const selectPeriod = (p) => {
    if (!courseParam) return;
    const next = { course: courseParam };
    if (branchParam) next.branch = branchParam;
    if (p) next.period = p._id;
    setSearchParams(next);
  };
  const selectSubject = (s) => {
    if (!courseParam) return;
    const next = { course: courseParam };
    if (branchParam) next.branch = branchParam;
    if (periodParam) next.period = periodParam;
    if (s) next.subject = s._id;
    setSearchParams(next);
  };

  const courseBranches = selectedCourse
    ? branches.filter((b) => b.course === selectedCourse._id)
    : [];
  const usesBranches = tree?.structure?.usesBranches !== false && courseBranches.length > 0;

  const coursePeriods = selectedCourse
    ? periods.filter((p) => !p.course || p.course === selectedCourse._id)
    : [];

  const filteredSubjects = allSubjects.filter((s) => {
    if (selectedCourse && s.course?._id !== selectedCourse._id) return false;
    if (selectedBranch && s.branch?._id !== selectedBranch._id) return false;
    if (selectedPeriod && s.academicPeriod?._id !== selectedPeriod._id) return false;
    return true;
  });

  const subjectResources = selectedSubject
    ? resources.filter((r) => r.subject?._id === selectedSubject._id)
    : [];

  const pyqResources = resources.filter((r) => r.categorySlug === 'pyqs');
  const syllabusResources = resources.filter((r) => r.categorySlug === 'syllabus');
  const otherResources = resources.filter(
    (r) => r.categorySlug !== 'pyqs' && r.categorySlug !== 'syllabus'
  );

  const combinedUpdates = notices
    .map((n) => ({
      id: `not-${n._id}`,
      title: n.title,
      description: n.description,
      category: n.category,
      date: n.publicationDate || n.createdAt,
      badge: n.verificationStatus,
      documentUrl: n.officialSourceUrl,
      sourceUrl: n.officialSourceUrl,
    }))
    .filter((item) => !updateCatFilter || item.category === updateCatFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const renderResourceGrid = (items, emptyText) =>
    items.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
        {emptyText}
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <div
            key={r._id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <FileText className="h-3.5 w-3.5 text-indigo-600" />
                  {r.category?.name || r.fileFormat?.toUpperCase()}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  FREE
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 line-clamp-2">{r.title}</h3>
              <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                {r.description ||
                  `${university.shortName} • ${r.course?.shortName || ''}${r.examYear ? ` • ${r.examYear}` : ''}`}
              </p>
              <div className="mt-3">
                <VerificationBadge status={r.verificationStatus} />
              </div>
            </div>
            <button
              onClick={() => handleResourceAccess(r._id)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
            >
              {isAuthenticated ? <Download className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {isAuthenticated ? 'Download / Preview Free' : 'Sign in to Download Free'}
            </button>
          </div>
        ))}
      </div>
    );

  // Determine current drill-down step
  const currentStep = !selectedCourse
    ? 'course'
    : usesBranches && !selectedBranch
    ? 'branch'
    : !selectedPeriod
    ? 'semester'
    : !selectedSubject
    ? 'subject'
    : 'resources';

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:py-8 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
      <Link
        to="/universities"
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All Universities
      </Link>

      {/* University Header Card */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-bold text-indigo-700">
                {university.shortName}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-medium text-slate-600 capitalize">
                {tree?.structure?.systemType || 'semester'} system
              </span>
            </div>
            <h1 className="mt-2 sm:mt-3 text-lg font-bold text-slate-900 sm:text-3xl">{university.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm text-slate-500">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              {university.city}, {university.state}, {university.country}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {university.officialWebsite && (
              <a
                href={university.officialWebsite}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Official Website <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {university.examinationPortal && (
              <a
                href={university.examinationPortal}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Exam Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* University Hub Tabs */}
      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto border-b border-slate-200 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const count =
            t.key === 'explore'
              ? courses.length
              : t.key === 'pyqs'
              ? pyqResources.length
              : t.key === 'syllabus'
              ? syllabusResources.length
              : t.key === 'resources'
              ? otherResources.length
              : combinedUpdates.length;

          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 5-STEP VISUAL CARD DRILL-DOWN */}
      {activeTab === 'explore' && (
        <div className="space-y-6">
          {/* Interactive Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
            <button
              onClick={resetDrilldown}
              className={`font-medium hover:text-indigo-600 ${!selectedCourse ? 'text-slate-900 font-semibold' : ''}`}
            >
              {university.shortName} Courses
            </button>

            {selectedCourse && (
              <>
                <ChevronRight className="h-4 w-4" />
                <button
                  onClick={() => selectCourse(selectedCourse)}
                  className={`font-medium hover:text-indigo-600 ${
                    currentStep === 'branch' || (currentStep === 'semester' && !usesBranches)
                      ? 'text-slate-900 font-semibold'
                      : ''
                  }`}
                >
                  {selectedCourse.shortName}
                </button>
              </>
            )}

            {selectedBranch && (
              <>
                <ChevronRight className="h-4 w-4" />
                <button
                  onClick={() => selectBranch(selectedBranch)}
                  className={`font-medium hover:text-indigo-600 ${
                    currentStep === 'semester' ? 'text-slate-900 font-semibold' : ''
                  }`}
                >
                  {selectedBranch.shortName}
                </button>
              </>
            )}

            {selectedPeriod && (
              <>
                <ChevronRight className="h-4 w-4" />
                <button
                  onClick={() => selectPeriod(selectedPeriod)}
                  className={`font-medium hover:text-indigo-600 ${
                    currentStep === 'subject' ? 'text-slate-900 font-semibold' : ''
                  }`}
                >
                  {selectedPeriod.name}
                </button>
              </>
            )}

            {selectedSubject && (
              <>
                <ChevronRight className="h-4 w-4" />
                <span className="font-semibold text-slate-900">{selectedSubject.code}</span>
              </>
            )}
          </nav>

          {/* STEP 1: COURSES GRID */}
          {currentStep === 'course' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Select Your Course</h2>
                <p className="text-sm text-slate-600">Choose your degree program in {university.shortName}.</p>
              </div>
              {courses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No courses added for {university.shortName} yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {courses.map((c) => {
                    const bCount = branches.filter((b) => b.course === c._id).length;
                    const pCount = periods.filter((p) => !p.course || p.course === c._id).length;
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => selectCourse(c)}
                        className="group flex flex-col items-center rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 text-center shadow-sm transition hover:border-indigo-400 hover:shadow-md"
                      >
                        <div className="flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-indigo-50 text-indigo-600">
                          <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <h3 className="mt-2.5 sm:mt-4 text-sm sm:text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                          {c.shortName}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1">({c.name})</p>
                        <p className="mt-1 sm:mt-2 text-[11px] sm:text-xs text-slate-600 hidden sm:block">
                          {c.durationValue} {c.durationUnit} • {c.degreeLevel} program ({university.shortName})
                        </p>
                        <span className="mt-2.5 sm:mt-4 inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-indigo-600">
                          {pCount} {tree?.structure?.periodLabel || 'Semesters'} • {bCount} branches →
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: BRANCHES GRID */}
          {currentStep === 'branch' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedCourse.shortName} — Select Branch</h2>
                <p className="text-sm text-slate-600">Choose your specialization or stream.</p>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courseBranches.map((b) => {
                  const subCount = allSubjects.filter(
                    (s) => s.course?._id === selectedCourse._id && s.branch?._id === b._id
                  ).length;
                  return (
                    <button
                      key={b._id}
                      type="button"
                      onClick={() => selectBranch(b)}
                      className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <GitBranch className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                        {b.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {b.shortName} • Notes, PYQs and study material ({university.shortName})
                      </p>
                      <span className="mt-4 text-xs font-semibold text-indigo-600">
                        {coursePeriods.length} Semesters • {subCount} subjects available →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: SEMESTERS GRID */}
          {currentStep === 'semester' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedCourse.shortName}
                  {selectedBranch ? ` • ${selectedBranch.shortName}` : ''} — Select {tree?.structure?.periodLabel || 'Semester'}
                </h2>
                <p className="text-sm text-slate-600">Choose your semester to see subjects.</p>
              </div>
              {coursePeriods.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No semesters configured yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {coursePeriods.map((p) => {
                    const subCount = allSubjects.filter(
                      (s) =>
                        s.course?._id === selectedCourse._id &&
                        (!selectedBranch || s.branch?._id === selectedBranch._id) &&
                        s.academicPeriod?._id === p._id
                    ).length;
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => selectPeriod(p)}
                        className="group flex flex-col items-center rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 text-center shadow-sm transition hover:border-indigo-400 hover:shadow-md"
                      >
                        <div className="flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-indigo-50 text-indigo-600">
                          <Calendar className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <h3 className="mt-2.5 sm:mt-4 text-sm sm:text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                          {p.name}
                        </h3>
                        <span className="mt-2 sm:mt-3 inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-indigo-600">
                          {subCount} subjects →
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: SUBJECTS GRID */}
          {currentStep === 'subject' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {selectedBranch ? `${selectedBranch.shortName} — ` : `${selectedCourse.shortName} — `}
                  {selectedPeriod.name}
                </h2>
                <p className="text-sm text-slate-600">
                  Select a subject to view notes, papers, question banks and more.
                </p>
              </div>
              {filteredSubjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No subjects added for this semester yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSubjects.map((sub) => {
                    const resCount = resources.filter((r) => r.subject?._id === sub._id).length;
                    return (
                      <button
                        key={sub._id}
                        type="button"
                        onClick={() => selectSubject(sub)}
                        className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md"
                      >
                        <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                          {sub.code}
                        </span>
                        <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600">
                          {sub.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                          {sub.description || `${selectedCourse.shortName} • ${selectedPeriod.name}`}
                        </p>
                        <span className="mt-4 text-xs font-semibold text-indigo-600">
                          {resCount} {resCount === 1 ? 'resource' : 'resources'} available →
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: STUDY RESOURCES GRID */}
          {currentStep === 'resources' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Study Resources — {selectedSubject.code} ({selectedSubject.name})
                </h2>
                <p className="text-sm text-slate-600">
                  Notes, papers, solutions, question banks, and official links — 100% free.
                </p>
              </div>
              {renderResourceGrid(
                subjectResources,
                `No resources uploaded yet for ${selectedSubject.code} – ${selectedSubject.name}.`
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PYQS */}
      {activeTab === 'pyqs' &&
        renderResourceGrid(pyqResources, `No Previous Year Question Papers published yet for ${university.shortName}.`)}

      {/* TAB 3: SYLLABUS */}
      {activeTab === 'syllabus' &&
        renderResourceGrid(syllabusResources, `No Syllabus documents published yet for ${university.shortName}.`)}

      {/* TAB 4: BOOKS, NOTES & MORE */}
      {activeTab === 'resources' &&
        renderResourceGrid(otherResources, `No Books, Notes, or other resources published yet for ${university.shortName}.`)}

      {/* TAB 5: CIRCULARS, NOTICES & UPDATES */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { value: '', label: 'All Notices' },
              { value: 'exam_notification', label: 'Exam Notifications' },
              { value: 'timetable', label: 'Timetables' },
              { value: 'admit_card', label: 'Admit Cards' },
              { value: 'result', label: 'Results' },
              { value: 'registration_deadline', label: 'Registration' },
              { value: 'academic_calendar', label: 'Calendars' },
              { value: 'circular', label: 'Circulars' },
            ].map((c) => (
              <button
                key={c.value || 'all'}
                onClick={() => setUpdateCatFilter(c.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  updateCatFilter === c.value
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {combinedUpdates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
              No published circulars, notices, or updates for {university.shortName} yet.
            </div>
          ) : (
            <div className="space-y-3">
              {combinedUpdates.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveItem(item)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                        {university.shortName}
                      </span>
                      <span className="rounded bg-slate-100 px-2.5 py-0.5 font-medium capitalize text-slate-700">
                        {String(item.category).replace(/[-_]/g, ' ')}
                      </span>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 capitalize">
                        {item.badge}
                      </span>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-bold text-slate-900">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">{item.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="text-xs font-semibold text-indigo-700">{university.name}</div>
            <h2 className="text-xl font-bold text-slate-900">{activeItem.title}</h2>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 max-h-64 overflow-y-auto whitespace-pre-line">
              {activeItem.description || 'Open the official document below for full details.'}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-3">
                {activeItem.documentUrl && (
                  <a
                    href={activeItem.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Open / Download Document <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <button
                onClick={() => setActiveItem(null)}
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
