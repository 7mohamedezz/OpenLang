import { VoiceDefaults } from '../../models/VoiceDefaults';
import { VoiceProviderConfig } from '../../models/VoiceProviderConfig';
import { decryptVoiceSecret, encryptVoiceSecret, isVoiceEncryptionConfigured } from './crypto';
import { listVoiceProviders, requireVoiceProvider, getVoiceProvider } from './providers';
import { VoiceCapability, VoiceError, VoiceProvider, VoiceProviderId } from './types';

export interface ProviderStatus {
  id: VoiceProviderId;
  name: string;
  capabilities: VoiceCapability[];
  configured: boolean;
  keySource: 'db' | 'none';
  maskedKey: string | null;
  ttsVoiceId: string;
  ttsModel: string;
  sttModel: string;
  defaultTtsModel: string;
  defaultSttModel: string;
  defaultVoiceId: string | null;
  ttsModels: { id: string; label: string; maxChars?: number }[];
  sttModels: { id: string; label: string; maxChars?: number }[];
}

export function maskVoiceKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  return `••••••••${trimmed.slice(-4)}`;
}

export function isPublicVoiceRoutesEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.VOICE_PUBLIC_ROUTES_ENABLED === 'true';
}

function requireKnownProvider(providerId: string): VoiceProvider {
  const provider = getVoiceProvider(providerId);
  if (!provider) throw new VoiceError('invalid_request', 404, `Unknown voice provider "${providerId}".`);
  return provider;
}

async function readStoredKey(provider: VoiceProviderId): Promise<string> {
  const record = await VoiceProviderConfig.findOne({ provider }).lean();
  if (!record?.encryptedApiKey) return '';
  return decryptVoiceSecret(record.encryptedApiKey as any);
}

export async function getProviderKeyInfo(providerId: VoiceProviderId): Promise<{
  configured: boolean;
  keySource: 'db' | 'none';
  maskedKey: string | null;
}> {
  const record = await VoiceProviderConfig.findOne({ provider: providerId }).lean();
  if (record?.encryptedApiKey) {
    let maskedKey: string | null = null;
    try {
      maskedKey = maskVoiceKey(decryptVoiceSecret(record.encryptedApiKey as any));
    } catch {
      maskedKey = null;
    }
    return { configured: true, keySource: 'db', maskedKey };
  }
  return { configured: false, keySource: 'none', maskedKey: null };
}

export async function getProviderApiKey(providerId: VoiceProviderId): Promise<string> {
  const record = await VoiceProviderConfig.findOne({ provider: providerId }).lean();
  if (!record?.encryptedApiKey) {
    throw new VoiceError(
      'not_configured',
      400,
      `${requireKnownProvider(providerId).name} is not configured. Add an API key in Profile → Voice.`
    );
  }
  return decryptVoiceSecret(record.encryptedApiKey as any);
}

export async function saveProviderKey(providerId: string, apiKey: string): Promise<void> {
  const provider = requireKnownProvider(providerId);
  const trimmed = apiKey.trim();
  if (!/^\S{8,512}$/.test(trimmed)) {
    throw new VoiceError('invalid_request', 400, 'Enter a valid API key (no spaces, at least 8 characters).');
  }
  if (!isVoiceEncryptionConfigured()) {
    throw new VoiceError(
      'config_error',
      503,
      'Local voice key storage is not writable. Check write access to server/.data.'
    );
  }
  const encryptedApiKey = encryptVoiceSecret(trimmed);
  await VoiceProviderConfig.findOneAndUpdate(
    { provider: provider.id },
    { $set: { encryptedApiKey } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const defaults = await VoiceDefaults.findOne({ key: 'defaults' }).lean();
  const update: Record<string, VoiceProviderId> = {};
  // undefined means "auto"; null is an explicit browser/off choice and is kept.
  if (defaults?.defaultTtsProvider === undefined && provider.capabilities.includes('tts')) {
    update.defaultTtsProvider = provider.id;
  }
  if (defaults?.defaultSttProvider === undefined && provider.capabilities.includes('stt')) {
    update.defaultSttProvider = provider.id;
  }
  await VoiceDefaults.findOneAndUpdate(
    { key: 'defaults' },
    Object.keys(update).length ? { $set: update } : {},
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function removeProviderKey(providerId: string): Promise<void> {
  const provider = requireKnownProvider(providerId);
  await VoiceProviderConfig.deleteOne({ provider: provider.id });
  const defaults = await VoiceDefaults.findOne({ key: 'defaults' });
  if (!defaults) return;
  let changed = false;
  if (defaults.defaultTtsProvider === provider.id) {
    defaults.defaultTtsProvider = null;
    changed = true;
  }
  if (defaults.defaultSttProvider === provider.id) {
    defaults.defaultSttProvider = null;
    changed = true;
  }
  if (changed) await defaults.save();
}

export async function updateProviderConfig(
  providerId: string,
  patch: { ttsVoiceId?: string; ttsModel?: string; sttModel?: string }
): Promise<void> {
  const provider = requireKnownProvider(providerId);
  const update: Record<string, string> = {};
  if (patch.ttsVoiceId !== undefined) {
    const voiceId = String(patch.ttsVoiceId || '').trim();
    if (voiceId.length > 128) {
      throw new VoiceError('invalid_request', 400, 'Voice ID is too long.');
    }
    update.ttsVoiceId = voiceId;
  }
  if (patch.ttsModel !== undefined) {
    const model = String(patch.ttsModel || '').trim();
    if (model && !provider.ttsModels.some(option => option.id === model)) {
      throw new VoiceError('invalid_request', 400, `Unknown TTS model "${model}" for ${provider.name}.`);
    }
    update.ttsModel = model;
  }
  if (patch.sttModel !== undefined) {
    const model = String(patch.sttModel || '').trim();
    if (model && !provider.sttModels.some(option => option.id === model)) {
      throw new VoiceError('invalid_request', 400, `Unknown STT model "${model}" for ${provider.name}.`);
    }
    update.sttModel = model;
  }
  if (!Object.keys(update).length) return;
  await VoiceProviderConfig.findOneAndUpdate(
    { provider: provider.id },
    { $set: update },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function updateVoiceDefaults(patch: {
  defaultTtsProvider?: VoiceProviderId | null | 'auto';
  defaultSttProvider?: VoiceProviderId | null | 'auto';
}): Promise<void> {
  const set: Record<string, VoiceProviderId | null> = {};
  const unset: Record<string, 1> = {};
  for (const [field, capability] of [
    ['defaultTtsProvider', 'tts'],
    ['defaultSttProvider', 'stt']
  ] as const) {
    if (!(field in patch)) continue;
    const value = patch[field];
    if (value === null) {
      set[field] = null;
      continue;
    }
    if (value === 'auto') {
      unset[field] = 1;
      continue;
    }
    if (typeof value !== 'string') {
      throw new VoiceError('invalid_request', 400, `${field} must be a provider id, "auto", or null.`);
    }
    const provider = requireKnownProvider(value);
    if (!provider.capabilities.includes(capability)) {
      throw new VoiceError('invalid_request', 400, `${provider.name} does not support ${capability.toUpperCase()}.`);
    }
    const keyInfo = await getProviderKeyInfo(provider.id);
    if (!keyInfo.configured) {
      throw new VoiceError('not_configured', 400, `${provider.name} has no API key configured.`);
    }
    set[field] = provider.id;
  }
  if (!Object.keys(set).length && !Object.keys(unset).length) return;
  const update: Record<string, unknown> = {};
  if (Object.keys(set).length) update.$set = set;
  if (Object.keys(unset).length) update.$unset = unset;
  await VoiceDefaults.findOneAndUpdate(
    { key: 'defaults' },
    update,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function resolveDefaultProviderId(capability: VoiceCapability): Promise<VoiceProviderId | null> {
  const defaults = await VoiceDefaults.findOne({ key: 'defaults' }).lean();
  const explicit = capability === 'tts' ? defaults?.defaultTtsProvider : defaults?.defaultSttProvider;
  if (explicit === null) return null;
  if (typeof explicit === 'string') {
    const provider = getVoiceProvider(explicit);
    if (!provider || !provider.capabilities.includes(capability)) return null;
    const keyInfo = await getProviderKeyInfo(provider.id);
    return keyInfo.configured ? provider.id : null;
  }
  for (const provider of listVoiceProviders()) {
    if (!provider.capabilities.includes(capability)) continue;
    const keyInfo = await getProviderKeyInfo(provider.id);
    if (keyInfo.configured) return provider.id;
  }
  return null;
}

export async function getResolvedProviderSettings(providerId: string): Promise<{
  provider: VoiceProvider;
  ttsVoiceId: string;
  ttsModel: string;
  sttModel: string;
}> {
  const provider = requireKnownProvider(providerId);
  const record = await VoiceProviderConfig.findOne({ provider: provider.id }).lean();
  const ttsModel = record?.ttsModel && provider.ttsModels.some(option => option.id === record.ttsModel)
    ? record.ttsModel
    : provider.defaultTtsModel;
  const sttModel = record?.sttModel && provider.sttModels.some(option => option.id === record.sttModel)
    ? record.sttModel
    : provider.defaultSttModel;
  return {
    provider,
    ttsVoiceId: record?.ttsVoiceId || provider.defaultVoiceId || '',
    ttsModel,
    sttModel
  };
}

export async function getAdminVoiceStatus(): Promise<{
  providers: ProviderStatus[];
  defaults: {
    ttsProvider: VoiceProviderId | null;
    sttProvider: VoiceProviderId | null;
    ttsChoice: VoiceProviderId | null | 'auto';
    sttChoice: VoiceProviderId | null | 'auto';
  };
  encryptionConfigured: boolean;
  publicRoutesEnabled: boolean;
}> {
  const providers: ProviderStatus[] = [];
  for (const provider of listVoiceProviders()) {
    const keyInfo = await getProviderKeyInfo(provider.id);
    const record = await VoiceProviderConfig.findOne({ provider: provider.id }).lean();
    providers.push({
      id: provider.id,
      name: provider.name,
      capabilities: provider.capabilities,
      configured: keyInfo.configured,
      keySource: keyInfo.keySource,
      maskedKey: keyInfo.maskedKey,
      ttsVoiceId: record?.ttsVoiceId || '',
      ttsModel: record?.ttsModel || '',
      sttModel: record?.sttModel || '',
      defaultTtsModel: provider.defaultTtsModel,
      defaultSttModel: provider.defaultSttModel,
      defaultVoiceId: provider.defaultVoiceId ?? null,
      ttsModels: provider.ttsModels,
      sttModels: provider.sttModels
    });
  }
  const defaultsDoc = await VoiceDefaults.findOne({ key: 'defaults' }).lean();
  const choice = (value: VoiceProviderId | null | undefined): VoiceProviderId | null | 'auto' =>
    value === undefined ? 'auto' : value;
  return {
    providers,
    defaults: {
      ttsProvider: await resolveDefaultProviderId('tts'),
      sttProvider: await resolveDefaultProviderId('stt'),
      ttsChoice: choice(defaultsDoc?.defaultTtsProvider),
      sttChoice: choice(defaultsDoc?.defaultSttProvider)
    },
    encryptionConfigured: isVoiceEncryptionConfigured(),
    publicRoutesEnabled: isPublicVoiceRoutesEnabled()
  };
}

export async function getPublicVoiceStatus(): Promise<{
  enabled: boolean;
  reason?: string;
  tts: { enabled: boolean; provider: VoiceProviderId | null; model?: string; voiceId?: string; maxChars?: number };
  stt: { enabled: boolean; provider: VoiceProviderId | null; model?: string };
}> {
  const enabled = isPublicVoiceRoutesEnabled();
  if (!enabled) {
    return {
      enabled: false,
      reason: 'Voice server routes are disabled in production unless VOICE_PUBLIC_ROUTES_ENABLED=true.',
      tts: { enabled: false, provider: null },
      stt: { enabled: false, provider: null }
    };
  }
  const ttsProviderId = await resolveDefaultProviderId('tts');
  const sttProviderId = await resolveDefaultProviderId('stt');
  const tts = ttsProviderId
    ? await getResolvedProviderSettings(ttsProviderId).then(settings => ({
        enabled: true,
        provider: ttsProviderId,
        model: settings.ttsModel,
        voiceId: settings.ttsVoiceId,
        maxChars: settings.provider.getMaxTextChars(settings.ttsModel)
      }))
    : { enabled: false, provider: null as VoiceProviderId | null };
  const stt = sttProviderId
    ? await getResolvedProviderSettings(sttProviderId).then(settings => ({
        enabled: true,
        provider: sttProviderId,
        model: settings.sttModel
      }))
    : { enabled: false, provider: null as VoiceProviderId | null };
  return { enabled: true, tts, stt };
}
