import { Level } from '../types';

export const A2: Level = {
  level: 'A2',
  name: 'Elementary',
  badge: 'Explorer',
  color: '#06b6d4', // Cyan
  summary: 'Describe past events, plans, shopping experiences, and navigate local transport confidently.',
  targetCompetencies: [
    'Narrate recent weekend events in the past simple',
    'Make appointments and reschedule meetings',
    'Explain symptoms at a doctor or pharmacy',
    'Describe clothing, preferences, and make comparisons'
  ],
  units: [
    {
      id: 'en-a2-u1',
      unitNumber: 1,
      title: 'Memories & Past Experiences',
      theme: 'Storytelling Foundations',
      lessons: [
        {
          id: 'en-a2-u1-l1',
          level: 'A2',
          unit: 1,
          order: 1,
          title: 'What Did You Do Last Weekend?',
          description: 'Discuss past events using regular and irregular past verbs.',
          objective: 'Tell a 3-sentence story about your past weekend.',
          xpReward: 50,
          grammarFocus: 'Past Simple (went, saw, ate, had, visited)',
          keyVocabulary: ['Weekend', 'Movie', 'Visited', 'Cooked', 'Relaxed', 'Delicious'],
          scenario: {
            prompt: 'A colleague at work asks how your weekend went after returning on Monday morning.',
            starter: 'Last weekend I visited a museum with my friends and ate delicious pasta.',
            questions: ['Did you do anything fun on Saturday?', 'Who were you with?']
          }
        },
        {
          id: 'en-a2-u1-l2',
          level: 'A2',
          unit: 1,
          order: 2,
          title: 'A Memorable Trip',
          description: 'Describe a city or place you traveled to in the past.',
          objective: 'Talk about weather, food, and feelings during a trip.',
          xpReward: 55,
          grammarFocus: 'Past continuous vs past simple basics ("While I was walking...")',
          keyVocabulary: ['Luggage', 'Hotel', 'Weather', 'Scenery', 'Flight', 'Unforgettable'],
          scenario: {
            prompt: 'Look through travel photos and share your favorite memory from a past vacation.',
            starter: 'Two years ago, I traveled to Spain. The weather was sunny and warm every day.',
            questions: ['Where did you go on your favorite holiday?', 'What was the food like?']
          }
        }
      ]
    },
    {
      id: 'en-a2-u2',
      unitNumber: 2,
      title: 'Navigating the City & Shopping',
      theme: 'Practical Life',
      lessons: [
        {
          id: 'en-a2-u2-l1',
          level: 'A2',
          unit: 2,
          order: 1,
          title: 'Lost in the City: Asking Directions',
          description: 'Ask for directions to the metro station, museum, or pharmacy.',
          objective: 'Understand and give directions using landmarks.',
          xpReward: 50,
          grammarFocus: 'Imperatives & Prepositions of Movement (turn left, go straight, opposite)',
          keyVocabulary: ['Metro station', 'Crossroad', 'Turn right', 'Block', 'Next to'],
          scenario: {
            prompt: 'You just stepped off the train in a new city and need to find the central library.',
            starter: 'Excuse me, could you tell me how to get to the central station?',
            questions: ['Are you walking or taking the bus?', 'Is it far from here?']
          }
        }
      ]
    }
  ]
};
