/**
 * Cryptographic Module Tests
 *
 * Verifies field-level encryption, AEAD tampering resistance, key versioning,
 * and key rotation.
 */

import {
  decryptSensitiveField,
  deserializeEncryptedPayload,
  encryptSensitiveField,
  isEncryptedFormat,
  serializeEncryptedPayload,
} from '../lib/security/crypto-vault';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Test failed: ${message}`);
    process.exit(1);
  }
}

console.log('🧪 Starting Cryptographic Vault Tests...');

// 1. Basic Encryption & Decryption
const testSecret = 'Pasport Series AA 1234567';
const encrypted = encryptSensitiveField(testSecret, 'v1');
assert(encrypted.v === 1, 'Version should be 1');
assert(encrypted.alg === 'AES-256-GCM', 'Algorithm should be AES-256-GCM');
assert(encrypted.kid === 'v1', 'Key ID should be v1');

const decrypted = decryptSensitiveField(encrypted);
assert(decrypted === testSecret, 'Decrypted text must match original plaintext');
console.log('✅ Basic Encryption/Decryption: PASSED');

// 2. Serialization & Deserialization
const serialized = serializeEncryptedPayload(encrypted);
assert(isEncryptedFormat(serialized), 'Should recognize encrypted format');
const deserialized = deserializeEncryptedPayload(serialized);
assert(deserialized !== null, 'Deserialized object must not be null');
const decryptedDeserialized = decryptSensitiveField(deserialized!);
assert(decryptedDeserialized === testSecret, 'Decrypted deserialized text must match');
console.log('✅ Serialization/Deserialization: PASSED');

// 3. Tamper Resistance (AEAD Tag Failure)
const tamperedPayload = { ...encrypted, ct: Buffer.from('corrupted_ciphertext_data').toString('base64') };
let tamperCaught = false;
try {
  decryptSensitiveField(tamperedPayload);
} catch {
  tamperCaught = true;
}
assert(tamperCaught, 'Tampered ciphertext must fail AEAD verification');
console.log('✅ AEAD Tamper Resistance: PASSED');

// 4. Multi-Key Versioning / Key Rotation
const masterV1 = 'master-secret-key-version-1-32-bytes!!';
const masterV2 = 'master-secret-key-version-2-32-bytes!!';

const encV1 = encryptSensitiveField('Secret V1 Data', 'v1', masterV1);
const encV2 = encryptSensitiveField('Secret V2 Data', 'v2', masterV2);

const keyMap = {
  v1: masterV1,
  v2: masterV2,
};

const decV1 = decryptSensitiveField(encV1, keyMap);
const decV2 = decryptSensitiveField(encV2, keyMap);

assert(decV1 === 'Secret V1 Data', 'Key v1 decryption should succeed');
assert(decV2 === 'Secret V2 Data', 'Key v2 decryption should succeed');
console.log('✅ Key Rotation & Versioning: PASSED');

console.log('🎉 All Cryptographic Vault Tests PASSED successfully!');
