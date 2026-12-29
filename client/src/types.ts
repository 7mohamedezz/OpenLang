export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface ILanguageVariant {
  code: string; // BCP-47: 'en-US'
  label: string;
  description?: string;
}

export interface ILanguage {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  variants: ILanguageVariant[];
  defaultVariant: string;
  cefrAvailable: CEFR[];
}

export interface INativeLanguage {
  code: string;
  name: string;
  nativeName?: string;
}

export type Translations = Record<string, string>;

export interface IVocabEntry {
  id: string;
  term: string;
  translations?: Translations;
  definition?: string;
  example?: string;
  exampleTranslations?: Translations;
  audioUrl?: string;
  tags?: string[];
}

export interface IGrammarPoint {
  id: string;
  title: string;
  explanation: string;
  examples: { target: string; translations?: Translations }[];
  commonMistakes?: string[];
}

export interface ISpeechWordMatch {
  word: string;
  matched: boolean;
}

export interface ISpeechFeedback {
  correct: boolean;
  score: number;
  matchedCount: number;
  totalCount: number;
  transcript: string;
  words: ISpeechWordMatch[];
}

export type IExercise =
  | { id: string; type: 'multiple-choice'; prompt: string; options: string[]; answerIndex: number; explanation: string }
  | { id: string; type: 'fill-blank'; prompt: string; answers: string[]; explanation: string }
  | { id: string; type: 'translate'; prompt: string; answers: string[]; direction: 'to-target' | 'to-native'; explanation: string }
  | { id: string; type: 'order-words'; prompt: string; tokens: string[]; answer: string; explanation: string }
  | { id: string; type: 'match'; prompt: string; pairs: { left: string; right: string }[] }
  | { id: string; type: 'listen-type'; audioText: string; answers: string[]; explanation: string }
  | { id: string; type: 'speak'; targetText: string; translations?: Translations };

export interface IEnrollment {
  userId: string;
  language: string;
  cefrLevel: CEFR;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  completedLessons: string[];
  speakingMinutes: number;
  wordsLearned: number;
  accuracyScore: number;
}

export interface ILesson {
  id: string;
  level: CEFR;
  unit: number;
  order: number;
  title: string;
  description: string;
  objective: string;
  xpReward: number;
  contentStatus?: 'draft' | 'authored' | 'reviewed';
  review?: { reviewer: string; reviewedAt: string; notes: string };
  // Derived by the API from grammar[]/vocabulary[] when the lesson authors the rich form.
  grammarFocus: string;
  keyVocabulary: string[];
  grammar?: IGrammarPoint[];
  vocabulary?: IVocabEntry[];
  exercises?: IExercise[];
  scenario?: { prompt: string; starter: string; questions: string[] };
  isCompleted?: boolean;
  isCurrent?: boolean;
  isAvailable?: boolean;
}

export interface IUnit {
  id: string;
  unitNumber: number;
  title: string;
  theme: string;
  lessons: ILesson[];
}

export interface ICEFRLevel {
  level: CEFR;
  name: string;
  badge: string;
  summary: string;
  targetCompetencies: string[];
  color: string;
  units: IUnit[];
}

export interface IRoleplayScenario {
  id: string;
  title: string;
  icon: string;
  category: 'Everyday' | 'Travel' | 'Professional' | 'Social' | 'Emergency';
  difficulty: 'A1-A2' | 'A2-B1' | 'B1-B2' | 'B2-C1' | 'C1-C2';
  description: string;
  partnerRole: string;
  userRole: string;
  initialMessage: string;
  goals: string[];
}

export interface ICharacter {
  id: string;
  name: string;
  avatar: string;
  tagline: string;
  era: string;
  personality: string;
  speakingStyle: string;
  initialMessage: string;
  suggestedTopics: string[];
  isCustom?: boolean;
}

export interface IDebateTopic {
  id: string;
  title: string;
  category: 'Technology' | 'Society' | 'Environment' | 'Work & Life' | 'Philosophy';
  level: 'Intermediate (B1-B2)' | 'Advanced (C1-C2)';
  proStance: string;
  conStance: string;
  initialAIOpponentMessage: string;
  suggestedPoints: string[];
}

export interface ICallContact {
  id: string;
  name: string;
  role: string;
  companyOrContext: string;
  avatar: string;
  phoneStatus: string;
  scenario: string;
  initialCallMessage: string;
}

export interface ISentenceExercise {
  id: string;
  level: CEFR;
  type: 'jumble' | 'cloze' | 'correction';
  question: string;
  jumbledWords?: string[];
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface IReviewItem {
  itemId: string;
  source?: 'lesson' | 'saved';
  strength: number;
  attempts?: number;
  correct?: number;
  lastSeenAt?: string;
  dueAt: string;
  term: string;
  definition?: string;
  translation?: string;
  translations?: Translations;
  example?: string;
  exampleTranslations?: Translations;
}

export type ThreadMode = 'chat' | 'lesson' | 'roleplay' | 'characters' | 'debates';

export interface IThreadMetadata {
  completedGoals?: number[];
  userStance?: 'pro' | 'con';
  round?: number;
}

export interface IConversationThread {
  mode: ThreadMode;
  contextId: string;
  summary?: string;
  messages: IChatMessage[];
  metadata?: IThreadMetadata;
  updatedAt?: string;
}

export interface IThreadSummary {
  mode: ThreadMode;
  contextId: string;
  messageCount: number;
  lastMessage?: string;
  metadata?: IThreadMetadata;
  updatedAt?: string;
}

export interface ILearnerMemorySummary {
  notes: { _id: string; note: string; source: 'user' | 'auto'; createdAt: string }[];
  weakReviewWords: { itemId: string; term: string; strength: number; attempts: number; correct: number }[];
  learningVocab: { word: string; definition: string; cefrLevel: string }[];
  recentMistakes: { originalText: string; correctedText: string; category: string }[];
}

export interface IVocabItem {
  _id: string;
  language: string;
  word: string;
  translation?: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  masteryLevel: 'learning' | 'reviewing' | 'mastered';
  notes?: string;
  dueAt?: string;
  strength?: number;
  isDue?: boolean;
  createdAt: string;
}

export interface IMistakeItem {
  _id: string;
  language: string;
  originalText: string;
  correctedText: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'pronunciation' | 'tense' | 'preposition';
  contextMode: string;
  resolved: boolean;
  createdAt: string;
}

export interface IFeedbackItem {
  original: string;
  corrected: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'tense' | 'preposition' | 'pronunciation';
}

export interface IChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  feedback?: IFeedbackItem[];
  isCorrect?: boolean;
  betterAlternatives?: string[];
  suggestedStarters?: string[];
  vocabularyHighlights?: { word: string; definition: string; level: string }[];
  timestamp: Date;
}

export interface ISettings {
  userId?: string;
  userName?: string;
  userAvatar?: string;
  nativeLanguage?: string;
  activeLanguage?: string;
  learningGoal?: string;
  provider: 'openai' | 'groq' | 'gemini' | 'custom' | 'builtin';
  apiKey: string;
  model: string;
  providerSettings?: Partial<Record<'openai' | 'groq' | 'gemini' | 'custom', { apiKey: string; model: string }>>;
  customEndpoint?: string;
  correctionStrictness?: 'gentle' | 'balanced' | 'strict';
  tutorPersona?: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
  temperature?: number;
  voiceSpeed: number;
  voicePitch?: number;
  voiceVariant: string;
  preferredVoiceName?: string;
  autoPlayVoice?: boolean;
  soundEffects?: boolean;
  speechInputMode: 'voice' | 'text';
  dailyGoalMinutes: number;
}

export interface IBootstrapModes {
  supported: boolean;
  scenarios: IRoleplayScenario[];
  characters: ICharacter[];
  debates: IDebateTopic[];
  callContacts: ICallContact[];
  sentenceExercises: ISentenceExercise[];
}

export interface IBootstrapResponse {
  activeLanguage: string;
  languages: ILanguage[];
  nativeLanguages: INativeLanguage[];
  settings: ISettings;
  progress: IEnrollment;
  modes: IBootstrapModes;
  dueCount: number;
  solvedExerciseIds: string[];
}
