import mongoose, { Schema } from 'mongoose';

export interface ISettings {
  userId: string;
  userName: string;
  userAvatar: string;
  nativeLanguage: string;
  learningGoal: string;
  provider: 'openai' | 'groq' | 'gemini' | 'custom' | 'builtin';
  apiKey?: string;
  model?: string;
  providerSettings?: Partial<Record<'openai' | 'groq' | 'gemini' | 'custom', { apiKey: string; model: string }>>;
  customEndpoint?: string;
  correctionStrictness: 'gentle' | 'balanced' | 'strict';
  tutorPersona: string;
  responseLength: 'concise' | 'balanced' | 'detailed';
  temperature: number;
  voiceSpeed: number; // 0.6 - 1.4
  voicePitch: number; // 0.8 - 1.2
  voiceAccent: 'US' | 'UK' | 'AU' | 'CA' | 'IN';
  preferredVoiceName?: string;
  autoPlayVoice: boolean;
  soundEffects: boolean;
  speechInputMode: 'voice' | 'text';
  dailyGoalMinutes: number;
}

const SettingsSchema: Schema = new Schema({
  userId: { type: String, required: true, default: 'default_user', unique: true },
  userName: { type: String, default: 'Alex Morgan' },
  userAvatar: { type: String, default: 'avatar-1' },
  nativeLanguage: { type: String, default: 'Spanish' },
  learningGoal: { type: String, default: 'conversational_fluency' },
  provider: { type: String, enum: ['openai', 'groq', 'gemini', 'custom', 'builtin'], default: 'groq' },
  apiKey: { type: String, default: '' },
  model: { type: String, default: 'llama-3.3-70b-versatile' },
  providerSettings: { type: Schema.Types.Mixed, default: {} },
  customEndpoint: { type: String, default: 'http://localhost:11434/v1' },
  correctionStrictness: { type: String, enum: ['gentle', 'balanced', 'strict'], default: 'balanced' },
  tutorPersona: { type: String, default: 'friendly' },
  responseLength: { type: String, enum: ['concise', 'balanced', 'detailed'], default: 'balanced' },
  temperature: { type: Number, default: 0.7 },
  voiceSpeed: { type: Number, default: 1.0 },
  voicePitch: { type: Number, default: 1.0 },
  voiceAccent: { type: String, default: 'US' },
  preferredVoiceName: { type: String, default: '' },
  autoPlayVoice: { type: Boolean, default: true },
  soundEffects: { type: Boolean, default: true },
  speechInputMode: { type: String, enum: ['voice', 'text'], default: 'voice' },
  dailyGoalMinutes: { type: Number, default: 15 }
}, {
  timestamps: true
});

export const Settings = mongoose.model<ISettings>('Settings', SettingsSchema);
