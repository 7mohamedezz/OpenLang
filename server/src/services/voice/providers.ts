import { deepgramProvider } from './deepgram';
import { elevenLabsProvider } from './elevenlabs';
import { groqVoiceProvider } from './groq';
import { VoiceProvider, VoiceProviderId } from './types';

const PROVIDERS: Partial<Record<VoiceProviderId, VoiceProvider>> = {
  elevenlabs: elevenLabsProvider,
  deepgram: deepgramProvider,
  groq: groqVoiceProvider
};

export function listVoiceProviders(): VoiceProvider[] {
  return Object.values(PROVIDERS).filter((provider): provider is VoiceProvider => Boolean(provider));
}

export function getVoiceProvider(id: string): VoiceProvider | undefined {
  return (PROVIDERS as Record<string, VoiceProvider | undefined>)[id];
}

export function requireVoiceProvider(id: string): VoiceProvider {
  const provider = getVoiceProvider(id);
  if (!provider) throw new Error(`Unknown voice provider: ${id}`);
  return provider;
}
