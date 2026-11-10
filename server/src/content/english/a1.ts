import { Level } from '../types';
import { createA1Unit1Lessons } from './a1-unit1';
import { createA1Unit2Lessons } from './a1-unit2';
import { createA1Unit3Lessons } from './a1-unit3';

export const A1: Level = {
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
      id: 'en-a1-u1',
      unitNumber: 1,
      title: 'Meeting People & Introductions',
      theme: 'Social Foundations',
      lessons: [
        {
          // Reference lesson — reviewed and ready. All new lessons should follow this shape.
          id: 'en-a1-u1-l1',
          level: 'A1',
          unit: 1,
          order: 1,
          title: 'First Hellos & Names',
          description: 'Learn how to greet someone, say your name, and ask how they are doing.',
          objective: 'Greet someone, state your name, and ask one friendly question.',
          xpReward: 30,
          contentStatus: 'reviewed',
          review: {
            reviewer: 'OpenLang Editorial Team',
            reviewedAt: '2026-11-10',
            notes: 'Verified answer keys, Arabic glosses, and full exercise variety (MC, fill-blank, order-words, listen-type, speak).'
          },
          grammar: [
            {
              id: 'en-a1-u1-l1-g1',
              title: 'Verb "to be": am, is, are',
              explanation: 'Use "am" with I, "is" with he/she/it, and "are" with you/we/they. Arabic: الفعل "to be" لا يُستخدم في الجمل الاسمية في العربية، لكنه واجب في الإنجليزية.',
              examples: [
                { target: 'I am Alex.', translations: { ar: 'أنا أليكس.', es: 'Soy Alex.', fr: 'Je suis Alex.' } },
                { target: 'You are from Egypt.', translations: { ar: 'أنتَ من مصر.', es: 'Eres de Egipto.', fr: 'Tu viens d\'Égypte.' } },
                { target: 'She is a student.', translations: { ar: 'هي طالبة.', es: 'Ella es estudiante.', fr: 'Elle est étudiante.' } }
              ],
              commonMistakes: [
                '"I is Alex" — use "am" with I. Arabic speakers often omit the verb; in English it is required.',
                '"You is" — use "are" with you.',
                '"She student" — "is" cannot be dropped in English, unlike Arabic.'
              ]
            }
          ],
          vocabulary: [
            {
              id: 'en-a1-u1-l1-v1',
              term: 'Hello',
              translations: { ar: 'مرحباً / أهلاً', es: 'Hola', fr: 'Bonjour' },
              definition: 'A greeting used when you meet someone.',
              example: 'Hello, my name is Alex.',
              exampleTranslations: { ar: 'مرحباً، اسمي أليكس.', es: 'Hola, me llamo Alex.', fr: 'Bonjour, je m\'appelle Alex.' },
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v2',
              term: 'Name',
              translations: { ar: 'اسم', es: 'Nombre', fr: 'Nom' },
              definition: 'The word people use to call you.',
              example: 'What is your name?',
              exampleTranslations: { ar: 'ما اسمُك؟', es: '¿Cómo te llamas?', fr: 'Comment tu t\'appelles ?' },
              tags: ['introductions']
            },
            {
              id: 'en-a1-u1-l1-v3',
              term: 'Nice to meet you',
              translations: { ar: 'تشرّفت بمعرفتك', es: 'Encantado de conocerte', fr: 'Enchanté de faire ta connaissance' },
              definition: 'A polite phrase said when meeting someone for the first time.',
              example: 'Nice to meet you, Sara.',
              exampleTranslations: { ar: 'تشرّفت بمعرفتك، سارة.', es: 'Encantado de conocerte, Sara.' },
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v4',
              term: 'How are you?',
              translations: { ar: 'كيف حالُك؟', es: '¿Cómo estás?', fr: 'Comment vas-tu ?' },
              definition: 'A friendly question about someone\'s wellbeing.',
              example: 'Hi Tariq, how are you?',
              exampleTranslations: { ar: 'مرحباً طارق، كيف حالُك؟' },
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v5',
              term: 'Where are you from?',
              translations: { ar: 'من أين أنتَ؟', es: '¿De dónde eres?', fr: 'D\'où viens-tu ?' },
              definition: 'A question about someone\'s country or city.',
              example: 'Where are you from, Nour?',
              exampleTranslations: { ar: 'من أين أنتِ، نور؟' },
              tags: ['introductions']
            }
          ],
          exercises: [
            {
              id: 'en-a1-u1-l1-e1',
              type: 'multiple-choice',
              prompt: 'Choose the correct word: "I ___ Mona."',
              options: ['am', 'is', 'are', 'be'],
              answerIndex: 0,
              explanation: 'Use "am" with the subject "I". Never "I is" or "I are".'
            },
            {
              id: 'en-a1-u1-l1-e2',
              type: 'fill-blank',
              prompt: 'Complete the sentence: "She ___ a student."',
              answers: ['is'],
              explanation: 'Use "is" with he, she, and it.'
            },
            {
              id: 'en-a1-u1-l1-e3',
              type: 'order-words',
              prompt: 'Put the words in the correct order to introduce yourself.',
              tokens: ['name', 'My', 'Nour', 'is'],
              answer: 'My name is Nour',
              explanation: 'English word order: subject (My name) + verb (is) + complement (Nour).'
            },
            {
              id: 'en-a1-u1-l1-e4',
              type: 'multiple-choice',
              prompt: 'Someone says "Nice to meet you." What is the correct reply?',
              options: ['Nice to meet you too.', 'Yes, please.', 'See you later.', 'I am from Egypt.'],
              answerIndex: 0,
              explanation: 'Reply with the same phrase plus "too" to be polite.'
            },
            {
              id: 'en-a1-u1-l1-e5',
              type: 'listen-type',
              audioText: 'Hello, my name is Alex.',
              answers: ['Hello, my name is Alex.', 'Hello my name is Alex', 'hello my name is alex'],
              explanation: 'Listen carefully for "Hello", "my name", and "is".'
            },
            {
              id: 'en-a1-u1-l1-e6',
              type: 'speak',
              targetText: 'Hi, I am Nour. Nice to meet you!',
              translations: { ar: 'مرحباً، أنا نور. تشرّفت بمعرفتك!', es: 'Hola, soy Nour. ¡Encantado de conocerte!' }
            }
          ],
          scenario: {
            prompt: 'You are meeting someone for the first time at a community centre. Greet them warmly and introduce yourself.',
            starter: 'Hi, my name is Nour. Nice to meet you! What is your name?',
            questions: ['What is your name?', 'Where are you from?', 'How are you today?']
          }
        },
        ...createA1Unit1Lessons()
      ]
    },
    {
      id: 'en-a1-u2',
      unitNumber: 2,
      title: 'At the Coffee Shop & Everyday Routine',
      theme: 'Daily Interactions',
      lessons: createA1Unit2Lessons()
    },
    {
      id: 'en-a1-u3',
      unitNumber: 3,
      title: 'Getting Around & Survival English',
      theme: 'Survival English',
      lessons: createA1Unit3Lessons()
    }
  ]
};
