import { useState } from 'react';
import { AdminShell } from '../../components/AppShell.tsx';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { adminSetSuspended, adminSetUserRole, deleteAccount } from '../../lib/appStore.ts';
import type { UserRole } from '../../types/database.ts';

export default function ManageUsers() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [toast, setToast] = useState<string | null>(null);

  const filtered = store.profiles.filter((p) => {
    const matchesQuery =
      p.full_name.toLowerCase().includes(query.toLowerCase()) ||
      p.email.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === 'all' || p.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-headline-lg font-bold">{t.nav.manageUsers}</h1>

        <SupabaseNotice />

        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.search}
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-body-md"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-label-lg"
          >
            <option value="all">All Roles</option>
            <option value="student">{t.auth.roleStudent}</option>
            <option value="teacher">{t.auth.roleTeacher}</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-xl text-center text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              No users
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-light-surface-alt dark:bg-dark-surface-alt border-b border-light-border dark:border-dark-border text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                    <th className="py-3 px-4 text-start">{t.auth.fullName}</th>
                    <th className="py-3 px-4 text-start">{t.admin.roleColumn}</th>
                    <th className="py-3 px-4 text-start">{t.admin.statusColumn}</th>
                    <th className="py-3 px-4 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {filtered.map((p) => {
                    const isSelf = p.id === user?.id;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="font-semibold">{p.full_name}</div>
                          <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                            {p.email}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={p.role}
                            disabled={isSelf}
                            onChange={(e) => {
                              adminSetUserRole(p.id, e.target.value as UserRole);
                              setToast(t.common.saved);
                            }}
                            aria-label={`Role for ${p.full_name}`}
                            className="px-2.5 py-1.5 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-label-md"
                          >
                            <option value="student">{t.auth.roleStudent}</option>
                            <option value="teacher">{t.auth.roleTeacher}</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-label-sm ${
                              p.is_suspended
                                ? 'bg-error-tint text-error dark:bg-red-950/50 dark:text-red-300'
                                : 'bg-success-tint text-success dark:bg-green-950/50 dark:text-green-300'
                            }`}
                          >
                            {p.is_suspended ? t.common.suspended : t.common.active}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end space-x-2">
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  adminSetSuspended(p.id, !p.is_suspended);
                                  setToast(t.common.saved);
                                }}
                                className="px-3 py-1 rounded-sm border border-light-border dark:border-dark-border text-label-md"
                              >
                                {p.is_suspended ? t.admin.activate : t.admin.suspend}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAccount(p.id);
                                  setToast('User removed.');
                                }}
                                className="px-3 py-1 rounded-sm bg-error-tint text-error text-label-md"
                              >
                                {t.common.delete}
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </AdminShell>
  );
}
