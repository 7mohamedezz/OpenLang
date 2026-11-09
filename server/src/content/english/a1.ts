import { Level } from '../types';
import { createA1Unit1Lessons } from './a1-unit1';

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
          // Reference lesson: this is the shape every new lesson should follow.
          id: 'en-a1-u1-l1',
          level: 'A1',
          unit: 1,
          order: 1,
          title: 'First Hellos & Names',
          description: 'Learn how to greet someone, say your name, and ask how they are doing.',
          objective: 'Greet the AI, state your name, and ask one friendly question.',
          xpReward: 30,
          contentStatus: 'authored',
          grammar: [
            {
              id: 'en-a1-u1-l1-g1',
              title: 'Verb "to be": am, is, are',
              explanation: 'Use "am" with I, "is" with he, she and it, and "are" with you, we and they.',
              examples: [
                { target: 'I am Alex.', translations: { es: 'Soy Alex.', fr: 'Je suis Alex.' } },
                { target: 'You are from Japan.', translations: { es: 'Eres de Japón.', fr: 'Tu viens du Japon.' } },
                { target: 'She is a student.', translations: { es: 'Ella es estudiante.', fr: 'Elle est étudiante.' } }
              ],
              commonMistakes: ['"I is Alex" — use "am" with I.', '"You is" — use "are" with you.']
            }
          ],
          vocabulary: [
            {
              id: 'en-a1-u1-l1-v1',
              term: 'Hello',
              translations: { es: 'Hola', fr: 'Bonjour' },
              definition: 'A greeting used when you meet someone.',
              example: 'Hello, my name is Alex.',
              exampleTranslations: { es: 'Hola, me llamo Alex.', fr: 'Bonjour, je m\'appelle Alex.' },
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v2',
              term: 'Name',
              translations: { es: 'Nombre', fr: 'Nom' },
              definition: 'The word people use to call you.',
              example: 'What is your name?',
              exampleTranslations: { es: '¿Cómo te llamas?', fr: 'Comment tu t\'appelles ?' },
              tags: ['introductions']
            },
            {
              id: 'en-a1-u1-l1-v3',
              term: 'Nice to meet you',
              translations: { es: 'Encantado de conocerte', fr: 'Enchanté de faire ta connaissance' },
              definition: 'A polite phrase said when meeting someone for the first time.',
              example: 'Nice to meet you, Ana.',
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v4',
              term: 'How are you?',
              translations: { es: '¿Cómo estás?', fr: 'Comment vas-tu ?' },
              definition: 'A friendly question about someone\'s day or health.',
              example: 'Hi Sam, how are you?',
              tags: ['greeting']
            },
            {
              id: 'en-a1-u1-l1-v5',
              term: 'Where are you from?',
              translations: { es: '¿De dónde eres?', fr: 'D\'où viens-tu ?' },
              definition: 'A question about someone\'s country or city.',
              example: 'Where are you from, Mei?',
              tags: ['introductions']
            }
          ],
          exercises: [
            {
              id: 'en-a1-u1-l1-e1',
              type: 'multiple-choice',
              prompt: 'Choose the correct word: "I ___ Alex."',
              options: ['am', 'is', 'are', 'be'],
              answerIndex: 0,
              explanation: 'Use "am" with the subject "I".'
            },
            {
              id: 'en-a1-u1-l1-e2',
              type: 'fill-blank',
              prompt: 'Complete the sentence: "She ___ a student."',
              answers: ['is'],
              explanation: 'Use "is" with he, she and it.'
            },
            {
              id: 'en-a1-u1-l1-e3',
              type: 'order-words',
              prompt: 'Put the words in the correct order.',
              tokens: ['name', 'My', 'Alex', 'is'],
              answer: 'My name is Alex',
              explanation: 'English statements follow subject + verb + complement.'
            },
            {
              id: 'en-a1-u1-l1-e4',
              type: 'multiple-choice',
              prompt: 'Someone says "Nice to meet you." What do you reply?',
              options: ['Nice to meet you too.', 'You are welcome.', 'See you tomorrow.', 'I am fine, thanks.'],
              answerIndex: 0,
              explanation: 'Answer the greeting with the same phrase plus "too".'
            },
            {
              id: 'en-a1-u1-l1-e5',
              type: 'listen-type',
              audioText: 'Hello, my name is Alex.',
              answers: ['Hello, my name is Alex.', 'Hello my name is Alex'],
              explanation: 'Listen for "Hello" and the possessive "my".'
            },
            {
              id: 'en-a1-u1-l1-e6',
              type: 'speak',
              targetText: 'Hi, I am Alex. Nice to meet you!',
              translations: { es: 'Hola, soy Alex. ¡Encantado de conocerte!', fr: 'Salut, je suis Alex. Enchanté de te rencontrer !' }
            }
          ],
          scenario: {
            prompt: 'You are meeting someone for the first time at an international student lounge. Greet them warmly and introduce yourself.',
            starter: 'Hi, my name is Alex. Nice to meet you! What is your name?',
            questions: ['What is your name?', 'Where are you from?', 'How are you today?']
          }
        },
        {
          id: 'en-a1-u1-l2',
          level: 'A1',
          unit: 1,
          order: 2,
          title: 'Countries, Cities & Nationalities',
          description: 'Explain where you live and where your hometown is located.',
          objective: 'Use "I am from..." and describe your country/city.',
          xpReward: 35,
          grammarFocus: 'Prepositions of place (from, in) & Nationalities',
          keyVocabulary: ['Country', 'City', 'Hometown', 'Capital', 'Live in'],
          scenario: {
            prompt: 'Your conversation partner is curious about your culture and where you grew up.',
            starter: 'I am from Tokyo in Japan. It is a big and vibrant city.',
            questions: ['Where do you live right now?', 'Is your hometown big or small?']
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
      lessons: [
        {
          id: 'en-a1-u2-l1',
          level: 'A1',
          unit: 2,
          order: 1,
          title: 'Ordering a Drink & Pastry',
          description: 'Practice ordering your morning coffee and asking how much it costs.',
          objective: 'Order a coffee, specify size/milk, and ask for the price.',
          xpReward: 40,
          grammarFocus: 'Polite requests: "Can I have...", "I would like..."',
          keyVocabulary: ['Coffee', 'Milk', 'Croissant', 'How much', 'Please', 'Receipt'],
          scenario: {
            prompt: 'You are at a bustling barista counter in London. Order your favorite drink and a snack.',
            starter: 'Good morning! Can I have a medium cappuccino with oat milk, please?',
            questions: ['What size would you like?', 'Would you like anything to eat with that?']
          }
        },
        {
          id: 'en-a1-u2-l2',
          level: 'A1',
          unit: 2,
          order: 2,
          title: 'My Daily Routine',
          description: 'Talk about what time you wake up, work, and what you do every evening.',
          objective: 'Use present simple to describe 3 daily activities.',
          xpReward: 45,
          grammarFocus: 'Present Simple tense with time adverbs (usually, every day, at 8 AM)',
          keyVocabulary: ['Wake up', 'Breakfast', 'Start work', 'Exercise', 'Go to sleep'],
          scenario: {
            prompt: 'Share your typical weekday schedule with a language buddy.',
            starter: 'I usually wake up at 7:30 AM and drink a warm cup of tea.',
            questions: ['What time do you start your day?', 'What is your favorite part of the evening?']
          }
        }
      ]
    }
  ]
};
