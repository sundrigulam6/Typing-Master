import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useAppStore } from '../hooks/useAppStore.ts';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  end?: boolean;
}

function BaseShell({
  children,
  navItems,
  mobileTabs,
  roleLabel,
}: {
  children: React.ReactNode;
  navItems: NavItem[];
  mobileTabs: NavItem[];
  roleLabel?: string;
}) {
  const { user, signOut } = useAuth();
  const { t, activeLanguage } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const store = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const streak = user ? store.streaks[user.id]?.current_streak ?? 0 : 0;
  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/sign-in', { replace: true });
  };

  const toggleDark = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface dark:bg-dark-surface border-e border-light-border dark:border-dark-border z-30">
        <div className="p-lg border-b border-light-border dark:border-dark-border flex items-center justify-between gap-sm">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">keyboard</span>
            </div>
            <div className="min-w-0">
              <div className="text-title-md font-bold truncate">{t.appName}</div>
              {roleLabel && (
                <div className="text-label-sm text-primary uppercase tracking-wide">
                  {roleLabel}
                </div>
              )}
            </div>
          </Link>
        </div>

        {/* Active Practice Language Switcher for Students */}
        {user?.role === 'student' && (
          <div className="px-md pt-md">
            <Link
              to="/languages"
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt border border-light-border dark:border-dark-border hover:border-primary transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg leading-none">{activeLanguage.flag_emoji}</span>
                <span className="text-label-lg truncate">{activeLanguage.name_native}</span>
              </div>
              <span className="material-symbols-outlined text-[18px] text-light-text-muted dark:text-dark-text-muted">
                swap_horiz
              </span>
            </Link>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto p-md space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-label-lg transition-colors ${
                  isActive
                    ? 'bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                    : 'text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-md border-t border-light-border dark:border-dark-border space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary/15 text-primary font-semibold text-label-lg flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-label-lg truncate">{user?.full_name}</div>
                <div className="text-label-md text-light-text-muted dark:text-dark-text-muted truncate">
                  {user?.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleDark}
              title="Toggle theme"
              className="p-1.5 rounded-sm text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt"
            >
              <span className="material-symbols-outlined text-[20px]">
                {resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-light-border dark:border-dark-border text-label-lg text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border px-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-1.5 rounded-sm hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt"
            aria-label="Open menu"
          >
            <span className="material-symbols-outlined text-[22px]">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
          <span className="text-title-md font-bold truncate">{t.appName}</span>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'student' && (
            <>
              <Link
                to="/badges"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-amber-tint text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 text-label-md font-semibold"
              >
                <span className="material-symbols-outlined text-[16px] icon-filled text-star-amber">
                  local_fire_department
                </span>
                <span className="tabular-nums">{streak}</span>
              </Link>
              <Link
                to="/languages"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-light-surface-alt dark:bg-dark-surface-alt border border-light-border dark:border-dark-border text-label-md"
              >
                <span>{activeLanguage.flag_emoji}</span>
                <span className="uppercase">{activeLanguage.code}</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={toggleDark}
            aria-label="Toggle theme"
            className="p-1.5 rounded-sm text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt"
          >
            <span className="material-symbols-outlined text-[20px]">
              {resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-down Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-14 z-40 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border shadow-lg p-md space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-label-lg ${
                  isActive
                    ? 'bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                    : 'text-light-text-secondary dark:text-dark-text-secondary'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-label-lg text-error"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        <div className="max-w-[1200px] mx-auto p-md lg:p-xl">
          <div className="flex items-center justify-between gap-3 mb-4">
            <button
              type="button"
              onClick={() => {
                const historyIndex = window.history.state?.idx;
                if (typeof historyIndex === 'number' && historyIndex > 0) navigate(-1);
                else navigate('/dashboard', { replace: true });
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-text-secondary dark:text-dark-text-secondary hover:border-primary hover:text-primary transition-colors"
              aria-label="Go back"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span className="text-label-lg">Back</span>
            </button>
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Toggle dark and light mode"
              title="Toggle dark and light mode"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-text-secondary dark:text-dark-text-secondary hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">{resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
              <span className="text-label-lg">{resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border z-30 flex items-center justify-around px-1">
        {mobileTabs.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-sm min-w-0 flex-1 ${
                isActive
                  ? 'text-primary dark:text-blue-400'
                  : 'text-light-text-muted dark:text-dark-text-muted'
              }`
            }
          >
            <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
            <span className="text-[11px] font-medium truncate max-w-full">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { to: '/dashboard', label: t.nav.dashboard, icon: 'dashboard', end: true },
    { to: '/rounds', label: t.nav.rounds, icon: 'map' },
    { to: '/badges', label: t.nav.badges, icon: 'military_tech' },
    { to: '/certificate', label: t.nav.certificate, icon: 'workspace_premium' },
    { to: '/profile', label: t.nav.profile, icon: 'person' },
  ];
  const mobileTabs: NavItem[] = [
    { to: '/dashboard', label: t.nav.dashboard, icon: 'dashboard', end: true },
    { to: '/rounds', label: t.nav.rounds, icon: 'map' },
    { to: '/badges', label: t.nav.badges, icon: 'military_tech' },
    { to: '/profile', label: t.nav.profile, icon: 'person' },
  ];
  return (
    <BaseShell navItems={navItems} mobileTabs={mobileTabs}>
      {children}
    </BaseShell>
  );
}

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { to: '/teacher', label: t.nav.teacherHome, icon: 'school', end: true },
    { to: '/teacher/classes/new', label: t.nav.createClass, icon: 'add_box' },
    { to: '/profile', label: t.nav.profile, icon: 'person' },
  ];
  return (
    <BaseShell navItems={navItems} mobileTabs={navItems} roleLabel={t.auth.roleTeacher}>
      {children}
    </BaseShell>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { to: '/admin', label: t.nav.adminHome, icon: 'admin_panel_settings', end: true },
    { to: '/admin/users', label: t.nav.manageUsers, icon: 'manage_accounts' },
    { to: '/admin/languages', label: t.nav.manageLanguages, icon: 'translate' },
    { to: '/admin/rounds-levels', label: t.nav.manageRounds, icon: 'tune' },
    { to: '/admin/badges', label: t.nav.manageBadges, icon: 'military_tech' },
    { to: '/admin/analytics', label: t.nav.analytics, icon: 'analytics' },
  ];
  const mobileTabs = navItems.slice(0, 5);
  return (
    <BaseShell navItems={navItems} mobileTabs={mobileTabs} roleLabel="Admin">
      {children}
    </BaseShell>
  );
}
