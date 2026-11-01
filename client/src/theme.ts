import { CEFR } from './types';

/** Muted, print-like level colours so the six CEFR bands read as one family. */
export const LEVEL_COLORS: Record<CEFR, string> = {
  A1: '#4f6b55',
  A2: '#3d6470',
  B1: '#2c4a6b',
  B2: '#4a4570',
  C1: '#7a3b4d',
  C2: '#765a26'
};

export const levelColor = (level: CEFR | string | undefined): string =>
  LEVEL_COLORS[(level as CEFR) || 'A1'] || LEVEL_COLORS.A1;
