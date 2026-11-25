import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { ChatTurn } from '@/lib/assistant/agent';
import { isAssistantAiConfigured } from '@/lib/assistant/agent';
import { assistantRespond, roleBasedSuggestions } from '@/lib/assistant/respond';
import { buildAssistantUserContext } from '@/lib/assistant/user-context';
import { createRateLimiter } from '@/lib/server/client-ip';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const MAX_MESSAGE = 2000;
const MAX_HISTORY = 12;
const MAX_HISTORY_CHARS = 12_000;
const MAX_BODY_BYTES = 64 * 1024;

/** Har bir foydalanuvchiga: daqiqasiga 20 ta xabar (skript/suiiste'mol oldini olish). */
const perMinute = createRateLimiter({ windowMs: 60 * 1000, max: 20 });
/** AI (pullik) javoblari: soatiga 40 ta, sutkasiga 300 ta; undan keyin — oddiy rejim. */
const aiPerHour = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 40 });
const aiPerDay = createRateLimiter({ windowMs: 24 * 60 * 60 * 1000, max: 300 });

async function resolveClinicId(
  session: NonNullable<Awaited<ReturnType<typeof getVerifiedSessionFromRequest>>>,
): Promise<string> {
  if (session.kind === 'admin' || session.kind === 'staff') {
    return session.clinicId;
  }
  return getDefaultClinicId();
}

/** Mijoz yuborgan tarixni tekshiradi: faqat {role, text}, soni va hajmi cheklangan. */
function parseHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatTurn[] = [];
  for (const item of raw.slice(-MAX_HISTORY)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') continue;
    const t = text.trim().slice(0, MAX_MESSAGE * 2);
    if (t) out.push({ role, text: t });
  }
  let total = 0;
  const kept: ChatTurn[] = [];
  for (let i = out.length - 1; i >= 0; i--) {
    total += out[i]!.text.length;
    if (total > MAX_HISTORY_CHARS) break;
    kept.unshift(out[i]!);
  }
  return kept;
}

function parsePathname(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const p = raw.trim().slice(0, 200);
  return /^\/[\w\-/]*$/.test(p) ? p : '';
}

/** GET — vidjet holati: AI ulanganmi (kalitning o'zi hech qachon qaytarilmaydi). */
export async function GET(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Avval tizimga kiring' }, { status: 401 });
  const ctx = buildAssistantUserContext(session, await resolveClinicId(session));
  return NextResponse.json(
    {
      ai: isAssistantAiConfigured(),
      name: ctx.displayName,
      role: ctx.roleLabelUz,
      suggestions: roleBasedSuggestions(ctx),
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function POST(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Avval tizimga kiring' }, { status: 401 });
  }

  const userKey = `${session.kind}:${session.id}`;
  if (!perMinute(userKey)) {
    return NextResponse.json({ error: 'Juda ko\'p xabar yuborildi. Bir daqiqadan keyin qayta urinib ko\'ring.' }, { status: 429 });
  }

  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Xabar juda katta' }, { status: 413 });
  }

  let body: { message?: unknown; history?: unknown; pathname?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'JSON noto\'g\'ri' }, { status: 400 });
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > MAX_MESSAGE) {
    return NextResponse.json({ error: 'Xabar bo\'sh yoki juda uzun' }, { status: 400 });
  }

  try {
    const clinicId = await resolveClinicId(session);
    const allowAi = isAssistantAiConfigured() && aiPerHour(userKey) && aiPerDay(userKey);
    const reply = await assistantRespond({
      message,
      clinicId,
      session,
      history: parseHistory(body.history),
      pathname: parsePathname(body.pathname),
      allowAi,
    });
    return NextResponse.json(reply, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('assistant/chat:', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Javob berib bo\'lmadi' }, { status: 500 });
  }
}
