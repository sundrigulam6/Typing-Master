import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyboardVisualizer } from '../../components/KeyboardVisualizer.tsx';
import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { flushPendingSaves, saveChallengeResult } from '../../lib/appStore.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { calculateAccuracy, calculateWpm, normalizeTypedText, splitGraphemes } from '../../lib/typingEngine.ts';

const DURATIONS = [1, 2, 3, 4, 5];

export default function SpeedTest() {
  const { user } = useAuth();
  const { activeLanguage } = useLanguage();
  const [durationMinutes, setDurationMinutes] = useState(1);
  const [remainingSeconds, setRemainingSeconds] = useState(60);
  const [typedText, setTypedText] = useState('');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const composingRef = useRef(false);
  const savedRunRef = useRef(false);
  const endAtRef = useRef<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const targetText = useMemo(() => {
    const source = [...activeLanguage.lines, ...activeLanguage.paragraphs].filter(Boolean).join(' ');
    const words = activeLanguage.words.filter(Boolean).join(' ');
    const base = source || words || activeLanguage.letters_pool.join(' ');
    return (base + ' ').repeat(Math.max(1, Math.ceil(50000 / Math.max(1, base.length)))).slice(0, 50000);
  }, [activeLanguage]);
  const targetChars = useMemo(() => splitGraphemes(targetText), [targetText]);
  const typedChars = useMemo(() => splitGraphemes(typedText), [typedText]);
  const currentIndex = typedChars.length;
  const visibleStart = Math.max(0, currentIndex - 40);
  const visibleTargetChars = targetChars.slice(visibleStart, Math.min(targetChars.length, currentIndex + 560));
  const nextChar = targetChars[currentIndex];
  const correctCount = typedChars.reduce((count, char, index) =>
    count + (normalizeTypedText(char) === normalizeTypedText(targetChars[index] || '') ? 1 : 0), 0);
  const errors = Math.max(0, typedChars.length - correctCount);
  const elapsedSeconds = durationMinutes * 60 - remainingSeconds;
  const wpm = calculateWpm(correctCount, Math.max(1, elapsedSeconds));
  const accuracy = calculateAccuracy(correctCount, typedChars.length);
  const progress = Math.min(100, Math.round((currentIndex / targetChars.length) * 100));

  useEffect(() => {
    setTypedText('');
    setStarted(false);
    setFinished(false);
    savedRunRef.current = false;
    setSaveStatus('idle');
    endAtRef.current = null;
    endAtRef.current = null;
    setRemainingSeconds(durationMinutes * 60);
    window.setTimeout(() => inputRef.current?.focus(), 80);
  }, [activeLanguage.code, durationMinutes]);

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      const endAt = endAtRef.current;
      if (endAt === null) return;
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemainingSeconds(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        setFinished(true);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [started, finished]);

  useEffect(() => {
    if (started && remainingSeconds === 0) setFinished(true);
  }, [started, remainingSeconds]);

  useEffect(() => {
    if (!finished || !user?.id || savedRunRef.current) return;
    savedRunRef.current = true;
    setSaveStatus('saving');
    try {
      saveChallengeResult({
        id: `speed-${user.id}-${Date.now()}`,
        activity: 'speed_test',
        language_code: activeLanguage.code,
        duration_seconds: durationMinutes * 60 - remainingSeconds,
        wpm,
        accuracy,
        errors_count: errors,
        chars_typed: typedChars.length,
        completed_at: new Date().toISOString(),
      });
      void flushPendingSaves().then(() => setSaveStatus('saved')).catch(() => setSaveStatus('error'));
    } catch {
      setSaveStatus('error');
    }
  }, [finished, user?.id, activeLanguage.code, durationMinutes, remainingSeconds, wpm, accuracy, errors, typedChars.length]);

  const handleChange = (value: string) => {
    if (finished) return;
    const next = splitGraphemes(value).slice(0, targetChars.length).join('');
    if (next.length > 0 && !started) {
      endAtRef.current = Date.now() + durationMinutes * 60 * 1000;
      setStarted(true);
    }
    setTypedText(next);
  };

  const reset = () => {
    setTypedText('');
    setStarted(false);
    setFinished(false);
    savedRunRef.current = false;
    setSaveStatus('idle');
    setRemainingSeconds(durationMinutes * 60);
    window.setTimeout(() => inputRef.current?.focus(), 50);
  };
  const formatTime = (seconds: number) =>
    String(Math.floor(seconds / 60)) + ':' + String(seconds % 60).padStart(2, '0');

  return (
    <StudentShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-headline-lg font-bold">Typing Speed Test</h1>
            <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
              Measure your typing speed and accuracy in {activeLanguage.name_english}.
            </p>
          </div>
          <Link to="/dashboard" className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border text-label-lg">
            Back to dashboard
          </Link>
        </div>
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" aria-label="Test duration">
              {DURATIONS.map((minutes) => (
                <button key={minutes} type="button" onClick={() => setDurationMinutes(minutes)}
                  disabled={started && !finished}
                  className={'px-4 py-2 rounded-md border text-label-lg ' + (durationMinutes === minutes ? 'bg-primary text-on-primary border-primary' : 'border-light-border dark:border-dark-border') + ' disabled:opacity-50'}>
                  {minutes} min
                </button>
              ))}
            </div>
            <div className="text-title-lg font-bold tabular-nums" aria-live="polite">{formatTime(remainingSeconds)}</div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-md">
              <div className="text-label-sm text-light-text-secondary dark:text-dark-text-secondary">WPM</div>
              <div className="text-headline-lg font-bold text-primary tabular-nums">{wpm}</div>
            </div>
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-md">
              <div className="text-label-sm text-light-text-secondary dark:text-dark-text-secondary">Accuracy</div>
              <div className="text-headline-lg font-bold text-success tabular-nums">{accuracy}%</div>
            </div>
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-md">
              <div className="text-label-sm text-light-text-secondary dark:text-dark-text-secondary">Errors</div>
              <div className="text-headline-lg font-bold text-error tabular-nums">{errors}</div>
            </div>
          </div>
          <div className="h-2 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: progress + '%' }} />
          </div>
          <div onClick={() => !finished && inputRef.current?.focus()}
            className="relative min-h-48 rounded-xl border-2 border-light-border dark:border-dark-border focus-within:border-primary p-lg cursor-text">
            <textarea ref={inputRef} value={typedText}
              onChange={(event) => { if (!composingRef.current) handleChange(event.target.value); }}
              onCompositionStart={() => { composingRef.current = true; }}
              onCompositionEnd={(event) => { composingRef.current = false; handleChange(event.currentTarget.value); }}
              aria-label="Speed test typing input" autoCapitalize="none" autoCorrect="off"
              spellCheck={false} disabled={finished}
              className="absolute inset-0 w-full h-full opacity-0 resize-none" />
            <div dir={activeLanguage.direction}
              className={'select-none break-words leading-[2.2] ' + (activeLanguage.direction === 'rtl' ? 'text-2xl' : 'font-mono text-lg')}>
              {visibleTargetChars.map((char, visibleIndex) => {
                const index = visibleStart + visibleIndex;
                let className = 'text-light-text-muted dark:text-dark-text-muted';
                if (index < currentIndex) className = normalizeTypedText(typedChars[index] || '') === normalizeTypedText(char)
                  ? 'text-success bg-success-tint/50 dark:bg-green-950/50' : 'text-error bg-error-tint dark:bg-red-950/60 underline';
                else if (index === currentIndex) className = 'bg-primary/20 border-b-2 border-primary';
                return <span key={index} className={className}>{char}</span>;
              })}
            </div>
            {!started && <p className="mt-4 text-center text-body-sm text-light-text-muted">Click here and start typing to begin the timer.</p>}
            {finished && <div className="mt-4 text-center"><p className="text-label-lg font-semibold text-success">Test complete. Your result is shown above.</p><p className="text-xs text-light-text-secondary dark:text-dark-text-secondary" role="status">{saveStatus === 'saving' ? 'Saving your result to your account…' : saveStatus === 'saved' ? 'Result saved to your account.' : saveStatus === 'error' ? 'Could not confirm cloud saving. Please check your connection and try again.' : ''}</p></div>}
          </div>
          <KeyboardVisualizer nextChar={nextChar} layout={user?.keyboard_layout ?? 'qwerty'}
            languageCode={activeLanguage.code} showKeyboard showFingerGuide nextKeyLabel="Next key" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
              {currentIndex} characters typed · {progress}% passage completed
            </p>
            <button type="button" onClick={reset}
              className="px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg font-semibold">
              {finished ? 'Try again' : 'Restart test'}
            </button>
          </div>
        </section>
      </div>
    </StudentShell>
  );
}
