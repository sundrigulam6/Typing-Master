import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
const configuredSiteUrl = (import.meta.env.VITE_SITE_URL as string | undefined) || '';
const productionSiteUrl = 'https://typing-master-2cb.pages.dev';

// Do not send production OAuth users back to a stopped local Vite server.
// A configured localhost URL is also ignored; production auth returns to the deployed app.
function isLocalAddress(value: string): boolean {
  try {
    const hostname = new URL(value).hostname;
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0';
  } catch {
    return true;
  }
}

export const siteUrl = (configuredSiteUrl.trim() && !isLocalAddress(configuredSiteUrl.trim())
  ? configuredSiteUrl.trim()
  : productionSiteUrl).replace(/\/+$/, '');

export const isSupabaseConfigured = Boolean(
  supabaseUrl.trim() && supabaseAnonKey.trim(),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
