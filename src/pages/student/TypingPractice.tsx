import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { KeyboardVisualizer } from '../../components/KeyboardVisualizer.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { flushPendingSaves, saveLevelResult } from '../../lib/appStore.ts';
import { playKeyClick, playLevelCompleteChime } from '../../lib/soundEffects.ts';
import { convertPhysicalInput } from '../../lib/keyboardLayouts.ts';
import {
  calculateAccuracy,
  calculateWpm,
  defaultTargetWpm,
  generateLevelText,
  normalizeTypedText,
  splitGraphemes,
} from '../../lib/typingEngine.ts';

export default function TypingPractice() {
  const { round, level } = useParams();
  const roundNumber = Math.min(10, Math.max(1, Number(round) || 1));
  const levelNumber = Math.min(15, Math.max(1, Number(level) || 1));

  const { user, updateCurrentProfile } = useAuth();
  const { t, activeLanguage } = useLanguage();
  const store = useAppStore();
  const navigate = useNavigate();

  const levelConfig = store.levels.find(
    (l) => l.round_number === roundNumber && l.level_number === levelNumber,
  );
  const targetWpm = levelConfig?.target_wpm ?? defaultTargetWpm(roundNumber);

  const targetText = useMemo(
    () =>
      generateLevelText({
        language: activeLanguage,
        roundNumber,
        levelNumber,
        levelConfig,
      }),
    [activeLanguage, roundNumber, levelNumber, levelConfig],
  );
  const targetChars = useMemo(() => splitGraphemes(targetText), [targetText]);

  const [typedText, setTypedText] = useState('');
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [missedKeys, setMissedKeys] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);

  const [showKeyboard, setShowKeyboard] = useState(user?.show_keyboard ?? true);
  const [showFingerGuide, setShowFingerGuide] = useState(user?.show_finger_guide ?? true);
  const [soundEnabled, setSoundEnabled] = useState(user?.sound_enabled ?? true);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const committedTextRef = useRef('');
  const isComposingRef = useRef(false);

  // Reset cleanly when route params or language change
  useEffect(() => {
    setTypedText('');
    committedTextRef.current = '';
    isComposingRef.current = false;
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setMissedKeys({});
    setElapsedSeconds(0);
    setStarted(false);
    setPaused(false);
    setFinished(false);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [roundNumber, levelNumber, activeLanguage.code]);

  // Live timer tick
  useEffect(() => {
    if (!started || paused || finished) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, paused, finished]);

  const typedChars = useMemo(() => splitGraphemes(typedText), [typedText]);
  const currentIndex = typedChars.length;
  const nextChar = targetChars[currentIndex];

  const liveWpm = calculateWpm(correctKeystrokes, Math.max(elapsedSeconds, 1));
  const grossWpm = calculateWpm(totalKeystrokes, Math.max(elapsedSeconds, 1));
  const liveErrors = Math.max(0, totalKeystrokes - correctKeystrokes);
  const liveCpm = Math.round((currentIndex * 60) / Math.max(elapsedSeconds, 1));
  const liveAccuracy = calculateAccuracy(correctKeystrokes, totalKeystrokes);
  const progressPct = targetChars.length
    ? Math.min(100, Math.round((currentIndex / targetChars.length) * 100))
    : 0;

  const focusInput = () => {
    if (!paused && !finished) {
      inputRef.current?.focus();
    }
  };

  const handleRestart = () => {
    setTypedText('');
    committedTextRef.current = '';
    isComposingRef.current = false;
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setMissedKeys({});
    setElapsedSeconds(0);
    setStarted(false);
    setPaused(false);
    setFinished(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const finishSession = async (
    finalCharCount: number,
    finalTotalKeys: number,
    finalCorrectKeys: number,
    finalMissed: Record<string, number>,
  ) => {
    setFinished(true);
    const finalDuration = Math.max(1, elapsedSeconds);
    // Net WPM must use correct keystrokes, matching the live metric and excluding mistakes.
    const finalWpm = calculateWpm(finalCorrectKeys, finalDuration);
    const finalAccuracy = calculateAccuracy(finalCorrectKeys, finalTotalKeys);

    if (!user) return;
    const result = saveLevelResult({
      userId: user.id,
      languageCode: activeLanguage.code,
      roundNumber,
      levelNumber,
      wpm: finalWpm,
      accuracy: finalAccuracy,
      durationSeconds: finalDuration,
      charsTyped: finalCharCount,
      errorsCount: Math.max(0, finalTotalKeys - finalCorrectKeys),
      missedKeys: finalMissed,
    });

    try {
      // Do not navigate away until the authenticated account's cloud write has settled.
      await flushPendingSaves();
    } catch (error) {
      console.error('Typing result cloud save needs retry:', error);
    }

    if (soundEnabled) {
      playLevelCompleteChime(result.session.stars_earned >= 1);
    }

    try {
      window.sessionStorage.setItem('tm_last_result', JSON.stringify(result));
    } catch {
      // Ignore storage error
    }

    navigate(`/result/${roundNumber}/${levelNumber}`, {
      replace: true,
      state: result,
    });
  };

  const handleInputChange = (nextVal: string) => {
    if (paused || finished) return;
    if (!started && nextVal.length > 0) {
      setStarted(true);
    }

    const prevChars = splitGraphemes(committedTextRef.current);
    const nextCharsRaw = splitGraphemes(nextVal);
    const clampedChars = nextCharsRaw.slice(0, targetChars.length);

    let updatedTotal = totalKeystrokes;
    let updatedCorrect = correctKeystrokes;
    let updatedMissed = missedKeys;

    if (clampedChars.length > prevChars.length) {
      updatedMissed = { ...missedKeys };
      for (let i = prevChars.length; i < clampedChars.length; i++) {
        updatedTotal += 1;
        const expected = targetChars[i];
        const actual = clampedChars[i];
        if (normalizeTypedText(actual) === normalizeTypedText(expected)) {
          updatedCorrect += 1;
          if (soundEnabled) playKeyClick(true);
        } else {
          if (expected) {
            updatedMissed[expected] = (updatedMissed[expected] || 0) + 1;
          }
          if (soundEnabled) playKeyClick(false);
        }
      }
      setTotalKeystrokes(updatedTotal);
      setCorrectKeystrokes(updatedCorrect);
      setMissedKeys(updatedMissed);
    }

    const clampedStr = clampedChars.join('');
    committedTextRef.current = clampedStr;
    setTypedText(clampedStr);

    if (clampedChars.length >= targetChars.length) {
      finishSession(clampedChars.length, updatedTotal, updatedCorrect, updatedMissed);
    }
  };

  const toggleKeyboard = () => {
    const next = !showKeyboard;
    setShowKeyboard(next);
    updateCurrentProfile({ show_keyboard: next });
    focusInput();
  };

  const toggleFingerGuide = () => {
    const next = !showFingerGuide;
    setShowFingerGuide(next);
    updateCurrentProfile({ show_finger_guide: next });
    focusInput();
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    updateCurrentProfile({ sound_enabled: next });
    focusInput();
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col">
      {/* Top Practice Header */}
      <header className="bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border px-md lg:px-xl py-3">
        <div className="max-w-[1100px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/rounds/${roundNumber}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-light-border dark:border-dark-border hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>{t.practice.exit}</span>
            </Link>
            <div>
              <div className="text-title-md font-bold">
                {t.rounds.roundLabel} {roundNumber} · {t.levels.levelLabel} {levelNumber}
              </div>
              <div className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                {activeLanguage.flag_emoji} {activeLanguage.name_native} · {t.levels.goalWpm}:{' '}
                {targetWpm} {t.common.wpm}
              </div>
            </div>
          </div>

          {/* Live Telemetry */}
          <div className="flex items-center gap-4 sm:gap-6 tabular-nums">
            <div className="text-center">
              <div className="text-label-sm uppercase text-light-text-muted dark:text-dark-text-muted">
                {t.common.wpm}
              </div>
              <div className="text-title-lg font-bold text-primary" data-testid="live-wpm">
                {liveWpm}
              </div>
            </div>
            <div className="text-center">
              <div className="text-label-sm uppercase text-light-text-muted dark:text-dark-text-muted">
                {t.common.accuracy}
              </div>
              <div className="text-title-lg font-bold text-success" data-testid="live-accuracy">
                {liveAccuracy}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-label-sm uppercase text-light-text-muted dark:text-dark-text-muted">
                {t.practice.timer}
              </div>
              <div className="text-title-lg font-bold">{formatTime(elapsedSeconds)}</div>
            </div>
          </div>

          {/* Practice Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? t.practice.soundOn : t.practice.soundOff}
              className={`p-2 rounded-md border text-label-md ${
                soundEnabled
                  ? 'border-primary/40 bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                  : 'border-light-border dark:border-dark-border text-light-text-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {soundEnabled ? 'volume_up' : 'volume_off'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleKeyboard}
              title={t.practice.keyboardToggle}
              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-2 rounded-md border text-label-md ${
                showKeyboard
                  ? 'border-primary/40 bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                  : 'border-light-border dark:border-dark-border text-light-text-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">keyboard</span>
            </button>
            <button
              type="button"
              onClick={toggleFingerGuide}
              title={t.practice.fingerToggle}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-md border text-label-md ${
                showFingerGuide
                  ? 'border-primary/40 bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                  : 'border-light-border dark:border-dark-border text-light-text-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">pan_tool</span>
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="p-2 rounded-md border border-light-border dark:border-dark-border hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt"
              aria-label={t.practice.pause}
            >
              <span className="material-symbols-outlined text-[20px]">
                {paused ? 'play_arrow' : 'pause'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="p-2 rounded-md border border-light-border dark:border-dark-border hover:bg-light-surface-alt dark:hover:bg-dark-surface-alt"
              aria-label={t.practice.restart}
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Practice Arena */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto p-md lg:p-xl grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-5 lg:gap-6 items-start">
        <div className="min-w-0 flex flex-col justify-center gap-6">
        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-label-md text-light-text-secondary dark:text-dark-text-secondary tabular-nums">
            <span>
              {currentIndex} / {targetChars.length}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Typing Passage Card */}
        <div
          onClick={focusInput}
          className="relative bg-light-surface dark:bg-dark-surface border-2 border-light-border dark:border-dark-border focus-within:border-primary rounded-xl p-lg lg:p-xl shadow-sm cursor-text"
        >
          <textarea
            ref={inputRef}
            value={typedText}
            onChange={(e) => {
              if (isComposingRef.current) {
                setTypedText(e.target.value);
                return;
              }
              const inputValue = activeLanguage.code === 'ur'
                ? convertPhysicalInput(e.target.value, activeLanguage.code)
                : e.target.value;
              handleInputChange(inputValue);
            }}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              isComposingRef.current = false;
              const inputValue = activeLanguage.code === 'ur'
                ? convertPhysicalInput(e.currentTarget.value, activeLanguage.code)
                : e.currentTarget.value;
              handleInputChange(inputValue);
            }}
            aria-label="Typing input area"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            data-testid="typing-input"
            className="opacity-0 absolute inset-0 w-full h-full resize-none cursor-text"
          />

          <div
            dir={activeLanguage.direction}
            className={`leading-relaxed tracking-wide select-none break-words ${
              activeLanguage.direction === 'rtl'
                ? 'text-2xl lg:text-3xl leading-[2.3]'
                : 'font-mono text-xl lg:text-mono-lg'
            }`}
          >
            {targetChars.map((char, idx) => {
              let cls = 'text-light-text-muted dark:text-dark-text-muted';
              if (idx < currentIndex) {
                const isRight = normalizeTypedText(typedChars[idx] || '') === normalizeTypedText(char);
                cls = isRight
                  ? 'text-success bg-success-tint/50 dark:bg-green-950/50 dark:text-green-300 rounded-[2px]'
                  : 'text-error bg-error-tint dark:bg-red-950/60 dark:text-red-300 underline decoration-error rounded-[2px]';
              } else if (idx === currentIndex) {
                cls =
                  'bg-primary/20 text-light-text-primary dark:text-dark-text-primary border-b-2 border-primary typing-caret rounded-[2px]';
              }
              return (
                <span key={idx} className={cls}>
                  {char}
                </span>
              );
            })}
          </div>

          {!started && (
            <div className="mt-4 text-center text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.practice.tapToFocus}
            </div>
          )}
        </div>

        {/* On-Screen Keyboard & Finger Guide */}
        <KeyboardVisualizer
          nextChar={nextChar}
          layout={user?.keyboard_layout ?? 'qwerty'}
          languageCode={activeLanguage.code}
          showKeyboard={showKeyboard}
          showFingerGuide={showFingerGuide}
          nextKeyLabel={t.practice.nextKey}
        />

        </div>
        {/* Live Performance panel */}
        <aside className="w-full rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-4 shadow-sm lg:sticky lg:top-4" aria-live="polite">
          <div className="flex items-center justify-between border-b border-light-border dark:border-dark-border pb-3 mb-3">
            <div className="flex items-center gap-2 font-bold">
              <span className="material-symbols-outlined text-primary">monitoring</span>
              <span>Live Performance</span>
            </div>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold tracking-wide ${started && !paused && !finished ? 'bg-success-tint text-success' : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${started && !paused && !finished ? 'bg-success animate-pulse' : 'bg-light-text-muted'}`} />
              {finished ? 'DONE' : paused ? 'PAUSED' : started ? 'LIVE' : 'READY'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-light-text-secondary dark:text-dark-text-secondary">Net Speed</div>
              <div className="mt-1 text-2xl font-bold text-primary tabular-nums">{liveWpm}<span className="ml-1 text-xs font-medium">WPM</span></div>
            </div>
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-light-text-secondary dark:text-dark-text-secondary">Accuracy</div>
              <div className="mt-1 text-2xl font-bold text-success tabular-nums">{started ? liveAccuracy : 0}<span className="ml-1 text-xs font-medium">%</span></div>
            </div>
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-light-text-secondary dark:text-dark-text-secondary">Gross Speed</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{grossWpm}<span className="ml-1 text-xs font-medium">WPM</span></div>
            </div>
            <div className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-light-text-secondary dark:text-dark-text-secondary">Errors</div>
              <div className="mt-1 text-2xl font-bold text-error tabular-nums">{liveErrors}</div>
            </div>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-light-text-secondary dark:text-dark-text-secondary"><span className="material-symbols-outlined text-success text-base">check_circle</span>Correct Characters</span>
              <strong className="tabular-nums">{correctKeystrokes} / {totalKeystrokes}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-light-text-secondary dark:text-dark-text-secondary"><span className="material-symbols-outlined text-primary text-base">schedule</span>Time</span>
              <strong className="tabular-nums">{formatTime(elapsedSeconds)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-light-text-secondary dark:text-dark-text-secondary"><span className="material-symbols-outlined text-purple-500 text-base">speed</span>CPM</span>
              <strong className="tabular-nums">{liveCpm}</strong>
            </div>
          </div>
        </aside>
      </main>

      {/* Pause Modal Overlay */}
      {paused && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-md">
          <div className="max-w-sm w-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-5 shadow-xl">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary-tint text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">pause</span>
            </div>
            <div className="space-y-1">
              <h2 className="text-headline-md font-bold">{t.practice.pausedTitle}</h2>
              <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                {t.practice.pausedDesc}
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setTimeout(() => inputRef.current?.focus(), 40);
                }}
                className="w-full py-2.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
              >
                {t.practice.resume}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-2.5 px-4 rounded-md border border-light-border dark:border-dark-border text-label-lg"
              >
                {t.practice.restart}
              </button>
              <Link
                to={`/rounds/${roundNumber}`}
                className="block w-full py-2 px-4 text-label-lg text-light-text-secondary dark:text-dark-text-secondary"
              >
                {t.practice.exit}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
