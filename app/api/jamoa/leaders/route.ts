import type { NextRequest } from 'next/server';
import { withJamoa } from '@/lib/jamoa/api';
import { leaders } from '@/lib/jamoa/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withJamoa(request, async (ctx) => ({ leaders: await leaders(ctx) }));
}
