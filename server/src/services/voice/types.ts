export type VoiceProviderId = 'elevenlabs' | 'deepgram' | 'groq';
export type VoiceCapability = 'tts' | 'stt';
export type VoiceErrorCode =
  | 'invalid_key'
  | 'quota_exceeded'
  | 'rate_limited'
  | 'unsupported_language'
  | 'provider_down'
  | 'invalid_request'
  | 'unsupported_audio'
  | 'not_configured'
  | 'config_error'
  | 'payload_too_large'
  | 'disabled'
  | 'limit_exceeded';

export interface VoiceModelOption {
  id: string;
  label: string;
  maxChars?: number;
}

export interface VoiceOption {
  id: string;
  name: string;
  category?: string;
  description?: string;
  labels?: Record<string, string>;
  previewUrl?: string;
}

export interface VoiceSynthesisOptions {
  text: string;
  voiceId: string;
  modelId: string;
  language?: string;
  variant?: string;
  speed?: number;
}

export interface VoiceSynthesisResult {
  audio: Buffer;
  mimeType: string;
}

export interface VoiceTranscriptionOptions {
  audio: Buffer;
  mimeType: string;
  filename?: string;
  language?: string;
  modelId: string;
}

export interface VoiceTranscriptionResult {
  text: string;
  language?: string;
}

export interface VoiceTestResult {
  success: boolean;
  latencyMs: number;
  message: string;
  modelUsed: string;
}

export interface VoiceProvider {
  id: VoiceProviderId;
  name: string;
  capabilities: VoiceCapability[];
  ttsModels: VoiceModelOption[];
  sttModels: VoiceModelOption[];
  defaultTtsModel: string;
  defaultSttModel: string;
  defaultVoiceId?: string;
  getMaxTextChars(modelId?: string): number;
  cacheKeySettings?(options: VoiceSynthesisOptions): Record<string, unknown>;
  testConnection(apiKey: string): Promise<VoiceTestResult>;
  listVoices(apiKey: string): Promise<VoiceOption[]>;
  synthesize(apiKey: string, options: VoiceSynthesisOptions): Promise<VoiceSynthesisResult>;
  transcribe(apiKey: string, options: VoiceTranscriptionOptions): Promise<VoiceTranscriptionResult>;
}

export class VoiceError extends Error {
  code: VoiceErrorCode;
  status: number;

  constructor(code: VoiceErrorCode, status: number, message: string) {
    super(message);
    this.name = 'VoiceError';
    this.code = code;
    this.status = status;
  }
}

// Provider errors are normalized so routes and the UI can show a clear message
// without ever including credentials or raw upstream payloads.
export function toLanguageCode(value?: string): string | undefined {
  if (!value) return undefined;
  const code = value.trim().split('-')[0].toLowerCase();
  return /^[a-z]{2,3}$/.test(code) ? code : undefined;
}
