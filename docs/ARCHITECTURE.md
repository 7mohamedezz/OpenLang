# OpenLang Architecture Plan — Multi-Language, CEFR Lessons, Progress

Status: design record. Phases 0–2 below are implemented. Sections 1–11 describe the original plan and the pre-refactor baseline (section 3) as historical context; see sections 12–17 and [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md) for current status.

## 1. Goal

One codebase that teaches any language, with English as the first course pack.

- Course content for **every language**, structured **A1 → C2**, split into **vocabulary**, **grammar**, and **exercises**.
- A user can study **any number of languages**, each with its own progress.
- Listening and speaking for every word and sentence.
- Adding a new language = adding a content folder, not editing app code.

## 2. Decisions

| Decision | Choice |
|---|---|
| User identity | Anonymous `userId` generated in `localStorage`, sent with every request. No login UI. Upgradeable to real accounts later. |
| Content source | Authored TypeScript/JSON packs committed to the repo. AI drafts offline, a human reviews, then commits. |
| Speaking | Browser Web Speech API only. Transcript comparison, no pronunciation score. |
| Adding content | A validator script must pass before content ships. |

## 3. Baseline before the multilingual refactor (historical — these files were replaced)

| Area | File | Blocker |
|---|---|---|
| Content | `server/src/data/roadmapData.ts` | Single `ENGLISH_ROADMAP` export. Lessons are conversation scenarios — no vocab translations, no grammar explanation, no exercises. |
| Content | `server/src/data/learningModesData.ts` | English-only scenarios, characters, debates, sentence exercises. |
| Progress | `server/src/models/UserProgress.ts` | One document per user: one `cefrLevel`, one flat `completedLessons`. Cannot hold two languages. |
| Vocab | `server/src/models/VocabItem.ts` | No `language` field. |
| Mistakes | `server/src/models/MistakeItem.ts` | No `language` field. |
| AI | `server/src/services/aiService.ts:177` | Prompt hardcodes "AI English tutor". |
| Speech | `client/src/services/speech.ts` | `en-US`/`en-GB`/… only; `getVoices()` filters `startsWith('en')`. |
| UI copy | `Navbar.tsx:65`, `RoadmapView.tsx:44`, `ChatView.tsx:226,441` | "English" in labels and placeholders. |
| Demo data | `server/src/routes/api.ts:29-38` | New users are seeded with XP 120, streak 3, one completed lesson. Must be removed. |
| Exercise XP | `client/src/App.tsx:113-120` | `handleExerciseCompleted` only bumps local state; never persisted. |

## 4. Target layout

```
server/src/
  content/
    languages.ts               # registry: all supported languages
    types.ts                   # Course, Level, Unit, Lesson, Exercise interfaces
    validate.ts                # content validator (run in CI)
    english/
      course.ts                # assembles the level files
      a1.ts  a2.ts  b1.ts  b2.ts  c1.ts  c2.ts
    _template/                 # copy this folder to add a language
  models/
    User.ts                    # NEW: profile + settings (replaces Settings)
    Enrollment.ts              # NEW: replaces UserProgress
    ItemProgress.ts            # NEW: per-vocab/grammar SRS state
    VocabItem.ts               # + language
    MistakeItem.ts             # + language
  services/
    prompts.ts                 # NEW: all AI prompts, language-aware
    aiService.ts               # unchanged except imports prompts
  routes/
    api.ts                     # split by resource, language in the path
client/src/
  services/speech.ts           # locale-driven, no hardcoded 'en'
  components/lesson/           # NEW: LessonView + exercise components
```

Content is **not** stored in MongoDB. It is versioned in git, reviewable in a PR, works offline, and needs no seeding.

## 5. Data model

### 5.1 Language registry

```ts
// server/src/content/languages.ts
export interface Language {
  code: string;          // BCP-47 primary tag: 'en'
  name: string;          // 'English'
  nativeName: string;    // 'English' / 'Español' / 'العربية'
  dir: 'ltr' | 'rtl';
  variants: {            // replaces the old English-only "accent" list
    code: string;        // BCP-47: 'en-US'
    label: string;       // 'American English'
  }[];
  defaultVariant: string;
  cefrAvailable: CEFR[]; // which levels have content yet
}

export const LANGUAGES: Language[] = [/* English first */];
export const getLanguage = (code: string) => LANGUAGES.find(l => l.code === code);
```

### 5.2 Course content

```ts
// server/src/content/types.ts
export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabEntry {
  id: string;            // 'en-a1-u1-l1-v1'
  term: string;          // target language
  translation: string;   // native language
  definition: string;    // simple definition in the target language
  example: string;       // example sentence in the target language
  exampleTranslation: string;
  audioUrl?: string;     // optional pre-generated clip; TTS otherwise
  tags?: string[];       // 'food', 'travel', 'irregular-verb'
}

export interface GrammarPoint {
  id: string;
  title: string;         // 'Present simple'
  explanation: string;   // in the learner's native language
  examples: { target: string; translation: string }[];
  commonMistakes?: string[];
}

export type Exercise =
  | { id: string; type: 'multiple-choice'; prompt: string; options: string[];
      answerIndex: number; explanation: string }
  | { id: string; type: 'fill-blank'; prompt: string; answers: string[];
      explanation: string }
  | { id: string; type: 'translate'; prompt: string; answers: string[];
      direction: 'to-target' | 'to-native'; explanation: string }
  | { id: string; type: 'order-words'; prompt: string; tokens: string[];
      answer: string; explanation: string }
  | { id: string; type: 'match'; pairs: { left: string; right: string }[] }
  | { id: string; type: 'listen-type'; audioText: string; answers: string[]; explanation: string }
  | { id: string; type: 'speak'; targetText: string; translation: string };

export interface Lesson {
  id: string;            // 'en-a1-u1-l1' — globally unique
  level: CEFR;
  unit: number;
  order: number;
  title: string;
  objective: string;
  grammar: GrammarPoint[];
  vocabulary: VocabEntry[];
  exercises: Exercise[];
  scenario?: {           // optional bridge into the existing chat/roleplay mode
    prompt: string;
    starter: string;
    questions: string[];
  };
}

export interface Unit { id: string; number: number; title: string; theme: string; lessons: Lesson[]; }

export interface Level {
  level: CEFR;
  name: string;
  summary: string;
  targetCompetencies: string[];
  units: Unit[];
}

export interface Course {
  language: string;      // 'en'
  levels: Level[];
}
```

Rules:

- **Every ID is prefixed with the language code.** Prevents collisions when a user studies two courses.
- Content is written in the learner's **native language** for explanations, and the **target language** for terms and examples.
- A level file is a plain array; `course.ts` just concatenates them. Small files, small diffs.

### 5.3 Progress

```
User          (userId)              profile, nativeLanguage, activeLanguage, AI/voice settings
Enrollment    (userId, language)    cefrLevel, xp, streak, lastActiveDate, completedLessons[]
ItemProgress  (userId, language, kind, itemId)   kind: 'vocab' | 'grammar' | 'exercise'
```

```ts
// Enrollment — unique compound index { userId: 1, language: 1 }
{
  userId: string;
  language: string;              // 'en'
  cefrLevel: CEFR;
  xp: number;
  streakDays: number;
  lastActiveDate: string;        // YYYY-MM-DD
  completedLessons: { lessonId: string; score: number; completedAt: Date }[];
  speakingMinutes: number;
  wordsLearned: number;
  accuracyScore: number;
}
```

```ts
// ItemProgress — unique compound index { userId, language, kind, itemId }
{
  userId: string;
  language: string;
  kind: 'vocab' | 'grammar' | 'exercise';
  itemId: string;
  strength: number;              // 0..1
  dueAt: Date;                   // next review
  attempts: number;
  correct: number;
  lastSeenAt: Date;
}
```

SRS: SM-2 lite. Correct → interval × 2.5 (min 1 day); wrong → interval resets to 10 minutes and `strength` drops. Review queue = `ItemProgress` where `dueAt <= now`, ordered by `dueAt`.

`UserProgress.ts` and `Settings.ts` are replaced by `User.ts`. A one-time migration script copies existing documents; nothing is lost.

### 5.4 API

Language is a path segment so it can never be forgotten:

```
GET  /api/languages
GET  /api/courses/:lang                          levels → units → lesson summaries
GET  /api/courses/:lang/lessons/:lessonId        full lesson
GET  /api/progress/:lang                         enrollment
POST /api/progress/:lang/complete-lesson         { lessonId, score } → xp, level-up
POST /api/progress/:lang/attempt                 { kind, itemId, correct } → srs state
GET  /api/progress/:lang/review                  due items
GET  /api/vocab?lang=en
POST /api/vocab                                  body includes language
GET  /api/mistakes?lang=en
GET  /api/user        /  POST /api/user          profile + settings
POST /api/chat                                   body includes language
```

`userId` comes from the `x-user-id` header. Server generates nothing; client generates and stores it. A middleware rejects requests without it so "default_user" can never come back.

Level-up rule stays as it is today: when every lesson of the current level is completed, advance one level. It now runs per enrollment.

## 6. Speech

```ts
// client/src/services/speech.ts
setLanguage(languageCode: string, variant?: string): void
getAvailableVoices(): SpeechSynthesisVoice[]   // filtered by languageCode
startListening(onResult, ...)                  // recognition.lang = variant
speak(text, ...)                               // voice matched by variant, then language
```

- The hardcoded `US | UK | AU | CA | IN` accent union is deleted. Accents become `Language.variants`.
- `Settings.voiceAccent` → `Settings.voiceVariant` (a BCP-47 string). Migration maps the five old values to `en-US`, `en-GB`, etc.
- RTL: components read `dir` from the registry and set it on the content container.

Exercise behavior:

- `listen-type`: `speak(audioText)` then compare the typed answer.
- `speak`: `startListening()` → normalize → compare to `targetText`. Show the target and the transcript side by side; no score, just match/near-miss. `shortcut: transcript match is not pronunciation scoring; upgrade to Azure Pronunciation Assessment when scoring is required.`

Answer checking is one shared pure function so every exercise type behaves the same:

```ts
// normalize: trim, collapse whitespace, lowercase, strip trailing punctuation
export function checkAnswer(input: string, answers: string[]): boolean
```

## 7. AI prompts

Move prompt construction out of `aiService.ts` into `server/src/services/prompts.ts`:

```ts
buildTutorPrompt({
  targetLanguage,      // 'English' — used in "You are a world-class AI {target} tutor"
  nativeLanguage,      // 'Spanish' — explanations in this language
  level, mode, lessonContext, persona, strictness, responseLength
}): string
```

`aiService.ts` keeps provider transport, JSON parsing, and normalization. No behavior change for English.

## 8. Content authoring workflow

1. Copy `server/src/content/_template/` → `server/src/content/<language>/`.
2. Add the language to `languages.ts` with its variants.
3. Author level files. Start with **A1, Unit 1, Lesson 1** as the reference pack: 10 vocab entries, 1 grammar point, 8 exercises covering all types.
4. Run `npm run validate:content` in `server/`.
5. Bulk-fill remaining levels with an offline AI script (`scripts/draft-lessons.ts`), then review the diff. Generated content is committed only after review — never generated at runtime.

Validator rules (`server/src/content/validate.ts`, ~40 lines):

- IDs unique across the whole course and prefixed with the language code.
- `lesson.level` matches the file it lives in; unit numbers sequential.
- `answerIndex` within `options.length`.
- `fill-blank` prompt contains at least one `___`.
- `answers` non-empty for every text-answer exercise; `order-words` tokens produce `answer`.
- Every vocab entry has `term`, `translation`, `definition`, `example`.
- Every grammar point has at least one example.
- No lesson with zero exercises.

## 9. Migration phases

Each phase leaves the app working.

**Phase 0 — foundation (no UI change, English behaves exactly as today)**
1. Add `content/languages.ts`, `content/types.ts`, `content/validate.ts`.
2. Move `roadmapData.ts` → `content/english/`, split into `a1.ts`…`c2.ts`. Keep the existing `ILesson` fields inside `scenario` so `ChatView` keeps working.
3. Add `language` to `VocabItem`, `MistakeItem`; add `User`, `Enrollment`, `ItemProgress`; write the migration script.
4. Add `x-user-id` middleware; client generates and stores the id; remove `default_user` and the seeded demo progress.
5. Routes take `:lang`; `getOrCreateProgress(userId)` becomes `getOrCreateEnrollment(userId, lang)`.
6. `speech.ts` becomes locale-driven; settings gain `voiceVariant`.
7. Extract prompts to `prompts.ts` with `targetLanguage` / `nativeLanguage`.

**Phase 1 — lessons and exercises**
8. `GET /courses/:lang/lessons/:lessonId`, lesson UI, exercise renderer, shared `checkAnswer`.
9. `POST /progress/:lang/attempt` persists exercise XP and `ItemProgress`.

**Phase 2 — vocabulary**
10. Vocab bank filters by language; add/review flows; SRS review queue; "due today" counter.

**Phase 3 — listening and speaking**
11. `listen-type` and `speak` exercises; audio playback on every vocab entry; optional `audioUrl` generation script.

**Phase 4 — proof and accounts (deferred)**
12. Keep the product English-only until the English course has sufficient reviewed content. A second language is deliberately out of the current scope.
13. Real accounts if needed: replace `x-user-id` with a session; models already key on `userId`, so nothing else changes.

## 10. Testing

No test framework is installed today. Add **`node:test` + `tsx`** (already a dev dependency) — no new runtime dependency.

Worth testing, all pure functions:

- `checkAnswer` normalization (case, punctuation, extra spaces, accepted alternatives).
- `validate.ts` against a deliberately broken fixture.
- SRS scheduling (`nextInterval`, `dueAt`).
- Level-up transition per enrollment.
- `buildTutorPrompt` contains the target and native language.

## 11. Risks and open items

| Risk | Mitigation |
|---|---|
| Content volume (~2000 items for a full A1–C2 course) | Build one reference pack, draft the rest with a script, review. Do not block Phase 0–3 on it. |
| `translate` answers are fuzzy | Accept an array of answers; normalize aggressively. Mark the exercise as "close enough" rather than failing on articles. |
| Existing user data | Migration script before switching models. Keep the old collections until the migration is verified. |
| RTL layout | Registry carries `dir`; use CSS logical properties from Phase 0 so Arabic does not need a redesign later. |
| `x-user-id` is spoofable | Acceptable for anonymous local use. Real auth is Phase 4; do not store secrets against this id. |
| Native language of explanations | Content packs are authored for one native language. If learners need multiple native languages, add a `translations` map per entry later — the `translation` field is the single place that changes. |

## 12. Phase 0 status

Implemented:

- `server/src/content/` — `languages.ts`, `types.ts`, `validate.ts`, `english/a1..c2.ts`, `index.ts`.
- `npm run validate:content` and `npm test` in `server/`.
- `Enrollment` and `ItemProgress` models; `language` on `VocabItem` and `MistakeItem`.
- `x-user-id` middleware; the browser generates a stable anonymous id.
- Language-scoped routes: `/courses/:lang`, `/progress/:lang/*`, `/modes/:lang`, plus `?language=` on vocab and mistakes.
- Locale-driven `speechService` (`setLanguage(code, variant)`); settings store `voiceVariant` and `activeLanguage`.
- `services/prompts.ts` builds every tutor prompt from the target and native language.
- Reference lesson `en-a1-u1-l1` with 5 vocabulary entries, 1 grammar point and 6 exercises.

Deviations from the plan above, and why:

| Planned | Built | Reason |
|---|---|---|
| `User` model replacing `Settings` | Kept `Settings` | Profile and settings were already one document; renaming added churn with no functional gain. |
| `completedLessons: { lessonId, score, completedAt }[]` | `string[]` | Nothing consumes lesson scores yet; they arrive with the Phase 1 lesson engine. |
| Migration script | Not written | The only existing `userId` is `default_user`, which no browser sends any more, so there is nothing to claim. Add one when real accounts exist. |
| `VocabEntry.translation: string` | `translations: Record<code, string>` | One pack must serve learners with different native languages. |
| `ItemProgress` + SRS in Phase 2 | Landed in Phase 0 | The exercise XP bug needed a persisted attempt endpoint, and that endpoint needs the model. |

Still open at Phase 0 close (superseded by sections 13–17):

- Only `en-a1-u1-l1` has rich content; the other 15 lessons still use the legacy `grammarFocus`/`keyVocabulary`/`scenario` shape and have no exercises.
- The product is intentionally English-only for now; the registry remains language-ready without adding another course.

## 13. Phase 1 status

The lesson engine exists.

- `server/src/services/grading.ts` — one answer checker for every exercise type. Answers are normalized (case, punctuation, spacing, typographic quotes) but accents and hyphens are kept. `order-words` compares the rebuilt sentence, `match` needs every pair exactly once, `speak` is self-assessed.
- `POST /api/courses/:lang/lessons/:lessonId/exercises/:exerciseId/check` — the server owns the answer key, so the client cannot drift from the content pack. It grades, records the `ItemProgress` row and awards XP through the same helper as `/progress/:lang/attempt`.
- `client/src/components/LessonView.tsx` — Vocabulary → Grammar → Practice → Finish. Steps are derived from the lesson, so a legacy lesson with no `vocabulary[]`/`grammar[]`/`exercises[]` shows a single Finish step with a "practise with the tutor" call to action instead of an empty screen.
- Vocabulary and grammar examples carry a listen button; `speak` exercises use speech recognition to show what the browser heard.
- `App.tsx` opens lessons on their own `lesson` tab; "Practise with tutor" hands the lesson to `ChatView`.

## 14. Phase 2 status

The vocabulary review loop is now wired to the SRS state created in Phase 0.

- `POST /progress/:lang/review/add` adds a lesson vocabulary item to the queue without resetting an existing schedule.
- `GET /progress/:lang/review` returns due vocabulary items, their definitions/translations/examples, and `dueCount`.
- `ReviewView` reveals one card at a time and records `Again`/`Good` through the existing attempt endpoint. Vocabulary reviews update SRS but do not award exercise XP.
- Lesson vocabulary cards now expose `+ add to review`; the navbar shows the due count.

The two rough edges are also fixed:

- Learning modes moved from the global `server/src/data/learningModesData.ts` into `content/english/modes.ts` and are now attached to `Course.modes`. Future packs own their own modes; unsupported packs hide those tabs instead of showing blank pages.
- Native-language settings options now come from `/api/languages`; the client no longer owns a duplicate hardcoded list.

Deliberately not built yet: additional audio assets and pronunciation scoring (out of scope — the browser Web Speech API has none).

## 15. English content standard

The English course currently contains **6 CEFR levels × 3 units × 15 lessons = 270 lessons**. Every level uses the same minimum structure:

- a practical unit theme and fifteen distinct lesson outcomes;
- a grammar point with explanation and examples;
- four or more target vocabulary items with definitions and example usage;
- at least three exercises, including an objective check and a production task;
- a scenario that feeds the tutor practice flow.

The content validator enforces the minimum unit, lesson, vocabulary, and exercise structure. English remains the only shipped course; adding another course is not part of the current work.

## 16. Progression and editorial controls

- Course responses include `isAvailable` for each lesson. Lessons, units, and levels are intentionally open for exploration, review, and placement.
- `complete-lesson` accepts any lesson in the course; completion remains idempotent so revisiting a lesson cannot award its XP twice.
- The roadmap shows progress per unit, displays lesson numbers, and uses the same lesson order as the content validator.
- A1 and B2 use explicit domain units plus level-specific extension grammar and vocabulary, so their 15-lesson units progress from instruction to listening, production, correction, opinion, and review instead of repeating one exercise shape.

## 17. Product roadmap delivery status

See [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md) for staged product goals and [`CONTENT_CONTRIBUTING.md`](CONTENT_CONTRIBUTING.md) for the authoring and review checklist.

- Course entries carry `contentStatus`: generated/legacy expansion defaults to `draft`; written but unreviewed content is `authored`; only `reviewed` lessons can be started from the roadmap.
- Reviewed lessons require reviewer name, review date, and notes. This is an editorial record, not evidence of learning efficacy.
- All 45 A1 English lessons across 3 units are authored and `reviewed`, and are playable from the roadmap.
- The 225 A2–C2 English lesson entries remain `draft` scaffolding and are disabled in the roadmap until reviewed.
- Learner research and contributor community work require real participants and maintainers; they cannot be completed by repository changes alone.
