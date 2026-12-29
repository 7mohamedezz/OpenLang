import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSpeech, gradeExercise, normalizeAnswer } from './grading';
import { Exercise } from '../content/types';

test('normalization ignores case, punctuation and spacing', () => {
  assert.equal(normalizeAnswer('  Hello,   MY name is ALEX! '), 'hello my name is alex');
  assert.equal(normalizeAnswer('¿Cómo estás?'), 'cómo estás');
  assert.equal(normalizeAnswer("It’s fine"), "it's fine");
});

test('normalization keeps accents and hyphens', () => {
  assert.equal(normalizeAnswer('Café'), 'café');
  assert.equal(normalizeAnswer('well-known'), 'well-known');
});

test('multiple choice compares the option index', () => {
  const exercise: Exercise = {
    id: 'e1', type: 'multiple-choice', prompt: 'I ___ Alex.',
    options: ['am', 'is'], answerIndex: 0, explanation: 'am with I'
  };
  assert.equal(gradeExercise(exercise, '0'), true);
  assert.equal(gradeExercise(exercise, '1'), false);
});

test('text answers accept any listed variant but not a different word', () => {
  const exercise: Exercise = {
    id: 'e2', type: 'fill-blank', prompt: 'She ___ here.',
    answers: ['is', 'is here'], explanation: ''
  };
  assert.equal(gradeExercise(exercise, ' IS '), true);
  assert.equal(gradeExercise(exercise, 'is here.'), true);
  assert.equal(gradeExercise(exercise, 'are'), false);
});

test('word order ignores spacing differences', () => {
  const exercise: Exercise = {
    id: 'e3', type: 'order-words', prompt: 'Order it.',
    tokens: ['name', 'My', 'Alex', 'is'], answer: 'My name is Alex', explanation: ''
  };
  assert.equal(gradeExercise(exercise, 'My  name is Alex'), true);
  assert.equal(gradeExercise(exercise, 'My name Alex is'), false);
});

test('match needs every pair exactly once', () => {
  const exercise: Exercise = {
    id: 'e4', type: 'match', prompt: 'Match.',
    pairs: [{ left: 'Hello', right: 'Hola' }, { left: 'Bye', right: 'Adiós' }]
  };
  assert.equal(gradeExercise(exercise, JSON.stringify([['Hello', 'Hola'], ['Bye', 'Adiós']])), true);
  assert.equal(gradeExercise(exercise, JSON.stringify([['Hello', 'Adiós'], ['Bye', 'Hola']])), false);
  assert.equal(gradeExercise(exercise, JSON.stringify([['Hello', 'Hola'], ['Hello', 'Hola']])), false);
  assert.equal(gradeExercise(exercise, 'not json'), false);
});

test('speak grading accepts exact matches and ignores case, punctuation and spacing', () => {
  const exercise: Exercise = {
    id: 'e5', type: 'speak', targetText: 'Hello, my name is Alex!'
  };
  assert.equal(gradeExercise(exercise, 'Hello, my name is Alex!'), true);
  assert.equal(gradeExercise(exercise, '  hello  my   name is alex  '), true);

  const contraction: Exercise = {
    id: 'e5b', type: 'speak', targetText: "It’s nice to meet you."
  };
  assert.equal(gradeExercise(contraction, "it's nice to meet you"), true);
});

test('speak grading handles partial matches around the pass threshold', () => {
  const fourWords: Exercise = {
    id: 'e6', type: 'speak', targetText: 'My name is Alex.'
  };
  // 3 of 4 words matched with same length => F1 = 6/8 = 0.75 (pass threshold)
  const atThreshold = evaluateSpeech(fourWords.targetText, 'My name is Sam');
  assert.equal(atThreshold.correct, true);
  assert.equal(atThreshold.matchedCount, 3);
  assert.equal(atThreshold.totalCount, 4);
  assert.equal(atThreshold.score, 0.75);
  assert.equal(gradeExercise(fourWords, 'My name is Sam'), true);

  // 2 of 4 words matched => F1 = 4/8 = 0.5 (below threshold)
  const belowThreshold = evaluateSpeech(fourWords.targetText, 'My name was Sam');
  assert.equal(belowThreshold.correct, false);
  assert.equal(belowThreshold.matchedCount, 2);
  assert.equal(belowThreshold.score, 0.5);
  assert.equal(gradeExercise(fourWords, 'My name was Sam'), false);

  // Extra unrelated words should not allow gaming the match
  const noisy = evaluateSpeech(fourWords.targetText, 'My name is Alex one two three four');
  assert.equal(noisy.correct, false);
});

test('speak grading requires all words for one-word and two-word phrases', () => {
  const oneWord: Exercise = { id: 'e7', type: 'speak', targetText: 'Hello!' };
  assert.equal(gradeExercise(oneWord, 'hello'), true);
  assert.equal(gradeExercise(oneWord, 'goodbye'), false);

  const twoWords: Exercise = { id: 'e8', type: 'speak', targetText: 'Good morning!' };
  assert.equal(gradeExercise(twoWords, 'good morning'), true);
  assert.equal(gradeExercise(twoWords, 'good evening'), false);
  assert.equal(gradeExercise(twoWords, 'good'), false);

  // Repeated target words require repeated spoken occurrences
  const repeated: Exercise = { id: 'e8b', type: 'speak', targetText: 'Bye, bye!' };
  assert.equal(gradeExercise(repeated, 'bye'), false);
  assert.equal(gradeExercise(repeated, 'bye bye'), true);
});

test('speak grading rejects mismatched and empty transcripts and returns per-word feedback', () => {
  const target = 'Nice to meet you!';

  const empty = evaluateSpeech(target, '   ');
  assert.equal(empty.correct, false);
  assert.equal(empty.score, 0);
  assert.equal(empty.matchedCount, 0);
  assert.equal(empty.totalCount, 4);
  assert.deepEqual(empty.words, [
    { word: 'Nice', matched: false },
    { word: 'to', matched: false },
    { word: 'meet', matched: false },
    { word: 'you!', matched: false }
  ]);

  const mismatch = evaluateSpeech(target, 'Where is the train station?');
  assert.equal(mismatch.correct, false);
  assert.equal(mismatch.matchedCount, 0);

  const partial = evaluateSpeech(target, 'Nice to see you');
  assert.equal(partial.transcript, 'Nice to see you');
  assert.deepEqual(partial.words, [
    { word: 'Nice', matched: true },
    { word: 'to', matched: true },
    { word: 'meet', matched: false },
    { word: 'you!', matched: true }
  ]);
});
