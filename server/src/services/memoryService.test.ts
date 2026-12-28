import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMemoryForPrompt } from './memoryService';

test('formatMemoryForPrompt returns empty string when learner has no memory data', () => {
  const result = formatMemoryForPrompt({
    notes: [],
    weakReviewWords: [],
    learningVocab: [],
    recentMistakes: []
  }, 'Alex Morgan');
  assert.equal(result, '');
});

test('formatMemoryForPrompt includes personal notes, deduplicated vocab, and mistakes', () => {
  const result = formatMemoryForPrompt({
    notes: [{ _id: '1', note: 'Preparing for a backend interview', source: 'user', createdAt: new Date() }],
    weakReviewWords: [{ itemId: 'w1', term: 'reliable', strength: 0.2, attempts: 2, correct: 1 }],
    learningVocab: [
      { word: 'reliable', definition: 'dependable', cefrLevel: 'B1' },
      { word: 'deadline', definition: 'due date', cefrLevel: 'B1' }
    ],
    recentMistakes: [{ originalText: 'I go yesterday', correctedText: 'I went yesterday', category: 'tense' }]
  }, 'Mona');

  assert.match(result, /Learner name: Mona/);
  assert.match(result, /Preparing for a backend interview/);
  assert.match(result, /reliable, deadline/);
  assert.match(result, /\[tense\] "I go yesterday" -> "I went yesterday"/);
});
