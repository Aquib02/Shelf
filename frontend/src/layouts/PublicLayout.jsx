import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/ThemeContext';

export default function PublicLayout() {
  const { user, isAuthenticated, isSuperAdmin, logout } = useAuth();
  const { pages } = useSiteConfig();
  const footerText = pages?.footer?.publishedContent?.body;
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap transition-colors ${
      isActive ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
    }`;

  const mobileNavClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-indigo-50 text-indigo-600' : 'text-slate-700 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">Shelf</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/universities" className={navClass}>Universities</NavLink>
            <NavLink to="/resources" className={navClass}>Resources</NavLink>
            <NavLink to="/updates" className={navClass}>University Updates</NavLink>
            <NavLink to="/notices" className={navClass}>Notices</NavLink>
            <NavLink to="/about" className={navClass}>About Us</NavLink>
            {isAuthenticated && <NavLink to="/library" className={navClass}>My Library</NavLink>}
            {isAuthenticated && <NavLink to="/notifications" className={navClass}>Notifications</NavLink>}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5">
              {isAuthenticated ? (
                <>
                  {isSuperAdmin && (
                    <Link
                      to="/admin/dashboard"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Panel
                    </Link>
                  )}
                  <span className="hidden xl:inline text-sm font-medium text-slate-700 max-w-[140px] truncate">
                    {user.name}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <nav className="space-y-1">
              <NavLink to="/" end className={mobileNavClass}>Home</NavLink>
              <NavLink to="/universities" className={mobileNavClass}>Universities</NavLink>
              <NavLink to="/resources" className={mobileNavClass}>Resources</NavLink>
              <NavLink to="/updates" className={mobileNavClass}>University Updates</NavLink>
              <NavLink to="/notices" className={mobileNavClass}>Notices</NavLink>
              <NavLink to="/about" className={mobileNavClass}>About Us</NavLink>
              {isAuthenticated && <NavLink to="/library" className={mobileNavClass}>My Library</NavLink>}
              {isAuthenticated && <NavLink to="/notifications" className={mobileNavClass}>Notifications</NavLink>}
            </nav>

            <div className="mt-4 border-t border-slate-100 pt-4 space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="px-3 text-xs font-medium text-slate-500">
                    Signed in as <span className="font-semibold text-slate-800">{user.name}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 px-1">
                    {isSuperAdmin && (
                      <Link
                        to="/admin/dashboard"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex gap-2 px-1">
                  <Link
                    to="/login"
                    className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              {footerText ? (
                footerText
              ) : (
                <>
                  <strong>Shelf</strong> — Free, multi-university academic resource platform.
                </>
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500">
            <Link to="/universities" className="hover:text-slate-900">Universities</Link>
            <Link to="/resources" className="hover:text-slate-900">Resources</Link>
            <Link to="/about" className="hover:text-slate-900">About</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
