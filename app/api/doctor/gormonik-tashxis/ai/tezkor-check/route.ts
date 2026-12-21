import { allowAiRequest } from '@/lib/server/ai-rate-limit';
import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { AiError, runTezkorCheck, runTezkorVariant } from '@/lib/gormonik-tashxis/ai';
import { getSetting } from '@/lib/gormonik-tashxis/repository';

export const runtime = 'nodejs';
export const maxDuration = 90;

/** Tezkor chkPrompt odatda 2–4 ming belgi; zaxira bilan. */
const MAX_PROMPT_CHARS = 20_000;

/**
 * Tezkor 5.19.2 «🤖 СИ билан текшириш» — window.TEZ_AI transporti.
 * POST application/json: { prompt: string, maxTokens?: number, kind?: 'check' | 'variant', tier?: 'fast' | 'smart' }
 * Javob: check — { text, json: TezkorCheckItem[] }; variant (Tezkor 5.24 «✨ СИ варианти») — { text, json: {tashxis, dori, ...} }; yoki { error, code }.
 * Klinika sozlamasi tezkor_opts.ai_tekshiruv === false bo‘lsa — 403 (bosh shifokor o‘chirgan).
 */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    if (!allowAiRequest(ctx.userId)) {
      return NextResponse.json({ error: 'AI сўровлари чегарасига етилди. Бироздан кейин уриниб кўринг.', code: 'rate_limited' }, { status: 429 });
    }
    const opts = (await getSetting(ctx.clinicId, 'tezkor_opts')) as Record<string, unknown> | null;
    if (opts && opts.ai_tekshiruv === false) {
      return NextResponse.json({ error: 'Сунъий интеллект текшируви клиника созламасида ўчирилган (бош шифокор ёқади).', code: 'disabled' }, { status: 403 });
    }
    const body = await readJson(request, 64 * 1024);
    const prompt = typeof body.prompt === 'string' ? body.prompt : '';
    if (!prompt.trim()) return NextResponse.json({ error: 'Матн бўш', code: 'bad_request' }, { status: 400 });
    if (prompt.length > MAX_PROMPT_CHARS) return NextResponse.json({ error: 'Сўров жуда катта', code: 'prompt_too_large' }, { status: 413 });
    const maxTokens = typeof body.maxTokens === 'number' && Number.isFinite(body.maxTokens) ? body.maxTokens : undefined;
    const kind = body.kind === 'variant' ? 'variant' : 'check';
    const tier = body.tier === 'smart' ? 'smart' : 'fast';

    try {
      if (kind === 'variant') {
        const out = await runTezkorVariant({ prompt, maxTokens, tier, signal: request.signal });
        return NextResponse.json({ text: out.text, json: out.json });
      }
      const out = await runTezkorCheck({ prompt, maxTokens, signal: request.signal });
      return NextResponse.json({ text: out.text, json: out.list });
    } catch (error) {
      if (error instanceof AiError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
      throw error;
    }
  });
}
