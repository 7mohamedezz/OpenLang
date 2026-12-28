import crypto from 'node:crypto';
import { VoiceAudioCache } from '../../models/VoiceAudioCache';
import { getVoiceLimits } from './limits';

export interface VoiceCacheKeyInput {
  text: string;
  provider: string;
  model: string;
  voiceId: string;
  language?: string;
  variant?: string;
  speed?: number;
  voiceSettings?: Record<string, unknown>;
}

export function cleanVoiceText(text: string): string {
  return text.replace(/[*_#`~]/g, '').replace(/\s+/g, ' ').trim();
}

export function buildVoiceCacheKey(input: VoiceCacheKeyInput): string {
  const payload = JSON.stringify({
    text: cleanVoiceText(input.text),
    provider: input.provider,
    model: input.model,
    voiceId: input.voiceId,
    language: input.language || '',
    variant: input.variant || '',
    speed: Number.isFinite(input.speed) ? Number(input.speed) : 1,
    voiceSettings: input.voiceSettings || {}
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export async function getCachedVoiceAudio(key: string): Promise<{ audio: Buffer; mimeType: string } | null> {
  if (getVoiceLimits().cacheTtlDays <= 0) return null;
  try {
    const record = await VoiceAudioCache.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
    if (!record?.audio) return null;
    const audio = Buffer.isBuffer(record.audio) ? record.audio : Buffer.from(record.audio as any);
    return { audio, mimeType: record.mimeType };
  } catch {
    return null;
  }
}

export async function storeCachedVoiceAudio(
  key: string,
  input: VoiceCacheKeyInput,
  audio: Buffer,
  mimeType: string
): Promise<void> {
  const ttlDays = getVoiceLimits().cacheTtlDays;
  if (ttlDays <= 0 || !audio.byteLength) return;
  try {
    const now = new Date();
    await VoiceAudioCache.updateOne(
      { key },
      {
        $set: {
          key,
          provider: input.provider,
          model: input.model,
          voiceId: input.voiceId,
          language: input.language || '',
          variant: input.variant || '',
          speed: Number.isFinite(input.speed) ? Number(input.speed) : 1,
          mimeType,
          audio,
          byteLength: audio.byteLength,
          createdAt: now,
          expiresAt: new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000)
        }
      },
      { upsert: true }
    );
  } catch {
    // Caching is best-effort; synthesis still succeeds if the cache write fails.
  }
}
