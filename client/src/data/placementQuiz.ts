import { CEFR, IEnrollment, ISettings } from '../types';

export type PlacementLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type PlacementQuestion =
  | {
      id: string;
      level: PlacementLevel;
      type: 'multiple-choice';
      skill: string;
      prompt: string;
      options: string[];
      answerIndex: number;
    }
  | {
      id: string;
      level: PlacementLevel;
      type: 'fill-blank';
      skill: string;
      prompt: string;
      placeholder: string;
      acceptedAnswers: string[];
    };

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // A1 — Foundations
  {
    id: 'pq-a1-1',
    level: 'A1',
    type: 'multiple-choice',
    skill: 'Basic verbs',
    prompt: 'My sister ___ a teacher in Cairo.',
    options: ['am', 'is', 'are', 'be'],
    answerIndex: 1
  },
  {
    id: 'pq-a1-2',
    level: 'A1',
    type: 'fill-blank',
    skill: 'Everyday questions',
    prompt: 'Complete the question: "___ do you live?"',
    placeholder: 'Type one word...',
    acceptedAnswers: ['where']
  },

  // A2 — Elementary
  {
    id: 'pq-a2-1',
    level: 'A2',
    type: 'multiple-choice',
    skill: 'Past simple',
    prompt: 'We ___ to the museum last Saturday because it was raining.',
    options: ['go', 'went', 'gone', 'going'],
    answerIndex: 1
  },
  {
    id: 'pq-a2-2',
    level: 'A2',
    type: 'fill-blank',
    skill: 'Comparatives',
    prompt: 'Complete the sentence: "The train is faster ___ the bus."',
    placeholder: 'Type one word...',
    acceptedAnswers: ['than']
  },

  // B1 — Intermediate
  {
    id: 'pq-b1-1',
    level: 'B1',
    type: 'multiple-choice',
    skill: 'Present perfect',
    prompt: 'I ___ in this neighborhood since 2021, and I really enjoy it.',
    options: ['live', 'am living', 'have lived', 'had live'],
    answerIndex: 2
  },
  {
    id: 'pq-b1-2',
    level: 'B1',
    type: 'multiple-choice',
    skill: 'Conditionals',
    prompt: 'If I ___ more free time, I would learn to play the oud.',
    options: ['have', 'had', 'will have', 'would have'],
    answerIndex: 1
  },
  {
    id: 'pq-b1-3',
    level: 'B1',
    type: 'fill-blank',
    skill: 'Prepositions',
    prompt: 'Complete the sentence: "She is looking forward ___ meeting the new team."',
    placeholder: 'Type one word...',
    acceptedAnswers: ['to']
  },

  // B2 — Upper-Intermediate
  {
    id: 'pq-b2-1',
    level: 'B2',
    type: 'multiple-choice',
    skill: 'Passive & modals',
    prompt: 'The final report ___ by Friday, or the client will delay the launch.',
    options: [
      'must submit',
      'must be submitted',
      'must have submit',
      'is submitting'
    ],
    answerIndex: 1
  },
  {
    id: 'pq-b2-2',
    level: 'B2',
    type: 'multiple-choice',
    skill: 'Discourse markers',
    prompt: '___ the tight deadline, the engineering team delivered every feature cleanly.',
    options: ['Although', 'Despite', 'However', 'Whereas'],
    answerIndex: 1
  },
  {
    id: 'pq-b2-3',
    level: 'B2',
    type: 'fill-blank',
    skill: 'Phrasal verbs',
    prompt: 'Complete the sentence: "We had to call ___ the outdoor event due to the storm."',
    placeholder: 'Type one word...',
    acceptedAnswers: ['off']
  },

  // C1 — Advanced
  {
    id: 'pq-c1-1',
    level: 'C1',
    type: 'multiple-choice',
    skill: 'Negative inversion',
    prompt: 'Seldom ___ such a thoughtful analysis of urban transit policy.',
    options: [
      'I have read',
      'have I read',
      'did I read have',
      'I read'
    ],
    answerIndex: 1
  },
  {
    id: 'pq-c1-2',
    level: 'C1',
    type: 'multiple-choice',
    skill: 'Subjunctive & precision',
    prompt: 'Had the committee reviewed the projections earlier, the shortfall ___.',
    options: [
      'would avoid',
      'could have been avoided',
      'will be avoided',
      'has been avoided'
    ],
    answerIndex: 1
  }
];

export function normalizePlacementText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"()]/g, '')
    .replace(/\s+/g, ' ');
}

export function gradePlacementAnswer(question: PlacementQuestion, rawAnswer: string | undefined): boolean {
  if (rawAnswer === undefined || rawAnswer === '') return false;
  if (question.type === 'multiple-choice') {
    return Number(rawAnswer) === question.answerIndex;
  }
  const normalized = normalizePlacementText(rawAnswer);
  if (!normalized) return false;
  return question.acceptedAnswers.some(accepted => normalizePlacementText(accepted) === normalized);
}

export interface PlacementBandScore {
  level: PlacementLevel;
  correct: number;
  total: number;
}

export interface PlacementResult {
  recommendedLevel: PlacementLevel;
  totalCorrect: number;
  totalQuestions: number;
  bands: PlacementBandScore[];
  summary: string;
}

const PLACEMENT_LEVELS: PlacementLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const LEVEL_SUMMARIES: Record<PlacementLevel, string> = {
  A1: 'Start with core sentence patterns, everyday vocabulary, and essential greetings to build a confident foundation.',
  A2: 'You have the basics down. Start at A2 to strengthen past-tense storytelling, comparisons, and daily travel scenarios.',
  B1: 'You handle everyday structures well. Start at B1 to build fluency with conditionals, workplace topics, and longer conversations.',
  B2: 'Strong command of intermediate grammar. Start at B2 to sharpen nuance, discourse markers, and spontaneous discussion.',
  C1: 'Impressive accuracy on advanced structures. Start at C1 to focus on idiomatic precision, formal rhetoric, and complex debate.'
};

export function computePlacementResult(answers: Record<string, string>): PlacementResult {
  const bands: PlacementBandScore[] = PLACEMENT_LEVELS.map(level => {
    const items = PLACEMENT_QUESTIONS.filter(q => q.level === level);
    const correct = items.filter(q => gradePlacementAnswer(q, answers[q.id])).length;
    return { level, correct, total: items.length };
  });

  const totalCorrect = bands.reduce((sum, band) => sum + band.correct, 0);
  const totalQuestions = PLACEMENT_QUESTIONS.length;

  // Determine the highest band where the learner demonstrates readiness without skipping unmastered foundations.
  let recommendedLevel: PlacementLevel = 'A1';
  const a1 = bands[0];
  const a2 = bands[1];
  const b1 = bands[2];
  const b2 = bands[3];
  const c1 = bands[4];

  if (totalCorrect >= 11 && b2.correct >= 2 && c1.correct >= 2) {
    recommendedLevel = 'C1';
  } else if (totalCorrect >= 9 && b1.correct >= 2 && b2.correct >= 2) {
    recommendedLevel = 'B2';
  } else if (totalCorrect >= 6 && a1.correct >= 1 && a2.correct >= 1 && b1.correct >= 2) {
    recommendedLevel = 'B1';
  } else if (totalCorrect >= 3 && a1.correct >= 2 && a2.correct >= 1) {
    recommendedLevel = 'A2';
  } else {
    recommendedLevel = 'A1';
  }

  return {
    recommendedLevel,
    totalCorrect,
    totalQuestions,
    bands,
    summary: LEVEL_SUMMARIES[recommendedLevel]
  };
}

export function shouldShowOnboarding(settings: ISettings | null, progress: IEnrollment | null): boolean {
  if (!settings) return false;
  if (settings.onboardingCompleted) return false;
  if (progress && progress.completedLessons.length > 0) return false;
  if (progress && progress.cefrLevel !== 'A1') return false;

  const hasSavedCustomProfile =
    (Boolean(settings.userName?.trim()) && settings.userName !== 'Alex Morgan') ||
    (Boolean(settings.nativeLanguage) && settings.nativeLanguage !== 'es') ||
    (Boolean(settings.learningGoal) && settings.learningGoal !== 'conversational_fluency') ||
    (typeof settings.dailyGoalMinutes === 'number' && settings.dailyGoalMinutes !== 15);

  if (hasSavedCustomProfile) return false;
  return true;
}

export const ALL_CEFR_LEVELS: { level: CEFR; name: string; summary: string }[] = [
  { level: 'A1', name: 'Beginner', summary: 'Greetings, numbers, everyday phrases' },
  { level: 'A2', name: 'Elementary', summary: 'Past events, travel, daily routines' },
  { level: 'B1', name: 'Intermediate', summary: 'Work, opinions, longer stories' },
  { level: 'B2', name: 'Upper-Intermediate', summary: 'Debates, nuance, spontaneous talk' },
  { level: 'C1', name: 'Advanced', summary: 'Idioms, executive & academic English' },
  { level: 'C2', name: 'Mastery', summary: 'Near-native precision & subtlety' }
];
