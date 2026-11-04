import 'server-only';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

/**
 * «Ташхис ва даво» bemor kartasi uchun maydon darajasidagi shifrlash (CRYPTOGRAPHIC_SECURITY.md, 1.3-band).
 *
 * Kalit: GORMONIK_TASHXIS_DATA_KEY (tavsiya etiladi, kamida 32 belgi) yoki u bo‘lmasa JWT_SECRET.
 * DIQQAT: kalit o‘zgarsa, avval saqlangan kartalar o‘qilmaydi — kalitni zaxira nusxada saqlang.
 *
 *  - AES-256-GCM: matn → {v,k,iv,tag,ct} (JSON qatori); bayt → iv(12)|tag(16)|ct
 *  - HMAC-SHA256: qidiruv uchun «ko‘r indeks» (ism, telefon, JSHSHIR ochiq saqlanmaydi)
 */

type Keys = { enc: Buffer; mac: Buffer; kid: string };
let cached: { secret: string; keys: Keys } | null = null;

function keys(): Keys {
  const secret = process.env.GORMONIK_TASHXIS_DATA_KEY?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error('GORMONIK_TASHXIS_DATA_KEY yoki JWT_SECRET topilmadi');
  if (cached?.secret === secret) return cached.keys;
  const enc = createHash('sha256').update('gormonik-tashxis:card:enc:v1:').update(secret).digest();
  const mac = createHash('sha256').update('gormonik-tashxis:card:mac:v1:').update(secret).digest();
  const kid = createHash('sha256').update(enc).digest('hex').slice(0, 8);
  cached = { secret, keys: { enc, mac, kid } };
  return cached.keys;
}

export class CardKeyError extends Error {}

export function encryptJson(value: unknown): string {
  const k = keys();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', k.enc, iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(value ?? null), 'utf8'), cipher.final()]);
  return JSON.stringify({
    v: 1,
    k: k.kid,
    iv: iv.toString('base64url'),
    tag: cipher.getAuthTag().toString('base64url'),
    ct: ct.toString('base64url'),
  });
}

export function decryptJson<T = unknown>(envelope: string): T {
  const k = keys();
  const e = JSON.parse(envelope) as { v: number; k?: string; iv: string; tag: string; ct: string };
  if (e.k && e.k !== k.kid) throw new CardKeyError('Шифрлаш калити ўзгарган — карточкани ўқиб бўлмади');
  const decipher = createDecipheriv('aes-256-gcm', k.enc, Buffer.from(e.iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(e.tag, 'base64url'));
  const pt = Buffer.concat([decipher.update(Buffer.from(e.ct, 'base64url')), decipher.final()]);
  return JSON.parse(pt.toString('utf8')) as T;
}

export function encryptBytes(data: Buffer): Buffer {
  const k = keys();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', k.enc, iv);
  const ct = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

export function decryptBytes(data: Buffer): Buffer {
  const k = keys();
  const decipher = createDecipheriv('aes-256-gcm', k.enc, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
}

/** Ko‘r indeks: klinika + tur + qiymat → 32 belgili hex. */
export function blindToken(clinicId: string, kind: string, value: string): string {
  return createHmac('sha256', keys().mac).update(`${clinicId}|${kind}|${value}`).digest('hex').slice(0, 32);
}

const TL: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

/** Ismni kirill/lotin farqisiz solishtirish uchun: «Ҳасанов» = «Xasanov» = «hasanov». */
export function nameTokens(fullName: string): string[] {
  const latin = [...fullName.toLowerCase()].map((ch) => TL[ch] ?? ch).join('');
  return latin
    .replace(/[‘’ʻʼ'`´]/g, '')
    .replace(/x/g, 'h')
    .replace(/y(?=e)/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

export const digitsOnly = (s: string) => s.replace(/\D/g, '');
