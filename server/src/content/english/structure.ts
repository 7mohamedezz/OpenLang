import { Level, Lesson, Unit } from '../types';

type LessonSeed = {
  title: string;
  description: string;
  objective: string;
  grammar: string;
  explanation: string;
  vocabulary: [string, string, string][];
  scenario: { prompt: string; starter: string; questions: string[] };
};

type UnitSeed = { title: string; theme: string; lessons: LessonSeed[] };

type ExtensionFocus = {
  title: string;
  grammar: string;
  explanation: string;
  vocabulary: string[];
};

type EditorialTopic = { title: string; grammar: string; vocabulary: string[] };

const EDITORIAL_TOPICS: Partial<Record<Level['level'], EditorialTopic[][]>> = {
  A1: [
    [
      { title: 'Greeting Someone New', grammar: 'Hello, hi, and polite introductions', vocabulary: ['greeting', 'name', 'welcome', 'friend'] },
      { title: 'Spelling Names', grammar: 'The alphabet and How do you spell...?', vocabulary: ['spell', 'letter', 'surname', 'correct'] },
      { title: 'Personal Information', grammar: 'Question words: what, where, and how old', vocabulary: ['age', 'address', 'email', 'number'] },
      { title: 'Talking About Family', grammar: 'Have got and possessive adjectives', vocabulary: ['parent', 'sister', 'brother', 'family'] },
      { title: 'Describing People', grammar: 'Be + adjective', vocabulary: ['friendly', 'quiet', 'busy', 'tall'] },
      { title: 'My Things', grammar: 'Possessive ’s and whose', vocabulary: ['bag', 'key', 'book', 'owner'] },
      { title: 'Numbers and Prices', grammar: 'Numbers, plurals, and How much...?', vocabulary: ['price', 'pound', 'coin', 'total'] },
      { title: 'A Simple Conversation', grammar: 'Short answers with be', vocabulary: ['question', 'answer', 'same', 'different'] },
      { title: 'At a Reception Desk', grammar: 'Can I...? for simple requests', vocabulary: ['visitor', 'desk', 'passport', 'sign'] },
      { title: 'Review: Introductions', grammar: 'Review of be, have got, and questions', vocabulary: ['introduce', 'repeat', 'understand', 'again'] },
      { title: 'Fixing Common Mistakes', grammar: 'Subject and verb agreement with be', vocabulary: ['mistake', 'correct', 'sentence', 'verb'] },
      { title: 'My Ideal Classmate', grammar: 'And and but in simple descriptions', vocabulary: ['kind', 'helpful', 'patient', 'classmate'] },
      { title: 'Unit Check: Meet and Greet', grammar: 'Integrated introduction practice', vocabulary: ['greeting', 'family', 'address', 'question'] }
    ],
    [
      { title: 'Ordering Breakfast', grammar: 'Can I have...? and please', vocabulary: ['breakfast', 'coffee', 'sandwich', 'please'] },
      { title: 'Choosing a Size', grammar: 'This, that, these, and those', vocabulary: ['size', 'small', 'large', 'colour'] },
      { title: 'Counting Food and Drinks', grammar: 'Some, any, and countable nouns', vocabulary: ['water', 'bread', 'apple', 'bottle'] },
      { title: 'Daily Times', grammar: 'At + time and in the morning', vocabulary: ['morning', 'afternoon', 'evening', 'midnight'] },
      { title: 'My Weekday', grammar: 'Present simple with I, you, and we', vocabulary: ['work', 'study', 'walk', 'relax'] },
      { title: 'He and She at Work', grammar: 'Present simple third-person -s', vocabulary: ['works', 'lives', 'likes', 'starts'] },
      { title: 'Making a Simple Plan', grammar: 'Let’s and Would you like to...?', vocabulary: ['plan', 'tonight', 'tomorrow', 'free'] },
      { title: 'Accepting and Declining', grammar: 'Yes, I’d love to / Sorry, I can’t', vocabulary: ['invite', 'busy', 'maybe', 'sorry'] },
      { title: 'Buying a Ticket', grammar: 'Wh- questions with do', vocabulary: ['ticket', 'single', 'return', 'platform'] },
      { title: 'A Helpful Shop Assistant', grammar: 'There is, there are, and location', vocabulary: ['shelf', 'near', 'behind', 'available'] },
      { title: 'Fixing Routine Sentences', grammar: 'Do/does and base verbs', vocabulary: ['routine', 'question', 'answer', 'usually'] },
      { title: 'My Perfect Weekend', grammar: 'And, but, and because', vocabulary: ['weekend', 'cinema', 'park', 'because'] },
      { title: 'Unit Check: Everyday Needs', grammar: 'Integrated café, shopping, and routine practice', vocabulary: ['order', 'price', 'time', 'plan'] }
    ],
    [
      { title: 'Where Is It?', grammar: 'There is and there are', vocabulary: ['station', 'shop', 'street', 'building'] },
      { title: 'Turn by Turn', grammar: 'Imperatives: go, turn, cross, stop', vocabulary: ['straight', 'corner', 'cross', 'turn'] },
      { title: 'Using a Map', grammar: 'Next to, between, near, and opposite', vocabulary: ['map', 'between', 'near', 'opposite'] },
      { title: 'Taking the Bus', grammar: 'How often and which bus', vocabulary: ['bus', 'stop', 'route', 'wait'] },
      { title: 'At the Train Station', grammar: 'Can and could for requests', vocabulary: ['train', 'departure', 'arrival', 'delay'] },
      { title: 'Finding an Address', grammar: 'Numbers and spelling street names', vocabulary: ['street', 'avenue', 'postcode', 'address'] },
      { title: 'A Small Shopping Problem', grammar: 'I’d like and I need', vocabulary: ['wrong', 'receipt', 'exchange', 'size'] },
      { title: 'Paying for Something', grammar: 'How much is/are...?', vocabulary: ['cash', 'card', 'cost', 'change'] },
      { title: 'Asking for Help', grammar: 'Excuse me and could you...?', vocabulary: ['help', 'lost', 'please', 'explain'] },
      { title: 'Giving Simple Directions', grammar: 'First, then, and finally', vocabulary: ['first', 'then', 'finally', 'arrive'] },
      { title: 'Fixing Place Words', grammar: 'In, on, at, and next to', vocabulary: ['place', 'inside', 'outside', 'corner'] },
      { title: 'My Neighbourhood', grammar: 'There is/are with adjectives', vocabulary: ['neighbourhood', 'quiet', 'park', 'busy'] },
      { title: 'Unit Check: Get Around', grammar: 'Integrated directions and shopping practice', vocabulary: ['direction', 'ticket', 'price', 'help'] }
    ]
  ],
  B2: [
    [
      { title: 'Defining Responsible Innovation', grammar: 'Modal passive: should be regulated / must be tested', vocabulary: ['innovation', 'regulation', 'testing', 'oversight'] },
      { title: 'Who Owns the Data?', grammar: 'Relative clauses in formal argument', vocabulary: ['privacy', 'consent', 'dataset', 'ownership'] },
      { title: 'Bias in Automated Decisions', grammar: 'Cause and effect in complex sentences', vocabulary: ['bias', 'model', 'decision', 'fairness'] },
      { title: 'Jobs in Transition', grammar: 'Future perfect and future continuous', vocabulary: ['workforce', 'training', 'displacement', 'transition'] },
      { title: 'Technology and Trust', grammar: 'Hedging claims with may, tends to, and appears to', vocabulary: ['trust', 'claim', 'transparent', 'uncertain'] },
      { title: 'Designing a Digital Boundary', grammar: 'Needn’t, mustn’t, and don’t have to', vocabulary: ['boundary', 'screen-time', 'distraction', 'habit'] },
      { title: 'A Policy Briefing', grammar: 'Signposting a formal presentation', vocabulary: ['briefing', 'evidence', 'recommendation', 'priority'] },
      { title: 'Responding to an Objection', grammar: 'Concession with even though and nevertheless', vocabulary: ['objection', 'concession', 'benefit', 'risk'] },
      { title: 'The Ethics Panel', grammar: 'Turn-taking and diplomatic interruption', vocabulary: ['panel', 'interrupt', 'clarify', 'position'] },
      { title: 'Summarising a Technology Report', grammar: 'Paraphrase and reported speech', vocabulary: ['summary', 'finding', 'researcher', 'conclusion'] },
      { title: 'Correcting an Overclaim', grammar: 'Degree adverbs and cautious wording', vocabulary: ['overclaim', 'limited', 'significant', 'evidence'] },
      { title: 'Your Position on Progress', grammar: 'Opinion, support, and counterargument', vocabulary: ['position', 'argument', 'counterargument', 'example'] },
      { title: 'Unit Check: Responsible Technology', grammar: 'Integrated B2 debate and presentation practice', vocabulary: ['ethics', 'evidence', 'policy', 'impact'] }
    ],
    [
      { title: 'Reading a Climate Graph', grammar: 'Language for trends and change', vocabulary: ['trend', 'increase', 'decline', 'figure'] },
      { title: 'Costs and Benefits', grammar: 'Although, despite, and while', vocabulary: ['cost', 'benefit', 'investment', 'trade-off'] },
      { title: 'A Fair Transport Proposal', grammar: 'Passive reporting structures', vocabulary: ['transport', 'commuter', 'subsidy', 'emission'] },
      { title: 'Evaluating a Sample', grammar: 'Quantifiers and statistical caution', vocabulary: ['sample', 'survey', 'proportion', 'reliable'] },
      { title: 'Correlation Is Not Causation', grammar: 'Contrast and qualification', vocabulary: ['correlation', 'causation', 'variable', 'factor'] },
      { title: 'Writing a Research Summary', grammar: 'Noun phrases and information density', vocabulary: ['method', 'result', 'limitation', 'abstract'] },
      { title: 'Challenging the Evidence', grammar: 'Could have, may have, and must have', vocabulary: ['evidence', 'assumption', 'alternative', 'explanation'] },
      { title: 'Finding Common Ground', grammar: 'Agreement and partial agreement', vocabulary: ['common ground', 'shared', 'concern', 'principle'] },
      { title: 'A Structured Debate', grammar: 'Framing and rebuttal language', vocabulary: ['rebuttal', 'stance', 'premise', 'conclusion'] },
      { title: 'Explaining a Complex Idea', grammar: 'Definitions, examples, and analogy', vocabulary: ['concept', 'analogy', 'mechanism', 'illustrate'] },
      { title: 'Editing for Accuracy', grammar: 'Articles, prepositions, and collocations', vocabulary: ['edit', 'accuracy', 'collocation', 'draft'] },
      { title: 'A Reasoned Recommendation', grammar: 'Conditionals for policy choices', vocabulary: ['recommendation', 'outcome', 'condition', 'feasible'] },
      { title: 'Unit Check: Evidence and Debate', grammar: 'Integrated research and persuasion practice', vocabulary: ['data', 'argument', 'source', 'conclusion'] }
    ],
    [
      { title: 'The Cost of Delay', grammar: 'Mixed conditionals for present consequences', vocabulary: ['delay', 'consequence', 'deadline', 'pressure'] },
      { title: 'Clarifying Ownership', grammar: 'Causative have and get', vocabulary: ['ownership', 'responsibility', 'delegate', 'deliver'] },
      { title: 'Negotiating Priorities', grammar: 'Would rather, would prefer, and hypothetical offers', vocabulary: ['priority', 'resource', 'constraint', 'offer'] },
      { title: 'A Difficult Compromise', grammar: 'Concession and diplomatic hedging', vocabulary: ['compromise', 'condition', 'concession', 'equitable'] },
      { title: 'Managing a Disagreement', grammar: 'Reported speech in conflict summaries', vocabulary: ['disagreement', 'account', 'misunderstanding', 'resolve'] },
      { title: 'A Proposal with Numbers', grammar: 'Approximation and precise comparison', vocabulary: ['estimate', 'forecast', 'margin', 'return'] },
      { title: 'Handling a Hostile Question', grammar: 'Reframing and indirect answers', vocabulary: ['hostile', 'reframe', 'question', 'concern'] },
      { title: 'The Persuasive Opening', grammar: 'Cleft sentences for focus', vocabulary: ['opening', 'audience', 'purpose', 'message'] },
      { title: 'The Persuasive Close', grammar: 'Parallel structures and calls to action', vocabulary: ['close', 'action', 'commitment', 'next step'] },
      { title: 'Executive Summary', grammar: 'Compressing a long argument', vocabulary: ['executive', 'summary', 'decision', 'recommend'] },
      { title: 'Repairing a Broken Message', grammar: 'Reference, cohesion, and pronouns', vocabulary: ['repair', 'cohesion', 'reference', 'ambiguity'] },
      { title: 'Your Negotiation Strategy', grammar: 'First, second, and mixed conditionals', vocabulary: ['strategy', 'leverage', 'fallback', 'objective'] },
      { title: 'Unit Check: Lead and Negotiate', grammar: 'Integrated B2 leadership simulation', vocabulary: ['leadership', 'proposal', 'compromise', 'decision'] }
    ]
  ]
};

// Every unit gets a complete 15-lesson progression. These are deliberately
// different practice lenses, not duplicated copies of lesson one.
const EXTENSION_FOCUSES: ExtensionFocus[] = [
  { title: 'Key Language', grammar: 'Core expressions in context', explanation: 'Notice which expressions are natural for this situation and reuse them in a complete sentence.', vocabulary: ['clarify', 'phrase', 'context', 'response'] },
  { title: 'Listening for Detail', grammar: 'Question forms and short answers', explanation: 'Listen for the exact detail that changes the meaning of a question or reply.', vocabulary: ['detail', 'confirm', 'exactly', 'repeat'] },
  { title: 'Grammar in Context', grammar: 'Choosing the right tense or structure', explanation: 'Choose grammar from the meaning and time relationship, not from a word-for-word translation.', vocabulary: ['habit', 'event', 'result', 'contrast'] },
  { title: 'Useful Collocations', grammar: 'Natural verb and noun combinations', explanation: 'Common words appear in preferred combinations; learning the whole phrase improves fluency.', vocabulary: ['make', 'take', 'reach', 'raise'] },
  { title: 'Comparing Options', grammar: 'Comparatives and qualified comparisons', explanation: 'Use precise comparison language to show degree, limits, and exceptions.', vocabulary: ['advantage', 'drawback', 'whereas', 'relative'] },
  { title: 'Causes and Results', grammar: 'Cause-and-effect connectors', explanation: 'Link a cause to its result with because, therefore, consequently, and as a result.', vocabulary: ['cause', 'impact', 'therefore', 'outcome'] },
  { title: 'Problems and Solutions', grammar: 'Modals for possibility and advice', explanation: 'Use may, might, could, should, and must to distinguish options from obligations.', vocabulary: ['obstacle', 'solution', 'risk', 'recommend'] },
  { title: 'Tone and Register', grammar: 'Formal and informal alternatives', explanation: 'Adapt vocabulary and sentence length to the relationship, purpose, and audience.', vocabulary: ['formal', 'casual', 'polite', 'appropriate'] },
  { title: 'Role-play Practice', grammar: 'Turn-taking and follow-up questions', explanation: 'Good conversations respond to what was said and keep the exchange moving forward.', vocabulary: ['negotiate', 'interrupt', 'agree', 'clarify'] },
  { title: 'Summarising Clearly', grammar: 'Signposting and paraphrase', explanation: 'A strong summary selects the main point and removes distracting details.', vocabulary: ['summary', 'main point', 'briefly', 'overall'] },
  { title: 'Correct the Message', grammar: 'Common errors for this level', explanation: 'Correct errors by checking agreement, word order, tense, and the intended meaning.', vocabulary: ['error', 'accurate', 'revise', 'meaning'] },
  { title: 'Give Your View', grammar: 'Stating and supporting an opinion', explanation: 'A convincing opinion includes a reason, an example, and a response to another view.', vocabulary: ['opinion', 'reason', 'example', 'however'] },
  { title: 'Unit Review', grammar: 'Integrated review of the unit language', explanation: 'Combine the unit structures flexibly in a realistic task rather than recalling isolated rules.', vocabulary: ['review', 'integrate', 'fluency', 'progress'] }
];

const LEVEL_GRAMMAR: Record<Level['level'], string[]> = {
  A1: ['There is/are and basic descriptions', 'Wh- questions and short answers', 'Present simple questions and negatives', 'Common verb-noun phrases', 'Basic adjectives and than', 'Because and so', 'Can/cannot for ability and requests', 'Polite and casual greetings', 'Question words for conversations', 'And, but, and then', 'Word order and subject-verb agreement', 'I think and because', 'Review of A1 sentence patterns'],
  A2: ['There was/were and past descriptions', 'Past simple questions and short answers', 'Past simple versus present simple', 'Common travel and service collocations', 'Comparatives and superlatives', 'Because, so, and although', 'Should, could, and have to', 'Formal requests and casual suggestions', 'Follow-up questions in conversation', 'Sequencing events with first and then', 'Past-tense accuracy and word order', 'In my opinion and for example', 'Review of A2 time and purpose forms'],
  B1: ['Present perfect for experience', 'Indirect questions in service situations', 'Present perfect versus past simple', 'Make, do, take, and reach collocations', 'Comparatives with modifiers', 'Although, therefore, and as a result', 'Modals of probability and advice', 'Formal versus conversational register', 'Turn-taking and clarification questions', 'Reported speech for summaries', 'Relative clauses and reference', 'First conditional for recommendations', 'Review of B1 complex sentences'],
  B2: ['Modal passive and agent focus', 'Inversion for emphasis', 'Concession with although and despite', 'Academic and professional collocations', 'Qualified comparisons and exceptions', 'Cause, consequence, and logical sequence', 'Modals of deduction and obligation', 'Formal register and stance markers', 'Negotiation language and turn-taking', 'Hedging in summaries', 'Relative clauses and reduced clauses', 'Mixed conditionals for consequences', 'Review of B2 argument structures'],
  C1: ['Hedging and diplomatic qualification', 'Negative inversion and emphasis', 'Concession with complex clauses', 'Nominalisation and academic collocations', 'Gradable adjectives and fine distinctions', 'Causal reasoning across paragraphs', 'Modals of criticism and inference', 'Register, politeness, and power', 'Discourse markers for negotiation', 'Paraphrase and information density', 'Reduced relative and participial clauses', 'Conditionals for hypothetical policy', 'Review of C1 precision and control'],
  C2: ['Qualification and parallel argument', 'Hypothetical inversion and counterfactuals', 'Concession and rhetorical balance', 'Idiomatic and literary collocations', 'Lexical nuance and scalar meaning', 'Causal framing and implication', 'Modality, certainty, and evidential distance', 'Register shifts and authorial voice', 'Pragmatics of interruption and repair', 'Compression through ellipsis and paraphrase', 'Participial clauses and rhythm', 'Rhetorical conditionals and objections', 'Review of C2 style and precision']
};

const GLOSSARY: Record<string, string> = {
  address: 'The place where someone lives or receives post.', job: 'The work a person does to earn money.', 'phone number': 'A series of digits used to call someone.', family: 'The people related to or cared for by someone.',
  country: 'A nation with its own territory and government.', city: 'A large and usually busy town.', hometown: 'The town or city where someone grew up.', capital: 'The main city where a country’s government is based.',
  menu: 'A list of food and drinks available in a restaurant or café.', medium: 'A size between small and large.', receipt: 'A paper or digital record of a purchase.', 'oat milk': 'A drink made from oats, often used in coffee.',
  'wake up': 'To stop sleeping and become conscious.', usually: 'In the way that happens most of the time.', 'start work': 'To begin a period of working.', 'go to bed': 'To go to a bed in order to sleep.',
  'turn left': 'To change direction towards the left side.', 'go straight': 'To continue forward without turning.', corner: 'The point where two streets or sides meet.', opposite: 'Directly across from something.', size: 'How large or small something is.', cheap: 'Costing relatively little money.', expensive: 'Costing a lot of money.', change: 'Money returned after paying more than the price.',
  visited: 'Went to a place for a short time.', arrived: 'Reached a place at the end of a journey.', delicious: 'Having a very pleasant taste.', souvenir: 'Something bought or kept to remember a place or event.', journey: 'The act of travelling from one place to another.', delay: 'A period when something happens later than planned.', beautiful: 'Very attractive or pleasing to look at.', unforgettable: 'So memorable that it cannot easily be forgotten.',
  landmark: 'A noticeable place or object used to help find a location.', crossroads: 'A place where two or more roads cross.', behind: 'At or towards the back of something.', entrance: 'A place or door used to enter a building.', headache: 'Pain felt in the head.', appointment: 'An arranged time to meet someone or receive a service.', rest: 'A period of relaxing or stopping activity.', medicine: 'A substance used to treat an illness.',
  available: 'Free or ready to be used at a particular time.', instead: 'As an alternative to something else.', prefer: 'To like one thing more than another.', rather: 'More willingly or preferably.', spicy: 'Having a strong, hot flavour.', outdoors: 'In the open air, outside buildings.',
  experience: 'Knowledge or skill gained by doing something.', strength: 'A quality or ability that makes someone effective.', achievement: 'Something successfully completed after effort.', reliable: 'Able to be trusted to do what is expected.', deadline: 'The latest time by which something must be completed.', burnout: 'Extreme tiredness caused by prolonged stress or work.', flexible: 'Able to change or adapt easily.', workload: 'The amount of work someone has to do.',
  source: 'A person, document, or place that provides information.', evidence: 'Facts or information used to support a claim.', claim: 'A statement that something is true, especially without proof.', option: 'One possible choice among several.', consequence: 'A result that follows an action or decision.', afford: 'To have enough money or time for something.', priority: 'Something treated as more important than other things.',
  automation: 'The use of machines or software to perform work automatically.', disruption: 'A problem that interrupts a process or service.', 'algorithmic bias': 'An unfair result caused by assumptions or data in an algorithm.', safeguard: 'A measure that protects people or prevents harm.', monetisation: 'The process of earning money from a product or service.', 'attention span': 'The length of time someone can focus on something.', addictive: 'Likely to create a strong and difficult-to-control desire to continue.', 'notification fatigue': 'Stress or loss of focus caused by receiving too many alerts.',
  emissions: 'Gases or particles released into the air, especially by industry or transport.', incentive: 'Something that encourages a person to act.', 'trade-off': 'A situation where gaining one benefit requires accepting a disadvantage.', feasible: 'Possible and practical to achieve.', finding: 'A result discovered through research or investigation.', sample: 'A smaller group chosen to represent a larger population.', correlation: 'A relationship in which two things change together.', limitation: 'A weakness or boundary that reduces what something can show.',
  mediate: 'To help people in a disagreement reach an agreement.', compromise: 'An agreement in which each side accepts less than it wanted.', accountability: 'Responsibility for decisions and their results.', misunderstanding: 'A failure to understand someone or something correctly.', signpost: 'A word or phrase that shows how an argument is organised.', stakeholder: 'A person or group affected by a decision or project.', compelling: 'Very convincing or able to hold attention.', proposal: 'A plan or suggestion offered for consideration.',
  concession: 'Something accepted or given up to reach an agreement.', equitable: 'Fair and impartial, especially to different groups.', caveat: 'A warning or condition attached to an idea or agreement.', impasse: 'A point where progress is impossible because sides cannot agree.', counterproductive: 'Having the opposite effect from the one intended.', diplomatic: 'Careful and tactful when dealing with sensitive issues.', leverage: 'Power used to influence a person or situation.', premise: 'An idea or statement on which an argument is based.', fallacy: 'A mistake in reasoning that makes an argument unsound.', nuance: 'A small but important difference in meaning or feeling.', substantiate: 'To support a claim with evidence.',
  framing: 'The way an issue is presented so that it is understood in a particular way.', agency: 'The ability to make choices and act independently.', implication: 'An idea suggested without being stated directly.', discourse: 'Language used in a particular social or professional context.', understatement: 'A deliberate presentation of something as less important or serious than it is.', sarcasm: 'Language that says the opposite of the intended meaning, often mockingly.', subtext: 'An implied meaning beneath the direct words.', ambiguous: 'Open to more than one possible interpretation.', evocative: 'Bringing strong images, memories, or feelings to mind.', motif: 'A repeated idea, image, or pattern in a work.', perspective: 'A particular way of viewing or understanding something.', ambivalent: 'Having mixed or uncertain feelings about something.',
  ontological: 'Relating to the nature of being or existence.', continuity: 'The quality of continuing without interruption.', substrate: 'The underlying material or system on which something exists.', emergent: 'Developing from simpler parts but not present in them separately.', consciousness: 'A person’s awareness of themselves and their surroundings.', replicate: 'To make an exact or very close copy.', embodiment: 'A physical form or expression of an idea.', subjective: 'Based on personal feelings or experience rather than external fact.', rhetoric: 'The art of using language effectively to persuade or influence.', manipulation: 'The unfair or deceptive control of a person or situation.', consent: 'Permission given freely and knowingly.', credibility: 'The quality of being trusted or believed.', cadence: 'The rhythm and flow of spoken or written language.', resonance: 'A quality that creates a strong emotional response or connection.', imperative: 'An urgent need or command.', legacy: 'The lasting effect or achievement left for the future.', deadpan: 'Deliberately emotionless, especially for humorous effect.', litotes: 'Understatement made by expressing a positive idea through a negative one.', sardonic: 'Showing mocking, bitter, or cynical humour.', innuendo: 'An indirect suggestion, often about something sensitive or humorous.',
  clarify: 'To make an idea or statement easier to understand.', phrase: 'A small group of words that functions as part of a sentence.', context: 'The situation or information that helps explain meaning.', response: 'Something said or done as an answer or reaction.', detail: 'A small fact or feature of a larger situation.', confirm: 'To show that information is true or correct.', exactly: 'In a precise or completely accurate way.', repeat: 'To say or do something again.', habit: 'A regular action or behaviour that is repeated.', event: 'Something that happens, especially an important occasion.', result: 'What happens because of an action or situation.', contrast: 'A clear difference between two things.', make: 'To create, produce, or cause something.', take: 'To carry, accept, or use something depending on context.', reach: 'To arrive at a place or achieve a goal.', raise: 'To lift something or increase an amount.', advantage: 'A condition that makes success more likely.', drawback: 'A disadvantage or negative feature.', whereas: 'A word used to contrast two facts or situations.', relative: 'Considered in relation to something else.', cause: 'A person, event, or thing that makes something happen.', impact: 'A strong effect or influence.', therefore: 'For that reason; as a result.', outcome: 'The final result of an action or process.', obstacle: 'Something that makes progress difficult.', solution: 'A way of solving a problem.', risk: 'The possibility of harm, loss, or failure.', recommend: 'To suggest something as a good choice.', formal: 'Suitable for official, serious, or professional situations.', casual: 'Relaxed and informal.', polite: 'Showing respect and good manners.', appropriate: 'Suitable for a particular purpose or situation.', negotiate: 'To discuss in order to reach an agreement.', interrupt: 'To stop someone while they are speaking or doing something.', agree: 'To have the same opinion or accept a proposal.', summary: 'A short statement of the main points.', 'main point': 'The most important idea in a discussion or text.', briefly: 'For a short time or using few words.', overall: 'Considering everything together.', error: 'A mistake or incorrect part.', accurate: 'Correct and free from mistakes.', revise: 'To change or improve something after checking it.', meaning: 'What a word, phrase, or action expresses.', opinion: 'A belief or judgement about something.', reason: 'A cause or explanation for an action or belief.', however: 'A word used to introduce a contrast.'
};

const EDITORIAL_GLOSSARY: Record<string, string> = {
  greeting: 'Words used when meeting or welcoming someone.', name: 'The word or words used to identify a person.', welcome: 'A friendly way to greet someone or show that they are accepted.', friend: 'A person you know well and like.', spell: 'To say or write the letters of a word in order.', letter: 'A written symbol used in an alphabet.', surname: 'The family name shared by members of a family.', correct: 'Right or free from mistakes.', age: 'The number of years someone has lived.', email: 'A message sent electronically.', parent: 'A mother or father.', brother: 'A male sibling.', sister: 'A female sibling.', friendly: 'Kind and pleasant towards other people.', quiet: 'Making very little noise.', busy: 'Having a lot to do or being in use.', tall: 'Having greater than average height.', key: 'A small object used to open or lock something.', book: 'A set of written or printed pages bound together.', owner: 'The person who possesses something.', price: 'The amount of money needed to buy something.', pound: 'A unit of British currency.', coin: 'A small, flat piece of metal used as money.', total: 'The complete amount after numbers or prices are added.',
  breakfast: 'The first meal of the day.', sandwich: 'Food made with filling between slices of bread.', please: 'A polite word used when asking for something.', small: 'Not large in size.', large: 'Greater than average in size.', colour: 'The quality that we see as red, blue, green, and so on.', water: 'The clear liquid people drink and use every day.', bread: 'A baked food made from flour and water.', apple: 'A round fruit with firm flesh and a skin.', bottle: 'A container, usually with a narrow neck, for liquids.', work: 'An activity done to earn money or achieve a result.', study: 'To spend time learning about a subject.', walk: 'To move on foot.', relax: 'To rest and become less tense.', plan: 'An arrangement for what will happen in the future.', tonight: 'During the evening or night of today.', tomorrow: 'On the day after today.', free: 'Not busy or available to do something.', invite: 'To ask someone to come to an event or place.', maybe: 'Possibly, but not certainly.', ticket: 'A small document or digital code that gives access to travel or an event.', platform: 'The raised area beside a railway track where passengers wait.', route: 'The way from one place to another.', passport: 'An official document used to identify a traveller.', departure: 'The act of leaving, especially at the start of a journey.', arrival: 'The act of reaching a place.', exchange: 'To give one thing and receive another in return.', cash: 'Money in the form of notes and coins.', card: 'A plastic or digital method of making a payment.', cost: 'The amount of money needed to buy or do something.', help: 'To make something easier for someone.', explain: 'To make an idea or situation clear.', neighbourhood: 'The area of a town where people live.', park: 'A public green area used for recreation.',
  innovation: 'A new idea, method, or product.', regulation: 'An official rule made to control an activity.', testing: 'The process of checking whether something works or is safe.', oversight: 'Careful supervision to make sure something is done correctly.', privacy: 'The right to keep personal information or activities from public view.', consent: 'Permission given freely and knowingly.', dataset: 'A collection of related information used for analysis.', ownership: 'The state of possessing or being responsible for something.', bias: 'An unfair preference that affects a judgement or result.', model: 'A system used to represent or predict how something works.', decision: 'A choice made after considering possibilities.', fairness: 'The quality of treating people equally and reasonably.', workforce: 'All the people available to work in an organisation or economy.', training: 'Learning that develops a skill or prepares someone for work.', displacement: 'The act of forcing someone or something out of its usual place.', transition: 'A change from one state, system, or situation to another.', trust: 'Belief that someone or something is reliable or honest.', transparent: 'Open and easy to understand rather than hidden.', uncertain: 'Not known, decided, or reliable.', boundary: 'A limit that defines what is acceptable or included.', 'screen-time': 'The amount of time spent using a screen-based device.', distraction: 'Something that takes attention away from the main task.', habit: 'A regular action or behaviour that is repeated.', briefing: 'A short meeting or report giving essential information.', recommendation: 'Advice about what someone should choose or do.', priority: 'Something treated as more important than other things.', objection: 'A reason for disagreeing with or opposing something.', benefit: 'A helpful or positive result.', panel: 'A group of people discussing a topic publicly.', position: 'A person’s opinion or stance on an issue.', summary: 'A short statement of the main points.', researcher: 'A person who studies a subject systematically.', conclusion: 'A judgement or result reached after considering information.', overclaim: 'A statement that presents evidence as stronger than it really is.', limited: 'Restricted in size, amount, or range.', significant: 'Important or large enough to matter.', counterargument: 'An argument made against another argument.', data: 'Facts or information used for analysis.', ethics: 'Principles about what is morally right and fair.', policy: 'An official plan or set of rules used to guide decisions.', argument: 'A reason or set of reasons supporting a viewpoint.', leadership: 'The ability to guide people or an organisation.',
  trend: 'A general direction in which something changes.', increase: 'A rise in amount, number, or level.', decline: 'A decrease in amount, number, or quality.', figure: 'A number or amount shown in information or a report.', investment: 'Money, time, or effort put into something for a future benefit.', commuter: 'A person who regularly travels between home and work.', subsidy: 'Money provided to reduce the cost of something.', variable: 'A factor that can change in an experiment or situation.', factor: 'A circumstance that contributes to a result.', common: 'Shared by or belonging to many people or things.', shared: 'Used, experienced, or owned by more than one person.', concern: 'A worry or matter that needs attention.', principle: 'A basic belief or rule that guides behaviour.', stance: 'A clear position or attitude on an issue.', premise: 'An idea or statement on which an argument is based.', concept: 'An abstract idea or general understanding.', analogy: 'A comparison used to explain an idea.', mechanism: 'The process or system that makes something happen.', illustrate: 'To explain or show something using an example.', edit: 'To change writing to improve its accuracy or quality.', draft: 'An early version of a piece of writing.', resource: 'A useful supply of money, time, people, or materials.', constraint: 'A limit that restricts what can be done.', fallback: 'A second plan used if the first plan fails.', objective: 'The result or goal that someone is trying to achieve.'
};

const CATALOG: Record<string, UnitSeed[]> = {
  A1: [
    { title: 'Meeting People & Introductions', theme: 'Social Foundations', lessons: [
      seed('Personal Details', 'Share your age, job, and where you live.', 'Give three simple facts about yourself.', 'Subject pronouns and possessive adjectives', 'Use I/my, you/your, he/his and she/her to connect people with information.', ['address', 'job', 'phone number', 'family'], 'You are filling out a simple registration form at a community centre.', 'My name is Alex. I am a designer and I live near the station.'),
      seed('Countries, Cities & Nationalities', 'Say where you are from and describe your home city.', 'Use from, in, and basic nationality words accurately.', 'Prepositions of place: from and in', 'Use from for origin and in for the place where someone lives.', ['country', 'city', 'hometown', 'capital'], 'A new friend asks about your home town.', 'I am from Canada, but I live in London now.')
    ]},
    { title: 'Everyday Needs', theme: 'Daily Interactions', lessons: [
      seed('At the Coffee Shop', 'Order a drink, choose a size, and ask for the price.', 'Make a polite order with one change.', 'Polite requests with can and would like', 'Can I have...? and I would like... are friendly ways to ask for food or drinks.', ['menu', 'medium', 'receipt', 'oat milk'], 'You are ordering breakfast in a busy café.', 'Could I have a medium coffee and a croissant, please?'),
      seed('My Daily Routine', 'Talk about regular activities and times.', 'Describe four parts of your weekday.', 'Present simple: affirmative sentences', 'Use the present simple for routines and add -s with he, she, and it.', ['wake up', 'usually', 'start work', 'go to bed'], 'A classmate asks what your normal weekday looks like.', 'I usually wake up at seven and start work at eight.')
    ]},
    { title: 'Getting Around', theme: 'Survival English', lessons: [
      seed('Asking for Directions', 'Find a station, shop, or public building.', 'Ask for and follow two simple directions.', 'Imperatives and place prepositions', 'Use go, turn, and cross for instructions; use next to, opposite, and near for locations.', ['turn left', 'go straight', 'corner', 'opposite'], 'You are lost and need to find the nearest train station.', 'Excuse me, where is the station? Go straight and turn left at the corner.'),
      seed('Shopping for Essentials', 'Ask about prices, sizes, and colours.', 'Buy one item and check the total price.', 'This, that, these, and those', 'Use this/these for things near you and that/those for things farther away.', ['size', 'cheap', 'expensive', 'change'], 'You are buying a jacket in a small clothing shop.', 'How much is this jacket? Do you have it in a larger size?')
    ]}
  ],
  A2: [
    { title: 'Memories & Past Experiences', theme: 'Storytelling Foundations', lessons: [
      seed('A Weekend Away', 'Describe a recent trip and the things you did.', 'Tell a short story using five past-tense verbs.', 'Past simple: regular and irregular verbs', 'Use the past simple for completed events; remember common forms such as went, saw, and had.', ['visited', 'arrived', 'delicious', 'souvenir'], 'A colleague asks about your weekend.', 'I went to Brighton, walked along the beach, and bought a small souvenir.'),
      seed('A Memorable Trip', 'Describe a journey, the weather, and your reactions.', 'Give a clear sequence of events from a holiday.', 'Past simple questions and negatives', 'Use did for past questions and did not for negatives; the main verb returns to its base form.', ['journey', 'delay', 'beautiful', 'unforgettable'], 'You are showing travel photos to a friend.', 'Did you enjoy the trip? Yes, but our train was delayed for two hours.')
    ]},
    { title: 'City Life & Services', theme: 'Practical Independence', lessons: [
      seed('Finding Your Way', 'Ask for directions and understand landmarks.', 'Explain a route using sequence words.', 'Imperatives and sequencing: first, then, finally', 'Sequence words make directions easier to follow and help the listener build a mental map.', ['landmark', 'crossroads', 'behind', 'entrance'], 'A visitor asks how to reach the central library.', 'First, go past the bank. Then turn right; the library is behind the museum.'),
      seed('At the Doctor’s', 'Explain common symptoms and understand simple advice.', 'Describe a problem and follow three instructions.', 'Have got and should for advice', 'Use I have got for symptoms and you should for recommendations.', ['headache', 'appointment', 'rest', 'medicine'], 'You are explaining a mild illness to a doctor.', 'I have got a headache. You should rest and drink plenty of water.')
    ]},
    { title: 'Plans & Preferences', theme: 'Social Confidence', lessons: [
      seed('Making Arrangements', 'Arrange a meeting and change the time politely.', 'Suggest a plan and agree on a time.', 'Be going to and present continuous for plans', 'Use be going to for intentions and the present continuous for fixed arrangements.', ['available', 'appointment', ' How about', 'instead'], 'You need to move a meeting to another day.', 'I am meeting Sam on Friday, but I am going to call him tonight to confirm.'),
      seed('Food, Hobbies & Preferences', 'Talk about what you like and dislike.', 'Compare two activities and give a reason.', 'Like, love, hate + -ing', 'After like, love, and hate, use a verb ending in -ing to describe activities.', ['prefer', 'rather', 'spicy', 'outdoors'], 'A new friend wants to choose a weekend activity.', 'I prefer hiking because I enjoy being outdoors.')
    ]}
  ],
  B1: [
    { title: 'Work & Ambition', theme: 'Professional Growth', lessons: [
      seed('The Job Interview', 'Present your experience and strengths clearly.', 'Answer three common interview questions with examples.', 'Present perfect and past simple', 'Use the present perfect for experience and the past simple for a finished time or event.', ['experience', 'strength', 'achievement', 'reliable'], 'You are interviewing for an international project role.', 'I have managed small teams, and last year I delivered a project two weeks early.'),
      seed('Work-Life Balance', 'Discuss workload, routines, and boundaries.', 'Explain one problem and propose two solutions.', 'Modals for advice and obligation', 'Use should for advice, must for strong obligation, and do not have to when something is optional.', ['deadline', 'burnout', 'flexible', 'workload'], 'You are discussing a healthier schedule with your manager.', 'We should set clearer deadlines, and people should not have to answer messages at night.')
    ]},
    { title: 'Travel Problems & Solutions', theme: 'Crisis Handling', lessons: [
      seed('A Delayed Flight', 'Handle a delay while staying polite and firm.', 'Explain a problem and ask for a practical solution.', 'Polite indirect questions', 'Could you tell me...? and I was wondering if... soften requests in stressful situations.', ['boarding pass', 'connection', 'compensation', 'rebook'], 'Your flight is delayed and you may miss a connection.', 'I was wondering if you could rebook me on the next available flight.'),
      seed('Lost Baggage', 'Report missing luggage and provide useful details.', 'Describe an item and give contact information accurately.', 'Relative clauses with who, which, and that', 'Relative clauses add identifying information without starting a new sentence.', ['luggage', 'claim', 'valuable', 'deliver'], 'Your suitcase has not appeared at baggage reclaim.', 'It is the black suitcase that has a red tag on the handle.')
    ]},
    { title: 'Opinions & Decisions', theme: 'Independent Thinking', lessons: [
      seed('News and Information', 'Summarise a short report and discuss reliability.', 'Separate facts from opinions in a conversation.', 'Reported speech: say and tell', 'Use reported speech to explain what another person or source said.', ['source', 'evidence', 'claim', 'reliable'], 'A friend asks whether an online story is trustworthy.', 'The article claims the plan will work, but it does not provide enough evidence.'),
      seed('Choices and Consequences', 'Discuss options and predict likely results.', 'Recommend one option with two reasons.', 'First conditional', 'Use if + present for a possible condition and will + verb for its likely result.', ['option', 'consequence', 'afford', 'priority'], 'Your team must choose between two project plans.', 'If we choose the cheaper option, we will have more money for testing.')
    ]}
  ],
  B2: [
    { title: 'Technology & Social Ethics', theme: 'Contemporary Debates', lessons: [
      seed('Artificial Intelligence: Tool or Threat?', 'Examine productivity gains alongside social and employment risks.', 'Present a balanced argument with a clear position.', 'Passive voice with modals', 'Use modal passives to focus on actions and consequences: jobs could be displaced; safeguards must be introduced.', ['automation', 'disruption', 'algorithmic bias', 'safeguard'], 'You are speaking on a panel about generative AI.', 'While productivity may be increased, strong safeguards must be introduced before deployment.'),
      seed('The Attention Economy', 'Analyse how platforms compete for attention.', 'Explain two causes and two consequences using precise links.', 'Inversion for emphasis', 'Not only does... but it also... gives strong emphasis to two connected points.', ['monetisation', 'attention span', 'addictive', 'notification fatigue'], 'You are advising a university on digital wellbeing.', 'Not only does constant interruption reduce focus, but it also affects sleep.'),
    ]},
    { title: 'Public Debate & Evidence', theme: 'Reasoned Persuasion', lessons: [
      seed('Climate Policy Trade-offs', 'Compare environmental action with economic concerns.', 'Defend a policy while acknowledging a serious objection.', 'Concession clauses: although, despite, whereas', 'Concession clauses show that you understand an opposing point before returning to your argument.', ['emissions', 'incentive', 'trade-off', 'feasible'], 'You are debating a city transport proposal.', 'Although the transition will be expensive, the long-term health benefits are difficult to ignore.'),
      seed('Reading Research Critically', 'Evaluate claims, methods, and limitations in a report.', 'Summarise findings without overstating certainty.', 'Hedging with may, tends to, and appears to', 'Academic claims are often qualified because evidence supports likelihood rather than absolute certainty.', ['finding', 'sample', 'correlation', 'limitation'], 'You are presenting a study to colleagues.', 'The findings appear to suggest a correlation, although the sample was relatively small.'),
    ]},
    { title: 'Leadership & Negotiation', theme: 'High-Stakes Communication', lessons: [
      seed('Resolving a Team Conflict', 'Mediate disagreement and move a team toward action.', 'Reframe two positions and propose a fair compromise.', 'Mixed conditionals', 'Mixed conditionals connect an unreal past decision with a present result: If we had planned better, we would not be under pressure now.', ['mediate', 'compromise', 'accountability', 'misunderstanding'], 'Two departments disagree about responsibility for a missed deadline.', 'If we had clarified ownership earlier, we would not be having this dispute now.'),
      seed('A Persuasive Presentation', 'Structure a presentation for a professional audience.', 'Open, signpost, support, and close a persuasive argument.', 'Cleft sentences for focus', 'Cleft sentences highlight the most important part of a message: What matters most is...; It is X that...', ['signpost', 'stakeholder', 'compelling', 'proposal'], 'You are presenting a proposal to senior stakeholders.', 'What matters most is that the proposal solves the underlying problem, not just the visible symptom.'),
    ]}
  ],
  C1: [
    { title: 'Executive Diplomacy', theme: 'Strategic Influence', lessons: [
      seed('Merger and Compromise', 'Reconcile conflicting priorities during a high-stakes negotiation.', 'Use diplomatic hedging to protect a non-negotiable interest.', 'Hedging and qualifying language', 'Hedging makes a firm position collaborative: it would be preferable, we might consider, it is essential that.', ['concession', 'equitable', 'caveat', 'impasse'], 'You represent a studio negotiating autonomy after an acquisition.', 'We might be prepared to compromise on branding, provided that engineering autonomy is protected.'),
      seed('The Difficult Stakeholder', 'Challenge an influential stakeholder without escalating tension.', 'Disagree precisely while keeping the relationship constructive.', 'Inversion after negative adverbials', 'Under no circumstances and rarely can move to the front and require auxiliary inversion for emphasis.', ['stakeholder', 'counterproductive', 'diplomatic', 'leverage'], 'A senior stakeholder proposes a risky shortcut.', 'Under no circumstances should we present an untested forecast as a settled fact.')
    ]},
    { title: 'Rhetoric & Critical Thought', theme: 'Nuanced Argument', lessons: [
      seed('Exposing a Weak Argument', 'Identify assumptions and logical gaps in a public argument.', 'Question a premise without sounding dismissive.', 'Question forms for clarification and challenge', 'Carefully framed questions can test logic while keeping the speaker open to revision.', ['premise', 'fallacy', 'nuance', 'substantiate'], 'You are responding to a claim in a public discussion.', 'What evidence would lead us to revise that assumption?'),
      seed('Language, Power & Framing', 'Analyse how word choice changes the perceived meaning of an issue.', 'Compare two framings and explain their implications.', 'Nominalisation and register', 'Nominalisation creates formal style but can hide agency; use it deliberately rather than automatically.', ['framing', 'agency', 'implication', 'discourse'], 'You are editing a policy document for clarity and fairness.', 'The phrase “mistakes were made” obscures who made the decisions and how they can be corrected.')
    ]},
    { title: 'Culture & Interpretation', theme: 'Subtext and Meaning', lessons: [
      seed('Irony Across Cultures', 'Interpret understatement, irony, and indirect disagreement.', 'Explain why a sentence may mean more than it says.', 'Pragmatics and implied meaning', 'Meaning depends on context, shared knowledge, tone, and what a speaker chooses not to say.', ['understatement', 'sarcasm', 'subtext', 'ambiguous'], 'A colleague says “That went brilliantly” after an obvious failure.', 'Given the context and tone, the praise is probably ironic rather than sincere.'),
      seed('A Literary Passage', 'Discuss style, viewpoint, and emotional effect in prose.', 'Support an interpretation with precise textual observations.', 'Participial clauses and sentence variety', 'Participial clauses compress background information and help create a controlled literary rhythm.', ['evocative', 'motif', 'perspective', 'ambivalent'], 'You are leading a book-club discussion of a modern novel.', 'Having lost trust in the narrator, the reader begins to question every apparently simple detail.')
    ]}
  ],
  C2: [
    { title: 'Philosophy & Identity', theme: 'Epistemology and Metaphysics', lessons: [
      seed('The Ship of Theseus', 'Examine identity, continuity, and change through a philosophical paradox.', 'Sustain a nuanced position while responding to objections.', 'Concession, qualification, and parallelism', 'Advanced argument balances precision with openness: even if..., this does not necessarily entail...', ['ontological', 'continuity', 'substrate', 'emergent'], 'A seminar asks whether an object remains itself after complete replacement.', 'Even if identity is not tied to material continuity, that does not necessarily make every copy equivalent.'),
      seed('Mind, Memory & the Self', 'Compare biological and digital accounts of personal identity.', 'Distinguish a thought experiment from a factual claim.', 'Subjunctive and hypothetical inversion', 'Were a digital copy to retain your memories, it might resemble you without being numerically identical to you.', ['consciousness', 'replicate', 'embodiment', 'subjective'], 'You are discussing mind-uploading with a philosophy group.', 'Were memory sufficient for identity, two identical copies would create an immediate paradox.')
    ]},
    { title: 'Rhetoric & Public Discourse', theme: 'Oratory and Persuasion', lessons: [
      seed('The Ethics of Persuasion', 'Distinguish legitimate persuasion from manipulation.', 'Evaluate a persuasive technique and its ethical cost.', 'Rhetorical questions and anaphora', 'Repeated structures and carefully placed questions can create momentum, but they should not substitute for evidence.', ['rhetoric', 'manipulation', 'consent', 'credibility'], 'You are analysing a powerful political speech.', 'What are we asking the audience to believe, and what are we asking them to overlook?'),
      seed('A Keynote with Consequence', 'Deliver an elegant, memorable argument for a difficult change.', 'Build a speech with controlled rhythm and a decisive close.', 'Chiasmus and advanced parallel structures', 'Chiasmus reverses a structure for memorable emphasis: We shape our tools, and thereafter our tools shape us.', ['cadence', 'resonance', 'imperative', 'legacy'], 'You are closing a global conference on responsible innovation.', 'We do not inherit the future unchanged; we change it by choosing what to protect today.')
    ]},
    { title: 'Humour, Style & Precision', theme: 'Native-Level Expression', lessons: [
      seed('Satire and Irony', 'Use dry humour, understatement, and cultural allusion with control.', 'Write a short satirical response without losing clarity.', 'Ellipsis and litotes', 'Ellipsis removes recoverable words for effect; litotes understates by negating the opposite.', ['deadpan', 'litotes', 'sardonic', 'innuendo'], 'A writer asks why understatement can be more powerful than exaggeration.', 'It was not exactly a triumph is often sharper than a direct statement that something failed.'),
      seed('Precision Under Pressure', 'Reformulate complex ideas quickly and elegantly.', 'Paraphrase a dense statement while preserving its exact meaning.', 'Register, collocation, and lexical nuance', 'C2 precision comes from selecting the right strength, register, and collocation rather than choosing the rarest word.', ['inadvertent', 'discrepancy', 'provisional', 'intractable'], 'You are answering challenging questions after a formal presentation.', 'The discrepancy appears inadvertent, but it remains significant enough to require clarification.')
    ]}
  ]
};

function seed(
  title: string,
  description: string,
  objective: string,
  grammar: string,
  explanation: string,
  vocabulary: string[],
  scenarioPrompt: string,
  starter: string
): LessonSeed {
  return {
    title,
    description,
    objective,
    grammar,
    explanation,
    vocabulary: vocabulary.map(term => {
      const cleanTerm = term.trim();
      return [cleanTerm, GLOSSARY[cleanTerm.toLowerCase()] ?? EDITORIAL_GLOSSARY[cleanTerm.toLowerCase()] ?? `A useful term for discussing this lesson's topic.`, starter];
    }),
    scenario: { prompt: scenarioPrompt, starter, questions: ['What is your position?', 'What example supports your view?'] }
  };
}

function structuredLesson(level: Level['level'], unit: number, order: number, seedData: LessonSeed): Lesson {
  const id = `en-${level.toLowerCase()}-u${unit}-l${order}`;
  const answerIndex = (order + unit) % 4;
  const baseChoices = [seedData.vocabulary[0][0], 'unrelated detail', 'none of these', seedData.vocabulary[1][0]];
  const choices = Array.from({ length: baseChoices.length }, (_, index) => baseChoices[(index - answerIndex + baseChoices.length) % baseChoices.length]);
  return {
    id,
    level,
    unit,
    order,
    title: seedData.title,
    description: seedData.description,
    objective: seedData.objective,
    xpReward: 35 + (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(level) * 10),
    contentStatus: 'draft',
    grammarFocus: seedData.grammar,
    keyVocabulary: seedData.vocabulary.map(([term]) => term),
    grammar: [{
      id: `${id}-g1`,
      title: seedData.grammar,
      explanation: seedData.explanation,
      examples: seedData.vocabulary.slice(0, 3).map(([, , example]) => ({ target: example })),
      commonMistakes: [`Use the lesson pattern in context rather than translating word by word.`]
    }],
    vocabulary: seedData.vocabulary.map(([term, definition, example], index) => ({
      id: `${id}-v${index + 1}`,
      term,
      definition,
      example,
      tags: [level]
    })),
    exercises: [
      {
        id: `${id}-e1`, type: 'multiple-choice',
        prompt: `Which phrase best fits the lesson objective: "${seedData.objective}"?`,
        options: choices,
        answerIndex,
        explanation: `${seedData.vocabulary[0][0]} is central to this lesson's communicative goal.`
      },
      {
        id: `${id}-e2`, type: 'fill-blank',
        prompt: `Complete the key phrase: "___ ${seedData.vocabulary[0][2]}"`,
        answers: [seedData.vocabulary[0][0]],
        explanation: `Review the meaning and use of ${seedData.vocabulary[0][0]}.`
      },
      {
        id: `${id}-e3`, type: 'translate',
        prompt: `Write one English sentence using "${seedData.vocabulary[1][0]}".`,
        answers: [seedData.vocabulary[1][2]],
        direction: 'to-target',
        explanation: 'Use the target vocabulary in a complete, meaningful sentence.'
      }
    ],
    scenario: seedData.scenario
  };
}

function extensionSeed(level: Level['level'], unitNumber: number, unit: UnitSeed, order: number): LessonSeed {
  const editorial = EDITORIAL_TOPICS[level]?.[unitNumber - 1]?.[order - 3];
  if (editorial) {
    const starter = `I can discuss ${unit.title.toLowerCase()} clearly and support my point with an example.`;
    return seed(
      editorial.title,
      `Practise ${editorial.grammar.toLowerCase()} through a realistic ${unit.title.toLowerCase()} situation.`,
      `Use ${editorial.grammar.toLowerCase()} to communicate clearly in this situation.`,
      editorial.grammar,
      `Use this structure to make your meaning precise when discussing ${unit.title.toLowerCase()}.`,
      editorial.vocabulary,
      `You are completing a ${unit.theme.toLowerCase()} task about ${unit.title.toLowerCase()}.`,
      starter
    );
  }
  const focus = EXTENSION_FOCUSES[order - 3];
  const grammar = LEVEL_GRAMMAR[level][order - 3];
  const unitWord = unit.title.split(/[^A-Za-z]+/).filter(Boolean)[0] ?? 'topic';
  const vocabulary = [unitWord.toLowerCase(), ...focus.vocabulary.slice(0, 3)];
  const starter = `In this ${unit.theme.toLowerCase()} task, I can ${focus.title.toLowerCase()} clearly and support my answer with an example.`;
  return seed(
    `${unit.title}: ${focus.title}`,
    `Build flexible English for ${unit.title.toLowerCase()} through ${focus.title.toLowerCase()}.`,
    `Use the unit language to ${focus.title.toLowerCase()} in a realistic conversation.`,
    grammar,
    `${focus.explanation} At ${level}, practise this through ${grammar.toLowerCase()}.`,
    vocabulary,
    `You are completing a guided ${unit.theme.toLowerCase()} activity about ${unit.title.toLowerCase()}.`,
    starter
  );
}

function enrichLegacy(level: Level['level'], lesson: Lesson): Lesson {
  if (lesson.grammar?.length && lesson.vocabulary?.length && lesson.exercises?.length) return lesson;
  const terms = (lesson.keyVocabulary ?? []).slice(0, 4);
  const grammar = lesson.grammarFocus ?? 'Use clear sentences for the lesson situation.';
  const scenario = lesson.scenario ?? { prompt: lesson.description, starter: lesson.objective, questions: [] };
  const vocabulary = terms.map((term, index) => ({
    id: `${lesson.id}-v${index + 1}`,
    term,
    definition: GLOSSARY[term.toLowerCase()] ?? EDITORIAL_GLOSSARY[term.toLowerCase()] ?? `A useful word or phrase for ${lesson.title.toLowerCase()}.`,
    example: scenario.starter,
    tags: [lesson.level]
  }));
  return {
    ...lesson,
    contentStatus: 'draft',
    grammar: [{ id: `${lesson.id}-g1`, title: grammar, explanation: `In this lesson, practise ${grammar.toLowerCase()}.`, examples: [{ target: scenario.starter }] }],
    vocabulary,
    exercises: [
      { id: `${lesson.id}-e1`, type: 'multiple-choice', prompt: `Which topic belongs in "${lesson.title}"?`, options: terms.length ? [terms[0], 'unrelated topic', 'random detail', 'none'] : ['the lesson topic', 'unrelated topic'], answerIndex: 0, explanation: 'The first option is one of the lesson key terms.' },
      { id: `${lesson.id}-e2`, type: 'fill-blank', prompt: `Complete with a key term: "___ ${scenario.starter}"`, answers: terms.slice(0, 1), explanation: 'Use a key term from this lesson in context.' },
      { id: `${lesson.id}-e3`, type: 'speak', targetText: scenario.starter }
    ]
  };
}

export function expandLevel(level: Level): Level {
  const catalog = CATALOG[level.level];
  if (!catalog) return level;

  const existingByUnit = new Map(level.units.map(unit => [unit.unitNumber, unit]));
  const units: Unit[] = catalog.map((unitSeed, unitIndex) => {
    const unitNumber = unitIndex + 1;
    const existing = existingByUnit.get(unitNumber);
    const lessons = existing?.lessons.map(lesson => enrichLegacy(level.level, lesson)) ?? [];
    for (let order = lessons.length + 1; order <= unitSeed.lessons.length; order += 1) {
      lessons.push(structuredLesson(level.level, unitNumber, order, unitSeed.lessons[order - 1]));
    }
    for (let order = lessons.length + 1; order <= 15; order += 1) {
      lessons.push(structuredLesson(level.level, unitNumber, order, extensionSeed(level.level, unitNumber, unitSeed, order)));
    }
    return {
      id: `en-${level.level.toLowerCase()}-u${unitNumber}`,
      unitNumber,
      title: unitSeed.title,
      theme: unitSeed.theme,
      lessons
    };
  });

  return { ...level, units };
}
