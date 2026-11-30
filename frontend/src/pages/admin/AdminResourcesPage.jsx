import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Link2, FileSpreadsheet, Pencil, Trash2, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { resourceService } from '../../services/resource.service';

export default function AdminResourcesPage({ defaultCategorySlug = '', pageTitle = 'Resource Management' }) {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'list';
  const [tab, setTab] = useState(initialTab);
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [courses, setCourses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [filterCategory, setFilterCategory] = useState(defaultCategorySlug);
  const [filterPub, setFilterPub] = useState('');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Direct & External Form State
  const [form, setForm] = useState({
    title: '',
    description: '',
    university: '',
    course: '',
    branch: '',
    academicPeriod: '',
    subject: '',
    subjectCode: '',
    category: '',
    examYear: '',
    author: '',
    language: 'English',
    publicationStatus: 'published',
    verificationStatus: 'verified',
    sourceUrl: '',
    isOfficialSource: false,
  });
  const [editingResource, setEditingResource] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editYear, setEditYear] = useState('');

  const [files, setFiles] = useState([]);
  const [uploadPct, setUploadPct] = useState(0);

  // Bulk Import State
  const [bulkCsv, setBulkCsv] = useState(null);
  const [bulkFiles, setBulkFiles] = useState([]);
  const [bulkPubMode, setBulkPubMode] = useState('draft');
  const [bulkPreview, setBulkPreview] = useState(null);
  const [bulkJob, setBulkJob] = useState(null);

  useEffect(() => {
    setFilterCategory(defaultCategorySlug);
  }, [defaultCategorySlug]);

  const loadResources = () => {
    setLoading(true);
    resourceService
      .adminList({
        categorySlug: filterCategory || undefined,
        publicationStatus: filterPub || undefined,
        search: search || undefined,
      })
      .then((res) => setResources(res.data.resources || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    Promise.all([resourceService.listCategories(), adminService.listUniversities()]).then(
      ([catRes, uniRes]) => {
        const cats = catRes.data.categories || [];
        const unis = uniRes.data.universities || [];
        setCategories(cats);
        setUniversities(unis);
        const defaultCat = defaultCategorySlug
          ? cats.find((c) => c.slug === defaultCategorySlug)?._id || cats[0]?._id || ''
          : cats[0]?._id || '';
        setForm((prev) => ({
          ...prev,
          university: searchParams.get('universityId') || unis[0]?._id || '',
          course: searchParams.get('courseId') || prev.course,
          subject: searchParams.get('subjectId') || prev.subject,
          category: defaultCat,
        }));
      }
    );
  }, [defaultCategorySlug]);

  useEffect(() => {
    loadResources();
  }, [filterCategory, filterPub]);

  useEffect(() => {
    if (!form.university) return;
    Promise.all([
      adminService.listCourses({ universityId: form.university }),
      adminService.listBranches({ universityId: form.university }),
      adminService.listPeriods({ universityId: form.university }),
      adminService.listSubjects({ universityId: form.university }),
    ]).then(([c, b, p, s]) => {
      setCourses(c.data.courses || []);
      setBranches(b.data.branches || []);
      setPeriods(p.data.periods || []);
      setSubjects(s.data.subjects || []);
    });
  }, [form.university]);

  const handleDirectUpload = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setUploadPct(0);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== null && k !== 'sourceUrl' && k !== 'isOfficialSource') {
        fd.append(k, v);
      }
    });
    for (const f of files) fd.append('files', f);

    try {
      await resourceService.createDirect(fd, (evt) => {
        if (evt.total) setUploadPct(Math.round((evt.loaded * 100) / evt.total));
      });
      setFeedback({ type: 'success', text: 'Resource uploaded successfully.' });
      setFiles([]);
      setUploadPct(0);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
      loadResources();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Upload failed.' });
    }
  };

  const handleExternalSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await resourceService.createExternal({
        ...form,
        branch: form.branch || null,
        academicPeriod: form.academicPeriod || null,
        subject: form.subject || null,
      });
      setFeedback({ type: 'success', text: 'External resource added successfully.' });
      setForm((prev) => ({ ...prev, title: '', sourceUrl: '', description: '' }));
      loadResources();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to add external resource.' });
    }
  };

  const handleBulkPreview = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setBulkJob(null);
    const fd = new FormData();
    if (bulkCsv) fd.append('metadataCsv', bulkCsv);
    for (const f of bulkFiles) fd.append('files', f);

    try {
      const res = await resourceService.previewBulk(fd);
      setBulkPreview(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Bulk preview failed.' });
    }
  };

  const handleBulkImport = async () => {
    setFeedback({ type: '', text: '' });
    const fd = new FormData();
    fd.append('publicationStatus', bulkPubMode);
    if (bulkCsv) fd.append('metadataCsv', bulkCsv);
    for (const f of bulkFiles) fd.append('files', f);

    try {
      const res = await resourceService.executeBulk(fd);
      setBulkJob(res.data.job);
      setBulkPreview(null);
      loadResources();
      setFeedback({ type: 'success', text: `Bulk import completed: ${res.data.job.successCount} imported.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Bulk import failed.' });
    }
  };

  const handleBulkStatus = async (publicationStatus) => {
    if (selectedIds.length === 0) return;
    await resourceService.bulkPublication(selectedIds, publicationStatus);
    setSelectedIds([]);
    loadResources();
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

  const switchTab = (nextTab) => {
    setFeedback({ type: '', text: '' });
    setTab(nextTab);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
          <p className="text-sm text-slate-600">
            Upload documents, attach official links, run bulk CSV imports, and manage verification.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => switchTab('list')}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${
              tab === 'list' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            All Resources
          </button>
          <button
            onClick={() => switchTab('direct')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold ${
              tab === 'direct' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            <Upload className="h-4 w-4" /> Direct Upload
          </button>
          <button
            onClick={() => switchTab('external')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold ${
              tab === 'external' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            <Link2 className="h-4 w-4" /> External URL
          </button>
          <button
            onClick={() => switchTab('bulk')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold ${
              tab === 'bulk' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" /> Bulk Import
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', text: '' })}
            className="rounded p-0.5 hover:bg-black/5"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* LIST TAB */}
      {tab === 'list' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <input
                placeholder="Search title or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadResources()}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <select
                value={filterPub}
                onChange={(e) => setFilterPub(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">{selectedIds.length} selected:</span>
                <button
                  onClick={() => handleBulkStatus('published')}
                  className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Publish
                </button>
                <button
                  onClick={() => handleBulkStatus('draft')}
                  className="rounded bg-slate-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Draft
                </button>
                <button
                  onClick={() => handleBulkStatus('archived')}
                  className="rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Archive
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading resources...</p>
          ) : resources.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No resources found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3"></th>
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2 pr-4">University / Course</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Verification</th>
                    <th className="py-2 pr-4">Publication</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resources.map((r) => (
                    <tr key={r._id}>
                      <td className="py-2.5 pr-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(r._id)}
                          onChange={() => toggleSelect(r._id)}
                        />
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {r.title}
                        <div className="text-xs text-slate-500 uppercase">
                          {r.fileFormat} • {r.uploadMethod}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {r.university?.shortName} • {r.course?.shortName}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">{r.category?.name}</td>
                      <td className="py-2.5 pr-4">
                        <select
                          value={r.verificationStatus}
                          onChange={async (e) => {
                            await resourceService.updateVerification(r._id, e.target.value);
                            loadResources();
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="verified">Verified</option>
                          <option value="pending">Pending</option>
                          <option value="unverified">Unverified</option>
                          <option value="outdated">Outdated</option>
                        </select>
                      </td>
                      <td className="py-2.5 pr-4">
                        <select
                          value={r.publicationStatus}
                          onChange={async (e) => {
                            await resourceService.updatePublication(r._id, e.target.value);
                            loadResources();
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                          <option value="archived">Archived</option>
                        </select>
                      </td>
                      <td className="py-2.5 text-right space-x-2">
                        <button
                          onClick={() => {
                            setEditingResource(r);
                            setEditTitle(r.title || '');
                            setEditUrl(r.sourceUrl || '');
                            setEditYear(r.examYear || '');
                          }}
                          className="text-indigo-600 hover:text-indigo-800"
                          title="Edit Resource"
                        >
                          <Pencil className="h-4 w-4 inline" />
                        </button>
                        <button
                          onClick={async () => {
                            await resourceService.deleteResource(r._id);
                            loadResources();
                          }}
                          className="text-rose-500 hover:text-rose-700"
                          title="Delete Resource"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await resourceService.updateResource(editingResource._id, {
                title: editTitle,
                ...(editingResource.uploadMethod === 'external_url' ? { sourceUrl: editUrl } : {}),
                ...(editYear ? { examYear: Number(editYear) } : {}),
              });
              setEditingResource(null);
              setFeedback({ type: 'success', text: 'Resource updated successfully.' });
              loadResources();
            }}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Edit Resource</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Title</label>
              <input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {editingResource.uploadMethod === 'external_url' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600">External Download URL</label>
                <input
                  type="url"
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600">Exam Year</label>
              <input
                type="number"
                value={editYear}
                onChange={(e) => setEditYear(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingResource(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DIRECT OR EXTERNAL UPLOAD TAB */}
      {(tab === 'direct' || tab === 'external') && (
        <form
          onSubmit={tab === 'direct' ? handleDirectUpload : handleExternalSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">
            {tab === 'direct' ? 'Direct Document Upload' : 'Attach External / Official URL'}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              required
              placeholder="Resource Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>

            <select
              required
              value={form.university}
              onChange={(e) => setForm({ ...form, university: e.target.value, course: '', branch: '', subject: '' })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select University *</option>
              {universities.map((u) => (
                <option key={u._id} value={u._id}>{u.shortName} – {u.name}</option>
              ))}
            </select>

            <select
              required
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value, branch: '', subject: '' })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select Course *</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.shortName} – {c.name}</option>
              ))}
            </select>

            <select
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Branch (Optional)</option>
              {branches.filter((b) => !form.course || b.course?._id === form.course).map((b) => (
                <option key={b._id} value={b._id}>{b.shortName}</option>
              ))}
            </select>

            <select
              value={form.academicPeriod}
              onChange={(e) => setForm({ ...form, academicPeriod: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Academic Period (Optional)</option>
              {periods.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>

            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Subject (Optional)</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.code} – {s.name}</option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Exam Year (e.g. 2024)"
              value={form.examYear}
              onChange={(e) => setForm({ ...form, examYear: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {tab === 'direct' ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300 p-6 text-center">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="text-sm"
              />
              <p className="mt-2 text-xs text-slate-500">
                Supports PDF, DOC, DOCX, PPT, PPTX (max 25MB per file). Stored securely outside public root.
              </p>
              {uploadPct > 0 && (
                <div className="mt-3 h-2 w-full rounded bg-slate-200">
                  <div className="h-2 rounded bg-indigo-600" style={{ width: `${uploadPct}%` }} />
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="url"
                required
                placeholder="https://official-university-url.ac.in/document.pdf"
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isOfficialSource}
                  onChange={(e) => setForm({ ...form, isOfficialSource: e.target.checked })}
                />
                Official University Source
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            <select
              value={form.publicationStatus}
              onChange={(e) => setForm({ ...form, publicationStatus: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="published">Direct Publish</option>
              <option value="draft">Save as Draft</option>
            </select>
            <select
              value={form.verificationStatus}
              onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="verified">Verified</option>
              <option value="pending">Pending Verification</option>
              <option value="unverified">Unverified</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {tab === 'direct' ? 'Upload Resource' : 'Save External Resource'}
            </button>
          </div>
        </form>
      )}

      {/* BULK IMPORT TAB */}
      {tab === 'bulk' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Bulk Upload & CSV Metadata Mapping</h2>
              <p className="text-xs text-slate-500">
                Select a metadata CSV and matching PDF files. Preview validation before importing.
              </p>
            </div>
            <a
              href={`${apiBase}/admin/resources/bulk-template`}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Download CSV Template
            </a>
          </div>

          <form onSubmit={handleBulkPreview} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">1. Metadata CSV *</label>
              <input
                type="file"
                accept=".csv"
                required
                onChange={(e) => {
                  setFeedback({ type: '', text: '' });
                  setBulkCsv(e.target.files?.[0] || null);
                }}
                className="mt-1 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">2. Document Files *</label>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setBulkFiles(Array.from(e.target.files || []))}
                className="mt-1 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex items-center gap-4">
              <select
                value={bulkPubMode}
                onChange={(e) => setBulkPubMode(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="draft">Import as Drafts</option>
                <option value="published">Import as Published</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Validate & Preview
              </button>
              {bulkPreview && bulkPreview.validCount > 0 && (
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Confirm Import ({bulkPreview.validCount} valid)
                </button>
              )}
            </div>
          </form>

          {bulkPreview && (
            <div className="border-t border-slate-200 pt-4">
              <p className="text-sm font-semibold text-slate-800">
                Preview: {bulkPreview.validCount} valid / {bulkPreview.invalidCount} invalid (Total {bulkPreview.totalRows})
              </p>
              <ul className="mt-3 space-y-2 text-xs">
                {bulkPreview.rows.map((row) => (
                  <li
                    key={row.rowNumber}
                    className={`flex items-center justify-between rounded-lg border p-2.5 ${
                      row.valid ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'
                    }`}
                  >
                    <span>
                      Row {row.rowNumber}: <strong>{row.title || '(no title)'}</strong> ({row.filename})
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      {row.valid ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Valid
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-rose-600" /> {row.errors.join(', ')}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {bulkJob && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
              Import Job ({bulkJob.status}): {bulkJob.successCount} succeeded, {bulkJob.failedCount} failed.
            </div>
          )}
        </div>
      )}

      {editingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await resourceService.updateResource(editingResource._id, {
                title: editTitle,
                ...(editingResource.uploadMethod === 'external_url' ? { sourceUrl: editUrl } : {}),
                ...(editYear ? { examYear: Number(editYear) } : {}),
              });
              setEditingResource(null);
              setFeedback({ type: 'success', text: 'Resource updated successfully.' });
              loadResources();
            }}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Edit Resource</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Title</label>
              <input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {editingResource.uploadMethod === 'external_url' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600">External Download URL</label>
                <input
                  type="url"
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600">Exam Year</label>
              <input
                type="number"
                value={editYear}
                onChange={(e) => setEditYear(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingResource(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
