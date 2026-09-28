/**
 * Cryptographic Data Protection & Key Management Module
 *
 * Implements field-level authenticated encryption (AES-256-GCM) with HKDF key derivation,
 * key versioning metadata, and transparent key rotation support.
 */

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'crypto';

export type EncryptedDataPayload = {
  v: number;            // Envelope schema version
  alg: string;          // Cryptographic algorithm (e.g. "AES-256-GCM")
  kid: string;          // Key ID / Version identifier
  iv: string;           // Initialization vector (base64)
  tag: string;          // AEAD authentication tag (base64)
  ct: string;           // Ciphertext (base64)
};

const DEFAULT_KEY_ID = 'v1';
const HKDF_INFO = 'garmonik-field-encryption-v1';

/** Get primary master key from environment or fallback for dev/test */
function getMasterSecret(): Buffer {
  const secret = process.env.DATA_ENCRYPTION_MASTER_KEY || process.env.JWT_SECRET || 'garmonik-default-master-key-32-bytes!';
  return Buffer.from(secret, 'utf-8');
}

/** Derive purpose-specific Data Encryption Key (DEK) via HKDF */
function deriveSubKey(masterKey: Buffer, keyId: string, context = 'data-encryption'): Buffer {
  const salt = Buffer.from(`salt-${keyId}`, 'utf-8');
  const info = Buffer.from(`${HKDF_INFO}:${context}:${keyId}`, 'utf-8');
  return Buffer.from(hkdfSync('sha256', masterKey, salt, info, 32));
}

/**
 * Encrypt a string value using AEAD (AES-256-GCM)
 */
export function encryptSensitiveField(
  plaintext: string,
  keyId: string = DEFAULT_KEY_ID,
  masterSecret?: string,
): EncryptedDataPayload {
  const masterKey = masterSecret ? Buffer.from(masterSecret, 'utf-8') : getMasterSecret();
  const dek = deriveSubKey(masterKey, keyId);

  // 12-byte IV for AES-GCM
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', dek, iv);

  let ciphertext = cipher.update(plaintext, 'utf-8', 'base64');
  ciphertext += cipher.final('base64');

  const authTag = cipher.getAuthTag();

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kid: keyId,
    iv: iv.toString('base64'),
    tag: authTag.toString('base64'),
    ct: ciphertext,
  };
}

/**
 * Decrypt an AEAD encrypted payload
 */
export function decryptSensitiveField(
  payload: EncryptedDataPayload,
  keyMap?: Record<string, string>,
): string {
  if (payload.v !== 1) {
    throw new Error(`Unsupported encryption envelope version: ${payload.v}`);
  }
  if (payload.alg !== 'AES-256-GCM') {
    throw new Error(`Unsupported encryption algorithm: ${payload.alg}`);
  }

  let masterKey: Buffer;
  if (keyMap && keyMap[payload.kid]) {
    masterKey = Buffer.from(keyMap[payload.kid], 'utf-8');
  } else {
    masterKey = getMasterSecret();
  }

  const dek = deriveSubKey(masterKey, payload.kid);
  const iv = Buffer.from(payload.iv, 'base64');
  const authTag = Buffer.from(payload.tag, 'base64');

  const decipher = createDecipheriv('aes-256-gcm', dek, iv);
  decipher.setAuthTag(authTag);

  let plaintext = decipher.update(payload.ct, 'base64', 'utf-8');
  plaintext += decipher.final('utf-8');

  return plaintext;
}

/** Serialize payload to string representation */
export function serializeEncryptedPayload(payload: EncryptedDataPayload): string {
  return `enc:v1:${payload.kid}:${payload.iv}:${payload.tag}:${payload.ct}`;
}

/** Deserialize payload from string representation */
export function deserializeEncryptedPayload(serialized: string): EncryptedDataPayload | null {
  if (!serialized.startsWith('enc:v1:')) return null;
  const parts = serialized.split(':');
  if (parts.length !== 6) return null;

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kid: parts[2],
    iv: parts[3],
    tag: parts[4],
    ct: parts[5],
  };
}

/** Check if string is serialized ciphertext */
export function isEncryptedFormat(value: string): boolean {
  return value.startsWith('enc:v1:');
}
