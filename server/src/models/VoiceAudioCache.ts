import mongoose, { Schema } from 'mongoose';

export interface IVoiceAudioCache {
  key: string;
  provider: string;
  model: string;
  voiceId: string;
  language?: string;
  variant?: string;
  speed?: number;
  mimeType: string;
  audio: Buffer;
  byteLength: number;
  createdAt: Date;
  expiresAt: Date;
}

const VoiceAudioCacheSchema = new Schema<IVoiceAudioCache>({
  key: { type: String, required: true, unique: true },
  provider: { type: String, required: true },
  model: { type: String, required: true },
  voiceId: { type: String, required: true },
  language: { type: String, default: '' },
  variant: { type: String, default: '' },
  speed: { type: Number, default: 1 },
  mimeType: { type: String, required: true },
  audio: { type: Buffer, required: true },
  byteLength: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true }
}, { versionKey: false });

VoiceAudioCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const VoiceAudioCache = mongoose.model<IVoiceAudioCache>('VoiceAudioCache', VoiceAudioCacheSchema);
