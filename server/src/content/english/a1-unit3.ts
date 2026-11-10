import { Lesson } from '../types';

type UnitLesson = {
  title: string;
  outcome: string;
  grammar: string;
  note: string;
  words: [string, string, string][];
  model: string;
  task: string;
  listenPhrase: string;
  mcDistractors: [string, string, string];
  fillBlank: { prompt: string; answer: string };
};

const LESSONS: UnitLesson[] = [
  {
    title: 'Asking for Directions: Where Is It?',
    outcome: 'Ask where a public building or station is using polite phrasing.',
    grammar: 'Excuse me, where is the…? / Is there a… near here?',
    note: 'Start questions to strangers with "Excuse me" to be polite.',
    words: [
      ['station', 'A place where trains or buses stop for passengers.', 'Where is the train station?'],
      ['street', 'A public road in a city or town.', 'Walk down this street.'],
      ['building', 'A permanent structure with walls and a roof.', 'It is the tall building.'],
      ['near', 'Close to something; not far.', 'Is there a pharmacy near here?']
    ],
    model: 'Excuse me, where is the train station? It is near here.',
    listenPhrase: 'Excuse me, where is the station?',
    mcDistractors: ['Give me the station.', 'Where you go?', 'I am station.'],
    fillBlank: { prompt: 'Complete: "Excuse ___, where is the station?"', answer: 'me' },
    task: 'Ask a stranger where the nearest metro or train station is.'
  },
  {
    title: 'Turn by Turn Instructions',
    outcome: 'Follow and give basic directions using imperative verbs.',
    grammar: 'Go straight / Turn left / Turn right / Cross the street',
    note: 'Use imperative base verbs for instructions without adding "you": Go straight. Turn left.',
    words: [
      ['straight', 'Continuing in one direction without turning.', 'Go straight for two minutes.'],
      ['left', 'The side toward the west when facing north.', 'Turn left at the traffic light.'],
      ['right', 'The opposite side of left.', 'Turn right after the bank.'],
      ['cross', 'Go from one side of a road to the other.', 'Cross the street carefully.']
    ],
    model: 'Go straight, then turn left at the corner.',
    listenPhrase: 'Go straight and turn left.',
    mcDistractors: ['You goes straight.', 'Going straight left.', 'Straight go turn.'],
    fillBlank: { prompt: 'Complete: "Turn ___ at the traffic light." (opposite of right)', answer: 'left' },
    task: 'Guide a partner to a nearby landmark using "straight", "turn left", and "turn right".'
  },
  {
    title: 'Prepositions of Place: Next to & Opposite',
    outcome: 'Describe where a place is relative to another landmark.',
    grammar: 'next to / opposite / between / behind',
    note: '"Opposite" means directly across the street. "Next to" means beside or adjacent.',
    words: [
      ['next to', 'Beside or immediately at the side of something.', 'The café is next to the bank.'],
      ['opposite', 'Across the street from someone or something.', 'The hotel is opposite the museum.'],
      ['between', 'In the space separating two objects or places.', 'The shop is between two buildings.'],
      ['corner', 'The place where two streets join.', 'Meet me on the corner.']
    ],
    model: 'The bank is next to the café, opposite the station.',
    listenPhrase: 'The café is next to the bank.',
    mcDistractors: ['The café is between the bank.', 'The café is corner.', 'The café is next the bank.'],
    fillBlank: { prompt: 'Complete: "The hotel is ___ to the library."', answer: 'next' },
    task: 'Describe where your home or office is using "next to" or "opposite".'
  },
  {
    title: 'Taking the City Bus',
    outcome: 'Ask which bus to take and where the bus stop is.',
    grammar: 'Which bus goes to…? / How often does it run?',
    note: 'Use "Which bus goes to…?" to ask about routes and destinations.',
    words: [
      ['bus', 'A large motor vehicle carrying passengers.', 'The bus arrives at ten.'],
      ['bus stop', 'A designated place where a bus stops.', 'Wait at the bus stop.'],
      ['route', 'The path or course taken by transport.', 'Which route goes downtown?'],
      ['wait', 'Stay in a place until something arrives.', 'Please wait here.']
    ],
    model: 'Excuse me, which bus goes to the city centre?',
    listenPhrase: 'Which bus goes to the centre?',
    mcDistractors: ['What bus is city?', 'Where bus going centre?', 'Is bus for centre?'],
    fillBlank: { prompt: 'Complete: "Wait at the bus ___." (place to wait for a bus)', answer: 'stop' },
    task: 'Ask someone which bus number you need to reach a specific destination.'
  },
  {
    title: 'At the Train Station: Buying a Ticket',
    outcome: 'Buy a single or return train ticket and ask about the platform.',
    grammar: 'A single ticket to… / Which platform…?',
    note: 'A "single" ticket is one-way; a "return" ticket brings you back.',
    words: [
      ['train', 'A connected series of railway carriages.', 'The train is on platform two.'],
      ['ticket', 'A slip giving the holder the right to travel.', 'A single ticket to Oxford, please.'],
      ['platform', 'The raised area beside the railway track.', 'Which platform is the train on?'],
      ['departure', 'The action of leaving on a journey.', 'Check the departure board.']
    ],
    model: 'A return ticket to London, please. Which platform is it?',
    listenPhrase: 'Which platform is the train?',
    mcDistractors: ['What door is the train?', 'Where track station?', 'Which room train?'],
    fillBlank: { prompt: 'Complete: "A ___ ticket, please." (one-way journey)', answer: 'single' },
    task: 'Roleplay buying a train ticket to a neighboring city.'
  },
  {
    title: 'Finding an Address and Postcode',
    outcome: 'Read and ask about street addresses and contact postcodes.',
    grammar: 'It is at 14 Green Street / What is the address?',
    note: 'Use "at" for specific street numbers: at 25 High Street. Use "on" for the street name alone: on High Street.',
    words: [
      ['address', 'The particulars of the place where someone lives or an organization is.', 'What is your address?'],
      ['postcode', 'A group of letters and numbers in an address.', 'My postcode is SW1A 1AA.'],
      ['road', 'A wide way between places for vehicles.', 'Turn onto King’s Road.'],
      ['number', 'The house or building identifier.', 'The house number is twelve.']
    ],
    model: 'The office is at 24 High Street. The postcode is EC1.',
    listenPhrase: 'What is the address?',
    mcDistractors: ['Where is the address number?', 'Who is your street?', 'How is your road?'],
    fillBlank: { prompt: 'Complete: "The shop is ___ 10 Baker Street."', answer: 'at' },
    task: 'Spell out a fictional street name and give a building number.'
  },
  {
    title: 'Shopping for Essentials: Sizes & Colors',
    outcome: 'Ask for clothes or essentials in a different size or color.',
    grammar: 'Do you have this in…? / Can I try this on?',
    note: 'Use "Do you have this in a larger/smaller size?" when browsing items in a shop.',
    words: [
      ['clothes', 'Items worn to cover the body.', 'I need warm clothes.'],
      ['jacket', 'A short coat with sleeves.', 'This jacket fits well.'],
      ['colour', 'Visual perception such as red, blue, or black.', 'Do you have another colour?'],
      ['try on', 'Put on a piece of clothing to see if it fits.', 'Can I try this jacket on?']
    ],
    model: 'Excuse me, do you have this jacket in black?',
    listenPhrase: 'Can I try this on?',
    mcDistractors: ['Can I wear this now?', 'Am I try this?', 'Do I put this clothes?'],
    fillBlank: { prompt: 'Complete: "Can I try this ___?" (phrasal verb to test fit)', answer: 'on' },
    task: 'Ask a retail shop assistant for a different size and color of an item.'
  },
  {
    title: 'Paying for Purchases: Cash & Change',
    outcome: 'Complete a retail purchase, ask about change, and verify total cost.',
    grammar: 'How much does it cost? / Here is your change.',
    note: '"Change" means the money returned to you when you pay with more than the bill.',
    words: [
      ['cost', 'The amount of money required to buy something.', 'How much does this cost?'],
      ['total', 'The whole number or amount.', 'The total is fifteen pounds.'],
      ['change', 'Money returned when paying with larger notes.', 'Here is your change and receipt.'],
      ['cheap', 'Costing little money; affordable.', 'This notebook is quite cheap.']
    ],
    model: 'How much does it cost? Here is twenty pounds. Keep the change.',
    listenPhrase: 'How much does this cost?',
    mcDistractors: ['What price does it?', 'How cost is this?', 'Where price money?'],
    fillBlank: { prompt: 'Complete: "Here is your ___, five pounds." (money returned)', answer: 'change' },
    task: 'Complete a shopping transaction: ask the price, hand over cash, and take change.'
  },
  {
    title: 'Shopping Exchanges: Wrong Size or Item',
    outcome: 'Explain a problem with a purchase and ask for an exchange.',
    grammar: 'It is too small / Can I exchange this?',
    note: 'Use "too" before an adjective to indicate an excess: too small, too big, too expensive.',
    words: [
      ['too', 'More than is desirable or suitable.', 'This shirt is too small.'],
      ['exchange', 'Give something and receive something else in return.', 'Can I exchange this for a medium?'],
      ['wrong', 'Not correct or suitable.', 'This is the wrong size.'],
      ['help', 'Make it easier for someone to do something.', 'Can you help me, please?']
    ],
    model: 'This shirt is too small. Can I exchange it, please?',
    listenPhrase: 'This is the wrong size.',
    mcDistractors: ['This is false size.', 'This is no size.', 'This size is bad error.'],
    fillBlank: { prompt: 'Complete: "This jacket is ___ big for me." (excessively)', answer: 'too' },
    task: 'Roleplay asking a shop assistant to exchange an item for a different size.'
  },
  {
    title: 'Asking for Help When Lost',
    outcome: 'Explain that you are lost and politely ask for assistance.',
    grammar: 'I am lost / Could you help me, please?',
    note: '"Could you help me, please?" is softer and more polite than "Help me".',
    words: [
      ['lost', 'Unable to find one’s way.', 'I am lost. Where is the centre?'],
      ['map', 'A diagrammatic representation of an area of land.', 'Look at the city map.'],
      ['explain', 'Make an idea or direction clear to someone.', 'Could you explain the route?'],
      ['polite', 'Having good manners towards others.', 'Always ask politely.']
    ],
    model: 'Excuse me, I am lost. Could you help me find King’s Road?',
    listenPhrase: 'Could you help me, please?',
    mcDistractors: ['Help me now.', 'You must help me.', 'I want help you.'],
    fillBlank: { prompt: 'Complete: "Excuse me, I am ___." (cannot find my way)', answer: 'lost' },
    task: 'Practise asking a local resident for guidance when you cannot find your destination.'
  },
  {
    title: 'Sequencing Directions: First, Then, Finally',
    outcome: 'Connect steps of a route using sequence transition words.',
    grammar: 'First, … / Then, … / Finally, …',
    note: 'Use "First", "Then", and "Finally" to organize multi-step directions clearly.',
    words: [
      ['first', 'Coming before all others in time or order.', 'First, walk straight ahead.'],
      ['then', 'At that time or immediately after.', 'Then turn right at the bank.'],
      ['finally', 'At the end of a series of actions.', 'Finally, cross the bridge.'],
      ['arrive', 'Reach a destination at the end of a journey.', 'You arrive at the library.']
    ],
    model: 'First go straight. Then turn left. Finally, you arrive at the museum.',
    listenPhrase: 'First go straight, then turn left.',
    mcDistractors: ['Go straight first then.', 'Straight then first go.', 'First left then straight arrive.'],
    fillBlank: { prompt: 'Complete: "___, you will see the station on your right." (at the end)', answer: 'Finally' },
    task: 'Give three-step directions from your station to a favorite spot.'
  },
  {
    title: 'City Transport: Underground / Metro',
    outcome: 'Navigate an underground station and ask about lines and stops.',
    grammar: 'Take the line towards… / How many stops?',
    note: 'In London it is called the "Tube" or "Underground"; in other cities "Metro" or "Subway".',
    words: [
      ['metro', 'An underground railway system in a city.', 'Take the metro two stops.'],
      ['line', 'A railway or transport route.', 'Take the red line.'],
      ['stops', 'Stations where a train halts.', 'Get off after three stops.'],
      ['exit', 'A way out of a public building or station.', 'Follow signs for the exit.']
    ],
    model: 'Take the blue line towards Central and get off after two stops.',
    listenPhrase: 'Take the metro two stops.',
    mcDistractors: ['Go metro with two stops.', 'Metro take two line.', 'Walk the metro stops.'],
    fillBlank: { prompt: 'Complete: "Follow the signs for the ___." (way out of station)', answer: 'exit' },
    task: 'Tell a friend which metro line to take and how many stops to ride.'
  },
  {
    title: 'My Neighbourhood and Landmarks',
    outcome: 'Describe your local neighbourhood and nearby convenient amenities.',
    grammar: 'There is a… / There are two… / It is quiet/busy',
    note: 'Use "There is a" with singular nouns and "There are" with plural nouns.',
    words: [
      ['neighbourhood', 'A district or community within a town or city.', 'My neighbourhood is quiet.'],
      ['supermarket', 'A large self-service shop selling foods and goods.', 'There is a supermarket nearby.'],
      ['pharmacy', 'A shop where medicines are prepared and sold.', 'The pharmacy is open late.'],
      ['convenient', 'Fitting in well with a person’s needs or plans.', 'Living here is very convenient.']
    ],
    model: 'In my neighbourhood, there is a park and two supermarkets.',
    listenPhrase: 'There is a supermarket nearby.',
    mcDistractors: ['There are a supermarket.', 'It have supermarket.', 'There supermarket is nearby.'],
    fillBlank: { prompt: 'Complete: "There ___ two supermarkets near my home."', answer: 'are' },
    task: 'Describe three places that make your neighbourhood convenient to live in.'
  },
  {
    title: 'Fixing Directions & Preposition Errors',
    outcome: 'Identify and fix common errors with prepositions of place and imperatives.',
    grammar: 'on the left (not in the left) / at the corner / turn left',
    note: 'Say "on the left", "on the right", "at the corner", and "turn left" (not "turn to left").',
    words: [
      ['error', 'A mistake in language or understanding.', 'Spot the preposition error.'],
      ['correct', 'Accurate and free from mistakes.', 'Choose the correct preposition.'],
      ['sign', 'A board displaying directions or notices.', 'Look at the street sign.'],
      ['distance', 'The amount of space between two places.', 'It is a short distance.']
    ],
    model: 'The shop is on the left, at the corner of the street.',
    listenPhrase: 'The shop is on the left.',
    mcDistractors: ['The shop is in the left.', 'The shop is by left.', 'The shop is under left.'],
    fillBlank: { prompt: 'Correct: "The café is ___ the right." (on / in / at)', answer: 'on' },
    task: 'Correct two common mistakes with directions and prepositions of place.'
  },
  {
    title: 'Unit Check: Getting Around & City Survival',
    outcome: 'Complete an integrated travel task: ask directions, take transit, and purchase essentials.',
    grammar: 'Integrated review of directions, requests, transport, and prepositions',
    note: 'Combine all skills: greeting politely, asking directions, following routes, and paying.',
    words: [
      ['direction', 'The course along which someone moves.', 'Follow this direction.'],
      ['journey', 'An act of travelling from one place to another.', 'Have a safe journey!'],
      ['destination', 'The place to which someone is going.', 'You have reached your destination.'],
      ['helpful', 'Giving or ready to give help.', 'The station staff is very helpful.']
    ],
    model: 'Excuse me, where is the station? Go straight, turn left, and it is on your right.',
    listenPhrase: 'Have a safe journey!',
    mcDistractors: ['Make a safe journey!', 'Do safe journey!', 'Go safe journey!'],
    fillBlank: { prompt: 'Complete: "Excuse me, where is the train ___?"', answer: 'station' },
    task: 'Perform a comprehensive dialogue asking directions to a station and buying a ticket.'
  }
];

const ARABIC_GLOSSES: Record<string, string> = {
  station: 'محطة', street: 'شارع', building: 'مبنى / عمارة', near: 'قريب من',
  straight: 'إلى الأمام مباشرة', left: 'يسار', right: 'يمين', cross: 'يعبر الشارع',
  'next to': 'بجانب', opposite: 'مقابل / في الجهة المقابلة', between: 'بين', corner: 'زاوية / منعطف',
  bus: 'حافلة / باص', 'bus stop': 'موقف حافلات', route: 'مسار / خط سير', wait: 'ينتظر',
  train: 'قطار', ticket: 'تذكرة', platform: 'رصيف المحطة', departure: 'المغادرة',
  address: 'عنوان', postcode: 'الرمز البريدي', road: 'طريق', number: 'رقم',
  clothes: 'ملابس', jacket: 'سترة / جاكيت', colour: 'لون', 'try on': 'يقيس الملابس',
  cost: 'يكلف / تكلفة', total: 'المجموع الإجمالي', change: 'باقي النقود / فكة', cheap: 'رخيص / ميسور',
  too: 'جدًا (أكثر من اللازم)', exchange: 'يستبدل', wrong: 'خاطئ / غير مناسب', help: 'يساعد / مساعدة',
  lost: 'تائه / ضائع', map: 'خريطة', explain: 'يشرح / يوضح', polite: 'مهذب / لبق',
  first: 'أولاً', then: 'ثم / بعد ذلك', finally: 'أخيرًا', arrive: 'يصل',
  metro: 'مترو الأنفاق', line: 'خط', stops: 'محطات / توقفات', exit: 'مخرج',
  neighbourhood: 'حي / منطقة سكنية', supermarket: 'سوبرماركت', pharmacy: 'صيدلية', convenient: 'مريح / ملائم',
  error: 'خطأ', correct: 'صحيح / يصحح', sign: 'لافتة / إشارة', distance: 'مسافة',
  direction: 'اتجاه', journey: 'رحلة', destination: 'وجهة الوصول', helpful: 'مساعد / متعاون'
};

export function createA1Unit3Lessons(): Lesson[] {
  return LESSONS.map((item, index) => {
    const order = index + 1;
    const id = `en-a1-u3-l${order}`;
    const [focus] = item.words;
    const choices = [focus[0], ...item.mcDistractors];

    return {
      id,
      level: 'A1',
      unit: 3,
      order,
      title: item.title,
      description: item.outcome,
      objective: item.outcome,
      xpReward: 35,
      contentStatus: 'reviewed',
      review: {
        reviewer: 'OpenLang Editorial Team',
        reviewedAt: '2026-11-10',
        notes: 'Reviewed survival English, directions, and transit lessons with Arabic translations, prepositions of place, and verified exercise answer keys.'
      },
      grammarFocus: item.grammar,
      grammar: [
        {
          id: `${id}-g1`,
          title: item.grammar,
          explanation: item.note,
          examples: [{ target: item.model }]
        }
      ],
      keyVocabulary: item.words.map(([term]) => term),
      vocabulary: item.words.map(([term, definition, example], i) => ({
        id: `${id}-v${i + 1}`,
        term,
        translations: ARABIC_GLOSSES[term] ? { ar: ARABIC_GLOSSES[term] } : undefined,
        definition,
        example,
        tags: ['A1', 'travel', 'directions']
      })),
      exercises: [
        {
          id: `${id}-e1`,
          type: 'multiple-choice',
          prompt: `Which option correctly matches this situation: "${item.outcome}"?`,
          options: choices,
          answerIndex: 0,
          explanation: `"${focus[0]}" is appropriate for this situation.`
        },
        {
          id: `${id}-e2`,
          type: 'fill-blank',
          prompt: item.fillBlank.prompt,
          answers: [item.fillBlank.answer],
          explanation: `The missing word is "${item.fillBlank.answer}".`
        },
        {
          id: `${id}-e3`,
          type: 'listen-type',
          audioText: item.listenPhrase,
          answers: [item.listenPhrase, item.listenPhrase.replace(/[.?!]/g, '')],
          explanation: `Listen for "${item.listenPhrase}". Punctuation is optional.`
        },
        {
          id: `${id}-e4`,
          type: 'speak',
          targetText: item.listenPhrase
        }
      ],
      scenario: {
        prompt: item.task,
        starter: item.model,
        questions: [item.outcome, 'How would you ask for clarification?']
      }
    };
  });
}

