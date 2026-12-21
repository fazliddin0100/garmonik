import type { NextRequest } from 'next/server';
import { JamoaError, readBody, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';
import { isHM, type Settings } from '@/lib/jamoa/rules';
import { aiEnabled } from '@/lib/jamoa/ai';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withJamoa(request, async (ctx) => ({
    settings: ctx.settings, branches: ctx.branches, ai: aiEnabled(),
    heartbeat: await repo.getSetting<string>('worker_heartbeat'),
    botUsername: process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') ?? null,
  }));
}

export async function PUT(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    const patch: Partial<Settings> = {};
    for (const k of ['reportDeadline', 'leaderReportDeadline', 'quietFrom', 'quietTo'] as const) {
      if (typeof b[k] === 'string') { if (!isHM(b[k] as string)) throw new JamoaError(400, `${k}: вақт нотўғри`); patch[k] = b[k] as string; }
    }
    for (const k of ['lateAfterMin', 'slaSeriousHours', 'slaNormalHours'] as const) {
      if (typeof b[k] === 'number' && b[k] >= 0 && b[k] <= 1000) patch[k] = b[k] as number;
    }
    if (Array.isArray(b.workdays)) patch.workdays = b.workdays.filter((x): x is number => typeof x === 'number' && x >= 0 && x <= 6);
    if (b.focusSchedule && typeof b.focusSchedule === 'object') {
      const fs: Record<number, string> = {};
      for (const [k, v] of Object.entries(b.focusSchedule as Record<string, unknown>)) if (/^[0-6]$/.test(k) && typeof v === 'string') fs[Number(k)] = v;
      patch.focusSchedule = fs;
    }
    const settings = await repo.saveSettings(patch);
    await repo.logAction({ actor, action: 'settings', entity: 'settings', label: 'Созламалар янгиланди.' });
    return { settings };
  });
}
