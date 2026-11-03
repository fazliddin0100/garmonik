/**
 * Asl dasturdagi claude.use('sample') o‘rnini bosadi: server Anthropic Messages API ga
 * .env dagi ANTHROPIC_API_KEY bilan murojaat qiladi. Kalit brauzerga hech qachon chiqmaydi.
 *
 *  - ANTHROPIC_API_KEY          — majburiy
 *  - ANTHROPIC_GORMONIK_MODEL   — «complex» (tashxis, fayldan ko‘rsatkich ajratish), standart: claude-sonnet-4-6
 *  - ANTHROPIC_GORMONIK_FAST_MODEL — «default» (ovozli matnni tartiblash, ro‘yxat import), standart: complex bilan bir xil
 *  - ANTHROPIC_BASE_URL         — ixtiyoriy, standart: https://api.anthropic.com
 */

export type AiTier = 'complex' | 'default';
export type AiImage = { mediaType: string; base64: string };

export class AiError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
  }
}

/** ANTHROPIC_BASE_URL — ixtiyoriy (proksi yoki sinov serveri uchun). */
const apiUrl = () => `${(process.env.ANTHROPIC_BASE_URL?.trim() || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`;
const DEFAULT_MODEL = 'claude-sonnet-4-6';

function modelFor(tier: AiTier): string {
  const complex = process.env.ANTHROPIC_GORMONIK_MODEL?.trim() || DEFAULT_MODEL;
  if (tier === 'complex') return complex;
  return process.env.ANTHROPIC_GORMONIK_FAST_MODEL?.trim() || complex;
}

const JSON_SYSTEM =
  'Сен Гормоник Плюс клиникаси дастурининг ёрдамчисисан. Жавобни ФАҚАТ битта яроқли JSON объект сифатида қайтар: ' +
  'изоҳ, markdown ёки ```json блоки ёзма. Сўровдаги JSON тузилишига аниқ амал қил.';
const TEXT_SYSTEM = 'Сен Гормоник Плюс клиникаси дастурининг ёрдамчисисан. Фақат сўралган матнни қайтар, изоҳсиз.';

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } };

async function callAnthropic(
  messages: { role: 'user' | 'assistant'; content: ContentBlock[] | string }[],
  opts: { tier: AiTier; json: boolean; signal?: AbortSignal },
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) throw new AiError('not_configured', 503, 'AI хизмати уланмаган: серверда ANTHROPIC_API_KEY созланг.');

  let res: Response;
  try {
    res = await fetch(apiUrl(), {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: modelFor(opts.tier),
        max_tokens: opts.tier === 'complex' ? 8192 : 4096,
        system: opts.json ? JSON_SYSTEM : TEXT_SYSTEM,
        messages,
      }),
      signal: opts.signal ? AbortSignal.any([opts.signal, AbortSignal.timeout(170_000)]) : AbortSignal.timeout(170_000),
    });
  } catch (error) {
    if (opts.signal?.aborted) throw new AiError('cancelled', 499, 'Тўхтатилди');
    console.error('gormonik-tashxis AI fetch:', error instanceof Error ? error.message : error);
    throw new AiError('network', 502, 'AI хизматига уланиб бўлмади');
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('gormonik-tashxis AI status', res.status, detail.slice(0, 300));
    if (res.status === 429 || res.status === 529) throw new AiError('rate_limited', 429, 'Сўровлар кўп');
    if (res.status === 413 || /prompt is too long|too many tokens/i.test(detail)) throw new AiError('prompt_too_large', 413, 'Сўров жуда катта');
    if (res.status === 400 && /image/i.test(detail)) throw new AiError('image_rejected', 400, 'Расм қабул қилинмади');
    if (res.status === 401 || res.status === 403) throw new AiError('not_configured', 503, 'ANTHROPIC_API_KEY нотўғри');
    throw new AiError('upstream', 502, 'AI жавоб бермади');
  }

  const payload = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (payload.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim();
}

/** Model matnidan birinchi to‘liq JSON obyekt/massivni ajratadi. */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    /* davom */
  }
  const start = cleaned.search(/[{[]/);
  if (start < 0) throw new Error('JSON topilmadi');
  const open = cleaned[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close && --depth === 0) return JSON.parse(cleaned.slice(start, i + 1));
  }
  throw new Error('JSON tugallanmagan');
}

export async function runSample(input: {
  prompt: string;
  images: AiImage[];
  json: boolean;
  tier: AiTier;
  signal?: AbortSignal;
}): Promise<{ text: string; json?: unknown }> {
  const content: ContentBlock[] = [
    ...input.images.map<ContentBlock>((img) => ({
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType, data: img.base64 },
    })),
    { type: 'text', text: input.prompt },
  ];
  const text = await callAnthropic([{ role: 'user', content }], input);
  if (!input.json) return { text };

  try {
    return { text, json: extractJson(text) };
  } catch {
    // Bir marta tuzatib berishni so‘raymiz (model JSON dan tashqari matn qo‘shgan bo‘lsa).
    const fixed = await callAnthropic(
      [
        { role: 'user', content },
        { role: 'assistant', content: text.slice(0, 60_000) },
        { role: 'user', content: 'Жавобинг яроқли JSON эмас. Худди шу маълумотни фақат битта яроқли JSON объект сифатида қайта ёз.' },
      ],
      input,
    );
    try {
      return { text: fixed, json: extractJson(fixed) };
    } catch {
      throw new AiError('bad_json', 502, 'AI JSON қайтармади');
    }
  }
}
