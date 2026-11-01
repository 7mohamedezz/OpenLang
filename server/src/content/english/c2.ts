import { Level } from '../types';

export const C2: Level = {
  level: 'C2',
  name: 'Mastery / Native Fluency',
  badge: 'Polymath & Orator',
  color: '#f59e0b', // Amber / Gold
  summary: 'Effortless understanding of everything read or heard. Restructure information and argue with native-level eloquence and wit.',
  targetCompetencies: [
    'Express yourself spontaneously, very fluently, and precisely, differentiating finer shades of meaning',
    'Dissect dense literary prose, poetic cadence, and complex philosophical paradoxes',
    'Improvise with rapid wit, idioms, irony, and cultural allusions under pressure',
    'Deliver keynote-caliber discourse on cutting-edge scientific and metaphysical topics'
  ],
  units: [
    {
      id: 'en-c2-u1',
      unitNumber: 1,
      title: 'Philosophical Paradoxes & The Human Condition',
      theme: 'Epistemology & Metaphysics',
      lessons: [
        {
          id: 'en-c2-u1-l1',
          level: 'C2',
          unit: 1,
          order: 1,
          title: 'Ship of Theseus & Identity Over Time',
          description: 'Deconstruct identity, continuity of consciousness, and material reductionism.',
          objective: 'Sustain an effortless, stylistically rich discourse employing rare idiomatic and philosophical expressions.',
          xpReward: 150,
          grammarFocus: 'Stylistic sentence variety, chiasmus, and advanced parallel structures',
          keyVocabulary: ['Ontological', 'Ephemeral', 'Metamorphosis', 'Paradoxical', 'Quintessential', 'Solipsism', 'Inscrutable'],
          scenario: {
            prompt: 'A philosophical seminar host asks your stance on whether an entity that undergoes incremental total replacement remains essentially identical.',
            starter: 'To posit that identity is tethered strictly to physical substrates seems fundamentally flawed; perhaps identity is not an immutable substance, but an emergent narrative pattern.',
            questions: ['If digital mind-uploading becomes feasible, is the uploaded copy identical to the biological precursor?', 'How does memory anchor personal continuity?']
          }
        },
        {
          id: 'en-c2-u1-l2',
          level: 'C2',
          unit: 1,
          order: 2,
          title: 'Satire, Irony & The Subtleties of British vs American Wit',
          description: 'Navigate deadpan sarcasm, double entendres, self-deprecation, and hyperbolic humor.',
          objective: 'Craft responses displaying immediate situational wit, dry understatement, and stylistic flair.',
          xpReward: 160,
          grammarFocus: 'Elliptical phrasing, litotes (ironic understatements), and cadence modulation',
          keyVocabulary: ['Litotes', 'Deadpan', 'Self-effacing', 'Innuendo', 'Sardonic', 'Droll', 'Wry'],
          scenario: {
            prompt: 'A witty British author challenges you to analyze why understated humor often cuts deeper than loud exuberance.',
            starter: 'Well, to claim that understatement has its modest merits is perhaps the understatement of the century—there is an exquisite poetry in allowing the unsaid to reverberate.',
            questions: ['Why does irony sometimes fail across cultural boundaries?', 'How does dry humor serve as an emotional defense mechanism?']
          }
        }
      ]
    }
  ]
};
