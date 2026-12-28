import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLACEMENT_QUESTIONS,
  gradePlacementAnswer,
  computePlacementResult,
  shouldShowOnboarding
} from './placementQuiz';
import { IEnrollment, ISettings } from '../types';

function makeCorrectAnswers(upToLevels: Set<string>): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const q of PLACEMENT_QUESTIONS) {
    if (upToLevels.has(q.level)) {
      answers[q.id] = q.type === 'multiple-choice' ? String(q.answerIndex) : q.acceptedAnswers[0];
    } else {
      answers[q.id] = q.type === 'multiple-choice' ? String((q.answerIndex + 1) % q.options.length) : 'wrong';
    }
  }
  return answers;
}

const defaultSettings: ISettings = {
  userName: 'Alex Morgan',
  nativeLanguage: 'es',
  learningGoal: 'conversational_fluency',
  provider: 'groq',
  apiKey: '',
  model: 'llama-3.3-70b-versatile',
  voiceSpeed: 1,
  voiceVariant: 'en-US',
  speechInputMode: 'voice',
  dailyGoalMinutes: 15,
  onboardingCompleted: false
};

const emptyProgress: IEnrollment = {
  userId: 'test-user-1234',
  language: 'en',
  cefrLevel: 'A1',
  xp: 0,
  streakDays: 1,
  lastActiveDate: '2026-12-28',
  completedLessons: [],
  speakingMinutes: 0,
  wordsLearned: 0,
  accuracyScore: 0
};

test('placement quiz has 12 items covering A1 to C1 with both multiple-choice and fill-blank', () => {
  assert.equal(PLACEMENT_QUESTIONS.length, 12);
  const levels = new Set(PLACEMENT_QUESTIONS.map(q => q.level));
  assert.deepEqual([...levels].sort(), ['A1', 'A2', 'B1', 'B2', 'C1']);
  assert.ok(PLACEMENT_QUESTIONS.some(q => q.type === 'multiple-choice'));
  assert.ok(PLACEMENT_QUESTIONS.some(q => q.type === 'fill-blank'));
});

test('fill-blank grading is case-insensitive and punctuation-tolerant', () => {
  const fillItem = PLACEMENT_QUESTIONS.find(q => q.type === 'fill-blank')!;
  assert.equal(gradePlacementAnswer(fillItem, '  WHERE? '), true);
  assert.equal(gradePlacementAnswer(fillItem, 'when'), false);
  assert.equal(gradePlacementAnswer(fillItem, ''), false);
});

test('computePlacementResult recommends appropriate CEFR levels across bands', () => {
  assert.equal(computePlacementResult({}).recommendedLevel, 'A1');
  assert.equal(computePlacementResult(makeCorrectAnswers(new Set(['A1']))).recommendedLevel, 'A1');
  assert.equal(computePlacementResult(makeCorrectAnswers(new Set(['A1', 'A2']))).recommendedLevel, 'A2');
  assert.equal(computePlacementResult(makeCorrectAnswers(new Set(['A1', 'A2', 'B1']))).recommendedLevel, 'B1');
  assert.equal(computePlacementResult(makeCorrectAnswers(new Set(['A1', 'A2', 'B1', 'B2']))).recommendedLevel, 'B2');
  assert.equal(computePlacementResult(makeCorrectAnswers(new Set(['A1', 'A2', 'B1', 'B2', 'C1']))).recommendedLevel, 'C1');
});

test('shouldShowOnboarding opens for fresh user and bypasses existing learners', () => {
  assert.equal(shouldShowOnboarding(defaultSettings, emptyProgress), true);
  assert.equal(shouldShowOnboarding({ ...defaultSettings, onboardingCompleted: true }, emptyProgress), false);
  assert.equal(
    shouldShowOnboarding(defaultSettings, { ...emptyProgress, completedLessons: ['en-a1-u1-l1'] }),
    false
  );
  assert.equal(
    shouldShowOnboarding({ ...defaultSettings, nativeLanguage: 'ar' }, emptyProgress),
    false
  );
  assert.equal(
    shouldShowOnboarding({ ...defaultSettings, userName: 'Nadia' }, emptyProgress),
    false
  );
});
