import mongoose, { Schema, Document } from 'mongoose';

export interface IMistakeItem extends Document {
  userId: string;
  language: string;
  originalText: string;
  correctedText: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'pronunciation' | 'tense' | 'preposition';
  contextMode: string; // 'chat', 'roleplay', 'debates', etc.
  resolved: boolean;
  createdAt: Date;
}

const MistakeItemSchema: Schema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true, default: 'en' },
  originalText: { type: String, required: true },
  correctedText: { type: String, required: true },
  explanation: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['grammar', 'vocabulary', 'pronunciation', 'tense', 'preposition'],
    default: 'grammar' 
  },
  contextMode: { type: String, default: 'chat' },
  resolved: { type: Boolean, default: false }
}, {
  timestamps: true
});

MistakeItemSchema.index({ userId: 1, language: 1, createdAt: -1 });

export const MistakeItem = mongoose.model<IMistakeItem>('MistakeItem', MistakeItemSchema);
