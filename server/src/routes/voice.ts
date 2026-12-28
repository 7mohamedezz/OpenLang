import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  getAdminVoiceStatus,
  getProviderApiKey,
  getPublicVoiceStatus,
  getResolvedProviderSettings,
  isPublicVoiceRoutesEnabled,
  removeProviderKey,
  resolveDefaultProviderId,
  saveProviderKey,
  updateProviderConfig,
  updateVoiceDefaults
} from '../services/voice/config';
import {
  checkMinuteRateLimit,
  consumeDailyVoiceQuota,
  getVoiceLimits
} from '../services/voice/limits';
import {
  buildVoiceCacheKey,
  cleanVoiceText,
  getCachedVoiceAudio,
  storeCachedVoiceAudio
} from '../services/voice/cache';
import { getVoiceProvider, requireVoiceProvider } from '../services/voice/providers';
import {
  toLanguageCode,
  VoiceError,
  VoiceProviderId,
  VoiceSynthesisOptions
} from '../services/voice/types';

const BCP47_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function sendError(res: Response, error: unknown): void {
  if (res.headersSent) return;
  if (error instanceof VoiceError) {
    res.status(error.status).json({ error: error.message, code: error.code });
    return;
  }
  console.error('[Voice]', error);
  res.status(500).json({ error: 'Unexpected voice service error.', code: 'internal_error' });
}

function handle(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await fn(req, res);
    } catch (error) {
      sendError(res, error);
    }
  };
}

function readOptionalLanguage(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > 24 || !BCP47_PATTERN.test(value.trim())) {
    throw new VoiceError('invalid_request', 400, 'Language must be a valid BCP-47 code like "en" or "en-US".');
  }
  return value.trim();
}

function readText(value: unknown): string {
  if (typeof value !== 'string') throw new VoiceError('invalid_request', 400, 'Text is required.');
  return cleanVoiceText(value);
}

function readSpeed(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const speed = Number(value);
  if (!Number.isFinite(speed)) throw new VoiceError('invalid_request', 400, 'Speed must be a number.');
  return Math.min(1.2, Math.max(0.7, speed));
}

function readBodyString(value: unknown, maxLength = 128): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new VoiceError('invalid_request', 400, 'Invalid request field.');
  }
  return value.trim();
}

function validateAudioFile(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file?.buffer?.byteLength) {
    throw new VoiceError('invalid_request', 400, 'An audio recording is required.');
  }
  const mime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
  const allowed = mime.startsWith('audio/') || mime === 'video/webm' || mime === 'application/octet-stream' || mime === '';
  if (!allowed) {
    throw new VoiceError('unsupported_audio', 400, 'Upload an audio recording (webm, mp3, wav, m4a or ogg).');
  }
  return file;
}

function audioFilename(file: Express.Multer.File): string {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = mime.includes('mpeg') || mime.includes('mp3') ? 'mp3'
    : mime.includes('wav') ? 'wav'
    : mime.includes('mp4') || mime.includes('m4a') ? 'm4a'
    : mime.includes('ogg') ? 'ogg'
    : mime.includes('webm') ? 'webm'
    : 'bin';
  return `recording.${ext}`;
}

function readAudioUpload() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { maxAudioBytes } = getVoiceLimits();
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: maxAudioBytes, files: 1 }
    }).single('audio');
    upload(req, res, (error: any) => {
      if (!error) {
        next();
        return;
      }
      if (error.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: `Audio file is too large. Limit is ${Math.floor(maxAudioBytes / (1024 * 1024))} MB.`,
          code: 'payload_too_large'
        });
        return;
      }
      res.status(400).json({ error: 'Invalid audio upload.', code: 'invalid_request' });
    });
  };
}

function voiceLatencyHeaders(res: Response, values: Record<string, string>): void {
  for (const [name, value] of Object.entries(values)) res.setHeader(name, value);
}

export const voiceProvidersRouter = Router();

async function getVoiceProvidersPayload() {
  const limits = getVoiceLimits();
  return {
    ...(await getAdminVoiceStatus()),
    limits: {
      maxTextChars: limits.maxTextChars,
      maxAudioBytes: limits.maxAudioBytes,
      rateLimitPerMinute: limits.rateLimitPerMinute,
      dailyRequestCap: limits.dailyRequestCap,
      cacheTtlDays: limits.cacheTtlDays
    },
    adminTestMaxChars: limits.adminTestMaxChars
  };
}

voiceProvidersRouter.get('/', handle(async (_req, res) => {
  res.json(await getVoiceProvidersPayload());
}));

voiceProvidersRouter.put('/defaults', handle(async (req, res) => {
  const body = req.body || {};
  const patch: {
    defaultTtsProvider?: VoiceProviderId | null | 'auto';
    defaultSttProvider?: VoiceProviderId | null | 'auto';
  } = {};
  if ('defaultTtsProvider' in body) patch.defaultTtsProvider = body.defaultTtsProvider;
  if ('defaultSttProvider' in body) patch.defaultSttProvider = body.defaultSttProvider;
  await updateVoiceDefaults(patch);
  res.json(await getVoiceProvidersPayload());
}));

voiceProvidersRouter.put('/:provider/key', handle(async (req, res) => {
  const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey : '';
  await saveProviderKey(String(req.params.provider), apiKey);
  res.json(await getVoiceProvidersPayload());
}));

voiceProvidersRouter.delete('/:provider/key', handle(async (req, res) => {
  await removeProviderKey(String(req.params.provider));
  res.json(await getVoiceProvidersPayload());
}));

voiceProvidersRouter.put('/:provider/config', handle(async (req, res) => {
  const body = req.body || {};
  await updateProviderConfig(String(req.params.provider), {
    ttsVoiceId: body.ttsVoiceId,
    ttsModel: body.ttsModel,
    sttModel: body.sttModel
  });
  res.json(await getVoiceProvidersPayload());
}));

voiceProvidersRouter.post('/:provider/test', handle(async (req, res) => {
  if (!getVoiceProvider(String(req.params.provider))) {
    throw new VoiceError('invalid_request', 404, `Unknown voice provider "${String(req.params.provider)}".`);
  }
  const provider = requireVoiceProvider(String(req.params.provider));
  const apiKey = await getProviderApiKey(provider.id);
  const result = await provider.testConnection(apiKey);
  res.json({ provider: provider.id, ...result });
}));

voiceProvidersRouter.get('/:provider/voices', handle(async (req, res) => {
  if (!getVoiceProvider(String(req.params.provider))) {
    throw new VoiceError('invalid_request', 404, `Unknown voice provider "${String(req.params.provider)}".`);
  }
  const provider = requireVoiceProvider(String(req.params.provider));
  const apiKey = await getProviderApiKey(provider.id);
  const voices = await provider.listVoices(apiKey);
  res.json({ provider: provider.id, voices });
}));

voiceProvidersRouter.post('/:provider/test-voice', handle(async (req, res) => {
  if (!getVoiceProvider(String(req.params.provider))) {
    throw new VoiceError('invalid_request', 404, `Unknown voice provider "${String(req.params.provider)}".`);
  }
  const provider = requireVoiceProvider(String(req.params.provider));
  if (!provider.capabilities.includes('tts')) {
    throw new VoiceError('invalid_request', 400, `${provider.name} does not support text-to-speech.`);
  }
  const limits = getVoiceLimits();
  const resolved = await getResolvedProviderSettings(provider.id);
  const text = readText(req.body?.text);
  if (!text) throw new VoiceError('invalid_request', 400, 'Enter a sample sentence to test the voice.');
  const model = readBodyString(req.body?.model, 80) || resolved.ttsModel;
  if (!provider.ttsModels.some(option => option.id === model)) {
    throw new VoiceError('invalid_request', 400, `Unknown TTS model "${model}" for ${provider.name}.`);
  }
  const maxChars = Math.min(limits.adminTestMaxChars, provider.getMaxTextChars(model));
  if (text.length > maxChars) {
    throw new VoiceError('payload_too_large', 413, `Test text is too long for ${model}. Limit is ${maxChars.toLocaleString()} characters.`);
  }
  const voiceId = readBodyString(req.body?.voiceId, 128) || resolved.ttsVoiceId;
  if (!voiceId) throw new VoiceError('invalid_request', 400, 'Choose a voice before testing.');
  const language = readOptionalLanguage(req.body?.language);
  const variant = readOptionalLanguage(req.body?.variant);
  const speed = readSpeed(req.body?.speed);
  const apiKey = await getProviderApiKey(provider.id);
  const start = Date.now();
  const options: VoiceSynthesisOptions = { text, voiceId, modelId: model, language, variant, speed };
  const result = await provider.synthesize(apiKey, options);
  const latencyMs = Date.now() - start;
  voiceLatencyHeaders(res, {
    'Content-Type': result.mimeType,
    'Content-Length': String(result.audio.byteLength),
    'Cache-Control': 'no-store',
    'x-voice-latency-ms': String(latencyMs),
    'x-voice-provider': provider.id,
    'x-voice-model': model,
    'x-voice-voice-id': voiceId
  });
  res.send(result.audio);
}));

voiceProvidersRouter.post('/:provider/test-transcribe', readAudioUpload(), handle(async (req, res) => {
  if (!getVoiceProvider(String(req.params.provider))) {
    throw new VoiceError('invalid_request', 404, `Unknown voice provider "${String(req.params.provider)}".`);
  }
  const provider = requireVoiceProvider(String(req.params.provider));
  if (!provider.capabilities.includes('stt')) {
    throw new VoiceError('invalid_request', 400, `${provider.name} does not support speech-to-text.`);
  }
  const file = validateAudioFile(req.file);
  const resolved = await getResolvedProviderSettings(provider.id);
  const model = readBodyString(req.body?.model, 80) || resolved.sttModel;
  if (!provider.sttModels.some(option => option.id === model)) {
    throw new VoiceError('invalid_request', 400, `Unknown STT model "${model}" for ${provider.name}.`);
  }
  const language = readOptionalLanguage(req.body?.language);
  const apiKey = await getProviderApiKey(provider.id);
  const start = Date.now();
  const result = await provider.transcribe(apiKey, {
    audio: file.buffer,
    mimeType: file.mimetype || 'audio/webm',
    filename: audioFilename(file),
    language,
    modelId: model
  });
  res.json({
    provider: provider.id,
    model,
    text: result.text,
    language: result.language,
    latencyMs: Date.now() - start
  });
}));

export const publicVoiceRouter = Router();

function publicVoiceGate(_req: Request, res: Response, next: NextFunction): void {
  if (!isPublicVoiceRoutesEnabled()) {
    res.status(403).json({
      error: 'Voice server routes are disabled in production unless VOICE_PUBLIC_ROUTES_ENABLED=true.',
      code: 'disabled'
    });
    return;
  }
  next();
}

publicVoiceRouter.get('/status', handle(async (_req, res) => {
  const status = await getPublicVoiceStatus();
  const limits = getVoiceLimits();
  if (status.enabled && status.tts.maxChars !== undefined) {
    status.tts.maxChars = Math.min(status.tts.maxChars, limits.maxTextChars);
  }
  res.json({
    ...status,
    limits: {
      maxTextChars: limits.maxTextChars,
      maxAudioBytes: limits.maxAudioBytes
    }
  });
}));

publicVoiceRouter.post('/synthesize', publicVoiceGate, handle(async (req, res) => {
  const limits = getVoiceLimits();
  checkMinuteRateLimit(req.ip || 'unknown');
  const text = readText(req.body?.text);
  if (!text) throw new VoiceError('invalid_request', 400, 'Text is required.');
  const language = readOptionalLanguage(req.body?.language);
  const variant = readOptionalLanguage(req.body?.variant);
  const speed = readSpeed(req.body?.speed);

  const providerId = await resolveDefaultProviderId('tts');
  if (!providerId) {
    throw new VoiceError('not_configured', 400, 'No text-to-speech provider is configured on the server.');
  }
  const provider = requireVoiceProvider(providerId);
  const resolved = await getResolvedProviderSettings(providerId);
  const model = resolved.ttsModel;
  const voiceId = resolved.ttsVoiceId;
  if (!voiceId) throw new VoiceError('not_configured', 400, 'No TTS voice is configured.');
  const maxChars = Math.min(limits.maxTextChars, provider.getMaxTextChars(model));
  if (text.length > maxChars) {
    throw new VoiceError(
      'payload_too_large',
      413,
      `Text is too long. This server accepts at most ${maxChars.toLocaleString()} characters per request.`
    );
  }

  consumeDailyVoiceQuota();
  const apiKey = await getProviderApiKey(providerId);
  const options: VoiceSynthesisOptions = {
    text,
    voiceId,
    modelId: model,
    language,
    variant,
    speed: speed ?? 1
  };
  const cacheInput = {
    text,
    provider: providerId,
    model,
    voiceId,
    language: language || toLanguageCode(variant) || '',
    variant: variant || '',
    speed: options.speed,
    voiceSettings: provider.cacheKeySettings?.(options) || {}
  };
  const cacheKey = buildVoiceCacheKey(cacheInput);
  const cached = await getCachedVoiceAudio(cacheKey);
  if (cached) {
    voiceLatencyHeaders(res, {
      'Content-Type': cached.mimeType,
      'Content-Length': String(cached.audio.byteLength),
      'Cache-Control': 'no-store',
      'x-voice-cache': 'hit',
      'x-voice-provider': providerId
    });
    res.send(cached.audio);
    return;
  }

  const start = Date.now();
  const result = await provider.synthesize(apiKey, options);
  await storeCachedVoiceAudio(cacheKey, cacheInput, result.audio, result.mimeType);
  voiceLatencyHeaders(res, {
    'Content-Type': result.mimeType,
    'Content-Length': String(result.audio.byteLength),
    'Cache-Control': 'no-store',
    'x-voice-cache': 'miss',
    'x-voice-latency-ms': String(Date.now() - start),
    'x-voice-provider': providerId
  });
  res.send(result.audio);
}));

publicVoiceRouter.post('/transcribe', publicVoiceGate, readAudioUpload(), handle(async (req, res) => {
  checkMinuteRateLimit(req.ip || 'unknown');
  const file = validateAudioFile(req.file);
  const language = readOptionalLanguage(req.body?.language || req.body?.variant);
  const providerId = await resolveDefaultProviderId('stt');
  if (!providerId) {
    throw new VoiceError('not_configured', 400, 'No speech-to-text provider is configured on the server.');
  }
  const provider = requireVoiceProvider(providerId);
  const resolved = await getResolvedProviderSettings(providerId);
  const model = resolved.sttModel;

  consumeDailyVoiceQuota();
  const apiKey = await getProviderApiKey(providerId);
  const start = Date.now();
  const result = await provider.transcribe(apiKey, {
    audio: file.buffer,
    mimeType: file.mimetype || 'audio/webm',
    filename: audioFilename(file),
    language,
    modelId: model
  });
  res.json({
    provider: providerId,
    model,
    text: result.text,
    language: result.language,
    latencyMs: Date.now() - start
  });
}));
