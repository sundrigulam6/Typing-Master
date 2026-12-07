import { useNavigate } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { getLanguageStars } from '../../lib/typingEngine.ts';

export default function LanguageSelection() {
  const { user } = useAuth();
  const { t, activeLangCode, setActiveAndUiLanguage } = useLanguage();
  const store = useAppStore();
  const navigate = useNavigate();

  const activeLanguages = store.languages
    .filter((l) => l.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const userProgress = store.progress.filter((p) => p.user_id === user?.id);

  const handleSelect = (code: string) => {
    setActiveAndUiLanguage(code);
    navigate('/dashboard');
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.languages.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.languages.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-md">
          {activeLanguages.map((lang) => {
            const stars = getLanguageStars(userProgress, lang.code);
            const pct = Math.min(100, Math.round((stars / 450) * 100));
            const isActive = lang.code === activeLangCode;

            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                data-testid={`lang-card-${lang.code}`}
                className={`language-choice-card text-start p-lg rounded-lg border transition-all flex flex-col justify-between gap-4 bg-light-surface dark:bg-dark-surface hover:shadow-md ${isActive ? 'language-choice-card-active' : 'language-choice-card-idle'} ${
                  isActive
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-light-border dark:border-dark-border hover:border-primary/60'
                }`}
              >
                <div className="w-full space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{lang.flag_emoji}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-sm text-label-sm bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-secondary dark:text-dark-text-secondary uppercase">
                        {lang.direction === 'rtl' ? t.languages.rtlBadge : t.languages.ltrBadge}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-sm text-label-sm bg-primary-tint dark:bg-primary/25 text-primary dark:text-blue-300">
                          {t.languages.activeTag}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-title-lg font-bold">{lang.name_native}</div>
                    <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                      {lang.name_english}
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-2 pt-2 border-t border-light-border dark:border-dark-border">
                  <div className="flex items-center justify-between text-label-md">
                    <span className="inline-flex items-center gap-1 text-light-text-secondary dark:text-dark-text-secondary">
                      <span className="material-symbols-outlined text-[16px] text-star-amber icon-filled">
                        star
                      </span>
                      <span className="tabular-nums font-semibold text-light-text-primary dark:text-dark-text-primary">
                        {stars}/450
                      </span>
                    </span>
                    <span className="text-primary font-semibold">{t.languages.startPracticing}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
                    <div
                      className="h-full bg-star-amber rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </StudentShell>
  );
}
