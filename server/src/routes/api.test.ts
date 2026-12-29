import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { apiRouter, resolveBootstrapLanguage } from './api';
import { Language } from '../content/languages';
import { ItemProgress } from '../models/ItemProgress';

let mongod: MongoMemoryServer;
let server: http.Server;
let mockAiServer: http.Server;
let baseUrl: string;
let mockAiBaseUrl: string;

const TEST_USER = 'test_user_bootstrap_12345';

async function apiRequest(path: string, init: RequestInit = {}, userId = TEST_USER) {
  const res = await fetch(`${baseUrl}/api${path}`, {
    ...init,
    headers: {
      'x-user-id': userId,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers as Record<string, string> | undefined)
    }
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  mockAiServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            reply: 'Great job practicing today!',
            feedback: [],
            betterAlternatives: [],
            suggestedStarters: ['Tell me about your day.'],
            vocabularyHighlights: []
          })
        }
      }]
    }));
  });

  await new Promise<void>(resolve => {
    mockAiServer.listen(0, '127.0.0.1', () => {
      const addr = mockAiServer.address();
      if (addr && typeof addr === 'object') {
        mockAiBaseUrl = `http://127.0.0.1:${addr.port}/v1`;
      }
      resolve();
    });
  });

  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  await new Promise<void>(resolve => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()));
  await new Promise<void>(resolve => mockAiServer.close(() => resolve()));
  await mongoose.disconnect();
  await mongod.stop();
});

test('resolveBootstrapLanguage prioritizes valid override, then stored, then first available', () => {
  const sampleLanguages: Language[] = [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      dir: 'ltr',
      variants: [{ code: 'en-US', label: 'US' }],
      defaultVariant: 'en-US',
      cefrAvailable: ['A1']
    },
    {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      dir: 'ltr',
      variants: [{ code: 'es-ES', label: 'Spain' }],
      defaultVariant: 'es-ES',
      cefrAvailable: ['A1']
    }
  ];

  assert.equal(resolveBootstrapLanguage('es', 'en', sampleLanguages), 'es');
  assert.equal(resolveBootstrapLanguage(undefined, 'es', sampleLanguages), 'es');
  assert.equal(resolveBootstrapLanguage('invalid', 'es', sampleLanguages), 'es');
  assert.equal(resolveBootstrapLanguage('invalid', 'unknown', sampleLanguages), 'en');
  assert.equal(resolveBootstrapLanguage(undefined, undefined, sampleLanguages), 'en');
});

test('GET /api/bootstrap returns resolved language, settings, languages, progress, modes, dueCount, and solvedExerciseIds', async () => {
  const userId = 'bootstrap_user_0001';

  // Seed one due vocab review item and one solved exercise item.
  await ItemProgress.create({
    userId,
    language: 'en',
    kind: 'vocab',
    itemId: 'v-due-1',
    strength: 1,
    attempts: 1,
    correct: 1,
    dueAt: new Date(Date.now() - 60_000)
  });
  await ItemProgress.create({
    userId,
    language: 'en',
    kind: 'exercise',
    itemId: 'ex-solved-1',
    strength: 1,
    attempts: 1,
    correct: 1,
    dueAt: new Date(Date.now() + 86_400_000)
  });

  const { status, body } = await apiRequest('/bootstrap', {}, userId);
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.activeLanguage, 'en');
  assert.ok(Array.isArray(body.languages) && body.languages.length > 0);
  assert.ok(Array.isArray(body.nativeLanguages) && body.nativeLanguages.length > 0);
  assert.equal(body.settings.activeLanguage, 'en');
  assert.equal(body.progress.language, 'en');
  assert.equal(body.progress.xp, 0);
  assert.equal(body.modes.supported, true);
  assert.ok(Array.isArray(body.modes.scenarios));
  assert.ok(Array.isArray(body.modes.sentenceExercises));
  assert.equal(body.dueCount, 1);
  assert.deepEqual(body.solvedExerciseIds, ['ex-solved-1']);

  // Invalid lang query falls back cleanly to resolved active language.
  const fallbackRes = await apiRequest('/bootstrap?lang=zz', {}, userId);
  assert.equal(fallbackRes.status, 200);
  assert.equal(fallbackRes.body.activeLanguage, 'en');
});

test('POST /api/chat returns unified progress alongside backward-compatible data.userProgress', async () => {
  const userId = 'chat_progress_user_1';

  // Use local mock OpenAI-compatible provider so no external LLM API call is required.
  const settingsRes = await apiRequest('/settings', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'custom',
      apiKey: 'test-key',
      model: 'mock-model',
      customEndpoint: mockAiBaseUrl
    })
  }, userId);
  assert.equal(settingsRes.status, 200);

  const chatRes = await apiRequest('/chat', {
    method: 'POST',
    body: JSON.stringify({
      message: 'Hello, I want to practice English today.',
      history: [],
      mode: 'chat',
      language: 'en'
    })
  }, userId);

  assert.equal(chatRes.status, 200);
  assert.equal(chatRes.body.success, true);

  // Unified progress field (top-level and inside data)
  assert.ok(chatRes.body.progress);
  assert.equal(chatRes.body.progress.xp, 15);
  assert.equal(chatRes.body.progress.speakingMinutes, 1);
  assert.equal(chatRes.body.progress.streakDays, 1);
  assert.equal(chatRes.body.progress.cefrLevel, 'A1');
  assert.equal(chatRes.body.data.progress.xp, 15);
  assert.equal(chatRes.body.data.progress.speakingMinutes, 1);

  // Backward-compatible userProgress field
  assert.deepEqual(chatRes.body.data.userProgress, {
    xp: 15,
    cefrLevel: 'A1',
    streakDays: 1
  });
});

test('POST /api/vocab returns unified progress and PATCH /api/vocab/:id/mastery leaves enrollment unchanged', async () => {
  const userId = 'vocab_progress_user_1';

  const addRes = await apiRequest('/vocab', {
    method: 'POST',
    body: JSON.stringify({
      language: 'en',
      word: 'ephemeral',
      definition: 'lasting for a very short time',
      cefrLevel: 'C1'
    })
  }, userId);

  assert.equal(addRes.status, 200);
  assert.equal(addRes.body.success, true);
  assert.equal(addRes.body.item.word, 'ephemeral');
  assert.ok(addRes.body.progress);
  assert.equal(addRes.body.progress.wordsLearned, 1);
  assert.equal(addRes.body.progress.streakDays, 1);

  // Adding a duplicate word still returns progress without double-incrementing.
  const dupRes = await apiRequest('/vocab', {
    method: 'POST',
    body: JSON.stringify({
      language: 'en',
      word: 'ephemeral',
      definition: 'lasting for a very short time',
      cefrLevel: 'C1'
    })
  }, userId);

  assert.equal(dupRes.status, 200);
  assert.ok(dupRes.body.progress);
  assert.equal(dupRes.body.progress.wordsLearned, 1);

  // Mastery toggle only updates VocabItem and does not alter Enrollment.
  const masteryRes = await apiRequest(`/vocab/${addRes.body.item._id}/mastery`, {
    method: 'PATCH',
    body: JSON.stringify({ masteryLevel: 'reviewing' })
  }, userId);

  assert.equal(masteryRes.status, 200);
  assert.equal(masteryRes.body.item.masteryLevel, 'reviewing');

  const progressAfterMastery = await apiRequest('/progress/en', {}, userId);
  assert.equal(progressAfterMastery.body.progress.wordsLearned, 1);
  assert.equal(progressAfterMastery.body.progress.xp, 0);
});

test('POST /api/data/reset followed by GET /api/bootstrap returns reset session state', async () => {
  const userId = 'reset_session_user_1';

  await apiRequest('/settings', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'custom',
      apiKey: 'test-key',
      model: 'mock-model',
      customEndpoint: mockAiBaseUrl
    })
  }, userId);

  await apiRequest('/chat', {
    method: 'POST',
    body: JSON.stringify({ message: 'Hi there!', history: [], mode: 'chat', language: 'en' })
  }, userId);

  await apiRequest('/progress/en/attempt', {
    method: 'POST',
    body: JSON.stringify({ kind: 'exercise', itemId: 'ex-1', correct: true })
  }, userId);

  const beforeReset = await apiRequest('/bootstrap', {}, userId);
  assert.ok(beforeReset.body.progress.xp > 0);
  assert.deepEqual(beforeReset.body.solvedExerciseIds, ['ex-1']);

  const resetRes = await apiRequest('/data/reset', { method: 'POST' }, userId);
  assert.equal(resetRes.status, 200);

  const afterReset = await apiRequest('/bootstrap', {}, userId);
  assert.equal(afterReset.status, 200);
  assert.equal(afterReset.body.progress.xp, 0);
  assert.equal(afterReset.body.progress.streakDays, 1);
  assert.equal(afterReset.body.progress.speakingMinutes, 0);
  assert.equal(afterReset.body.progress.wordsLearned, 0);
  assert.deepEqual(afterReset.body.progress.completedLessons, []);
  assert.equal(afterReset.body.dueCount, 0);
  assert.deepEqual(afterReset.body.solvedExerciseIds, []);
});
