import mongoose, { Schema, Document } from 'mongoose';

export type ThreadMode = 'chat' | 'lesson' | 'roleplay' | 'characters' | 'debates';

export interface IThreadFeedback {
  original: string;
  corrected: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'tense' | 'preposition' | 'pronunciation';
}

export interface IThreadMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isCorrect?: boolean;
  feedback?: IThreadFeedback[];
  betterAlternatives?: string[];
  suggestedStarters?: string[];
  vocabularyHighlights?: { word: string; definition: string; level: string }[];
  timestamp: Date;
}

export interface IConversationThread extends Document {
  userId: string;
  language: string;
  mode: ThreadMode;
  contextId: string;
  summary?: string;
  messages: IThreadMessage[];
  metadata?: {
    completedGoals?: number[];
    userStance?: 'pro' | 'con';
    round?: number;
  };
  updatedAt: Date;
  createdAt: Date;
}

const ThreadFeedbackSchema = new Schema({
  original: { type: String, required: true },
  corrected: { type: String, required: true },
  explanation: { type: String, required: true },
  category: { type: String, default: 'grammar' }
}, { _id: false });

const ThreadMessageSchema = new Schema({
  id: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  isCorrect: { type: Boolean },
  feedback: { type: [ThreadFeedbackSchema], default: undefined },
  betterAlternatives: { type: [String], default: undefined },
  suggestedStarters: { type: [String], default: undefined },
  vocabularyHighlights: {
    type: [{
      word: { type: String, required: true },
      definition: { type: String, required: true },
      level: { type: String, required: true }
    }],
    default: undefined
  },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const ConversationThreadSchema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true },
  mode: { type: String, enum: ['chat', 'lesson', 'roleplay', 'characters', 'debates'], required: true },
  contextId: { type: String, required: true, default: 'default' },
  summary: { type: String, default: '' },
  messages: { type: [ThreadMessageSchema], default: [] },
  metadata: {
    type: {
      completedGoals: { type: [Number], default: undefined },
      userStance: { type: String, enum: ['pro', 'con'], default: undefined },
      round: { type: Number, default: undefined }
    },
    default: {}
  }
}, { timestamps: true });

ConversationThreadSchema.index({ userId: 1, language: 1, mode: 1, contextId: 1 }, { unique: true });

export const ConversationThread = mongoose.model<IConversationThread>('ConversationThread', ConversationThreadSchema);
