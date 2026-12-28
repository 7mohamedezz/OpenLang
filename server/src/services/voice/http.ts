import { VoiceError } from './types';

export function redactSecret(text: string, secret: string): string {
  if (!text || !secret) return text;
  return text.split(secret).join('[redacted]');
}

export async function readUpstreamError(response: Response): Promise<{ message: string; raw: string }> {
  const raw = await response.text().catch(() => '');
  let message = '';
  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.detail ?? parsed?.error?.message ?? parsed?.error ?? parsed?.message;
    if (typeof detail === 'string') message = detail;
    else if (typeof detail?.message === 'string') message = detail.message;
    else if (Array.isArray(detail)) {
      message = detail
        .map((item: any) => (typeof item?.msg === 'string' ? item.msg : typeof item === 'string' ? item : ''))
        .filter(Boolean)
        .join('; ');
    }
  } catch {
    message = raw;
  }
  return { message: message.replace(/\s+/g, ' ').trim().slice(0, 220), raw: raw.toLowerCase() };
}

export function mapVoiceError(providerName: string, status: number, detail: string, raw: string): VoiceError {
  const combined = `${detail} ${raw}`.toLowerCase();
  if (status === 401 || status === 403) {
    return new VoiceError(
      'invalid_key',
      401,
      `${providerName} rejected the API key (invalid key or missing permissions). Check the key and try again.`
    );
  }
  if (status === 402 || (status === 429 && /quota|credit|limit reached|insufficient/.test(combined))) {
    return new VoiceError(
      'quota_exceeded',
      402,
      `${providerName} quota exceeded. Check your plan or billing, then try again.`
    );
  }
  if (status === 429) {
    return new VoiceError('rate_limited', 429, `${providerName} rate limit reached. Wait a moment and try again.`);
  }
  if (status === 413) {
    return new VoiceError('payload_too_large', 413, `${providerName} rejected the request because the input is too large.`);
  }
  if (status === 400 || status === 422) {
    if (/language/.test(combined)) {
      return new VoiceError(
        'unsupported_language',
        422,
        `${providerName} does not support this language/model combination${detail ? `: ${detail}` : '.'}`
      );
    }
    return new VoiceError('invalid_request', 400, `${providerName} rejected the request${detail ? `: ${detail}` : '.'}`);
  }
  if (status === 404) {
    return new VoiceError(
      'invalid_request',
      404,
      `${providerName} could not find the selected voice or model${detail ? `: ${detail}` : '.'}`
    );
  }
  if (status >= 500) {
    return new VoiceError('provider_down', 503, `${providerName} is temporarily unavailable. Try again in a moment.`);
  }
  return new VoiceError('provider_down', 502, `${providerName} request failed (HTTP ${status})${detail ? `: ${detail}` : '.'}`);
}

export async function providerFetch(
  providerName: string,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error: any) {
    if (error instanceof VoiceError) throw error;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new VoiceError('provider_down', 504, `${providerName} request timed out. Try again.`);
    }
    throw new VoiceError(
      'provider_down',
      502,
      `Could not reach ${providerName}. Check the server internet connection and try again.`
    );
  }
}

export async function throwProviderError(providerName: string, response: Response, apiKey: string): Promise<never> {
  const { message, raw } = await readUpstreamError(response);
  throw mapVoiceError(providerName, response.status, redactSecret(message, apiKey), raw);
}
