import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { joinClassByCode } from '../../lib/appStore.ts';

export default function JoinClass() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const myMemberships = store.classMembers.filter((m) => m.student_id === user?.id);
  const joinedClasses = myMemberships
    .map((m) => store.classes.find((c) => c.id === m.class_id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) return;
    const res = joinClassByCode(user.id, code);
    if (res.error || !res.classRoom) {
      setError(res.error || 'Could not join class.');
      return;
    }
    setCode('');
    setToast(`Joined ${res.classRoom.name}!`);
  };

  return (
    <StudentShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.classes.joinTitle}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.classes.joinSubtitle}
          </p>
        </div>

        <form
          onSubmit={handleJoin}
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4"
        >
          {error && (
            <div className="p-3 rounded-md bg-error-tint text-error text-body-sm">{error}</div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={t.classes.codePlaceholder}
              className="flex-1 px-4 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg font-mono text-title-md uppercase"
            />
            <button
              type="submit"
              className="px-6 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
            >
              {t.classes.joinBtn}
            </button>
          </div>
        </form>

        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4">
          <h2 className="text-title-lg font-bold">{t.classes.joinedClasses}</h2>
          {joinedClasses.length === 0 ? (
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.classes.noClasses}
            </p>
          ) : (
            <div className="space-y-3">
              {joinedClasses.map((cls) => {
                const lang = store.languages.find((l) => l.code === cls.language_code);
                return (
                  <div
                    key={cls.id}
                    className="p-4 rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-title-md font-bold">{cls.name}</div>
                      <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                        {cls.teacher_name} · {lang?.flag_emoji} {lang?.name_native} ·{' '}
                        <span className="font-mono">{cls.class_code}</span>
                      </div>
                    </div>
                    <Link
                      to="/rounds"
                      className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-label-md"
                    >
                      {t.languages.startPracticing}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </StudentShell>
  );
}
