import { useEffect, useState } from 'react';
import { Pencil, Plus, Power, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/admin.service';

const initialForm = {
  name: '',
  shortName: '',
  code: '',
  country: 'India',
  state: '',
  city: '',
  officialWebsite: '',
  examinationPortal: '',
  description: '',
  systemType: 'semester',
  usesFaculties: false,
  usesBranches: true,
  periodLabel: 'Semester',
};

export default function AdminUniversitiesPage() {
  const [universities, setUniversities] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadUniversities = () => {
    setLoading(true);
    adminService
      .listUniversities()
      .then((res) => setUniversities(res.data.universities || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUniversities();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    const payload = {
      name: form.name,
      shortName: form.shortName,
      code: form.code,
      country: form.country,
      state: form.state,
      city: form.city,
      officialWebsite: form.officialWebsite,
      examinationPortal: form.examinationPortal,
      description: form.description,
      structure: {
        systemType: form.systemType,
        usesFaculties: form.usesFaculties,
        usesBranches: form.usesBranches,
        periodLabel: form.periodLabel,
      },
    };
    try {
      if (editingId) {
        await adminService.updateUniversity(editingId, payload);
        setMessage('University updated successfully.');
      } else {
        await adminService.createUniversity(payload);
        setMessage('University added successfully.');
      }
      setForm(initialForm);
      setEditingId(null);
      loadUniversities();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save university.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (u) => {
    setEditingId(u._id);
    setError('');
    setMessage('');
    setForm({
      name: u.name || '',
      shortName: u.shortName || '',
      code: u.code || '',
      country: u.country || 'India',
      state: u.state || '',
      city: u.city || '',
      officialWebsite: u.officialWebsite || '',
      examinationPortal: u.examinationPortal || '',
      description: u.description || '',
      systemType: u.structure?.systemType || 'semester',
      usesFaculties: u.structure?.usesFaculties ?? false,
      usesBranches: u.structure?.usesBranches ?? true,
      periodLabel: u.structure?.periodLabel || 'Semester',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  const toggleStatus = async (uni) => {
    const nextStatus = uni.status === 'active' ? 'inactive' : 'active';
    await adminService.updateUniversity(uni._id, { status: nextStatus });
    loadUniversities();
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await adminService.deleteUniversity(id, true);
      loadUniversities();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete university.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">University Management</h1>
        <p className="text-sm text-slate-600">
          Add any university dynamically and configure its academic structure without touching code.
        </p>
      </div>

      {/* Add / Edit University Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            {editingId ? <Pencil className="h-4 w-4 text-indigo-600" /> : <Plus className="h-4 w-4 text-indigo-600" />}
            {editingId ? 'Edit University' : 'Add New University'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <X className="h-4 w-4" /> Cancel Edit
            </button>
          )}
        </div>

        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            required
            placeholder="University Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Short Name (e.g. SPPU) *"
            value={form.shortName}
            onChange={(e) => setForm({ ...form, shortName: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Unique Code (e.g. SPPU) *"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="City *"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="State *"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Country *"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="url"
            placeholder="Official Website URL (https://...)"
            value={form.officialWebsite}
            onChange={(e) => setForm({ ...form, officialWebsite: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="url"
            placeholder="Examination Portal URL (https://...)"
            value={form.examinationPortal}
            onChange={(e) => setForm({ ...form, examinationPortal: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={form.systemType}
            onChange={(e) => setForm({ ...form, systemType: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="semester">Semester System</option>
            <option value="annual">Annual System</option>
            <option value="trimester">Trimester System</option>
            <option value="year_based">Year-Based System</option>
            <option value="custom">Custom Structure</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.usesFaculties}
              onChange={(e) => setForm({ ...form, usesFaculties: e.target.checked })}
            />
            Uses Faculties / Schools
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.usesBranches}
              onChange={(e) => setForm({ ...form, usesBranches: e.target.checked })}
            />
            Uses Branches / Specializations
          </label>
          <input
            placeholder="Period Label (e.g. Semester, Year)"
            value={form.periodLabel}
            onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Description..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create University'}
        </button>
      </form>

      {/* Universities Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">All Universities ({universities.length})</h2>
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">University</th>
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 pr-4">Location</th>
                  <th className="py-2.5 pr-4">System</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {universities.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {u.name}
                      <span className="ml-2 text-xs text-slate-500">({u.shortName})</span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs">{u.code}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      {u.city}, {u.state}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">
                      {u.structure?.systemType || 'semester'}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        onClick={() => startEdit(u)}
                        title="Edit University"
                        className="inline-flex items-center gap-1 rounded border border-indigo-200 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => toggleStatus(u)}
                        title="Toggle Active/Inactive"
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Power className="h-3.5 w-3.5" />
                        {u.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDelete(u._id)}
                        title="Delete University"
                        className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
