import type {
  Badge,
  Language,
  Level,
  PracticeSession,
  UserProgress,
  UserStreak,
} from '../types/database.ts';

const BASE_WORDS_BY_ROUND: Record<number, number> = {
  2: 8,
  3: 16,
  4: 24,
  5: 36,
  6: 50,
  7: 70,
  8: 90,
  9: 110,
  10: 140,
};

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function splitCodePoints(str: string): string[] {
  return Array.from(str);
}

/** Split text into user-perceived characters so Indic combining marks stay with their base letter. */
export function normalizeTypedText(str: string): string {
  // Canonical Unicode normalization prevents visually identical Urdu/Arabic/Indic
  // characters from being marked wrong solely because their code-point sequence differs.
  return str.normalize('NFC');
}

export function splitGraphemes(str: string): string[] {
  const normalized = normalizeTypedText(str);
  if (typeof Intl.Segmenter === 'function') {
    return Array.from(
      new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(normalized),
      (part) => part.segment,
    );
  }
  return Array.from(normalized);
}

export function defaultTargetWpm(roundNumber: number): number {
  return 8 + 3 * roundNumber;
}

export function computeRoundWordCount(
  roundNumber: number,
  levelNumber: number,
  override?: number | null,
): number {
  if (override && override > 0) {
    return override;
  }
  if (roundNumber === 1) {
    if (levelNumber === 1) return 6;
    if (levelNumber <= 5) return 6 + 2 * levelNumber;
    return (levelNumber - 5) * 2;
  }
  const base = BASE_WORDS_BY_ROUND[roundNumber] ?? 70;
  return Math.max(1, Math.round(base * (0.5 + (0.5 * levelNumber) / 15)));
}

export function generateLevelText(params: {
  language: Pick<Language, 'code' | 'letters_pool' | 'words' | 'lines' | 'paragraphs'>;
  roundNumber: number;
  levelNumber: number;
  levelConfig?: Partial<Level>;
}): string {
  const { language, roundNumber, levelNumber, levelConfig } = params;
  const rng = createSeededRng(`${language.code}:${roundNumber}:${levelNumber}`);

  const pool =
    levelConfig?.letter_pool_override && levelConfig.letter_pool_override.length > 0
      ? levelConfig.letter_pool_override
      : language.letters_pool.length > 0
        ? language.letters_pool
        : ['a', 's', 'd', 'f', 'j', 'k', 'l'];

  const words =
    language.words.length > 0 ? language.words : ['type', 'fast', 'learn', 'focus', 'keys'];

  if (roundNumber === 1) {
    if (levelNumber === 1) {
      const firstLetter = pool[0] ?? 'f';
      const count = levelConfig?.word_count_override ?? 6;
      return Array.from({ length: count }, () => firstLetter).join(' ');
    }

    if (levelNumber >= 2 && levelNumber <= 5) {
      const growingSize = Math.min(pool.length, levelNumber + 2);
      const subPool = pool.slice(0, growingSize);
      const letterCount = levelConfig?.word_count_override ?? 6 + 2 * levelNumber;
      const chosen: string[] = [];
      for (let i = 0; i < letterCount; i++) {
        const idx = Math.floor(rng() * subPool.length);
        chosen.push(subPool[idx]);
      }
      return chosen.join(' ');
    }

    const wordCount = levelConfig?.word_count_override ?? (levelNumber - 5) * 2;
    const chosenWords: string[] = [];
    for (let i = 0; i < wordCount; i++) {
      const idx = Math.floor(rng() * words.length);
      chosenWords.push(words[idx]);
    }
    return chosenWords.join(' ');
  }

  const targetWords = computeRoundWordCount(
    roundNumber,
    levelNumber,
    levelConfig?.word_count_override,
  );

  // Assemble natural corpus from lines/paragraphs/words
  const collected: string[] = [];
  const sourceBlocks =
    roundNumber >= 5 && language.paragraphs.length > 0
      ? [...language.paragraphs, ...language.lines]
      : language.lines.length > 0
        ? [...language.lines, ...language.paragraphs]
        : [];

  if (sourceBlocks.length > 0) {
    const startBlock = Math.floor(rng() * sourceBlocks.length);
    let cursor = startBlock;
    let guard = 0;
    while (collected.length < targetWords && guard < 40) {
      const block = sourceBlocks[cursor % sourceBlocks.length];
      const blockWords = block
        .trim()
        .split(/\s+/)
        .filter((w) => w.length > 0);
      collected.push(...blockWords);
      cursor += 1;
      guard += 1;
    }
  }

  while (collected.length < targetWords) {
    const idx = Math.floor(rng() * words.length);
    collected.push(words[idx]);
  }

  return collected.slice(0, targetWords).join(' ');
}

export function calculateWpm(charsTyped: number, elapsedSeconds: number): number {
  if (charsTyped <= 0) return 0;
  const effectiveMinutes = Math.max(elapsedSeconds, 1) / 60;
  return Math.round(charsTyped / 5 / effectiveMinutes);
}

export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  const ratio = Math.max(0, Math.min(1, correctKeystrokes / totalKeystrokes));
  return Math.round(ratio * 100);
}

export function calculateStars(params: {
  wpm: number;
  accuracy: number;
  targetWpm: number;
  star3Acc?: number;
  star2Acc?: number;
  star1Acc?: number;
}): 0 | 1 | 2 | 3 {
  const {
    wpm,
    accuracy,
    targetWpm,
    star3Acc = 95,
    star2Acc = 90,
    star1Acc = 75,
  } = params;
  if (accuracy >= star3Acc && wpm >= targetWpm) {
    return 3;
  }
  if (accuracy >= star2Acc && wpm >= targetWpm * 0.6) {
    return 2;
  }
  if (accuracy >= star1Acc) {
    return 1;
  }
  return 0;
}

export function isRoundUnlocked(
  roundNumber: number,
  progressList: UserProgress[],
  languageCode: string,
): boolean {
  if (roundNumber <= 1) return true;
  const prevEnd = progressList.find(
    (p) =>
      p.language_code === languageCode &&
      p.round_number === roundNumber - 1 &&
      p.level_number === 15,
  );
  return (prevEnd?.best_stars ?? 0) >= 1;
}

export function isLevelUnlocked(
  roundNumber: number,
  levelNumber: number,
  progressList: UserProgress[],
  languageCode: string,
): boolean {
  if (roundNumber === 1 && levelNumber === 1) return true;
  if (levelNumber === 1) {
    return isRoundUnlocked(roundNumber, progressList, languageCode);
  }
  const prevLevel = progressList.find(
    (p) =>
      p.language_code === languageCode &&
      p.round_number === roundNumber &&
      p.level_number === levelNumber - 1,
  );
  return (prevLevel?.best_stars ?? 0) >= 1;
}

export function getRoundStars(
  roundNumber: number,
  progressList: UserProgress[],
  languageCode: string,
): number {
  return progressList
    .filter((p) => p.language_code === languageCode && p.round_number === roundNumber)
    .reduce((sum, p) => sum + p.best_stars, 0);
}

export function getLanguageStars(progressList: UserProgress[], languageCode: string): number {
  return progressList
    .filter((p) => p.language_code === languageCode)
    .reduce((sum, p) => sum + p.best_stars, 0);
}

export function isRoundCompleted(
  roundNumber: number,
  progressList: UserProgress[],
  languageCode: string,
): boolean {
  const passedLevels = new Set(
    progressList
      .filter(
        (p) =>
          p.language_code === languageCode &&
          p.round_number === roundNumber &&
          p.best_stars >= 1,
      )
      .map((p) => p.level_number),
  );
  return passedLevels.size >= 15;
}

export function isCertificateUnlocked(
  progressList: UserProgress[],
  languageCode: string,
): boolean {
  for (let r = 1; r <= 10; r++) {
    if (!isRoundCompleted(r, progressList, languageCode)) {
      return false;
    }
  }
  return true;
}

export interface BadgeEvaluation {
  badge: Badge;
  earned: boolean;
  current: number;
  target: number;
  percent: number;
}

export function evaluateBadges(params: {
  badges: Badge[];
  earnedBadgeIds: Set<string>;
  progressList: UserProgress[];
  sessions: PracticeSession[];
  streak: UserStreak | null;
}): BadgeEvaluation[] {
  const { badges, earnedBadgeIds, progressList, sessions, streak } = params;

  const totalStarsAllLangs = progressList.reduce((sum, p) => sum + p.best_stars, 0);
  const maxWpm = Math.max(
    0,
    ...progressList.map((p) => p.best_wpm),
    ...sessions.map((s) => s.wpm),
  );
  const maxAccuracy = Math.max(
    0,
    ...progressList.map((p) => p.best_accuracy),
    ...sessions.map((s) => s.accuracy),
  );
  const practicedLanguages = new Set(
    progressList.filter((p) => p.best_stars >= 1 || p.attempts_count > 0).map((p) => p.language_code),
  ).size;

  const langSet = new Set(progressList.map((p) => p.language_code));
  let completedRounds = 0;
  for (const lang of langSet) {
    for (let r = 1; r <= 10; r++) {
      if (isRoundCompleted(r, progressList, lang)) {
        completedRounds += 1;
      }
    }
  }

  const bestStreak = Math.max(streak?.current_streak ?? 0, streak?.best_streak ?? 0);

  return badges
    .filter((b) => b.is_active)
    .map((badge) => {
      let current = 0;
      switch (badge.rule_type) {
        case 'total_stars':
          current = totalStarsAllLangs;
          break;
        case 'streak_days':
          current = bestStreak;
          break;
        case 'wpm':
          current = maxWpm;
          break;
        case 'accuracy':
          current = maxAccuracy;
          break;
        case 'languages_practiced':
          current = practicedLanguages;
          break;
        case 'rounds_completed':
          current = completedRounds;
          break;
      }
      const target = Math.max(1, badge.rule_threshold);
      const earned = earnedBadgeIds.has(badge.id) || current >= target;
      const percent = Math.min(100, Math.round((current / target) * 100));
      return { badge, earned, current, target, percent };
    });
}
