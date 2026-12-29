import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import express from 'express';
import { apiRouter } from './api';
import { Enrollment } from '../models/Enrollment';
import { Settings } from '../models/Settings';
import { VocabItem } from '../models/VocabItem';
import { ConversationThread } from '../models/ConversationThread';
import { LearnerMemory } from '../models/LearnerMemory';
import { ItemProgress } from '../models/ItemProgress';
import { MistakeItem } from '../models/MistakeItem';

function createChainableQuery<T>(result: T) {
  const chain: any = {
    sort: () => chain,
    limit: () => chain,
    select: () => chain,
    lean: async () => result
  };
  return chain;
}

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  app.post('/mock-ai/chat/completions', (_req, res) => {
    res.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              reply: 'Great! What would you like to talk about today?',
              feedback: [],
              betterAlternatives: [],
              suggestedStarters: ['Tell me about your hobbies.'],
              vocabularyHighlights: []
            })
          }
        }
      ]
    });
  });
  app.use('/api', apiRouter);

  const server = http.createServer(app);
  await new Promise<void>(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolveClose, rejectClose) =>
      server.close(err => (err ? rejectClose(err) : resolveClose()))
    );
  }
}

test('POST /api/chat returns updated userProgress including speakingMinutes and lastActiveDate', async (t) => {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  let saveCount = 0;
  const fakeEnrollment: any = {
    userId: 'test-user-123456',
    language: 'en',
    cefrLevel: 'B1',
    xp: 120,
    streakDays: 2,
    lastActiveDate: yesterday,
    completedLessons: ['en-a1-u1-l1'],
    speakingMinutes: 14,
    wordsLearned: 4,
    accuracyScore: 90,
    save: async () => {
      saveCount += 1;
      return fakeEnrollment;
    }
  };

  await withServer(async (baseUrl) => {
    t.mock.method(Settings, 'findOne', async () => ({
      userId: 'test-user-123456',
      userName: 'Alex Morgan',
      nativeLanguage: 'es',
      activeLanguage: 'en',
      provider: 'custom',
      apiKey: 'test-key',
      model: 'test-model',
      customEndpoint: `${baseUrl}/mock-ai`,
      correctionStrictness: 'balanced',
      tutorPersona: 'friendly',
      responseLength: 'balanced',
      temperature: 0.7
    }));
    t.mock.method(Enrollment, 'findOneAndUpdate', async () => fakeEnrollment);
    t.mock.method(LearnerMemory, 'find', () => createChainableQuery([]));
    t.mock.method(ItemProgress, 'find', () => createChainableQuery([]));
    t.mock.method(VocabItem, 'find', () => createChainableQuery([]));
    t.mock.method(MistakeItem, 'find', () => createChainableQuery([]));
    t.mock.method(MistakeItem, 'create', async (doc: any) => doc);
    t.mock.method(ConversationThread, 'findOne', () => createChainableQuery(null));

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'test-user-123456'
      },
      body: JSON.stringify({
        message: 'Hello, I want to practice speaking today.',
        history: [],
        mode: 'chat',
        language: 'en'
      })
    });

    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.equal(body.success, true);
    assert.equal(saveCount, 1);
    assert.deepEqual(body.data.userProgress, {
      xp: 135,
      cefrLevel: 'B1',
      streakDays: 3,
      speakingMinutes: 15,
      lastActiveDate: today
    });
  });
});

test('POST /api/vocab returns updated progress when adding a new word and omits progress for duplicates', async (t) => {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const fakeEnrollment: any = {
    userId: 'test-user-123456',
    language: 'en',
    cefrLevel: 'A2',
    xp: 50,
    streakDays: 1,
    lastActiveDate: yesterday,
    completedLessons: [],
    speakingMinutes: 3,
    wordsLearned: 4,
    accuracyScore: 85,
    save: async () => fakeEnrollment
  };

  let existingWord: any = null;
  const enrollmentMock = t.mock.method(Enrollment, 'findOneAndUpdate', async () => fakeEnrollment);
  t.mock.method(VocabItem, 'findOne', async () => existingWord);
  t.mock.method(VocabItem, 'create', async (doc: any) => {
    existingWord = { _id: 'vocab-1', ...doc };
    return existingWord;
  });

  await withServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/vocab`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'test-user-123456'
      },
      body: JSON.stringify({
        language: 'en',
        word: 'ephemeral',
        definition: 'lasting for a very short time',
        cefrLevel: 'B2'
      })
    });

    assert.equal(createRes.status, 200);
    const createBody: any = await createRes.json();
    assert.equal(createBody.success, true);
    assert.equal(createBody.item.word, 'ephemeral');
    assert.ok(createBody.progress);
    assert.equal(createBody.progress.wordsLearned, 5);
    assert.equal(createBody.progress.streakDays, 2);
    assert.equal(createBody.progress.lastActiveDate, today);
    assert.equal(enrollmentMock.mock.callCount(), 1);

    // Duplicate word should remain backward-compatible and not touch Enrollment.
    const dupRes = await fetch(`${baseUrl}/api/vocab`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'test-user-123456'
      },
      body: JSON.stringify({
        language: 'en',
        word: 'ephemeral',
        definition: 'lasting for a very short time',
        cefrLevel: 'B2'
      })
    });

    assert.equal(dupRes.status, 200);
    const dupBody: any = await dupRes.json();
    assert.equal(dupBody.success, true);
    assert.equal(dupBody.item._id, 'vocab-1');
    assert.equal(dupBody.progress, undefined);
    assert.equal(enrollmentMock.mock.callCount(), 1);
  });
});

test('PATCH /api/vocab/:id/mastery updates mastery level without touching Enrollment', async (t) => {
  const enrollmentMock = t.mock.method(Enrollment, 'findOneAndUpdate', async () => {
    throw new Error('Enrollment should not be queried on mastery toggle');
  });
  t.mock.method(VocabItem, 'findOneAndUpdate', async () => ({
    _id: 'vocab-1',
    word: 'ephemeral',
    masteryLevel: 'reviewing'
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/vocab/vocab-1/mastery`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'test-user-123456'
      },
      body: JSON.stringify({ masteryLevel: 'reviewing' })
    });

    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.item.masteryLevel, 'reviewing');
    assert.equal(enrollmentMock.mock.callCount(), 0);
  });
});

test('Interactive views wire applyProgressUpdate/refreshProgress instead of loadInitialData', async () => {
  const clientSrc = resolve(__dirname, '../../../client/src');
  const appTsx = await readFile(resolve(clientSrc, 'App.tsx'), 'utf8');

  // Interactive views must receive applyProgressUpdate and refreshProgress, never loadInitialData.
  for (const view of ['ChatView', 'RoleplayView', 'CharactersView', 'DebatesView', 'CallView', 'VocabBankView']) {
    const blockMatch = appTsx.match(new RegExp(`<${view}[\\s\\S]*?\\/>`));
    assert.ok(blockMatch, `Expected <${view} ... /> in App.tsx`);
    assert.match(blockMatch[0], /onProgressUpdate=\{applyProgressUpdate\}/);
    assert.match(blockMatch[0], /onRefreshProgress=\{refreshProgress\}/);
    assert.doesNotMatch(blockMatch[0], /loadInitialData/);
  }

  // SettingsProfileView and handleLanguageChange must continue to use loadInitialData.
  const settingsMatch = appTsx.match(/<SettingsProfileView[\s\S]*?\/>/);
  assert.ok(settingsMatch, 'Expected <SettingsProfileView ... /> in App.tsx');
  assert.match(settingsMatch[0], /onRefreshProgress=\{loadInitialData\}/);
  assert.match(appTsx, /await loadInitialData\(code\)/);

  // VocabBankView.handleUpdateMastery must not trigger a progress reload.
  const vocabTsx = await readFile(resolve(clientSrc, 'components/VocabBankView.tsx'), 'utf8');
  const masteryFn = vocabTsx.match(/const handleUpdateMastery = async[\s\S]*?^\s{2}\};/m);
  assert.ok(masteryFn, 'Expected handleUpdateMastery in VocabBankView.tsx');
  assert.doesNotMatch(masteryFn[0], /onRefreshProgress|onProgressUpdate/);
});
