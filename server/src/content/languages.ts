import { CEFR } from './types';

export interface LanguageVariant {
  code: string; // BCP-47: 'en-US'
  label: string;
  description?: string;
}

export interface Language {
  code: string; // BCP-47 primary tag: 'en'
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  variants: LanguageVariant[];
  defaultVariant: string;
  cefrAvailable: CEFR[];
}

export const LANGUAGES: Language[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    dir: 'ltr',
    variants: [
      { code: 'en-US', label: 'American English', description: 'Standard General American' },
      { code: 'en-GB', label: 'British English', description: 'Received Pronunciation (RP)' },
      { code: 'en-AU', label: 'Australian English', description: 'Casual Australian cadence' },
      { code: 'en-CA', label: 'Canadian English', description: 'North American clarity' },
      { code: 'en-IN', label: 'Indian English', description: 'Global subcontinental cadence' }
    ],
    defaultVariant: 'en-US',
    cefrAvailable: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  }
];

export const DEFAULT_LANGUAGE = 'en';

export interface NativeLanguage {
  code: string; // BCP-47: 'es'
  name: string;
  nativeName?: string;
}

// Languages a learner can receive explanations in. Separate from the courses we teach.
export const NATIVE_LANGUAGES: NativeLanguage[] = [
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'zh', name: 'Chinese', nativeName: '中文' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'other', name: 'Other' }
];

export function getLanguage(code?: string): Language | undefined {
  return LANGUAGES.find(language => language.code === code);
}

export function getLanguageName(code?: string): string {
  return getLanguage(code)?.name ?? code ?? 'Unknown';
}

export function getNativeLanguageName(code?: string): string {
  return NATIVE_LANGUAGES.find(language => language.code === code)?.name ?? code ?? 'English';
}

// Older settings stored display names ('Spanish') instead of codes ('es').
export function normalizeNativeLanguage(value?: string): string {
  if (!value) return 'es';
  const match = NATIVE_LANGUAGES.find(
    language => language.code === value || language.name.toLowerCase() === value.toLowerCase()
  );
  return match?.code ?? 'other';
}
