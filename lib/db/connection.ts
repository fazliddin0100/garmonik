import type { ConnectionConfig } from 'pg';

/** Local Postgres uchun SSL o‘chiriladi; remote (VPS/Supabase) uchun yoqiladi. */
export function getSslConfigForDatabaseUrl(url: string): ConnectionConfig['ssl'] {
  const forced = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (forced === 'false' || forced === '0' || forced === 'no') return undefined;
  if (forced === 'true' || forced === '1' || forced === 'yes') {
    // Sertifikat tekshiriladi. O'z-o'zidan imzolangan sertifikat uchun CA faylini bering
    // (DATABASE_SSL_CA=/path/ca.pem); tekshiruvsiz rejim faqat aniq DATABASE_SSL_INSECURE=true bilan.
    const caPath = process.env.DATABASE_SSL_CA?.trim();
    if (caPath) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ca = (require('node:fs') as typeof import('node:fs')).readFileSync(caPath, 'utf8');
      return { rejectUnauthorized: true, ca };
    }
    if (process.env.DATABASE_SSL_INSECURE?.trim().toLowerCase() === 'true') {
      return { rejectUnauthorized: false };
    }
    return { rejectUnauthorized: true };
  }

  try {
    const normalized = url.replace(/^postgresql:/, 'http:').replace(/^postgres:/, 'http:');
    const host = new URL(normalized).hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === 'db') {
      return undefined;
    }
  } catch {
    return undefined;
  }

  return { rejectUnauthorized: true };
}
