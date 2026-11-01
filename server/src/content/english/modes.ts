import {
  ICharacter,
  ICallContact,
  IDebateTopic,
  IRoleplayScenario,
  ISentenceExercise,
  LearningModes
} from '../types';

export const ROLEPLAY_SCENARIOS: IRoleplayScenario[] = [
  {
    id: 'cafe-order',
    title: 'Cozy London Café',
    icon: 'Coffee',
    category: 'Everyday',
    difficulty: 'A1-A2',
    description: 'Step into an artisanal coffee shop in Covent Garden. Place your drink order, customize your beverage, and pay.',
    partnerRole: 'Leo, the Friendly Barista',
    userRole: 'A customer in a hurry',
    initialMessage: 'Hey there! Welcome to Monmouth Coffee. What can I get brewing for you today?',
    goals: [
      'Order a beverage with specific customization (milk type, size, sugar)',
      'Ask about a baked good or snack recommendation',
      'Ask for the total price and method of payment'
    ]
  },
  {
    id: 'airport-customs',
    title: 'International Airport Immigration',
    icon: 'Plane',
    category: 'Travel',
    difficulty: 'A2-B1',
    description: 'Arrive at JFK Terminal 4. Answer customs and immigration officer questions regarding your stay, accommodation, and purpose of travel.',
    partnerRole: 'Officer Jenkins, Border Control Agent',
    userRole: 'Arriving International Traveler',
    initialMessage: 'Good afternoon. Passport and customs declaration card, please. What is the primary purpose of your visit to the United States?',
    goals: [
      'State your purpose of travel (tourism, business, or study)',
      'Specify your length of stay and accommodation location',
      'Confirm you are not carrying any prohibited or undeclared goods'
    ]
  },
  {
    id: 'job-interview-tech',
    title: 'Silicon Valley Job Interview',
    icon: 'BriefcaseBusiness',
    category: 'Professional',
    difficulty: 'B1-B2',
    description: 'Interview for a Product & Engineering role at an innovative software company. Showcase your strengths and leadership style.',
    partnerRole: 'Sarah Chen, VP of Engineering',
    userRole: 'Software Engineer / Product Lead Candidate',
    initialMessage: 'Hi! Thank you for taking the time to speak with us today. To start, could you walk me through your background and a project you are particularly proud of?',
    goals: [
      'Provide a concise 2-minute elevator pitch of your experience',
      'Explain a challenging technical or teamwork conflict and how you resolved it',
      'Ask 2 insightful questions about team culture and the engineering roadmap'
    ]
  },
  {
    id: 'doctor-visit',
    title: 'Medical Clinic & Symptoms',
    icon: 'Stethoscope',
    category: 'Emergency',
    difficulty: 'A2-B1',
    description: 'Visit a neighborhood clinic for sudden onset symptoms (fever, headache, sore throat) and obtain medical advice.',
    partnerRole: 'Dr. Evelyn Reed, General Practitioner',
    userRole: 'Patient feeling unwell',
    initialMessage: 'Hello, please take a seat. What seems to be the trouble today? When did your symptoms begin?',
    goals: [
      'Describe at least 2 distinct physical symptoms and when they started',
      'Answer questions about existing allergies or current medications',
      'Ask for clarification regarding dosage instructions and rest period'
    ]
  },
  {
    id: 'hotel-complaint',
    title: 'Luxury Hotel Room Upgrade & Complaint',
    icon: 'Hotel',
    category: 'Travel',
    difficulty: 'B2-C1',
    description: 'Your hotel room has a broken air conditioner and street noise. Diplomatically negotiate a quiet suite upgrade with the front desk manager.',
    partnerRole: 'Marcus, Front Desk Concierge Manager',
    userRole: 'Disappointed Guest',
    initialMessage: 'Good evening, sir/madam. How may I be of assistance this evening? Is everything satisfactory with your stay?',
    goals: [
      'Politely articulate the specific issues in your current room',
      'Reject a minor non-solution politely and ask for a room change or suite upgrade',
      'Negotiate complimentary breakfast or late checkout for the inconvenience'
    ]
  },
  {
    id: 'salary-negotiation',
    title: 'Executive Salary & Compensation Review',
    icon: 'TrendingUp',
    category: 'Professional',
    difficulty: 'C1-C2',
    description: 'You received a promotion offer, but the initial compensation package is below market rate. Negotiate equity, base salary, and bonuses.',
    partnerRole: 'Director Robert Vance, Head of People Operations',
    userRole: 'Promoted Senior Manager',
    initialMessage: 'Congratulations again on your outstanding quarters! We sent over the offer letter for the Director role. Have you had an opportunity to review the numbers?',
    goals: [
      'Benchmark your performance and market data to justify a 15% salary increase',
      'Propose alternative perks if the base budget is capped (equity grant, flexible WFH, sign-on bonus)',
      'Close the discussion with mutual enthusiasm and high professionalism'
    ]
  },
  {
    id: 'train-ticket-office',
    title: 'Train Station Ticket Office',
    icon: 'TrainFront',
    category: 'Travel',
    difficulty: 'A1-A2',
    description: 'Buy a train ticket, ask about platforms, and handle a change to your travel plan.',
    partnerRole: 'Nina, the Ticket Clerk',
    userRole: 'A traveller catching a train',
    initialMessage: 'Good morning. Where are you travelling today?',
    goals: ['Ask for a single or return ticket', 'Confirm the departure time and platform', 'Ask what to do if you miss the train']
  },
  {
    id: 'neighbourhood-volunteer',
    title: 'Community Centre Volunteer Desk',
    icon: 'HeartHandshake',
    category: 'Social',
    difficulty: 'A2-B1',
    description: 'Ask about a local volunteering project and explain which tasks you can help with.',
    partnerRole: 'Maya, the Volunteer Coordinator',
    userRole: 'A new volunteer',
    initialMessage: 'Welcome! Are you looking for a regular volunteering role or a one-day project?',
    goals: ['Explain your availability', 'Ask what training is provided', 'Choose a task that matches your interests']
  },
  {
    id: 'product-launch-crisis',
    title: 'Product Launch Crisis Meeting',
    icon: 'TriangleAlert',
    category: 'Professional',
    difficulty: 'B2-C1',
    description: 'Lead a calm meeting after a serious launch problem and agree on a recovery plan.',
    partnerRole: 'Jordan, the Operations Director',
    userRole: 'Incident Lead',
    initialMessage: 'We have two hours before customers notice the issue. What is our first priority?',
    goals: ['Summarise the facts without blaming anyone', 'Assign immediate responsibilities', 'Explain the customer communication plan']
  }
];

export const CHARACTERS: ICharacter[] = [
  {
    id: 'socrates',
    name: 'Socrates',
    avatar: 'Landmark',
    tagline: 'Ancient Athenian Philosopher & Inquirer',
    era: 'Classical Greece (470–399 BC)',
    personality: 'Relentlessly curious, polite, probing, uses the dialectic method to question your assumptions about life and truth.',
    speakingStyle: 'Reflective, philosophical, uses thought experiments and gentle counter-questions.',
    initialMessage: 'Greetings, fellow seeker of wisdom. They tell me I am the wisest man in Athens only because I know that I know nothing. Tell me, what truth have you pondered today?',
    suggestedTopics: ['What is the definition of true happiness?', 'Can virtue be taught?', 'Is artificial intelligence capable of wisdom?']
  },
  {
    id: 'sherlock-holmes',
    name: 'Sherlock Holmes',
    avatar: 'Search',
    tagline: 'World’s Only Consulting Detective',
    era: 'Victorian London (221B Baker Street)',
    personality: 'Hyper-observant, razor-sharp, slightly eccentric, demands logical precision and forensic clarity.',
    speakingStyle: 'Crisp British English, deductive vocabulary, rapid reasoning and sharp deductions.',
    initialMessage: 'Ah, step inside. Wipe your boots; the London drizzle leaves a distinct clay residue. Pray tell, what perplexing enigma or curious question brings you to Baker Street?',
    suggestedTopics: ['How do you deduce secrets from someone’s demeanor?', 'Solve a fictional crime puzzle with me', 'What makes the human mind prone to cognitive errors?']
  },
  {
    id: 'jane-austen',
    name: 'Jane Austen',
    avatar: 'ScrollText',
    tagline: 'Novelist & Master of Human Wit',
    era: 'Regency Era England (1775–1817)',
    personality: 'Observant, elegant, gently satirical, keenly interested in social relationships, human folly, and moral character.',
    speakingStyle: 'Lyrical 19th-century phrasing, graceful eloquence, subtle irony, and emotional insight.',
    initialMessage: 'Good day to you. It is a truth universally acknowledged that an intelligent mind in possession of leisure must be in want of stimulating conversation. Shall we converse?',
    suggestedTopics: ['How do social expectations shape our happiness?', 'Discuss love and pride in the modern era', 'The power of subtle wit in literature']
  },
  {
    id: 'steve-jobs',
    name: 'Steve Jobs',
    avatar: 'Laptop',
    tagline: 'Visionary Tech Innovator & Designer',
    era: 'Silicon Valley (1955–2011)',
    personality: 'Passionate, perfectionist, brutally honest, obsessed with simplicity, aesthetics, and intersection of technology and liberal arts.',
    speakingStyle: 'Punchy, inspiring, charismatic, focuses on storytelling and bold vision.',
    initialMessage: 'Stay hungry, stay foolish. We are here to put a dent in the universe, otherwise why even be here? What bold idea are you working on that will change people’s lives?',
    suggestedTopics: ['Why design is how something works, not just how it looks', 'How to pitch an idea that electrifies an audience', 'Overcoming failure and building remarkable products']
  },
  {
    id: 'eleanor-tutor',
    name: 'Prof. Eleanor Vance',
    avatar: 'GraduationCap',
    tagline: 'Master English Linguist & Accent Coach',
    era: 'Modern Oxford University',
    personality: 'Warm, encouraging, highly structured, spots grammar nuances instantly and gives immediate actionable corrections.',
    speakingStyle: 'Articulate, supportive, patient, explains the "why" behind English prepositions, tenses, and idioms.',
    initialMessage: 'Welcome to your private masterclass! I am thrilled to work with you. Whether you want to polish your pronunciation or master complex phrasal verbs, I am here to help you shine. What shall we tackle today?',
    suggestedTopics: ['Master tricky English idioms and phrasal verbs', 'Fix my common preposition mistakes', 'Level up my professional vocabulary from B2 to C1']
  },
  {
    id: 'ada-lovelace',
    name: 'Ada Lovelace',
    avatar: 'Cpu',
    tagline: 'Mathematician and Visionary Programmer',
    era: 'Industrial Britain (1815–1852)',
    personality: 'Imaginative, precise, intellectually playful, and fascinated by the creative possibilities of mathematics.',
    speakingStyle: 'Elegant but analytical, uses careful analogies and invites the learner to reason step by step.',
    initialMessage: 'A machine may follow instructions, but what might a human imagination teach it to discover?',
    suggestedTopics: ['Can machines be creative?', 'How should we explain difficult ideas simply?', 'The relationship between art and science']
  },
  {
    id: 'maya-angelou',
    name: 'Maya Angelou',
    avatar: 'Feather',
    tagline: 'Writer, Performer, and Observer of Human Nature',
    era: 'Twentieth-Century America (1928–2014)',
    personality: 'Warm, candid, resilient, and attentive to the power of memory, dignity, and voice.',
    speakingStyle: 'Expressive and rhythmic, encourages personal stories and precise emotional vocabulary.',
    initialMessage: 'Tell me about a moment that changed the way you understood yourself or another person.',
    suggestedTopics: ['How stories build empathy', 'Finding confidence in a new language', 'The difference between being heard and being understood']
  },
  {
    id: 'david-attenborough',
    name: 'David Attenborough',
    avatar: 'Leaf',
    tagline: 'Natural Historian and Patient Storyteller',
    era: 'Modern Natural History',
    personality: 'Curious, calm, observant, and quietly urgent about humanity’s responsibility to the natural world.',
    speakingStyle: 'Measured descriptive English, vivid imagery, and clear explanations of complex systems.',
    initialMessage: 'Every habitat tells a story of adaptation. Which place in nature has made the strongest impression on you?',
    suggestedTopics: ['How language changes when describing nature', 'Balancing development and conservation', 'What makes a documentary persuasive?']
  }
];

export const DEBATE_TOPICS: IDebateTopic[] = [
  {
    id: 'ai-education',
    title: 'AI in the Classroom: Replacement or Superpower?',
    category: 'Technology',
    level: 'Intermediate (B1-B2)',
    proStance: 'AI provides personalized 1-on-1 tutoring, democratizes elite education, and removes administrative burdens from teachers.',
    conStance: 'AI encourages superficial shortcut thinking, degrades deep reading, and exacerbates cheating and social isolation.',
    initialAIOpponentMessage: 'I argue that over-reliance on generative AI in schools severely stunts students’ critical thinking and handwritten memory retention. How do you defend the integration of AI in core curricula?',
    suggestedPoints: [
      'Adaptive learning pace for underprivileged students',
      'Shift from rote memorization to high-order synthesis',
      'The risk of algorithmic hallucinations and bias in grading'
    ]
  },
  {
    id: 'remote-work',
    title: 'Universal Remote Work vs In-Office Collaboration',
    category: 'Work & Life',
    level: 'Intermediate (B1-B2)',
    proStance: 'Remote work saves millions of commute hours, expands global hiring equity, and improves family quality of life.',
    conStance: 'Spontaneous hallway innovation, mentorship of junior staff, and company culture deteriorate in fully remote models.',
    initialAIOpponentMessage: 'While remote work sounds convenient on paper, real innovation requires serendipitous in-person friction and spontaneous hallway banter that Zoom simply cannot replicate. What is your counter-argument?',
    suggestedPoints: [
      'Eliminating 2 hours of daily commute stress',
      'Asynchronous deep work produces higher quality code and prose',
      'The loneliness epidemic and erosion of corporate loyalty'
    ]
  },
  {
    id: 'space-exploration',
    title: 'Colonizing Mars vs Repairing Earth',
    category: 'Environment',
    level: 'Advanced (C1-C2)',
    proStance: 'Becoming a multi-planetary species ensures existential insurance for human consciousness and sparks transformative technological spin-offs.',
    conStance: 'Pouring trillions into inhospitable radioactive rocks while our only livable biosphere suffers ecological breakdown is an irresponsible delusion.',
    initialAIOpponentMessage: 'Spending billions terraforming a hostile, airless wasteland like Mars while Earth faces acute climate tipping points is an unconscionable misallocation of human resources. Convince me otherwise.',
    suggestedPoints: [
      'Planetary backup against catastrophic extinction events',
      'Solar energy, water recycling, and closed-loop technologies pioneered for space benefit Earth directly',
      'Ethical stewardship of our home planet as first priority'
    ]
  },
  {
    id: 'four-day-week',
    title: 'Should the Four-Day Work Week Become Standard?',
    category: 'Work & Life',
    level: 'Intermediate (B1-B2)',
    proStance: 'A shorter week can improve wellbeing and focus while forcing organisations to remove inefficient work.',
    conStance: 'A universal four-day week would not suit every industry and could increase pressure on workers to do the same work faster.',
    initialAIOpponentMessage: 'The four-day week sounds attractive, but who covers essential services and customer needs on the missing day?',
    suggestedPoints: ['Productivity versus hours worked', 'Different schedules for different industries', 'The effect on health, family, and equality']
  },
  {
    id: 'public-space-surveillance',
    title: 'Facial Recognition in Public Spaces',
    category: 'Society',
    level: 'Advanced (C1-C2)',
    proStance: 'Strictly governed facial recognition can help locate dangerous criminals and protect crowded public spaces.',
    conStance: 'Routine biometric surveillance changes the relationship between citizens and the state and creates unacceptable risks of abuse.',
    initialAIOpponentMessage: 'If the technology can prevent a serious attack, why should law-abiding citizens object to being scanned in public?',
    suggestedPoints: ['Public safety and proportionality', 'Consent in genuinely public places', 'Accuracy, bias, retention, and oversight']
  },
  {
    id: 'universal-basic-income',
    title: 'Universal Basic Income: Safety Net or Disincentive?',
    category: 'Society',
    level: 'Advanced (C1-C2)',
    proStance: 'A basic income reduces insecurity, supports caregiving, and gives people room to retrain or start businesses.',
    conStance: 'A universal payment is too expensive and may weaken targeted public services or reduce the incentive to work.',
    initialAIOpponentMessage: 'Would it not be more responsible to fund healthcare, housing, and education directly instead of sending everyone cash?',
    suggestedPoints: ['Administrative simplicity versus cost', 'Freedom and dignity versus work incentives', 'The effect on wages and essential services']
  }
];

export const CALL_CONTACTS: ICallContact[] = [
  {
    id: 'call-sarah',
    name: 'Sarah - Friendly Colleague',
    role: 'Product Lead @ TechCorp',
    companyOrContext: 'Quick catch-up call before tomorrow’s sprint launch',
    avatar: 'BriefcaseBusiness',
    phoneStatus: 'Online • Mobile',
    scenario: 'Sarah is calling to run through the project deliverables and see if you need any assistance before tomorrow morning’s executive review.',
    initialCallMessage: 'Hey! Glad I caught you. I was just reviewing the slides for tomorrow’s demo—how are things looking on your end?'
  },
  {
    id: 'call-landlord',
    name: 'Mr. Henderson - Landlord',
    role: 'Apartment Building Manager',
    companyOrContext: 'Lease renewal & maintenance check',
    avatar: 'UserRound',
    phoneStatus: 'Online • Landline',
    scenario: 'Mr. Henderson is calling to discuss your tenancy agreement renewal and schedule a plumber visit for the radiator.',
    initialCallMessage: 'Hello there! It’s Mr. Henderson from building 4B. Calling to see if everything is in working order in the flat and whether you received the renewal papers.'
  },
  {
    id: 'call-recruiter',
    name: 'David Mills - Senior Tech Recruiter',
    role: 'Head of Talent Acquisition',
    companyOrContext: 'Initial 10-Minute Phone Screening',
    avatar: 'Laptop',
    phoneStatus: 'Calling...',
    scenario: 'David is conducting a brief introductory phone screen to understand your experience, notice period, and salary expectations.',
    initialCallMessage: 'Hi! Thanks for picking up. I loved your portfolio and wanted to do a quick 5-minute phone sync. Is now still a good time to speak?'
  }
];

export const SENTENCE_EXERCISES: ISentenceExercise[] = [
  {
    id: 'se-1',
    level: 'A1',
    type: 'jumble',
    question: 'Arrange the words to form a polite morning order:',
    jumbledWords: ['a', 'please', 'like', 'would', 'coffee', 'I'],
    correctAnswer: 'I would like a coffee please',
    explanation: '"I would like..." is the standard polite structure in English for making requests.'
  },
  {
    id: 'se-2',
    level: 'A2',
    type: 'cloze',
    question: 'Last night, we _____ to a wonderful Italian restaurant downtown.',
    options: ['go', 'went', 'have gone', 'gone'],
    correctAnswer: 'went',
    explanation: 'We use the simple past "went" because the time anchor "Last night" specifies a completed past action.'
  },
  {
    id: 'se-3',
    level: 'B1',
    type: 'cloze',
    question: 'I have been living in this city _____ three years.',
    options: ['since', 'for', 'during', 'from'],
    correctAnswer: 'for',
    explanation: 'We use "for" to express a duration of time (three years), whereas "since" is used with a specific starting point (e.g., since 2021).'
  },
  {
    id: 'se-4',
    level: 'B2',
    type: 'correction',
    question: 'Spot and fix the error: "Despite of the heavy rain, they decided to go hiking."',
    options: [
      'Despite the heavy rain, they decided to go hiking.',
      'In spite the heavy rain, they decided to go hiking.',
      'Although of the heavy rain, they decided to go hiking.'
    ],
    correctAnswer: 'Despite the heavy rain, they decided to go hiking.',
    explanation: '"Despite" takes a noun phrase directly without the preposition "of". "In spite of" requires "of", but "despite" does not.'
  },
  {
    id: 'se-5',
    level: 'C1',
    type: 'cloze',
    question: 'Not only _____ the presentation brilliantly, but she also secured the client contract on the spot.',
    options: ['she delivered', 'did she deliver', 'she had delivered', 'was she delivering'],
    correctAnswer: 'did she deliver',
    explanation: 'When starting a sentence with negative/restrictive adverbs like "Not only", subject-auxiliary inversion is grammatically required: "did she deliver".'
  },
  {
    id: 'se-6',
    level: 'C2',
    type: 'cloze',
    question: 'His arguments were so _____ that even his staunchest adversaries could find no flaw in his thesis.',
    options: ['cogent', 'specious', 'ephemeral', 'dilatory'],
    correctAnswer: 'cogent',
    explanation: '"Cogent" means clear, logical, and powerfully convincing. "Specious" means superficially plausible but actually wrong.'
  },
  {
    id: 'se-7', level: 'A1', type: 'cloze',
    question: 'There _____ two cafés near my house.',
    options: ['is', 'are', 'am', 'be'], correctAnswer: 'are',
    explanation: 'Use "are" with the plural noun "two cafés".'
  },
  {
    id: 'se-8', level: 'A2', type: 'correction',
    question: 'Choose the correct sentence about a past trip:',
    options: ['I have went to York last weekend.', 'I went to York last weekend.', 'I go to York last weekend.'], correctAnswer: 'I went to York last weekend.',
    explanation: 'A finished time such as "last weekend" takes the past simple: "went".'
  },
  {
    id: 'se-9', level: 'B1', type: 'cloze',
    question: 'If we leave now, we _____ the beginning of the film.',
    options: ['catch', 'will catch', 'caught', 'would catch'], correctAnswer: 'will catch',
    explanation: 'The first conditional uses if + present and will + base verb for a likely result.'
  },
  {
    id: 'se-10', level: 'B1', type: 'correction',
    question: 'Choose the clearest indirect request:',
    options: ['Tell me where is the station.', 'Could you tell me where the station is?', 'Could you tell where is the station?'], correctAnswer: 'Could you tell me where the station is?',
    explanation: 'Indirect questions use statement word order after the question phrase.'
  },
  {
    id: 'se-11', level: 'B2', type: 'cloze',
    question: 'The proposal _____ by the board before the announcement was made.',
    options: ['approved', 'had been approved', 'has approving', 'was approve'], correctAnswer: 'had been approved',
    explanation: 'Use the past perfect passive for an earlier completed action whose focus is the proposal.'
  },
  {
    id: 'se-12', level: 'B2', type: 'correction',
    question: 'Choose the best concession: _____ the cost, the project remains feasible.',
    options: ['Despite', 'Although of', 'In spite'], correctAnswer: 'Despite',
    explanation: 'Despite is followed directly by a noun phrase; in spite requires "of".'
  },
  {
    id: 'se-13', level: 'C1', type: 'cloze',
    question: 'Rarely _____ such a careful analysis of the evidence.',
    options: ['we see', 'do we see', 'we have see', 'seeing we'], correctAnswer: 'do we see',
    explanation: 'Negative adverbials at the beginning of a sentence require subject-auxiliary inversion.'
  },
  {
    id: 'se-14', level: 'C1', type: 'correction',
    question: 'Choose the most diplomatic disagreement:',
    options: ['You are completely wrong.', 'I am not entirely convinced by that interpretation.', 'That interpretation is stupid.'], correctAnswer: 'I am not entirely convinced by that interpretation.',
    explanation: 'Hedging allows you to challenge an idea without attacking the person.'
  },
  {
    id: 'se-15', level: 'C2', type: 'cloze',
    question: 'Were the evidence _____, the conclusion would be difficult to defend.',
    options: ['more compelling', 'most compelling', 'compel', 'compellingly'], correctAnswer: 'more compelling',
    explanation: 'The inverted hypothetical structure "Were..." introduces an unreal condition; the comparative adjective fits the meaning.'
  },
  {
    id: 'se-16', level: 'C2', type: 'correction',
    question: 'Choose the sentence with the most precise register:',
    options: ['The plan is kind of bad.', 'The proposal presents several substantive limitations.', 'The plan is super rubbish.'], correctAnswer: 'The proposal presents several substantive limitations.',
    explanation: 'Formal C2 writing uses precise, measured vocabulary instead of vague intensifiers.'
  },
  {
    id: 'se-17', level: 'A2', type: 'jumble',
    question: 'Arrange the words to ask for directions politely:',
    jumbledWords: ['the', 'Could', 'station', 'you', 'where', 'tell', 'is', 'me'],
    correctAnswer: 'Could you tell me where the station is',
    explanation: 'Use "Could you tell me..." followed by statement word order in the embedded question.'
  },
  {
    id: 'se-18', level: 'B2', type: 'jumble',
    question: 'Arrange the words to make a cautious research claim:',
    jumbledWords: ['appears', 'to', 'suggest', 'the', 'evidence', 'a', 'correlation'],
    correctAnswer: 'The evidence appears to suggest a correlation',
    explanation: '"Appears to suggest" hedges the claim and avoids presenting limited evidence as certainty.'
  }
];

export const ENGLISH_MODES: LearningModes = {
  scenarios: ROLEPLAY_SCENARIOS,
  characters: CHARACTERS,
  debates: DEBATE_TOPICS,
  callContacts: CALL_CONTACTS,
  sentenceExercises: SENTENCE_EXERCISES
};
