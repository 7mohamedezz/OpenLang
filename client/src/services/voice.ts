// Server-side AI voice API client. Provider keys stay on the local server and
// are never stored in or returned to the browser.

export interface VoiceRuntimeStatus {
  enabled: boolean;
  reason?: string;
  tts: {
    enabled: boolean;
    provider: string | null;
    model?: string;
    voiceId?: string;
    maxChars?: number;
  };
  stt: {
    enabled: boolean;
    provider: string | null;
    model?: string;
  };
  limits?: {
    maxTextChars: number;
    maxAudioBytes: number;
  };
}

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

export interface VoiceProviderStatus {
  id: string;
  name: string;
  capabilities: ('tts' | 'stt')[];
  configured: boolean;
  keySource: 'db' | 'none';
  maskedKey: string | null;
  ttsVoiceId: string;
  ttsModel: string;
  sttModel: string;
  defaultTtsModel: string;
  defaultSttModel: string;
  defaultVoiceId: string | null;
  ttsModels: VoiceModelOption[];
  sttModels: VoiceModelOption[];
}

export interface VoiceDefaultsStatus {
  ttsProvider: string | null;
  sttProvider: string | null;
  ttsChoice: string | null;
  sttChoice: string | null;
}

export interface VoiceAdminStatus {
  providers: VoiceProviderStatus[];
  defaults: VoiceDefaultsStatus;
  encryptionConfigured: boolean;
  publicRoutesEnabled: boolean;
  limits?: {
    maxTextChars: number;
    maxAudioBytes: number;
    rateLimitPerMinute: number;
    dailyRequestCap: number;
    cacheTtlDays: number;
  };
  adminTestMaxChars?: number;
}

export interface VoiceConnectionTestResult {
  provider: string;
  success: boolean;
  latencyMs: number;
  message: string;
  modelUsed: string;
}

export interface VoiceTranscriptionResponse {
  provider?: string;
  model?: string;
  text: string;
  language?: string;
  latencyMs?: number;
}

const STATUS_TTL_MS = 30_000;
const PUBLIC_BASE = '/api/voice';
const PROVIDERS_BASE = '/api/voice/providers';

function disabledVoiceStatus(): VoiceRuntimeStatus {
  return {
    enabled: false,
    tts: { enabled: false, provider: null },
    stt: { enabled: false, provider: null }
  };
}

let cachedStatus: { value: VoiceRuntimeStatus; fetchedAt: number } | null = null;
let inflightStatus: Promise<VoiceRuntimeStatus> | null = null;
let cacheVersion = 0;

export function invalidateVoiceRuntimeCache(): void {
  cacheVersion += 1;
  cachedStatus = null;
  inflightStatus = null;
}

export async function getVoiceRuntimeStatus(force = false): Promise<VoiceRuntimeStatus> {
  if (!force && cachedStatus && Date.now() - cachedStatus.fetchedAt < STATUS_TTL_MS) {
    return cachedStatus.value;
  }
  if (!force && inflightStatus) return inflightStatus;

  const version = force ? ++cacheVersion : cacheVersion;
  if (force) cachedStatus = null;
  const request = (async (): Promise<VoiceRuntimeStatus> => {
    try {
      const res = await fetch(`${PUBLIC_BASE}/status`, {
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
          ? AbortSignal.timeout(5000)
          : undefined
      });
      if (!res.ok) return disabledVoiceStatus();
      const data = await res.json() as Partial<VoiceRuntimeStatus>;
      const value: VoiceRuntimeStatus = {
        enabled: Boolean(data.enabled),
        reason: typeof data.reason === 'string' ? data.reason : undefined,
        tts: {
          enabled: Boolean(data.tts?.enabled),
          provider: typeof data.tts?.provider === 'string' ? data.tts.provider : null,
          model: typeof data.tts?.model === 'string' ? data.tts.model : undefined,
          voiceId: typeof data.tts?.voiceId === 'string' ? data.tts.voiceId : undefined,
          maxChars: typeof data.tts?.maxChars === 'number' ? data.tts.maxChars : undefined
        },
        stt: {
          enabled: Boolean(data.stt?.enabled),
          provider: typeof data.stt?.provider === 'string' ? data.stt.provider : null,
          model: typeof data.stt?.model === 'string' ? data.stt.model : undefined
        },
        limits: data.limits
      };
      if (version === cacheVersion) cachedStatus = { value, fetchedAt: Date.now() };
      return value;
    } catch {
      return disabledVoiceStatus();
    }
  })();

  inflightStatus = request;
  try {
    return await request;
  } finally {
    if (inflightStatus === request) inflightStatus = null;
  }
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return typeof (data as any)?.error === 'string' ? (data as any).error : fallback;
}

function audioFilenameForMime(mime: string): string {
  const type = (mime || '').toLowerCase().split(';')[0].trim();
  const ext = type.includes('mpeg') || type.includes('mp3') ? 'mp3'
    : type.includes('wav') ? 'wav'
    : type.includes('mp4') || type.includes('m4a') ? 'm4a'
    : type.includes('ogg') ? 'ogg'
    : 'webm';
  return `recording.${ext}`;
}

export async function synthesizeVoice(
  text: string,
  options: { language?: string; variant?: string; speed?: number } = {}
): Promise<Blob> {
  const body: Record<string, unknown> = { text };
  if (options.language) body.language = options.language;
  if (options.variant) body.variant = options.variant;
  if (options.speed !== undefined && Number.isFinite(options.speed)) body.speed = options.speed;
  const res = await fetch(`${PUBLIC_BASE}/synthesize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
      ? AbortSignal.timeout(45000)
      : undefined
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Voice synthesis failed (${res.status}).`));
  }
  const blob = await res.blob();
  if (!blob.size) throw new Error('Voice server returned empty audio.');
  return blob;
}

export async function transcribeVoice(
  audio: Blob,
  options: { language?: string; variant?: string } = {}
): Promise<VoiceTranscriptionResponse> {
  const form = new FormData();
  form.append('audio', audio, audioFilenameForMime(audio.type));
  if (options.language) form.append('language', options.language);
  if (options.variant) form.append('variant', options.variant);
  const res = await fetch(`${PUBLIC_BASE}/transcribe`, {
    method: 'POST',
    body: form,
    signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
      ? AbortSignal.timeout(60000)
      : undefined
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Voice transcription failed (${res.status}).`));
  }
  const data = await res.json() as VoiceTranscriptionResponse;
  return { ...data, text: typeof data.text === 'string' ? data.text.trim() : '' };
}

async function providerResponse(path: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined)
  };
  const body = init.body;
  if (body && !(body instanceof FormData) && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${PROVIDERS_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Voice settings request failed (${res.status}).`));
  }
  return res;
}

export async function fetchVoiceAdminStatus(): Promise<VoiceAdminStatus> {
  const res = await providerResponse('');
  return res.json() as Promise<VoiceAdminStatus>;
}

export async function saveVoiceProviderKey(provider: string, apiKey: string): Promise<VoiceAdminStatus> {
  const res = await providerResponse(`/${encodeURIComponent(provider)}/key`, {
    method: 'PUT',
    body: JSON.stringify({ apiKey })
  });
  invalidateVoiceRuntimeCache();
  return res.json() as Promise<VoiceAdminStatus>;
}

export async function removeVoiceProviderKey(provider: string): Promise<VoiceAdminStatus> {
  const res = await providerResponse(`/${encodeURIComponent(provider)}/key`, { method: 'DELETE' });
  invalidateVoiceRuntimeCache();
  return res.json() as Promise<VoiceAdminStatus>;
}

export async function updateVoiceProviderConfig(
  provider: string,
  patch: { ttsVoiceId?: string; ttsModel?: string; sttModel?: string }
): Promise<VoiceAdminStatus> {
  const res = await providerResponse(`/${encodeURIComponent(provider)}/config`, {
    method: 'PUT',
    body: JSON.stringify(patch)
  });
  invalidateVoiceRuntimeCache();
  return res.json() as Promise<VoiceAdminStatus>;
}

export async function updateVoiceDefaults(patch: {
  defaultTtsProvider?: string | null;
  defaultSttProvider?: string | null;
}): Promise<VoiceAdminStatus> {
  const res = await providerResponse('/defaults', {
    method: 'PUT',
    body: JSON.stringify(patch)
  });
  invalidateVoiceRuntimeCache();
  return res.json() as Promise<VoiceAdminStatus>;
}

export async function testVoiceProviderConnection(provider: string): Promise<VoiceConnectionTestResult> {
  const res = await providerResponse(`/${encodeURIComponent(provider)}/test`, { method: 'POST' });
  invalidateVoiceRuntimeCache();
  return res.json() as Promise<VoiceConnectionTestResult>;
}

export async function fetchVoiceProviderVoices(provider: string): Promise<VoiceOption[]> {
  const res = await providerResponse(`/${encodeURIComponent(provider)}/voices`);
  const data = await res.json() as { voices?: VoiceOption[] };
  return Array.isArray(data.voices) ? data.voices : [];
}

export async function testVoiceProviderTts(
  provider: string,
  params: {
    text: string;
    voiceId?: string;
    model?: string;
    language?: string;
    variant?: string;
    speed?: number;
  }
): Promise<{ blob: Blob; latencyMs: number }> {
  const started = Date.now();
  const res = await providerResponse(`/${encodeURIComponent(provider)}/test-voice`, {
    method: 'POST',
    body: JSON.stringify(params)
  });
  const headerLatency = Number(res.headers.get('x-voice-latency-ms'));
  const latencyMs = Number.isFinite(headerLatency) && headerLatency > 0 ? headerLatency : Date.now() - started;
  const blob = await res.blob();
  if (!blob.size) throw new Error('Provider returned empty test audio.');
  return { blob, latencyMs };
}

export async function testVoiceProviderTranscription(
  provider: string,
  audio: Blob,
  params: { language?: string; model?: string } = {}
): Promise<VoiceTranscriptionResponse> {
  const form = new FormData();
  form.append('audio', audio, audioFilenameForMime(audio.type));
  if (params.language) form.append('language', params.language);
  if (params.model) form.append('model', params.model);
  const started = Date.now();
  const res = await providerResponse(`/${encodeURIComponent(provider)}/test-transcribe`, {
    method: 'POST',
    body: form
  });
  const data = await res.json() as VoiceTranscriptionResponse;
  return {
    ...data,
    text: typeof data.text === 'string' ? data.text.trim() : '',
    latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : Date.now() - started
  };
}
