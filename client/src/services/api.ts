import {
  ICEFRLevel,
  IEnrollment,
  ILanguage,
  INativeLanguage,
  ILesson,
  IRoleplayScenario,
  ICharacter,
  IDebateTopic,
  ICallContact,
  ISentenceExercise,
  IVocabItem,
  IMistakeItem,
  IReviewItem,
  ISettings,
  CEFR,
  IFeedbackItem
} from '../types';

const API_BASE = '/api';
const USER_ID_KEY = 'openlang.userId';

// Anonymous identity: stable per browser, sent on every request. Upgrade to real
// accounts later by replacing this with a session token.
function getUserId(): string {
  if (typeof window === 'undefined') return 'server-side-user';
  const existing = window.localStorage.getItem(USER_ID_KEY);
  if (existing) return existing;

  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  const id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  window.localStorage.setItem(USER_ID_KEY, id);
  return id;
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'x-user-id': getUserId(),
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers as Record<string, string> | undefined)
    }
  });
}

async function readJson<T>(res: Response, fallback: string): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || fallback);
  return data as T;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message.trim() : '';
  if (!message) return fallback;
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Could not reach the local server. Check that it is running and try again.';
  }
  return message;
}

export async function fetchLanguages(): Promise<{
  languages: ILanguage[];
  nativeLanguages: INativeLanguage[];
}> {
  const res = await apiFetch('/languages');
  const data = await readJson<any>(res, 'Failed to load languages');
  return { languages: data.languages || [], nativeLanguages: data.nativeLanguages || [] };
}

export async function fetchCourse(language: string): Promise<{
  language: ILanguage;
  currentLevel: CEFR;
  xp: number;
  completedLessons: string[];
  levels: ICEFRLevel[];
}> {
  const res = await apiFetch(`/courses/${encodeURIComponent(language)}`);
  return readJson(res, 'Failed to load course');
}

export async function fetchLesson(language: string, lessonId: string): Promise<ILesson> {
  const res = await apiFetch(`/courses/${encodeURIComponent(language)}/lessons/${encodeURIComponent(lessonId)}`);
  const data = await readJson<any>(res, 'Failed to load lesson');
  return data.lesson;
}

// The server owns the answer key, so grading cannot drift from the content pack.
export async function checkExercise(params: {
  language: string;
  lessonId: string;
  exerciseId: string;
  answer: string;
}): Promise<{ correct: boolean; xpAwarded: number; explanation?: string; progress: IEnrollment }> {
  const { language, lessonId, exerciseId, answer } = params;
  const res = await apiFetch(
    `/courses/${encodeURIComponent(language)}/lessons/${encodeURIComponent(lessonId)}/exercises/${encodeURIComponent(exerciseId)}/check`,
    { method: 'POST', body: JSON.stringify({ answer }) }
  );
  return readJson(res, 'Failed to check answer');
}

export async function fetchProgress(language: string): Promise<IEnrollment> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}`);
  const data = await readJson<any>(res, 'Failed to load progress');
  return data.progress;
}

export async function completeLesson(language: string, lessonId: string): Promise<IEnrollment> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/complete-lesson`, {
    method: 'POST',
    body: JSON.stringify({ lessonId })
  });
  const data = await readJson<any>(res, 'Failed to save lesson progress');
  return data.progress;
}

export async function setCEFRLevel(language: string, level: CEFR): Promise<CEFR> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/set-level`, {
    method: 'POST',
    body: JSON.stringify({ level })
  });
  const data = await readJson<any>(res, 'Failed to set level');
  return data.cefrLevel;
}

export async function recordAttempt(params: {
  language: string;
  kind: 'vocab' | 'grammar' | 'exercise';
  itemId: string;
  correct: boolean;
}): Promise<{ xpAwarded: number; progress: IEnrollment }> {
  const { language, ...body } = params;
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/attempt`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
  return readJson(res, 'Failed to record attempt');
}

export async function fetchSolvedItems(language: string, kind: 'vocab' | 'grammar' | 'exercise'): Promise<string[]> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/items/${kind}`);
  const data = await readJson<any>(res, 'Failed to load solved items');
  return (data.items || []).map((item: { itemId: string }) => item.itemId);
}

export async function fetchModes(language: string): Promise<{
  supported: boolean;
  scenarios: IRoleplayScenario[];
  characters: ICharacter[];
  debates: IDebateTopic[];
  callContacts: ICallContact[];
  sentenceExercises: ISentenceExercise[];
}> {
  const res = await apiFetch(`/modes/${encodeURIComponent(language)}`);
  const data = await readJson<any>(res, 'Failed to load learning modes');
  return data;
}

// Vocabulary review queue, driven by the SRS schedule the server keeps per item.
export async function fetchReview(language: string, limit = 20): Promise<{
  dueCount: number;
  items: IReviewItem[];
}> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/review?limit=${limit}`);
  const data = await readJson<any>(res, 'Failed to load review queue');
  return { dueCount: data.dueCount || 0, items: data.items || [] };
}

export async function addToReview(language: string, itemId: string): Promise<boolean> {
  const res = await apiFetch(`/progress/${encodeURIComponent(language)}/review/add`, {
    method: 'POST',
    body: JSON.stringify({ itemId })
  });
  const data = await readJson<any>(res, 'Failed to add the word to review');
  return Boolean(data.added);
}

export async function sendChatMessage(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  mode: string;
  language?: string;
  contextId?: string;
  lessonContext?: string;
}): Promise<{
  reply: string;
  feedback: IFeedbackItem[];
  betterAlternatives: string[];
  suggestedStarters: string[];
  vocabularyHighlights: { word: string; definition: string; level: string }[];
  userProgress: { xp: number; cefrLevel: CEFR; streakDays: number };
}> {
  const res = await apiFetch('/chat', {
    method: 'POST',
    body: JSON.stringify(params)
  });
  const data = await readJson<any>(res, 'Failed to communicate with AI tutor');
  return data.data;
}

export async function fetchVocab(language: string): Promise<IVocabItem[]> {
  const res = await apiFetch(`/vocab?language=${encodeURIComponent(language)}`);
  const data = await readJson<any>(res, 'Failed to load vocabulary');
  return data.items || [];
}

export async function addVocab(item: {
  language: string;
  word: string;
  definition: string;
  translation?: string;
  exampleSentence?: string;
  cefrLevel?: string;
}): Promise<IVocabItem> {
  const res = await apiFetch('/vocab', {
    method: 'POST',
    body: JSON.stringify(item)
  });
  const data = await readJson<any>(res, 'Failed to save word');
  return data.item;
}

export async function updateVocabMastery(id: string, masteryLevel: 'learning' | 'reviewing' | 'mastered'): Promise<IVocabItem> {
  const res = await apiFetch(`/vocab/${id}/mastery`, {
    method: 'PATCH',
    body: JSON.stringify({ masteryLevel })
  });
  const data = await readJson<any>(res, 'Failed to update word');
  return data.item;
}

export async function deleteVocab(id: string): Promise<void> {
  const res = await apiFetch(`/vocab/${id}`, { method: 'DELETE' });
  await readJson(res, 'Failed to delete word');
}

export async function fetchMistakes(language: string): Promise<IMistakeItem[]> {
  const res = await apiFetch(`/mistakes?language=${encodeURIComponent(language)}`);
  const data = await readJson<any>(res, 'Failed to load mistakes');
  return data.mistakes || [];
}

export async function resolveMistake(id: string): Promise<IMistakeItem> {
  const res = await apiFetch(`/mistakes/${id}/resolve`, { method: 'PATCH' });
  const data = await readJson<any>(res, 'Failed to update mistake');
  return data.mistake;
}

export async function fetchSettings(): Promise<ISettings> {
  const res = await apiFetch('/settings');
  const data = await readJson<any>(res, 'Failed to load settings');
  return data.settings;
}

export async function saveSettings(settings: Partial<ISettings>): Promise<ISettings> {
  const res = await apiFetch('/settings', {
    method: 'POST',
    body: JSON.stringify(settings)
  });
  const data = await readJson<any>(res, 'Failed to save settings');
  return data.settings;
}

export async function testAIConnection(params: {
  provider: string;
  apiKey?: string;
  model?: string;
  customEndpoint?: string;
}): Promise<{ success: boolean; latencyMs: number; message: string; modelUsed: string }> {
  const res = await apiFetch('/settings/test-connection', {
    method: 'POST',
    body: JSON.stringify(params)
  });
  return readJson(res, 'Connection test failed');
}

export async function fetchProviderModels(params: {
  provider: string;
  apiKey?: string;
  customEndpoint?: string;
}): Promise<string[]> {
  const res = await apiFetch('/settings/models', {
    method: 'POST',
    body: JSON.stringify(params)
  });
  const data = await readJson<any>(res, 'Failed to fetch models');
  return data.models;
}

export async function exportUserData(): Promise<any> {
  const res = await apiFetch('/data/export');
  return readJson(res, 'Failed to export data');
}

export async function resetUserData(): Promise<any> {
  const res = await apiFetch('/data/reset', { method: 'POST' });
  return readJson(res, 'Failed to reset data');
}
