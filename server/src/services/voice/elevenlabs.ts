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

const API_BASE = 'https://api.elevenlabs.io';
const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM';
const TTS_VOICE_SETTINGS = {
  stability: 0.5,
  similarity_boost: 0.75,
  style: 0,
  use_speaker_boost: true
} as const;

const TTS_MODELS: VoiceModelOption[] = [
  { id: 'eleven_flash_v2_5', label: 'Flash v2.5 (low latency)', maxChars: 40000 },
  { id: 'eleven_multilingual_v2', label: 'Multilingual v2 (quality)', maxChars: 10000 },
  { id: 'eleven_v3', label: 'Eleven v3 (expressive)', maxChars: 5000 },
  { id: 'eleven_v4', label: 'Eleven v4 (most expressive)', maxChars: 100000 }
];

const STT_MODELS: VoiceModelOption[] = [
  { id: 'scribe_v3', label: 'Scribe v3 (most accurate)' },
  { id: 'scribe_v2', label: 'Scribe v2' }
];

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Number(value)));
}

async function readUpstreamError(response: Response): Promise<{ message: string; raw: string }> {
  const raw = await response.text().catch(() => '');
  let message = '';
  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.detail;
    if (typeof detail === 'string') message = detail;
    else if (typeof detail?.message === 'string') message = detail.message;
    else if (Array.isArray(detail)) {
      message = detail
        .map((item: any) => (typeof item?.msg === 'string' ? item.msg : ''))
        .filter(Boolean)
        .join('; ');
    } else if (typeof parsed?.message === 'string') {
      message = parsed.message;
    }
  } catch {
    message = raw;
  }
  return { message: message.replace(/\s+/g, ' ').trim().slice(0, 220), raw: raw.toLowerCase() };
}

function mapElevenLabsError(status: number, detail: string, raw: string): VoiceError {
  const combined = `${detail} ${raw}`.toLowerCase();
  if (status === 401 || status === 403) {
    return new VoiceError(
      'invalid_key',
      401,
      'ElevenLabs rejected the API key (invalid key or missing permissions). Check the key and try again.'
    );
  }
  if (status === 402 || (status === 429 && /quota|credit|limit reached|insufficient/.test(combined))) {
    return new VoiceError(
      'quota_exceeded',
      402,
      'ElevenLabs quota exceeded. Check your plan or billing, then try again.'
    );
  }
  if (status === 429) {
    return new VoiceError(
      'rate_limited',
      429,
      'ElevenLabs rate limit reached. Wait a moment and try again.'
    );
  }
  if (status === 413) {
    return new VoiceError('payload_too_large', 413, 'ElevenLabs rejected the request because the input is too large.');
  }
  if (status === 400 || status === 422) {
    if (/language/.test(combined)) {
      return new VoiceError(
        'unsupported_language',
        422,
        `ElevenLabs does not support this language/model combination${detail ? `: ${detail}` : '.'}`
      );
    }
    return new VoiceError(
      'invalid_request',
      400,
      `ElevenLabs rejected the request${detail ? `: ${detail}` : '.'}`
    );
  }
  if (status === 404) {
    return new VoiceError(
      'invalid_request',
      404,
      `ElevenLabs could not find the selected voice or model${detail ? `: ${detail}` : '.'}`
    );
  }
  if (status >= 500) {
    return new VoiceError(
      'provider_down',
      503,
      'ElevenLabs is temporarily unavailable. Try again in a moment.'
    );
  }
  return new VoiceError(
    'provider_down',
    502,
    `ElevenLabs request failed (HTTP ${status})${detail ? `: ${detail}` : '.'}`
  );
}

async function elevenFetch(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error: any) {
    if (error instanceof VoiceError) throw error;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new VoiceError('provider_down', 504, 'ElevenLabs request timed out. Try again.');
    }
    throw new VoiceError(
      'provider_down',
      502,
      'Could not reach ElevenLabs. Check the server internet connection and try again.'
    );
  }
}

function redactSecret(text: string, secret: string): string {
  if (!text || !secret) return text;
  return text.split(secret).join('[redacted]');
}

async function throwUpstream(response: Response, apiKey: string): Promise<never> {
  const { message, raw } = await readUpstreamError(response);
  throw mapElevenLabsError(response.status, redactSecret(message, apiKey), raw);
}

function normalizeVoice(voice: any): VoiceOption | null {
  const id = typeof voice?.voice_id === 'string' ? voice.voice_id.trim() : '';
  if (!id) return null;
  const labels = voice.labels && typeof voice.labels === 'object'
    ? Object.fromEntries(
        Object.entries(voice.labels)
          .filter(([, value]) => typeof value === 'string')
          .map(([key, value]) => [key, value as string])
      )
    : undefined;
  return {
    id,
    name: typeof voice.name === 'string' && voice.name.trim() ? voice.name.trim() : id,
    category: typeof voice.category === 'string' ? voice.category : undefined,
    description: typeof voice.description === 'string' ? voice.description : undefined,
    labels,
    previewUrl: typeof voice.preview_url === 'string' ? voice.preview_url : undefined
  };
}

export const elevenLabsProvider: VoiceProvider = {
  id: 'elevenlabs',
  name: 'ElevenLabs',
  capabilities: ['tts', 'stt'],
  ttsModels: TTS_MODELS,
  sttModels: STT_MODELS,
  defaultTtsModel: 'eleven_flash_v2_5',
  defaultSttModel: 'scribe_v3',
  defaultVoiceId: DEFAULT_VOICE_ID,

  getMaxTextChars(modelId?: string): number {
    return TTS_MODELS.find(model => model.id === modelId)?.maxChars ?? 5000;
  },

  cacheKeySettings(options: VoiceSynthesisOptions): Record<string, unknown> {
    return {
      ...TTS_VOICE_SETTINGS,
      speed: clampNumber(options.speed, 0.7, 1.2, 1)
    };
  },

  async testConnection(apiKey: string): Promise<VoiceTestResult> {
    const start = Date.now();
    try {
      const response = await elevenFetch(`${API_BASE}/v1/user`, {
        method: 'GET',
        headers: { 'xi-api-key': apiKey }
      }, 10000);
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        const { message, raw } = await readUpstreamError(response);
        const mapped = mapElevenLabsError(response.status, redactSecret(message, apiKey), raw);
        return { success: false, latencyMs, message: mapped.message, modelUsed: 'account' };
      }
      await response.arrayBuffer().catch(() => undefined);
      return {
        success: true,
        latencyMs,
        message: 'Connected to ElevenLabs.',
        modelUsed: 'account'
      };
    } catch (error: any) {
      const message = error instanceof VoiceError
        ? error.message
        : 'Could not reach ElevenLabs. Check the server internet connection and try again.';
      return { success: false, latencyMs: Date.now() - start, message, modelUsed: 'account' };
    }
  },

  async listVoices(apiKey: string): Promise<VoiceOption[]> {
    const voices: VoiceOption[] = [];
    let nextPageToken = '';
    for (let page = 0; page < 5; page += 1) {
      const url = new URL(`${API_BASE}/v2/voices`);
      url.searchParams.set('page_size', '100');
      url.searchParams.set('include_total_count', 'false');
      url.searchParams.set('sort', 'name');
      url.searchParams.set('sort_direction', 'asc');
      if (nextPageToken) url.searchParams.set('next_page_token', nextPageToken);
      const response = await elevenFetch(url.toString(), {
        method: 'GET',
        headers: { 'xi-api-key': apiKey }
      }, 12000);
      if (!response.ok) await throwUpstream(response, apiKey);
      const data = await response.json() as any;
      for (const raw of data.voices || []) {
        const voice = normalizeVoice(raw);
        if (voice) voices.push(voice);
      }
      if (!data.has_more || typeof data.next_page_token !== 'string' || !data.next_page_token) break;
      nextPageToken = data.next_page_token;
    }
    return voices;
  },

  async synthesize(apiKey: string, options: VoiceSynthesisOptions): Promise<VoiceSynthesisResult> {
    const modelId = options.modelId || this.defaultTtsModel;
    const voiceId = options.voiceId || DEFAULT_VOICE_ID;
    const text = options.text.trim();
    if (!text) {
      throw new VoiceError('invalid_request', 400, 'Text is required for speech synthesis.');
    }
    const maxChars = this.getMaxTextChars(modelId);
    if (text.length > maxChars) {
      throw new VoiceError(
        'payload_too_large',
        413,
        `ElevenLabs ${modelId} accepts at most ${maxChars.toLocaleString()} characters per request.`
      );
    }

    const url = new URL(`${API_BASE}/v1/text-to-speech/${encodeURIComponent(voiceId)}`);
    url.searchParams.set('output_format', 'mp3_44100_128');
    const body: Record<string, unknown> = {
      text,
      model_id: modelId,
      voice_settings: {
        ...TTS_VOICE_SETTINGS,
        speed: clampNumber(options.speed, 0.7, 1.2, 1)
      }
    };
    const languageCode = toLanguageCode(options.language || options.variant);
    // ElevenLabs ignores language_code for multilingual_v2, so omit it there.
    if (languageCode && !/multilingual_v2/i.test(modelId)) {
      body.language_code = languageCode;
    }

    const response = await elevenFetch(url.toString(), {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    }, 30000);
    if (!response.ok) await throwUpstream(response, apiKey);
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.byteLength) {
      throw new VoiceError('provider_down', 502, 'ElevenLabs returned empty audio. Try again.');
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() || 'audio/mpeg';
    return {
      audio,
      mimeType: contentType.startsWith('audio/') ? contentType : 'audio/mpeg'
    };
  },

  async transcribe(apiKey: string, options: VoiceTranscriptionOptions): Promise<VoiceTranscriptionResult> {
    const modelId = options.modelId || this.defaultSttModel;
    if (!options.audio.byteLength) {
      throw new VoiceError('invalid_request', 400, 'Audio is required for transcription.');
    }
    const form = new FormData();
    form.append('model_id', modelId);
    const languageCode = toLanguageCode(options.language);
    if (languageCode) form.append('language_code', languageCode);
    const blob = new Blob([new Uint8Array(options.audio)], { type: options.mimeType || 'application/octet-stream' });
    form.append('file', blob, options.filename || 'recording.webm');

    const response = await elevenFetch(`${API_BASE}/v1/speech-to-text`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: form
    }, 60000);
    if (!response.ok) await throwUpstream(response, apiKey);
    const data = await response.json() as any;
    if (typeof data?.text !== 'string') {
      throw new VoiceError('provider_down', 502, 'ElevenLabs returned no transcript. Try again.');
    }
    return {
      text: data.text.trim(),
      language: typeof data.language_code === 'string' ? data.language_code : undefined
    };
  }
};
