import { CEFR } from './types';

/** Muted, print-like level colours so the six CEFR bands read as one family in both light and dark modes. */
export const LEVEL_COLORS: Record<CEFR, string> = {
  A1: 'var(--level-a1)',
  A2: 'var(--level-a2)',
  B1: 'var(--level-b1)',
  B2: 'var(--level-b2)',
  C1: 'var(--level-c1)',
  C2: 'var(--level-c2)'
};

export const levelColor = (level: CEFR | string | undefined): string =>
  LEVEL_COLORS[(level as CEFR) || 'A1'] || LEVEL_COLORS.A1;
