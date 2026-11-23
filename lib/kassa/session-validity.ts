import { prisma } from './prisma';

/**
 * Kassa JWT ichidagi rolga ko'r-ko'rona ishonmaslik uchun: kassir o'chirilsa, bloklansa yoki
 * roli o'zgarsa — eski cookie 30 soniya ichida ishlamay qoladi.
 * Baza javob bermasa — sessiya rad etiladi (kassa pul bilan ishlaydi, «fail-closed»).
 */
const TTL_MS = 30_000;
const cache = new Map<string, { ok: boolean; at: number }>();

export async function kassaUserStillValid(input: {
  id: string;
  role: string;
  databaseName?: string;
}): Promise<boolean> {
  const key = `${input.databaseName ?? 'main'}:${input.id}:${input.role}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL_MS) return hit.ok;

  let ok = false;
  try {
    const user = await prisma.user.findUnique({
      where: { id: input.id },
      select: { isActive: true, role: true, lockedUntil: true },
    });
    ok = Boolean(
      user &&
        user.isActive &&
        String(user.role) === input.role &&
        !(user.lockedUntil && user.lockedUntil > new Date()),
    );
  } catch (error) {
    console.error('[kassa-session] tekshirib bo‘lmadi', error instanceof Error ? error.message : error);
    return false;
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, { ok, at: now });
  return ok;
}
