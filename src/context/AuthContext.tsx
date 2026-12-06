import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAppStore } from '../hooks/useAppStore.ts';
import {
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  syncAuthenticatedProfile,
  clearLocalAuthenticatedUser,
  updateProfile,
} from '../lib/appStore.ts';
import { supabase } from '../lib/supabaseClient.ts';
import type { Profile } from '../types/database.ts';
import { useTheme } from './ThemeContext.tsx';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ profile: Profile | null; error: string | null }>;
  signUp: (params: { email: string; password: string; fullName: string; role: 'student' | 'teacher' }) => Promise<{ profile: Profile | null; error: string | null }>;
  signInGoogle: () => Promise<{ profile: Profile | null; error: string | null }>;
  signOut: () => Promise<void>;
  updateCurrentProfile: (patch: Partial<Profile>) => void;
  deleteCurrentAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const store = useAppStore();
  const { setTheme } = useTheme();
  const [loading, setLoading] = useState(Boolean(supabase));
  const user = store.profiles.find((p) => p.id === store.currentUserId) ?? null;

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    let revision = 0;

    const restore = async (sessionUser: import('@supabase/supabase-js').User | null) => {
      const currentRevision = ++revision;
      if (!sessionUser) {
        clearLocalAuthenticatedUser();
        if (active && currentRevision === revision) setLoading(false);
        return;
      }
      clearLocalAuthenticatedUser();
      if (active) setLoading(true);
      try {
        await syncAuthenticatedProfile(sessionUser);
      } catch (error) {
        console.error('Could not restore Typing Master account data:', error);
      } finally {
        if (active && currentRevision === revision) setLoading(false);
      }
    };

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      // Ignore token refreshes: reloading cloud state on every refresh could overwrite an in-flight save.
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
      // Supabase recommends keeping its auth callback synchronous; hydrate after it returns.
      window.setTimeout(() => {
        if (!active) return;
        if (event === 'SIGNED_OUT') void restore(null);
        else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') void restore(session?.user ?? null);
      }, 0);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error('Could not restore authentication session:', error.message);
      void restore(data.session?.user ?? null);
    }).catch((error) => {
      console.error('Could not read authentication session:', error);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user?.theme) setTheme(user.theme);
  }, [user?.id, user?.theme, setTheme]);

  const signIn = (email: string, password: string) => signInWithEmail(email, password);
  const signUp = (params: { email: string; password: string; fullName: string; role: 'student' | 'teacher' }) => signUpWithEmail(params);
  const signInGoogle = () => signInWithGoogle();
  const signOut = () => signOutUser();
  const updateCurrentProfile = (patch: Partial<Profile>) => { if (user) updateProfile(user.id, patch); };
  const deleteCurrentAccount = async () => {
    if (!user) return;
    throw new Error('Account deletion requires a secure server-side function and is not enabled yet.');
  };

  return <AuthContext.Provider value={{ user, loading, signIn, signUp, signInGoogle, signOut, updateCurrentProfile, deleteCurrentAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
