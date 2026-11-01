import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeExercise, normalizeAnswer } from './grading';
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
