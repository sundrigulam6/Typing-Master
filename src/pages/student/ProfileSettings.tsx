import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient.ts';
import { syncAuthenticatedProfile } from '../../lib/appStore.ts';
import { StudentShell } from '../../components/AppShell.tsx';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import type { KeyboardLayout, ThemePref } from '../../types/database.ts';

export default function ProfileSettings() {
  const { user, updateCurrentProfile } = useAuth();
  const { t, uiLangCode, activeLangCode, setUiLanguageOnly, setPracticeLanguageOnly } =
    useLanguage();
  const { theme, setTheme } = useTheme();
  const store = useAppStore();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [toast, setToast] = useState<string | null>(null);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const hashRecoveryCode = async (value: string) => {
    const normalized = value.toUpperCase().replace(/^TM-/, '').replace(/[^A-F0-9]/g, '');
    if (normalized.length !== 32) throw new Error('Recovery code should contain all 32 characters.');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  };

  const createRecoveryCode = async () => {
    if (!supabase || !user) return;
    setRecoveryBusy(true);
    setRecoveryError(null);
    setRecoveryMessage(null);
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const raw = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
      const code = `TM-${raw.match(/.{1,4}/g)?.join('-') || raw}`;
      const codeHash = await hashRecoveryCode(code);
      const { error } = await supabase.functions.invoke('student-recovery', { body: { action: 'create', codeHash } });
      if (error) throw error;
      setRecoveryCode(code);
      setRecoveryMessage('Your new recovery code is ready. Save it somewhere private; it is shown only once.');
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : 'Could not create a recovery code. Please try again.');
    } finally {
      setRecoveryBusy(false);
    }
  };

  const restoreProgress = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setRecoveryBusy(true);
    setRecoveryError(null);
    setRecoveryMessage(null);
    try {
      const codeHash = await hashRecoveryCode(recoveryInput);
      const { error } = await supabase.functions.invoke('student-recovery', { body: { action: 'restore', codeHash } });
      if (error) throw error;
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) throw userError || new Error('Student session could not be refreshed.');
      await syncAuthenticatedProfile(data.user);
      setRecoveryInput('');
      setRecoveryMessage('Your saved progress has been restored to this browser. Create a new recovery code to protect this copy.');
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : 'Could not restore progress. Check the code and try again.');
    } finally {
      setRecoveryBusy(false);
    }
  };


  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    updateCurrentProfile({ full_name: fullName.trim() });
    setToast(t.common.saved);
  };

  return (
    <StudentShell>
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
          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-label-lg">
              Student name
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            {t.common.save}
          </button>
        </form>

        {/* Student ID and recovery */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4">
          <div>
            <h2 className="text-title-lg font-bold">Student ID & Recovery</h2>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary mt-1">Use your Student ID as a reference and a private recovery code to move a saved progress copy to a new browser.</p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-label-lg" htmlFor="student-id">Student ID</label>
            <div className="flex gap-2">
              <input id="student-id" readOnly value={user?.id ?? ''} className="min-w-0 flex-1 px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-sm" />
              <button type="button" onClick={() => user?.id && void navigator.clipboard.writeText(user.id)} className="px-3 py-2 rounded-md border border-light-border dark:border-dark-border text-label-md">Copy ID</button>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-label-lg font-semibold">Create a recovery code</h3>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Create a one-time code before changing browsers. It expires after 30 days and can restore your progress once.</p>
            <button type="button" disabled={recoveryBusy} onClick={() => void createRecoveryCode()} className="px-4 py-2 rounded-md bg-primary text-on-primary text-label-lg disabled:opacity-50">{recoveryBusy ? 'Please wait…' : 'Generate recovery code'}</button>
            {recoveryCode && <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2"><p className="text-label-md font-semibold">Save this code now — it will not be shown again:</p><p className="font-mono text-lg font-bold break-all select-all">{recoveryCode}</p><button type="button" onClick={() => void navigator.clipboard.writeText(recoveryCode)} className="px-3 py-2 rounded-md border border-light-border dark:border-dark-border text-label-md">Copy recovery code</button></div>}
          </div>
          <form onSubmit={restoreProgress} className="space-y-2 border-t border-light-border dark:border-dark-border pt-4">
            <h3 className="text-label-lg font-semibold">Restore progress on this browser</h3>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">On a new browser, open this page and enter the recovery code from your previous browser.</p>
            <input value={recoveryInput} onChange={(event) => setRecoveryInput(event.target.value)} placeholder="TM-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autoComplete="off" className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg font-mono text-sm" />
            <button type="submit" disabled={recoveryBusy || !recoveryInput.trim()} className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border text-label-lg disabled:opacity-50">{recoveryBusy ? 'Restoring…' : 'Restore saved progress'}</button>
          </form>
          {recoveryMessage && <p role="status" className="text-sm text-success">{recoveryMessage}</p>}
          {recoveryError && <p role="alert" className="text-sm text-error">{recoveryError}</p>}
          <p className="text-xs text-light-text-muted dark:text-dark-text-muted">Keep the recovery code private. Anyone who has it may be able to copy your saved progress. It is stored as a hash, not as readable text.</p>
        </section>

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
        </div>

      </div>
      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </StudentShell>
  );
}
