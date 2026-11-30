import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  FolderOpen,
  Bell,
  Flag,
  Layout,
  Palette,
  Mail,
  BarChart3,
  ScrollText,
  Settings,
  LogOut,
  GraduationCap,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, active: true },
  { to: '/admin/universities', label: 'University Management', icon: Building2, active: true },
  { to: '/admin/academic-structure', label: 'Academic Structure', icon: GitBranch, active: true },
  { to: '/admin/resources', label: 'Resource Management', icon: FolderOpen, active: true },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, active: true },
  { to: '/admin/notices', label: 'Notice Management', icon: Bell, active: true },
  { to: '/admin/reports', label: 'Resource Reports', icon: Flag, active: true },
  { to: '/admin/cms', label: 'Website CMS', icon: Layout, active: true },
  { to: '/admin/theme', label: 'Theme Customization', icon: Palette, active: true },
  { to: '/admin/notifications', label: 'Notifications', icon: Mail, active: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, active: true },
  { to: '/admin/settings', label: 'Platform Settings', icon: Settings, active: true },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-slate-100 overflow-x-hidden">
      {/* Mobile / Tablet Top Header */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">Shelf</div>
            <div className="text-[10px] text-slate-400">Super Admin Panel</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          aria-label="Toggle admin menu"
          className="rounded-lg border border-slate-700 p-1.5 text-slate-200 hover:bg-slate-800"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-slate-800 bg-slate-900 text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="hidden lg:flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">Shelf</div>
            <div className="text-[11px] text-slate-400">Super Admin Panel</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive && item.active
                      ? 'bg-indigo-600 text-white'
                      : item.active
                      ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 text-xs text-slate-400">
            Signed in as <span className="font-semibold text-white block truncate">{user?.email}</span>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-center text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Public Site
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
