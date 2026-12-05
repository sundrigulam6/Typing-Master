import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TeacherShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();
  const [toast, setToast] = useState<string | null>(null);

  const myClasses = store.classes.filter((c) => c.teacher_id === user?.id);
  const myClassIds = new Set(myClasses.map((c) => c.id));
  const members = store.classMembers.filter((m) => myClassIds.has(m.class_id));
  const uniqueStudents = new Set(members.map((m) => m.student_id));

  const studentProgress = store.progress.filter((p) => uniqueStudents.has(p.user_id));
  const avgWpm = studentProgress.length
    ? Math.round(studentProgress.reduce((s, p) => s + p.best_wpm, 0) / studentProgress.length)
    : 0;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join-class?code=${code}`);
      setToast(t.common.copied);
    } catch {
      setToast(code);
    }
  };

  return (
    <TeacherShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-headline-lg font-bold">{t.classes.teacherTitle}</h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.classes.teacherSubtitle}
            </p>
          </div>
          <Link
            to="/teacher/classes/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>{t.classes.createClassTitle}</span>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              Classes
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{myClasses.length}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.classes.studentsCount}
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{uniqueStudents.size}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              Class Avg {t.common.wpm}
            </div>
            <div className="text-headline-lg font-bold tabular-nums text-primary">{avgWpm}</div>
          </div>
        </div>

        {/* Classes List */}
        {myClasses.length === 0 ? (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">school</span>
            </div>
            <div className="space-y-1">
              <h2 className="text-title-lg font-bold">No classes yet</h2>
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                Create your first class to get a shareable TM-XXXX code for your students.
              </p>
            </div>
            <Link
              to="/teacher/classes/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>{t.classes.createClassTitle}</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {myClasses.map((cls) => {
              const lang = store.languages.find((l) => l.code === cls.language_code);
              const rosterCount = store.classMembers.filter((m) => m.class_id === cls.id).length;

              return (
                <div
                  key={cls.id}
                  className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-sm bg-primary-tint dark:bg-primary/20 text-primary dark:text-blue-300 font-mono text-label-md font-bold">
                        {cls.class_code}
                      </span>
                      <span className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                        {lang?.flag_emoji} {lang?.name_native}
                      </span>
                    </div>
                    <h2 className="text-title-lg font-bold">{cls.name}</h2>
                    {cls.description && (
                      <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                        {cls.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-light-border dark:border-dark-border flex items-center justify-between gap-3">
                    <span className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                      {rosterCount} {t.classes.studentsCount}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyCode(cls.class_code)}
                        className="px-3 py-1.5 rounded-md border border-light-border dark:border-dark-border text-label-md"
                      >
                        {t.common.copyLink}
                      </button>
                      <Link
                        to={`/teacher/classes/${cls.id}`}
                        className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-label-md"
                      >
                        {t.classes.viewClass}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </TeacherShell>
  );
}
