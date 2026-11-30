import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { universityService } from '../services/university.service';

export default function GuidedResourceFinder({ universities = [], onSearch }) {
  const navigate = useNavigate();
  const [universityId, setUniversityId] = useState('');
  const [tree, setTree] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [year, setYear] = useState('');
  const [periodId, setPeriodId] = useState('');

  useEffect(() => {
    if (!universityId) {
      setTree(null);
      return;
    }
    universityService
      .getStructure(universityId)
      .then((res) => setTree(res.data))
      .catch(() => setTree(null));
  }, [universityId]);

  const courses = tree?.courses || [];
  const selectedCourseObj = courses.find((c) => c._id === courseId);
  const branches = (tree?.branches || []).filter((b) => !courseId || b.course === courseId);
  const usesBranches = tree?.structure?.usesBranches !== false && branches.length > 0;

  const totalYears = selectedCourseObj?.durationUnit === 'years' ? selectedCourseObj.durationValue : 4;
  const yearOptions = Array.from({ length: totalYears }, (_, i) => i + 1);

  const periods = (tree?.periods || []).filter((p) => {
    if (courseId && p.course && p.course !== courseId) return false;
    if (year) {
      if (p.periodType === 'annual' || p.periodType === 'year') {
        return p.periodNumber === Number(year);
      }
      return Math.ceil(p.periodNumber / 2) === Number(year);
    }
    return true;
  });

  const handleGo = (e) => {
    e.preventDefault();
    if (!universityId) return;
    if (onSearch) {
      const matchingPeriodIds = year && !periodId ? periods.map((p) => p._id) : [];
      onSearch({
        universityId,
        courseId,
        branchId,
        year,
        academicPeriodId: periodId,
        matchingPeriodIds,
      });
      return;
    }
    const params = new URLSearchParams({ universityId });
    if (courseId) params.set('courseId', courseId);
    if (branchId) params.set('branchId', branchId);
    if (periodId) params.set('academicPeriodId', periodId);
    navigate(`/resources?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleGo}
      className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-2">
        <Compass className="h-5 w-5 text-indigo-600" />
        <h2 className="text-base font-bold text-slate-900">Guided Resource Finder</h2>
        <span className="hidden sm:inline text-xs text-slate-500">
          University → Course → Branch → Year → Semester → Resources
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end">
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">1. University</label>
          <select
            required
            value={universityId}
            onChange={(e) => {
              setUniversityId(e.target.value);
              setCourseId('');
              setBranchId('');
              setYear('');
              setPeriodId('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
          >
            <option value="">Select University *</option>
            {universities.map((u) => (
              <option key={u._id} value={u._id}>
                {u.shortName} – {u.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">2. Course</label>
          <select
            disabled={!universityId}
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setBranchId('');
              setYear('');
              setPeriodId('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Select Course</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.shortName} – {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">3. Branch</label>
          <select
            disabled={!courseId || !usesBranches}
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">{usesBranches ? 'Select Branch' : 'N/A'}</option>
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.shortName} – {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">4. Year</label>
          <select
            disabled={!courseId}
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPeriodId('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Select Year</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">5. Semester</label>
          <select
            disabled={!courseId}
            value={periodId}
            onChange={(e) => setPeriodId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Select Semester</option>
            {periods.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={!universityId}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Resources <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
