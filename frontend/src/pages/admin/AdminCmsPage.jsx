import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Save } from 'lucide-react';
import { cmsService } from '../../services/cms.service';
import { useSiteConfig } from '../../context/ThemeContext';

export default function AdminCmsPage() {
  const { refreshSiteConfig } = useSiteConfig();
  const [sections, setSections] = useState([]);
  const [activeSlug, setActiveSlug] = useState('about');
  const [title, setTitle] = useState('About Shelf');
  const [body, setBody] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [savingSections, setSavingSections] = useState(false);
  const [savingPage, setSavingPage] = useState(false);

  const loadCms = async () => {
    setError('');
    try {
      const res = await cmsService.adminGetCms();
      setSections(res.data.sections || []);
      const found = (res.data.pages || []).find((p) => p.slug === activeSlug);
      if (found) {
        setTitle(found.title);
        setBody(found.draftContent?.body || '');
        setSeoTitle(found.seoTitle || '');
        setSeoDescription(found.seoDescription || '');
      } else {
        setTitle(activeSlug.charAt(0).toUpperCase() + activeSlug.slice(1));
        setBody('');
        setSeoTitle('');
        setSeoDescription('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load CMS settings.');
    }
  };

  useEffect(() => {
    loadCms();
  }, [activeSlug]);

  const moveSection = (idx, dir) => {
    const next = [...sections];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setSections(next.map((s, i) => ({ ...s, displayOrder: i + 1 })));
  };

  const toggleVisibility = (idx) => {
    setSections((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, isVisible: !s.isVisible } : s))
    );
  };

  const updateSectionTitle = (idx, newTitle) => {
    setSections((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, title: newTitle } : s))
    );
  };

  const saveSections = async () => {
    setMsg('');
    setError('');
    setSavingSections(true);
    try {
      const payload = sections.map((s, idx) => ({
        ...s,
        displayOrder: idx + 1,
      }));
      const res = await cmsService.updateSections(payload);
      setSections(res.data.sections || payload);
      refreshSiteConfig();
      setMsg('Homepage sections saved and updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save homepage sections.');
    } finally {
      setSavingSections(false);
    }
  };

  const savePage = async (publish) => {
    setMsg('');
    setError('');
    if (!title.trim()) {
      setError('Page title is required.');
      return;
    }
    setSavingPage(true);
    try {
      await cmsService.upsertPage(activeSlug, {
        title: title.trim(),
        content: { body },
        seoTitle,
        seoDescription,
        publish,
      });
      if (publish) refreshSiteConfig();
      setMsg(publish ? `Page "${activeSlug}" published.` : `Draft saved for "${activeSlug}".`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save page.');
    } finally {
      setSavingPage(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Website CMS</h1>
        <p className="text-sm text-slate-600">
          Manage homepage sections, visibility, ordering, website pages, and SEO metadata.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Homepage Sections */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Homepage Sections</h2>
          <button
            type="button"
            onClick={saveSections}
            disabled={savingSections}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> {savingSections ? 'Saving...' : 'Save Layout'}
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {sections.map((s, idx) => (
            <div key={s.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <span className="font-semibold text-slate-500 w-5">{idx + 1}.</span>
                <input
                  type="text"
                  value={s.title}
                  onChange={(e) => updateSectionTitle(idx, e.target.value)}
                  className="w-full max-w-sm rounded border border-slate-200 px-2.5 py-1 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleVisibility(idx)}
                  className="rounded border border-slate-200 px-2.5 py-1 text-xs"
                >
                  {s.isVisible ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Eye className="h-3.5 w-3.5" /> Visible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <EyeOff className="h-3.5 w-3.5" /> Hidden
                    </span>
                  )}
                </button>
                <button type="button" onClick={() => moveSection(idx, -1)} className="rounded border p-1">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => moveSection(idx, 1)} className="rounded border p-1">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pages & SEO */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {['about', 'contact', 'footer', 'home'].map((slug) => (
            <button
              key={slug}
              onClick={() => setActiveSlug(slug)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold capitalize ${
                activeSlug === slug ? 'bg-indigo-600 text-white' : 'border border-slate-300 text-slate-700'
              }`}
            >
              {slug}
            </button>
          ))}
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Page Title"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Page content..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="SEO Meta Title"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="SEO Meta Description"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => savePage(false)}
            disabled={savingPage}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {savingPage ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={() => savePage(true)}
            disabled={savingPage}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {savingPage ? 'Publishing...' : 'Publish Page'}
          </button>
        </div>
      </div>
    </div>
  );
}
