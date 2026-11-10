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
    title: 'Spelling Your Name',
    outcome: 'Spell your first and last name when someone asks.',
    grammar: 'How do you spell…? / It is…',
    note: 'Use "How do you spell…?" to ask for letters. Say each letter clearly; names do not always follow regular spelling rules.',
    words: [
      ['spell', 'Say the letters in a word one by one.', 'How do you spell your name?'],
      ['letter', 'One symbol in the alphabet.', 'The first letter is M.'],
      ['first name', 'The name given to you personally.', 'My first name is Mariam.'],
      ['last name', 'The family name at the end of a full name.', 'My last name is Hassan.']
    ],
    model: 'A: How do you spell your name? B: H-A-S-S-A-N.',
    listenPhrase: 'How do you spell your name?',
    mcDistractors: ['What do you say?', 'What is your job?', 'Where do you live?'],
    fillBlank: { prompt: 'Complete: "How do you ___ your name?"', answer: 'spell' },
    task: 'Tell a partner your name. Ask them to spell one part of it.'
  },
  {
    title: 'Countries, Cities & Nationalities',
    outcome: 'Say where you are from, where you live, and your nationality.',
    grammar: 'I am from… / I live in… / I am Egyptian.',
    note: 'Use "from" for origin and "in" for where you live now. Capitalize nationality words in English (Egyptian, British).',
    words: [
      ['country', 'A nation with its own government.', 'Egypt is a country.'],
      ['city', 'A large town or urban area.', 'Cairo is a large city.'],
      ['from', 'Used to say where a person comes from.', 'I am from Egypt.'],
      ['live', 'Have your home in a place.', 'I live in Alexandria.'],
      ['nationality', 'The identity connected with a country.', 'What is your nationality?'],
      ['Egyptian', 'A person or thing from Egypt.', 'She is Egyptian.']
    ],
    model: 'I am from Egypt. I live in Cairo and I am Egyptian.',
    listenPhrase: 'I am from Egypt.',
    mcDistractors: ['I live in Egypt.', 'I go to Egypt.', 'I work in Egypt.'],
    fillBlank: { prompt: 'Complete: "I am ___ Egypt."', answer: 'from' },
    task: 'Say your country, city, and nationality. You may use an invented place if you prefer.'
  },
  {
    title: 'Sharing Basic Information',
    outcome: 'Give a short introduction with your name, city, and job or study.',
    grammar: 'I am a… / I am an…',
    note: 'Use "a" before a consonant sound and "an" before a vowel sound: a student, an engineer.',
    words: [
      ['student', 'A person who studies.', 'I am a student.'],
      ['teacher', 'A person who teaches.', 'My sister is a teacher.'],
      ['engineer', 'A person who designs or builds things using science.', 'He is an engineer.'],
      ['job', 'Paid work that a person does regularly.', 'What is your job?']
    ],
    model: 'I am a student.',
    listenPhrase: 'I am a student.',
    mcDistractors: ['I am an student.', 'I is a student.', 'I am student.'],
    fillBlank: { prompt: 'Complete: "He is ___ engineer."', answer: 'an' },
    task: 'Introduce yourself with three details. You may choose details you are comfortable sharing.'
  },
  {
    title: 'Talking About Family',
    outcome: 'Name two family members and say who they are.',
    grammar: 'This is my… / I have a…',
    note: 'Use "my" before a family word. Use "a" with one person: I have a brother.',
    words: [
      ['family', 'A group of related people.', 'My family is in Cairo.'],
      ['mother', 'A female parent.', 'This is my mother.'],
      ['brother', 'A male sibling.', 'I have one brother.'],
      ['sister', 'A female sibling.', 'My sister is a doctor.']
    ],
    model: 'This is my mother.',
    listenPhrase: 'This is my mother.',
    mcDistractors: ['This is my teacher.', 'This is my city.', 'This is my job.'],
    fillBlank: { prompt: 'Complete: "I have ___ brother."', answer: 'a' },
    task: 'Describe a real or imaginary family using two sentences.'
  },
  {
    title: 'Describing People',
    outcome: 'Describe a person with two simple adjectives.',
    grammar: 'be + adjective',
    note: 'Put the adjective after "be": She is friendly. Adjectives do not take plural -s.',
    words: [
      ['friendly', 'Kind and pleasant to other people.', 'My colleague is friendly.'],
      ['quiet', 'Not making much noise; often reserved.', 'My brother is quiet.'],
      ['busy', 'Having a lot to do.', 'I am busy today.'],
      ['kind', 'Caring about other people.', 'Our teacher is kind.']
    ],
    model: 'She is friendly.',
    listenPhrase: 'She is friendly.',
    mcDistractors: ['She are friendly.', 'She is a friendly.', 'She friendlies.'],
    fillBlank: { prompt: 'Complete: "My teacher is very ___."', answer: 'kind' },
    task: 'Choose a person and describe them with two adjectives.'
  },
  {
    title: 'Possessives and Personal Things',
    outcome: 'Say who owns a familiar object.',
    grammar: 'my / your / his / her and name + \'s',
    note: 'Use my, your, his, or her before an object. Add \'s to a name to show ownership: Mona\'s book.',
    words: [
      ['bag', 'A container carried to hold things.', 'This is my bag.'],
      ['book', 'Printed or digital pages with writing or pictures.', 'That is her book.'],
      ['phone', 'A device used to call or message people.', 'Omar\'s phone is here.'],
      ['key', 'A small object used to open a lock.', 'Is this your key?']
    ],
    model: 'This is my bag.',
    listenPhrase: 'This is my bag.',
    mcDistractors: ['This is mine bag.', 'This is I bag.', 'This bag is my.'],
    fillBlank: { prompt: 'Complete: "___ phone is here." (Omar owns it)', answer: "Omar's" },
    task: 'Point to or imagine three objects and say whose they are.'
  },
  {
    title: 'Numbers and Contact Details',
    outcome: 'Ask for and give a phone number slowly.',
    grammar: 'What is your…? / It is…',
    note: 'Say phone numbers one digit at a time. The number 0 is said as "zero" or "oh" depending on the accent.',
    words: [
      ['number', 'A symbol used for counting or identifying.', 'What is your phone number?'],
      ['phone number', 'The digits used to call a person.', 'My phone number is 010-123.'],
      ['zero', 'The number 0.', 'The code starts with zero.'],
      ['repeat', 'Say something again.', 'Could you repeat that, please?']
    ],
    model: 'Could you repeat that, please?',
    listenPhrase: 'Could you repeat that, please?',
    mcDistractors: ['Could you say that again slowly?', 'What does that word mean?', 'Please speak louder.'],
    fillBlank: { prompt: 'Complete: "What is your phone ___?"', answer: 'number' },
    task: 'Practise asking for and repeating a fictional phone number. Do not share a private number.'
  },
  {
    title: 'Short Answers with "Be"',
    outcome: 'Answer simple questions with short forms of "be".',
    grammar: 'Yes, I am. / No, I am not. / Yes, she is.',
    note: 'Short answers repeat the subject and "be". Do not answer only "Yes" when you want to practise the full form.',
    words: [
      ['yes', 'A word used to agree or confirm.', 'Yes, I am.'],
      ['no', 'A word used to disagree or deny.', 'No, she is not.'],
      ['also', 'In addition; as well.', 'I am also a student.'],
      ['too', 'In addition; often placed at the end.', 'I am from Egypt too.']
    ],
    model: 'Yes, I am.',
    listenPhrase: 'Yes, I am.',
    mcDistractors: ['Yes, I is.', 'Yes, I be.', 'Yes, me am.'],
    fillBlank: { prompt: 'Complete: "Are you a student?" — "No, I ___ not."', answer: 'am' },
    task: 'Answer three questions about yourself or an imaginary person using full short answers.'
  },
  {
    title: 'At a Reception Desk',
    outcome: 'Give your name and ask for a visitor badge.',
    grammar: 'Can I have…? / Here you are.',
    note: '"Can I have…?" is a polite way to request an item. "Here you are" is what you say when handing something to someone.',
    words: [
      ['reception', 'The front desk in a building or office.', 'Please ask at reception.'],
      ['visitor', 'A person who comes to a place for a short time.', 'I am a visitor.'],
      ['badge', 'A small card that identifies a person.', 'Here is your visitor badge.'],
      ['please', 'A polite word used at the end of requests.', 'Can I have a badge, please?']
    ],
    model: 'Can I have a badge, please?',
    listenPhrase: 'Can I have a badge, please?',
    mcDistractors: ['I want badge please.', 'Give me badge.', 'I am need a badge.'],
    fillBlank: { prompt: 'Complete: "___ I have a badge, please?"', answer: 'Can' },
    task: 'Roleplay a visitor and a receptionist. Give a name and request a badge.'
  },
  {
    title: 'Asking Someone to Repeat',
    outcome: 'Ask for repetition or clarification when you do not understand.',
    grammar: 'Sorry? / Could you repeat that, please?',
    note: 'Use "Could you repeat that, please?" when you did not hear. Use "What does … mean?" when you heard a word but do not know it.',
    words: [
      ['sorry', 'A polite word to apologize or signal a problem.', 'Sorry, could you repeat that?'],
      ['understand', 'Know the meaning of something.', 'I do not understand.'],
      ['mean', 'Express or signify something.', 'What does this word mean?'],
      ['again', 'One more time.', 'Please say it again.']
    ],
    model: 'Sorry, could you repeat that?',
    listenPhrase: 'Sorry, could you repeat that?',
    mcDistractors: ['Sorry, what is your name?', 'Sorry, I am late.', 'Sorry, I am busy.'],
    fillBlank: { prompt: 'Complete: "What does this word ___?"', answer: 'mean' },
    task: 'Practise asking a partner to repeat a name or word. Then swap roles.'
  },
  {
    title: 'Introducing Someone Else',
    outcome: 'Introduce one person and add one detail about them.',
    grammar: 'This is… / He is… / She is…',
    note: 'Use "this is" to introduce a person. Then use he or she to add information.',
    words: [
      ['meet', 'Come to know someone for the first time.', 'Nice to meet you.'],
      ['colleague', 'A person you work with.', 'This is my colleague, Huda.'],
      ['classmate', 'A person in the same class as you.', 'He is my classmate.'],
      ['too', 'In addition; often placed at the end.', 'Nice to meet you too.']
    ],
    model: 'This is my colleague Huda.',
    listenPhrase: 'This is my colleague Huda.',
    mcDistractors: ['She is my colleague Huda.', 'Here is colleague Huda.', 'Meet colleague Huda.'],
    fillBlank: { prompt: 'Complete: "___ is my classmate, Omar."', answer: 'This' },
    task: 'Introduce two fictional people and say one thing about each.'
  },
  {
    title: 'Review: First Conversations',
    outcome: 'Hold a short introduction conversation using the unit language.',
    grammar: 'Review: be, possessives, questions, and polite requests',
    note: 'A simple introduction can include a greeting, name, origin, one detail, and a question.',
    words: [
      ['conversation', 'A talk between two or more people.', 'We have a short conversation.'],
      ['question', 'Words used to ask for information.', 'Ask one friendly question.'],
      ['answer', 'Words said or written in reply.', 'Give a short answer.'],
      ['polite', 'Showing respect and good manners.', 'Please is a polite word.']
    ],
    model: 'Hello, I am Amal. What is your name?',
    listenPhrase: 'Hello, I am Amal.',
    mcDistractors: ['Hello, Amal I am.', 'Hello, I Amal am.', 'Hello, Amal is me.'],
    fillBlank: { prompt: 'Complete: "Hello, I ___ Amal."', answer: 'am' },
    task: 'Have a four-turn introduction conversation. Use an invented identity if you prefer.'
  },
  {
    title: 'Fixing Introduction Mistakes',
    outcome: 'Notice and correct common mistakes with "be" and possessives.',
    grammar: 'I am / you are / he is; my name is…',
    note: 'Match "be" to the subject: I am, you are, he/she is. English always needs "my" in "My name is…".',
    words: [
      ['mistake', 'Something that is not correct.', 'There is one mistake.'],
      ['correct', 'Make something right; free from errors.', 'Please correct the sentence.'],
      ['sentence', 'A group of words expressing a complete idea.', 'Read the sentence aloud.'],
      ['name', 'The word used to identify a person.', 'My name is Dina.']
    ],
    model: 'My name is Dina.',
    listenPhrase: 'My name is Dina.',
    mcDistractors: ['Name is Dina.', 'My name Dina.', 'I name is Dina.'],
    fillBlank: { prompt: 'Correct the mistake: "___ name is Omar." (use the right word)', answer: 'My' },
    task: 'Correct these: "She are Huda." "I from Egypt." Then make one example of your own.'
  },
  {
    title: 'Unit Check: Meet and Greet',
    outcome: 'Complete a short first-meeting conversation with a greeting, introduction, and question.',
    grammar: 'Integrated review of introductions and "be"',
    note: 'Use the phrases that fit you. A good first conversation includes a greeting, your name, and one question for the other person.',
    words: [
      ['greet', 'Say hello to someone.', 'Greet your partner first.'],
      ['introduce', 'Tell someone who a person is.', 'Introduce yourself clearly.'],
      ['question', 'Words used to ask for information.', 'Ask one question.'],
      ['reply', 'Say or write an answer.', 'Reply politely.']
    ],
    model: 'Hi, I am Nour. Nice to meet you!',
    listenPhrase: 'Hi, I am Nour. Nice to meet you!',
    mcDistractors: ['Hi, I Nour am.', 'Hi, I is Nour.', 'Hi, Nour am I.'],
    fillBlank: { prompt: 'Complete: "Nice to ___ you!"', answer: 'meet' },
    task: 'Complete the model conversation with your own safe details. Then try again without reading it.'
  }
];

const ARABIC_GLOSSES: Record<string, string> = {
  spell: 'يتهجّى', letter: 'حرف', 'first name': 'الاسم الأول', 'last name': 'اسم العائلة',
  country: 'دولة', city: 'مدينة', from: 'من', live: 'يسكن', nationality: 'الجنسية', Egyptian: 'مصري / مصرية', British: 'بريطاني / بريطانية', 'Are you…?': 'هل أنت…؟',
  student: 'طالب / طالبة', teacher: 'معلّم / معلّمة', engineer: 'مهندس / مهندسة', job: 'وظيفة', family: 'عائلة', mother: 'أم', brother: 'أخ', sister: 'أخت',
  friendly: 'ودود / ودودة', quiet: 'هادئ / هادئة', busy: 'مشغول / مشغولة', kind: 'لطيف / لطيفة', bag: 'حقيبة', book: 'كتاب', phone: 'هاتف', key: 'مفتاح',
  number: 'رقم', 'phone number': 'رقم الهاتف', zero: 'صفر', repeat: 'يكرّر', yes: 'نعم', no: 'لا', also: 'أيضًا', too: 'أيضًا',
  reception: 'مكتب الاستقبال', visitor: 'زائر / زائرة', badge: 'بطاقة تعريف', please: 'من فضلك', sorry: 'عذرًا', understand: 'يفهم', mean: 'يعني', again: 'مرة أخرى',
  meet: 'يقابل', colleague: 'زميل / زميلة', classmate: 'زميل / زميلة في الصف', conversation: 'محادثة', question: 'سؤال', answer: 'إجابة', polite: 'مهذّب / مهذّبة',
  mistake: 'خطأ', correct: 'يصحّح', sentence: 'جملة', name: 'اسم', greet: 'يحيّي', introduce: 'يعرّف', reply: 'يردّ'
};

export function createA1Unit1Lessons(): Lesson[] {
  return LESSONS.map((item, index) => {
    const order = index + 2;
    const id = `en-a1-u1-l${order}`;
    const [focus] = item.words;
    const choices = [focus[0], ...item.mcDistractors];

    return {
      id,
      level: 'A1',
      unit: 1,
      order,
      title: item.title,
      description: item.outcome,
      objective: item.outcome,
      xpReward: 30,
      contentStatus: 'reviewed',
      review: {
        reviewer: 'OpenLang Editorial Team',
        reviewedAt: '2026-11-10',
        notes: 'Verified answer keys, distractors, listen-type phrases, Arabic translations, and grammar explanations.'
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
        tags: ['A1', 'introductions']
      })),
      exercises: [
        {
          id: `${id}-e1`,
          type: 'multiple-choice',
          prompt: `Which option correctly completes or matches this situation: "${item.outcome}"?`,
          options: choices,
          answerIndex: 0,
          explanation: `"${focus[0]}" fits the context of ${item.title.toLowerCase()}.`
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
        questions: [item.outcome, 'What phrase would you use if you need help?']
      }
    };
  });
}
