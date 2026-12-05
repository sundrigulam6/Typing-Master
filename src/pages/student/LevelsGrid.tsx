import { Link, useParams } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { StarRow } from '../../components/StarRow.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getRoundStars, isLevelUnlocked } from '../../lib/typingEngine.ts';

export default function LevelsGrid() {
  const { round } = useParams();
  const roundNumber = Math.min(10, Math.max(1, Number(round) || 1));

  const { user } = useAuth();
  const { t, activeLangCode, activeLanguage } = useLanguage();
  const store = useAppStore();

  const roundMeta = store.rounds.find((r) => r.round_number === roundNumber);
  const levels = store.levels
    .filter((l) => l.round_number === roundNumber && l.is_active)
    .sort((a, b) => a.level_number - b.level_number);

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);
  const roundStars = getRoundStars(roundNumber, userProgress, activeLangCode);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/rounds"
              className="inline-flex items-center gap-1 text-label-lg text-primary hover:underline"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>{t.nav.rounds}</span>
            </Link>
            <h1 className="text-headline-lg font-bold">
              {t.rounds.roundLabel} {roundNumber}: {roundMeta?.title}
            </h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {activeLanguage.flag_emoji} {activeLanguage.name_native} · {roundMeta?.description}
            </p>
          </div>

          <div className="px-4 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center gap-2">
            <span className="material-symbols-outlined text-star-amber icon-filled">star</span>
            <span className="text-title-md font-bold tabular-nums">{roundStars}/45</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-md">
          {levels.map((lvl) => {
            const unlocked = isLevelUnlocked(
              roundNumber,
              lvl.level_number,
              userProgress,
              activeLangCode,
            );
            const prog = userProgress.find(
              (p) =>
                p.language_code === activeLangCode &&
                p.round_number === roundNumber &&
                p.level_number === lvl.level_number,
            );
            const bestStars = prog?.best_stars ?? 0;

            return unlocked ? (
              <Link
                key={lvl.level_number}
                to={`/play/${roundNumber}/${lvl.level_number}`}
                data-testid={`level-card-${lvl.level_number}`}
                className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-primary hover:shadow-md rounded-lg p-md flex flex-col justify-between gap-3 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-title-md font-bold">
                    {t.levels.levelLabel} {lvl.level_number}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-primary-tint dark:bg-primary/20 text-primary dark:text-blue-300 text-label-sm tabular-nums">
                    {lvl.target_wpm} {t.common.wpm}
                  </span>
                </div>

                <div className="py-1">
                  <StarRow stars={bestStars} size="sm" />
                </div>

                <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary tabular-nums">
                  {prog ? (
                    <span>
                      {t.levels.bestResult}: {prog.best_wpm} {t.common.wpm} · {prog.best_accuracy}%
                    </span>
                  ) : (
                    <span>{t.levels.notAttempted}</span>
                  )}
                </div>

                <div className="text-label-lg text-primary font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                  <span>{t.levels.startLevel}</span>
                </div>
              </Link>
            ) : (
              <div
                key={lvl.level_number}
                className="bg-light-surface-alt dark:bg-dark-surface-alt border border-light-border dark:border-dark-border rounded-lg p-md flex flex-col justify-between gap-3 opacity-65"
              >
                <div className="flex items-center justify-between">
                  <span className="text-title-md font-bold">
                    {t.levels.levelLabel} {lvl.level_number}
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-light-text-muted">
                    lock
                  </span>
                </div>
                <StarRow stars={0} size="sm" />
                <div className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
                  {t.common.locked}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </StudentShell>
  );
}
