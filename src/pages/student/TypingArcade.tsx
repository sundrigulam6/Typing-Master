import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { flushPendingSaves, saveChallengeResult } from '../../lib/appStore.ts';
import { normalizeTypedText } from '../../lib/typingEngine.ts';

const ROUND_SECONDS = 60;

export default function TypingArcade() {
  const { activeLanguage } = useLanguage();
  const { user } = useAuth();
  const words = useMemo(() => activeLanguage.words.filter(Boolean), [activeLanguage]);
  const [seconds, setSeconds] = useState(ROUND_SECONDS);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [correct, setCorrect] = useState(0);
  const [errors, setErrors] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const savedRunRef = useRef(false);
  const endAtRef = useRef<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const currentWord = words.length ? words[index % words.length] : '';
  const accuracy = correct + errors ? Math.round((correct / (correct + errors)) * 100) : 100;

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      const endAt = endAtRef.current;
      if (endAt === null) return;
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        setFinished(true);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [started, finished]);

  useEffect(() => {
    if (started && seconds === 0) setFinished(true);
  }, [started, seconds]);

  useEffect(() => {
    if (!finished || !user?.id || savedRunRef.current) return;
    savedRunRef.current = true;
    setSaveStatus('saving');
    try {
      saveChallengeResult({
        id: `arcade-${user.id}-${Date.now()}`,
        activity: 'typing_arcade',
        language_code: activeLanguage.code,
        duration_seconds: ROUND_SECONDS - seconds,
        wpm: Math.round(correct * 60 / Math.max(1, ROUND_SECONDS - seconds)),
        accuracy,
        errors_count: errors,
        chars_typed: correct + errors,
        correct_words: correct,
        completed_at: new Date().toISOString(),
      });
      void flushPendingSaves().then(() => setSaveStatus('saved')).catch(() => setSaveStatus('error'));
    } catch {
      setSaveStatus('error');
    }
  }, [finished, user?.id, activeLanguage.code, seconds, correct, errors, accuracy]);

  const submitWord = () => {
    if (!value.trim() || finished || !currentWord) return;
    if (!started) {
      endAtRef.current = Date.now() + ROUND_SECONDS * 1000;
      setStarted(true);
    }
    if (normalizeTypedText(value.trim()) === normalizeTypedText(currentWord)) setCorrect((n) => n + 1);
    else setErrors((n) => n + 1);
    setIndex((n) => n + 1);
    setValue('');
    inputRef.current?.focus();
  };

  const reset = () => {
    endAtRef.current = null;
    setSeconds(ROUND_SECONDS);
    setStarted(false);
    setFinished(false);
    setIndex(0);
    setValue('');
    setCorrect(0);
    setErrors(0);
    savedRunRef.current = false;
    setSaveStatus('idle');
    window.setTimeout(() => inputRef.current?.focus(), 50);
  };

  const wpm = Math.round(correct);

  return (
    <StudentShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-headline-lg font-bold">Typing Arcade</h1><p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">A one-minute word challenge in {activeLanguage.name_english}.</p></div>
          <Link to="/dashboard" className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border">Back to dashboard</Link>
        </div>
        <section className="rounded-2xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 sm:p-8 space-y-6">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-light-surface-alt dark:bg-dark-surface-alt p-3"><div className="text-label-sm text-light-text-secondary">TIME</div><div className="text-headline-lg font-bold tabular-nums">{seconds}s</div></div>
            <div className="rounded-xl bg-light-surface-alt dark:bg-dark-surface-alt p-3"><div className="text-label-sm text-light-text-secondary">WORDS</div><div className="text-headline-lg font-bold text-primary tabular-nums">{correct}</div></div>
            <div className="rounded-xl bg-light-surface-alt dark:bg-dark-surface-alt p-3"><div className="text-label-sm text-light-text-secondary">ACCURACY</div><div className="text-headline-lg font-bold text-success tabular-nums">{accuracy}%</div></div>
          </div>
          <div className="text-center py-7 rounded-xl bg-light-surface-alt dark:bg-dark-surface-alt">
            <div className="text-label-sm uppercase tracking-wider text-light-text-secondary mb-3">Type this word</div>
            <div className="text-4xl sm:text-5xl font-bold tracking-wide" dir={activeLanguage.direction}>{finished ? 'Challenge complete!' : currentWord}</div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input ref={inputRef} value={value} onChange={(e) => { if (!finished) {
              setValue(e.target.value);
              if (!started && e.target.value) {
                endAtRef.current = Date.now() + ROUND_SECONDS * 1000;
                setStarted(true);
              }
            } }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitWord(); } }} disabled={finished} autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Type the word and press Enter" dir={activeLanguage.direction} className="flex-1 min-w-0 rounded-lg border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            <button type="button" onClick={submitWord} disabled={finished || !value.trim()} className="px-6 py-3 rounded-lg bg-primary text-on-primary font-semibold disabled:opacity-50">Submit</button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-body-sm text-light-text-secondary"><span>Wrong words: {errors}</span><span>{started ? 'Keep going!' : 'Start typing to begin the timer.'}</span></div>
          {finished && <div className="rounded-xl border border-success/30 bg-success-tint/30 dark:bg-green-950/20 p-4 text-center space-y-2"><h2 className="text-title-lg font-bold">Your result</h2><p>{correct} correct words · {errors} mistakes · {accuracy}% accuracy</p><p className="font-semibold">{wpm} correct words per minute</p><p className="text-xs text-light-text-secondary dark:text-dark-text-secondary" role="status">{saveStatus === 'saving' ? 'Saving your result to your account…' : saveStatus === 'saved' ? 'Result saved to your account.' : saveStatus === 'error' ? 'Could not confirm cloud saving. Please check your connection and try again.' : ''}</p></div>}
          <div className="flex justify-end"><button type="button" onClick={reset} className="px-5 py-2.5 rounded-lg border border-light-border dark:border-dark-border font-semibold">{finished ? 'Play again' : 'Restart challenge'}</button></div>
        </section>
        <p className="text-xs text-light-text-muted dark:text-dark-text-muted">Your Arcade results are saved separately from lesson stars and certificates.</p>
      </div>
    </StudentShell>
  );
}
