import mongoose, { Schema, Document } from 'mongoose';

export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface IEnrollment extends Document {
  userId: string;
  language: string;
  cefrLevel: CEFR;
  xp: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  completedLessons: string[]; // lessonIds
  speakingMinutes: number;
  wordsLearned: number;
  accuracyScore: number;
}

const EnrollmentSchema: Schema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true },
  cefrLevel: { type: String, enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], default: 'A1' },
  xp: { type: Number, default: 0 },
  streakDays: { type: Number, default: 1 },
  lastActiveDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  completedLessons: { type: [String], default: [] },
  speakingMinutes: { type: Number, default: 0 },
  wordsLearned: { type: Number, default: 0 },
  accuracyScore: { type: Number, default: 0 }
}, {
  timestamps: true
});

// One progress record per learner per language.
EnrollmentSchema.index({ userId: 1, language: 1 }, { unique: true });

export const Enrollment = mongoose.model<IEnrollment>('Enrollment', EnrollmentSchema);
