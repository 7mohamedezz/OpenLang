import { Level } from '../types';

export const B2: Level = {
  level: 'B2',
  name: 'Upper-Intermediate',
  badge: 'Fluent Advocate',
  color: '#8b5cf6', // Violet
  summary: 'Debate complex topics, understand subtle irony, deliver structured presentations, and articulate abstract thoughts.',
  targetCompetencies: [
    'Take active part in discussions and justify viewpoints with evidence',
    'Evaluate ethical dilemmas in artificial intelligence, biotech, and privacy',
    'Use mixed conditionals, passive voice, and relative clauses fluently',
    'Summarize and critique documentaries, articles, and research pieces'
  ],
  units: [
    {
      id: 'en-b2-u1',
      unitNumber: 1,
      title: 'Technology & Social Ethics',
      theme: 'Contemporary Debates',
      lessons: [
        {
          id: 'en-b2-u1-l1',
          level: 'B2',
          unit: 1,
          order: 1,
          title: 'Artificial Intelligence: Tool or Threat?',
          description: 'Examine the balance between AI productivity breakthroughs and workforce disruption.',
          objective: 'Present nuanced arguments highlighting both short-term benefits and long-term societal risks.',
          xpReward: 85,
          grammarFocus: 'Passive voice with modals ("Jobs could be displaced", "Regulations must be enacted")',
          keyVocabulary: ['Automation', 'Disruption', 'Algorithmic bias', 'Supervision', 'Cognitive load', 'Safeguards'],
          scenario: {
            prompt: 'You are participating in a tech panel discussion about generative AI in modern society.',
            starter: 'While AI undeniably accelerates productivity across creative and scientific fields, the lack of robust ethical guardrails poses urgent copyright and labor concerns.',
            questions: ['How should governments regulate emerging AI technologies without stifling innovation?', 'What human skills will remain irreplaceable?']
          }
        },
        {
          id: 'en-b2-u1-l2',
          level: 'B2',
          unit: 1,
          order: 2,
          title: 'The Attention Economy & Digital Wellbeing',
          description: 'Analyze algorithm-driven screen addictions and mental health in youth.',
          objective: 'Analyze cause-and-effect relationships using advanced linking phrases.',
          xpReward: 90,
          grammarFocus: 'Inversion for emphasis ("Not only does it disrupt sleep, but it also...")',
          keyVocabulary: ['Dopamine loop', 'Attention span', 'Monetization', 'Mindfulness', 'Detox', 'Notification fatigue'],
          scenario: {
            prompt: 'Discuss strategies with a friend on how to reclaim deep focus in a hyper-connected world.',
            starter: 'Not only does constant notification pinging fracture our concentration, but it also drastically impairs deep reflective thinking.',
            questions: ['Have you ever tried a digital detox?', 'Is social media inherently designed to be addictive?']
          }
        }
      ]
    }
  ]
};
