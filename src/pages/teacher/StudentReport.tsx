import { Link, useParams } from 'react-router-dom';
import { TeacherShell } from '../../components/AppShell.tsx';
import { StarRow } from '../../components/StarRow.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

export default function StudentReport() {
  const { id } = useParams();
  const { t } = useLanguage();
  const store = useAppStore();

  const student = store.profiles.find((p) => p.id === id) ?? null;

  if (!student) {
    return (
      <TeacherShell>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-4">
          <h1 className="text-headline-md font-bold">Student not found</h1>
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

  const activeCode = student.active_language || 'en';
  const lang = store.languages.find((l) => l.code === activeCode) ?? store.languages[0];

  const stuProg = store.progress.filter(
    (p) => p.user_id === student.id && p.language_code === activeCode,
  );
  const stuSessions = store.sessions.filter((s) => s.user_id === student.id);

  const totalStars = stuProg.reduce((s, p) => s + p.best_stars, 0);
  const avgWpm = stuProg.length
    ? Math.round(stuProg.reduce((s, p) => s + p.best_wpm, 0) / stuProg.length)
    : 0;
  const avgAcc = stuProg.length
    ? Math.round(stuProg.reduce((s, p) => s + p.best_accuracy, 0) / stuProg.length)
    : 0;
  const streak = store.streaks[student.id]?.current_streak ?? 0;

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

        {/* Student Header */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-lg font-bold">{student.full_name}</h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {student.email} · {lang.flag_emoji} {lang.name_native}
            </p>
          </div>
          <div className="px-4 py-2 rounded-md bg-amber-tint text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 font-semibold text-label-lg">
            🔥 {streak} {t.badges.days}
          </div>
        </div>

        {/* 3 Summary Metrics */}
        <div className="grid grid-cols-3 gap-md">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.common.stars}
            </div>
            <div className="text-headline-lg font-bold text-star-amber tabular-nums">
              {totalStars}/450
            </div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              Avg {t.common.wpm}
            </div>
            <div className="text-headline-lg font-bold text-primary tabular-nums">{avgWpm}</div>
          </div>
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg">
            <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
              Avg {t.common.accuracy}
            </div>
            <div className="text-headline-lg font-bold text-success tabular-nums">{avgAcc}%</div>
          </div>
        </div>

        {/* Round Breakdown */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4">
          <h2 className="text-title-lg font-bold">{t.rounds.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {store.rounds.map((r) => {
              const rStars = store.progress
                .filter(
                  (p) =>
                    p.user_id === student.id &&
                    p.language_code === activeCode &&
                    p.round_number === r.round_number,
                )
                .reduce((s, p) => s + p.best_stars, 0);
              const pct = Math.min(100, Math.round((rStars / 45) * 100));
              return (
                <div
                  key={r.round_number}
                  className="p-3 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt space-y-1.5"
                >
                  <div className="flex justify-between text-label-md">
                    <span className="font-semibold">
                      {t.rounds.roundLabel} {r.round_number}: {r.title}
                    </span>
                    <span className="tabular-nums font-bold">{rStars}/45 ★</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface dark:bg-dark-surface overflow-hidden">
                    <div
                      className="h-full bg-star-amber rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-3">
          <h2 className="text-title-lg font-bold">{t.dashboard.recentSessions}</h2>
          {stuSessions.length === 0 ? (
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary py-4">
              No results yet.
            </p>
          ) : (
            <div className="divide-y divide-light-border dark:divide-dark-border">
              {stuSessions.slice(0, 6).map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-label-lg">
                      R{s.round_number} · L{s.level_number}
                    </div>
                    <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                      {new Date(s.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span>
                      {s.wpm} {t.common.wpm} · {s.accuracy}%
                    </span>
                    <StarRow stars={s.stars_earned} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </TeacherShell>
  );
}
