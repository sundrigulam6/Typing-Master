import type { User } from '@supabase/supabase-js';
import {
  SEED_BADGES,
  SEED_LANGUAGES,
  SEED_LEVELS,
  SEED_ROUNDS,
} from '../data/seedData.ts';
import type {
  Badge,
  Certificate,
  ClassMember,
  ClassRoom,
  Language,
  LeaderboardEntry,
  Level,
  PracticeSession,
  Profile,
  Round,
  UserBadge,
  UserProgress,
  UserRole,
  UserStreak,
} from '../types/database.ts';
import {
  calculateStars,
  defaultTargetWpm,
  evaluateBadges,
  getLanguageStars,
  isCertificateUnlocked,
} from './typingEngine.ts';
import { isSupabaseConfigured, siteUrl, supabase } from './supabaseClient.ts';

const LEGACY_STORAGE_KEY = 'typing_master_store_v1';
const STORAGE_KEY = 'typing_master_data_v2';

export interface ChallengeResult {
  id: string;
  user_id: string;
  activity: 'speed_test' | 'typing_arcade';
  language_code: string;
  duration_seconds: number;
  wpm: number;
  accuracy: number;
  errors_count: number;
  chars_typed: number;
  correct_words?: number;
  completed_at: string;
}

export interface AppDatabaseState {
  currentUserId: string | null;
  profiles: Profile[];
  languages: Language[];
  rounds: Round[];
  levels: Level[];
  progress: UserProgress[];
  sessions: PracticeSession[];
  challengeResults: ChallengeResult[];
  streaks: Record<string, UserStreak>;
  badges: Badge[];
  userBadges: UserBadge[];
  classes: ClassRoom[];
  classMembers: ClassMember[];
  certificates: Certificate[];
}

function createInitialState(): AppDatabaseState {
  return {
    currentUserId: null,
    profiles: [],
    languages: structuredClone(SEED_LANGUAGES),
    rounds: structuredClone(SEED_ROUNDS),
    levels: structuredClone(SEED_LEVELS),
    progress: [],
    sessions: [],
    challengeResults: [],
    streaks: {},
    badges: structuredClone(SEED_BADGES),
    userBadges: [],
    classes: [],
    classMembers: [],
    certificates: [],
  };
}

let state: AppDatabaseState = loadState();
const listeners = new Set<() => void>();

function loadState(): AppDatabaseState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    // Never hydrate the old shared browser store: it could mix different Gmail accounts.
    return createInitialState();
  } catch {
    return createInitialState();
  }
}

let remoteWriteQueue: Promise<unknown> = Promise.resolve();
let lastPersistenceError: unknown = null;
let authHydrationRevision = 0;

function persistState() {
  if (typeof window !== 'undefined' && state.currentUserId) {
    try {
      window.localStorage.setItem(`${STORAGE_KEY}:${state.currentUserId}`, JSON.stringify(state));
    } catch {
      // Browser cache is best-effort; the authenticated database row is authoritative.
    }
  }
  listeners.forEach((fn) => fn());
  const userId = state.currentUserId;
  if (userId && supabase) {
    const snapshot = structuredClone(state);
    remoteWriteQueue = remoteWriteQueue.then(async () => {
      const { error } = await supabase!
        .from('user_app_state')
        .upsert({ user_id: userId, state: snapshot, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw error;
      lastPersistenceError = null;
    }).catch((error) => {
      lastPersistenceError = error;
      console.error('Typing Master sync failed:', error);
    });
  }
}

export async function flushPendingSaves(): Promise<void> {
  await remoteWriteQueue;
  if (lastPersistenceError) {
    const message = lastPersistenceError instanceof Error ? lastPersistenceError.message : String(lastPersistenceError);
    throw new Error(`Your progress is saved on this device but could not be confirmed in the cloud: ${message}`);
  }
}

export function getStoreSnapshot(): AppDatabaseState {
  return state;
}

export function saveChallengeResult(result: Omit<ChallengeResult, 'user_id'> & { user_id?: string }): void {
  const userId = state.currentUserId;
  if (!userId || (result.user_id && result.user_id !== userId)) {
    throw new Error('Your student session is not ready. Please try again.');
  }
  const savedResult: ChallengeResult = { ...result, user_id: userId };
  state = {
    ...state,
    challengeResults: [savedResult, ...state.challengeResults.filter((item) => item.id !== savedResult.id)].slice(0, 500),
  };
  persistState();
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clearLocalAuthenticatedUser(): void {
  // Invalidate any account hydration still in flight before clearing memory.
  authHydrationRevision += 1;
  // Keep the per-user cache and cloud record, but clear the in-memory account completely.
  state = createInitialState();
  persistState();
}

export async function syncAuthenticatedProfile(user: User): Promise<Profile> {
  const hydrationRevision = ++authHydrationRevision;
  const userId = user.id;
  const email = (user.email || '').trim().toLowerCase();
  const fallback = createInitialState();
  const profile: Profile = {
    id: userId,
    email,
    full_name: String(user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0] || 'Learner'),
    avatar_url: String(user.user_metadata?.avatar_url || '') || null,
    role: 'student',
    ui_language: 'en',
    active_language: 'en',
    theme: 'dark',
    sound_enabled: true,
    show_keyboard: true,
    show_finger_guide: true,
    keyboard_layout: 'qwerty',
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Load the account's own cloud state before making it active in memory.
  let saved: Partial<AppDatabaseState> | null = null;

  if (supabase) {
    const { data, error } = await supabase
      .from('user_app_state')
      .select('state')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      // Never replace a valid cloud save with an empty local state after a transient read failure.
      throw new Error(`Could not load saved progress from the database: ${error.message}`);
    }
    if (data?.state && typeof data.state === 'object') saved = data.state as Partial<AppDatabaseState>;
  }

  // If cloud state does not exist, only consult a cache named for this exact Supabase UID.
  if (!saved && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_KEY}:${userId}`);
      if (raw) saved = JSON.parse(raw) as Partial<AppDatabaseState>;
    } catch {
      saved = null;
    }
  }

  // One-time, email-matched migration from the former shared browser store.
  // Only records owned by the exact authenticated email are imported; other accounts are ignored.
  if (!saved && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const legacy = JSON.parse(raw) as Partial<AppDatabaseState>;
        const legacyProfile = legacy.profiles?.find((p) => p.email.trim().toLowerCase() === email);
        if (legacyProfile) {
          const oldId = legacyProfile.id;
          const migratedProfile = { ...legacyProfile, id: userId, email, role: 'student' as const, is_suspended: false };
          saved = {
            ...legacy,
            profiles: [migratedProfile],
            progress: (legacy.progress ?? []).filter((p) => p.user_id === oldId).map((p) => ({ ...p, user_id: userId, id: p.id.replace(oldId, userId) })),
            sessions: (legacy.sessions ?? []).filter((s) => s.user_id === oldId).map((s) => ({ ...s, user_id: userId })),
            streaks: legacy.streaks?.[oldId] ? { [userId]: { ...legacy.streaks[oldId], user_id: userId } } : {},
            userBadges: (legacy.userBadges ?? []).filter((b) => b.user_id === oldId).map((b) => ({ ...b, user_id: userId, id: b.id.replace(oldId, userId) })),
            classes: (legacy.classes ?? []).filter((room) => room.teacher_id === oldId).map((room) => ({ ...room, teacher_id: userId })),
            classMembers: (legacy.classMembers ?? []).filter((member) => member.student_id === oldId).map((member) => ({ ...member, student_id: userId })),
            certificates: (legacy.certificates ?? []).filter((cert) => cert.user_id === oldId).map((cert) => ({ ...cert, user_id: userId })),
          };
        }
      }
    } catch {
      saved = null;
    }
  }

  const merged: AppDatabaseState = {
    ...fallback,
    ...saved,
    currentUserId: userId,
    profiles: [{ ...(saved?.profiles?.find((p) => p.id === userId) ?? profile), id: userId, email, role: 'student', is_suspended: false }],
    languages: saved?.languages?.length ? saved.languages : fallback.languages,
    rounds: saved?.rounds?.length ? saved.rounds : fallback.rounds,
    levels: saved?.levels?.length ? saved.levels : fallback.levels,
    progress: (saved?.progress ?? []).filter((p) => p.user_id === userId),
    sessions: (saved?.sessions ?? []).filter((s) => s.user_id === userId),
    challengeResults: (saved?.challengeResults ?? []).filter((r) => r.user_id === userId),
    streaks: saved?.streaks?.[userId] ? { [userId]: saved.streaks[userId] } : {},
    badges: saved?.badges?.length ? saved.badges : fallback.badges,
    userBadges: (saved?.userBadges ?? []).filter((b) => b.user_id === userId),
    // Teacher/classroom records are retained only when owned by this authenticated user.
    classes: (saved?.classes ?? []).filter((room) => room.teacher_id === userId),
    classMembers: (saved?.classMembers ?? []).filter((member) => member.student_id === userId),
    certificates: (saved?.certificates ?? []).filter((cert) => cert.user_id === userId),
  };
  if (hydrationRevision !== authHydrationRevision) return profile;
  state = merged;
  persistState();
  return state.profiles[0];
}

export function getCurrentProfile(): Profile | null {
  if (!state.currentUserId) return null;
  return state.profiles.find((p) => p.id === state.currentUserId) ?? null;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ profile: Profile | null; error: string | null }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    return { profile: null, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { profile: null, error: 'Password must be at least 6 characters.' };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalized,
      password,
    });
    if (error) {
      return { profile: null, error: error.message };
    }
    if (data.user) {
      try {
        const profile = await syncAuthenticatedProfile(data.user);
        return { profile, error: null };
      } catch (restoreError) {
        return {
          profile: null,
          error: restoreError instanceof Error ? restoreError.message : 'Could not restore your saved progress. Please try again.',
        };
      }
    }
  }

  return { profile: null, error: 'Authentication service is not configured. Local password sign-in is disabled for security.' };
}

function createLocalProfile(
  id: string,
  email: string,
  fullName: string,
  role: UserRole,
): Profile {
  const now = new Date().toISOString();
  const profile: Profile = {
    id,
    email,
    full_name: fullName.trim() || 'Learner',
    avatar_url: null,
    role,
    ui_language: 'en',
    active_language: 'en',
    theme: 'dark',
    sound_enabled: true,
    show_keyboard: true,
    show_finger_guide: true,
    keyboard_layout: 'qwerty',
    is_suspended: false,
    created_at: now,
    updated_at: now,
  };
  state.profiles = [...state.profiles, profile];
  state.streaks = {
    ...state.streaks,
    [id]: {
      user_id: id,
      current_streak: 0,
      best_streak: 0,
      last_practice_date: null,
      active_dates: [],
    },
  };
  return profile;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher';
}): Promise<{ profile: Profile | null; error: string | null }> {
  const normalized = params.email.trim().toLowerCase();
  if (!params.fullName.trim()) return { profile: null, error: 'Please enter your full name.' };
  if (!normalized || !normalized.includes('@')) return { profile: null, error: 'Please enter a valid email address.' };
  if (!params.password || params.password.length < 8) return { profile: null, error: 'Password must be at least 8 characters.' };
  if (!isSupabaseConfigured || !supabase) return { profile: null, error: 'Authentication service is not configured. Account creation is temporarily unavailable.' };

  const { data, error } = await supabase.auth.signUp({
    email: normalized,
    password: params.password,
    options: { data: { full_name: params.fullName.trim() } },
  });
  if (error) return { profile: null, error: error.message };
  if (!data.user) return { profile: null, error: 'Account could not be created. Please try again.' };
  if (!data.session) return { profile: null, error: 'Please check your email to confirm your account, then sign in.' };
  try {
    return { profile: await syncAuthenticatedProfile(data.user), error: null };
  } catch (restoreError) {
    return {
      profile: null,
      error: restoreError instanceof Error ? restoreError.message : 'Account created, but saved data could not be loaded. Please sign in again.',
    };
  }
}

export async function signInWithGoogle(): Promise<{
  profile: Profile | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      profile: null,
      error:
        'Google Sign-In requires Supabase configuration (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_SITE_URL). Please create an account with email and password or configure Supabase.',
    };
  }
  // Always return to the canonical deployed site, including when the button is
  // clicked from a Cloudflare preview URL that is not in Supabase's allow-list.
  const redirectTo = new URL('/dashboard', siteUrl).toString();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    return { profile: null, error: error.message };
  }
  return { profile: null, error: null };
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Sign out request failed:', error.message);
  }
  // Clear the in-memory account so the next Gmail can never see this user's data.
  state = createInitialState();
  persistState();
}

export function updateProfile(
  userId: string,
  patch: Partial<
    Pick<
      Profile,
      | 'full_name'
      | 'ui_language'
      | 'active_language'
      | 'theme'
      | 'sound_enabled'
      | 'show_keyboard'
      | 'show_finger_guide'
      | 'keyboard_layout'
      | 'avatar_url'
    >
  >,
): Profile | null {
  const idx = state.profiles.findIndex((p) => p.id === userId);
  if (idx === -1) return null;
  const updated: Profile = {
    ...state.profiles[idx],
    ...patch,
    updated_at: new Date().toISOString(),
  };
  const nextProfiles = [...state.profiles];
  nextProfiles[idx] = updated;
  state = { ...state, profiles: nextProfiles };
  persistState();
  return updated;
}

export function deleteAccount(userId: string): void {
  const target = state.profiles.find((p) => p.id === userId);
  state = {
    ...state,
    currentUserId: state.currentUserId === userId ? null : state.currentUserId,
    profiles: state.profiles.filter((p) => p.id !== userId),
    progress: state.progress.filter((p) => p.user_id !== userId),
    sessions: state.sessions.filter((s) => s.user_id !== userId),
    userBadges: state.userBadges.filter((ub) => ub.user_id !== userId),
    classMembers: state.classMembers.filter((cm) => cm.student_id !== userId),
    certificates: state.certificates.filter((c) => c.user_id !== userId),
  };
  persistState();
}

export interface SaveLevelResultOutput {
  session: PracticeSession;
  progress: UserProgress;
  streak: UserStreak;
  newlyEarnedBadges: Badge[];
  isNewBest: boolean;
}

export function saveLevelResult(params: {
  userId: string;
  languageCode: string;
  roundNumber: number;
  levelNumber: number;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  charsTyped: number;
  errorsCount: number;
  missedKeys: Record<string, number>;
}): SaveLevelResultOutput {
  const {
    userId,
    languageCode,
    roundNumber,
    levelNumber,
    wpm,
    accuracy,
    durationSeconds,
    charsTyped,
    errorsCount,
    missedKeys,
  } = params;

  const levelCfg = state.levels.find(
    (l) => l.round_number === roundNumber && l.level_number === levelNumber,
  );
  const targetWpm = levelCfg?.target_wpm ?? defaultTargetWpm(roundNumber);
  const stars = calculateStars({
    wpm,
    accuracy,
    targetWpm,
    star3Acc: levelCfg?.star_3_accuracy ?? 95,
    star2Acc: levelCfg?.star_2_accuracy ?? 90,
    star1Acc: levelCfg?.star_1_accuracy ?? 75,
  });

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const newSession: PracticeSession = {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    language_code: languageCode,
    round_number: roundNumber,
    level_number: levelNumber,
    wpm,
    accuracy,
    stars_earned: stars,
    duration_seconds: durationSeconds,
    chars_typed: charsTyped,
    errors_count: errorsCount,
    missed_keys: missedKeys,
    created_at: nowIso,
  };

  const existingIdx = state.progress.findIndex(
    (p) =>
      p.user_id === userId &&
      p.language_code === languageCode &&
      p.round_number === roundNumber &&
      p.level_number === levelNumber,
  );

  let isNewBest = false;
  let updatedProgress: UserProgress;
  const nextProgress = [...state.progress];

  if (existingIdx === -1) {
    isNewBest = stars > 0;
    updatedProgress = {
      id: `prog-${userId}-${languageCode}-${roundNumber}-${levelNumber}`,
      user_id: userId,
      language_code: languageCode,
      round_number: roundNumber,
      level_number: levelNumber,
      best_stars: stars,
      best_wpm: wpm,
      best_accuracy: accuracy,
      attempts_count: 1,
      first_passed_at: stars >= 1 ? nowIso : null,
      updated_at: nowIso,
    };
    nextProgress.push(updatedProgress);
  } else {
    const prev = nextProgress[existingIdx];
    isNewBest = stars > prev.best_stars || (stars >= 1 && wpm > prev.best_wpm);
    updatedProgress = {
      ...prev,
      best_stars: Math.max(prev.best_stars, stars),
      best_wpm: Math.max(prev.best_wpm, wpm),
      best_accuracy: Math.max(prev.best_accuracy, accuracy),
      attempts_count: prev.attempts_count + 1,
      first_passed_at: prev.first_passed_at || (stars >= 1 ? nowIso : null),
      updated_at: nowIso,
    };
    nextProgress[existingIdx] = updatedProgress;
  }

  const existingStreak = state.streaks[userId] ?? {
    user_id: userId,
    current_streak: 0,
    best_streak: 0,
    last_practice_date: null,
    active_dates: [],
  };

  let currentStreak = existingStreak.current_streak;
  if (existingStreak.last_practice_date === todayStr) {
    currentStreak = Math.max(1, existingStreak.current_streak);
  } else if (existingStreak.last_practice_date === yesterdayStr) {
    currentStreak = existingStreak.current_streak + 1;
  } else {
    currentStreak = 1;
  }

  const activeDatesSet = new Set(existingStreak.active_dates);
  activeDatesSet.add(todayStr);

  const updatedStreak: UserStreak = {
    user_id: userId,
    current_streak: currentStreak,
    best_streak: Math.max(existingStreak.best_streak, currentStreak),
    last_practice_date: todayStr,
    active_dates: Array.from(activeDatesSet).sort(),
  };

  const nextSessions = [newSession, ...state.sessions];
  const userProgress = nextProgress.filter((p) => p.user_id === userId);
  const userSessions = nextSessions.filter((s) => s.user_id === userId);
  const earnedIds = new Set(
    state.userBadges.filter((ub) => ub.user_id === userId).map((ub) => ub.badge_id),
  );

  const evaluated = evaluateBadges({
    badges: state.badges,
    earnedBadgeIds: earnedIds,
    progressList: userProgress,
    sessions: userSessions,
    streak: updatedStreak,
  });

  const newlyEarnedBadges: Badge[] = [];
  const nextUserBadges = [...state.userBadges];

  for (const item of evaluated) {
    if (item.earned && !earnedIds.has(item.badge.id)) {
      newlyEarnedBadges.push(item.badge);
      nextUserBadges.push({
        id: `ub-${userId}-${item.badge.id}`,
        user_id: userId,
        badge_id: item.badge.id,
        earned_at: nowIso,
      });
    }
  }

  state = {
    ...state,
    progress: nextProgress,
    sessions: nextSessions,
    streaks: { ...state.streaks, [userId]: updatedStreak },
    userBadges: nextUserBadges,
  };
  persistState();

  return {
    session: newSession,
    progress: updatedProgress,
    streak: updatedStreak,
    newlyEarnedBadges,
    isNewBest,
  };
}

export function joinClassByCode(
  studentId: string,
  code: string,
): { classRoom: ClassRoom | null; error: string | null } {
  const normalized = code.trim().toUpperCase();
  if (!/^TM-[A-Z0-9]{4}$/.test(normalized)) {
    return { classRoom: null, error: 'Enter a valid class code formatted like TM-XXXX.' };
  }
  const found = state.classes.find((c) => c.class_code.toUpperCase() === normalized);
  if (!found) {
    return { classRoom: null, error: `No classroom found matching code ${normalized}.` };
  }
  const already = state.classMembers.some(
    (m) => m.class_id === found.id && m.student_id === studentId,
  );
  if (!already) {
    state = {
      ...state,
      classMembers: [
        ...state.classMembers,
        {
          id: `cm-${Date.now()}`,
          class_id: found.id,
          student_id: studentId,
          joined_at: new Date().toISOString(),
        },
      ],
    };
    persistState();
  }
  return { classRoom: found, error: null };
}

export function createClassRoom(params: {
  teacherId: string;
  teacherName: string;
  name: string;
  description: string;
  languageCode: string;
}): ClassRoom {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const newClass: ClassRoom = {
    id: `class-${Date.now()}`,
    teacher_id: params.teacherId,
    teacher_name: params.teacherName,
    name: params.name.trim(),
    description: params.description.trim() || null,
    class_code: `TM-${suffix}`,
    language_code: params.languageCode,
    created_at: new Date().toISOString(),
  };
  state = {
    ...state,
    classes: [newClass, ...state.classes],
  };
  persistState();
  return newClass;
}

export function issueOrGetCertificate(
  userId: string,
  languageCode: string,
): { certificate: Certificate | null; error: string | null } {
  const existing = state.certificates.find(
    (c) => c.user_id === userId && c.language_code === languageCode,
  );
  if (existing) {
    return { certificate: existing, error: null };
  }

  const userProgress = state.progress.filter(
    (p) => p.user_id === userId && p.language_code === languageCode,
  );
  if (!isCertificateUnlocked(userProgress, languageCode)) {
    return {
      certificate: null,
      error: 'Complete all 10 rounds (150 levels) with at least 1 star to unlock your certificate.',
    };
  }

  const totalStars = getLanguageStars(userProgress, languageCode);
  const avgWpm = userProgress.length
    ? Math.round(userProgress.reduce((s, p) => s + p.best_wpm, 0) / userProgress.length)
    : 0;
  const avgAcc = userProgress.length
    ? Math.round(userProgress.reduce((s, p) => s + p.best_accuracy, 0) / userProgress.length)
    : 100;

  const cert: Certificate = {
    id: `cert-${Date.now()}`,
    user_id: userId,
    language_code: languageCode,
    issued_at: new Date().toISOString(),
    certificate_code: `TM-${languageCode.toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    average_wpm: avgWpm,
    average_accuracy: avgAcc,
    total_stars: totalStars,
  };
  state = {
    ...state,
    certificates: [...state.certificates, cert],
  };
  persistState();
  return { certificate: cert, error: null };
}

export function getLeaderboard(params: {
  languageCode: string;
  timeframe: 'week' | 'all';
  myClassOnly: boolean;
  currentUserId: string;
}): LeaderboardEntry[] {
  const studentProfiles = state.profiles.filter((p) => p.role === 'student' && !p.is_suspended);
  const myClassIds = new Set(
    state.classMembers
      .filter((m) => m.student_id === params.currentUserId)
      .map((m) => m.class_id),
  );

  const rows: LeaderboardEntry[] = [];
  const weekAgo = Date.now() - 7 * 86400000;

  for (const stu of studentProfiles) {
    const stuProgress = state.progress.filter(
      (p) =>
        p.user_id === stu.id &&
        (params.languageCode === 'all' || p.language_code === params.languageCode),
    );
    const stuSessions = state.sessions.filter(
      (s) =>
        s.user_id === stu.id &&
        (params.languageCode === 'all' || s.language_code === params.languageCode),
    );

    if (stuProgress.length === 0 && stuSessions.length === 0) {
      continue;
    }

    const totalStars = stuProgress.reduce((sum, p) => sum + p.best_stars, 0);
    const avgWpm = stuProgress.length
      ? Math.round(stuProgress.reduce((s, p) => s + p.best_wpm, 0) / stuProgress.length)
      : 0;
    const avgAcc = stuProgress.length
      ? Math.round(stuProgress.reduce((s, p) => s + p.best_accuracy, 0) / stuProgress.length)
      : 0;

    const weeklyStars = stuSessions
      .filter((s) => new Date(s.created_at).getTime() >= weekAgo)
      .reduce((sum, s) => sum + s.stars_earned, 0);

    if (params.timeframe === 'week' && weeklyStars === 0 && totalStars === 0) {
      continue;
    }

    const stuClassIds = state.classMembers
      .filter((m) => m.student_id === stu.id)
      .map((m) => m.class_id);

    rows.push({
      user_id: stu.id,
      full_name: stu.full_name,
      avatar_url: stu.avatar_url,
      language_code: params.languageCode === 'all' ? stu.active_language : params.languageCode,
      total_stars: totalStars,
      avg_wpm: avgWpm,
      avg_accuracy: avgAcc,
      weekly_stars: weeklyStars,
      class_ids: stuClassIds,
    });
  }

  const filtered = params.myClassOnly
    ? rows.filter(
        (r) =>
          r.user_id === params.currentUserId ||
          r.class_ids.some((cid) => myClassIds.has(cid)),
      )
    : rows;

  return filtered.sort((a, b) => {
    const aScore = params.timeframe === 'week' ? a.weekly_stars : a.total_stars;
    const bScore = params.timeframe === 'week' ? b.weekly_stars : b.total_stars;
    if (bScore !== aScore) return bScore - aScore;
    return b.avg_wpm - a.avg_wpm;
  });
}

// Admin mutations
export function adminSetUserRole(userId: string, role: UserRole): void {
  state = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === userId ? { ...p, role, updated_at: new Date().toISOString() } : p,
    ),
  };
  persistState();
}

export function adminSetSuspended(userId: string, isSuspended: boolean): void {
  state = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === userId
        ? { ...p, is_suspended: isSuspended, updated_at: new Date().toISOString() }
        : p,
    ),
  };
  persistState();
}

export function adminSaveLanguage(lang: Language): void {
  const exists = state.languages.some((l) => l.code === lang.code);
  state = {
    ...state,
    languages: exists
      ? state.languages.map((l) => (l.code === lang.code ? lang : l))
      : [...state.languages, lang],
  };
  persistState();
}

export function adminUpdateRound(round: Round): void {
  state = {
    ...state,
    rounds: state.rounds.map((r) => (r.round_number === round.round_number ? round : r)),
  };
  persistState();
}

export function adminUpdateLevel(level: Level): void {
  state = {
    ...state,
    levels: state.levels.map((l) =>
      l.round_number === level.round_number && l.level_number === level.level_number
        ? level
        : l,
    ),
  };
  persistState();
}

export function adminSaveBadge(badge: Badge): void {
  const exists = state.badges.some((b) => b.id === badge.id);
  state = {
    ...state,
    badges: exists
      ? state.badges.map((b) => (b.id === badge.id ? badge : b))
      : [...state.badges, badge],
  };
  persistState();
}

export function adminDeleteBadge(badgeId: string): void {
  state = {
    ...state,
    badges: state.badges.filter((b) => b.id !== badgeId),
  };
  persistState();
}
