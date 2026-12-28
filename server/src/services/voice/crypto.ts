import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { VoiceError } from './types';
import { IEncryptedVoiceKey } from '../../models/VoiceProviderConfig';

function getEncryptionSecret(): string {
  const filePath = process.env.VOICE_ENCRYPTION_KEY_FILE?.trim()
    || path.resolve(__dirname, '../../../.data/voice-encryption.key');
  try {
    const existing = fs.readFileSync(filePath, 'utf8').trim();
    if (existing) return existing;
  } catch (error: any) {
    if (error?.code !== 'ENOENT') {
      throw new VoiceError(
        'config_error',
        500,
        'Local voice key storage could not be read. Check access to server/.data.'
      );
    }
  }

  const secret = crypto.randomBytes(32).toString('base64');
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
    fs.writeFileSync(filePath, secret, { encoding: 'utf8', mode: 0o600 });
  } catch {
    throw new VoiceError(
      'config_error',
      500,
      'Could not create local voice key storage. Check write access to server/.data.'
    );
  }
  return secret;
}

export function isVoiceEncryptionConfigured(): boolean {
  try {
    getEncryptionSecret();
    return true;
  } catch {
    return false;
  }
}

export function encryptVoiceSecret(value: string): IEncryptedVoiceKey {
  const secret = getEncryptionSecret();
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(secret, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return {
    v: 1,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64')
  };
}

export function decryptVoiceSecret(payload: IEncryptedVoiceKey): string {
  try {
    const secret = getEncryptionSecret();
    if (payload.v !== 1) throw new Error('Unsupported key format');
    const salt = Buffer.from(payload.salt, 'base64');
    const iv = Buffer.from(payload.iv, 'base64');
    const tag = Buffer.from(payload.tag, 'base64');
    const ciphertext = Buffer.from(payload.ciphertext, 'base64');
    const key = crypto.scryptSync(secret, salt, 32);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch (error) {
    if (error instanceof VoiceError) throw error;
    throw new VoiceError(
      'config_error',
      500,
      'Stored voice key could not be decrypted. Local voice key storage changed or is unreadable.'
    );
  }
}
