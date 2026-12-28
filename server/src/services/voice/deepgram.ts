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

const API_BASE = 'https://api.deepgram.com';

// Deepgram uses the voice id as the TTS model; "aura-2" is the selectable family marker.
const TTS_MODELS: VoiceModelOption[] = [
  { id: 'aura-2', label: 'Aura 2 (English)', maxChars: 2000 }
];

const STT_MODELS: VoiceModelOption[] = [
  { id: 'nova-3', label: 'Nova 3 (most accurate)' },
  { id: 'nova-2', label: 'Nova 2' },
  { id: 'nova-2-phonecall', label: 'Nova 2 Phonecall' }
];

const VOICES: VoiceOption[] = [
  ['aura-2-thalia-en', 'Thalia'],
  ['aura-2-andromeda-en', 'Andromeda'],
  ['aura-2-helena-en', 'Helena'],
  ['aura-2-apollo-en', 'Apollo'],
  ['aura-2-arcas-en', 'Arcas'],
  ['aura-2-aurora-en', 'Aurora'],
  ['aura-2-atlas-en', 'Atlas'],
  ['aura-2-luna-en', 'Luna'],
  ['aura-2-orion-en', 'Orion'],
  ['aura-2-selene-en', 'Selene'],
  ['aura-2-zeus-en', 'Zeus']
].map(([id, name]) => ({ id, name: `${name} (Aura 2, English)` }));

function authHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Token ${apiKey}` };
}

export const deepgramProvider: VoiceProvider = {
  id: 'deepgram',
  name: 'Deepgram',
  capabilities: ['tts', 'stt'],
  ttsModels: TTS_MODELS,
  sttModels: STT_MODELS,
  defaultTtsModel: 'aura-2',
  defaultSttModel: 'nova-3',
  defaultVoiceId: 'aura-2-thalia-en',

  getMaxTextChars(modelId?: string): number {
    return TTS_MODELS.find(model => model.id === modelId)?.maxChars ?? 2000;
  },

  async testConnection(apiKey: string): Promise<VoiceTestResult> {
    const start = Date.now();
    try {
      const response = await providerFetch('Deepgram', `${API_BASE}/v1/projects`, {
        method: 'GET',
        headers: authHeaders(apiKey)
      }, 10000);
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        const { message, raw } = await readUpstreamError(response);
        const mapped = mapVoiceError('Deepgram', response.status, redactSecret(message, apiKey), raw);
        return { success: false, latencyMs, message: mapped.message, modelUsed: 'account' };
      }
      await response.arrayBuffer().catch(() => undefined);
      return { success: true, latencyMs, message: 'Connected to Deepgram.', modelUsed: 'account' };
    } catch (error: any) {
      const message = error instanceof VoiceError
        ? error.message
        : 'Could not reach Deepgram. Check the server internet connection and try again.';
      return { success: false, latencyMs: Date.now() - start, message, modelUsed: 'account' };
    }
  },

  async listVoices(_apiKey: string): Promise<VoiceOption[]> {
    return VOICES.map(voice => ({ ...voice }));
  },

  async synthesize(apiKey: string, options: VoiceSynthesisOptions): Promise<VoiceSynthesisResult> {
    const voiceId = options.voiceId || this.defaultVoiceId || VOICES[0].id;
    const text = options.text.trim();
    if (!text) {
      throw new VoiceError('invalid_request', 400, 'Text is required for speech synthesis.');
    }
    const maxChars = this.getMaxTextChars(options.modelId);
    if (text.length > maxChars) {
      throw new VoiceError(
        'payload_too_large',
        413,
        `Deepgram accepts at most ${maxChars.toLocaleString()} characters per request.`
      );
    }

    const url = new URL(`${API_BASE}/v1/speak`);
    url.searchParams.set('model', voiceId);
    url.searchParams.set('encoding', 'mp3');
    const response = await providerFetch('Deepgram', url.toString(), {
      method: 'POST',
      headers: {
        ...authHeaders(apiKey),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    }, 30000);
    if (!response.ok) await throwProviderError('Deepgram', response, apiKey);
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.byteLength) {
      throw new VoiceError('provider_down', 502, 'Deepgram returned empty audio. Try again.');
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() || 'audio/mpeg';
    return {
      audio,
      mimeType: contentType.startsWith('audio/') ? contentType : 'audio/mpeg'
    };
  },

  async transcribe(apiKey: string, options: VoiceTranscriptionOptions): Promise<VoiceTranscriptionResult> {
    if (!options.audio.byteLength) {
      throw new VoiceError('invalid_request', 400, 'Audio is required for transcription.');
    }
    const modelId = options.modelId || this.defaultSttModel;
    const url = new URL(`${API_BASE}/v1/listen`);
    url.searchParams.set('model', modelId);
    url.searchParams.set('smart_format', 'true');
    const languageCode = toLanguageCode(options.language);
    if (languageCode) url.searchParams.set('language', languageCode);

    const response = await providerFetch('Deepgram', url.toString(), {
      method: 'POST',
      headers: {
        ...authHeaders(apiKey),
        'Content-Type': options.mimeType || 'audio/webm'
      },
      body: new Uint8Array(options.audio)
    }, 60000);
    if (!response.ok) await throwProviderError('Deepgram', response, apiKey);
    const data = await response.json() as any;
    const channel = data?.results?.channels?.[0];
    const transcript = channel?.alternatives?.[0]?.transcript;
    if (typeof transcript !== 'string') {
      throw new VoiceError('provider_down', 502, 'Deepgram returned no transcript. Try again.');
    }
    return {
      text: transcript.trim(),
      language: typeof channel?.detected_language === 'string' ? channel.detected_language : undefined
    };
  }
};
