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
}

export interface IUnit {
  id: string;
  unitNumber: number;
  title: string;
  theme: string;
  lessons: ILesson[];
}

export interface ICEFRLevel {
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  name: string;
  badge: string;
  summary: string;
  targetCompetencies: string[];
  color: string;
  units: IUnit[];
}

export const ENGLISH_ROADMAP: ICEFRLevel[] = [
  {
    level: 'A1',
    name: 'Beginner',
    badge: 'Discovery',
    color: '#10b981', // Emerald
    summary: 'Master basic everyday greetings, simple personal introductions, and essential survival phrases.',
    targetCompetencies: [
      'Introduce yourself, origin, and occupation',
      'Order food and beverages at a café',
      'Ask for simple directions and prices',
      'Form basic present tense sentences with "to be" and common verbs'
    ],
    units: [
      {
        id: 'a1-u1',
        unitNumber: 1,
        title: 'Meeting People & Introductions',
        theme: 'Social Foundations',
        lessons: [
          {
            id: 'a1-u1-l1',
            title: 'First Hellos & Names',
            description: 'Learn how to greet someone, say your name, and ask how they are doing.',
            objective: 'Greet the AI, state your name, and ask one friendly question.',
            xpReward: 30,
            grammarFocus: 'Verb "to be" (am, is, are)',
            keyVocabulary: ['Hello', 'Name', 'Nice to meet you', 'How are you', 'Where from'],
            initialScenarioPrompt: 'You are meeting someone for the first time at an international student lounge. Greet them warmly and introduce yourself.',
            suggestedStarter: 'Hi, my name is Alex. Nice to meet you! What is your name?',
            questions: ['What is your name?', 'Where are you from?', 'How are you today?']
          },
          {
            id: 'a1-u1-l2',
            title: 'Countries, Cities & Nationalities',
            description: 'Explain where you live and where your hometown is located.',
            objective: 'Use "I am from..." and describe your country/city.',
            xpReward: 35,
            grammarFocus: 'Prepositions of place (from, in) & Nationalities',
            keyVocabulary: ['Country', 'City', 'Hometown', 'Capital', 'Live in'],
            initialScenarioPrompt: 'Your conversation partner is curious about your culture and where you grew up.',
            suggestedStarter: 'I am from Tokyo in Japan. It is a big and vibrant city.',
            questions: ['Where do you live right now?', 'Is your hometown big or small?']
          }
        ]
      },
      {
        id: 'a1-u2',
        unitNumber: 2,
        title: 'At the Coffee Shop & Everyday Routine',
        theme: 'Daily Interactions',
        lessons: [
          {
            id: 'a1-u2-l1',
            title: 'Ordering a Drink & Pastry',
            description: 'Practice ordering your morning coffee and asking how much it costs.',
            objective: 'Order a coffee, specify size/milk, and ask for the price.',
            xpReward: 40,
            grammarFocus: 'Polite requests: "Can I have...", "I would like..."',
            keyVocabulary: ['Coffee', 'Milk', 'Croissant', 'How much', 'Please', 'Receipt'],
            initialScenarioPrompt: 'You are at a bustling barista counter in London. Order your favorite drink and a snack.',
            suggestedStarter: 'Good morning! Can I have a medium cappuccino with oat milk, please?',
            questions: ['What size would you like?', 'Would you like anything to eat with that?']
          },
          {
            id: 'a1-u2-l2',
            title: 'My Daily Routine',
            description: 'Talk about what time you wake up, work, and what you do every evening.',
            objective: 'Use present simple to describe 3 daily activities.',
            xpReward: 45,
            grammarFocus: 'Present Simple tense with time adverbs (usually, every day, at 8 AM)',
            keyVocabulary: ['Wake up', 'Breakfast', 'Start work', 'Exercise', 'Go to sleep'],
            initialScenarioPrompt: 'Share your typical weekday schedule with a language buddy.',
            suggestedStarter: 'I usually wake up at 7:30 AM and drink a warm cup of tea.',
            questions: ['What time do you start your day?', 'What is your favorite part of the evening?']
          }
        ]
      }
    ]
  },
  {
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
        id: 'a2-u1',
        unitNumber: 1,
        title: 'Memories & Past Experiences',
        theme: 'Storytelling Foundations',
        lessons: [
          {
            id: 'a2-u1-l1',
            title: 'What Did You Do Last Weekend?',
            description: 'Discuss past events using regular and irregular past verbs.',
            objective: 'Tell a 3-sentence story about your past weekend.',
            xpReward: 50,
            grammarFocus: 'Past Simple (went, saw, ate, had, visited)',
            keyVocabulary: ['Weekend', 'Movie', 'Visited', 'Cooked', 'Relaxed', 'Delicious'],
            initialScenarioPrompt: 'A colleague at work asks how your weekend went after returning on Monday morning.',
            suggestedStarter: 'Last weekend I visited a museum with my friends and ate delicious pasta.',
            questions: ['Did you do anything fun on Saturday?', 'Who were you with?']
          },
          {
            id: 'a2-u1-l2',
            title: 'A Memorable Trip',
            description: 'Describe a city or place you traveled to in the past.',
            objective: 'Talk about weather, food, and feelings during a trip.',
            xpReward: 55,
            grammarFocus: 'Past continuous vs past simple basics ("While I was walking...")',
            keyVocabulary: ['Luggage', 'Hotel', 'Weather', 'Scenery', 'Flight', 'Unforgettable'],
            initialScenarioPrompt: 'Look through travel photos and share your favorite memory from a past vacation.',
            suggestedStarter: 'Two years ago, I traveled to Spain. The weather was sunny and warm every day.',
            questions: ['Where did you go on your favorite holiday?', 'What was the food like?']
          }
        ]
      },
      {
        id: 'a2-u2',
        unitNumber: 2,
        title: 'Navigating the City & Shopping',
        theme: 'Practical Life',
        lessons: [
          {
            id: 'a2-u2-l1',
            title: 'Lost in the City: Asking Directions',
            description: 'Ask for directions to the metro station, museum, or pharmacy.',
            objective: 'Understand and give directions using landmarks.',
            xpReward: 50,
            grammarFocus: 'Imperatives & Prepositions of Movement (turn left, go straight, opposite)',
            keyVocabulary: ['Metro station', 'Crossroad', 'Turn right', 'Block', 'Next to'],
            initialScenarioPrompt: 'You just stepped off the train in a new city and need to find the central library.',
            suggestedStarter: 'Excuse me, could you tell me how to get to the central station?',
            questions: ['Are you walking or taking the bus?', 'Is it far from here?']
          }
        ]
      }
    ]
  },
  {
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
        id: 'b1-u1',
        unitNumber: 1,
        title: 'Careers & Ambitions',
        theme: 'Professional Growth',
        lessons: [
          {
            id: 'b1-u1-l1',
            title: 'The Job Interview: Strengths & Experience',
            description: 'Present your background, skill set, and why you are a great fit for a role.',
            objective: 'Answer standard interview questions clearly and concisely.',
            xpReward: 65,
            grammarFocus: 'Present Perfect vs Past Simple ("I have worked for 3 years...")',
            keyVocabulary: ['Experience', 'Strength', 'Challenge', 'Collaborate', 'Achieve', 'Opportunity'],
            initialScenarioPrompt: 'You are interviewing for an international project coordinator position. The interviewer greets you.',
            suggestedStarter: 'Thank you for having me. I have spent the last three years managing digital products and team workflows.',
            questions: ['Can you tell me about a challenge you solved at work?', 'Why are you interested in this position?']
          },
          {
            id: 'b1-u1-l2',
            title: 'Work-Life Balance & Remote Work',
            description: 'Debate the pros and cons of working from home versus office environments.',
            objective: 'State advantages and disadvantages using contrasting connectors (however, although, on the other hand).',
            xpReward: 70,
            grammarFocus: 'Conjunctions of contrast & conditionals',
            keyVocabulary: ['Productivity', 'Commute', 'Burnout', 'Flexibility', 'Team cohesion'],
            initialScenarioPrompt: 'Discuss team policy on hybrid work with your manager.',
            suggestedStarter: 'In my opinion, hybrid work offers the best of both worlds because it eliminates commute stress while preserving face-to-face brainstorming.',
            questions: ['Do you feel more focused working at home or in an office?', 'How do you prevent burnout?']
          }
        ]
      },
      {
        id: 'b1-u2',
        unitNumber: 2,
        title: 'Resolving Travel Conflicts',
        theme: 'Crisis Handling',
        lessons: [
          {
            id: 'b1-u2-l1',
            title: 'Missed Connection & Lost Baggage',
            description: 'Negotiate with airline staff when your luggage is lost or flight is canceled.',
            objective: 'Stay polite yet firm while seeking compensation or replacement hotel vouchers.',
            xpReward: 75,
            grammarFocus: 'Polite insistence with modals (would you mind, I was wondering if you could...)',
            keyVocabulary: ['Compensation', 'Delay', 'Luggage tag', 'Voucher', 'Rebook', 'Connecting flight'],
            initialScenarioPrompt: 'Your luggage did not appear on the baggage carousel at JFK airport after a transatlantic flight.',
            suggestedStarter: 'Hello, I have waited at carousel 4 for an hour, but my checked suitcase has not arrived. Here is my claim tag.',
            questions: ['Could you describe your bag?', 'What contact number and address should we deliver it to?']
          }
        ]
      }
    ]
  },
  {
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
        id: 'b2-u1',
        unitNumber: 1,
        title: 'Technology & Social Ethics',
        theme: 'Contemporary Debates',
        lessons: [
          {
            id: 'b2-u1-l1',
            title: 'Artificial Intelligence: Tool or Threat?',
            description: 'Examine the balance between AI productivity breakthroughs and workforce disruption.',
            objective: 'Present nuanced arguments highlighting both short-term benefits and long-term societal risks.',
            xpReward: 85,
            grammarFocus: 'Passive voice with modals ("Jobs could be displaced", "Regulations must be enacted")',
            keyVocabulary: ['Automation', 'Disruption', 'Algorithmic bias', 'Supervision', 'Cognitive load', 'Safeguards'],
            initialScenarioPrompt: 'You are participating in a tech panel discussion about generative AI in modern society.',
            suggestedStarter: 'While AI undeniably accelerates productivity across creative and scientific fields, the lack of robust ethical guardrails poses urgent copyright and labor concerns.',
            questions: ['How should governments regulate emerging AI technologies without stifling innovation?', 'What human skills will remain irreplaceable?']
          },
          {
            id: 'b2-u1-l2',
            title: 'The Attention Economy & Digital Wellbeing',
            description: 'Analyze algorithm-driven screen addictions and mental health in youth.',
            objective: 'Analyze cause-and-effect relationships using advanced linking phrases.',
            xpReward: 90,
            grammarFocus: 'Inversion for emphasis ("Not only does it disrupt sleep, but it also...")',
            keyVocabulary: ['Dopamine loop', 'Attention span', 'Monetization', 'Mindfulness', 'Detox', 'Notification fatigue'],
            initialScenarioPrompt: 'Discuss strategies with a friend on how to reclaim deep focus in a hyper-connected world.',
            suggestedStarter: 'Not only does constant notification pinging fracture our concentration, but it also drastically impairs deep reflective thinking.',
            questions: ['Have you ever tried a digital detox?', 'Is social media inherently designed to be addictive?']
          }
        ]
      }
    ]
  },
  {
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
        id: 'c1-u1',
        unitNumber: 1,
        title: 'Executive Diplomacy & Strategic Negotiations',
        theme: 'High-Level Influence',
        lessons: [
          {
            id: 'c1-u1-l1',
            title: 'High-Stakes Merger & Compromise',
            description: 'Lead a boardroom dialogue reconciling two conflicting company cultures.',
            objective: 'De-escalate friction and forge consensus using diplomatic hedging.',
            xpReward: 110,
            grammarFocus: 'Hedging & qualifying statements (It is conceivable that, Under no circumstances would we...)',
            keyVocabulary: ['Consensus', 'Equitable', 'Caveat', 'Synergy', 'Fiduciary', 'Impasse', 'Prerequisite'],
            initialScenarioPrompt: 'You represent the board of an acquired boutique software studio negotiating autonomy with a conglomerate.',
            suggestedStarter: 'While we wholeheartedly acknowledge the parent firm’s governance protocols, preserving our core engineering autonomy remains an indispensable prerequisite.',
            questions: ['Where are you willing to compromise on brand identity?', 'How do you plan to align engineering incentives?']
          },
          {
            id: 'c1-u1-l2',
            title: 'Art of Rhetoric & Socratic Disputation',
            description: 'Challenge preconceived axioms gracefully using targeted counter-questions.',
            objective: 'Expose logical fallacies politely without antagonizing the counterparty.',
            xpReward: 120,
            grammarFocus: 'Subjunctive mood and complex hypothetical constructs',
            keyVocabulary: ['Premise', 'Fallacy', 'Axiomatic', 'Nuance', 'Counter-intuitive', 'Dialectic', 'Substantiate'],
            initialScenarioPrompt: 'Engage in a philosophical dialogue with a debate judge on whether technological progress inherently implies moral progress.',
            suggestedStarter: 'Were we to equate computational advancement with moral enlightenment, we would be overlooking glaring historical instances where technical prowess amplified societal harm.',
            questions: ['Can moral frameworks evolve at the same pace as computational models?', 'What constitutes genuine civilizational progress?']
          }
        ]
      }
    ]
  },
  {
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
        id: 'c2-u1',
        unitNumber: 1,
        title: 'Philosophical Paradoxes & The Human Condition',
        theme: 'Epistemology & Metaphysics',
        lessons: [
          {
            id: 'c2-u1-l1',
            title: 'Ship of Theseus & Identity Over Time',
            description: 'Deconstruct identity, continuity of consciousness, and material reductionism.',
            objective: 'Sustain an effortless, stylistically rich discourse employing rare idiomatic and philosophical expressions.',
            xpReward: 150,
            grammarFocus: 'Stylistic sentence variety, chiasmus, and advanced parallel structures',
            keyVocabulary: ['Ontological', 'Ephemeral', 'Metamorphosis', 'Paradoxical', 'Quintessential', 'Solipsism', 'Inscrutable'],
            initialScenarioPrompt: 'A philosophical seminar host asks your stance on whether an entity that undergoes incremental total replacement remains essentially identical.',
            suggestedStarter: 'To posit that identity is tethered strictly to physical substrates seems fundamentally flawed; perhaps identity is not an immutable substance, but an emergent narrative pattern.',
            questions: ['If digital mind-uploading becomes feasible, is the uploaded copy identical to the biological precursor?', 'How does memory anchor personal continuity?']
          },
          {
            id: 'c2-u1-l2',
            title: 'Satire, Irony & The Subtleties of British vs American Wit',
            description: 'Navigate deadpan sarcasm, double entendres, self-deprecation, and hyperbolic humor.',
            objective: 'Craft responses displaying immediate situational wit, dry understatement, and stylistic flair.',
            xpReward: 160,
            grammarFocus: 'Elliptical phrasing, litotes (ironic understatements), and cadence modulation',
            keyVocabulary: ['Litotes', 'Deadpan', 'Self-effacing', 'Innuendo', 'Sardonic', 'Droll', 'Wry'],
            initialScenarioPrompt: 'A witty British author challenges you to analyze why understated humor often cuts deeper than loud exuberance.',
            suggestedStarter: 'Well, to claim that understatement has its modest merits is perhaps the understatement of the century—there is an exquisite poetry in allowing the unsaid to reverberate.',
            questions: ['Why does irony sometimes fail across cultural boundaries?', 'How does dry humor serve as an emotional defense mechanism?']
          }
        ]
      }
    ]
  }
];
