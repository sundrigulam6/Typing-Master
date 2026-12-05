import React, { createContext, useContext } from 'react';
import { useAppStore } from '../hooks/useAppStore.ts';
import {
  deleteAccount,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  updateProfile,
} from '../lib/appStore.ts';
import type { Profile } from '../types/database.ts';
import { useTheme } from './ThemeContext.tsx';

interface AuthContextValue {
  user: Profile | null;
  signIn: (email: string, password: string) => Promise<{ profile: Profile | null; error: string | null }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: 'student' | 'teacher';
  }) => Promise<{ profile: Profile | null; error: string | null }>;
  signInGoogle: () => Promise<{ profile: Profile | null; error: string | null }>;
  signOut: () => Promise<void>;
  updateCurrentProfile: (patch: Partial<Profile>) => void;
  deleteCurrentAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const store = useAppStore();
  const { setTheme } = useTheme();
  const user = store.profiles.find((p) => p.id === store.currentUserId) ?? null;

  const syncUserTheme = (profile: Profile | null) => {
    if (profile?.theme) {
      setTheme(profile.theme);
    }
  };

  const signIn = async (email: string, password: string) => {
    const res = await signInWithEmail(email, password);
    syncUserTheme(res.profile);
    return res;
  };

  const signUp = async (params: {
    email: string;
    password: string;
    fullName: string;
    role: 'student' | 'teacher';
  }) => {
    const res = await signUpWithEmail(params);
    syncUserTheme(res.profile);
    return res;
  };

  const signInGoogle = async () => {
    const res = await signInWithGoogle();
    syncUserTheme(res.profile);
    return res;
  };

  const signOut = async () => {
    await signOutUser();
  };

  const updateCurrentProfile = (patch: Partial<Profile>) => {
    if (!user) return;
    updateProfile(user.id, patch);
  };

  const deleteCurrentAccount = async () => {
    if (!user) return;
    deleteAccount(user.id);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        signIn,
        signUp,
        signInGoogle,
        signOut,
        updateCurrentProfile,
        deleteCurrentAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
