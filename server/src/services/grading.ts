import { Exercise } from '../content/types';

// Learners type answers, so case, punctuation and stray spacing must not decide
// correctness. Accents are kept on purpose: "café" is not "cafe" in most languages.
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SpeechWordMatch {
  word: string;
  matched: boolean;
}

export interface SpeechFeedback {
  correct: boolean;
  score: number;
  matchedCount: number;
  totalCount: number;
  transcript: string;
  words: SpeechWordMatch[];
}

export const SPEECH_PASS_THRESHOLD = 0.75;

// Evaluates a spoken transcript against the target phrase and returns per-word match flags.
export function evaluateSpeech(targetText: string, transcript: string): SpeechFeedback {
  const trimmedTranscript = transcript.trim();
  const displayWords = targetText.trim().split(/\s+/).filter(Boolean);
  const spokenTokens = normalizeAnswer(trimmedTranscript).split(' ').filter(Boolean);

  if (!displayWords.length) {
    return {
      correct: false,
      score: 0,
      matchedCount: 0,
      totalCount: 0,
      transcript: trimmedTranscript,
      words: []
    };
  }

  if (!spokenTokens.length) {
    const totalCount = displayWords.reduce(
      (sum, word) => sum + normalizeAnswer(word).split(' ').filter(Boolean).length,
      0
    );
    return {
      correct: false,
      score: 0,
      matchedCount: 0,
      totalCount,
      transcript: trimmedTranscript,
      words: displayWords.map(word => ({ word, matched: false }))
    };
  }

  const spokenCounts = new Map<string, number>();
  for (const token of spokenTokens) {
    spokenCounts.set(token, (spokenCounts.get(token) ?? 0) + 1);
  }

  let matchedCount = 0;
  let totalCount = 0;
  const words: SpeechWordMatch[] = displayWords.map(word => {
    const subTokens = normalizeAnswer(word).split(' ').filter(Boolean);
    if (!subTokens.length) {
      return { word, matched: true };
    }
    let wordMatched = true;
    for (const token of subTokens) {
      totalCount += 1;
      const available = spokenCounts.get(token) ?? 0;
      if (available > 0) {
        spokenCounts.set(token, available - 1);
        matchedCount += 1;
      } else {
        wordMatched = false;
      }
    }
    return { word, matched: wordMatched };
  });

  if (totalCount === 0) {
    return {
      correct: false,
      score: 0,
      matchedCount: 0,
      totalCount: 0,
      transcript: trimmedTranscript,
      words
    };
  }

  const score = (2 * matchedCount) / (totalCount + spokenTokens.length);
  const correct = totalCount <= 2
    ? matchedCount === totalCount && score >= SPEECH_PASS_THRESHOLD
    : score >= SPEECH_PASS_THRESHOLD;

  return {
    correct,
    score,
    matchedCount,
    totalCount,
    transcript: trimmedTranscript,
    words
  };
}

export function gradeExercise(exercise: Exercise, answer: string): boolean {
  switch (exercise.type) {
    case 'multiple-choice':
      return answer.trim() === String(exercise.answerIndex);
    case 'fill-blank':
    case 'translate':
    case 'listen-type':
      return exercise.answers.some(candidate => normalizeAnswer(candidate) === normalizeAnswer(answer));
    case 'order-words':
      return normalizeAnswer(answer) === normalizeAnswer(exercise.answer);
    case 'match':
      return gradeMatch(exercise.pairs, answer);
    case 'speak':
      return evaluateSpeech(exercise.targetText, answer).correct;
  }
}

// The client sends the pairs it built as JSON: [["Hello", "Hola"], ...].
function gradeMatch(pairs: { left: string; right: string }[], answer: string): boolean {
  let given: unknown;
  try {
    given = JSON.parse(answer);
  } catch {
    return false;
  }
  if (!Array.isArray(given) || given.length !== pairs.length) return false;

  const expected = new Set(pairs.map(pair => `${pair.left}\u0000${pair.right}`));
  const seen = new Set<string>();
  for (const item of given) {
    if (!Array.isArray(item) || item.length !== 2) return false;
    const key = `${item[0]}\u0000${item[1]}`;
    if (!expected.has(key) || seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
