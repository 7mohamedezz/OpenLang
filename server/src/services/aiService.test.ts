import test from 'node:test';
import assert from 'node:assert/strict';
import { filterChatModels, generateAITutorResponse } from './aiService';

function withFetch(mock: typeof fetch, fn: () => Promise<void>): Promise<void> {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  return fn().finally(() => {
    globalThis.fetch = original;
  });
}

const baseParams = {
  message: 'Hello',
  history: [],
  mode: 'characters' as const,
  userLevel: 'A1' as const,
  apiKey: 'test-key'
};

test('Groq chat retries without response_format when a model rejects JSON output', async () => {
  const bodies: Record<string, any>[] = [];
  const mockFetch = (async (_input: any, init?: any) => {
    const body = JSON.parse(String(init?.body || '{}'));
    bodies.push(body);
    if (body.response_format) {
      return new Response(JSON.stringify({
        error: { message: 'This model does not support JSON output', param: 'response_format' }
      }), { status: 400, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: '```json\n{"reply":"Hello friend","feedback":[],"betterAlternatives":[],"suggestedStarters":["Hi"],"vocabularyHighlights":[]}\n```'
        }
      }]
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const result = await generateAITutorResponse({ ...baseParams, provider: 'groq', model: 'test-model' });
    assert.equal(result.reply, 'Hello friend');
    assert.deepEqual(result.suggestedStarters, ['Hi']);
    assert.equal(bodies.length, 2);
    assert.ok(bodies[0].response_format);
    assert.equal(bodies[1].response_format, undefined);
    assert.equal(bodies[1].max_tokens, 512);
  });
});

test('model list filters non-chat models and prefers a known chat default', () => {
  const models = filterChatModels('groq', [
    'whisper-large-v3',
    'playai-tts',
    'meta-llama/llama-guard-4-12b',
    'openai/gpt-oss-safeguard-20b',
    'text-embedding-3-small',
    'allam-2-7b',
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant'
  ]);
  assert.deepEqual(models, ['llama-3.3-70b-versatile', 'allam-2-7b', 'llama-3.1-8b-instant']);
  assert.deepEqual(filterChatModels('openai', ['gpt-4o-mini', 'whisper-1', 'dall-e-3', 'gpt-4o']), ['gpt-4o-mini', 'gpt-4o']);
  assert.deepEqual(filterChatModels('custom', ['guard-model', 'my-chat']), ['guard-model', 'my-chat']);
});

test('unrelated provider 400 errors are surfaced instead of retried', async () => {
  let calls = 0;
  const mockFetch = (async () => {
    calls += 1;
    return new Response(JSON.stringify({ error: { message: 'bad model' } }), {
      status: 400,
      headers: { 'content-type': 'application/json' }
    });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    await assert.rejects(
      generateAITutorResponse({ ...baseParams, provider: 'groq', model: 'bad-model' }),
      /groq request failed \(400\): .*bad model/
    );
    assert.equal(calls, 1);
  });
});

test('Groq json_validate_failed retries without response_format and handles plain text cleanly', async () => {
  const bodies: Record<string, any>[] = [];
  const mockFetch = (async (_input: any, init?: any) => {
    const body = JSON.parse(String(init?.body || '{}'));
    bodies.push(body);
    if (body.response_format) {
      return new Response(JSON.stringify({
        error: {
          message: "Failed to generate JSON. Please adjust your prompt. See 'failed_generation' for more details.",
          type: 'invalid_request_error',
          code: 'json_validate_failed',
          failed_generation: 'I am sorry to hear that you are feeling unwell.'
        }
      }), { status: 400, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: 'I am sorry to hear that you are feeling unwell. Where does it hurt?'
        }
      }]
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;

  await withFetch(mockFetch, async () => {
    const result = await generateAITutorResponse({ ...baseParams, provider: 'groq', model: 'test-model' });
    assert.equal(result.reply, 'I am sorry to hear that you are feeling unwell. Where does it hurt?');
    assert.equal(bodies.length, 2);
    assert.ok(bodies[0].response_format);
    assert.equal(bodies[1].response_format, undefined);
  });
});

test('provider errors drop failed_generation payload from error messages', async () => {
  const mockFetch = (async () => new Response(JSON.stringify({
    error: {
      message: "Failed to generate JSON. Please adjust your prompt. See 'failed_generation' for more details.",
      code: 'json_validate_failed',
      failed_generation: 'SECRET_OR_NOISY_PARTIAL_OUTPUT'
    }
  }), { status: 400, headers: { 'content-type': 'application/json' } })) as typeof fetch;

  await withFetch(mockFetch, async () => {
    await assert.rejects(
      generateAITutorResponse({ ...baseParams, provider: 'groq', model: 'test-model' }),
      (err: any) => {
        assert.match(err.message, /groq request failed \(400\): Failed to generate JSON/);
        assert.doesNotMatch(err.message, /failed_generation/i);
        assert.doesNotMatch(err.message, /SECRET_OR_NOISY_PARTIAL_OUTPUT/);
        return true;
      }
    );
  });
});
