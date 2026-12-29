import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { apiRouter } from './api';
import { VocabItem } from '../models/VocabItem';
import { ItemProgress } from '../models/ItemProgress';
import { getCourse } from '../content';
import { savedVocabItemId } from '../services/srs';
import { getLearnerMemorySummary } from '../services/memoryService';

let mongo: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;

const USER_ID = 'test-user-unified-vocab-1234';

async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(`${baseUrl}/api${path}`, {
    ...init,
    headers: {
      'x-user-id': USER_ID,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers as Record<string, string> | undefined)
    }
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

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

test.after(async () => {
  if (server) {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
});

test.beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

test('POST /api/vocab auto-enrolls saved word into SRS review queue and mixes with lesson words sorted by dueAt', async () => {
  const course = getCourse('en')!;
  const lessonVocabId = course.levels[0].units[0].lessons[0].vocabulary![0].id;

  // Add a lesson word first so its dueAt is slightly earlier or set explicitly.
  const addLesson = await api('/progress/en/review/add', {
    method: 'POST',
    body: JSON.stringify({ itemId: lessonVocabId })
  });
  assert.equal(addLesson.status, 200);
  assert.equal(addLesson.data.added, true);

  // Create a saved word without translation or example sentence.
  const created = await api('/vocab', {
    method: 'POST',
    body: JSON.stringify({
      language: 'en',
      word: 'ephemeral',
      definition: 'lasting for a very short time',
      cefrLevel: 'B2'
    })
  });
  assert.equal(created.status, 200);
  assert.equal(created.data.item.word, 'ephemeral');
  assert.equal(created.data.item.isDue, true);

  const savedItemId = savedVocabItemId(created.data.item._id);
  assert.notEqual(savedItemId, lessonVocabId);

  // Make the saved word due earlier than the lesson word to verify dueAt sorting.
  await ItemProgress.updateOne(
    { userId: USER_ID, language: 'en', kind: 'vocab', itemId: savedItemId },
    { $set: { dueAt: new Date(Date.now() - 60_000) } }
  );

  const review = await api('/progress/en/review');
  assert.equal(review.status, 200);
  assert.equal(review.data.dueCount, 2);
  assert.equal(review.data.trackedCount, 2);
  assert.equal(review.data.items.length, 2);

  // Saved word should appear first because its dueAt is earlier.
  const first = review.data.items[0];
  assert.equal(first.itemId, savedItemId);
  assert.equal(first.source, 'saved');
  assert.equal(first.term, 'ephemeral');
  assert.equal(first.definition, 'lasting for a very short time');
  assert.equal(first.translation, undefined);
  assert.equal(first.example, undefined);

  const second = review.data.items[1];
  assert.equal(second.itemId, lessonVocabId);
  assert.equal(second.source, 'lesson');
});

test('grading a saved word updates SRS schedule, awards 0 XP, updates streak, and syncs VocabItem masteryLevel', async () => {
  const created = await api('/vocab', {
    method: 'POST',
    body: JSON.stringify({
      language: 'en',
      word: 'ubiquitous',
      definition: 'present everywhere',
      translation: 'ubicuo',
      exampleSentence: 'Smartphones are ubiquitous today.'
    })
  });
  const vocabId = created.data.item._id;
  const itemId = savedVocabItemId(vocabId);

  // 1st Good: strength 0 -> 0.4 -> masteryLevel 'reviewing', 0 XP awarded.
  const firstGood = await api('/progress/en/attempt', {
    method: 'POST',
    body: JSON.stringify({ kind: 'vocab', itemId, correct: true })
  });
  assert.equal(firstGood.status, 200);
  assert.equal(firstGood.data.xpAwarded, 0);
  assert.equal(firstGood.data.progress.xp, 0);
  assert.ok(firstGood.data.progress.streakDays >= 1);
  assert.ok(new Date(firstGood.data.item.dueAt).getTime() > Date.now() + 23 * 60 * 60 * 1000);

  let vocabDoc = await VocabItem.findById(vocabId).lean();
  assert.equal(vocabDoc?.masteryLevel, 'reviewing');

  // 2nd Good (0.64) and 3rd Good (0.784 -> 'mastered').
  await api('/progress/en/attempt', {
    method: 'POST',
    body: JSON.stringify({ kind: 'vocab', itemId, correct: true })
  });
  await api('/progress/en/attempt', {
    method: 'POST',
    body: JSON.stringify({ kind: 'vocab', itemId, correct: true })
  });
  vocabDoc = await VocabItem.findById(vocabId).lean();
  assert.equal(vocabDoc?.masteryLevel, 'mastered');

  // Again: halves strength (0.784 * 0.5 = 0.392 < 0.4 -> 'learning') and schedules ~10 min lapse.
  const beforeLapse = Date.now();
  const lapse = await api('/progress/en/attempt', {
    method: 'POST',
    body: JSON.stringify({ kind: 'vocab', itemId, correct: false })
  });
  assert.equal(lapse.status, 200);
  assert.equal(lapse.data.xpAwarded, 0);
  const lapseDeltaMin = (new Date(lapse.data.item.dueAt).getTime() - beforeLapse) / 60_000;
  assert.ok(lapseDeltaMin >= 9 && lapseDeltaMin <= 11);

  vocabDoc = await VocabItem.findById(vocabId).lean();
  assert.equal(vocabDoc?.masteryLevel, 'learning');

  // Manual mastery override still works.
  const manual = await api(`/vocab/${vocabId}/mastery`, {
    method: 'PATCH',
    body: JSON.stringify({ masteryLevel: 'mastered' })
  });
  assert.equal(manual.status, 200);
  assert.equal(manual.data.item.masteryLevel, 'mastered');
});

test('lazily enrolls pre-existing unmastered saved words but skips already-mastered words', async () => {
  await VocabItem.create([
    {
      userId: USER_ID,
      language: 'en',
      word: 'resilient',
      definition: 'able to recover quickly',
      masteryLevel: 'learning'
    },
    {
      userId: USER_ID,
      language: 'en',
      word: 'eloquent',
      definition: 'fluent and persuasive',
      masteryLevel: 'mastered'
    }
  ]);

  const review = await api('/progress/en/review');
  assert.equal(review.status, 200);
  assert.equal(review.data.dueCount, 1);
  assert.equal(review.data.items.length, 1);
  assert.equal(review.data.items[0].term, 'resilient');

  const vocabBank = await api('/vocab?language=en');
  assert.equal(vocabBank.status, 200);
  assert.equal(vocabBank.data.dueCount, 1);
});

test('DELETE /api/vocab/:id removes linked ItemProgress so no orphaned review cards remain', async () => {
  const created = await api('/vocab', {
    method: 'POST',
    body: JSON.stringify({
      language: 'en',
      word: 'serendipity',
      definition: 'finding something good without looking for it'
    })
  });
  const vocabId = created.data.item._id;

  let review = await api('/progress/en/review');
  assert.equal(review.data.dueCount, 1);

  const del = await api(`/vocab/${vocabId}`, { method: 'DELETE' });
  assert.equal(del.status, 200);

  review = await api('/progress/en/review');
  assert.equal(review.status, 200);
  assert.equal(review.data.dueCount, 0);
  assert.equal(review.data.trackedCount, 0);
  assert.equal(review.data.items.length, 0);
});

test('PATCH /api/vocab/:id/mastery returns SRS metadata when moving a mastered word back to learning', async () => {
  const mastered = await VocabItem.create({
    userId: USER_ID,
    language: 'en',
    word: 'lucid',
    definition: 'expressed clearly',
    masteryLevel: 'mastered'
  });

  const updated = await api(`/vocab/${mastered._id}/mastery`, {
    method: 'PATCH',
    body: JSON.stringify({ masteryLevel: 'learning' })
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.item.masteryLevel, 'learning');
  assert.equal(updated.data.item.isDue, true);
  assert.equal(updated.data.item.strength, 0);
  assert.ok(updated.data.item.dueAt);

  const review = await api('/progress/en/review');
  assert.equal(review.status, 200);
  assert.equal(review.data.dueCount, 1);
  assert.equal(review.data.items[0].term, 'lucid');
});

test('getLearnerMemorySummary resolves saved words and omits orphaned saved:<id> progress entries', async () => {
  const valid = await VocabItem.create({
    userId: USER_ID,
    language: 'en',
    word: 'candid',
    definition: 'truthful and straightforward',
    masteryLevel: 'learning'
  });
  const orphanId = new mongoose.Types.ObjectId().toString();

  await ItemProgress.create([
    {
      userId: USER_ID,
      language: 'en',
      kind: 'vocab',
      itemId: savedVocabItemId(String(valid._id)),
      strength: 0.1,
      dueAt: new Date(),
      attempts: 1,
      correct: 0
    },
    {
      userId: USER_ID,
      language: 'en',
      kind: 'vocab',
      itemId: savedVocabItemId(orphanId),
      strength: 0,
      dueAt: new Date(),
      attempts: 1,
      correct: 0
    }
  ]);

  const summary = await getLearnerMemorySummary(USER_ID, 'en');
  assert.equal(summary.weakReviewWords.length, 1);
  assert.equal(summary.weakReviewWords[0].term, 'candid');
});
