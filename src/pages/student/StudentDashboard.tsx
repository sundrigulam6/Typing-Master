import { Link } from 'react-router-dom';
import { AdsterraNativeBanner, StudentShell } from '../../components/AppShell.tsx';
import { StarRow } from '../../components/StarRow.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getLanguageStars, isLevelUnlocked } from '../../lib/typingEngine.ts';

const DAILY_GOAL_SECONDS = 10 * 60;

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { t, activeLanguage, activeLangCode } = useLanguage();
  const store = useAppStore();

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);
  const langProgress = userProgress.filter((p) => p.language_code === activeLangCode);
  const langStars = getLanguageStars(userProgress, activeLangCode);
  const allUserSessions = store.sessions
    .filter((s) => s.user_id === user?.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const userSessions = allUserSessions.slice(0, 5);

  const streak = user ? store.streaks[user.id]?.current_streak ?? 0 : 0;
  const bestWpm = langProgress.length ? Math.max(...langProgress.map((p) => p.best_wpm)) : 0;
  const avgAcc = langProgress.length
    ? Math.round(langProgress.reduce((s, p) => s + p.best_accuracy, 0) / langProgress.length)
    : 0;

  let nextRound = 1;
  let nextLevel = 1;
  let hasNextLevel = false;
  outer: for (let r = 1; r <= 10; r++) {
    for (let l = 1; l <= 15; l++) {
      const unlocked = isLevelUnlocked(r, l, userProgress, activeLangCode);
      const passed = langProgress.some((p) => p.round_number === r && p.level_number === l && p.best_stars >= 1);
      if (unlocked && !passed) {
        nextRound = r;
        nextLevel = l;
        hasNextLevel = true;
        break outer;
      }
    }
  }

  const todayKey = localDateKey(new Date());
  const todaySeconds = allUserSessions
    .filter((s) => localDateKey(new Date(s.created_at)) === todayKey)
    .reduce((sum, s) => sum + Math.max(0, s.duration_seconds || 0), 0);
  const goalPercent = Math.min(100, Math.round((todaySeconds / DAILY_GOAL_SECONDS) * 100));
  const remainingMinutes = Math.max(0, Math.ceil((DAILY_GOAL_SECONDS - todaySeconds) / 60));

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = localDateKey(date);
    const sessions = allUserSessions.filter((s) => localDateKey(new Date(s.created_at)) === key);
    const wpm = sessions.length ? Math.round(sessions.reduce((sum, s) => sum + s.wpm, 0) / sessions.length) : 0;
    return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), wpm, count: sessions.length };
  });
  const maxDailyWpm = Math.max(1, ...lastSevenDays.map((d) => d.wpm));

  const weakKeys = Object.entries(
    allUserSessions.slice(0, 30).reduce<Record<string, number>>((totals, session) => {
      Object.entries(session.missed_keys || {}).forEach(([key, count]) => {
        totals[key] = (totals[key] || 0) + count;
      });
      return totals;
    }, {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const completedBadges = store.userBadges.filter((b) => b.user_id === user?.id).length;

  return (
    <StudentShell>
      <div className="space-y-6">
        <section className="relative overflow-hidden bg-primary text-on-primary rounded-2xl p-lg lg:p-xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-lg">
          <div className="absolute -right-12 -top-16 w-56 h-56 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <div className="relative space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-label-md">
              <span>{activeLanguage.flag_emoji}</span>
              <span>{activeLanguage.name_native} ({activeLanguage.name_english})</span>
            </div>
            <h1 className="text-headline-lg font-bold">
              {t.dashboard.welcome}, {user?.full_name.split(' ')[0]}
            </h1>
            <p className="text-body-md text-blue-100 max-w-xl">{t.dashboard.resumeHint}</p>
            <p className="text-body-sm text-blue-100">Small practice every day builds lasting typing confidence.</p>
          </div>
          <div className="relative flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
            <Link to="/languages" className="px-4 py-3 rounded-lg bg-white/15 hover:bg-white/25 text-label-lg text-center transition-colors">
              {t.dashboard.switchLanguage}
            </Link>
            <Link
              to={`/play/${nextRound}/${nextLevel}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white text-primary hover:bg-blue-50 text-label-lg font-bold shadow-md transition-all hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="material-symbols-outlined text-[20px]">play_arrow</span>
              <span>{hasNextLevel ? `${t.dashboard.continuePractice} · R${nextRound} L${nextLevel}` : 'Practice again'}</span>
            </Link>
          </div>
        </section>

        <AdsterraNativeBanner />

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="More typing tools">
          <Link to="/speed-test" className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-4 hover:border-primary transition-colors">
            <span className="material-symbols-outlined text-primary text-2xl">speed</span>
            <div className="font-semibold mt-2">Typing Speed Test</div>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Measure your WPM and accuracy.</p>
          </Link>
          <Link to="/arcade" className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-4 hover:border-primary transition-colors">
            <span className="material-symbols-outlined text-primary text-2xl">sports_esports</span>
            <div className="font-semibold mt-2">Typing Arcade</div>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Play a one-minute word challenge.</p>
          </Link>
          <Link to="/analytics" className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-4 hover:border-primary transition-colors">
            <span className="material-symbols-outlined text-primary text-2xl">analytics</span>
            <div className="font-semibold mt-2">30-Day Analytics</div>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Review your monthly practice progress.</p>
          </Link>
        </section>
        <Link to="/urdu-keyboard" className="inline-flex items-center gap-2 text-primary hover:underline text-sm">
          <span className="material-symbols-outlined text-lg">keyboard</span> Urdu Standard keyboard reference
        </Link>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-md" aria-label="Your typing statistics">
          {[
            { label: t.dashboard.totalStars, value: <>{langStars}<span className="text-body-sm font-medium text-light-text-muted dark:text-dark-text-muted">/450</span></>, icon: 'star', color: 'text-star-amber' },
            { label: t.dashboard.currentStreak, value: <>{streak} <span className="text-body-sm font-medium">{t.badges.days}</span></>, icon: 'local_fire_department', color: 'text-orange-400' },
            { label: t.dashboard.bestWpm, value: <>{bestWpm} <span className="text-body-sm font-medium">{t.common.wpm}</span></>, icon: 'speed', color: 'text-sky-400' },
            { label: t.dashboard.avgAccuracy, value: <>{avgAcc}%</>, icon: 'verified', color: 'text-emerald-400' },
          ].map((item) => (
            <div key={item.label} className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 text-light-text-secondary dark:text-dark-text-secondary">
                <span className="text-label-md">{item.label}</span>
                <span className={`material-symbols-outlined text-[22px] ${item.color}`}>{item.icon}</span>
              </div>
              <div className="text-headline-lg font-bold tabular-nums mt-2">{item.value}</div>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
          <div className="lg:col-span-1 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-title-lg font-bold">Today's practice goal</h2>
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Just 10 minutes a day</p>
              </div>
              <span className="material-symbols-outlined text-[26px] text-emerald-500">flag</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0 rounded-full grid place-items-center" style={{ background: `conic-gradient(#14B8A6 ${goalPercent * 3.6}deg, rgba(148,163,184,.2) 0deg)` }}>
                <div className="w-[76px] h-[76px] rounded-full bg-light-surface dark:bg-dark-surface grid place-items-center">
                  <span className="text-title-lg font-bold tabular-nums">{goalPercent}%</span>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-title-md font-semibold">{goalPercent >= 100 ? 'Goal complete!' : `${remainingMinutes} min to go`}</p>
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary mt-1">
                  {goalPercent >= 100 ? 'Amazing consistency. Keep your momentum going.' : 'A short focused session is enough to make progress.'}
                </p>
              </div>
            </div>
            <div className="h-2.5 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-700" style={{ width: `${goalPercent}%` }} />
            </div>
            <p className="text-body-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">{Math.floor(todaySeconds / 60)} of 10 minutes practiced today</p>
          </div>

          <div className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-title-lg font-bold">Your typing progress</h2>
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Average words per minute over the last 7 days</p>
              </div>
              <span className="material-symbols-outlined text-primary text-[26px]">trending_up</span>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
              {lastSevenDays.map((day) => (
                <div key={day.key} className="h-full flex flex-col justify-end items-center gap-2 min-w-0">
                  <span className="text-[10px] sm:text-xs text-light-text-secondary dark:text-dark-text-secondary tabular-nums">{day.wpm || '–'}</span>
                  <div className="w-full max-w-10 h-20 rounded-t-md bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden flex items-end">
                    <div className="w-full rounded-t-md bg-gradient-to-t from-blue-700 to-cyan-400 transition-all duration-700" style={{ height: day.wpm ? `${Math.max(8, (day.wpm / maxDailyWpm) * 100)}%` : '3px' }} />
                  </div>
                  <span className="text-[10px] sm:text-xs text-light-text-muted dark:text-dark-text-muted">{day.label}</span>
                </div>
              ))}
            </div>
            {allUserSessions.length === 0 && <p className="text-body-sm text-light-text-muted dark:text-dark-text-muted text-center">Your chart will grow as you complete practice sessions.</p>}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
          <div className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-title-lg font-bold">{t.dashboard.recentSessions}</h2>
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Your latest practice at a glance</p>
              </div>
              <Link to="/rounds" className="text-label-lg text-primary hover:underline whitespace-nowrap">{t.dashboard.viewAllRounds}</Link>
            </div>
            {userSessions.length === 0 ? (
              <div className="py-7 text-center space-y-2">
                <span className="material-symbols-outlined text-4xl text-light-text-muted dark:text-dark-text-muted">keyboard</span>
                <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">{t.dashboard.noSessions}</p>
                <Link to={`/play/${nextRound}/${nextLevel}`} className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-primary text-on-primary text-label-lg">Start your first lesson</Link>
              </div>
            ) : (
              <div className="divide-y divide-light-border dark:divide-dark-border">
                {userSessions.map((sess) => {
                  const lang = store.languages.find((l) => l.code === sess.language_code);
                  return (
                    <div key={sess.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl">{lang?.flag_emoji || '🌐'}</span>
                        <div className="min-w-0">
                          <div className="text-title-md font-semibold">{t.rounds.roundLabel} {sess.round_number} · {t.levels.levelLabel} {sess.level_number}</div>
                          <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">{lang?.name_native} · {new Date(sess.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-end tabular-nums">
                          <div className="text-label-lg font-bold">{sess.wpm} {t.common.wpm}</div>
                          <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">{sess.accuracy}%</div>
                        </div>
                        <StarRow stars={sess.stars_earned} size="sm" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-lg">
            <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-title-lg font-bold">Keys to improve</h2>
                <span className="material-symbols-outlined text-amber-500">keyboard</span>
              </div>
              {weakKeys.length ? (
                <>
                  <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Keys you have missed most in recent practice.</p>
                  <div className="flex flex-wrap gap-2">
                    {weakKeys.map(([key, count]) => (
                      <span key={key} className="min-w-10 px-3 py-2 rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt border border-light-border dark:border-dark-border text-center">
                        <span className="block font-mono font-bold text-title-md">{key === ' ' ? 'SPACE' : key}</span>
                        <span className="block text-[10px] text-light-text-muted dark:text-dark-text-muted">×{count}</span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Complete a few lessons to discover which keys need a little more practice.</p>
              )}
            </div>

            <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-3 shadow-sm">
              <h2 className="text-title-lg font-bold">Your achievements</h2>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/30 grid place-items-center">
                  <span className="material-symbols-outlined text-amber-500 icon-filled">workspace_premium</span>
                </div>
                <div>
                  <div className="text-title-md font-bold tabular-nums">{completedBadges}</div>
                  <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Badges earned</div>
                </div>
              </div>
              <Link to="/badges" className="inline-flex items-center justify-between w-full rounded-lg px-3 py-2.5 bg-light-surface-alt dark:bg-dark-surface-alt hover:ring-1 hover:ring-primary text-label-lg transition-colors">
                View achievements <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link to="/certificate" className="inline-flex items-center justify-between w-full rounded-lg px-3 py-2.5 bg-light-surface-alt dark:bg-dark-surface-alt hover:ring-1 hover:ring-primary text-label-lg transition-colors">
                My certificates <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </StudentShell>
  );
}
