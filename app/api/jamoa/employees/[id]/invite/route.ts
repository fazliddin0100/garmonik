import type { NextRequest } from 'next/server';
import { JamoaError, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';

/** Taklif kodi: bot'da /start KOD bilan ulanadi. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withJamoa(request, async () => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const emp = await repo.getEmployee(id);
    if (!emp) throw new JamoaError(404, 'Ходим топилмади');
    const code = await repo.newInviteCode(id);
    const bot = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '');
    return { code, deepLink: bot ? `https://t.me/${bot}?start=${code}` : null };
  });
}

/** Telegram'дан узиш */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    await repo.unlinkTelegram(id);
    await repo.logAction({ actor, action: 'unlink', entity: 'employee', entityId: id, label: '' });
    return { ok: true };
  });
}
