export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const CEFR_LEVELS: CEFR[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// Native-language translations are keyed by language code ('es', 'fr', 'ar'...)
// so one content pack can serve learners with different native languages.
export type Translations = Record<string, string>;

export interface VocabEntry {
  id: string;
  term: string;
  translations?: Translations;
  definition?: string;
  example?: string;
  exampleTranslations?: Translations;
  audioUrl?: string;
  tags?: string[];
}

export interface GrammarPoint {
  id: string;
  title: string;
  explanation: string;
  examples: { target: string; translations?: Translations }[];
  commonMistakes?: string[];
}

export type Exercise =
  | { id: string; type: 'multiple-choice'; prompt: string; options: string[]; answerIndex: number; explanation: string }
  | { id: string; type: 'fill-blank'; prompt: string; answers: string[]; explanation: string }
  | { id: string; type: 'translate'; prompt: string; answers: string[]; direction: 'to-target' | 'to-native'; explanation: string }
  | { id: string; type: 'order-words'; prompt: string; tokens: string[]; answer: string; explanation: string }
  | { id: string; type: 'match'; prompt: string; pairs: { left: string; right: string }[] }
  | { id: string; type: 'listen-type'; audioText: string; answers: string[]; explanation: string }
  | { id: string; type: 'speak'; targetText: string; translations?: Translations };

export interface Lesson {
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
  // Legacy summary fields used by the roadmap cards and the chat bridge.
  // New content should author grammar[] and vocabulary[] instead; the API derives
  // these two fields from them when they are missing.
  grammarFocus?: string;
  keyVocabulary?: string[];
  grammar?: GrammarPoint[];
  vocabulary?: VocabEntry[];
  exercises?: Exercise[];
  scenario?: {
    prompt: string;
    starter: string;
    questions: string[];
  };
}

export interface Unit {
  id: string;
  unitNumber: number;
  title: string;
  theme: string;
  lessons: Lesson[];
}

export interface Level {
  level: CEFR;
  name: string;
  badge: string;
  summary: string;
  targetCompetencies: string[];
  color: string;
  units: Unit[];
}

export interface Course {
  language: string;
  levels: Level[];
  // Optional: roleplay, characters, debates, call and the sentence lab are authored
  // per language. A pack without them simply hides those tabs.
  modes?: LearningModes;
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

export interface LearningModes {
  scenarios: IRoleplayScenario[];
  characters: ICharacter[];
  debates: IDebateTopic[];
  callContacts: ICallContact[];
  sentenceExercises: ISentenceExercise[];
}
