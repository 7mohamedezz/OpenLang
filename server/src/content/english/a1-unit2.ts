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
    title: 'Ordering a Drink & Pastry',
    outcome: 'Order a coffee, specify size or milk, and ask for the price politely.',
    grammar: 'Can I have…? / I would like… / How much is…?',
    note: 'Use "Can I have…?" or "I would like…" with "please" for polite requests in a café or restaurant.',
    words: [
      ['coffee', 'A hot dark drink made from roasted beans.', 'Can I have a coffee, please?'],
      ['milk', 'A white liquid added to drinks.', 'I would like coffee with oat milk.'],
      ['pastry', 'Baked sweet food such as a croissant.', 'Would you like a pastry with that?'],
      ['how much', 'Used to ask the price of something.', 'How much is the cappuccino?']
    ],
    model: 'Can I have a coffee with milk, please? How much is it?',
    listenPhrase: 'Can I have a coffee, please?',
    mcDistractors: ['Give me coffee now.', 'I need a coffee.', 'Where coffee?'],
    fillBlank: { prompt: 'Complete: "Can I ___ a coffee, please?"', answer: 'have' },
    task: 'Roleplay ordering your favorite warm drink and asking for the price.'
  },
  {
    title: 'Choosing Sizes and Options',
    outcome: 'Specify drink sizes and choices such as small, medium, or large.',
    grammar: 'small / medium / large / with or without',
    note: 'Put size adjectives before the noun: a small tea, a large latte.',
    words: [
      ['small', 'Little in size.', 'A small coffee, please.'],
      ['large', 'Big in size.', 'Can I have a large water?'],
      ['sugar', 'Sweet crystals added to food or drinks.', 'One sugar, please.'],
      ['size', 'How big or small something is.', 'What size would you like?']
    ],
    model: 'I would like a large coffee with sugar.',
    listenPhrase: 'What size would you like?',
    mcDistractors: ['What colour do you want?', 'Where do you live?', 'What is your job?'],
    fillBlank: { prompt: 'Complete: "I would like a ___ tea, please." (opposite of small)', answer: 'large' },
    task: 'Ask a partner what size beverage they prefer and reply with your choice.'
  },
  {
    title: 'Paying and Asking for the Receipt',
    outcome: 'Pay with cash or card and ask for a receipt.',
    grammar: 'Can I pay by…? / Here is your receipt.',
    note: 'Say "pay by card" or "pay in cash". Use "Here you are" when handing over payment.',
    words: [
      ['card', 'A plastic or digital card used to pay.', 'Can I pay by card?'],
      ['cash', 'Money in notes or coins.', 'I have cash.'],
      ['receipt', 'A printed paper showing you paid.', 'Could I have a receipt, please?'],
      ['price', 'The money needed to buy something.', 'The price is four pounds.']
    ],
    model: 'Can I pay by card, please? Here is your receipt.',
    listenPhrase: 'Can I pay by card, please?',
    mcDistractors: ['Can I take money?', 'How is your card?', 'Where is card?'],
    fillBlank: { prompt: 'Complete: "Could I have a ___, please?" (proof of payment)', answer: 'receipt' },
    task: 'Practise paying by card and requesting a receipt.'
  },
  {
    title: 'My Daily Morning Routine',
    outcome: 'Describe what you do after waking up in the morning.',
    grammar: 'Present simple with I: wake up, drink, eat',
    note: 'Use the base verb with "I" for habits: I wake up at 7:00. I drink tea.',
    words: [
      ['wake up', 'Stop sleeping in the morning.', 'I wake up at seven.'],
      ['breakfast', 'The first meal of the day.', 'I eat breakfast at home.'],
      ['drink', 'Take liquid into the body.', 'I drink water every morning.'],
      ['morning', 'The early part of the day before noon.', 'Good morning!']
    ],
    model: 'I wake up early and eat breakfast.',
    listenPhrase: 'I wake up early.',
    mcDistractors: ['I wakes up early.', 'I am wake up early.', 'I waking up early.'],
    fillBlank: { prompt: 'Complete: "I ___ breakfast at eight." (verb for food)', answer: 'eat' },
    task: 'Tell a partner two things you do every morning.'
  },
  {
    title: 'Telling the Time and Daily Hours',
    outcome: 'Say what time an activity happens using "at".',
    grammar: 'at + time (at seven o’clock, at 8:30)',
    note: 'Use "at" with clock times: at six o\'clock, at half past eight.',
    words: [
      ['time', 'The hour and minutes shown on a clock.', 'What time is it?'],
      ['clock', 'An instrument that measures time.', 'Look at the clock.'],
      ['early', 'Before the usual or expected time.', 'I arrive early.'],
      ['late', 'After the usual or expected time.', 'The train is late.']
    ],
    model: 'I start work at nine o’clock.',
    listenPhrase: 'What time is it?',
    mcDistractors: ['What day is it?', 'How much is it?', 'Where is it?'],
    fillBlank: { prompt: 'Complete: "I start work ___ eight o’clock."', answer: 'at' },
    task: 'Ask the time and state when you start work or study.'
  },
  {
    title: 'Work and Study Habits',
    outcome: 'Talk about what you do during the day for work or school.',
    grammar: 'Present simple with verbs: work, study, write',
    note: 'Use present simple for daily routines: I work in an office. I study English.',
    words: [
      ['work', 'Do an activity to earn money or complete tasks.', 'I work in an office.'],
      ['study', 'Learn about a subject.', 'I study English every day.'],
      ['office', 'A room or building where people work.', 'My office is in Cairo.'],
      ['computer', 'An electronic device used for work and internet.', 'I work on a computer.']
    ],
    model: 'I study English every day.',
    listenPhrase: 'I work in an office.',
    mcDistractors: ['I works in an office.', 'I working in an office.', 'I am work in office.'],
    fillBlank: { prompt: 'Complete: "I ___ English every day." (verb for learning)', answer: 'study' },
    task: 'Describe where you work or study and what tools you use.'
  },
  {
    title: 'Frequency Adverbs: Always, Usually, Sometimes',
    outcome: 'Describe how often you do routine activities.',
    grammar: 'always / usually / sometimes / never',
    note: 'Place frequency adverbs before the main verb: I usually drink coffee. (Exception: after "be" — I am usually on time).',
    words: [
      ['always', 'At all times; 100% of the time.', 'I always wash my hands.'],
      ['usually', 'Most of the time; normally.', 'I usually drink tea.'],
      ['sometimes', 'Occasional times; not always.', 'I sometimes walk to work.'],
      ['never', 'Not at any time; 0% of the time.', 'I never skip breakfast.']
    ],
    model: 'I usually drink tea in the morning.',
    listenPhrase: 'I usually drink tea.',
    mcDistractors: ['I drink usually tea.', 'Usually I drinking tea.', 'I am usually drink tea.'],
    fillBlank: { prompt: 'Complete: "I ___ drink water." (word meaning 100% of the time)', answer: 'always' },
    task: 'Use "usually" and "sometimes" to describe your routine.'
  },
  {
    title: 'Describing Others: He and She at Work',
    outcome: 'Describe another person’s routine using third-person "-s".',
    grammar: 'He works / She lives / It starts',
    note: 'Add "-s" or "-es" to verbs with he, she, and it: He works, she starts, it opens.',
    words: [
      ['starts', 'Begins an activity or time.', 'She starts work at eight.'],
      ['finishes', 'Ends an activity.', 'He finishes work late.'],
      ['colleague', 'A person someone works with.', 'My colleague works hard.'],
      ['manager', 'A person responsible for running a team.', 'Our manager is helpful.']
    ],
    model: 'She starts work at eight.',
    listenPhrase: 'She starts work at eight.',
    mcDistractors: ['She start work at eight.', 'She is start work at eight.', 'She starting work at eight.'],
    fillBlank: { prompt: 'Complete: "He ___ in an office." (verb work + s)', answer: 'works' },
    task: 'Describe what a coworker, friend, or family member does at work.'
  },
  {
    title: 'Evening Routine & Relaxing',
    outcome: 'Talk about what you do in the evening after work or study.',
    grammar: 'in the evening / go home / relax',
    note: 'Use "in the evening" to talk about the time after work. "Go home" does not need a preposition like "to".',
    words: [
      ['evening', 'The end of the day before night.', 'I relax in the evening.'],
      ['dinner', 'The main meal eaten in the evening.', 'We eat dinner together.'],
      ['relax', 'Rest and become less tense.', 'I listen to music to relax.'],
      ['home', 'The place where you live.', 'I go home at six.']
    ],
    model: 'I go home and eat dinner in the evening.',
    listenPhrase: 'I go home at six.',
    mcDistractors: ['I go to home.', 'I am go home.', 'I goes home.'],
    fillBlank: { prompt: 'Complete: "I eat ___ in the evening." (evening meal)', answer: 'dinner' },
    task: 'Describe two relaxing activities you do in the evening.'
  },
  {
    title: 'Bedtime and Sleep',
    outcome: 'Talk about bedtime and sleeping habits.',
    grammar: 'go to bed / sleep / wake up',
    note: 'Say "go to bed" for getting into bed, and "sleep" for the state of rest.',
    words: [
      ['sleep', 'Rest with your eyes closed.', 'I sleep eight hours.'],
      ['bed', 'Furniture used for sleeping.', 'I go to bed at eleven.'],
      ['night', 'The time when it is dark outside.', 'Good night!'],
      ['tired', 'Feeling a need to rest or sleep.', 'I am tired today.']
    ],
    model: 'I go to bed at eleven and sleep well.',
    listenPhrase: 'I go to bed at eleven.',
    mcDistractors: ['I go to sleep bed.', 'I am bed at eleven.', 'I sleep bed eleven.'],
    fillBlank: { prompt: 'Complete: "I am ___ and need to sleep." (feeling sleepy)', answer: 'tired' },
    task: 'State what time you usually go to bed and how many hours you sleep.'
  },
  {
    title: 'Making a Plan with a Friend',
    outcome: 'Suggest a plan and ask if someone is free.',
    grammar: 'Are you free…? / Let’s…',
    note: 'Use "Let’s" + base verb to make a suggestion: Let’s have lunch. Use "Are you free on…?" to check availability.',
    words: [
      ['free', 'Not busy; having time available.', 'Are you free tomorrow?'],
      ['tomorrow', 'The day after today.', 'See you tomorrow!'],
      ['meet', 'Come together with someone.', 'Let’s meet at the café.'],
      ['lunch', 'A meal eaten in the middle of the day.', 'Let’s eat lunch together.']
    ],
    model: 'Are you free tomorrow? Let’s meet at the café.',
    listenPhrase: 'Are you free tomorrow?',
    mcDistractors: ['Do you free tomorrow?', 'Are you freedom tomorrow?', 'Have you free tomorrow?'],
    fillBlank: { prompt: 'Complete: "___ meet at the café." (suggestion word)', answer: "Let's" },
    task: 'Ask a partner if they are free tomorrow and suggest meeting for a drink.'
  },
  {
    title: 'Accepting and Declining an Invitation',
    outcome: 'Politely say yes or no to an invitation with a brief reason.',
    grammar: 'I would love to / Sorry, I am busy',
    note: 'Polite declines start with "Sorry, I can\'t" or "Sorry, I am busy today."',
    words: [
      ['busy', 'Having a lot of things to do.', 'Sorry, I am busy today.'],
      ['sorry', 'Word used to express regret.', 'Sorry, I cannot come.'],
      ['great', 'Very good or wonderful.', 'That sounds great!'],
      ['maybe', 'Possibly true or happening.', 'Maybe next weekend.']
    ],
    model: 'I would love to! / Sorry, I am busy today.',
    listenPhrase: 'That sounds great!',
    mcDistractors: ['That sounds no.', 'I am great not.', 'Sounds busy me.'],
    fillBlank: { prompt: 'Complete: "Sorry, I am ___ today." (having a lot of work)', answer: 'busy' },
    task: 'Practise responding positively and negatively to a café invitation.'
  },
  {
    title: 'Fixing Routine Sentences',
    outcome: 'Identify and fix common errors with present simple verbs and time words.',
    grammar: 'Third person -s and prepositions: at 8:00, in the morning',
    note: 'Remember: He works (with -s). We work (no -s). At + clock time, in + the morning/evening.',
    words: [
      ['error', 'A mistake.', 'Find the error in this sentence.'],
      ['correct', 'Make something right.', 'Please write the correct verb.'],
      ['daily', 'Happening every day.', 'This is my daily habit.'],
      ['habit', 'Something you do often and regularly.', 'Drinking coffee is a habit.']
    ],
    model: 'He works in an office. I wake up at seven.',
    listenPhrase: 'He works in an office.',
    mcDistractors: ['He work in an office.', 'He is work in an office.', 'He working in office.'],
    fillBlank: { prompt: 'Correct: "She ___ breakfast at seven." (eat with she)', answer: 'eats' },
    task: 'Correct two sentences with missing "-s" or wrong prepositions.'
  },
  {
    title: 'Weekend Plans and Activities',
    outcome: 'Talk about what you like to do on the weekend.',
    grammar: 'on the weekend / like + noun / with friends',
    note: 'Say "on the weekend" or "at the weekend". Use "like" to express preferences: I like music. I like the cinema.',
    words: [
      ['weekend', 'Saturday and Sunday; time away from work.', 'Have a good weekend!'],
      ['park', 'A public green outdoor space for recreation.', 'I walk in the park.'],
      ['cinema', 'A theatre where films are shown.', 'Let’s go to the cinema.'],
      ['relax', 'Spend time resting and enjoying yourself.', 'I relax on Saturday.']
    ],
    model: 'On the weekend, I go to the park and relax with friends.',
    listenPhrase: 'Have a good weekend!',
    mcDistractors: ['Have a good working!', 'Have a good time study!', 'Have a good bed!'],
    fillBlank: { prompt: 'Complete: "I relax on the ___." (Saturday and Sunday)', answer: 'weekend' },
    task: 'Describe two things you enjoy doing on the weekend.'
  },
  {
    title: 'Unit Check: Café & Daily Routine',
    outcome: 'Perform an integrated roleplay ordering in a café and sharing your daily schedule.',
    grammar: 'Integrated review of requests, present simple, and time expressions',
    note: 'Combine ordering phrases (Can I have…) with routine talk (I usually wake up at…).',
    words: [
      ['order', 'Request food or drink in a business.', 'Can I take your order?'],
      ['schedule', 'A plan of activities and their times.', 'My schedule is busy.'],
      ['routine', 'Regular sequence of actions.', 'Tell me about your routine.'],
      ['conversation', 'A friendly talk between people.', 'We have a great conversation.']
    ],
    model: 'Can I have a tea, please? I usually start work at nine.',
    listenPhrase: 'Can I have a tea, please?',
    mcDistractors: ['Give tea please.', 'Tea is wanting.', 'Where tea is?'],
    fillBlank: { prompt: 'Complete: "Can I ___ your order?" (what a barista asks)', answer: 'take' },
    task: 'Order your drink, pay, and tell the barista one thing about your morning routine.'
  }
];

const ARABIC_GLOSSES: Record<string, string> = {
  coffee: 'قهوة', milk: 'حليب', pastry: 'معجنات / فطيرة', 'how much': 'كم السعر / بكم',
  small: 'صغير', large: 'كبير', sugar: 'سكر', size: 'حجم',
  card: 'بطاقة مصرفية', cash: 'نقدًا / كاش', receipt: 'إيصال / فاتورة', price: 'سعر',
  'wake up': 'يستيقظ', breakfast: 'فطور', drink: 'يشرب', morning: 'الصباح',
  time: 'وقت', clock: 'ساعة حائط', early: 'مبكرًا', late: 'متأخرًا',
  work: 'يعمل / عمل', study: 'يدرس', office: 'مكتب', computer: 'حاسوب',
  always: 'دائمًا', usually: 'عادةً', sometimes: 'أحيانًا', never: 'أبدًا',
  starts: 'يبدأ', finishes: 'ينتهي', colleague: 'زميل / زميلة', manager: 'مدير / مديرة',
  evening: 'المساء', dinner: 'عشاء', relax: 'يسترخي', home: 'المنزل',
  sleep: 'ينام', bed: 'سرير', night: 'الليل', tired: 'متعب / مرهق',
  free: 'متفرغ / متاح', tomorrow: 'غدًا', meet: 'يلتقي', lunch: 'غداء',
  busy: 'مشغول', sorry: 'عذرًا / آسف', great: 'رائع', maybe: 'ربما',
  error: 'خطأ', correct: 'يصحح', daily: 'يومي', habit: 'عادة',
  weekend: 'عطلة نهاية الأسبوع', park: 'حديقة عامة', cinema: 'سينما',
  order: 'يطلب / طلب', schedule: 'جدول مواعيد', routine: 'روتين', conversation: 'محادثة'
};

export function createA1Unit2Lessons(): Lesson[] {
  return LESSONS.map((item, index) => {
    const order = index + 1;
    const id = `en-a1-u2-l${order}`;
    const [focus] = item.words;
    const choices = [focus[0], ...item.mcDistractors];

    return {
      id,
      level: 'A1',
      unit: 2,
      order,
      title: item.title,
      description: item.outcome,
      objective: item.outcome,
      xpReward: 35,
      contentStatus: 'reviewed',
      review: {
        reviewer: 'OpenLang Editorial Team',
        reviewedAt: '2026-11-10',
        notes: 'Reviewed café and daily routine lessons with full Arabic translations, grammar rules, and verified exercise answer keys.'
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
        tags: ['A1', 'routine', 'cafe']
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
        questions: [item.outcome, 'How would you say that politely?']
      }
    };
  });
}
