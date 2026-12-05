import { useState } from 'react';
import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getLeaderboard } from '../../lib/appStore.ts';

export default function Leaderboard() {
  const { user } = useAuth();
  const { t, activeLangCode } = useLanguage();
  const store = useAppStore();

  const [timeframe, setTimeframe] = useState<'week' | 'all'>('week');
  const [langFilter, setLangFilter] = useState<string>(activeLangCode);
  const [myClassOnly, setMyClassOnly] = useState(false);

  const entries = getLeaderboard({
    languageCode: langFilter,
    timeframe,
    myClassOnly,
    currentUserId: user?.id ?? '',
  });

  const topThree = entries.slice(0, 3);
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(Boolean);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.leaderboard.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.leaderboard.subtitle}
          </p>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-md">
          <div className="inline-flex rounded-md bg-light-surface-alt dark:bg-dark-surface-alt p-1">
            <button
              type="button"
              onClick={() => setTimeframe('week')}
              className={`px-3.5 py-1.5 rounded-sm text-label-lg transition-colors ${
                timeframe === 'week'
                  ? 'bg-light-surface dark:bg-dark-surface text-primary shadow-xs'
                  : 'text-light-text-secondary dark:text-dark-text-secondary'
              }`}
            >
              {t.leaderboard.thisWeek}
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('all')}
              className={`px-3.5 py-1.5 rounded-sm text-label-lg transition-colors ${
                timeframe === 'all'
                  ? 'bg-light-surface dark:bg-dark-surface text-primary shadow-xs'
                  : 'text-light-text-secondary dark:text-dark-text-secondary'
              }`}
            >
              {t.leaderboard.allTime}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              aria-label="Filter by language"
              className="px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-label-lg"
            >
              <option value="all">{t.leaderboard.allLanguages}</option>
              {store.languages
                .filter((l) => l.is_active)
                .map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag_emoji} {l.name_native}
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => setMyClassOnly((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-label-lg transition-colors ${
                myClassOnly
                  ? 'border-primary bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                  : 'border-light-border dark:border-dark-border'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">groups</span>
              <span>{t.leaderboard.myClassOnly}</span>
            </button>
          </div>
        </div>

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md items-end">
            {podiumOrder.map((entry) => {
              const rank = entries.findIndex((e) => e.user_id === entry.user_id) + 1;
              const isFirst = rank === 1;
              const score = timeframe === 'week' ? entry.weekly_stars : entry.total_stars;
              const initials = entry.full_name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={entry.user_id}
                  className={`bg-light-surface dark:bg-dark-surface border rounded-xl p-lg text-center space-y-3 ${
                    isFirst
                      ? 'border-star-amber ring-2 ring-star-amber/20 sm:order-2'
                      : rank === 2
                        ? 'border-light-border dark:border-dark-border sm:order-1'
                        : 'border-light-border dark:border-dark-border sm:order-3'
                  }`}
                >
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-tint text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 font-bold text-label-lg">
                    #{rank}
                  </div>
                  <div
                    className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center font-bold text-title-lg ${
                      isFirst
                        ? 'bg-star-amber/20 text-amber-700 dark:text-amber-300'
                        : 'bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                    }`}
                  >
                    {initials}
                  </div>
                  <div>
                    <div className="text-title-md font-bold truncate">{entry.full_name}</div>
                    <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary tabular-nums">
                      {entry.avg_wpm} {t.common.wpm} · {entry.avg_accuracy}%
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt font-bold tabular-nums">
                    <span className="material-symbols-outlined text-[18px] text-star-amber icon-filled">
                      star
                    </span>
                    <span>{score}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Ranked Table */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg overflow-hidden">
          {entries.length === 0 ? (
            <div className="p-xl text-center text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.leaderboard.noEntries}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                    <th className="py-3 px-4 text-start">{t.leaderboard.rank}</th>
                    <th className="py-3 px-4 text-start">{t.leaderboard.learner}</th>
                    <th className="py-3 px-4 text-end">{t.common.stars}</th>
                    <th className="py-3 px-4 text-end">{t.common.wpm}</th>
                    <th className="py-3 px-4 text-end">{t.common.accuracy}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {entries.map((entry, idx) => {
                    const isMe = entry.user_id === user?.id;
                    const score = timeframe === 'week' ? entry.weekly_stars : entry.total_stars;
                    return (
                      <tr
                        key={entry.user_id}
                        className={
                          isMe
                            ? 'bg-primary-tint/60 dark:bg-primary/15 font-semibold'
                            : 'hover:bg-light-surface-alt/50 dark:hover:bg-dark-surface-alt/50'
                        }
                      >
                        <td className="py-3 px-4 tabular-nums font-bold">#{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span>{entry.full_name}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded-sm bg-primary text-on-primary text-label-sm">
                                {t.leaderboard.youBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums font-bold text-star-amber">
                          {score} ★
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums">{entry.avg_wpm}</td>
                        <td className="py-3 px-4 text-end tabular-nums">{entry.avg_accuracy}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
