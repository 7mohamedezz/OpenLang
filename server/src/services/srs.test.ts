import test from 'node:test';
import assert from 'node:assert/strict';
import {
  masteryLevelForStrength,
  newSrsState,
  parseSavedVocabItemId,
  savedVocabItemId,
  scheduleReview
} from './srs';

test('a correct answer strengthens the item and delays the next review', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const next = scheduleReview(newSrsState(now), true, now);

  assert.equal(next.attempts, 1);
  assert.equal(next.correct, 1);
  assert.ok(next.strength > 0);
  assert.ok(next.dueAt.getTime() > now.getTime());
});

test('a wrong answer halves strength and returns the item within minutes', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const next = scheduleReview({ strength: 0.8, dueAt: now, attempts: 3, correct: 3 }, false, now);

  assert.equal(next.strength, 0.4);
  assert.equal(next.attempts, 4);
  assert.equal(next.correct, 3);
  assert.equal((next.dueAt.getTime() - now.getTime()) / 60000, 10);
});

test('strength is clamped to 1', () => {
  const now = new Date();
  const next = scheduleReview({ strength: 0.95, dueAt: now, attempts: 9, correct: 9 }, true, now);
  assert.ok(next.strength <= 1);
});

test('savedVocabItemId and parseSavedVocabItemId round-trip valid ObjectIds and reject others', () => {
  const id = '507f1f77bcf86cd799439011';
  const reviewId = savedVocabItemId(id);
  assert.equal(reviewId, `saved:${id}`);
  assert.equal(parseSavedVocabItemId(reviewId), id);
  assert.equal(parseSavedVocabItemId('en-a1-v1'), null);
  assert.equal(parseSavedVocabItemId('saved:not-an-object-id'), null);
});

test('masteryLevelForStrength maps SRS strength to learning, reviewing, and mastered', () => {
  assert.equal(masteryLevelForStrength(0), 'learning');
  assert.equal(masteryLevelForStrength(0.39), 'learning');
  assert.equal(masteryLevelForStrength(0.4), 'reviewing');
  assert.equal(masteryLevelForStrength(0.74), 'reviewing');
  assert.equal(masteryLevelForStrength(0.75), 'mastered');
  assert.equal(masteryLevelForStrength(1), 'mastered');
});
