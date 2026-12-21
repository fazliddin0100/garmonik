import type { NextRequest } from 'next/server';
import { withJamoa } from '@/lib/jamoa/api';
import { search } from '@/lib/jamoa/service';

export const runtime = 'nodejs';

/** Ctrl+K қидирув: «Чарос койка» */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80);
  return withJamoa(request, async (ctx) => ({ hits: search(ctx, q) }));
}
