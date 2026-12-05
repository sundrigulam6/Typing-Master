import { useState, type FormEvent } from 'react';
import { AdminShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { adminDeleteBadge, adminSaveBadge } from '../../lib/appStore.ts';
import type { BadgeRuleType } from '../../types/database.ts';

export default function ManageBadges() {
  const { t } = useLanguage();
  const store = useAppStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('emoji_events');
  const [ruleType, setRuleType] = useState<BadgeRuleType>('total_stars');
  const [threshold, setThreshold] = useState(50);
  const [toast, setToast] = useState<string | null>(null);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    adminSaveBadge({
      id: `badge-${Date.now()}`,
      slug: name.trim().toLowerCase().replace(/\s+/g, '-'),
      name: name.trim(),
      description: description.trim() || `Reach ${threshold} ${ruleType}`,
      icon,
      rule_type: ruleType,
      rule_threshold: Math.max(1, threshold),
      is_active: true,
    });
    setName('');
    setDescription('');
    setToast(t.common.saved);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-headline-lg font-bold">{t.nav.manageBadges}</h1>

        {/* Create Badge Form */}
        <form
          onSubmit={handleCreate}
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-md items-end"
        >
          <div className="space-y-1">
            <label className="text-label-md block">Badge Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Badge name"
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
            />
          </div>
          <div className="space-y-1">
            <label className="text-label-md block">Rule Type</label>
            <select
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as BadgeRuleType)}
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
            >
              <option value="total_stars">Total Stars</option>
              <option value="streak_days">Streak Days</option>
              <option value="wpm">WPM</option>
              <option value="accuracy">Accuracy %</option>
              <option value="languages_practiced">Languages Practiced</option>
              <option value="rounds_completed">Rounds Completed</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-label-md block">Threshold</label>
            <input
              type="number"
              min={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-label-md block">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Rule description"
              className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            {t.admin.createBadge}
          </button>
        </form>

        {/* Badges List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {store.badges.map((b) => (
            <div
              key={b.id}
              className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-amber-tint text-star-amber flex items-center justify-center">
                    <span className="material-symbols-outlined icon-filled">{b.icon}</span>
                  </div>
                  <div>
                    <div className="text-title-md font-bold">{b.name}</div>
                    <div className="text-label-sm text-primary uppercase">
                      {b.rule_type} ≥ {b.rule_threshold}
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                {b.description}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-light-border dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => {
                    adminSaveBadge({ ...b, is_active: !b.is_active });
                    setToast(t.common.saved);
                  }}
                  className="text-label-md font-semibold text-primary"
                >
                  {b.is_active ? t.common.active : t.common.suspended}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    adminDeleteBadge(b.id);
                    setToast('Badge deleted.');
                  }}
                  className="text-label-md text-error"
                >
                  {t.common.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </AdminShell>
  );
}
