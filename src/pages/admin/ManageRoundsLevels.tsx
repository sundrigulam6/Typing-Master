import { useState } from 'react';
import { AdminShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { adminUpdateLevel, adminUpdateRound } from '../../lib/appStore.ts';

export default function ManageRoundsLevels() {
  const { t } = useLanguage();
  const store = useAppStore();

  const [selectedRound, setSelectedRound] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  const roundObj = store.rounds.find((r) => r.round_number === selectedRound)!;
  const roundLevels = store.levels
    .filter((l) => l.round_number === selectedRound)
    .sort((a, b) => a.level_number - b.level_number);

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-headline-lg font-bold">{t.nav.manageRounds}</h1>

        {/* Round Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {store.rounds.map((r) => (
            <button
              key={r.round_number}
              type="button"
              onClick={() => setSelectedRound(r.round_number)}
              className={`px-3.5 py-2 rounded-md text-label-lg border transition-colors ${
                selectedRound === r.round_number
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface'
              }`}
            >
              R{r.round_number}
            </button>
          ))}
        </div>

        {/* Round Settings */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg grid grid-cols-1 md:grid-cols-3 gap-md items-end">
          <div className="space-y-1">
            <label className="text-label-lg block">Round Title</label>
            <input
              type="text"
              value={roundObj.title}
              onChange={(e) => adminUpdateRound({ ...roundObj, title: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
            />
          </div>
          <div className="space-y-1">
            <label className="text-label-lg block">Default Target WPM</label>
            <input
              type="number"
              min={5}
              max={150}
              value={roundObj.default_target_wpm}
              onChange={(e) =>
                adminUpdateRound({
                  ...roundObj,
                  default_target_wpm: Math.max(5, Number(e.target.value) || 10),
                })
              }
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={() => setToast(t.common.saved)}
            className="px-4 py-2 rounded-md bg-primary text-on-primary text-label-lg"
          >
            {t.admin.saveRules}
          </button>
        </div>

        {/* 15 Levels Table */}
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-light-surface-alt dark:bg-dark-surface-alt border-b border-light-border dark:border-dark-border text-label-md text-light-text-secondary dark:text-dark-text-secondary">
                  <th className="py-3 px-4 text-start">{t.levels.levelLabel}</th>
                  <th className="py-3 px-4 text-start">Target WPM</th>
                  <th className="py-3 px-4 text-start">3★ Acc %</th>
                  <th className="py-3 px-4 text-start">2★ Acc %</th>
                  <th className="py-3 px-4 text-start">1★ Acc %</th>
                  <th className="py-3 px-4 text-start">Word Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {roundLevels.map((lvl) => (
                  <tr key={lvl.id}>
                    <td className="py-2.5 px-4 font-semibold tabular-nums">
                      L{lvl.level_number}
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={5}
                        max={160}
                        value={lvl.target_wpm}
                        onChange={(e) => {
                          adminUpdateLevel({
                            ...lvl,
                            target_wpm: Number(e.target.value) || 15,
                          });
                          setToast(t.common.saved);
                        }}
                        className="w-20 px-2 py-1 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={lvl.star_3_accuracy}
                        onChange={(e) => {
                          adminUpdateLevel({
                            ...lvl,
                            star_3_accuracy: Number(e.target.value) || 95,
                          });
                          setToast(t.common.saved);
                        }}
                        className="w-20 px-2 py-1 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={lvl.star_2_accuracy}
                        onChange={(e) => {
                          adminUpdateLevel({
                            ...lvl,
                            star_2_accuracy: Number(e.target.value) || 90,
                          });
                          setToast(t.common.saved);
                        }}
                        className="w-20 px-2 py-1 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={lvl.star_1_accuracy}
                        onChange={(e) => {
                          adminUpdateLevel({
                            ...lvl,
                            star_1_accuracy: Number(e.target.value) || 75,
                          });
                          setToast(t.common.saved);
                        }}
                        className="w-20 px-2 py-1 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        placeholder="Auto"
                        value={lvl.word_count_override ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          adminUpdateLevel({
                            ...lvl,
                            word_count_override: raw ? Number(raw) : null,
                          });
                          setToast(t.common.saved);
                        }}
                        className="w-24 px-2 py-1 rounded-sm border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </AdminShell>
  );
}
