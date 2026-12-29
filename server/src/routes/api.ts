import { Router, Request, Response, NextFunction } from 'express';
import { Enrollment, IEnrollment } from '../models/Enrollment';
import { ItemProgress } from '../models/ItemProgress';
import { VocabItem } from '../models/VocabItem';
import { MistakeItem } from '../models/MistakeItem';
import { Settings } from '../models/Settings';
import { ConversationThread, ThreadMode } from '../models/ConversationThread';
import { LearnerMemory } from '../models/LearnerMemory';
import { CustomCharacter } from '../models/CustomCharacter';
import { findLesson, getCourse, lessonIdsForLevel, listCourses, nextLevel } from '../content';
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  NATIVE_LANGUAGES,
  getLanguage,
  getNativeLanguageName,
  normalizeNativeLanguage,
  Language
} from '../content/languages';
import { CEFR_LEVELS, Course, LearningModes, Lesson, VocabEntry } from '../content/types';
import { compactConversationSummary, filterChatModels, generateAITutorResponse, testAIConnection } from '../services/aiService';
import { formatMemoryForPrompt, getLearnerMemorySummary } from '../services/memoryService';
<<<<<<< HEAD
import { newSrsState, scheduleReview } from '../services/srs';
import { evaluateSpeech, gradeExercise } from '../services/grading';
=======
import {
  masteryLevelForStrength,
  newSrsState,
  parseSavedVocabItemId,
  SAVED_VOCAB_PREFIX,
  savedVocabItemId,
  scheduleReview
} from '../services/srs';
import { gradeExercise } from '../services/grading';
>>>>>>> pr-2

export const apiRouter = Router();

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const ATTEMPT_XP = 25;
const CHAT_XP = 15;
const ITEM_KINDS = ['vocab', 'grammar', 'exercise'] as const;

// Wraps async handlers so one failed request cannot take down the process.
function handle(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await fn(req, res);
    } catch (error: any) {
      console.error('[API]', error);
      if (!res.headersSent) res.status(500).json({ error: error.message || 'Internal server error' });
    }
  };
}

// Every learner gets an anonymous id from the browser. Reject anything that is not one.
function requireUserId(req: Request, res: Response, next: NextFunction): void {
  const userId = req.header('x-user-id');
  if (!userId || !USER_ID_PATTERN.test(userId)) {
    res.status(400).json({ error: 'A valid x-user-id header is required.' });
    return;
  }
  res.locals.userId = userId;
  next();
}

function loadCourse(req: Request, res: Response): Course | null {
  const course = getCourse(String(req.params.lang));
  if (!course) {
    res.status(404).json({ error: `Unknown language "${req.params.lang}".` });
    return null;
  }
  return course;
}

async function getOrCreateEnrollment(userId: string, language: string): Promise<IEnrollment> {
  try {
    const enrollment = await Enrollment.findOneAndUpdate(
      { userId, language },
      { $setOnInsert: { userId, language } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (!enrollment) throw new Error('Could not create enrollment');
    return enrollment;
  } catch (error: any) {
    // Two parallel first requests can race the upsert; the unique index settles it.
    if (error?.code === 11000) {
      const existing = await Enrollment.findOne({ userId, language });
      if (existing) return existing;
    }
    throw error;
  }
}

function touchStreak(enrollment: IEnrollment): void {
  const today = new Date().toISOString().split('T')[0];
  if (enrollment.lastActiveDate === today) return;
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  enrollment.streakDays = enrollment.lastActiveDate === yesterday ? enrollment.streakDays + 1 : 1;
  enrollment.lastActiveDate = today;
}

function toLessonSummary(lesson: Lesson, enrollment: IEnrollment) {
  const isCompleted = enrollment.completedLessons.includes(lesson.id);
  return {
    ...lesson,
    grammarFocus: lesson.grammarFocus ?? lesson.grammar?.[0]?.title ?? '',
    keyVocabulary: lesson.keyVocabulary ?? lesson.vocabulary?.map(entry => entry.term) ?? [],
    isCompleted,
    isCurrent: !isCompleted && enrollment.cefrLevel === lesson.level,
    isAvailable: true
  };
}

// Every vocabulary entry in a course, so a review row can be shown without a lesson lookup.
function vocabularyIndex(course: Course): Map<string, VocabEntry> {
  const index = new Map<string, VocabEntry>();
  for (const level of course.levels) {
    for (const unit of level.units) {
      for (const lesson of unit.lessons) {
        for (const entry of lesson.vocabulary ?? []) index.set(entry.id, entry);
      }
    }
  }
  return index;
}

const LEGACY_VARIANTS: Record<string, string> = {
  US: 'en-US',
  UK: 'en-GB',
  AU: 'en-AU',
  CA: 'en-CA',
  IN: 'en-IN'
};

function resolveVariant(value: string | undefined, language: Language): string {
  const candidate = value && LEGACY_VARIANTS[value] ? LEGACY_VARIANTS[value] : value;
  return language.variants.some(variant => variant.code === candidate) ? candidate! : language.defaultVariant;
}

async function getOrCreateSettings(userId: string) {
  let settings = await Settings.findOne({ userId });
  if (!settings) {
    settings = await Settings.create({
      userId,
      nativeLanguage: 'es',
      activeLanguage: DEFAULT_LANGUAGE,
      voiceVariant: getLanguage(DEFAULT_LANGUAGE)!.defaultVariant,
      apiKey: '',
      providerSettings: {
        groq: {
          apiKey: '',
          model: 'llama-3.3-70b-versatile'
        }
      }
    });
  }
  return settings;
}

function normalizeSettings(settings: any) {
  const activeLanguage = getLanguage(settings.activeLanguage)?.code ?? DEFAULT_LANGUAGE;
  const language = getLanguage(activeLanguage)!;
  return {
    ...settings,
    nativeLanguage: normalizeNativeLanguage(settings.nativeLanguage),
    activeLanguage,
    voiceVariant: resolveVariant(settings.voiceVariant, language)
  };
}

const SETTINGS_FIELDS = [
  'userName', 'userAvatar', 'nativeLanguage', 'activeLanguage', 'learningGoal',
  'provider', 'apiKey', 'model', 'providerSettings', 'customEndpoint',
  'correctionStrictness', 'tutorPersona', 'responseLength', 'temperature',
  'voiceSpeed', 'voicePitch', 'voiceVariant', 'preferredVoiceName',
  'autoPlayVoice', 'soundEffects', 'speechInputMode', 'dailyGoalMinutes'
] as const;

export function resolveBootstrapLanguage(
  langOverride?: string,
  storedLanguage?: string,
  availableLanguages: Language[] = LANGUAGES
): string {
  for (const candidate of [langOverride, storedLanguage, availableLanguages[0]?.code, DEFAULT_LANGUAGE]) {
    if (candidate && availableLanguages.some(language => language.code === candidate)) {
      return candidate;
    }
  }
  return DEFAULT_LANGUAGE;
}

function buildModesPayload(course: Course | undefined) {
  const modes = course?.modes ?? emptyModes();
  return {
    supported: Boolean(course?.modes),
    scenarios: modes.scenarios,
    characters: modes.characters,
    debates: modes.debates,
    callContacts: modes.callContacts,
    sentenceExercises: modes.sentenceExercises
  };
}

// ---------------------------------------------------------------------------
// Public metadata
// ---------------------------------------------------------------------------

apiRouter.get('/languages', (_req: Request, res: Response): void => {
  res.json({ success: true, languages: LANGUAGES, nativeLanguages: NATIVE_LANGUAGES });
});

apiRouter.use(requireUserId);

// ---------------------------------------------------------------------------
// Bootstrap (single round-trip session initialization)
// ---------------------------------------------------------------------------

apiRouter.get('/bootstrap', handle(async (req, res) => {
  const userId = res.locals.userId as string;
  const langQuery = typeof req.query.lang === 'string' ? req.query.lang : undefined;
  const settingsDoc = await getOrCreateSettings(userId);
  const settings = normalizeSettings(settingsDoc.toObject());
  const activeLanguage = resolveBootstrapLanguage(langQuery, settings.activeLanguage, LANGUAGES);
  const course = getCourse(activeLanguage);

  await ensureSavedVocabEnrolled(userId, activeLanguage);
  await pruneOrphanedSavedProgress(userId, activeLanguage);

  const [progress, dueCount, solvedItems] = await Promise.all([
    getOrCreateEnrollment(userId, activeLanguage),
    ItemProgress.countDocuments({
      userId,
      language: activeLanguage,
      kind: 'vocab',
      dueAt: { $lte: new Date() }
    }),
    ItemProgress.find({
      userId,
      language: activeLanguage,
      kind: 'exercise',
      correct: { $gt: 0 }
    }).select('itemId').lean()
  ]);

  res.json({
    success: true,
    activeLanguage,
    languages: LANGUAGES,
    nativeLanguages: NATIVE_LANGUAGES,
    settings,
    progress,
    modes: buildModesPayload(course),
    dueCount,
    solvedExerciseIds: solvedItems.map(item => item.itemId)
  });
}));

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

apiRouter.get('/courses/:lang', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const userId = res.locals.userId as string;
  const enrollment = await getOrCreateEnrollment(userId, course.language);

  res.json({
    success: true,
    language: getLanguage(course.language),
    currentLevel: enrollment.cefrLevel,
    xp: enrollment.xp,
    completedLessons: enrollment.completedLessons,
    levels: course.levels.map(level => ({
      ...level,
      units: level.units.map(unit => ({
        ...unit,
        lessons: unit.lessons.map(lesson => toLessonSummary(lesson, enrollment))
      }))
    }))
  });
}));

apiRouter.get('/courses/:lang/lessons/:lessonId', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const lesson = findLesson(course, String(req.params.lessonId));
  if (!lesson) {
    res.status(404).json({ error: 'Unknown lesson for this language.' });
    return;
  }
  const enrollment = await getOrCreateEnrollment(res.locals.userId as string, course.language);
  res.json({
    success: true,
    language: getLanguage(course.language),
    lesson: toLessonSummary(lesson, enrollment)
  });
}));

// ---------------------------------------------------------------------------
// Progress (one enrollment per learner per language)
// ---------------------------------------------------------------------------

apiRouter.get('/progress/:lang', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const enrollment = await getOrCreateEnrollment(res.locals.userId as string, course.language);
  res.json({ success: true, progress: enrollment });
}));

apiRouter.post('/progress/:lang/complete-lesson', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const { lessonId } = req.body ?? {};
  if (typeof lessonId !== 'string') {
    res.status(400).json({ error: 'lessonId is required.' });
    return;
  }

  const lesson = findLesson(course, lessonId);
  if (!lesson) {
    res.status(400).json({ error: 'Unknown lessonId for this language.' });
    return;
  }

  const enrollment = await getOrCreateEnrollment(res.locals.userId as string, course.language);
  if (!enrollment.completedLessons.includes(lessonId)) {
    enrollment.completedLessons.push(lessonId);
    enrollment.xp += lesson.xpReward;

    // Upgrade only once every lesson of the current level is done.
    const levelLessonIds = lessonIdsForLevel(course, enrollment.cefrLevel);
    const completedInLevel = enrollment.completedLessons.filter(id => levelLessonIds.includes(id)).length;
    if (levelLessonIds.length > 0 && completedInLevel >= levelLessonIds.length) {
      const upcoming = nextLevel(enrollment.cefrLevel);
      if (upcoming) enrollment.cefrLevel = upcoming;
    }
  }
  touchStreak(enrollment);
  await enrollment.save();
  res.json({ success: true, progress: enrollment });
}));

apiRouter.post('/progress/:lang/set-level', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const { level } = req.body ?? {};
  if (!CEFR_LEVELS.includes(level)) {
    res.status(400).json({ error: 'Invalid CEFR level.' });
    return;
  }
  const enrollment = await getOrCreateEnrollment(res.locals.userId as string, course.language);
  enrollment.cefrLevel = level;
  touchStreak(enrollment);
  await enrollment.save();
  res.json({ success: true, cefrLevel: enrollment.cefrLevel, progress: enrollment });
}));

// Shared by the generic attempt endpoint and the lesson exercise grader.
async function recordItemResult(
  userId: string,
  language: string,
  kind: (typeof ITEM_KINDS)[number],
  itemId: string,
  correct: boolean
) {
  const previous = await ItemProgress.findOne({ userId, language, kind, itemId });
  const base = previous ?? newSrsState();
  const scheduled = scheduleReview(
    { strength: base.strength, dueAt: base.dueAt, attempts: base.attempts, correct: base.correct },
    correct
  );

  const item = await ItemProgress.findOneAndUpdate(
    { userId, language, kind, itemId },
    { $set: { ...scheduled, lastSeenAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Keep saved vocabulary bank mastery in sync with SRS memory strength.
  const savedVocabId = kind === 'vocab' ? parseSavedVocabItemId(itemId) : null;
  if (savedVocabId) {
    await VocabItem.updateOne(
      { _id: savedVocabId, userId, language },
      { $set: { masteryLevel: masteryLevelForStrength(scheduled.strength) } }
    );
  }

  // Award XP the first time an item is answered correctly, so it cannot be farmed.
  // Vocabulary reviews are self-graded, so only exercises pay out.
  const xpAwarded = correct && kind === 'exercise' && base.correct === 0 ? ATTEMPT_XP : 0;
  const enrollment = await getOrCreateEnrollment(userId, language);
  if (xpAwarded > 0) enrollment.xp += xpAwarded;
  touchStreak(enrollment);
  await enrollment.save();

  return { xpAwarded, item, enrollment };
}

// Records one exercise, vocab or grammar attempt and keeps its review schedule.
apiRouter.post('/progress/:lang/attempt', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const { kind, itemId, correct } = req.body ?? {};

  if (!ITEM_KINDS.includes(kind)) {
    res.status(400).json({ error: 'kind must be vocab, grammar or exercise.' });
    return;
  }
  if (typeof itemId !== 'string' || !itemId.trim()) {
    res.status(400).json({ error: 'itemId is required.' });
    return;
  }
  if (typeof correct !== 'boolean') {
    res.status(400).json({ error: 'correct must be a boolean.' });
    return;
  }

  const result = await recordItemResult(res.locals.userId as string, course.language, kind, itemId, correct);
  res.json({ success: true, xpAwarded: result.xpAwarded, item: result.item, progress: result.enrollment });
}));

apiRouter.get('/progress/:lang/items/:kind', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;
  const kind = String(req.params.kind);
  if (!ITEM_KINDS.includes(kind as (typeof ITEM_KINDS)[number])) {
    res.status(400).json({ error: 'kind must be vocab, grammar or exercise.' });
    return;
  }

  const items = await ItemProgress.find({
    userId: res.locals.userId as string,
    language: course.language,
    kind,
    correct: { $gt: 0 }
  }).select('itemId correct attempts lastSeenAt').lean();

  res.json({ success: true, items });
}));

// Grades one lesson exercise server-side so the client cannot drift from the answer key.
apiRouter.post('/courses/:lang/lessons/:lessonId/exercises/:exerciseId/check', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;

  const lesson = findLesson(course, String(req.params.lessonId));
  if (!lesson) {
    res.status(404).json({ error: 'Unknown lesson for this language.' });
    return;
  }
  const exercise = lesson.exercises?.find(item => item.id === req.params.exerciseId);
  if (!exercise) {
    res.status(404).json({ error: 'Unknown exercise for this lesson.' });
    return;
  }

  const { answer } = req.body ?? {};
  if (typeof answer !== 'string') {
    res.status(400).json({ error: 'answer must be a string.' });
    return;
  }

  const speechFeedback = exercise.type === 'speak'
    ? evaluateSpeech(exercise.targetText, answer)
    : undefined;
  const correct = speechFeedback ? speechFeedback.correct : gradeExercise(exercise, answer);
  const result = await recordItemResult(
    res.locals.userId as string,
    course.language,
    'exercise',
    exercise.id,
    correct
  );

  res.json({
    success: true,
    correct,
    xpAwarded: result.xpAwarded,
    explanation: 'explanation' in exercise ? exercise.explanation : undefined,
    speechFeedback,
    progress: result.enrollment
  });
}));

// ---------------------------------------------------------------------------
// Vocabulary review (SRS queue)
// ---------------------------------------------------------------------------

async function enrollSavedVocabItem(userId: string, language: string, vocabId: string) {
  const itemId = savedVocabItemId(vocabId);
  const initial = newSrsState();
  return ItemProgress.findOneAndUpdate(
    { userId, language, kind: 'vocab', itemId },
    {
      $setOnInsert: {
        userId,
        language,
        kind: 'vocab',
        itemId,
        ...initial,
        lastSeenAt: initial.dueAt
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).select('dueAt strength').lean();
}

// Lazily enrolls any pre-existing unmastered saved words that do not yet have an SRS schedule.
async function ensureSavedVocabEnrolled(userId: string, language: string): Promise<void> {
  const unmastered = await VocabItem.find({
    userId,
    language,
    masteryLevel: { $ne: 'mastered' }
  }).select('_id').lean();
  if (unmastered.length === 0) return;

  const itemIds = unmastered.map(doc => savedVocabItemId(String(doc._id)));
  const existing = await ItemProgress.find({
    userId,
    language,
    kind: 'vocab',
    itemId: { $in: itemIds }
  }).select('itemId').lean();
  const existingSet = new Set(existing.map(doc => doc.itemId));
  const missing = itemIds.filter(id => !existingSet.has(id));
  if (missing.length === 0) return;

  const initial = newSrsState();
  await ItemProgress.bulkWrite(
    missing.map(itemId => ({
      updateOne: {
        filter: { userId, language, kind: 'vocab', itemId },
        update: {
          $setOnInsert: {
            userId,
            language,
            kind: 'vocab',
            itemId,
            ...initial,
            lastSeenAt: initial.dueAt
          }
        },
        upsert: true
      }
    })),
    { ordered: false }
  );
}

// Removes orphaned saved-word SRS records whose underlying VocabItem was deleted.
async function pruneOrphanedSavedProgress(userId: string, language: string): Promise<void> {
  const savedProgress = await ItemProgress.find({
    userId,
    language,
    kind: 'vocab',
    itemId: { $regex: `^${SAVED_VOCAB_PREFIX}` }
  }).select('_id itemId').lean();
  if (savedProgress.length === 0) return;

  const parsed = savedProgress.map(doc => ({ docId: doc._id, vocabId: parseSavedVocabItemId(doc.itemId) }));
  const validVocabIds = parsed.map(entry => entry.vocabId).filter((id): id is string => Boolean(id));
  const existingVocab = validVocabIds.length > 0
    ? await VocabItem.find({ _id: { $in: validVocabIds }, userId, language }).select('_id').lean()
    : [];
  const existingVocabIds = new Set(existingVocab.map(doc => String(doc._id)));

  const orphanIds = parsed
    .filter(entry => !entry.vocabId || !existingVocabIds.has(entry.vocabId))
    .map(entry => entry.docId);
  if (orphanIds.length > 0) {
    await ItemProgress.deleteMany({ _id: { $in: orphanIds } });
  }
}

// Adds a lesson or saved word to the review queue. Already-tracked words keep their schedule.
apiRouter.post('/progress/:lang/review/add', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;

  const { itemId } = req.body ?? {};
  if (typeof itemId !== 'string' || !itemId.trim()) {
    res.status(400).json({ error: 'itemId is required.' });
    return;
  }

  const userId = res.locals.userId as string;
  const savedVocabId = parseSavedVocabItemId(itemId);
  const isKnownLessonWord = vocabularyIndex(course).has(itemId);
  const isKnownSavedWord = savedVocabId
    ? Boolean(await VocabItem.exists({ _id: savedVocabId, userId, language: course.language }))
    : false;

  if (!isKnownLessonWord && !isKnownSavedWord) {
    res.status(400).json({ error: 'Unknown vocabulary item for this language.' });
    return;
  }

  const existing = await ItemProgress.findOne({ userId, language: course.language, kind: 'vocab', itemId });
  if (existing) {
    res.json({ success: true, added: false, dueAt: existing.dueAt });
    return;
  }

  const created = await ItemProgress.create({
    userId,
    language: course.language,
    kind: 'vocab',
    itemId,
    ...newSrsState()
  });
  res.json({ success: true, added: true, dueAt: created.dueAt });
}));

apiRouter.get('/progress/:lang/review', handle(async (req, res) => {
  const course = loadCourse(req, res);
  if (!course) return;

  const userId = res.locals.userId as string;
  await ensureSavedVocabEnrolled(userId, course.language);
  await pruneOrphanedSavedProgress(userId, course.language);

  const limit = clamp(Number(req.query.limit), 1, 50, 20);
  const filter = { userId, language: course.language, kind: 'vocab', dueAt: { $lte: new Date() } };

  const [due, dueCount, trackedCount] = await Promise.all([
    ItemProgress.find(filter).sort({ dueAt: 1 }).limit(limit),
    ItemProgress.countDocuments(filter),
    ItemProgress.countDocuments({ userId, language: course.language, kind: 'vocab' })
  ]);

  const index = vocabularyIndex(course);
  const savedIds = due
    .map(item => parseSavedVocabItemId(item.itemId))
    .filter((id): id is string => Boolean(id));
  const savedVocabDocs = savedIds.length > 0
    ? await VocabItem.find({ _id: { $in: savedIds }, userId, language: course.language }).lean()
    : [];
  const savedVocabMap = new Map(savedVocabDocs.map(doc => [String(doc._id), doc]));

  const items: Array<{
    itemId: string;
    source: 'lesson' | 'saved';
    strength: number;
    attempts: number;
    correct: number;
    lastSeenAt: Date;
    dueAt: Date;
    term: string;
    definition?: string;
    translation?: string;
    translations?: VocabEntry['translations'];
    example?: string;
    exampleTranslations?: VocabEntry['exampleTranslations'];
  }> = [];

  for (const item of due) {
    const savedId = parseSavedVocabItemId(item.itemId);
    if (savedId) {
      const vocab = savedVocabMap.get(savedId);
      if (!vocab) continue;
      items.push({
        itemId: item.itemId,
        source: 'saved',
        strength: item.strength,
        attempts: item.attempts,
        correct: item.correct,
        lastSeenAt: item.lastSeenAt,
        dueAt: item.dueAt,
        term: vocab.word,
        definition: vocab.definition,
        translation: vocab.translation?.trim() || undefined,
        example: vocab.exampleSentence?.trim() || undefined
      });
      continue;
    }

    const entry = index.get(item.itemId);
    items.push({
      itemId: item.itemId,
      source: 'lesson',
      strength: item.strength,
      attempts: item.attempts,
      correct: item.correct,
      lastSeenAt: item.lastSeenAt,
      dueAt: item.dueAt,
      term: entry?.term ?? item.itemId,
      definition: entry?.definition,
      translations: entry?.translations,
      example: entry?.example,
      exampleTranslations: entry?.exampleTranslations
    });
  }

  res.json({ success: true, dueCount, trackedCount, items });
}));

// ---------------------------------------------------------------------------
// Learning modes (authored per content pack)
// ---------------------------------------------------------------------------

apiRouter.get('/modes/:lang', (req: Request, res: Response): void => {
  const course = getCourse(String(req.params.lang));
  if (!course) {
    res.status(404).json({ error: `Unknown language "${req.params.lang}".` });
    return;
  }
  const modes = course.modes ?? emptyModes();
  res.json({
    success: true,
    supported: Boolean(course.modes),
    scenarios: modes.scenarios,
    characters: modes.characters,
    debates: modes.debates,
    callContacts: modes.callContacts,
    sentenceExercises: modes.sentenceExercises
  });
});

function emptyModes(): LearningModes {
  return { scenarios: [], characters: [], debates: [], callContacts: [], sentenceExercises: [] };
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

apiRouter.post('/chat', handle(async (req, res) => {
  const {
    message,
    history = [],
    mode = 'chat',
    contextId,
    lessonContext,
    language,
    userStance
  } = req.body ?? {};

  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Message string is required.' });
    return;
  }

  const userId = res.locals.userId as string;
  const settings = await getOrCreateSettings(userId);
  const targetCode = getLanguage(language)?.code ?? getLanguage(settings.activeLanguage)?.code ?? DEFAULT_LANGUAGE;
  const target = getLanguage(targetCode)!;

  const threadContextKey = typeof contextId === 'string' && contextId.trim() ? contextId.trim() : 'free';
  const [enrollment, memorySummary, existingThread, customCharDoc] = await Promise.all([
    getOrCreateEnrollment(userId, targetCode),
    getLearnerMemorySummary(userId, targetCode),
    THREAD_MODES.includes(mode as ThreadMode)
      ? ConversationThread.findOne({ userId, language: targetCode, mode, contextId: threadContextKey }).select('summary').lean()
      : Promise.resolve(null),
    mode === 'characters' && typeof contextId === 'string' && contextId.startsWith('custom-')
      ? CustomCharacter.findOne({ _id: contextId.replace(/^custom-/, ''), userId }).lean().catch(() => null)
      : Promise.resolve(null)
  ]);
  const memoryContext = formatMemoryForPrompt(memorySummary, settings.userName);

  const aiResult = await generateAITutorResponse({
    message,
    history,
    mode,
    contextId,
    lessonContext: typeof lessonContext === 'string' ? lessonContext.slice(0, 4000) : undefined,
    modes: getCourse(targetCode)?.modes,
    userLevel: enrollment.cefrLevel,
    targetLanguage: target.name,
    nativeLanguage: getNativeLanguageName(settings.nativeLanguage),
    apiKey: settings.apiKey,
    provider: settings.provider as any,
    model: settings.model,
    customEndpoint: settings.customEndpoint,
    correctionStrictness: settings.correctionStrictness as any,
    tutorPersona: settings.tutorPersona,
    responseLength: settings.responseLength as any,
    temperature: settings.temperature,
    memoryContext,
    threadSummary: existingThread?.summary || undefined,
    userStance: userStance === 'pro' || userStance === 'con' ? userStance : undefined,
    customCharacter: customCharDoc
      ? {
          name: customCharDoc.name,
          tagline: customCharDoc.tagline,
          era: customCharDoc.era,
          personality: customCharDoc.personality,
          speakingStyle: customCharDoc.speakingStyle
        }
      : undefined
  });

  enrollment.xp += CHAT_XP;
  enrollment.speakingMinutes += 1;
  touchStreak(enrollment);

  if (aiResult.feedback?.length) {
    for (const item of aiResult.feedback) {
      await MistakeItem.create({
        userId,
        language: targetCode,
        originalText: item.original,
        correctedText: item.corrected,
        explanation: item.explanation,
        category: item.category || 'grammar',
        contextMode: mode
      });
    }
  }
  await enrollment.save();

  res.json({
    success: true,
    progress: enrollment,
    data: {
      ...aiResult,
      progress: enrollment,
      userProgress: {
        xp: enrollment.xp,
        cefrLevel: enrollment.cefrLevel,
        streakDays: enrollment.streakDays
      }
    }
  });
}));

// ---------------------------------------------------------------------------
// Vocabulary bank
// ---------------------------------------------------------------------------

function requestedLanguage(req: Request, res: Response): string | null {
  const language = String(req.query.language ?? req.body?.language ?? DEFAULT_LANGUAGE);
  if (!getCourse(language)) {
    res.status(400).json({ error: `Unknown language "${language}".` });
    return null;
  }
  return language;
}

apiRouter.get('/vocab', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const userId = res.locals.userId as string;
  await ensureSavedVocabEnrolled(userId, language);

  const items = await VocabItem.find({ userId, language }).sort({ createdAt: -1 }).lean();
  const progressDocs = items.length > 0
    ? await ItemProgress.find({
        userId,
        language,
        kind: 'vocab',
        itemId: { $in: items.map(item => savedVocabItemId(String(item._id))) }
      }).select('itemId dueAt strength').lean()
    : [];
  const progressByItemId = new Map(progressDocs.map(doc => [doc.itemId, doc]));
  const now = Date.now();

  let dueCount = 0;
  const enrichedItems = items.map(item => {
    const progress = progressByItemId.get(savedVocabItemId(String(item._id)));
    const isDue = Boolean(progress && new Date(progress.dueAt).getTime() <= now);
    if (isDue) dueCount += 1;
    return {
      ...item,
      dueAt: progress?.dueAt,
      strength: progress?.strength,
      isDue
    };
  });

  res.json({ success: true, items: enrichedItems, dueCount });
}));

apiRouter.post('/vocab', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const { word, definition, translation, exampleSentence, cefrLevel = 'A1' } = req.body ?? {};
  if (!word || !definition) {
    res.status(400).json({ error: 'Word and definition are required.' });
    return;
  }

  const userId = res.locals.userId as string;
  const existing = await VocabItem.findOne({ userId, language, word: word.trim() });
  if (existing) {
    if (existing.masteryLevel !== 'mastered') {
      await enrollSavedVocabItem(userId, language, String(existing._id));
    }
    const [enrollment, itemProgress] = await Promise.all([
      getOrCreateEnrollment(userId, language),
      ItemProgress.findOne({
        userId,
        language,
        kind: 'vocab',
        itemId: savedVocabItemId(String(existing._id))
      }).select('dueAt strength').lean()
    ]);
    res.json({
      success: true,
      item: {
        ...existing.toObject(),
        dueAt: itemProgress?.dueAt,
        strength: itemProgress?.strength,
        isDue: Boolean(itemProgress && new Date(itemProgress.dueAt).getTime() <= Date.now())
      },
      progress: enrollment
    });
    return;
  }

  const item = await VocabItem.create({
    userId,
    language,
    word: word.trim(),
    definition,
    translation,
    exampleSentence,
    cefrLevel,
    masteryLevel: 'learning'
  });

  const progress = await enrollSavedVocabItem(userId, language, String(item._id));

  const enrollment = await getOrCreateEnrollment(userId, language);
  enrollment.wordsLearned += 1;
  touchStreak(enrollment);
  await enrollment.save();
  res.json({
    success: true,
    item: {
      ...item.toObject(),
      dueAt: progress?.dueAt,
      strength: progress?.strength ?? 0,
      isDue: Boolean(progress && new Date(progress.dueAt).getTime() <= Date.now())
    },
    progress: enrollment
  });
}));

apiRouter.patch('/vocab/:id/mastery', handle(async (req, res) => {
  const { masteryLevel } = req.body ?? {};
  if (!['learning', 'reviewing', 'mastered'].includes(masteryLevel)) {
    res.status(400).json({ error: 'Invalid masteryLevel.' });
    return;
  }
  const userId = res.locals.userId as string;
  const item = await VocabItem.findOneAndUpdate(
    { _id: req.params.id, userId },
    { masteryLevel },
    { new: true }
  );
  if (!item) {
    res.status(404).json({ error: 'Word not found.' });
    return;
  }
  let itemProgress: { dueAt?: Date; strength?: number } | null = null;
  if (masteryLevel !== 'mastered') {
    itemProgress = await enrollSavedVocabItem(userId, item.language, String(item._id));
  } else {
    await ItemProgress.deleteMany({
      userId,
      language: item.language,
      kind: 'vocab',
      itemId: savedVocabItemId(String(item._id))
    });
  }
  res.json({
    success: true,
    item: {
      ...item.toObject(),
      dueAt: itemProgress?.dueAt,
      strength: itemProgress?.strength,
      isDue: Boolean(itemProgress?.dueAt && new Date(itemProgress.dueAt).getTime() <= Date.now())
    }
  });
}));

apiRouter.delete('/vocab/:id', handle(async (req, res) => {
  const userId = res.locals.userId as string;
  const deleted = await VocabItem.findOneAndDelete({ _id: req.params.id, userId });
  if (!deleted) {
    res.status(404).json({ error: 'Word not found.' });
    return;
  }
  await ItemProgress.deleteMany({
    userId,
    language: deleted.language,
    kind: 'vocab',
    itemId: savedVocabItemId(String(deleted._id))
  });
  res.json({ success: true });
}));

// ---------------------------------------------------------------------------
// Mistakes
// ---------------------------------------------------------------------------

apiRouter.get('/mistakes', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const mistakes = await MistakeItem.find({ userId: res.locals.userId as string, language }).sort({ createdAt: -1 });
  res.json({ success: true, mistakes });
}));

apiRouter.patch('/mistakes/:id/resolve', handle(async (req, res) => {
  const mistake = await MistakeItem.findOneAndUpdate(
    { _id: req.params.id, userId: res.locals.userId as string },
    { resolved: true },
    { new: true }
  );
  if (!mistake) {
    res.status(404).json({ error: 'Mistake not found.' });
    return;
  }
  res.json({ success: true, mistake });
}));

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

apiRouter.get('/settings', handle(async (req, res) => {
  const settings = await getOrCreateSettings(res.locals.userId as string);
  res.json({ success: true, settings: normalizeSettings(settings.toObject()) });
}));

apiRouter.post('/settings', handle(async (req, res) => {
  const userId = res.locals.userId as string;
  const body = req.body ?? {};
  const fieldsToUpdate: Record<string, any> = {};

  for (const field of SETTINGS_FIELDS) {
    if (body[field] !== undefined) fieldsToUpdate[field] = body[field];
  }

  if (fieldsToUpdate.nativeLanguage !== undefined) {
    fieldsToUpdate.nativeLanguage = normalizeNativeLanguage(fieldsToUpdate.nativeLanguage);
  }
  if (fieldsToUpdate.activeLanguage !== undefined) {
    fieldsToUpdate.activeLanguage = getLanguage(fieldsToUpdate.activeLanguage)?.code ?? DEFAULT_LANGUAGE;
  }
  const activeLanguage = fieldsToUpdate.activeLanguage ?? (await getOrCreateSettings(userId)).activeLanguage;
  if (fieldsToUpdate.voiceVariant !== undefined) {
    fieldsToUpdate.voiceVariant = resolveVariant(fieldsToUpdate.voiceVariant, getLanguage(activeLanguage)!);
  }
  if (fieldsToUpdate.voiceSpeed !== undefined) {
    fieldsToUpdate.voiceSpeed = clamp(Number(fieldsToUpdate.voiceSpeed), 0.6, 1.4, 1.0);
  }
  if (fieldsToUpdate.voicePitch !== undefined) {
    fieldsToUpdate.voicePitch = clamp(Number(fieldsToUpdate.voicePitch), 0.8, 1.2, 1.0);
  }
  if (fieldsToUpdate.temperature !== undefined) {
    fieldsToUpdate.temperature = clamp(Number(fieldsToUpdate.temperature), 0, 2, 0.7);
  }
  if (fieldsToUpdate.dailyGoalMinutes !== undefined) {
    fieldsToUpdate.dailyGoalMinutes = clamp(Number(fieldsToUpdate.dailyGoalMinutes), 1, 240, 15);
  }

  if (fieldsToUpdate.provider && fieldsToUpdate.provider !== 'builtin') {
    const provider = fieldsToUpdate.provider as 'openai' | 'groq' | 'gemini' | 'custom';
    const existing = await Settings.findOne({ userId }).select('providerSettings').lean();
    fieldsToUpdate.providerSettings = {
      ...(existing?.providerSettings || {}),
      ...(fieldsToUpdate.providerSettings || {}),
      [provider]: {
        apiKey: fieldsToUpdate.apiKey ?? existing?.providerSettings?.[provider]?.apiKey ?? '',
        model: fieldsToUpdate.model ?? existing?.providerSettings?.[provider]?.model ?? ''
      }
    };
  }

  const settings = await Settings.findOneAndUpdate(
    { userId },
    { $set: fieldsToUpdate },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({ success: true, settings: normalizeSettings(settings!.toObject()) });
}));

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

apiRouter.post('/settings/models', handle(async (req, res) => {
  const { provider, apiKey, customEndpoint } = req.body ?? {};
  if (!apiKey && provider !== 'custom') {
    res.status(400).json({ error: 'Enter an API key to fetch models for this provider.' });
    return;
  }
  let endpoint: string;
  const headers: Record<string, string> = {};

  if (provider === 'groq' || provider === 'openai' || provider === 'custom') {
    const base = provider === 'groq'
      ? 'https://api.groq.com/openai/v1'
      : provider === 'openai'
        ? 'https://api.openai.com/v1'
        : (customEndpoint || 'http://localhost:11434/v1').replace(/\/+$/, '');
    endpoint = `${base}/models`;
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  } else if (provider === 'gemini') {
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  } else {
    res.status(400).json({ error: 'Model discovery is not available for this provider.' });
    return;
  }

  const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    res.status(response.status).json({ error: `Provider model request failed (${response.status}): ${detail}` });
    return;
  }
  const payload = await response.json() as any;
  const rawModels: string[] = provider === 'gemini'
    ? (payload.models || [])
        .filter((item: any) => item.supportedGenerationMethods?.includes('generateContent'))
        .map((item: any) => String(item.name || '').replace(/^models\//, ''))
    : (payload.data || []).map((item: any) => String(item.id || ''));
  const models = provider === 'gemini' ? [...new Set(rawModels.filter(Boolean))].sort() : filterChatModels(provider, rawModels);
  res.json({ success: true, models });
}));

apiRouter.post('/settings/test-connection', handle(async (req, res) => {
  const { provider, apiKey, model, customEndpoint } = req.body ?? {};
  const testResult = await testAIConnection({
    provider: provider || 'builtin',
    apiKey,
    model,
    customEndpoint
  });
  res.json(testResult);
}));

// ---------------------------------------------------------------------------
// Learner memory & conversation threads
// ---------------------------------------------------------------------------

const THREAD_MODES: ThreadMode[] = ['chat', 'lesson', 'roleplay', 'characters', 'debates'];

apiRouter.get('/memory', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const userId = res.locals.userId as string;
  const [memory, threads] = await Promise.all([
    getLearnerMemorySummary(userId, language),
    ConversationThread.find({ userId, language })
      .sort({ updatedAt: -1 })
      .select('mode contextId messages metadata updatedAt')
      .lean()
  ]);
  res.json({
    success: true,
    memory,
    threads: threads.map(t => ({
      mode: t.mode,
      contextId: t.contextId,
      messageCount: t.messages?.length ?? 0,
      lastMessage: t.messages?.[t.messages.length - 1]?.content?.slice(0, 120) ?? '',
      metadata: t.metadata ?? {},
      updatedAt: t.updatedAt
    }))
  });
}));

apiRouter.post('/memory/notes', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
  if (!note) {
    res.status(400).json({ error: 'A memory note is required.' });
    return;
  }
  const created = await LearnerMemory.create({
    userId: res.locals.userId as string,
    language,
    note: note.slice(0, 240),
    source: 'user'
  });
  res.json({ success: true, item: created });
}));

apiRouter.delete('/memory/notes/:id', handle(async (req, res) => {
  const result = await LearnerMemory.deleteOne({
    _id: req.params.id,
    userId: res.locals.userId as string
  });
  if (result.deletedCount === 0) {
    res.status(404).json({ error: 'Memory note not found.' });
    return;
  }
  res.json({ success: true });
}));

apiRouter.get('/threads', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const userId = res.locals.userId as string;
  const mode = typeof req.query.mode === 'string' ? req.query.mode : undefined;
  const contextId = typeof req.query.contextId === 'string' ? req.query.contextId : undefined;

  if (mode && !THREAD_MODES.includes(mode as ThreadMode)) {
    res.status(400).json({ error: 'Invalid thread mode.' });
    return;
  }

  if (mode && contextId) {
    const thread = await ConversationThread.findOne({ userId, language, mode, contextId }).lean();
    res.json({ success: true, thread: thread ?? null });
    return;
  }

  const filter: Record<string, unknown> = { userId, language };
  if (mode) filter.mode = mode;
  const threads = await ConversationThread.find(filter)
    .sort({ updatedAt: -1 })
    .select('mode contextId messages metadata updatedAt')
    .lean();
  res.json({
    success: true,
    threads: threads.map(t => ({
      mode: t.mode,
      contextId: t.contextId,
      messageCount: t.messages?.length ?? 0,
      metadata: t.metadata ?? {},
      updatedAt: t.updatedAt
    }))
  });
}));

apiRouter.put('/threads', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const { mode, contextId = 'default', messages, metadata } = req.body ?? {};
  if (!THREAD_MODES.includes(mode)) {
    res.status(400).json({ error: 'Invalid thread mode.' });
    return;
  }
  if (!Array.isArray(messages)) {
    res.status(400).json({ error: 'messages array is required.' });
    return;
  }
  const userId = res.locals.userId as string;
  const safeContextId = String(contextId || 'default').slice(0, 128);
  let storedMessages = messages.slice(-60);

  const existing = await ConversationThread.findOne({ userId, language, mode, contextId: safeContextId })
    .select('summary')
    .lean();
  let summary = existing?.summary || '';

  // Automatically compact older turns into a rolling summary once a thread grows past 10 messages.
  const AUTO_COMPACT_THRESHOLD = 10;
  const KEEP_RECENT = 6;
  if (storedMessages.length > AUTO_COMPACT_THRESHOLD) {
    const olderMessages = storedMessages.slice(0, -KEEP_RECENT);
    const recentMessages = storedMessages.slice(-KEEP_RECENT);
    const settings = await getOrCreateSettings(userId);
    summary = await compactConversationSummary({
      existingSummary: summary,
      messages: olderMessages.map((m: any) => ({ role: m.role, content: String(m.content || '') })),
      provider: settings.provider as any,
      apiKey: settings.apiKey,
      model: settings.model,
      customEndpoint: settings.customEndpoint
    });
    storedMessages = recentMessages;
  }

  const thread = await ConversationThread.findOneAndUpdate(
    { userId, language, mode, contextId: safeContextId },
    {
      $set: {
        summary,
        messages: storedMessages,
        metadata: metadata && typeof metadata === 'object' ? metadata : {}
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, thread });
}));

apiRouter.delete('/threads', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const mode = typeof req.query.mode === 'string' ? req.query.mode : req.body?.mode;
  const contextId = typeof req.query.contextId === 'string' ? req.query.contextId : req.body?.contextId;
  const filter: Record<string, unknown> = { userId: res.locals.userId as string, language };
  if (mode && THREAD_MODES.includes(mode as ThreadMode)) filter.mode = mode;
  if (contextId) filter.contextId = String(contextId);
  await ConversationThread.deleteMany(filter);
  res.json({ success: true });
}));

// ---------------------------------------------------------------------------
// Custom characters
// ---------------------------------------------------------------------------

function toClientCharacter(doc: any) {
  return {
    id: `custom-${String(doc._id)}`,
    name: doc.name,
    tagline: doc.tagline,
    era: doc.era || 'Custom',
    avatar: doc.avatar || 'Sparkles',
    personality: doc.personality,
    speakingStyle: doc.speakingStyle,
    initialMessage: doc.initialMessage,
    suggestedTopics: Array.isArray(doc.suggestedTopics) ? doc.suggestedTopics : [],
    isCustom: true
  };
}

apiRouter.get('/characters', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const list = await CustomCharacter.find({ userId: res.locals.userId as string, language }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, characters: list.map(toClientCharacter) });
}));

apiRouter.post('/characters', handle(async (req, res) => {
  const language = requestedLanguage(req, res);
  if (!language) return;
  const { name, tagline, era, avatar, personality, speakingStyle, initialMessage, suggestedTopics } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanPersonality = typeof personality === 'string' ? personality.trim() : '';
  const cleanStyle = typeof speakingStyle === 'string' ? speakingStyle.trim() : '';
  if (!cleanName || !cleanPersonality || !cleanStyle) {
    res.status(400).json({ error: 'Name, personality, and how they respond are required.' });
    return;
  }

  const cleanTagline = typeof tagline === 'string' && tagline.trim() ? tagline.trim() : 'Custom companion';
  const cleanInitial = typeof initialMessage === 'string' && initialMessage.trim()
    ? initialMessage.trim()
    : `Hello! I'm ${cleanName}. What would you like to talk about?`;
  const topics = Array.isArray(suggestedTopics)
    ? suggestedTopics.filter((t: unknown): t is string => typeof t === 'string' && Boolean(t.trim())).map(t => t.trim()).slice(0, 4)
    : [];

  const created = await CustomCharacter.create({
    userId: res.locals.userId as string,
    language,
    name: cleanName.slice(0, 80),
    tagline: cleanTagline.slice(0, 140),
    era: typeof era === 'string' && era.trim() ? era.trim().slice(0, 60) : 'Custom',
    avatar: typeof avatar === 'string' && avatar.trim() ? avatar.trim().slice(0, 40) : 'Sparkles',
    personality: cleanPersonality.slice(0, 600),
    speakingStyle: cleanStyle.slice(0, 400),
    initialMessage: cleanInitial.slice(0, 400),
    suggestedTopics: topics
  });

  res.json({ success: true, character: toClientCharacter(created) });
}));

apiRouter.delete('/characters/:id', handle(async (req, res) => {
  const rawId = String(req.params.id || '').replace(/^custom-/, '');
  const userId = res.locals.userId as string;
  const deleted = await CustomCharacter.findOneAndDelete({ _id: rawId, userId });
  if (!deleted) {
    res.status(404).json({ error: 'Character not found.' });
    return;
  }
  await ConversationThread.deleteMany({ userId, mode: 'characters', contextId: `custom-${rawId}` });
  res.json({ success: true });
}));

// ---------------------------------------------------------------------------
// Data export and reset
// ---------------------------------------------------------------------------

apiRouter.get('/data/export', handle(async (req, res) => {
  const userId = res.locals.userId as string;
  const [enrollments, vocab, mistakes, settings, memoryNotes, conversationThreads, customCharacters] = await Promise.all([
    Enrollment.find({ userId }),
    VocabItem.find({ userId }),
    MistakeItem.find({ userId }),
    Settings.findOne({ userId }),
    LearnerMemory.find({ userId }),
    ConversationThread.find({ userId }),
    CustomCharacter.find({ userId })
  ]);

  res.json({
    exportDate: new Date().toISOString(),
    platform: 'OpenLang AI Tutor',
    userId,
    languages: listCourses().map(course => course.language),
    enrollments,
    vocabularyBank: vocab,
    mistakesLog: mistakes,
    settings,
    memoryNotes,
    conversationThreads,
    customCharacters
  });
}));

apiRouter.post('/data/reset', handle(async (req, res) => {
  const userId = res.locals.userId as string;
  await Enrollment.updateMany(
    { userId },
    { xp: 0, streakDays: 1, completedLessons: [], speakingMinutes: 0, wordsLearned: 0, accuracyScore: 0, cefrLevel: 'A1' }
  );
  await MistakeItem.deleteMany({ userId });
  await ItemProgress.deleteMany({ userId });
  await ConversationThread.deleteMany({ userId });
  res.json({ success: true, message: 'Progress reset successfully' });
}));
