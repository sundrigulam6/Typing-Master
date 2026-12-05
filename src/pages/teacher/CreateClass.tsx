import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TeacherShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { createClassRoom } from '../../lib/appStore.ts';

export default function CreateClass() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const store = useAppStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [languageCode, setLanguageCode] = useState('en');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Please enter a class name.');
      return;
    }
    if (!user) return;
    const created = createClassRoom({
      teacherId: user.id,
      teacherName: user.full_name,
      name,
      description,
      languageCode,
    });
    navigate(`/teacher/classes/${created.id}`);
  };

  return (
    <TeacherShell>
      <div className="max-w-xl mx-auto space-y-6">
        <div className="space-y-1">
          <Link
            to="/teacher"
            className="inline-flex items-center gap-1 text-label-lg text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>{t.common.back}</span>
          </Link>
          <h1 className="text-headline-lg font-bold">{t.classes.createClassTitle}</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4"
        >
          {error && (
            <div className="p-3 rounded-md bg-error-tint text-error text-body-sm">{error}</div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="cls-name" className="block text-label-lg">
              {t.classes.className}
            </label>
            <input
              id="cls-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.classes.className}
              className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cls-desc" className="block text-label-lg">
              {t.classes.classDesc}
            </label>
            <textarea
              id="cls-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.classes.classDesc}
              className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cls-lang" className="block text-label-lg">
              {t.classes.classLang}
            </label>
            <select
              id="cls-lang"
              value={languageCode}
              onChange={(e) => setLanguageCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md"
            >
              {store.languages
                .filter((l) => l.is_active)
                .map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag_emoji} {l.name_native} ({l.name_english})
                  </option>
                ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
          >
            {t.classes.createBtn}
          </button>
        </form>
      </div>
    </TeacherShell>
  );
}
