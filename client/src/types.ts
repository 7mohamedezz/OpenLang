export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface IUserProgress {
  userId: string;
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
  title: string;
  description: string;
  objective: string;
  xpReward: number;
  grammarFocus: string;
  keyVocabulary: string[];
  initialScenarioPrompt: string;
  suggestedStarter: string;
  questions: string[];
  isCompleted?: boolean;
  isCurrent?: boolean;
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

export interface IVocabItem {
  _id: string;
  word: string;
  translation?: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  masteryLevel: 'learning' | 'reviewing' | 'mastered';
  notes?: string;
  createdAt: string;
}

export interface IMistakeItem {
  _id: string;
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
  voiceAccent: 'US' | 'UK' | 'AU' | 'CA' | 'IN';
  preferredVoiceName?: string;
  autoPlayVoice?: boolean;
  soundEffects?: boolean;
  speechInputMode: 'voice' | 'text';
  dailyGoalMinutes: number;
}

export interface IUserProfile {
  userId: string;
  name: string;
  avatar: string;
  nativeLanguage: string;
  learningGoal: string;
  cefrLevel: CEFR;
  dailyGoalMinutes: number;
  xp: number;
  streakDays: number;
  speakingMinutes: number;
  wordsLearned: number;
  accuracyScore: number;
  completedLessonsCount: number;
}
