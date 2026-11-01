import test from 'node:test';
import assert from 'node:assert/strict';
import { newSrsState, scheduleReview } from './srs';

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
