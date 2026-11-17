import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { tezkorConfig } from '@/lib/gormonik-tashxis/tezkor-journal';

/** «Тезкор»: протоколлар ва дорилар базаси (protocols.json, drugs.json) — барча шифокорлар ўқийди. */
export async function GET(request: NextRequest) {
  return withTashxis(request, async () => NextResponse.json(tezkorConfig()), { schema: false });
}
