import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TeacherShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

function SimpleQrMatrix({ seed }: { seed: string }) {
  const cells = Array.from({ length: 49 }, (_, idx) => {
    const r = Math.floor(idx / 7);
    const c = idx % 7;
    const corner =
      (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
    const hashBit = ((seed.charCodeAt(idx % seed.length) + idx * 7) % 3) === 0;
    return corner || hashBit;
  });

  return (
    <div
      className="grid grid-cols-7 gap-0.5 p-2 bg-white rounded-md border border-light-border w-20 h-20 shrink-0"
      aria-label="Class Invite QR"
    >
      {cells.map((filled, idx) => (
        <div key={idx} className={filled ? 'bg-slate-900 rounded-[1px]' : 'bg-white'} />
      ))}
    </div>
  );
}

export default function ClassDetail() {
  const { id } = useParams();
  const { t } = useLanguage();
  const store = useAppStore();
  const [toast, setToast] = useState<string | null>(null);

  const cls = store.classes.find((c) => c.id === id) ?? null;
  if (!cls) {
    return (
      <TeacherShell>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-4">
          <h1 className="text-headline-md font-bold">Class not found</h1>
          <Link
            to="/teacher"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-label-lg"
          >
            <span>{t.classes.teacherTitle}</span>
          </Link>
        </div>
      </TeacherShell>
    );
  }

  const lang = store.languages.find((l) => l.code === cls.language_code);
  const memberIds = store.classMembers
    .filter((m) => m.class_id === cls.id)
    .map((m) => m.student_id);
  const students = store.profiles.filter((p) => memberIds.includes(p.id));

  const copyInvite = async () => {
    const link = `${window.location.origin}/join-class?code=${cls.class_code}`;
    try {
      await navigator.clipboard.writeText(link);
      setToast(t.common.copied);
    } catch {
      setToast(link);
    }
  };

  return (
    <TeacherShell>
      <div className="space-y-6">
        <Link
          to="/teacher"
          className="inline-flex items-center gap-1 text-label-lg text-primary hover:underline"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>{t.classes.teacherTitle}</span>
        </Link>

        {/* Class Header & Invite Code Card */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-label-md text-primary font-semibold">
              {lang?.flag_emoji} {lang?.name_native}
            </div>
            <h1 className="text-headline-lg font-bold">{cls.name}</h1>
            {cls.description && (
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                {cls.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 p-md rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt border border-light-border dark:border-dark-border">
            <SimpleQrMatrix seed={cls.class_code} />
            <div className="space-y-1.5">
              <div className="text-label-sm uppercase text-light-text-muted dark:text-dark-text-muted">
                {t.classes.classCode}
              </div>
              <div className="text-headline-md font-mono font-bold text-primary">
                {cls.class_code}
              </div>
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex items-center gap-1 text-label-md text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]">content_copy</span>
                <span>{t.common.copyLink}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Roster Table */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl overflow-hidden">
          <div className="px-lg py-md border-b border-light-border dark:border-dark-border flex items-center justify-between">
            <h2 className="text-title-lg font-bold">
              {t.classes.studentsCount} ({students.length})
            </h2>
          </div>

          {students.length === 0 ? (
            <div className="p-xl text-center text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              No students yet. Share code{' '}
              <span className="font-mono font-bold">{cls.class_code}</span> so students can join
              this class.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-light-surface-alt dark:bg-dark-surface-alt border-b border-light-border dark:border-dark-border text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                    <th className="py-3 px-4 text-start">{t.leaderboard.learner}</th>
                    <th className="py-3 px-4 text-end">{t.common.stars}</th>
                    <th className="py-3 px-4 text-end">{t.common.wpm}</th>
                    <th className="py-3 px-4 text-end">{t.common.accuracy}</th>
                    <th className="py-3 px-4 text-end"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {students.map((stu) => {
                    const stuProg = store.progress.filter(
                      (p) => p.user_id === stu.id && p.language_code === cls.language_code,
                    );
                    const totalStars = stuProg.reduce((s, p) => s + p.best_stars, 0);
                    const avgWpm = stuProg.length
                      ? Math.round(stuProg.reduce((s, p) => s + p.best_wpm, 0) / stuProg.length)
                      : 0;
                    const avgAcc = stuProg.length
                      ? Math.round(
                          stuProg.reduce((s, p) => s + p.best_accuracy, 0) / stuProg.length,
                        )
                      : 0;

                    return (
                      <tr key={stu.id}>
                        <td className="py-3 px-4">
                          <div className="font-semibold">{stu.full_name}</div>
                          <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                            {stu.email}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums font-bold text-star-amber">
                          {totalStars} ★
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums">{avgWpm}</td>
                        <td className="py-3 px-4 text-end tabular-nums">{avgAcc}%</td>
                        <td className="py-3 px-4 text-end">
                          <Link
                            to={`/teacher/students/${stu.id}`}
                            className="px-3 py-1.5 rounded-md bg-primary-tint dark:bg-primary/20 text-primary dark:text-blue-300 text-label-md font-semibold"
                          >
                            {t.classes.viewReport}
                          </Link>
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
    </TeacherShell>
  );
}
