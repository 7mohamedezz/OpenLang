import mongoose, { Schema, Document } from 'mongoose';

export type ItemKind = 'vocab' | 'grammar' | 'exercise';

export interface IItemProgress extends Document {
  userId: string;
  language: string;
  kind: ItemKind;
  itemId: string;
  strength: number; // 0..1
  dueAt: Date;
  attempts: number;
  correct: number;
  lastSeenAt: Date;
}

const ItemProgressSchema: Schema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, required: true },
  kind: { type: String, enum: ['vocab', 'grammar', 'exercise'], required: true },
  itemId: { type: String, required: true },
  strength: { type: Number, default: 0 },
  dueAt: { type: Date, default: () => new Date() },
  attempts: { type: Number, default: 0 },
  correct: { type: Number, default: 0 },
  lastSeenAt: { type: Date, default: () => new Date() }
}, {
  timestamps: true
});

ItemProgressSchema.index({ userId: 1, language: 1, kind: 1, itemId: 1 }, { unique: true });
ItemProgressSchema.index({ userId: 1, language: 1, dueAt: 1 });

export const ItemProgress = mongoose.model<IItemProgress>('ItemProgress', ItemProgressSchema);
