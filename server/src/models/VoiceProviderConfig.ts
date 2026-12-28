import mongoose, { Schema } from 'mongoose';
import { VoiceProviderId } from '../services/voice/types';

export interface IEncryptedVoiceKey {
  v: 1;
  salt: string;
  iv: string;
  tag: string;
  ciphertext: string;
}

export interface IVoiceProviderConfig {
  provider: VoiceProviderId;
  encryptedApiKey?: IEncryptedVoiceKey;
  ttsVoiceId?: string;
  ttsModel?: string;
  sttModel?: string;
}

const EncryptedVoiceKeySchema = new Schema<IEncryptedVoiceKey>({
  v: { type: Number, required: true },
  salt: { type: String, required: true },
  iv: { type: String, required: true },
  tag: { type: String, required: true },
  ciphertext: { type: String, required: true }
}, { _id: false });

const VoiceProviderConfigSchema = new Schema<IVoiceProviderConfig>({
  provider: { type: String, required: true, unique: true, enum: ['elevenlabs', 'deepgram', 'groq'] },
  encryptedApiKey: { type: EncryptedVoiceKeySchema, default: undefined },
  ttsVoiceId: { type: String, default: '' },
  ttsModel: { type: String, default: '' },
  sttModel: { type: String, default: '' }
}, { timestamps: true });

export const VoiceProviderConfig = mongoose.model<IVoiceProviderConfig>('VoiceProviderConfig', VoiceProviderConfigSchema);
