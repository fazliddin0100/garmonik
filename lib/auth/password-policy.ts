/**
 * Yangi parol uchun yagona talab (barcha hisob yaratish / parol almashtirish joylarida).
 * Xato matnini qaytaradi; parol talabga javob bersa — null.
 */
const MIN_LENGTH = 8;

const COMMON = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '87654321',
  '11111111',
  '00000000',
  'password',
  'password1',
  'qwerty123',
  'qwertyui',
  'changeme123',
  'admin123',
  'parol123',
]);

export function passwordPolicyError(password: string, login?: string | null): string | null {
  if (typeof password !== 'string' || password.length < MIN_LENGTH) {
    return `Parol kamida ${MIN_LENGTH} belgidan iborat bo‘lishi kerak`;
  }
  if (password.length > 200) return 'Parol juda uzun';
  // Ba'zi login oynalari parolni trim qiladi — bosh/oxiridagi bo'sh joy kirishni buzadi.
  if (password !== password.trim()) {
    return 'Parol boshida yoki oxirida bo‘sh joy bo‘lmasligi kerak';
  }
  const p = password.trim().toLowerCase();
  const l = (login ?? '').trim().toLowerCase();
  if (l && (p === l || p.includes(l) || l.includes(p))) {
    return 'Parol login bilan bir xil yoki unga o‘xshash bo‘lmasligi kerak';
  }
  if (COMMON.has(p) || /^(.)\1+$/.test(p)) {
    return 'Bu parol juda oddiy — boshqasini tanlang';
  }
  return null;
}
