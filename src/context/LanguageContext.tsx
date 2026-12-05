import React, { createContext, useContext, useEffect } from 'react';
import { getDictionary } from '../i18n/index.ts';
import type { TranslationDict } from '../i18n/en.ts';
import { useAppStore } from '../hooks/useAppStore.ts';
import { updateProfile } from '../lib/appStore.ts';
import type { Language, TextDirection } from '../types/database.ts';

interface LanguageContextValue {
  uiLangCode: string;
  activeLangCode: string;
  activeLanguage: Language;
  uiLanguage: Language;
  direction: TextDirection;
  t: TranslationDict;
  setActiveAndUiLanguage: (langCode: string) => void;
  setUiLanguageOnly: (langCode: string) => void;
  setPracticeLanguageOnly: (langCode: string) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const store = useAppStore();
  const profile = store.profiles.find((p) => p.id === store.currentUserId) ?? null;

  const uiLangCode = profile?.ui_language || 'en';
  const activeLangCode = profile?.active_language || 'en';

  const uiLanguage =
    store.languages.find((l) => l.code === uiLangCode) ?? store.languages[0];
  const activeLanguage =
    store.languages.find((l) => l.code === activeLangCode) ?? store.languages[0];

  const direction: TextDirection = uiLanguage?.direction === 'rtl' ? 'rtl' : 'ltr';
  const t = getDictionary(uiLangCode);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = uiLangCode;
    document.documentElement.dir = direction;
  }, [uiLangCode, direction]);

  const setActiveAndUiLanguage = (langCode: string) => {
    if (!profile) return;
    updateProfile(profile.id, { ui_language: langCode, active_language: langCode });
  };

  const setUiLanguageOnly = (langCode: string) => {
    if (!profile) return;
    updateProfile(profile.id, { ui_language: langCode });
  };

  const setPracticeLanguageOnly = (langCode: string) => {
    if (!profile) return;
    updateProfile(profile.id, { active_language: langCode });
  };

  return (
    <LanguageContext.Provider
      value={{
        uiLangCode,
        activeLangCode,
        activeLanguage,
        uiLanguage,
        direction,
        t,
        setActiveAndUiLanguage,
        setUiLanguageOnly,
        setPracticeLanguageOnly,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
