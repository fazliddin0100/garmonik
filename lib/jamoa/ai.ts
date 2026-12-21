import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

/**
 * Жамоа ёрдамчиси (ТЗ, 6-бўлим): Claude API, tool-use орқали JSON, zod текшируви.
 * Калит бўлмаса ёки хато бўлса — null; чақирувчи fallback матн ишлатади.
 * Бемор маълумоти юборилмайди; телефон/паспорт/карта рақамлари redact() билан яширилади.
 * Логга модель матни ёзилмайди — фақат метамаълумот.
 */
const MODEL = () => process.env.ANTHROPIC_JAMOA_MODEL?.trim() || process.env.ANTHROPIC_GORMONIK_FAST_MODEL?.trim() || 'claude-sonnet-5-5';

let client: Anthropic | null | undefined;
function getClient(): Anthropic | null {
  if (client !== undefined) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  client = apiKey ? new Anthropic({ apiKey, baseURL: process.env.ANTHROPIC_BASE_URL?.trim() || undefined, timeout: 60_000, maxRetries: 1 }) : null;
  return client;
}
export const aiEnabled = (): boolean => !!process.env.ANTHROPIC_API_KEY?.trim();

export function redact(text: string): string {
  return text
    .replace(/\+?998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g, '[телефон]')
    .replace(/\b[A-Z]{2}\s?\d{7}\b/g, '[ҳужжат]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[карта]');
}

async function askJson<T>(opts: {
  system: string; facts: unknown; schema: z.ZodType<T>; image?: { mediaType: 'image/jpeg' | 'image/png'; base64: string }; maxTokens?: number; name: string;
}): Promise<T | null> {
  const c = getClient();
  if (!c) return null;
  try {
    const content: Anthropic.ContentBlockParam[] = [];
    if (opts.image) content.push({ type: 'image', source: { type: 'base64', media_type: opts.image.mediaType, data: opts.image.base64 } });
    content.push({ type: 'text', text: 'Фактлар (JSON):\n' + redact(JSON.stringify(opts.facts)) });
    const inputSchema = z.toJSONSchema(opts.schema) as Anthropic.Tool.InputSchema;
    const started = Date.now();
    const res = await c.messages.create({
      model: MODEL(),
      max_tokens: opts.maxTokens ?? 1500,
      system: opts.system,
      tools: [{ name: 'answer', description: 'Жавобни шу ерга қайтар', input_schema: inputSchema }],
      tool_choice: { type: 'tool', name: 'answer' },
      messages: [{ role: 'user', content }],
    });
    const block = res.content.find((b) => b.type === 'tool_use');
    console.info(`jamoa ai ${opts.name}: ${Date.now() - started}ms in=${res.usage.input_tokens} out=${res.usage.output_tokens}`);
    if (!block || block.type !== 'tool_use') return null;
    const parsed = opts.schema.safeParse(block.input);
    return parsed.success ? parsed.data : null;
  } catch (e) {
    console.warn('jamoa ai:', opts.name, (e as Error).message);
    return null;
  }
}

/* ---------------- промптлар ---------------- */
export const COMMON_RULES = `Сен Gormonik Plus клиникаси (Бухоро ва Тошкент филиаллари) бош шифокори (директори)нинг бошқарув ёрдамчисисан.
Қатъий қоидалар:
1. Фақат берилган фактларга таян. Рақам, исм, сабаб ўйлаб топма. Билмасанг — ёзма.
2. Ўзбек тилида, кирилл алифбосида ёз. Қисқа: масала — бир жумла, фикр — бир жумла. Markdown ишлатма.
3. Премия, жазо, ишдан бўшатиш ҳақида ўзинг қарор қилма — фақат тавсия бер; якуний қарор директорники.
4. Сабаб ташқи бўлса (свет, уста, жиҳоз, реактив, дори тугаши) — ходимни айблама, шароитни тузатишни таклиф қил.
5. Бемор исми, ташхиси, телефон рақами каби шахсий маълумотни ҳеч қачон такрорлама.
6. Жавобни фақат кўрсатилган асбоб (tool) орқали, схемага мос JSON билан қайтар.`;

const PARSE_REPORT = `${COMMON_RULES}

Вазифа: ходимнинг эркин ҳисоботини (матн ёки сурат) шу кунги вазифалари рўйхатига тақсимла.
- Ҳар бир вазифа учун фақат матнда аниқ айтилганини белгила (DONE / PARTIAL / NOT_DONE). Айтилмаган вазифани қайтарма.
- Рақам бўлса value га ёз (масалан "12" ёки "18,4 млн").
- Сабаб ёки изоҳ бўлса comment га ёз.
- «муаммо», «тугаяпти», «бузилди», «келмади» каби гаплар → problems.
- Вақт ёки кун билан берилган ваъда («эртага 10:00 да», «16:00 гача») → promises (бугунги сана ва ҳафта кунини ҳисобга ол).
- Ишончинг паст бўлса confidence="low" ва clarifyQuestion да битта аниқлаштирувчи савол ёз.`;

const BRANCH_VERDICT = `${COMMON_RULES}

Вазифа: директорнинг «қарорлар навбати» учун ҳар бир очиқ масалага матн ёз.
- what: «Чарос: выпискани 13:00 да ёпиши керак эди — ҳали жавоб йўқ. Бу ҳафта 3-марта.» каби бир жумла.
- advice: энг тўғри битта амал ва нега (бир жумла).
- action: DELEGATE_MANAGER (ходимнинг раҳбарига), DELEGATE_FINANCE (пул/таъминот — молия раҳбарига), REMIND (оддий эслатма), CALL_TALK (такрорланаётган муаммо — суҳбат), SELF (фақат директор ҳал қила олади).
- actionLabel: тугма матни, 2–3 сўз («Азизовага топшир», «Самандарга топшир», «Эслатма юбор», «Суҳбатга чақир»).
- branchLine: филиал ҳақида бир жумла. Масала йўқ бўлса: «<филиал> ўз ҳолида яхши кетяпти — аралашманг.»`;

const DAILY_SUMMARY = `${COMMON_RULES}

Вазифа: кун якуни бўйича директорга 1500 белгидан қисқа матн ёз. Тузилма:
Бухоро — <2–3 сўзли баҳо>. <энг муҳим 1–3 жумла>
Тошкент — <2–3 сўзли баҳо>. <энг муҳим 1–3 жумла>
Фикрим: <эртага нимага эътибор бериш керак — бир жумла>
Яхши ишлаганларни ҳам бир жумлада номла.`;

const WEEKLY_SUMMARY = `${COMMON_RULES}

Вазифа: ҳафта якуни. Тузилма: энг яхши 3 киши (фоизи билан); премияга тавсия (тизим тавсияси бўлса); суҳбат ёки назорат керак бўлганлар (асосий сабаб билан); такрорланаётган муаммолар. Охирида: «Бу тавсиялар, қарор сизники.»`;

const PERSON_NOTE = `${COMMON_RULES}

Вазифа: бир ходим ҳақида 2–3 жумлали кузатув (note): умумий баҳо (30 кунлик ўртача фоиз), такрорланган муаммо ва унинг сабаби (изоҳлардан), тавсия.
suggestions: директор ҳозир шу одамдан сўраши мумкин бўлган 3 та энг фойдали савол ёки топшириқ (айни ҳозирги муаммоларга мос).`;

const PARSE_COMMAND = `${COMMON_RULES}

Вазифа: директор ёки раҳбарнинг оддий тилдаги буйруғини тузилмага айлантир.
- employeeId: ходимлар рўйхатидан исм (ўзбекча қўшимчалар билан: -га, -дан, -нинг) бўйича топ. Иккита ходим мос келса ёки топилмаса — null.
- kind: «сўра», «нечта», «борми», савол белгиси → question; «қилсин», «айт ... тузаттирсин», «юборсин» → task.
- text: ходимга кетадиган матн, «айт» сўзисиз, ходимга мурожаат шаклида.
- dueDate/dueTime: «бугун», «эртага», «эртагача», «3 кунда», «жумагача», «соат 4 гача» — бугунги сана ва ҳафта кунидан ҳисобла. Кўрсатилмаса task учун эртага 17:00.
- critical: «муҳим», «шошилинч», «тезда» бўлса true.
- personal: директорнинг шахсий иши (чипта, оила, шахсий учрашув) бўлса true.`;

const ONE_ON_ONE = `${COMMON_RULES}

Вазифа: директор ва раҳбарнинг ойлик 20 дақиқалик суҳбати учун 5–7 бандли режа. Аввал ютуқлар, кейин KPI натижаси, такрорланган муаммолар, раҳбарнинг ўзи сўраган нарсалар, келаси ой учун 1–2 мақсад.`;

/* ---------------- схемалар ---------------- */
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hm = z.string().regex(/^\d{2}:\d{2}$/);

export const ParsedReport = z.object({
  tasks: z.array(z.object({
    taskId: z.string(),
    status: z.enum(['DONE', 'PARTIAL', 'NOT_DONE']),
    value: z.string().max(60).nullable(),
    comment: z.string().max(300).nullable(),
  })),
  problems: z.array(z.string().max(300)).max(5),
  promises: z.array(z.object({ text: z.string().max(200), dueDate: date, dueTime: hm.nullable() })).max(5),
  confidence: z.enum(['high', 'low']),
  clarifyQuestion: z.string().max(200).nullable(),
});
export type ParsedReport = z.infer<typeof ParsedReport>;

export const VerdictItems = z.object({
  items: z.array(z.object({
    issueId: z.string(),
    what: z.string().max(220),
    advice: z.string().max(180),
    action: z.enum(['DELEGATE_MANAGER', 'DELEGATE_FINANCE', 'REMIND', 'CALL_TALK', 'SELF']),
    actionLabel: z.string().max(40),
  })),
  branchLine: z.string().max(200),
});
export type VerdictItems = z.infer<typeof VerdictItems>;

const SummaryText = z.object({ text: z.string().max(1500) });

export const PersonNote = z.object({
  note: z.string().max(450),
  suggestions: z.array(z.object({ kind: z.enum(['question', 'task']), text: z.string().max(160) })).max(3),
});
export type PersonNote = z.infer<typeof PersonNote>;

export const ParsedCommand = z.object({
  employeeId: z.string().nullable(),
  kind: z.enum(['question', 'task']),
  text: z.string().max(400),
  dueDate: date.nullable(),
  dueTime: hm.nullable(),
  critical: z.boolean(),
  personal: z.boolean(),
});
export type ParsedCommand = z.infer<typeof ParsedCommand>;

const Agenda = z.object({ points: z.array(z.string().max(200)).min(3).max(7) });

/* ---------------- функциялар ---------------- */
export const aiParseReport = (facts: unknown, image?: { mediaType: 'image/jpeg' | 'image/png'; base64: string }) =>
  askJson({ system: PARSE_REPORT, facts, schema: ParsedReport, image, name: 'parseReport' });
export const aiBranchVerdict = (facts: unknown) => askJson({ system: BRANCH_VERDICT, facts, schema: VerdictItems, name: 'verdict' });
export const aiDailySummary = async (facts: unknown) => (await askJson({ system: DAILY_SUMMARY, facts, schema: SummaryText, name: 'daily' }))?.text ?? null;
export const aiWeeklySummary = async (facts: unknown) => (await askJson({ system: WEEKLY_SUMMARY, facts, schema: SummaryText, name: 'weekly' }))?.text ?? null;
export const aiPersonNote = (facts: unknown) => askJson({ system: PERSON_NOTE, facts, schema: PersonNote, name: 'personNote' });
export const aiParseCommand = (facts: unknown) => askJson({ system: PARSE_COMMAND, facts, schema: ParsedCommand, name: 'parseCommand' });
export const aiOneOnOne = async (facts: unknown) => (await askJson({ system: ONE_ON_ONE, facts, schema: Agenda, name: 'oneOnOne' }))?.points ?? null;
