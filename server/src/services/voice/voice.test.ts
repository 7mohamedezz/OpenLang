import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decryptVoiceSecret, encryptVoiceSecret, isVoiceEncryptionConfigured } from './crypto';
import { deepgramProvider } from './deepgram';
import { elevenLabsProvider } from './elevenlabs';
import { groqVoiceProvider } from './groq';
import { getVoiceProvider, listVoiceProviders } from './providers';
import { buildVoiceCacheKey, cleanVoiceText } from './cache';
import { checkMinuteRateLimit, consumeDailyVoiceQuota, getVoiceLimits, resetVoiceLimitsForTests } from './limits';
import {
  isPublicVoiceRoutesEnabled,
  maskVoiceKey,
  saveProviderKey,
  updateProviderConfig
} from './config';
import { VoiceError } from './types';

function withEnv(vars: Record<string, string | undefined>, fn: () => void | Promise<void>): Promise<void> {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(vars)) {
    previous[key] = process.env[key];
    if (vars[key] === undefined) delete process.env[key];
    else process.env[key] = vars[key];
  }
  const restore = () => {
    for (const key of Object.keys(vars)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  };
  return Promise.resolve().then(fn).finally(restore);
}

function withFetch(mock: typeof fetch, fn: () => Promise<void>): Promise<void> {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  return fn().finally(() => {
    globalThis.fetch = original;
  });
}

test('voice key encryption auto-generates a local secret and rejects tampering or the wrong secret', async () => {
  const keyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'openlang-voice-key-'));
  const keyFile = path.join(keyDir, 'voice-encryption.key');
  const otherKeyFile = path.join(keyDir, 'other-encryption.key');
  try {
    await withEnv({ VOICE_ENCRYPTION_KEY_FILE: keyFile }, () => {
      assert.equal(isVoiceEncryptionConfigured(), true);
      assert.ok(fs.existsSync(keyFile));
      const encrypted = encryptVoiceSecret('local-file-secret-1234');
      assert.notEqual(encrypted.ciphertext, 'local-file-secret-1234');
      assert.equal(decryptVoiceSecret(encrypted), 'local-file-secret-1234');

      const tampered = {
        ...encrypted,
        ciphertext: Buffer.from('tampered').toString('base64')
      };
      assert.throws(() => decryptVoiceSecret(tampered), (error: unknown) => {
        return error instanceof VoiceError && error.code === 'config_error';
      });

      return withEnv({ VOICE_ENCRYPTION_KEY_FILE: otherKeyFile }, () => {
        assert.throws(() => decryptVoiceSecret(encrypted), (error: unknown) => {
          return error instanceof VoiceError && error.code === 'config_error';
        });
      });
    });
  } finally {
    fs.rmSync(keyDir, { recursive: true, force: true });
  }
});

test('ElevenLabs synthesize sends expected request and handles language rules', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const mockFetch = (async (input: any, init?: any) => {
    calls.push({ url: String(input), init: init || {} });
    return new Response(new Uint8Array([1, 2, 3, 4]), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' }
    });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const result = await elevenLabsProvider.synthesize('test-api-key-123', {
      text: ' Hola mundo ',
      voiceId: 'voice123',
      modelId: 'eleven_flash_v2_5',
      language: 'es',
      variant: 'es-MX',
      speed: 1.1
    });
    assert.deepEqual([...result.audio], [1, 2, 3, 4]);
    assert.equal(result.mimeType, 'audio/mpeg');

    const first = calls[0];
    assert.ok(first.url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/voice123?'));
    assert.ok(first.url.includes('output_format=mp3_44100_128'));
    assert.equal(first.init.method, 'POST');
    assert.equal((first.init.headers as Record<string, string>)['xi-api-key'], 'test-api-key-123');
    const body = JSON.parse(String(first.init.body));
    assert.equal(body.text, 'Hola mundo');
    assert.equal(body.model_id, 'eleven_flash_v2_5');
    assert.equal(body.language_code, 'es');
    assert.equal(body.voice_settings.speed, 1.1);

    const multilingual = await elevenLabsProvider.synthesize('test-api-key-123', {
      text: 'Hello',
      voiceId: 'voice123',
      modelId: 'eleven_multilingual_v2',
      language: 'en-US'
    });
    assert.equal(multilingual.audio.byteLength, 4);
    const secondBody = JSON.parse(String(calls[1].init.body));
    assert.equal('language_code' in secondBody, false);

    await elevenLabsProvider.synthesize('test-api-key-123', {
      text: 'Slow down',
      voiceId: 'voice123',
      modelId: 'eleven_flash_v2_5',
      speed: 0.2
    });
    const thirdBody = JSON.parse(String(calls[2].init.body));
    assert.equal(thirdBody.voice_settings.speed, 0.7);
  });
});

test('ElevenLabs errors are normalized without exposing the API key', async () => {
  const cases: { status: number; body: string; code: string }[] = [
    { status: 401, body: JSON.stringify({ detail: { message: 'invalid api key' } }), code: 'invalid_key' },
    { status: 403, body: JSON.stringify({ detail: 'forbidden' }), code: 'invalid_key' },
    { status: 402, body: JSON.stringify({ detail: { message: 'payment required' } }), code: 'quota_exceeded' },
    { status: 429, body: JSON.stringify({ detail: { message: 'quota exceeded' } }), code: 'quota_exceeded' },
    { status: 429, body: JSON.stringify({ detail: { message: 'too many requests' } }), code: 'rate_limited' },
    { status: 400, body: JSON.stringify({ detail: { message: 'unsupported language' } }), code: 'unsupported_language' },
    { status: 422, body: JSON.stringify({ detail: [{ msg: 'invalid language' }] }), code: 'unsupported_language' },
    { status: 400, body: JSON.stringify({ detail: { message: 'bad voice id' } }), code: 'invalid_request' },
    { status: 500, body: 'upstream error', code: 'provider_down' }
  ];

  for (const item of cases) {
    const mockFetch = (async () => new Response(item.body, {
      status: item.status,
      headers: { 'content-type': 'application/json' }
    })) as typeof fetch;
    await withFetch(mockFetch, async () => {
      await assert.rejects(
        elevenLabsProvider.synthesize('secret-key-should-not-leak', {
          text: 'Hello',
          voiceId: 'v1',
          modelId: 'eleven_flash_v2_5'
        }),
        (error: unknown) => {
          assert.ok(error instanceof VoiceError);
          assert.equal(error.code, item.code);
          assert.equal(error.message.includes('secret-key-should-not-leak'), false);
          return true;
        }
      );
    });
  }

  const networkFetch = (async () => {
    throw new TypeError('network down');
  }) as typeof fetch;
  await withFetch(networkFetch, async () => {
    const result = await elevenLabsProvider.testConnection('secret-key-should-not-leak');
    assert.equal(result.success, false);
    assert.equal(result.message.includes('secret-key-should-not-leak'), false);
  });
});

test('ElevenLabs list voices, test connection and transcription parse responses', async () => {
  const seen: { url: string; init: RequestInit }[] = [];
  const mockFetch = (async (input: any, init?: any) => {
    const url = String(input);
    seen.push({ url, init: init || {} });
    if (url.endsWith('/v1/user')) {
      return new Response(JSON.stringify({ user_id: 'u1' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    if (url.includes('/v2/voices')) {
      return new Response(JSON.stringify({
        voices: [
          { voice_id: 'v1', name: 'Rachel', category: 'premade', labels: { accent: 'American', gender: 'female' }, preview_url: 'https://example.test/v1.mp3' },
          { voice_id: '', name: 'Broken' }
        ],
        has_more: false,
        next_page_token: null
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.endsWith('/v1/speech-to-text')) {
      return new Response(JSON.stringify({ text: ' Hola mundo ', language_code: 'es' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const testResult = await elevenLabsProvider.testConnection('test-api-key-123');
    assert.equal(testResult.success, true);
    assert.equal(testResult.modelUsed, 'account');

    const voices = await elevenLabsProvider.listVoices('test-api-key-123');
    assert.equal(voices.length, 1);
    assert.equal(voices[0].id, 'v1');
    assert.equal(voices[0].name, 'Rachel');
    assert.equal(voices[0].labels?.accent, 'American');

    const transcription = await elevenLabsProvider.transcribe('test-api-key-123', {
      audio: Buffer.from([5, 6, 7]),
      mimeType: 'audio/webm',
      filename: 'recording.webm',
      language: 'es-MX',
      modelId: 'scribe_v3'
    });
    assert.equal(transcription.text, 'Hola mundo');
    assert.equal(transcription.language, 'es');

    const transcribeCall = seen.find(call => call.url.endsWith('/v1/speech-to-text'));
    assert.ok(transcribeCall);
    const form = transcribeCall.init.body as FormData;
    assert.equal(form.get('model_id'), 'scribe_v3');
    assert.equal(form.get('language_code'), 'es');
    assert.ok(form.get('file'));
  });
});

test('Deepgram adapter calls speak, listen, projects and list voices', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const mockFetch = (async (input: any, init?: any) => {
    const url = String(input);
    calls.push({ url, init: init || {} });
    if (url.endsWith('/v1/projects')) {
      return new Response(JSON.stringify({ projects: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.includes('/v1/speak')) {
      return new Response(new Uint8Array([9, 8, 7]), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
    }
    if (url.includes('/v1/listen')) {
      return new Response(JSON.stringify({
        results: { channels: [{ detected_language: 'es', alternatives: [{ transcript: ' Hola mundo ' }] }] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const connection = await deepgramProvider.testConnection('dg-secret-key');
    assert.equal(connection.success, true);
    assert.equal(connection.modelUsed, 'account');

    const voices = await deepgramProvider.listVoices('dg-secret-key');
    assert.ok(voices.some(voice => voice.id === 'aura-2-thalia-en'));

    const audio = await deepgramProvider.synthesize('dg-secret-key', {
      text: ' Hola mundo ',
      voiceId: 'aura-2-orion-en',
      modelId: 'aura-2',
      speed: 1.1
    });
    assert.deepEqual([...audio.audio], [9, 8, 7]);
    assert.equal(audio.mimeType, 'audio/mpeg');

    const speakCall = calls.find(call => call.url.includes('/v1/speak'));
    assert.ok(speakCall);
    assert.ok(speakCall.url.includes('model=aura-2-orion-en'));
    assert.ok(speakCall.url.includes('encoding=mp3'));
    assert.equal((speakCall.init.headers as Record<string, string>).Authorization, 'Token dg-secret-key');
    assert.deepEqual(JSON.parse(String(speakCall.init.body)), { text: 'Hola mundo' });

    const transcription = await deepgramProvider.transcribe('dg-secret-key', {
      audio: Buffer.from([5, 6, 7]),
      mimeType: 'audio/webm',
      filename: 'recording.webm',
      language: 'es-MX',
      modelId: 'nova-3'
    });
    assert.equal(transcription.text, 'Hola mundo');
    assert.equal(transcription.language, 'es');

    const listenCall = calls.find(call => call.url.includes('/v1/listen'));
    assert.ok(listenCall);
    assert.ok(listenCall.url.includes('model=nova-3'));
    assert.ok(listenCall.url.includes('language=es'));
    assert.equal((listenCall.init.headers as Record<string, string>)['Content-Type'], 'audio/webm');
  });
});

test('Groq voice adapter calls speech, transcriptions, models and lists voices', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const mockFetch = (async (input: any, init?: any) => {
    const url = String(input);
    calls.push({ url, init: init || {} });
    if (url.endsWith('/models')) {
      return new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.endsWith('/audio/speech')) {
      return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'audio/wav' } });
    }
    if (url.endsWith('/audio/transcriptions')) {
      return new Response(JSON.stringify({ text: ' Hello there ' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const connection = await groqVoiceProvider.testConnection('gsk-secret-key');
    assert.equal(connection.success, true);

    const voices = await groqVoiceProvider.listVoices('gsk-secret-key');
    assert.ok(voices.some(voice => voice.id === 'Fritz-PlayAI'));

    const audio = await groqVoiceProvider.synthesize('gsk-secret-key', {
      text: ' Hello ',
      voiceId: 'Fritz-PlayAI',
      modelId: 'playai-tts'
    });
    assert.deepEqual([...audio.audio], [1, 2, 3]);
    assert.equal(audio.mimeType, 'audio/wav');

    const speechCall = calls.find(call => call.url.endsWith('/audio/speech'));
    assert.ok(speechCall);
    assert.equal((speechCall.init.headers as Record<string, string>).Authorization, 'Bearer gsk-secret-key');
    assert.deepEqual(JSON.parse(String(speechCall.init.body)), {
      model: 'playai-tts',
      input: 'Hello',
      voice: 'Fritz-PlayAI',
      response_format: 'wav'
    });

    const transcription = await groqVoiceProvider.transcribe('gsk-secret-key', {
      audio: Buffer.from([5, 6, 7]),
      mimeType: 'audio/webm',
      filename: 'recording.webm',
      language: 'es-MX',
      modelId: 'whisper-large-v3-turbo'
    });
    assert.equal(transcription.text, 'Hello there');

    const transcribeCall = calls.find(call => call.url.endsWith('/audio/transcriptions'));
    assert.ok(transcribeCall);
    const form = transcribeCall.init.body as FormData;
    assert.equal(form.get('model'), 'whisper-large-v3-turbo');
    assert.equal(form.get('language'), 'es');
    assert.ok(form.get('file'));
  });
});

test('new voice adapters normalize errors without exposing keys', async () => {
  const unauthorized = (async () => new Response(JSON.stringify({ error: 'bad key secret-key-should-not-leak' }), {
    status: 401,
    headers: { 'content-type': 'application/json' }
  })) as typeof fetch;

  await withFetch(unauthorized, async () => {
    await assert.rejects(
      deepgramProvider.synthesize('secret-key-should-not-leak', { text: 'Hi', voiceId: 'aura-2-thalia-en', modelId: 'aura-2' }),
      (error: unknown) => error instanceof VoiceError
        && error.code === 'invalid_key'
        && !error.message.includes('secret-key-should-not-leak')
    );
    await assert.rejects(
      groqVoiceProvider.synthesize('secret-key-should-not-leak', { text: 'Hi', voiceId: 'Fritz-PlayAI', modelId: 'playai-tts' }),
      (error: unknown) => error instanceof VoiceError
        && error.code === 'invalid_key'
        && !error.message.includes('secret-key-should-not-leak')
    );
  });
});

test('cache key covers every input that changes the generated audio', () => {
  const base = {
    text: '**Hola** mundo',
    provider: 'elevenlabs',
    model: 'eleven_flash_v2_5',
    voiceId: 'v1',
    language: 'es',
    variant: 'es-MX',
    speed: 1,
    voiceSettings: { stability: 0.5, style: 0 }
  };
  const baseKey = buildVoiceCacheKey(base);
  assert.equal(cleanVoiceText(base.text), 'Hola mundo');
  assert.equal(buildVoiceCacheKey({ ...base, text: 'Hola mundo' }), baseKey);
  const changes: Partial<typeof base>[] = [
    { text: 'Hola mundo!' },
    { provider: 'other' },
    { model: 'eleven_multilingual_v2' },
    { voiceId: 'v2' },
    { language: 'en' },
    { variant: 'es-ES' },
    { speed: 1.1 },
    { voiceSettings: { stability: 0.5, style: 0.5 } }
  ];
  for (const change of changes) {
    assert.notEqual(buildVoiceCacheKey({ ...base, ...change }), baseKey);
  }
});

test('rate limit, daily cap and limit clamps are enforced', async () => {
  resetVoiceLimitsForTests();
  await withEnv({
    VOICE_RATE_LIMIT_PER_MINUTE: '2',
    VOICE_DAILY_REQUEST_CAP: '2',
    VOICE_MAX_AUDIO_BYTES: '999999999',
    VOICE_MAX_TEXT_CHARS: '50',
    VOICE_CACHE_TTL_DAYS: '3'
  }, () => {
    const limits = getVoiceLimits();
    assert.equal(limits.maxTextChars, 50);
    assert.equal(limits.maxAudioBytes, 25 * 1024 * 1024);
    assert.equal(limits.cacheTtlDays, 3);

    checkMinuteRateLimit('127.0.0.1', 1000);
    checkMinuteRateLimit('127.0.0.1', 2000);
    assert.throws(() => checkMinuteRateLimit('127.0.0.1', 3000), (error: unknown) => {
      return error instanceof VoiceError && error.code === 'rate_limited';
    });
    checkMinuteRateLimit('127.0.0.2', 3000);
    checkMinuteRateLimit('127.0.0.1', 61_500);

    consumeDailyVoiceQuota(1000);
    consumeDailyVoiceQuota(2000);
    assert.throws(() => consumeDailyVoiceQuota(3000), (error: unknown) => {
      return error instanceof VoiceError && error.code === 'limit_exceeded';
    });
    consumeDailyVoiceQuota(new Date('2099-01-02T00:00:00Z').getTime());
  });
  resetVoiceLimitsForTests();
});

test('config helpers mask keys and gate production routes', async () => {
  assert.equal(maskVoiceKey('sk_abcdefgh1234'), '••••••••1234');
  assert.equal(maskVoiceKey(''), '');
  assert.equal(isPublicVoiceRoutesEnabled(), true);

  await withEnv({ NODE_ENV: 'production', VOICE_PUBLIC_ROUTES_ENABLED: undefined }, async () => {
    assert.equal(isPublicVoiceRoutesEnabled(), false);
    await withEnv({ VOICE_PUBLIC_ROUTES_ENABLED: 'true' }, () => {
      assert.equal(isPublicVoiceRoutesEnabled(), true);
    });
  });
  await withEnv({ NODE_ENV: 'development', VOICE_PUBLIC_ROUTES_ENABLED: undefined }, () => {
    assert.equal(isPublicVoiceRoutesEnabled(), true);
  });

  await assert.rejects(saveProviderKey('unknown', 'new-key-123456'), (error: unknown) => {
    return error instanceof VoiceError && error.code === 'invalid_request';
  });
  await assert.rejects(updateProviderConfig('elevenlabs', { ttsModel: 'not-a-model' }), (error: unknown) => {
    return error instanceof VoiceError && error.code === 'invalid_request';
  });
  await assert.rejects(saveProviderKey('elevenlabs', 'short'), (error: unknown) => {
    return error instanceof VoiceError && error.code === 'invalid_request';
  });
  assert.deepEqual(listVoiceProviders().map(provider => provider.id), ['elevenlabs', 'deepgram', 'groq']);
  assert.ok(getVoiceProvider('deepgram'));
  assert.ok(getVoiceProvider('groq'));
});
