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
  authError: string | null;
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
  const [authError, setAuthError] = useState<string | null>(null);
  const user = store.profiles.find((p) => p.id === store.currentUserId) ?? null;

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    let revision = 0;
    let anonymousSignInPromise: Promise<import('@supabase/supabase-js').User> | null = null;

    const ensureAnonymousUser = () => {
      if (!anonymousSignInPromise) {
        anonymousSignInPromise = (async () => {
          // Keep the browser on an anonymous identity even if an old Google/email
          // session is still stored from the previous version of the website.
          const { data: sessionData, error: sessionError } = await supabase!.auth.getSession();
          if (sessionError) throw sessionError;
          const existingUser = sessionData.session?.user;
          if (existingUser?.is_anonymous) return existingUser;

          if (existingUser) {
            const { error: signOutError } = await supabase!.auth.signOut({ scope: 'local' });
            if (signOutError) throw signOutError;
          }

          const { data, error } = await supabase!.auth.signInAnonymously();
          if (error) throw error;
          if (!data.user) throw new Error('Supabase did not return a student session.');
          return data.user;
        })().finally(() => {
          anonymousSignInPromise = null;
        });
      }
      return anonymousSignInPromise;
    };

    const restore = async (sessionUser: import('@supabase/supabase-js').User | null) => {
      const currentRevision = ++revision;
      if (active) {
        setLoading(true);
        setAuthError(null);
      }
      try {
        // Existing permanent accounts are signed out locally and replaced with
        // a fresh anonymous student identity; server-side account data is untouched.
        const activeUser = sessionUser?.is_anonymous ? sessionUser : await ensureAnonymousUser();
        clearLocalAuthenticatedUser();
        await syncAuthenticatedProfile(activeUser);
      } catch (error) {
        console.error('Could not restore or create Typing Master student session:', error);
        if (active && currentRevision === revision) {
          setAuthError(error instanceof Error ? error.message : 'Could not start a student session. Please try again later.');
        }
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

  return <AuthContext.Provider value={{ user, loading, authError, signIn, signUp, signInGoogle, signOut, updateCurrentProfile, deleteCurrentAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
