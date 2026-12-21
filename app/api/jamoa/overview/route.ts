import type { NextRequest } from 'next/server';
import { withJamoa } from '@/lib/jamoa/api';
import { overview } from '@/lib/jamoa/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Бош экран: қарорлар навбати, жамоа ҳолати, ваъдалар, соатма-соат жадвал. */
export async function GET(request: NextRequest) {
  return withJamoa(request, (ctx) => overview(ctx));
}
