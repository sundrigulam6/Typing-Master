import { isSupabaseConfigured } from '../lib/supabaseClient.ts';

export function SupabaseNotice() {
  if (isSupabaseConfigured) return null;

  return (
    <div
      role="note"
      className="p-3 rounded-md bg-primary-tint/70 dark:bg-primary/15 border border-primary/25 text-body-sm text-light-text-secondary dark:text-dark-text-secondary flex items-start gap-2"
    >
      <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">
        info
      </span>
      <span>
        Supabase is not configured (<span className="font-mono">VITE_SUPABASE_URL</span> /{' '}
        <span className="font-mono">VITE_SUPABASE_ANON_KEY</span>). Accounts and progress are
        saved locally in your browser until Supabase credentials are set.
      </span>
    </div>
  );
}
