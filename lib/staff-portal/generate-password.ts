/**
 * Brauzer va server ikkalasida ham ishlaydigan parol generatori.
 * Web Crypto API (`crypto.getRandomValues`) ishlatadi — Node.js 19+ va
 * barcha zamonaviy brauzerlarda mavjud.
 */

function secureRandomIndex(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0]! % max;
}

export function generateStaffPassword(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[secureRandomIndex(chars.length)];
  }
  return result;
}
