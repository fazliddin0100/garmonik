import type { NextRequest } from 'next/server';
import { readBody, withJamoa } from '@/lib/jamoa/api';
import { seedJamoa } from '@/lib/jamoa/seed';

export const runtime = 'nodejs';
export const maxDuration = 120;

/** Бошланғич маълумотни юклаш (18 ходим, 59 режа, 24 KPI). force=true — қайта юклайди (мавжудларни янгилайди). */
export async function POST(request: NextRequest) {
  const b = await readBody(request).catch(() => ({}) as Record<string, unknown>);
  return withJamoa(request, () => seedJamoa({ force: b.force === true }));
}
