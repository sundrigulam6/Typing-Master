import { AdminShell } from '../../components/AppShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

export default function Analytics() {
  const { t } = useLanguage();
  const store = useAppStore();

  const langStats = store.languages.map((lang) => {
    const langProg = store.progress.filter((p) => p.language_code === lang.code);
    const stars = langProg.reduce((s, p) => s + p.best_stars, 0);
    const learners = new Set(langProg.map((p) => p.user_id)).size;
    const avgWpm = langProg.length
      ? Math.round(langProg.reduce((s, p) => s + p.best_wpm, 0) / langProg.length)
      : 0;
    const avgAcc = langProg.length
      ? Math.round(langProg.reduce((s, p) => s + p.best_accuracy, 0) / langProg.length)
      : 0;
    return { lang, stars, learners, avgWpm, avgAcc };
  });

  const maxStars = Math.max(1, ...langStats.map((x) => x.stars));

  const handleExportCsv = () => {
    const header = ['Language Code', 'Language Name', 'Learners', 'Total Stars', 'Avg WPM', 'Avg Accuracy'];
    const rows = langStats.map((row) => [
      row.lang.code,
      `"${row.lang.name_english}"`,
      row.learners,
      row.stars,
      row.avgWpm,
      row.avgAcc,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'typing-master-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-headline-lg font-bold">{t.nav.analytics}</h1>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>{t.common.exportCsv}</span>
          </button>
        </div>

        {/* Language Engagement Chart */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4">
          <h2 className="text-title-lg font-bold">Stars & Learners by Language</h2>
          {store.sessions.length === 0 && store.progress.length === 0 ? (
            <div className="py-8 text-center text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              No activity yet
            </div>
          ) : (
            <div className="space-y-3">
              {langStats.map(({ lang, stars, learners, avgWpm }) => (
                <div key={lang.code} className="space-y-1">
                  <div className="flex items-center justify-between text-label-md">
                    <span>
                      {lang.flag_emoji} {lang.name_english}
                    </span>
                    <span className="tabular-nums text-light-text-secondary dark:text-dark-text-secondary">
                      {learners} learners · {avgWpm} {t.common.wpm} · {stars} ★
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${Math.round((stars / maxStars) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
