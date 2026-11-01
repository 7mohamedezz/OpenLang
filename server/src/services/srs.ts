export interface SrsState {
  strength: number; // 0..1
  dueAt: Date;
  attempts: number;
  correct: number;
}

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const LAPSE_MINUTES = 10;

// SM-2 lite: a correct answer strengthens the item and pushes it further out;
// a wrong answer halves its strength and brings it back within minutes.
export function scheduleReview(state: SrsState, correct: boolean, now: Date = new Date()): SrsState {
  const attempts = state.attempts + 1;
  const correctCount = state.correct + (correct ? 1 : 0);

  if (!correct) {
    const strength = clamp(state.strength * 0.5);
    return { strength, dueAt: new Date(now.getTime() + LAPSE_MINUTES * MINUTE), attempts, correct: correctCount };
  }

  const strength = clamp(state.strength + (1 - state.strength) * 0.4);
  const intervalDays = 1 + Math.round(strength * 29); // 1..30 days
  return { strength, dueAt: new Date(now.getTime() + intervalDays * DAY), attempts, correct: correctCount };
}

export function newSrsState(now: Date = new Date()): SrsState {
  return { strength: 0, dueAt: now, attempts: 0, correct: 0 };
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
