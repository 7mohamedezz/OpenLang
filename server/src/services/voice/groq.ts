import {
  toLanguageCode,
  VoiceError,
  VoiceModelOption,
  VoiceOption,
  VoiceProvider,
  VoiceSynthesisOptions,
  VoiceSynthesisResult,
  VoiceTestResult,
  VoiceTranscriptionOptions,
  VoiceTranscriptionResult
} from './types';
import {
  mapVoiceError,
  providerFetch,
  readUpstreamError,
  redactSecret,
  throwProviderError
} from './http';

const API_BASE = 'https://api.groq.com/openai/v1';

const TTS_MODELS: VoiceModelOption[] = [
  { id: 'playai-tts', label: 'PlayAI TTS (English)', maxChars: 10000 }
];

const STT_MODELS: VoiceModelOption[] = [
  { id: 'whisper-large-v3-turbo', label: 'Whisper Large v3 Turbo (fast)' },
  { id: 'whisper-large-v3', label: 'Whisper Large v3 (accurate)' }
];

const VOICES: VoiceOption[] = [
  'Fritz', 'Aaliyah', 'Adelaide', 'Angelo', 'Arista', 'Atlas', 'Basil', 'Briggs',
  'Calum', 'Celeste', 'Cheyenne', 'Chip', 'Cillian', 'Deedee', 'Gail', 'Indigo',
  'Mamaw', 'Mason', 'Mikail', 'Mitch', 'Nia', 'Quinn', 'Ruby', 'Serena', 'Thunder'
].map(name => ({ id: `${name}-PlayAI`, name: `${name} (PlayAI)` }));

function authHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` };
}

export const groqVoiceProvider: VoiceProvider = {
  id: 'groq',
  name: 'Groq',
  capabilities: ['tts', 'stt'],
  ttsModels: TTS_MODELS,
  sttModels: STT_MODELS,
  defaultTtsModel: 'playai-tts',
  defaultSttModel: 'whisper-large-v3-turbo',
  defaultVoiceId: 'Fritz-PlayAI',

  getMaxTextChars(modelId?: string): number {
    return TTS_MODELS.find(model => model.id === modelId)?.maxChars ?? 10000;
  },

  async testConnection(apiKey: string): Promise<VoiceTestResult> {
    const start = Date.now();
    try {
      const response = await providerFetch('Groq', `${API_BASE}/models`, {
        method: 'GET',
        headers: authHeaders(apiKey)
      }, 10000);
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        const { message, raw } = await readUpstreamError(response);
        const mapped = mapVoiceError('Groq', response.status, redactSecret(message, apiKey), raw);
        return { success: false, latencyMs, message: mapped.message, modelUsed: 'account' };
      }
      await response.arrayBuffer().catch(() => undefined);
      return { success: true, latencyMs, message: 'Connected to Groq.', modelUsed: 'account' };
    } catch (error: any) {
      const message = error instanceof VoiceError
        ? error.message
        : 'Could not reach Groq. Check the server internet connection and try again.';
      return { success: false, latencyMs: Date.now() - start, message, modelUsed: 'account' };
    }
  },

  async listVoices(_apiKey: string): Promise<VoiceOption[]> {
    return VOICES.map(voice => ({ ...voice }));
  },

  async synthesize(apiKey: string, options: VoiceSynthesisOptions): Promise<VoiceSynthesisResult> {
    const modelId = options.modelId || this.defaultTtsModel;
    const voiceId = options.voiceId || this.defaultVoiceId || VOICES[0].id;
    const text = options.text.trim();
    if (!text) {
      throw new VoiceError('invalid_request', 400, 'Text is required for speech synthesis.');
    }
    const maxChars = this.getMaxTextChars(modelId);
    if (text.length > maxChars) {
      throw new VoiceError(
        'payload_too_large',
        413,
        `Groq accepts at most ${maxChars.toLocaleString()} characters per request.`
      );
    }

    const response = await providerFetch('Groq', `${API_BASE}/audio/speech`, {
      method: 'POST',
      headers: {
        ...authHeaders(apiKey),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelId,
        input: text,
        voice: voiceId,
        response_format: 'wav'
      })
    }, 30000);
    if (!response.ok) await throwProviderError('Groq', response, apiKey);
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.byteLength) {
      throw new VoiceError('provider_down', 502, 'Groq returned empty audio. Try again.');
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() || 'audio/wav';
    return {
      audio,
      mimeType: contentType.startsWith('audio/') ? contentType : 'audio/wav'
    };
  },

  async transcribe(apiKey: string, options: VoiceTranscriptionOptions): Promise<VoiceTranscriptionResult> {
    if (!options.audio.byteLength) {
      throw new VoiceError('invalid_request', 400, 'Audio is required for transcription.');
    }
    const modelId = options.modelId || this.defaultSttModel;
    const form = new FormData();
    form.append('model', modelId);
    form.append('response_format', 'json');
    const languageCode = toLanguageCode(options.language);
    if (languageCode) form.append('language', languageCode);
    const blob = new Blob([new Uint8Array(options.audio)], { type: options.mimeType || 'application/octet-stream' });
    form.append('file', blob, options.filename || 'recording.webm');

    const response = await providerFetch('Groq', `${API_BASE}/audio/transcriptions`, {
      method: 'POST',
      headers: authHeaders(apiKey),
      body: form
    }, 60000);
    if (!response.ok) await throwProviderError('Groq', response, apiKey);
    const data = await response.json() as any;
    if (typeof data?.text !== 'string') {
      throw new VoiceError('provider_down', 502, 'Groq returned no transcript. Try again.');
    }
    return {
      text: data.text.trim(),
      language: typeof data.language === 'string' ? data.language : undefined
    };
  }
};
