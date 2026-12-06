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

export interface AppDatabaseState {
  currentUserId: string | null;
  profiles: Profile[];
  passwords: Record<string, string>;
  languages: Language[];
  rounds: Round[];
  levels: Level[];
  progress: UserProgress[];
  sessions: PracticeSession[];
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
    passwords: {},
    languages: structuredClone(SEED_LANGUAGES),
    rounds: structuredClone(SEED_ROUNDS),
    levels: structuredClone(SEED_LEVELS),
    progress: [],
    sessions: [],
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
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    // Purge legacy seeded key if present
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabaseState>;
    const fallback = createInitialState();
    return {
      currentUserId: parsed.currentUserId ?? null,
      profiles: parsed.profiles ?? [],
      passwords: parsed.passwords ?? {},
      languages: parsed.languages?.length ? parsed.languages : fallback.languages,
      rounds: parsed.rounds?.length ? parsed.rounds : fallback.rounds,
      levels: parsed.levels?.length ? parsed.levels : fallback.levels,
      progress: parsed.progress ?? [],
      sessions: parsed.sessions ?? [],
      streaks: parsed.streaks ?? {},
      badges: parsed.badges?.length ? parsed.badges : fallback.badges,
      userBadges: parsed.userBadges ?? [],
      classes: parsed.classes ?? [],
      classMembers: parsed.classMembers ?? [],
      certificates: parsed.certificates ?? [],
    };
  } catch {
    return createInitialState();
  }
}

function persistState() {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded
    }
  }
  listeners.forEach((fn) => fn());
}

export function getStoreSnapshot(): AppDatabaseState {
  return state;
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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
      let existing = state.profiles.find((p) => p.email.toLowerCase() === normalized);
      if (!existing) {
        const metaRole = data.user.user_metadata?.role === 'teacher' ? 'teacher' : 'student';
        existing = createLocalProfile(
          data.user.id,
          normalized,
          (data.user.user_metadata?.full_name as string) || normalized.split('@')[0],
          metaRole,
        );
      }
      state = { ...state, currentUserId: existing.id };
      persistState();
      return { profile: existing, error: null };
    }
  }

  const found = state.profiles.find((p) => p.email.toLowerCase() === normalized);
  if (!found) {
    return { profile: null, error: 'No account found for that email address.' };
  }
  const storedPwd = state.passwords[normalized];
  if (!storedPwd || storedPwd !== password) {
    return { profile: null, error: 'Incorrect email or password.' };
  }
  if (found.is_suspended) {
    return { profile: null, error: 'This account has been suspended by an administrator.' };
  }

  state = { ...state, currentUserId: found.id };
  persistState();
  return { profile: found, error: null };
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
    theme: 'light',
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

export function restoreSupabaseUser(authUser: User): Profile | null {
  const email = authUser.email?.trim().toLowerCase();
  if (!email) return null;

  const existingById = state.profiles.find((profile) => profile.id === authUser.id);
  const existingByEmail = state.profiles.find(
    (profile) => profile.email.toLowerCase() === email,
  );
  let profile: Profile;

  if (existingById) {
    profile = {
      ...existingById,
      email,
      full_name:
        (authUser.user_metadata?.full_name as string) ||
        (authUser.user_metadata?.name as string) ||
        existingById.full_name,
      avatar_url:
        (authUser.user_metadata?.avatar_url as string) ||
        existingById.avatar_url,
      updated_at: new Date().toISOString(),
    };
    state.profiles = state.profiles.map((item) =>
      item.id === profile.id ? profile : item,
    );
  } else if (existingByEmail) {
    // Link any previous local-only progress for this email to the stable Supabase user ID.
    const oldId = existingByEmail.id;
    profile = {
      ...existingByEmail,
      id: authUser.id,
      email,
      full_name:
        (authUser.user_metadata?.full_name as string) ||
        (authUser.user_metadata?.name as string) ||
        existingByEmail.full_name,
      avatar_url:
        (authUser.user_metadata?.avatar_url as string) ||
        existingByEmail.avatar_url,
      updated_at: new Date().toISOString(),
    };
    state.profiles = state.profiles
      .filter((item) => item.id !== oldId)
      .concat(profile);
    state.progress = state.progress.map((item) =>
      item.user_id === oldId ? { ...item, user_id: authUser.id } : item,
    );
    state.sessions = state.sessions.map((item) =>
      item.user_id === oldId ? { ...item, user_id: authUser.id } : item,
    );
    state.userBadges = state.userBadges.map((item) =>
      item.user_id === oldId ? { ...item, user_id: authUser.id } : item,
    );
    state.certificates = state.certificates.map((item) =>
      item.user_id === oldId ? { ...item, user_id: authUser.id } : item,
    );
    state.classMembers = state.classMembers.map((item) =>
      item.student_id === oldId ? { ...item, student_id: authUser.id } : item,
    );
    const previousStreak = state.streaks[oldId];
    const nextStreaks = { ...state.streaks };
    delete nextStreaks[oldId];
    if (previousStreak) {
      nextStreaks[authUser.id] = { ...previousStreak, user_id: authUser.id };
    }
    state.streaks = nextStreaks;
  } else {
    profile = createLocalProfile(
      authUser.id,
      email,
      (authUser.user_metadata?.full_name as string) ||
        (authUser.user_metadata?.name as string) ||
        email.split('@')[0],
      'student',
    );
    profile = {
      ...profile,
      avatar_url: (authUser.user_metadata?.avatar_url as string) || null,
    };
    state.profiles = state.profiles.map((item) =>
      item.id === profile.id ? profile : item,
    );
  }

  state = { ...state, currentUserId: profile.id };
  persistState();
  return profile;
}

export function clearLocalSession(): void {
  if (state.currentUserId !== null) {
    state = { ...state, currentUserId: null };
    persistState();
  }
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher';
}): Promise<{ profile: Profile | null; error: string | null }> {
  const normalized = params.email.trim().toLowerCase();
  if (!params.fullName.trim()) {
    return { profile: null, error: 'Please enter your full name.' };
  }
  if (!normalized || !normalized.includes('@')) {
    return { profile: null, error: 'Please enter a valid email address.' };
  }
  if (!params.password || params.password.length < 6) {
    return { profile: null, error: 'Password must be at least 6 characters.' };
  }

  const safeRole: 'student' | 'teacher' =
    params.role === 'teacher' ? 'teacher' : 'student';

  const existing = state.profiles.find((p) => p.email.toLowerCase() === normalized);
  if (existing) {
    return { profile: null, error: 'An account with this email already exists.' };
  }

  const newId = `user-${Date.now()}`;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: normalized,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName.trim(),
          role: safeRole,
        },
      },
    });
    if (error) {
      return { profile: null, error: error.message };
    }
    const created = createLocalProfile(
      data.user?.id || newId,
      normalized,
      params.fullName,
      safeRole,
    );
    state = {
      ...state,
      currentUserId: created.id,
      passwords: { ...state.passwords, [normalized]: params.password },
    };
    persistState();
    return { profile: created, error: null };
  }

  const created = createLocalProfile(newId, normalized, params.fullName, safeRole);
  state = {
    ...state,
    currentUserId: created.id,
    passwords: { ...state.passwords, [normalized]: params.password },
  };
  persistState();
  return { profile: created, error: null };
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
  // Always return to the origin serving this build. A stale VITE_SITE_URL
  // can otherwise send production OAuth users to localhost:3000.
  const redirectTo = new URL('/dashboard', window.location.origin).toString();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) {
    return { profile: null, error: error.message };
  }
  return { profile: null, error: null };
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
  state = { ...state, currentUserId: null };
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
  const nextPasswords = { ...state.passwords };
  if (target) {
    delete nextPasswords[target.email.toLowerCase()];
  }
  state = {
    ...state,
    currentUserId: state.currentUserId === userId ? null : state.currentUserId,
    profiles: state.profiles.filter((p) => p.id !== userId),
    passwords: nextPasswords,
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
