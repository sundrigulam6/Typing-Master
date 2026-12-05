import type { KeyboardLayout } from '../types/database.ts';
import {
  FINGER_LABELS,
  getKeyboardRows,
  getTargetKeyInfo,
  type FingerZone,
} from '../lib/keyboardLayouts.ts';

const FINGER_COLORS: Record<FingerZone, string> = {
  'left-pinky': 'border-b-rose-400',
  'left-ring': 'border-b-amber-400',
  'left-middle': 'border-b-emerald-400',
  'left-index': 'border-b-blue-400',
  thumb: 'border-b-teal-500',
  'right-index': 'border-b-indigo-400',
  'right-middle': 'border-b-emerald-400',
  'right-ring': 'border-b-amber-400',
  'right-pinky': 'border-b-rose-400',
};

const HANDS_SEQUENCE: { zone: FingerZone; label: string; height: string }[] = [
  { zone: 'left-pinky', label: 'L5', height: 'h-7' },
  { zone: 'left-ring', label: 'L4', height: 'h-9' },
  { zone: 'left-middle', label: 'L3', height: 'h-10' },
  { zone: 'left-index', label: 'L2', height: 'h-9' },
  { zone: 'thumb', label: 'Th', height: 'h-6' },
  { zone: 'right-index', label: 'R2', height: 'h-9' },
  { zone: 'right-middle', label: 'R3', height: 'h-10' },
  { zone: 'right-ring', label: 'R4', height: 'h-9' },
  { zone: 'right-pinky', label: 'R5', height: 'h-7' },
];

export function KeyboardVisualizer({
  nextChar,
  layout,
  languageCode,
  showKeyboard,
  showFingerGuide,
  nextKeyLabel,
}: {
  nextChar: string | undefined;
  layout: KeyboardLayout;
  languageCode: string;
  showKeyboard: boolean;
  showFingerGuide: boolean;
  nextKeyLabel: string;
}) {
  if (!showKeyboard && !showFingerGuide) return null;

  const rows = getKeyboardRows(layout, languageCode);
  const target = getTargetKeyInfo(nextChar, layout, languageCode);

  return (
    <div className="space-y-3 select-none" dir="ltr">
      {showFingerGuide && target.finger && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
          <div className="flex items-center gap-2 text-body-sm">
            <span className="material-symbols-outlined text-[18px] text-primary">pan_tool</span>
            <span className="text-light-text-secondary dark:text-dark-text-secondary">
              {nextKeyLabel}:
            </span>
            <span className="font-mono font-bold px-2 py-0.5 rounded bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300">
              {nextChar === ' ' ? 'SPACE' : nextChar || '—'}
            </span>
            <span className="font-semibold text-light-text-primary dark:text-dark-text-primary">
              · {FINGER_LABELS[target.finger]}
            </span>
          </div>

          <div className="flex items-end gap-1.5" aria-hidden="true">
            {HANDS_SEQUENCE.map((f, idx) => {
              const active = target.finger === f.zone;
              return (
                <div
                  key={`${f.zone}-${idx}`}
                  className={`w-5 ${f.height} rounded-t-full flex items-end justify-center pb-1 text-[9px] font-bold transition-all ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm -translate-y-0.5'
                      : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted dark:text-dark-text-muted'
                  } ${idx === 4 ? 'mx-1.5' : ''}`}
                >
                  {f.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showKeyboard && (
        <div className="hidden md:flex flex-col gap-1.5 p-4 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-1.5">
              {row.map((cell) => {
                const isActive =
                  target.matchedCode !== null && cell.code === target.matchedCode;
                const widthClass =
                  cell.width === 'space'
                    ? 'w-64'
                    : cell.width === 'wide'
                      ? 'w-16'
                      : 'w-11';
                return (
                  <div
                    key={cell.code + cell.label}
                    className={`${widthClass} h-10 rounded-sm border-b-2 ${
                      showFingerGuide
                        ? FINGER_COLORS[cell.finger]
                        : 'border-b-light-border dark:border-b-dark-border'
                    } flex items-center justify-center font-mono text-label-lg transition-all ${
                      isActive
                        ? 'bg-primary text-on-primary border-primary-hover scale-105 shadow-md ring-2 ring-primary/30'
                        : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-primary dark:text-dark-text-primary border border-light-border dark:border-dark-border'
                    }`}
                  >
                    {cell.label}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
