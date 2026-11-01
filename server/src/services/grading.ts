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
      // Nothing to compare against; the learner self-assesses by finishing it.
      return true;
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
