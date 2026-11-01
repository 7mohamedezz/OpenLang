import mongoose, { Schema, Document } from 'mongoose';

export interface IVocabItem extends Document {
  userId: string;
  language: string;
  word: string;
  translation?: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  masteryLevel: 'learning' | 'reviewing' | 'mastered';
  notes?: string;
  createdAt: Date;
}

const VocabItemSchema: Schema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true, default: 'en' },
  word: { type: String, required: true },
  translation: { type: String, default: '' },
  definition: { type: String, required: true },
  exampleSentence: { type: String, default: '' },
  cefrLevel: { type: String, default: 'A1' },
  masteryLevel: { type: String, enum: ['learning', 'reviewing', 'mastered'], default: 'learning' },
  notes: { type: String, default: '' }
}, {
  timestamps: true
});

// A learner saves one copy of a word per language.
VocabItemSchema.index({ userId: 1, language: 1, word: 1 }, { unique: true });

export const VocabItem = mongoose.model<IVocabItem>('VocabItem', VocabItemSchema);
