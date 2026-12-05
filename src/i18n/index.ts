import { en, type TranslationDict } from './en.ts';
import { ur, ar } from './rtlLocales.ts';
import { hi, bn } from './indicLocales.ts';
import { es, fr, de, ru, tr } from './europeanLocales.ts';
import { zh, ja } from './asianLocales.ts';

export const TRANSLATIONS: Record<string, TranslationDict> = {
  en,
  ur,
  hi,
  bn,
  ar,
  es,
  fr,
  de,
  ru,
  tr,
  zh,
  ja,
};

export function getDictionary(langCode: string): TranslationDict {
  return TRANSLATIONS[langCode] ?? en;
}
