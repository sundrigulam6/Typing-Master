export type UserRole = 'student' | 'teacher' | 'admin';
export type ThemePref = 'light' | 'dark' | 'system';
export type TextDirection = 'ltr' | 'rtl';
export type KeyboardLayout = 'qwerty' | 'azerty' | 'qwertz';
export type BadgeRuleType =
  | 'total_stars'
  | 'streak_days'
  | 'wpm'
  | 'accuracy'
  | 'languages_practiced'
  | 'rounds_completed';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  ui_language: string;
  active_language: string;
  theme: ThemePref;
  sound_enabled: boolean;
  show_keyboard: boolean;
  show_finger_guide: boolean;
  keyboard_layout: KeyboardLayout;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Language {
  code: string;
  name_english: string;
  name_native: string;
  direction: TextDirection;
  flag_emoji: string;
  font_family: string;
  is_active: boolean;
  sort_order: number;
  letters_pool: string[];
  words: string[];
  lines: string[];
  paragraphs: string[];
}

export interface Round {
  id: number;
  round_number: number;
  title: string;
  description: string;
  default_target_wpm: number;
  min_stars_to_unlock_next: number;
}

export interface Level {
  id: number;
  round_number: number;
  level_number: number;
  title: string;
  target_wpm: number;
  star_3_accuracy: number;
  star_2_accuracy: number;
  star_1_accuracy: number;
  word_count_override: number | null;
  letter_pool_override: string[] | null;
  is_active: boolean;
}

export interface UserProgress {
  id: string;
  user_id: string;
  language_code: string;
  round_number: number;
  level_number: number;
  best_stars: number;
  best_wpm: number;
  best_accuracy: number;
  attempts_count: number;
  first_passed_at: string | null;
  updated_at: string;
}

export interface PracticeSession {
  id: string;
  user_id: string;
  language_code: string;
  round_number: number;
  level_number: number;
  wpm: number;
  accuracy: number;
  stars_earned: number;
  duration_seconds: number;
  chars_typed: number;
  errors_count: number;
  missed_keys: Record<string, number>;
  created_at: string;
}

export interface UserStreak {
  user_id: string;
  current_streak: number;
  best_streak: number;
  last_practice_date: string | null;
  active_dates: string[];
}

export interface Badge {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  rule_type: BadgeRuleType;
  rule_threshold: number;
  is_active: boolean;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
}

export interface ClassRoom {
  id: string;
  teacher_id: string;
  teacher_name?: string;
  name: string;
  description: string | null;
  class_code: string;
  language_code: string;
  created_at: string;
}

export interface ClassMember {
  id: string;
  class_id: string;
  student_id: string;
  joined_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  language_code: string;
  issued_at: string;
  certificate_code: string;
  average_wpm?: number;
  average_accuracy?: number;
  total_stars?: number;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  language_code: string;
  total_stars: number;
  avg_wpm: number;
  avg_accuracy: number;
  weekly_stars: number;
  class_ids: string[];
}
