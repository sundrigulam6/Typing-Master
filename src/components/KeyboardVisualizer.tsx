import type { KeyboardLayout } from '../types/database.ts';
import {
  FINGER_LABELS,
  getKeyboardRows,
  getTargetKeyInfo,
  type FingerZone,
  type KeyCell,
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

const NUMBER_ROW: KeyCell[] = [
  { code: '`', label: '`', shiftLabel: '~', finger: 'left-pinky' },
  ...['1','2','3','4','5'].map((n, i) => ({ code: n, label: n, shiftLabel: '!@#$%'.[i], finger: (['left-pinky','left-ring','left-middle','left-index','left-index'] as FingerZone[])[i] })),
  ...['6','7','8','9','0'].map((n, i) => ({ code: n, label: n, shiftLabel: '^&*()'.[i], finger: (['right-index','right-index','right-middle','right-ring','right-pinky'] as FingerZone[])[i] })),
  { code: '-', label: '-', shiftLabel: '_', finger: 'right-pinky' },
  { code: '=', label: '=', shiftLabel: '+', finger: 'right-pinky' },
];

function Key({ cell, active, showFingerGuide, width = 'normal', tall = false }: {
  cell: KeyCell;
  active: boolean;
  showFingerGuide: boolean;
  width?: 'normal' | 'wide' | 'space' | 'extra-wide';
  tall?: boolean;
}) {
  const widthClass = width === 'space' ? 'flex-[8] min-w-28' : width === 'extra-wide' ? 'flex-[1.8] min-w-12' : width === 'wide' ? 'flex-[1.45] min-w-10' : 'flex-1 min-w-0';
  return (
    <div
      title={cell.label}
      className={`${widthClass} ${tall ? 'h-11' : 'h-10'} relative rounded-md border-b-[3px] ${showFingerGuide ? FINGER_COLORS[cell.finger] : 'border-b-light-border dark:border-b-dark-border'} flex items-center justify-center transition-all ${active ? 'bg-primary text-on-primary border-primary-hover scale-[1.03] shadow-md ring-2 ring-primary/30' : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-primary dark:text-dark-text-primary border border-light-border dark:border-dark-border'}`}
    >
      {cell.shiftLabel && <span className="absolute top-0.5 left-1 text-[9px] leading-none opacity-65">{cell.shiftLabel}</span>}
      <span className="font-mono text-sm sm:text-base font-semibold">{cell.label}</span>
    </div>
  );
}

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
  const isActive = (cell: KeyCell) => target.matchedCode !== null && cell.code === target.matchedCode;
  const renderRow = (cells: KeyCell[], prefix?: { label: string; width?: 'wide' | 'extra-wide' }, suffix?: { label: string; width?: 'wide' | 'extra-wide' }) => (
    <div className="flex items-stretch gap-1 sm:gap-1.5 min-w-[620px]">
      {prefix && <div className={`${prefix.width === 'extra-wide' ? 'flex-[1.8]' : 'flex-[1.45]'} min-w-10 h-10 rounded-md border border-light-border dark:border-dark-border bg-light-surface text-[10px] sm:text-xs flex items-center justify-center font-semibold`}>{prefix.label}</div>}
      {cells.map((cell) => <Key key={cell.code + cell.label} cell={cell} active={isActive(cell)} showFingerGuide={showFingerGuide} />)}
      {suffix && <div className={`${suffix.width === 'extra-wide' ? 'flex-[1.8]' : 'flex-[1.45]'} min-w-10 h-10 rounded-md border border-light-border dark:border-dark-border bg-light-surface text-[10px] sm:text-xs flex items-center justify-center font-semibold`}>{suffix.label}</div>}
    </div>
  );

  return (
    <div className="space-y-3 select-none" dir="ltr">
      {showFingerGuide && target.finger && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
          <div className="flex items-center gap-2 text-body-sm">
            <span className="material-symbols-outlined text-[18px] text-primary">pan_tool</span>
            <span className="text-light-text-secondary dark:text-dark-text-secondary">{nextKeyLabel}:</span>
            <span className="font-mono font-bold px-2 py-0.5 rounded bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300">{nextChar === ' ' ? 'SPACE' : nextChar || '—'}</span>
            <span className="font-semibold text-light-text-primary dark:text-dark-text-primary">· {FINGER_LABELS[target.finger]}</span>
          </div>
          <div className="flex items-end gap-1.5" aria-hidden="true">
            {HANDS_SEQUENCE.map((f, idx) => {
              const active = target.finger === f.zone;
              return <div key={`${f.zone}-${idx}`} className={`w-5 ${f.height} rounded-t-full flex items-end justify-center pb-1 text-[9px] font-bold transition-all ${active ? 'bg-primary text-on-primary shadow-sm -translate-y-0.5' : 'bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted dark:text-dark-text-muted'} ${idx === 4 ? 'mx-1.5' : ''}`}>{f.label}</div>;
            })}
          </div>
        </div>
      )}

      {showKeyboard && (
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm p-2 sm:p-3">
          <div className="overflow-x-auto pb-1 space-y-1.5">
            <div className="min-w-[620px] flex items-center gap-1 sm:gap-1.5">
              <div className="flex-1 text-[9px] text-light-text-muted px-1">ESC</div>
              {['F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'].map((key) => <div key={key} className="flex-1 h-6 rounded border border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt text-[9px] flex items-center justify-center">{key}</div>)}
            </div>
            {renderRow(NUMBER_ROW, undefined, { label: 'Backspace', width: 'wide' })}
            {renderRow(rows[0], { label: 'Tab', width: 'wide' }, { label: '|' })}
            {renderRow(rows[1], { label: 'Caps', width: 'extra-wide' }, { label: 'Enter', width: 'extra-wide' })}
            {renderRow(rows[2], { label: 'Shift', width: 'extra-wide' }, { label: 'Shift', width: 'extra-wide' })}
            <div className="flex items-stretch gap-1 sm:gap-1.5 min-w-[620px]">
              {['Ctrl','Win','Alt'].map((key) => <div key={key} className="flex-1 h-10 rounded-md border border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt text-[10px] flex items-center justify-center">{key}</div>)}
              <Key cell={{ code: ' ', label: 'Space', finger: 'thumb', width: 'space' }} active={isActive({ code: ' ', label: 'Space', finger: 'thumb' })} showFingerGuide={showFingerGuide} width="space" />
              {['Alt','Win','Menu','Ctrl'].map((key) => <div key={key} className="flex-1 h-10 rounded-md border border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt text-[10px] flex items-center justify-center">{key}</div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
