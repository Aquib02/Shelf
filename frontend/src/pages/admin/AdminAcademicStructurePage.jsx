import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileSpreadsheet, Link2, Pencil, Trash2 } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import AcademicBulkImportModal from '../../components/AcademicBulkImportModal';

export default function AdminAcademicStructurePage() {
  const [universities, setUniversities] = useState([]);
  const [selectedUni, setSelectedUni] = useState('');
  const [courses, setCourses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState('');

  const [editingCourseId, setEditingCourseId] = useState(null);
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [editingPeriodId, setEditingPeriodId] = useState(null);
  const [editingSubjectId, setEditingSubjectId] = useState(null);
  const [importType, setImportType] = useState(null);
  const [subjectSearch, setSubjectSearch] = useState('');

  const [courseForm, setCourseForm] = useState({ name: '', shortName: '', code: '', degreeLevel: 'UG' });
  const [branchForm, setBranchForm] = useState({ course: '', name: '', shortName: '', code: '' });
  const [periodForm, setPeriodForm] = useState({ course: '', name: '', periodNumber: 1, periodType: 'semester' });
  const [subjectForm, setSubjectForm] = useState({
    course: '',
    branch: '',
    academicPeriod: '',
    name: '',
    code: '',
    credits: 4,
  });

  useEffect(() => {
    adminService.listUniversities().then((res) => {
      const list = res.data.universities || [];
      setUniversities(list);
      if (list[0]) setSelectedUni(list[0]._id);
    });
  }, []);

  const loadHierarchy = () => {
    if (!selectedUni) return;
    Promise.all([
      adminService.listCourses({ universityId: selectedUni }),
      adminService.listBranches({ universityId: selectedUni }),
      adminService.listPeriods({ universityId: selectedUni }),
      adminService.listSubjects({ universityId: selectedUni }),
    ]).then(([c, b, p, s]) => {
      setCourses(c.data.courses || []);
      setBranches(b.data.branches || []);
      setPeriods(p.data.periods || []);
      setSubjects(s.data.subjects || []);
    });
  };

  useEffect(() => {
    loadHierarchy();
  }, [selectedUni]);

  const handleAction = async (fn) => {
    setError('');
    try {
      await fn();
      loadHierarchy();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Academic Structure Management</h1>
          <p className="text-sm text-slate-600">
            Manage Courses, Branches, Academic Periods, and Subjects per university.
          </p>
        </div>
        <select
          value={selectedUni}
          onChange={(e) => setSelectedUni(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
        >
          {universities.map((u) => (
            <option key={u._id} value={u._id}>
              {u.shortName} – {u.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Courses */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Courses ({courses.length})</h2>
            <button
              type="button"
              onClick={() => setImportType('courses')}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Import Excel/CSV
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(async () => {
                if (editingCourseId) {
                  await adminService.updateCourse(editingCourseId, { ...courseForm, university: selectedUni });
                  setEditingCourseId(null);
                } else {
                  await adminService.createCourse({ ...courseForm, university: selectedUni });
                }
                setCourseForm({ name: '', shortName: '', code: '', degreeLevel: 'UG' });
              });
            }}
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <input
              required
              placeholder="Course Name"
              value={courseForm.name}
              onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              required
              placeholder="Short Name (B.Tech)"
              value={courseForm.shortName}
              onChange={(e) => setCourseForm({ ...courseForm, shortName: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              required
              placeholder="Code (BTECH)"
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <div className="flex gap-1">
              <button
                type="submit"
                className="flex-1 rounded bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {editingCourseId ? 'Save' : 'Add Course'}
              </button>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourseId(null);
                    setCourseForm({ name: '', shortName: '', code: '', degreeLevel: 'UG' });
                  }}
                  className="rounded border border-slate-300 px-2 text-xs"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
          <ul className="mt-4 max-h-64 overflow-y-auto pr-1 divide-y divide-slate-100 text-sm">
            {courses.map((c) => (
              <li key={c._id} className="flex items-center justify-between py-2">
                <span>
                  <strong>{c.shortName}</strong> – {c.name} ({c.code})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingCourseId(c._id);
                      setCourseForm({ name: c.name, shortName: c.shortName, code: c.code, degreeLevel: c.degreeLevel || 'UG' });
                    }}
                    className="text-indigo-600 hover:text-indigo-800"
                    title="Edit Course"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleAction(() => adminService.deleteCourse(c._id))}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Branches */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Branches ({branches.length})</h2>
            <button
              type="button"
              onClick={() => setImportType('branches')}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Import Excel/CSV
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(async () => {
                await adminService.createBranch({ ...branchForm, university: selectedUni });
                setBranchForm({ course: '', name: '', shortName: '', code: '' });
              });
            }}
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <select
              required
              value={branchForm.course}
              onChange={(e) => setBranchForm({ ...branchForm, course: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="">Select Course *</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Branch Name"
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              required
              placeholder="Short Name (CSE)"
              value={branchForm.shortName}
              onChange={(e) => setBranchForm({ ...branchForm, shortName: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                required
                placeholder="Code"
                value={branchForm.code}
                onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="submit"
                className="shrink-0 rounded bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white"
              >
                Add
              </button>
            </div>
          </form>
          <ul className="mt-4 max-h-64 overflow-y-auto pr-1 divide-y divide-slate-100 text-sm">
            {branches.map((b) => (
              <li key={b._id} className="flex items-center justify-between py-2">
                <span>
                  <strong>{b.shortName}</strong> – {b.name} ({b.course?.shortName})
                </span>
                <button
                  onClick={() => handleAction(() => adminService.deleteBranch(b._id))}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Academic Periods */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Academic Periods ({periods.length})</h2>
            <button
              type="button"
              onClick={() => setImportType('periods')}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Import Excel/CSV
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(async () => {
                await adminService.createPeriod({
                  ...periodForm,
                  course: periodForm.course || null,
                  university: selectedUni,
                });
                setPeriodForm({ course: '', name: '', periodNumber: 1, periodType: 'semester' });
              });
            }}
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <select
              value={periodForm.course}
              onChange={(e) => setPeriodForm({ ...periodForm, course: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="">All Courses (University-wide)</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Period Name (Semester 1)"
              value={periodForm.name}
              onChange={(e) => setPeriodForm({ ...periodForm, name: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              type="number"
              min={1}
              required
              value={periodForm.periodNumber}
              onChange={(e) => setPeriodForm({ ...periodForm, periodNumber: Number(e.target.value) })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white"
            >
              Add Period
            </button>
          </form>
          <ul className="mt-4 max-h-64 overflow-y-auto pr-1 divide-y divide-slate-100 text-sm">
            {periods.map((p) => (
              <li key={p._id} className="flex items-center justify-between py-2">
                <span>
                  #{p.periodNumber} {p.name} ({p.periodType})
                </span>
                <button
                  onClick={() => handleAction(() => adminService.deletePeriod(p._id))}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Subjects */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Subjects ({subjects.length})</h2>
            <button
              type="button"
              onClick={() => setImportType('subjects')}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Import Excel/CSV
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(async () => {
                const payload = {
                  ...subjectForm,
                  branch: subjectForm.branch || null,
                  academicPeriod: subjectForm.academicPeriod || null,
                  university: selectedUni,
                };
                if (editingSubjectId) {
                  await adminService.updateSubject(editingSubjectId, payload);
                  setEditingSubjectId(null);
                } else {
                  await adminService.createSubject(payload);
                }
                setSubjectForm({ course: '', branch: '', academicPeriod: '', name: '', code: '', credits: 4 });
              });
            }}
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <select
              required
              value={subjectForm.course}
              onChange={(e) => setSubjectForm({ ...subjectForm, course: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="">Select Course *</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <select
              value={subjectForm.branch}
              onChange={(e) => setSubjectForm({ ...subjectForm, branch: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="">Branch (Optional)</option>
              {branches
                .filter((b) => !subjectForm.course || b.course?._id === subjectForm.course)
                .map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.shortName}
                  </option>
                ))}
            </select>
            <select
              value={subjectForm.academicPeriod}
              onChange={(e) => setSubjectForm({ ...subjectForm, academicPeriod: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="">Period (Optional)</option>
              {periods.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Subject Code *"
              value={subjectForm.code}
              onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              required
              placeholder="Subject Name *"
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
              className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <div className="flex gap-1">
              <button
                type="submit"
                className="flex-1 rounded bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white"
              >
                {editingSubjectId ? 'Save' : 'Add Subject'}
              </button>
              {editingSubjectId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubjectId(null);
                    setSubjectForm({ course: '', branch: '', academicPeriod: '', name: '', code: '', credits: 4 });
                  }}
                  className="rounded border border-slate-300 px-2 text-xs"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
          <input
            type="text"
            placeholder="Filter subjects by code or name..."
            value={subjectSearch}
            onChange={(e) => setSubjectSearch(e.target.value)}
            className="mt-3 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <ul className="mt-3 max-h-64 overflow-y-auto pr-1 divide-y divide-slate-100 text-sm">
            {subjects
              .filter(
                (s) =>
                  !subjectSearch.trim() ||
                  s.code.toLowerCase().includes(subjectSearch.trim().toLowerCase()) ||
                  s.name.toLowerCase().includes(subjectSearch.trim().toLowerCase())
              )
              .map((s) => (
              <li key={s._id} className="flex items-center justify-between py-2 gap-2">
                <span className="min-w-0 truncate" title={`${s.code} – ${s.name}`}>
                  <strong className="font-mono">{s.code}</strong> – {s.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/admin/resources?tab=external&universityId=${selectedUni}&courseId=${s.course?._id || ''}&subjectId=${s._id}`}
                    className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    title="Attach External Download Link or PDF"
                  >
                    <Link2 className="h-3.5 w-3.5" /> Attach Link/PDF
                  </Link>
                  <button
                    onClick={() => {
                      setEditingSubjectId(s._id);
                      setSubjectForm({
                        course: s.course?._id || '',
                        branch: s.branch?._id || '',
                        academicPeriod: s.academicPeriod?._id || '',
                        name: s.name,
                        code: s.code,
                        credits: s.credits ?? 4,
                      });
                    }}
                    className="text-indigo-600 hover:text-indigo-800"
                    title="Edit Subject"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleAction(() => adminService.deleteSubject(s._id))}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {importType && selectedUni && (
        <AcademicBulkImportModal
          type={importType}
          universityId={selectedUni}
          onClose={() => setImportType(null)}
          onImported={loadHierarchy}
        />
      )}
    </div>
  );
}
