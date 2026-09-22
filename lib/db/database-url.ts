/** Postgres URL ichidagi database nomini almashtirish. Parol logga tushmaydi. */

const DB_NAME = /^[a-z][a-z0-9_]{0,62}$/;

export function assertDatabaseName(name: string): string {
  const trimmed = name.trim().toLowerCase();
  if (!DB_NAME.test(trimmed)) {
    throw new Error('Noto‘g‘ri database nomi');
  }
  return trimmed;
}

function asHttpUrl(url: string): URL {
  const normalized = url
    .replace(/^postgresql:/i, 'http:')
    .replace(/^postgres:/i, 'http:');
  return new URL(normalized);
}

function restoreProtocol(original: string, httpUrl: string): string {
  if (original.toLowerCase().startsWith('postgresql:')) {
    return httpUrl.replace(/^http:/i, 'postgresql:');
  }
  if (original.toLowerCase().startsWith('postgres:')) {
    return httpUrl.replace(/^http:/i, 'postgres:');
  }
  return httpUrl;
}

export function databaseNameFromUrl(url: string): string {
  const name = decodeURIComponent(asHttpUrl(url).pathname.replace(/^\//, ''));
  return assertDatabaseName(name);
}

export function databaseUrlWithName(baseUrl: string, databaseName: string): string {
  const safe = assertDatabaseName(databaseName);
  const u = asHttpUrl(baseUrl);
  u.pathname = `/${safe}`;
  return restoreProtocol(baseUrl, u.toString());
}
