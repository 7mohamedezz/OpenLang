import { VoiceError } from './types';

function readInt(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function getVoiceLimits() {
  return {
    maxTextChars: readInt('VOICE_MAX_TEXT_CHARS', 1000, 1, 10000),
    maxAudioBytes: readInt('VOICE_MAX_AUDIO_BYTES', 10 * 1024 * 1024, 1024, 25 * 1024 * 1024),
    rateLimitPerMinute: readInt('VOICE_RATE_LIMIT_PER_MINUTE', 20, 1, 10000),
    dailyRequestCap: readInt('VOICE_DAILY_REQUEST_CAP', 200, 1, 1_000_000),
    cacheTtlDays: readInt('VOICE_CACHE_TTL_DAYS', 7, 0, 365),
    adminTestMaxChars: 5000
  };
}

interface UsageEntry {
  count: number;
  resetAt: number;
}

const minuteBuckets = new Map<string, UsageEntry>();
let dailyCount = 0;
let dailyKey = '';

function currentDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

// In-memory limits are enough for this single-process local app. A restart resets
// counters, and a multi-process deployment would need a shared store.
// shortcut: in-memory quotas, move to MongoDB/Redis if the server is ever scaled out.
export function checkMinuteRateLimit(ip: string, now = Date.now()): void {
  const { rateLimitPerMinute } = getVoiceLimits();
  const key = ip || 'unknown';
  const entry = minuteBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    minuteBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return;
  }
  if (entry.count >= rateLimitPerMinute) {
    throw new VoiceError('rate_limited', 429, 'Too many voice requests from this address. Wait a minute and try again.');
  }
  entry.count += 1;
}

export function consumeDailyVoiceQuota(now = Date.now()): void {
  const { dailyRequestCap } = getVoiceLimits();
  const day = new Date(now).toISOString().slice(0, 10);
  if (day !== dailyKey) {
    dailyKey = day;
    dailyCount = 0;
  }
  if (dailyCount >= dailyRequestCap) {
    throw new VoiceError('limit_exceeded', 429, 'The daily voice request cap has been reached. Try again tomorrow or raise VOICE_DAILY_REQUEST_CAP.');
  }
  dailyCount += 1;
}

export function getDailyUsage(): { day: string; count: number } {
  if (dailyKey !== currentDayKey()) return { day: currentDayKey(), count: 0 };
  return { day: dailyKey, count: dailyCount };
}

export function resetVoiceLimitsForTests(): void {
  minuteBuckets.clear();
  dailyCount = 0;
  dailyKey = '';
}
