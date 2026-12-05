import { Link } from 'react-router-dom';
import { AdminShell } from '../../components/AppShell.tsx';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

export default function AdminDashboard() {
  const { t } = useLanguage();
  const store = useAppStore();

  const totalUsers = store.profiles.length;
  const totalSessions = store.sessions.length;
  const activeLanguages = store.languages.filter((l) => l.is_active).length;
  const avgWpm = store.sessions.length
    ? Math.round(store.sessions.reduce((s, x) => s + x.wpm, 0) / store.sessions.length)
    : 0;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.admin.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.admin.subtitle}
          </p>
        </div>

        <SupabaseNotice />

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.admin.totalUsers}
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{totalUsers}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.admin.totalSessions}
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{totalSessions}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.admin.activeLanguages}
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{activeLanguages}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.admin.avgPlatformWpm}
            </div>
            <div className="text-headline-lg font-bold tabular-nums text-primary">{avgWpm}</div>
          </div>
        </div>

        {/* Quick Management Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
          {[
            {
              to: '/admin/users',
              icon: 'manage_accounts',
              title: t.nav.manageUsers,
              desc: 'Change roles, suspend accounts, or remove inactive profiles.',
            },
            {
              to: '/admin/languages',
              icon: 'translate',
              title: t.nav.manageLanguages,
              desc: 'Edit letter pools, words, lines, paragraphs, or add languages.',
            },
            {
              to: '/admin/rounds-levels',
              icon: 'tune',
              title: t.nav.manageRounds,
              desc: 'Adjust target WPM, star accuracy thresholds, and word overrides.',
            },
            {
              to: '/admin/badges',
              icon: 'military_tech',
              title: t.nav.manageBadges,
              desc: 'Configure achievement rules and milestone thresholds.',
            },
            {
              to: '/admin/analytics',
              icon: 'analytics',
              title: t.nav.analytics,
              desc: 'Inspect language engagement and export platform CSV reports.',
            },
          ].map((tile) => (
            <Link
              key={tile.to}
              to={tile.to}
              className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-primary rounded-xl p-lg space-y-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[28px] text-primary">
                {tile.icon}
              </span>
              <h2 className="text-title-lg font-bold">{tile.title}</h2>
              <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                {tile.desc}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
