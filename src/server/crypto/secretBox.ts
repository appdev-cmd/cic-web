import 'server-only';
import crypto from 'node:crypto';

const HKDF_SALT = Buffer.from('cic-web:integrations:salt:v1', 'utf8');
const HKDF_INFO = Buffer.from('cic-web:integrations:aes-256-gcm:v1', 'utf8');
const CIPHER_PREFIX = 'v1';
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

function resolveMasterKeyMaterial(): { secret: string; mode: 'dedicated' | 'derived' } {
  const dedicated =
    process.env.INTEGRATIONS_ENCRYPTION_KEY?.trim() ||
    process.env.SETTINGS_ENCRYPTION_KEY?.trim();
  if (dedicated) {
    return { secret: dedicated, mode: 'dedicated' };
  }

  const derived =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (derived) {
    return { secret: derived, mode: 'derived' };
  }

  throw new Error(
    'Integration encryption key material is missing. Configure INTEGRATIONS_ENCRYPTION_KEY or SUPABASE_SERVICE_ROLE_KEY.'
  );
}

function deriveAesKey(): Buffer {
  const { secret } = resolveMasterKeyMaterial();
  const raw = crypto.hkdfSync(
    'sha256',
    Buffer.from(secret, 'utf8'),
    HKDF_SALT,
    HKDF_INFO,
    32
  );
  return Buffer.from(raw);
}

export function getEncryptionKeySource(): 'dedicated' | 'derived' {
  return resolveMasterKeyMaterial().mode;
}

/**
 * Encrypts a secret value with AES-256-GCM bound to AAD (e.g., setting_key)
 * so ciphertexts cannot be swapped across rows or tampered with.
 */
export function encryptSecret(plaintext: string, aad: string): string {
  const key = deriveAesKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(aad, 'utf8'));

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    CIPHER_PREFIX,
    iv.toString('base64'),
    tag.toString('base64'),
    encrypted.toString('base64'),
  ].join(':');
}

/**
 * Decrypts a `v1:<iv>:<tag>:<ciphertext>` payload bound to AAD.
 * Returns null if payload is invalid, corrupted, or AAD/key does not match.
 */
export function decryptSecret(payload: string, aad: string): string | null {
  try {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== CIPHER_PREFIX) {
      return null;
    }
    const iv = Buffer.from(parts[1] ?? '', 'base64');
    const tag = Buffer.from(parts[2] ?? '', 'base64');
    const ciphertext = Buffer.from(parts[3] ?? '', 'base64');

    if (iv.length !== IV_BYTES || tag.length !== AUTH_TAG_BYTES) {
      return null;
    }

    const key = deriveAesKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function maskSecretForDisplay(secret: string): string {
  const trimmed = secret.trim();
  if (!trimmed) return '';
  if (trimmed.length >= 10) {
    return `••••••••${trimmed.slice(-4)}`;
  }
  return '••••••••';
}
