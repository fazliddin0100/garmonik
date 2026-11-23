import { allowAiRequest } from '@/lib/server/ai-rate-limit';
import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { AiError, runSample, type AiImage, type AiTier } from '@/lib/gormonik-tashxis/ai';

export const runtime = 'nodejs';
export const maxDuration = 180;

const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PROMPT_CHARS = 200_000;
const MAX_TOTAL_IMAGE_BYTES = 15 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

/**
 * POST multipart/form-data:
 *   prompt  — matn
 *   mode    — 'json' | 'text'
 *   tier    — 'complex' | 'default'
 *   images  — 0..6 ta rasm (JPEG/PNG/WEBP/GIF)
 * Javob: { text, json? } yoki { error, code }.
 */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    if (!allowAiRequest(ctx.userId)) {
      return NextResponse.json({ error: 'AI сўровлари чегарасига етилди. Бироздан кейин уриниб кўринг.', code: 'rate_limited' }, { status: 429 });
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: 'So‘rov formati noto‘g‘ri', code: 'bad_request' }, { status: 400 });
    }
    const prompt = String(form.get('prompt') ?? '');
    if (!prompt.trim()) return NextResponse.json({ error: 'Матн бўш', code: 'bad_request' }, { status: 400 });
    if (prompt.length > MAX_PROMPT_CHARS) {
      return NextResponse.json({ error: 'Сўров жуда катта', code: 'prompt_too_large' }, { status: 413 });
    }
    const json = String(form.get('mode') ?? 'json') !== 'text';
    const tier: AiTier = form.get('tier') === 'default' ? 'default' : 'complex';

    const files = form.getAll('images').filter((v): v is File => typeof v === 'object' && v !== null && 'arrayBuffer' in v);
    if (files.length > MAX_IMAGES) {
      return NextResponse.json({ error: 'Расмлар кўп', code: 'prompt_too_large' }, { status: 413 });
    }
    if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Расмлар жами ҳажми катта', code: 'prompt_too_large' }, { status: 413 });
    }
    const images: AiImage[] = [];
    for (const f of files) {
      const type = f.type || 'image/jpeg';
      if (!IMAGE_TYPES.has(type)) return NextResponse.json({ error: 'Расм тури', code: 'image_rejected' }, { status: 400 });
      if (f.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: 'Расм катта', code: 'prompt_too_large' }, { status: 413 });
      images.push({ mediaType: type, base64: Buffer.from(await f.arrayBuffer()).toString('base64') });
    }

    try {
      const out = await runSample({ prompt, images, json, tier, signal: request.signal });
      return NextResponse.json(out);
    } catch (error) {
      if (error instanceof AiError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
      }
      throw error;
    }
  }, { schema: false });
}
