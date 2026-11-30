import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { cmsService } from '../../services/cms.service';
import { useSiteConfig } from '../../context/ThemeContext';

export default function AdminThemePage() {
  const { refreshSiteConfig } = useSiteConfig();
  const [theme, setTheme] = useState({
    mode: 'light',
    primaryColor: '#4f46e5',
    secondaryColor: '#1e1b4b',
    accentColor: '#2563eb',
    backgroundColor: '#f8fafc',
    fontFamily: 'Inter',
    buttonStyle: 'rounded',
    cardStyle: 'elevated',
    borderRadius: 'lg',
    homepageLayoutPreset: 'classic',
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    cmsService.adminGetCms().then((res) => {
      if (res.data.theme?.draft) {
        setTheme((p) => ({ ...p, ...res.data.theme.draft }));
      }
    });
  }, []);

  const saveTheme = async (publish) => {
    await cmsService.updateTheme({ ...theme, publish });
    if (publish) refreshSiteConfig();
    setMsg(publish ? 'Theme published to live website.' : 'Theme draft saved.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Palette className="h-6 w-6 text-indigo-600" /> Theme Customization
        </h1>
        <p className="text-sm text-slate-600">
          Configure controlled visual tokens with live preview before publishing.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="text-xs font-semibold text-slate-600">
              Primary Color
              <input
                type="color"
                value={theme.primaryColor}
                onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                className="mt-1 block h-10 w-full rounded border"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Secondary Color
              <input
                type="color"
                value={theme.secondaryColor}
                onChange={(e) => setTheme({ ...theme, secondaryColor: e.target.value })}
                className="mt-1 block h-10 w-full rounded border"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Accent Color
              <input
                type="color"
                value={theme.accentColor}
                onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })}
                className="mt-1 block h-10 w-full rounded border"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Background Color
              <input
                type="color"
                value={theme.backgroundColor}
                onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value })}
                className="mt-1 block h-10 w-full rounded border"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              value={theme.fontFamily}
              onChange={(e) => setTheme({ ...theme, fontFamily: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Inter">Inter</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Roboto">Roboto</option>
              <option value="Merriweather">Merriweather</option>
              <option value="system-ui">System UI</option>
            </select>
            <select
              value={theme.mode}
              onChange={(e) => setTheme({ ...theme, mode: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
            <select
              value={theme.buttonStyle}
              onChange={(e) => setTheme({ ...theme, buttonStyle: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="rounded">Rounded Buttons</option>
              <option value="pill">Pill Buttons</option>
              <option value="sharp">Sharp Buttons</option>
            </select>
            <select
              value={theme.homepageLayoutPreset}
              onChange={(e) => setTheme({ ...theme, homepageLayoutPreset: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="classic">Classic Preset</option>
              <option value="compact">Compact Preset</option>
              <option value="discovery">Discovery Preset</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => saveTheme(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Save Draft
            </button>
            <button
              onClick={() => saveTheme(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Publish Theme
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div
          className="rounded-xl border border-slate-200 p-6 shadow-sm"
          style={{
            backgroundColor: theme.mode === 'dark' ? '#0f172a' : theme.backgroundColor,
            color: theme.mode === 'dark' ? '#f8fafc' : '#0f172a',
            fontFamily: theme.fontFamily,
          }}
        >
          <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Live Preview</div>
          <div
            className="mt-3 rounded-xl p-5 text-white"
            style={{ backgroundColor: theme.secondaryColor }}
          >
            <h3 className="text-lg font-bold">Your Academic World, All in One Place.</h3>
            <p className="mt-1 text-xs opacity-85">Sample preview of hero, card, and button styles.</p>
            <button
              type="button"
              className={`mt-4 px-4 py-2 text-xs font-semibold text-white ${
                theme.buttonStyle === 'pill'
                  ? 'rounded-full'
                  : theme.buttonStyle === 'sharp'
                  ? 'rounded-none'
                  : 'rounded-lg'
              }`}
              style={{ backgroundColor: theme.primaryColor }}
            >
              Explore Resources
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
