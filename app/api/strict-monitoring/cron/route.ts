import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { databaseUrlWithName } from '@/lib/db/database-url';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { runWithDatabase } from '@/lib/db/request-context';
import { listClinicBranches } from '@/lib/filials/branches';
import { ensureMonitoringSchema } from '@/lib/strict-monitoring/schema';
import { sweepAll } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Эслатмаларни текширувчи хизмат (ҳар 5–15 дақиқада чақиринг). Асосий база ва барча филиал базалари.
 * Ҳимоя: `x-cron-secret` сарлавҳаси .env даги STRICT_MONITORING_CRON_SECRET га тенг бўлиши шарт.
 * Мисол (сервер crontab): `*\/10 * * * * curl -s -H "x-cron-secret: $SECRET" http://127.0.0.1:3000/api/strict-monitoring/cron`
 * Эслатма: cron созланмаса ҳам, саҳифа очиқ турганда эслатмалар ҳар дақиқада текширилади.
 */
async function handle(request: NextRequest) {
  const secret = process.env.STRICT_MONITORING_CRON_SECRET?.trim();
  if (!secret || !secretMatches(request.headers.get('x-cron-secret') ?? '', secret)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  const main = getMainDatabaseUrl();
  const urls = [main];
  try {
    for (const b of await listClinicBranches()) urls.push(databaseUrlWithName(main, b.database_name));
  } catch {
    /* филиаллар жадвали йўқ */
  }
  const out: { database: string; clinics?: number; error?: string }[] = [];
  for (const url of urls) {
    try {
      const clinics = await runWithDatabase(url, async () => {
        await ensureMonitoringSchema();
        return sweepAll();
      });
      out.push({ database: url === main ? 'main' : url.split('/').pop()?.split('?')[0] ?? '', clinics });
    } catch (error) {
      out.push({ database: url === main ? 'main' : 'branch', error: error instanceof Error ? error.message : 'xato' });
    }
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString(), databases: out });
}

export const GET = handle;
export const POST = handle;
