import mongoose, { Schema } from 'mongoose';
import { VoiceProviderId } from '../services/voice/types';

export interface IVoiceDefaults {
  key: string;
  defaultTtsProvider?: VoiceProviderId | null;
  defaultSttProvider?: VoiceProviderId | null;
}

const VoiceDefaultsSchema = new Schema<IVoiceDefaults>({
  key: { type: String, required: true, unique: true, default: 'defaults' },
  defaultTtsProvider: { type: String, enum: ['elevenlabs', 'deepgram', 'groq'], default: undefined },
  defaultSttProvider: { type: String, enum: ['elevenlabs', 'deepgram', 'groq'], default: undefined }
}, { timestamps: true, minimize: false });

export const VoiceDefaults = mongoose.model<IVoiceDefaults>('VoiceDefaults', VoiceDefaultsSchema);
