import React from 'react';
import type { ILanguage } from '../types';
import { getLangDir, normalizeLangTag } from '../utils/lang';

export type LangTextElement = 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3';

export interface LangTextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'lang' | 'dir'> {
  lang?: string | Pick<ILanguage, 'code' | 'dir'> | null;
  as?: LangTextElement;
  dir?: 'ltr' | 'rtl' | 'auto';
  children?: React.ReactNode;
}

/**
 * Applies a valid BCP 47 `lang` attribute (WCAG 2.2 SC 3.1.2 / Technique H58)
 * and resolved text direction without introducing layout-altering styles.
 * Omits `lang` when the tag is `'other'` or unrecognized.
 */
export const LangText: React.FC<LangTextProps> = ({
  lang,
  as = 'span',
  dir,
  children,
  ...rest
}) => {
  const rawCode = typeof lang === 'object' && lang !== null ? lang.code : lang;
  const normalizedLang = normalizeLangTag(rawCode);
  const resolvedDir =
    dir ??
    (typeof lang === 'object' && lang !== null
      ? getLangDir(lang)
      : normalizedLang
        ? getLangDir(normalizedLang)
        : undefined);

  const Component = as;
  return (
    <Component lang={normalizedLang} dir={resolvedDir} {...rest}>
      {children}
    </Component>
  );
};
