import { Link, useLocation, useParams } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { StarRow } from '../../components/StarRow.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import type { SaveLevelResultOutput } from '../../lib/appStore.ts';
import { defaultTargetWpm } from '../../lib/typingEngine.ts';

export default function LevelResult() {
  const { round, level } = useParams();
  const roundNumber = Math.min(10, Math.max(1, Number(round) || 1));
  const levelNumber = Math.min(15, Math.max(1, Number(level) || 1));

  const location = useLocation();
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();

  let stateResult = location.state as SaveLevelResultOutput | null;
  if (!stateResult && typeof window !== 'undefined') {
    try {
      const cached = window.sessionStorage.getItem('tm_last_result');
      if (cached) {
        const parsed = JSON.parse(cached) as SaveLevelResultOutput;
        if (
          parsed.session.round_number === roundNumber &&
          parsed.session.level_number === levelNumber
        ) {
          stateResult = parsed;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  const fallbackSession = store.sessions.find(
    (s) =>
      s.user_id === user?.id &&
      s.round_number === roundNumber &&
      s.level_number === levelNumber,
  );

  const session = stateResult?.session ?? fallbackSession;
  const stars = session?.stars_earned ?? 0;
  const wpm = session?.wpm ?? 0;
  const accuracy = session?.accuracy ?? 0;
  const missedKeys = session?.missed_keys ?? {};
  const isNewBest = stateResult?.isNewBest ?? false;
  const newlyEarnedBadges = stateResult?.newlyEarnedBadges ?? [];

  const levelCfg = store.levels.find(
    (l) => l.round_number === roundNumber && l.level_number === levelNumber,
  );
  const targetWpm = levelCfg?.target_wpm ?? defaultTargetWpm(roundNumber);

  const passed = stars >= 1;
  const hasNextLevel = levelNumber < 15 || roundNumber < 10;
  const nextRound = levelNumber < 15 ? roundNumber : roundNumber + 1;
  const nextLevel = levelNumber < 15 ? levelNumber + 1 : 1;

  const topMissed = Object.entries(missedKeys)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <StudentShell>
      <div className="max-w-3xl mx-auto space-y-6">
        {!session ? (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-4">
            <h1 className="text-headline-md font-bold">No results yet</h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              Complete this level first to view your WPM, accuracy, and star score.
            </p>
            <Link
              to={`/play/${roundNumber}/${levelNumber}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
            >
              <span>{t.levels.startLevel}</span>
            </Link>
          </div>
        ) : (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-5 shadow-sm">
            <div className="flex justify-center">
              <StarRow stars={stars} size="lg" />
            </div>

            <div className="space-y-1.5">
              {isNewBest && (
                <span className="inline-block px-3 py-1 rounded-sm bg-amber-tint text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 text-label-md font-semibold">
                  {t.result.newBest}
                </span>
              )}
              <h1 className="text-headline-lg font-bold">
                {passed ? t.result.passedTitle : t.result.failedTitle}
              </h1>
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                {passed ? t.result.passedDesc : t.result.failedDesc}
              </p>
            </div>

            {/* 3 Metric Summary */}
            <div className="grid grid-cols-3 gap-md pt-2">
              <div className="p-md rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt">
                <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                  {t.common.wpm}
                </div>
                <div className="text-headline-lg font-bold text-primary tabular-nums">{wpm}</div>
                <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
                  {t.result.targetWas}: {targetWpm}
                </div>
              </div>

              <div className="p-md rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt">
                <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                  {t.common.accuracy}
                </div>
                <div className="text-headline-lg font-bold text-success tabular-nums">
                  {accuracy}%
                </div>
                <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                  {passed ? t.common.completed : '≥ 75%'}
                </div>
              </div>

              <div className="p-md rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt">
                <div className="text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                  {t.common.stars}
                </div>
                <div className="text-headline-lg font-bold text-star-amber tabular-nums">
                  {stars}/3
                </div>
                <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                  R{roundNumber} · L{levelNumber}
                </div>
              </div>
            </div>

            {/* Newly Unlocked Badges */}
            {newlyEarnedBadges.length > 0 && (
              <div className="p-md rounded-lg bg-primary-tint dark:bg-primary/20 border border-primary/30 text-start space-y-2">
                <div className="text-label-lg text-primary dark:text-blue-300">
                  New Badge Unlocked!
                </div>
                <div className="flex flex-wrap gap-2">
                  {newlyEarnedBadges.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-light-surface dark:bg-dark-surface text-label-md font-semibold"
                    >
                      <span className="material-symbols-outlined text-[16px] text-star-amber">
                        {b.icon}
                      </span>
                      <span>{b.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Missed Keys Breakdown */}
            <div className="pt-3 border-t border-light-border dark:border-dark-border text-start space-y-2">
              <div className="text-label-lg">{t.result.missedKeys}</div>
              {topMissed.length === 0 ? (
                <p className="text-body-sm text-success dark:text-green-400">
                  {t.result.noMissedKeys}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {topMissed.map(([key, count]) => (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-error-tint dark:bg-red-950/50 text-error dark:text-red-300 font-mono text-label-lg"
                    >
                      <span>{key === ' ' ? 'SPACE' : key}</span>
                      <span className="text-label-md opacity-75">×{count}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={`/play/${roundNumber}/${levelNumber}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface-alt text-light-text-primary dark:text-dark-text-primary hover:bg-light-surface-alt dark:hover:bg-dark-surface hover:text-primary dark:hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary text-label-lg transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">replay</span>
                <span>{t.common.retry}</span>
              </Link>

              {passed && hasNextLevel && (
                <Link
                  to={`/play/${nextRound}/${nextLevel}`}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg font-semibold"
                >
                  <span>{t.common.nextLevel}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
              )}

              <Link
                to={`/rounds/${roundNumber}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-label-lg text-light-text-secondary dark:text-dark-text-secondary hover:underline"
              >
                <span>{t.common.backToLevels}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
