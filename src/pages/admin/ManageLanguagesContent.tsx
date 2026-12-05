import { useEffect, useState, type FormEvent } from 'react';
import { AdminShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { adminSaveLanguage } from '../../lib/appStore.ts';
import type { Language, TextDirection } from '../../types/database.ts';

export default function ManageLanguagesContent() {
  const { t } = useLanguage();
  const store = useAppStore();

  const [selectedCode, setSelectedCode] = useState(store.languages[0]?.code || 'en');
  const [addingNew, setAddingNew] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const currentLang = store.languages.find((l) => l.code === selectedCode) ?? store.languages[0];

  const [nameEnglish, setNameEnglish] = useState('');
  const [nameNative, setNameNative] = useState('');
  const [newCode, setNewCode] = useState('');
  const [flagEmoji, setFlagEmoji] = useState('🌐');
  const [direction, setDirection] = useState<TextDirection>('ltr');
  const [isActive, setIsActive] = useState(true);
  const [lettersText, setLettersText] = useState('');
  const [wordsText, setWordsText] = useState('');
  const [linesText, setLinesText] = useState('');
  const [paragraphsText, setParagraphsText] = useState('');

  useEffect(() => {
    if (addingNew) {
      setNewCode('');
      setNameEnglish('');
      setNameNative('');
      setFlagEmoji('🌐');
      setDirection('ltr');
      setIsActive(true);
      setLettersText('');
      setWordsText('');
      setLinesText('');
      setParagraphsText('');
      return;
    }
    if (!currentLang) return;
    setNewCode(currentLang.code);
    setNameEnglish(currentLang.name_english);
    setNameNative(currentLang.name_native);
    setFlagEmoji(currentLang.flag_emoji);
    setDirection(currentLang.direction);
    setIsActive(currentLang.is_active);
    setLettersText(currentLang.letters_pool.join(', '));
    setWordsText(currentLang.words.join(', '));
    setLinesText(currentLang.lines.join('\n'));
    setParagraphsText(currentLang.paragraphs.join('\n\n'));
  }, [currentLang, addingNew]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = (addingNew ? newCode : currentLang.code).trim().toLowerCase();
    if (!cleanCode || !nameEnglish.trim()) return;

    const payload: Language = {
      code: cleanCode,
      name_english: nameEnglish.trim(),
      name_native: nameNative.trim() || nameEnglish.trim(),
      direction,
      flag_emoji: flagEmoji.trim() || '🌐',
      font_family: currentLang?.font_family || 'Inter',
      is_active: isActive,
      sort_order: addingNew ? store.languages.length + 1 : currentLang.sort_order,
      letters_pool: lettersText
        .split(/[\s,]+/)
        .map((x) => x.trim())
        .filter(Boolean),
      words: wordsText
        .split(/[\s,]+/)
        .map((x) => x.trim())
        .filter(Boolean),
      lines: linesText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      paragraphs: paragraphsText
        .split(/\n{2,}/)
        .map((x) => x.trim())
        .filter(Boolean),
    };

    adminSaveLanguage(payload);
    setAddingNew(false);
    setSelectedCode(cleanCode);
    setToast(t.common.saved);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-headline-lg font-bold">{t.nav.manageLanguages}</h1>
          <button
            type="button"
            onClick={() => setAddingNew(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>{t.admin.addLanguage}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-lg">
          {/* Language Selector List */}
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-sm space-y-1">
            {store.languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setAddingNew(false);
                  setSelectedCode(lang.code);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-start text-label-lg transition-colors ${
                  !addingNew && selectedCode === lang.code
                    ? 'bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                    : 'hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt'
                }`}
              >
                <span className="truncate">
                  {lang.flag_emoji} {lang.name_native}
                </span>
                <span className="text-label-sm opacity-70 uppercase">{lang.code}</span>
              </button>
            ))}
          </div>

          {/* Editor Form */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-3 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
              <div className="space-y-1">
                <label className="text-label-lg block">Code</label>
                <input
                  type="text"
                  disabled={!addingNew}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="Language code"
                  className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
                />
              </div>
              <div className="space-y-1">
                <label className="text-label-lg block">English Name</label>
                <input
                  type="text"
                  value={nameEnglish}
                  onChange={(e) => setNameEnglish(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
                />
              </div>
              <div className="space-y-1">
                <label className="text-label-lg block">Native Name</label>
                <input
                  type="text"
                  value={nameNative}
                  onChange={(e) => setNameNative(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md items-center">
              <div className="space-y-1">
                <label className="text-label-lg block">Flag Emoji</label>
                <input
                  type="text"
                  value={flagEmoji}
                  onChange={(e) => setFlagEmoji(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
                />
              </div>
              <div className="space-y-1">
                <label className="text-label-lg block">Direction</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as TextDirection)}
                  className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg"
                >
                  <option value="ltr">LTR</option>
                  <option value="rtl">RTL</option>
                </select>
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-label-lg">{t.common.active}</span>
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-label-lg block">Letters Pool (comma-separated)</label>
              <input
                type="text"
                dir={direction}
                value={lettersText}
                onChange={(e) => setLettersText(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg font-mono text-body-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-label-lg block">Words (comma-separated)</label>
              <textarea
                rows={3}
                dir={direction}
                value={wordsText}
                onChange={(e) => setWordsText(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-label-lg block">Practice Lines (one per line)</label>
              <textarea
                rows={4}
                dir={direction}
                value={linesText}
                onChange={(e) => setLinesText(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-label-lg block">
                Paragraphs (separated by blank line)
              </label>
              <textarea
                rows={5}
                dir={direction}
                value={paragraphsText}
                onChange={(e) => setParagraphsText(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-sm"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
            >
              {t.common.save}
            </button>
          </form>
        </div>
      </div>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </AdminShell>
  );
}
