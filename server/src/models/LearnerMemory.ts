import mongoose, { Schema, Document } from 'mongoose';

export interface ILearnerMemory extends Document {
  userId: string;
  language: string;
  note: string;
  source: 'user' | 'auto';
  createdAt: Date;
  updatedAt: Date;
}

const LearnerMemorySchema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true },
  note: { type: String, required: true, trim: true, maxlength: 240 },
  source: { type: String, enum: ['user', 'auto'], default: 'user' }
}, { timestamps: true });

LearnerMemorySchema.index({ userId: 1, language: 1, createdAt: -1 });

export const LearnerMemory = mongoose.model<ILearnerMemory>('LearnerMemory', LearnerMemorySchema);
