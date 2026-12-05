import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getRoundStars, isRoundUnlocked } from '../../lib/typingEngine.ts';

export default function RoundsMap() {
  const { user } = useAuth();
  const { t, activeLanguage, activeLangCode } = useLanguage();
  const store = useAppStore();

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);
  const rounds = [...store.rounds].sort((a, b) => a.round_number - b.round_number);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-headline-lg font-bold">{t.rounds.title}</h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              {t.rounds.subtitle}
            </p>
          </div>
          <Link
            to="/languages"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-label-lg"
          >
            <span>{activeLanguage.flag_emoji}</span>
            <span>{activeLanguage.name_native}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {rounds.map((round) => {
            const unlocked = isRoundUnlocked(round.round_number, userProgress, activeLangCode);
            const stars = getRoundStars(round.round_number, userProgress, activeLangCode);
            const pct = Math.min(100, Math.round((stars / 45) * 100));

            return (
              <div
                key={round.round_number}
                className={`bg-light-surface dark:bg-dark-surface border rounded-lg p-lg flex flex-col justify-between gap-4 ${
                  unlocked
                    ? 'border-light-border dark:border-dark-border'
                    : 'border-light-border/60 dark:border-dark-border/60 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-md flex items-center justify-center font-bold text-title-lg shrink-0 ${
                        unlocked
                          ? 'bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                          : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted'
                      }`}
                    >
                      {unlocked ? (
                        round.round_number
                      ) : (
                        <span className="material-symbols-outlined text-[20px]">lock</span>
                      )}
                    </div>
                    <div>
                      <div className="text-label-sm uppercase tracking-wide text-primary">
                        {t.rounds.roundLabel} {round.round_number} · {t.rounds.targetWpm}:{' '}
                        {round.default_target_wpm} {t.common.wpm}
                      </div>
                      <h2 className="text-title-lg font-bold">{round.title}</h2>
                      <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary mt-0.5">
                        {round.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-light-border dark:border-dark-border">
                  <div className="flex items-center justify-between text-label-md">
                    <span className="inline-flex items-center gap-1 tabular-nums font-semibold">
                      <span className="material-symbols-outlined text-[16px] text-star-amber icon-filled">
                        star
                      </span>
                      {stars}/45
                    </span>
                    <span className="text-light-text-muted dark:text-dark-text-muted tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
                    <div
                      className="h-full bg-star-amber rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {unlocked ? (
                    <Link
                      to={`/rounds/${round.round_number}`}
                      className="inline-flex items-center justify-center gap-2 w-full py-2 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg transition-colors"
                    >
                      <span>{t.rounds.openRound}</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </Link>
                  ) : (
                    <div className="text-center py-2 px-3 rounded-md bg-light-surface-alt dark:bg-dark-surface-alt text-body-sm text-light-text-muted dark:text-dark-text-muted">
                      {t.rounds.unlockHint}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </StudentShell>
  );
}
