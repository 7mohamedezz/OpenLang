import { 
  ICEFRLevel, 
  IUserProgress, 
  IRoleplayScenario, 
  ICharacter, 
  IDebateTopic, 
  ICallContact, 
  ISentenceExercise, 
  IVocabItem, 
  IMistakeItem, 
  ISettings, 
  IUserProfile,
  CEFR,
  IFeedbackItem
} from '../types';

const API_BASE = '/api';

export async function fetchRoadmap(): Promise<{
  currentLevel: CEFR;
  xp: number;
  completedLessons: string[];
  levels: ICEFRLevel[];
}> {
  const res = await fetch(`${API_BASE}/roadmap`);
  const data = await res.json();
  return data;
}

export async function fetchProgress(): Promise<IUserProgress> {
  const res = await fetch(`${API_BASE}/progress`);
  const data = await res.json();
  return data.progress;
}

export async function completeLesson(lessonId: string, xpReward: number = 50): Promise<IUserProgress> {
  const res = await fetch(`${API_BASE}/progress/complete-lesson`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonId, xpReward })
  });
  const data = await res.json();
  return data.progress;
}

export async function setCEFRLevel(level: CEFR): Promise<CEFR> {
  const res = await fetch(`${API_BASE}/progress/set-level`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ level })
  });
  const data = await res.json();
  return data.cefrLevel;
}

export async function fetchModes(): Promise<{
  scenarios: IRoleplayScenario[];
  characters: ICharacter[];
  debates: IDebateTopic[];
  callContacts: ICallContact[];
  sentenceExercises: ISentenceExercise[];
}> {
  const res = await fetch(`${API_BASE}/modes`);
  const data = await res.json();
  return data;
}

export async function sendChatMessage(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  mode: string;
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
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to communicate with AI tutor');
  }
  return data.data;
}

export async function fetchVocab(): Promise<IVocabItem[]> {
  const res = await fetch(`${API_BASE}/vocab`);
  const data = await res.json();
  return data.items || [];
}

export async function addVocab(item: {
  word: string;
  definition: string;
  translation?: string;
  exampleSentence?: string;
  cefrLevel?: string;
}): Promise<IVocabItem> {
  const res = await fetch(`${API_BASE}/vocab`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  });
  const data = await res.json();
  return data.item;
}

export async function updateVocabMastery(id: string, masteryLevel: 'learning' | 'reviewing' | 'mastered'): Promise<IVocabItem> {
  const res = await fetch(`${API_BASE}/vocab/${id}/mastery`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ masteryLevel })
  });
  const data = await res.json();
  return data.item;
}

export async function deleteVocab(id: string): Promise<void> {
  await fetch(`${API_BASE}/vocab/${id}`, { method: 'DELETE' });
}

export async function fetchMistakes(): Promise<IMistakeItem[]> {
  const res = await fetch(`${API_BASE}/mistakes`);
  const data = await res.json();
  return data.mistakes || [];
}

export async function resolveMistake(id: string): Promise<IMistakeItem> {
  const res = await fetch(`${API_BASE}/mistakes/${id}/resolve`, {
    method: 'PATCH'
  });
  const data = await res.json();
  return data.mistake;
}

export async function fetchSettings(): Promise<ISettings> {
  const res = await fetch(`${API_BASE}/settings`);
  const data = await res.json();
  return data.settings;
}

export async function saveSettings(settings: Partial<ISettings>): Promise<ISettings> {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  });
  const data = await res.json();
  return data.settings;
}

export async function testAIConnection(params: {
  provider: string;
  apiKey?: string;
  model?: string;
  customEndpoint?: string;
}): Promise<{ success: boolean; latencyMs: number; message: string; modelUsed: string }> {
  const res = await fetch(`${API_BASE}/settings/test-connection`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const data = await res.json();
  return data;
}

export async function fetchProviderModels(params: {
  provider: string;
  apiKey?: string;
  customEndpoint?: string;
}): Promise<string[]> {
  const res = await fetch(`${API_BASE}/settings/models`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch models');
  return data.models;
}

export async function fetchProfile(): Promise<IUserProfile> {
  const res = await fetch(`${API_BASE}/profile`);
  const data = await res.json();
  return data.profile;
}

export async function saveProfile(profile: Partial<IUserProfile>): Promise<any> {
  const res = await fetch(`${API_BASE}/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile)
  });
  const data = await res.json();
  return data;
}

export async function exportUserData(): Promise<any> {
  const res = await fetch(`${API_BASE}/data/export`);
  return await res.json();
}

export async function resetUserData(): Promise<any> {
  const res = await fetch(`${API_BASE}/data/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return await res.json();
}
