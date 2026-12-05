import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminShell, StudentShell, TeacherShell } from '../../components/AppShell.tsx';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import type { KeyboardLayout, ThemePref } from '../../types/database.ts';

export default function ProfileSettings() {
  const { user, updateCurrentProfile, signOut, deleteCurrentAccount } = useAuth();
  const { t, uiLangCode, activeLangCode, setUiLanguageOnly, setPracticeLanguageOnly } =
    useLanguage();
  const { theme, setTheme } = useTheme();
  const store = useAppStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const Shell =
    user?.role === 'admin'
      ? AdminShell
      : user?.role === 'teacher'
        ? TeacherShell
        : StudentShell;

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    updateCurrentProfile({ full_name: fullName.trim() });
    setToast(t.common.saved);
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await deleteCurrentAccount();
    navigate('/sign-in', { replace: true });
  };

  return (
    <Shell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.profile.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.profile.subtitle}
          </p>
        </div>

        <SupabaseNotice />

        {/* Account Details */}
        <form
          onSubmit={handleSaveName}
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4"
        >
          <h2 className="text-title-lg font-bold">{t.profile.accountSection}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-label-lg">
                {t.auth.fullName}
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-label-lg">{t.auth.email}</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt text-body-md opacity-70"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            {t.common.save}
          </button>
        </form>

        {/* Preferences */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-5">
          <h2 className="text-title-lg font-bold">{t.profile.prefsSection}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div className="space-y-1.5">
              <label htmlFor="ui-lang-select" className="block text-label-lg">
                {t.profile.uiLangLabel}
              </label>
              <select
                id="ui-lang-select"
                value={uiLangCode}
                onChange={(e) => {
                  setUiLanguageOnly(e.target.value);
                  setToast(t.common.saved);
                }}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
              >
                {store.languages
                  .filter((l) => l.is_active)
                  .map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag_emoji} {l.name_native} ({l.name_english})
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="practice-lang-select" className="block text-label-lg">
                {t.profile.practiceLangLabel}
              </label>
              <select
                id="practice-lang-select"
                value={activeLangCode}
                onChange={(e) => {
                  setPracticeLanguageOnly(e.target.value);
                  setToast(t.common.saved);
                }}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
              >
                {store.languages
                  .filter((l) => l.is_active)
                  .map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag_emoji} {l.name_native} ({l.name_english})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div className="space-y-1.5">
              <div className="text-label-lg">{t.profile.themeLabel}</div>
              <div className="grid grid-cols-3 gap-2">
                {(['light', 'dark', 'system'] as ThemePref[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTheme(opt)}
                    className={`py-2 px-3 rounded-md border text-label-md capitalize ${
                      theme === opt
                        ? 'border-primary bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                        : 'border-light-border dark:border-dark-border'
                    }`}
                  >
                    {opt === 'light'
                      ? t.profile.themeLight
                      : opt === 'dark'
                        ? t.profile.themeDark
                        : t.profile.themeSystem}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="kbd-layout-select" className="block text-label-lg">
                {t.profile.keyboardLayoutLabel}
              </label>
              <select
                id="kbd-layout-select"
                value={user?.keyboard_layout ?? 'qwerty'}
                onChange={(e) => {
                  updateCurrentProfile({
                    keyboard_layout: e.target.value as KeyboardLayout,
                  });
                  setToast(t.common.saved);
                }}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
              >
                <option value="qwerty">QWERTY</option>
                <option value="azerty">AZERTY</option>
                <option value="qwertz">QWERTZ</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-light-border dark:border-dark-border">
            {[
              {
                key: 'sound_enabled' as const,
                label: t.profile.soundLabel,
                val: user?.sound_enabled ?? true,
              },
              {
                key: 'show_keyboard' as const,
                label: t.profile.keyboardLabel,
                val: user?.show_keyboard ?? true,
              },
              {
                key: 'show_finger_guide' as const,
                label: t.profile.fingerGuideLabel,
                val: user?.show_finger_guide ?? true,
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between gap-4 cursor-pointer py-1"
              >
                <span className="text-body-md">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={toggle.val}
                  onChange={(e) => {
                    updateCurrentProfile({ [toggle.key]: e.target.checked });
                    setToast(t.common.saved);
                  }}
                  className="w-5 h-5 accent-primary"
                />
              </label>
            ))}
          </div>

          {user?.role === 'student' && (
            <div className="pt-2 border-t border-light-border dark:border-dark-border">
              <Link
                to="/join-class"
                className="inline-flex items-center gap-2 text-label-lg text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[18px]">group_add</span>
                <span>{t.nav.joinClass}</span>
              </Link>
            </div>
          )}
        </div>

        {/* Account Actions */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-title-md font-bold">{t.profile.dangerZone}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/sign-in', { replace: true });
              }}
              className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border text-label-lg"
            >
              {t.nav.signOut}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 rounded-md bg-error text-white text-label-lg"
            >
              {confirmDelete ? t.profile.deleteConfirm : t.profile.deleteAccount}
            </button>
          </div>
        </div>
      </div>
      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </Shell>
  );
}
