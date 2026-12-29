import type { ILanguage } from '../types';

const LEGACY_LANGUAGE_NAMES: Record<string, string> = {
  english: 'en',
  spanish: 'es',
  french: 'fr',
  german: 'de',
  arabic: 'ar',
  japanese: 'ja',
  chinese: 'zh',
  turkish: 'tr',
  portuguese: 'pt',
  italian: 'it',
  korean: 'ko',
  russian: 'ru',
  hindi: 'hi',
};

const RTL_PRIMARY_SUBTAGS = new Set([
  'ar',
  'dv',
  'fa',
  'he',
  'iw',
  'ps',
  'sd',
  'ug',
  'ur',
  'yi',
]);

// Matches common BCP 47 language tags: primary (2-3 letters), optional script (4 letters),
// optional region (2 letters or 3 digits), and optional variants.
const BCP47_PATTERN =
  /^([a-zA-Z]{2,3})(?:-([a-zA-Z]{4}))?(?:-([a-zA-Z]{2}|\d{3}))?(?:-([a-zA-Z0-9]{5,8}|\d[a-zA-Z0-9]{3}))*$/;

/**
 * Normalizes an OpenLang language code or legacy display name (e.g. "Spanish")
 * into a canonical BCP 47 language tag. Returns `undefined` for `'other'`,
 * empty strings, or unrecognized values so invalid `lang` attributes are omitted.
 */
export function normalizeLangTag(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const lower = trimmed.toLowerCase();
  if (lower === 'other') return undefined;

  const legacy = LEGACY_LANGUAGE_NAMES[lower];
  if (legacy) return legacy;

  if (!BCP47_PATTERN.test(trimmed)) return undefined;

  const parts = trimmed.split('-');
  return parts
    .map((part, index) => {
      if (index === 0) return part.toLowerCase();
      if (part.length === 4 && /^[a-zA-Z]{4}$/.test(part)) {
        return part[0].toUpperCase() + part.slice(1).toLowerCase();
      }
      if (part.length === 2 && /^[a-zA-Z]{2}$/.test(part)) {
        return part.toUpperCase();
      }
      return part.toLowerCase();
    })
    .join('-');
}

/**
 * Returns true if the given language tag or legacy name corresponds to a known RTL language.
 */
export function isRtlLang(value?: string | null): boolean {
  const normalized = normalizeLangTag(value);
  if (!normalized) return false;
  const primary = normalized.split('-')[0];
  return RTL_PRIMARY_SUBTAGS.has(primary);
}

/**
 * Resolves text direction (`'ltr'` or `'rtl'`) from an `ILanguage` object's `dir`
 * or from a BCP 47 tag / legacy language name.
 */
export function getLangDir(
  lang?: string | Pick<ILanguage, 'code' | 'dir'> | null
): 'ltr' | 'rtl' {
  if (!lang) return 'ltr';
  if (typeof lang === 'object') {
    if (lang.dir === 'rtl' || lang.dir === 'ltr') return lang.dir;
    return isRtlLang(lang.code) ? 'rtl' : 'ltr';
  }
  return isRtlLang(lang) ? 'rtl' : 'ltr';
}
