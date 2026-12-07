import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccuracy,
  calculateStars,
  calculateWpm,
  computeRoundWordCount,
  defaultTargetWpm,
  evaluateBadges,
  generateLevelText,
  isCertificateUnlocked,
  isLevelUnlocked,
  isRoundUnlocked,
  splitCodePoints,
  splitGraphemes,
} from './typingEngine.ts';
import { SEED_BADGES, SEED_LANGUAGES } from '../data/seedData.ts';
import type { UserProgress } from '../types/database.ts';

test('Round 1 text generation follows Level 1, Levels 2-5, and Levels 6-15 rules', () => {
  const en = SEED_LANGUAGES.find((l) => l.code === 'en')!;

  // Level 1: first letter repeated 6 times
  const l1 = generateLevelText({ language: en, roundNumber: 1, levelNumber: 1 });
  assert.equal(l1.split(' ').length, 6);
  assert.ok(l1.split(' ').every((ch) => ch === en.letters_pool[0]));

  // Levels 2-5: 6 + 2*level letters from first level+2 letters pool
  for (let lvl = 2; lvl <= 5; lvl++) {
    const txt = generateLevelText({ language: en, roundNumber: 1, levelNumber: lvl });
    const tokens = txt.split(' ');
    assert.equal(tokens.length, 6 + 2 * lvl);
    const allowedPool = new Set(en.letters_pool.slice(0, lvl + 2));
    for (const token of tokens) {
      assert.ok(allowedPool.has(token), `Unexpected letter ${token} at level ${lvl}`);
    }
  }

  // Levels 6-15: (level - 5) * 2 words
  for (let lvl = 6; lvl <= 15; lvl++) {
    const txt = generateLevelText({ language: en, roundNumber: 1, levelNumber: lvl });
    const tokens = txt.split(' ');
    assert.equal(tokens.length, (lvl - 5) * 2);
  }
});

test('Rounds 2-10 follow exact word count formula and deterministic output', () => {
  const ur = SEED_LANGUAGES.find((l) => l.code === 'ur')!;
  assert.equal(computeRoundWordCount(2, 15), 8);
  assert.equal(computeRoundWordCount(7, 15), 70);
  assert.equal(computeRoundWordCount(10, 15), 140);

  const sampleA = generateLevelText({ language: ur, roundNumber: 4, levelNumber: 7 });
  const sampleB = generateLevelText({ language: ur, roundNumber: 4, levelNumber: 7 });
  assert.equal(sampleA, sampleB);
  assert.equal(sampleA.split(/\s+/).length, computeRoundWordCount(4, 7));
});

test('Unicode grapheme splitting keeps Indic letters and combining marks together', () => {
  const samples = ['हिन्दी', 'किताब', 'বাংলা', 'اردو', 'العربية', 'English'];
  for (const sample of samples) {
    const graphemes = splitGraphemes(sample);
    assert.equal(graphemes.join(''), sample);
    assert.ok(graphemes.length <= splitCodePoints(sample).length);
  }
  assert.ok(splitGraphemes('कि').length < splitCodePoints('कि').length);
  assert.ok(splitGraphemes('কা').length < splitCodePoints('কা').length);
});

test('WPM, accuracy, and star rating thresholds match PRD rules', () => {
  assert.equal(defaultTargetWpm(1), 11);
  assert.equal(defaultTargetWpm(10), 38);

  // 150 chars in 60 seconds = 30 WPM
  assert.equal(calculateWpm(150, 60), 30);
  assert.equal(calculateAccuracy(95, 100), 95);

  // 3 stars: >= 95% accuracy & >= target WPM
  assert.equal(calculateStars({ wpm: 20, accuracy: 95, targetWpm: 20 }), 3);
  // 2 stars: >= 90% accuracy & >= 60% target WPM
  assert.equal(calculateStars({ wpm: 12, accuracy: 92, targetWpm: 20 }), 2);
  // 1 star: >= 75% accuracy even if WPM is low
  assert.equal(calculateStars({ wpm: 5, accuracy: 75, targetWpm: 20 }), 1);
  // 0 stars: < 75% accuracy
  assert.equal(calculateStars({ wpm: 40, accuracy: 74, targetWpm: 20 }), 0);
});

test('Progressive unlock and certificate unlock logic work across rounds and languages', () => {
  const empty: UserProgress[] = [];
  assert.equal(isLevelUnlocked(1, 1, empty, 'en'), true);
  assert.equal(isLevelUnlocked(1, 2, empty, 'en'), false);
  assert.equal(isRoundUnlocked(2, empty, 'en'), false);

  const fullRound1: UserProgress[] = Array.from({ length: 15 }, (_, idx) => ({
    id: `r1-${idx + 1}`,
    user_id: 'u1',
    language_code: 'en',
    round_number: 1,
    level_number: idx + 1,
    best_stars: 1,
    best_wpm: 15,
    best_accuracy: 85,
    attempts_count: 1,
    first_passed_at: '2026-01-01',
    updated_at: '2026-01-01',
  }));

  assert.equal(isRoundUnlocked(2, fullRound1, 'en'), true);
  assert.equal(isLevelUnlocked(2, 1, fullRound1, 'en'), true);
  assert.equal(isLevelUnlocked(2, 2, fullRound1, 'en'), false);
  assert.equal(isCertificateUnlocked(fullRound1, 'en'), false);

  const fullAll10: UserProgress[] = Array.from({ length: 10 }, (_, rIdx) =>
    Array.from({ length: 15 }, (_, lIdx) => ({
      id: `all-${rIdx + 1}-${lIdx + 1}`,
      user_id: 'u1',
      language_code: 'en',
      round_number: rIdx + 1,
      level_number: lIdx + 1,
      best_stars: 2,
      best_wpm: 35,
      best_accuracy: 92,
      attempts_count: 1,
      first_passed_at: '2026-01-01',
      updated_at: '2026-01-01',
    })),
  ).flat();

  assert.equal(isCertificateUnlocked(fullAll10, 'en'), true);
  assert.equal(isCertificateUnlocked(fullAll10, 'ur'), false);
});

test('Badge evaluator unlocks based on stars, WPM, accuracy, streak, and languages practiced', () => {
  const progress: UserProgress[] = [
    {
      id: 'b-1',
      user_id: 'u1',
      language_code: 'en',
      round_number: 1,
      level_number: 1,
      best_stars: 3,
      best_wpm: 65,
      best_accuracy: 100,
      attempts_count: 1,
      first_passed_at: '2026-01-01',
      updated_at: '2026-01-01',
    },
    {
      id: 'b-2',
      user_id: 'u1',
      language_code: 'ur',
      round_number: 1,
      level_number: 1,
      best_stars: 2,
      best_wpm: 30,
      best_accuracy: 91,
      attempts_count: 1,
      first_passed_at: '2026-01-01',
      updated_at: '2026-01-01',
    },
    {
      id: 'b-3',
      user_id: 'u1',
      language_code: 'es',
      round_number: 1,
      level_number: 1,
      best_stars: 1,
      best_wpm: 25,
      best_accuracy: 80,
      attempts_count: 1,
      first_passed_at: '2026-01-01',
      updated_at: '2026-01-01',
    },
  ];

  const evals = evaluateBadges({
    badges: SEED_BADGES,
    earnedBadgeIds: new Set<string>(),
    progressList: progress,
    sessions: [],
    streak: {
      user_id: 'u1',
      current_streak: 7,
      best_streak: 7,
      last_practice_date: '2026-01-07',
      active_dates: [],
    },
  });

  const earnedSlugs = new Set(evals.filter((e) => e.earned).map((e) => e.badge.slug));
  assert.ok(earnedSlugs.has('first-steps'));
  assert.ok(earnedSlugs.has('streak-7'));
  assert.ok(earnedSlugs.has('speed-demon'));
  assert.ok(earnedSlugs.has('perfectionist'));
  assert.ok(earnedSlugs.has('polyglot'));
  assert.ok(!earnedSlugs.has('100-stars'));
});
