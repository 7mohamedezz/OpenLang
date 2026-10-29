import mongoose, { Schema, Document } from 'mongoose';

export interface IUserProgress extends Document {
  userId: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  xp: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  completedLessons: string[]; // lessonIds
  speakingMinutes: number;
  wordsLearned: number;
  accuracyScore: number;
  unlockedModes: string[];
}

const UserProgressSchema: Schema = new Schema({
  userId: { type: String, required: true, default: 'default_user', unique: true },
  cefrLevel: { type: String, enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], default: 'A1' },
  xp: { type: Number, default: 0 },
  streakDays: { type: Number, default: 1 },
  lastActiveDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  completedLessons: { type: [String], default: [] },
  speakingMinutes: { type: Number, default: 0 },
  wordsLearned: { type: Number, default: 0 },
  accuracyScore: { type: Number, default: 85 },
  unlockedModes: { type: [String], default: ['chat', 'roleplay', 'characters', 'debates', 'call', 'sentence-master'] }
}, {
  timestamps: true
});

export const UserProgress = mongoose.model<IUserProgress>('UserProgress', UserProgressSchema);
