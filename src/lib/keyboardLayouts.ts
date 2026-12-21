import type { KeyboardLayout } from '../types/database.ts';

export type FingerZone =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'thumb'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky';

export interface KeyCell {
  code: string;
  label: string;
  shiftLabel?: string;
  finger: FingerZone;
  width?: 'normal' | 'wide' | 'space';
}

const QWERTY_ROWS: KeyCell[][] = [
  [
    { code: 'q', label: 'Q', finger: 'left-pinky' },
    { code: 'w', label: 'W', finger: 'left-ring' },
    { code: 'e', label: 'E', finger: 'left-middle' },
    { code: 'r', label: 'R', finger: 'left-index' },
    { code: 't', label: 'T', finger: 'left-index' },
    { code: 'y', label: 'Y', finger: 'right-index' },
    { code: 'u', label: 'U', finger: 'right-index' },
    { code: 'i', label: 'I', finger: 'right-middle' },
    { code: 'o', label: 'O', finger: 'right-ring' },
    { code: 'p', label: 'P', finger: 'right-pinky' },
    { code: '[', label: '[', shiftLabel: '{', finger: 'right-pinky' },
    { code: ']', label: ']', shiftLabel: '}', finger: 'right-pinky' },
    { code: '\\', label: '\\', shiftLabel: '|', finger: 'right-pinky' },
  ],
  [
    { code: 'a', label: 'A', finger: 'left-pinky' },
    { code: 's', label: 'S', finger: 'left-ring' },
    { code: 'd', label: 'D', finger: 'left-middle' },
    { code: 'f', label: 'F', finger: 'left-index' },
    { code: 'g', label: 'G', finger: 'left-index' },
    { code: 'h', label: 'H', finger: 'right-index' },
    { code: 'j', label: 'J', finger: 'right-index' },
    { code: 'k', label: 'K', finger: 'right-middle' },
    { code: 'l', label: 'L', finger: 'right-ring' },
    { code: ';', label: ';', finger: 'right-pinky' },
    { code: "'", label: "'", shiftLabel: '"', finger: 'right-pinky' },
  ],
  [
    { code: 'z', label: 'Z', finger: 'left-pinky' },
    { code: 'x', label: 'X', finger: 'left-ring' },
    { code: 'c', label: 'C', finger: 'left-middle' },
    { code: 'v', label: 'V', finger: 'left-index' },
    { code: 'b', label: 'B', finger: 'left-index' },
    { code: 'n', label: 'N', finger: 'right-index' },
    { code: 'm', label: 'M', finger: 'right-index' },
    { code: ',', label: ',', finger: 'right-middle' },
    { code: '.', label: '.', finger: 'right-ring' },
    { code: '/', label: '/', finger: 'right-pinky' },
  ],
  [{ code: ' ', label: 'SPACE', finger: 'thumb', width: 'space' }],
];

const AZERTY_ROWS: KeyCell[][] = [
  [
    { code: 'a', label: 'A', finger: 'left-pinky' },
    { code: 'z', label: 'Z', finger: 'left-ring' },
    { code: 'e', label: 'E', finger: 'left-middle' },
    { code: 'r', label: 'R', finger: 'left-index' },
    { code: 't', label: 'T', finger: 'left-index' },
    { code: 'y', label: 'Y', finger: 'right-index' },
    { code: 'u', label: 'U', finger: 'right-index' },
    { code: 'i', label: 'I', finger: 'right-middle' },
    { code: 'o', label: 'O', finger: 'right-ring' },
    { code: 'p', label: 'P', finger: 'right-pinky' },
  ],
  [
    { code: 'q', label: 'Q', finger: 'left-pinky' },
    { code: 's', label: 'S', finger: 'left-ring' },
    { code: 'd', label: 'D', finger: 'left-middle' },
    { code: 'f', label: 'F', finger: 'left-index' },
    { code: 'g', label: 'G', finger: 'left-index' },
    { code: 'h', label: 'H', finger: 'right-index' },
    { code: 'j', label: 'J', finger: 'right-index' },
    { code: 'k', label: 'K', finger: 'right-middle' },
    { code: 'l', label: 'L', finger: 'right-ring' },
    { code: 'm', label: 'M', finger: 'right-pinky' },
  ],
  [
    { code: 'w', label: 'W', finger: 'left-pinky' },
    { code: 'x', label: 'X', finger: 'left-ring' },
    { code: 'c', label: 'C', finger: 'left-middle' },
    { code: 'v', label: 'V', finger: 'left-index' },
    { code: 'b', label: 'B', finger: 'left-index' },
    { code: 'n', label: 'N', finger: 'right-index' },
    { code: ',', label: ',', finger: 'right-index' },
    { code: ';', label: ';', finger: 'right-middle' },
    { code: ':', label: ':', finger: 'right-ring' },
    { code: '!', label: '!', finger: 'right-pinky' },
  ],
  [{ code: ' ', label: 'SPACE', finger: 'thumb', width: 'space' }],
];

const QWERTZ_ROWS: KeyCell[][] = [
  [
    { code: 'q', label: 'Q', finger: 'left-pinky' },
    { code: 'w', label: 'W', finger: 'left-ring' },
    { code: 'e', label: 'E', finger: 'left-middle' },
    { code: 'r', label: 'R', finger: 'left-index' },
    { code: 't', label: 'T', finger: 'left-index' },
    { code: 'z', label: 'Z', finger: 'right-index' },
    { code: 'u', label: 'U', finger: 'right-index' },
    { code: 'i', label: 'I', finger: 'right-middle' },
    { code: 'o', label: 'O', finger: 'right-ring' },
    { code: 'p', label: 'P', finger: 'right-pinky' },
  ],
  QWERTY_ROWS[1],
  [
    { code: 'y', label: 'Y', finger: 'left-pinky' },
    { code: 'x', label: 'X', finger: 'left-ring' },
    { code: 'c', label: 'C', finger: 'left-middle' },
    { code: 'v', label: 'V', finger: 'left-index' },
    { code: 'b', label: 'B', finger: 'left-index' },
    { code: 'n', label: 'N', finger: 'right-index' },
    { code: 'm', label: 'M', finger: 'right-index' },
    { code: ',', label: ',', finger: 'right-middle' },
    { code: '.', label: '.', finger: 'right-ring' },
    { code: '-', label: '-', finger: 'right-pinky' },
  ],
  [{ code: ' ', label: 'SPACE', finger: 'thumb', width: 'space' }],
];

// Script overlays for non-Latin keyboards mapped to physical key positions
// Base and Shift faces for InPage-style Urdu plus script overlays.
const SCRIPT_OVERLAYS: Record<string, Record<string, string>> = {
  ur: {
    q: 'ق', w: 'و', e: 'ع', r: 'ر', t: 'ت', y: 'ے', u: 'ء', i: 'ی', o: 'ہ', p: 'پ',
    a: 'ا', s: 'س', d: 'د', f: 'ف', g: 'گ', h: 'ھ', j: 'ج', k: 'ک', l: 'ل', ';': '؛',
    z: 'ز', x: 'ش', c: 'چ', v: 'ط', b: 'ب', n: 'ن', m: 'م', ',': '،', '.': '۔', '/': '/',
  },
  ar: {
    q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح', '[': 'ج', ']': 'د',
    a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م', ';': 'ك', "'": 'ط',
    z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة', ',': 'و', '.': 'ز', '/': 'ظ',
  },
  hi: {
    q: 'ौ', w: 'ै', e: 'ा', r: 'ी', t: 'ू', y: 'ब', u: 'ह', i: 'ग', o: 'द', p: 'ज',
    a: 'ो', s: 'े', d: '्', f: 'ि', g: 'ु', h: 'प', j: 'र', k: 'क', l: 'त', ';': 'च',
    z: 'ण', x: 'ं', c: 'म', v: 'न', b: 'व', n: 'ल', m: 'स', ',': ',', '.': '।', '/': 'य',
  },
  bn: {
    q: 'ং', w: 'ৈ', e: 'া', r: 'ী', t: 'ূ', y: 'ব', u: 'হ', i: 'গ', o: 'দ', p: 'জ',
    a: 'ো', s: 'ে', d: '্', f: 'ি', g: 'ু', h: 'প', j: 'র', k: 'ক', l: 'ত', ';': 'চ',
    z: 'ঁ', x: 'ং', c: 'ম', v: 'ন', b: 'ভ', n: 'ল', m: 'স', ',': ',', '.': '।', '/': 'য',
  },
  ru: {
    q: 'й', w: 'ц', e: 'у', r: 'к', t: 'е', y: 'н', u: 'г', i: 'ш', o: 'щ', p: 'з',
    a: 'ф', s: 'ы', d: 'в', f: 'а', g: 'п', h: 'р', j: 'о', k: 'л', l: 'д', ';': 'ж',
    z: 'я', x: 'ч', c: 'с', v: 'м', b: 'и', n: 'т', m: 'ь', ',': 'б', '.': 'ю', '/': '.',
  },
  tr: {
    q: 'Q', w: 'W', e: 'E', r: 'R', t: 'T', y: 'Y', u: 'U', i: 'İ', o: 'O', p: 'P',
    a: 'A', s: 'S', d: 'D', f: 'F', g: 'G', h: 'H', j: 'J', k: 'K', l: 'L', ';': 'Ş',
    z: 'Z', x: 'X', c: 'C', v: 'V', b: 'B', n: 'N', m: 'M', ',': 'Ö', '.': 'Ç', '/': '.',
  },
};

const SHIFT_OVERLAYS: Record<string, Record<string, string>> = {
  ur: {
    r: 'ڑ', t: 'ٹ', u: 'ئ', o: 'ۃ', a: 'آ', s: 'ص', d: 'ڈ', g: 'غ',
    j: 'ض', k: 'خ', z: 'ذ', x: 'ژ', c: 'ث', v: 'ظ', h: 'ح', n: 'ں', ';': ':', '/': '؟',
    q: 'ْ', w: 'ّ', e: 'ٰ', y: 'َ', i: 'ِ', p: 'ُ', f: 'ً', b: 'ٓ', m: 'ٌ', l: 'ٖ',
  },
};

export function getKeyboardRows(layout: KeyboardLayout, languageCode: string): KeyCell[][] {
  const baseRows =
    layout === 'azerty' ? AZERTY_ROWS : layout === 'qwertz' ? QWERTZ_ROWS : QWERTY_ROWS;
  const overlay = SCRIPT_OVERLAYS[languageCode];
  if (!overlay) return baseRows;

  const shifted = SHIFT_OVERLAYS[languageCode] ?? {};
  return baseRows.map((row) =>
    row.map((cell) => {
      if (cell.code === ' ') return cell;
      const mapped = overlay[cell.code];
      if (!mapped) return cell;
      return { ...cell, label: mapped, shiftLabel: shifted[cell.code] };
    }),
  );
}

export function getTargetKeyInfo(
  nextChar: string | undefined,
  layout: KeyboardLayout,
  languageCode: string,
): { matchedCode: string | null; finger: FingerZone | null; label: string } {
  if (!nextChar) return { matchedCode: null, finger: null, label: '' };
  if (nextChar === ' ') {
    return { matchedCode: ' ', finger: 'thumb', label: 'Space' };
  }

  const normalized = nextChar.toLowerCase();
  const rows = getKeyboardRows(layout, languageCode);
  for (const row of rows) {
    for (const cell of row) {
      if (cell.code === normalized || cell.label.toLowerCase() === normalized || cell.shiftLabel?.toLowerCase() === normalized) {
        return { matchedCode: cell.code, finger: cell.finger, label: cell.label };
      }
    }
  }

  // Fallback mapping for accented/extended characters
  const asciiFallback = normalized.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const row of rows) {
    for (const cell of row) {
      if (cell.code === asciiFallback) {
        return { matchedCode: cell.code, finger: cell.finger, label: nextChar };
      }
    }
  }

  // Do not point learners to an arbitrary finger when this script character has no mapped physical key.
  return { matchedCode: null, finger: null, label: nextChar };
}

export const FINGER_LABELS: Record<FingerZone, string> = {
  'left-pinky': 'Left Pinky',
  'left-ring': 'Left Ring',
  'left-middle': 'Left Middle',
  'left-index': 'Left Index',
  thumb: 'Thumb (Space)',
  'right-index': 'Right Index',
  'right-middle': 'Right Middle',
  'right-ring': 'Right Ring',
  'right-pinky': 'Right Pinky',
};

/**
 * Convert Latin physical-key input into the selected script overlay.
 * This lets Urdu lessons work even when the operating system keyboard is
 * still set to English. Existing native-script input is left untouched.
 */
export function convertPhysicalInput(value: string, languageCode: string): string {
  const overlay = SCRIPT_OVERLAYS[languageCode];
  if (!overlay) return value;
  const shifted = SHIFT_OVERLAYS[languageCode] ?? {};
  return Array.from(value).map((char) => {
    if (/[a-z]/i.test(char)) {
      const key = char.toLowerCase();
      return char !== key ? (shifted[key] ?? overlay[key] ?? char) : (overlay[key] ?? char);
    }
    return char;
  }).join('');
}
