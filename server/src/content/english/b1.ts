import { Level } from '../types';

export const B1: Level = {
  level: 'B1',
  name: 'Intermediate',
  badge: 'Conversationalist',
  color: '#3b82f6', // Blue
  summary: 'Express opinions, handle unexpected travel situations, and converse freely about career and aspirations.',
  targetCompetencies: [
    'Discuss dreams, ambitions, and future career plans',
    'Deal with problems (delayed flights, incorrect hotel reservations)',
    'Give advice and recommendations on books, tech, and movies',
    'Use modal verbs (should, must, might) and conditional sentences (If I were you...)'
  ],
  units: [
    {
      id: 'en-b1-u1',
      unitNumber: 1,
      title: 'Careers & Ambitions',
      theme: 'Professional Growth',
      lessons: [
        {
          id: 'en-b1-u1-l1',
          level: 'B1',
          unit: 1,
          order: 1,
          title: 'The Job Interview: Strengths & Experience',
          description: 'Present your background, skill set, and why you are a great fit for a role.',
          objective: 'Answer standard interview questions clearly and concisely.',
          xpReward: 65,
          grammarFocus: 'Present Perfect vs Past Simple ("I have worked for 3 years...")',
          keyVocabulary: ['Experience', 'Strength', 'Challenge', 'Collaborate', 'Achieve', 'Opportunity'],
          scenario: {
            prompt: 'You are interviewing for an international project coordinator position. The interviewer greets you.',
            starter: 'Thank you for having me. I have spent the last three years managing digital products and team workflows.',
            questions: ['Can you tell me about a challenge you solved at work?', 'Why are you interested in this position?']
          }
        },
        {
          id: 'en-b1-u1-l2',
          level: 'B1',
          unit: 1,
          order: 2,
          title: 'Work-Life Balance & Remote Work',
          description: 'Debate the pros and cons of working from home versus office environments.',
          objective: 'State advantages and disadvantages using contrasting connectors (however, although, on the other hand).',
          xpReward: 70,
          grammarFocus: 'Conjunctions of contrast & conditionals',
          keyVocabulary: ['Productivity', 'Commute', 'Burnout', 'Flexibility', 'Team cohesion'],
          scenario: {
            prompt: 'Discuss team policy on hybrid work with your manager.',
            starter: 'In my opinion, hybrid work offers the best of both worlds because it eliminates commute stress while preserving face-to-face brainstorming.',
            questions: ['Do you feel more focused working at home or in an office?', 'How do you prevent burnout?']
          }
        }
      ]
    },
    {
      id: 'en-b1-u2',
      unitNumber: 2,
      title: 'Resolving Travel Conflicts',
      theme: 'Crisis Handling',
      lessons: [
        {
          id: 'en-b1-u2-l1',
          level: 'B1',
          unit: 2,
          order: 1,
          title: 'Missed Connection & Lost Baggage',
          description: 'Negotiate with airline staff when your luggage is lost or flight is canceled.',
          objective: 'Stay polite yet firm while seeking compensation or replacement hotel vouchers.',
          xpReward: 75,
          grammarFocus: 'Polite insistence with modals (would you mind, I was wondering if you could...)',
          keyVocabulary: ['Compensation', 'Delay', 'Luggage tag', 'Voucher', 'Rebook', 'Connecting flight'],
          scenario: {
            prompt: 'Your luggage did not appear on the baggage carousel at JFK airport after a transatlantic flight.',
            starter: 'Hello, I have waited at carousel 4 for an hour, but my checked suitcase has not arrived. Here is my claim tag.',
            questions: ['Could you describe your bag?', 'What contact number and address should we deliver it to?']
          }
        }
      ]
    }
  ]
};
