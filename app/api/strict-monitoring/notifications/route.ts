import { NextResponse, type NextRequest } from 'next/server';
import { readBody, withMonitoring } from '@/lib/strict-monitoring/access';
import { listNotifications, markNotificationsRead } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';

/** GET ?all=1 — эслатмалар (масъул шифокорга ёки регистратурага). Сўров эслатма хизматини ҳам ишга туширади. */
export async function GET(request: NextRequest) {
  return withMonitoring(request, async (ctx) =>
    NextResponse.json(await listNotifications(ctx, request.nextUrl.searchParams.get('all') === '1')));
}

/** POST { ids: string[] } ёки { all: true } — ўқилган деб белгилаш. */
export async function POST(request: NextRequest) {
  return withMonitoring(request, async (ctx) => {
    const body = await readBody(request);
    await markNotificationsRead(ctx, body.all === true ? 'all' : Array.isArray(body.ids) ? body.ids.map(String) : []);
    return NextResponse.json({ ok: true });
  });
}
