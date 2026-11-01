import { Level } from '../types';

export const C1: Level = {
  level: 'C1',
  name: 'Advanced',
  badge: 'Strategist & Scholar',
  color: '#ec4899', // Pink
  summary: 'Express ideas fluently and spontaneously without searching for words. Master idiom, metaphor, and persuasion.',
  targetCompetencies: [
    'Formulate ideas with precision and relate contributions skillfully to those of other speakers',
    'Navigate subtle subtext, humor, sarcasm, and idiomatic vernacular',
    'Negotiate high-stakes contracts, acquisitions, and strategic partnerships',
    'Use cleft sentences, nuanced subjunctive forms, and high-register rhetoric'
  ],
  units: [
    {
      id: 'en-c1-u1',
      unitNumber: 1,
      title: 'Executive Diplomacy & Strategic Negotiations',
      theme: 'High-Level Influence',
      lessons: [
        {
          id: 'en-c1-u1-l1',
          level: 'C1',
          unit: 1,
          order: 1,
          title: 'High-Stakes Merger & Compromise',
          description: 'Lead a boardroom dialogue reconciling two conflicting company cultures.',
          objective: 'De-escalate friction and forge consensus using diplomatic hedging.',
          xpReward: 110,
          grammarFocus: 'Hedging & qualifying statements (It is conceivable that, Under no circumstances would we...)',
          keyVocabulary: ['Consensus', 'Equitable', 'Caveat', 'Synergy', 'Fiduciary', 'Impasse', 'Prerequisite'],
          scenario: {
            prompt: 'You represent the board of an acquired boutique software studio negotiating autonomy with a conglomerate.',
            starter: 'While we wholeheartedly acknowledge the parent firm’s governance protocols, preserving our core engineering autonomy remains an indispensable prerequisite.',
            questions: ['Where are you willing to compromise on brand identity?', 'How do you plan to align engineering incentives?']
          }
        },
        {
          id: 'en-c1-u1-l2',
          level: 'C1',
          unit: 1,
          order: 2,
          title: 'Art of Rhetoric & Socratic Disputation',
          description: 'Challenge preconceived axioms gracefully using targeted counter-questions.',
          objective: 'Expose logical fallacies politely without antagonizing the counterparty.',
          xpReward: 120,
          grammarFocus: 'Subjunctive mood and complex hypothetical constructs',
          keyVocabulary: ['Premise', 'Fallacy', 'Axiomatic', 'Nuance', 'Counter-intuitive', 'Dialectic', 'Substantiate'],
          scenario: {
            prompt: 'Engage in a philosophical dialogue with a debate judge on whether technological progress inherently implies moral progress.',
            starter: 'Were we to equate computational advancement with moral enlightenment, we would be overlooking glaring historical instances where technical prowess amplified societal harm.',
            questions: ['Can moral frameworks evolve at the same pace as computational models?', 'What constitutes genuine civilizational progress?']
          }
        }
      ]
    }
  ]
};
