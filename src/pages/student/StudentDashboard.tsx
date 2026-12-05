import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { StarRow } from '../../components/StarRow.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getLanguageStars, isLevelUnlocked } from '../../lib/typingEngine.ts';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { t, activeLanguage, activeLangCode } = useLanguage();
  const store = useAppStore();

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);
  const langProgress = userProgress.filter((p) => p.language_code === activeLangCode);
  const langStars = getLanguageStars(userProgress, activeLangCode);

  const userSessions = store.sessions
    .filter((s) => s.user_id === user?.id)
    .slice(0, 5);

  const streak = user ? store.streaks[user.id]?.current_streak ?? 0 : 0;
  const bestWpm = langProgress.length
    ? Math.max(...langProgress.map((p) => p.best_wpm))
    : 0;
  const avgAcc = langProgress.length
    ? Math.round(langProgress.reduce((s, p) => s + p.best_accuracy, 0) / langProgress.length)
    : 0;

  // Find next unpassed unlocked (round, level)
  let nextRound = 1;
  let nextLevel = 1;
  outer: for (let r = 1; r <= 10; r++) {
    for (let l = 1; l <= 15; l++) {
      const unlocked = isLevelUnlocked(r, l, userProgress, activeLangCode);
      const passed = langProgress.some(
        (p) => p.round_number === r && p.level_number === l && p.best_stars >= 1,
      );
      if (unlocked && !passed) {
        nextRound = r;
        nextLevel = l;
        break outer;
      }
    }
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Welcome & Continue Hero */}
        <div className="bg-primary text-on-primary rounded-xl p-lg lg:p-xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-white/15 text-label-md">
              <span>{activeLanguage.flag_emoji}</span>
              <span>
                {activeLanguage.name_native} ({activeLanguage.name_english})
              </span>
            </div>
            <h1 className="text-headline-lg font-bold">
              {t.dashboard.welcome}, {user?.full_name.split(' ')[0]}
            </h1>
            <p className="text-body-md text-blue-100">{t.dashboard.resumeHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/languages"
              className="px-4 py-2.5 rounded-md bg-white/15 hover:bg-white/25 text-label-lg transition-colors"
            >
              {t.dashboard.switchLanguage}
            </Link>
            <Link
              to={`/play/${nextRound}/${nextLevel}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-white text-primary hover:bg-blue-50 text-label-lg font-bold shadow-sm transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">play_arrow</span>
              <span>
                {t.dashboard.continuePractice} · R{nextRound} L{nextLevel}
              </span>
            </Link>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-1">
            <div className="flex items-center justify-between text-light-text-secondary dark:text-dark-text-secondary">
              <span className="text-label-md">{t.dashboard.totalStars}</span>
              <span className="material-symbols-outlined text-[20px] text-star-amber icon-filled">
                star
              </span>
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{langStars}/450</div>
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-1">
            <div className="flex items-center justify-between text-light-text-secondary dark:text-dark-text-secondary">
              <span className="text-label-md">{t.dashboard.currentStreak}</span>
              <span className="material-symbols-outlined text-[20px] text-star-amber icon-filled">
                local_fire_department
              </span>
            </div>
            <div className="text-headline-lg font-bold tabular-nums">
              {streak} {t.badges.days}
            </div>
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-1">
            <div className="flex items-center justify-between text-light-text-secondary dark:text-dark-text-secondary">
              <span className="text-label-md">{t.dashboard.bestWpm}</span>
              <span className="material-symbols-outlined text-[20px] text-primary">speed</span>
            </div>
            <div className="text-headline-lg font-bold tabular-nums">
              {bestWpm} <span className="text-body-sm font-normal">{t.common.wpm}</span>
            </div>
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-1">
            <div className="flex items-center justify-between text-light-text-secondary dark:text-dark-text-secondary">
              <span className="text-label-md">{t.dashboard.avgAccuracy}</span>
              <span className="material-symbols-outlined text-[20px] text-success">verified</span>
            </div>
            <div className="text-headline-lg font-bold tabular-nums">{avgAcc}%</div>
          </div>
        </div>

        {/* Quick Links & Recent Practice Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
          <div className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-title-lg font-bold">{t.dashboard.recentSessions}</h2>
              <Link to="/rounds" className="text-label-lg text-primary hover:underline">
                {t.dashboard.viewAllRounds}
              </Link>
            </div>

            {userSessions.length === 0 ? (
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary py-6 text-center">
                {t.dashboard.noSessions}
              </p>
            ) : (
              <div className="divide-y divide-light-border dark:divide-dark-border">
                {userSessions.map((sess) => {
                  const lang = store.languages.find((l) => l.code === sess.language_code);
                  return (
                    <div
                      key={sess.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{lang?.flag_emoji || '🌐'}</span>
                        <div>
                          <div className="text-title-md font-semibold">
                            {t.rounds.roundLabel} {sess.round_number} · {t.levels.levelLabel}{' '}
                            {sess.level_number}
                          </div>
                          <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                            {lang?.name_native} · {new Date(sess.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-end tabular-nums">
                          <div className="text-label-lg font-bold">
                            {sess.wpm} {t.common.wpm}
                          </div>
                          <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                            {sess.accuracy}%
                          </div>
                        </div>
                        <StarRow stars={sess.stars_earned} size="sm" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-lg space-y-3">
            <h2 className="text-title-lg font-bold">{t.nav.rounds}</h2>
            <div className="space-y-2.5">
              <Link
                to="/rounds"
                className="flex items-center justify-between p-3 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt hover:border-primary border border-transparent transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary">map</span>
                  <span className="text-label-lg">{t.dashboard.viewAllRounds}</span>
                </div>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </Link>
              <Link
                to="/join-class"
                className="flex items-center justify-between p-3 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt hover:border-primary border border-transparent transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-secondary">group_add</span>
                  <span className="text-label-lg">{t.dashboard.joinClassroom}</span>
                </div>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </Link>
              <Link
                to="/certificate"
                className="flex items-center justify-between p-3 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt hover:border-primary border border-transparent transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-star-amber">workspace_premium</span>
                  <span className="text-label-lg">{t.nav.certificate}</span>
                </div>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
