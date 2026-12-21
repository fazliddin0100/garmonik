/**
 * Asl dasturdagi claude.use('sample') o‘rnini bosadi: server Anthropic Messages API ga
 * .env dagi ANTHROPIC_API_KEY bilan murojaat qiladi. Kalit brauzerga hech qachon chiqmaydi.
 *
 *  - ANTHROPIC_API_KEY          — majburiy
 *  - ANTHROPIC_GORMONIK_MODEL   — «complex» (tashxis, fayldan ko‘rsatkich ajratish), standart: claude-sonnet-4-6
 *  - ANTHROPIC_GORMONIK_FAST_MODEL — «default» (ovozli matnni tartiblash, ro‘yxat import), standart: complex bilan bir xil
 *  - ANTHROPIC_GORMONIK_TEZKOR_MODEL — «fast» (Tezkor 5.19.2 rejasini tekshirish, qisqa javob), standart: claude-haiku-5-5
 *  - ANTHROPIC_BASE_URL         — ixtiyoriy, standart: https://api.anthropic.com
 */

export type AiTier = 'complex' | 'default' | 'fast';
export type AiImage = { mediaType: string; base64: string };

export class AiError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
  }
}

/** ANTHROPIC_BASE_URL — ixtiyoriy (proksi yoki sinov serveri uchun). */
const apiUrl = () => `${(process.env.ANTHROPIC_BASE_URL?.trim() || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`;
const DEFAULT_MODEL = 'claude-sonnet-4-6';
const DEFAULT_FAST_MODEL = 'claude-haiku-5-5';

function modelFor(tier: AiTier): string {
  const complex = process.env.ANTHROPIC_GORMONIK_MODEL?.trim() || DEFAULT_MODEL;
  if (tier === 'complex') return complex;
  if (tier === 'fast') return process.env.ANTHROPIC_GORMONIK_TEZKOR_MODEL?.trim() || DEFAULT_FAST_MODEL;
  return process.env.ANTHROPIC_GORMONIK_VARIANT_MODEL?.trim() || process.env.ANTHROPIC_GORMONIK_FAST_MODEL?.trim() || complex;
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
  opts: { tier: AiTier; json: boolean; signal?: AbortSignal; maxTokens?: number; system?: string },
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
        max_tokens: opts.maxTokens ?? (opts.tier === 'complex' ? 8192 : 4096),
        system: opts.system ?? (opts.json ? JSON_SYSTEM : TEXT_SYSTEM),
        messages,
        // Claude 5.5 (Haiku) da thinking sukut bo‘yicha yoqiq va qisqa max_tokens ni to‘liq yeb qo‘yadi — tez tekshiruvda o‘chiramiz.
        ...(opts.tier === 'fast' ? { thinking: { type: 'disabled' } } : {}),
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

  const payload = (await res.json()) as { content?: { type: string; text?: string }[]; stop_reason?: string };
  const text = (payload.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim();
  // Бемор маълумоти логга тушмасин: фақат модель, stop_reason ва блок турлари ёзилади.
  if (!text) console.error('gormonik-tashxis AI: bo‘sh javob', modelFor(opts.tier), payload.stop_reason, (payload.content ?? []).map((b) => b.type).join(','));
  return text;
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

/* ===== Tezkor 5.19.2: rejani sun'iy intellekt tekshiradi (window.TEZ_AI) =====
   Qisqa prompt (tezkor_ui.js chkPrompt tuzadi), tez model (Haiku), javob — xatolar massivi.
   Massiv tarkibi vendor shartnomasi: [{daraja:'red|amber|info', tur, matn, tavsiya}]. */
export type TezkorCheckItem = { daraja: 'red' | 'amber' | 'info'; tur: string; matn: string; tavsiya: string };

const TEZKOR_CHECK_SYSTEM =
  'Сен Гормоник Плюс клиникаси дастурининг ёрдамчисисан. Жавобни ФАҚАТ битта яроқли JSON массив сифатида қайтар: ' +
  'изоҳ, markdown ёки ```json блоки ёзма. Хато топилмаса бўш массив [] қайтар.';

const TEZKOR_CHECK_MAX_TOKENS = 900;
const TEZKOR_CHECK_MAX_ITEMS = 8;

/** Model javobini vendor kutgan ko‘rinishga keltiradi: faqat `matn` bor elementlar, 8 tagacha, daraja normallashgan. */
export function normalizeTezkorCheck(raw: unknown): TezkorCheckItem[] {
  let list: unknown = raw;
  if (list && !Array.isArray(list) && typeof list === 'object') {
    const o = list as Record<string, unknown>;
    list = o.list ?? o.xatolar ?? o.items ?? o.errors ?? [];
  }
  if (!Array.isArray(list)) return [];
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
  const out: TezkorCheckItem[] = [];
  for (const x of list) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    const matn = str(o.matn, 400);
    if (!matn) continue;
    const d = str(o.daraja, 10).toLowerCase();
    out.push({
      daraja: d === 'red' || d === 'amber' ? d : 'info',
      tur: str(o.tur, 40),
      matn,
      tavsiya: str(o.tavsiya, 400),
    });
    if (out.length >= TEZKOR_CHECK_MAX_ITEMS) break;
  }
  return out;
}

/* ===== Tezkor 5.24: «✨ СИ варианти» — reja → tayyor blanka varianti (JSON obyekt) =====
   tezkor_ui.js aivPrompt tuzadi, javob {tashxis, dori[], olib_tashlandi[], tekshiruv[], izoh[]}; aivNorm uni brauzerda normallashtiradi.
   tier: 'fast' (Haiku darajasi) yoki 'smart' (ANTHROPIC_GORMONIK_VARIANT_MODEL yoki asosiy model). */
const TEZKOR_VARIANT_SYSTEM =
  'Сен Гормоник Плюс клиникаси дастурининг ёрдамчисисан. Жавобни ФАҚАТ битта яроқли JSON объект сифатида қайтар: ' +
  'изоҳ, markdown ёки ```json блоки ёзма. Сўровдаги JSON тузилишига аниқ амал қил.';
export type TezkorVariantTier = 'fast' | 'smart';
export async function runTezkorVariant(input: { prompt: string; maxTokens?: number; tier?: TezkorVariantTier; signal?: AbortSignal }): Promise<{ text: string; json: Record<string, unknown> }> {
  const maxTokens = Math.min(Math.max(input.maxTokens ?? 2200, 500), 4000);
  const tier: AiTier = input.tier === 'smart' ? 'default' : 'fast';
  const opts = { tier, json: true, signal: input.signal, maxTokens, system: TEZKOR_VARIANT_SYSTEM };
  const text = await callAnthropic([{ role: 'user', content: input.prompt }], opts);
  const pick = (t: string): Record<string, unknown> | null => {
    try {
      const j = extractJson(t);
      return j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  const first = pick(text);
  if (first) return { text, json: first };
  const fixed = await callAnthropic(
    [
      { role: 'user', content: input.prompt },
      { role: 'assistant', content: text.slice(0, 20_000) },
      { role: 'user', content: 'Жавобинг яроқли JSON объект эмас. Худди шу маълумотни фақат битта яроқли JSON объект сифатида қайта ёз.' },
    ],
    opts,
  );
  const second = pick(fixed);
  if (second) return { text: fixed, json: second };
  console.error('gormonik-tashxis tezkor-variant: JSON emas (uzunlik', text.length, '/', fixed.length, ')');
  throw new AiError('bad_json', 502, 'AI JSON қайтармади');
}

export async function runTezkorCheck(input: { prompt: string; maxTokens?: number; signal?: AbortSignal }): Promise<{ text: string; list: TezkorCheckItem[] }> {
  const maxTokens = Math.min(Math.max(input.maxTokens ?? TEZKOR_CHECK_MAX_TOKENS, 200), 2000);
  const opts = { tier: 'fast' as const, json: true, signal: input.signal, maxTokens, system: TEZKOR_CHECK_SYSTEM };
  const text = await callAnthropic([{ role: 'user', content: input.prompt }], opts);
  try {
    return { text, list: normalizeTezkorCheck(extractJson(text)) };
  } catch {
    // Massiv kesilib qolgan yoki matn qo‘shilgan — bir marta tuzatib berishni so‘raymiz.
    const fixed = await callAnthropic(
      [
        { role: 'user', content: input.prompt },
        { role: 'assistant', content: text.slice(0, 20_000) },
        { role: 'user', content: 'Жавобинг яроқли JSON массив эмас. Худди шу маълумотни фақат битта яроқли JSON массив сифатида қайта ёз.' },
      ],
      opts,
    );
    try {
      return { text: fixed, list: normalizeTezkorCheck(extractJson(fixed)) };
    } catch {
      console.error('gormonik-tashxis tezkor-check: JSON emas (uzunlik', text.length, '/', fixed.length, ')');
      throw new AiError('bad_json', 502, 'AI JSON қайтармади');
    }
  }
}
