import mongoose, { Schema, Document } from 'mongoose';

export interface ICustomCharacter extends Document {
  userId: string;
  language: string;
  name: string;
  tagline: string;
  era: string;
  avatar: string;
  personality: string;
  speakingStyle: string;
  initialMessage: string;
  suggestedTopics: string[];
  createdAt: Date;
  updatedAt: Date;
}

const CustomCharacterSchema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true, default: 'en' },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  tagline: { type: String, required: true, trim: true, maxlength: 140 },
  era: { type: String, default: 'Custom', trim: true, maxlength: 60 },
  avatar: { type: String, default: 'Sparkles', trim: true, maxlength: 40 },
  personality: { type: String, required: true, trim: true, maxlength: 600 },
  speakingStyle: { type: String, required: true, trim: true, maxlength: 400 },
  initialMessage: { type: String, required: true, trim: true, maxlength: 400 },
  suggestedTopics: { type: [String], default: [] }
}, { timestamps: true });

CustomCharacterSchema.index({ userId: 1, language: 1, createdAt: -1 });

export const CustomCharacter = mongoose.model<ICustomCharacter>('CustomCharacter', CustomCharacterSchema);
