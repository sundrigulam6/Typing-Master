import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { evaluateBadges } from '../../lib/typingEngine.ts';

export default function BadgesStreaks() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();

  const streak = (user ? store.streaks[user.id] : null) ?? {
    user_id: user?.id ?? '',
    current_streak: 0,
    best_streak: 0,
    last_practice_date: null,
    active_dates: [],
  };

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);
  const userSessions = store.sessions.filter((s) => s.user_id === user?.id);
  const earnedIds = new Set(
    store.userBadges.filter((ub) => ub.user_id === user?.id).map((ub) => ub.badge_id),
  );

  const evaluations = evaluateBadges({
    badges: store.badges,
    earnedBadgeIds: earnedIds,
    progressList: userProgress,
    sessions: userSessions,
    streak,
  });

  // Build last 14 days calendar
  const activeSet = new Set(streak.active_dates);
  const calendarDays = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(Date.now() - (13 - idx) * 86400000);
    const iso = d.toISOString().slice(0, 10);
    return {
      iso,
      dayNum: d.getDate(),
      weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
      active: activeSet.has(iso),
    };
  });

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.badges.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.badges.subtitle}
          </p>
        </div>

        {/* Streak Hero & 14-Day Calendar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                {t.badges.currentStreak}
              </div>
              <div className="text-display-lg font-bold tabular-nums text-star-amber">
                {streak.current_streak}
              </div>
              <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                {t.badges.bestStreak}: {streak.best_streak} {t.badges.days}
              </div>
            </div>
            <div className="w-16 h-16 rounded-full bg-amber-tint dark:bg-amber-900/40 flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px] text-star-amber icon-filled">
                local_fire_department
              </span>
            </div>
          </div>

          <div className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-3">
            <div className="text-title-md font-bold">{t.badges.calendarTitle}</div>
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day) => (
                <div
                  key={day.iso}
                  className={`p-2 rounded-md border text-center ${
                    day.active
                      ? 'bg-amber-tint/80 border-star-amber text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                      : 'bg-light-surface-alt dark:bg-dark-surface-alt border-light-border dark:border-dark-border text-light-text-muted'
                  }`}
                >
                  <div className="text-[11px]">{day.weekday}</div>
                  <div className="text-label-lg font-bold tabular-nums">{day.dayNum}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
          {evaluations.map(({ badge, earned, current, target, percent }) => (
            <div
              key={badge.id}
              className={`bg-light-surface dark:bg-dark-surface border rounded-xl p-lg space-y-4 ${
                earned
                  ? 'border-star-amber/60 shadow-xs'
                  : 'border-light-border dark:border-dark-border opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    earned
                      ? 'bg-amber-tint text-star-amber dark:bg-amber-900/40'
                      : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[26px] ${
                      earned ? 'icon-filled' : ''
                    }`}
                  >
                    {badge.icon}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-sm text-label-sm ${
                    earned
                      ? 'bg-success-tint text-success dark:bg-green-950/50 dark:text-green-300'
                      : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-secondary dark:text-dark-text-secondary'
                  }`}
                >
                  {earned ? t.badges.earned : t.badges.inProgress}
                </span>
              </div>

              <div>
                <h2 className="text-title-md font-bold">{badge.name}</h2>
                <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary mt-1">
                  {badge.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-label-md tabular-nums">
                  <span>
                    {Math.min(current, target)} / {target}
                  </span>
                  <span>{percent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      earned ? 'bg-success' : 'bg-primary'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </StudentShell>
  );
}
