import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { cashierDayFacts, doctorDayFacts } from '@/lib/daily-reports/repository';
import { getTelegramFileUrl } from '@/lib/telegram/bot';
import { getSubmissionForCheck, saveSubmissionCheck, type SubmissionCheck } from '@/lib/telegram/store';

/**
 * Xodim topshiriq javobini (matn yoki Word/PDF/Excel/rasm) Claude orqali o‘qiydi va
 * uni tizimdagi haqiqiy kunlik ma’lumot bilan solishtiradi. Natija telegram_submission_checks ga saqlanadi.
 *
 * .env:
 *  - ANTHROPIC_API_KEY (majburiy)
 *  - ANTHROPIC_CHECK_MODEL (ixtiyoriy, standart: claude-sonnet-5-5)
 *  - ANTHROPIC_BASE_URL (ixtiyoriy)
 */

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const TZ = 'Asia/Tashkent';

type Verdict = SubmissionCheck['verdict'];
type Severity = SubmissionCheck['issues'][number]['severity'];

export class CheckError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) throw new CheckError(503, 'AI tekshiruv sozlanmagan: serverda ANTHROPIC_API_KEY kerak.');
  if (!client) {
    client = new Anthropic({
      apiKey,
      baseURL: process.env.ANTHROPIC_BASE_URL?.trim() || undefined,
      timeout: 120_000,
      maxRetries: 1,
    });
  }
  return client;
}

async function downloadFile(fileId: string): Promise<Buffer> {
  const url = await getTelegramFileUrl(fileId);
  if (!url) throw new CheckError(404, 'Fayl Telegram’da topilmadi');
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new CheckError(502, 'Faylni yuklab bo‘lmadi');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_FILE_BYTES) throw new CheckError(413, 'Fayl 20 MB dan katta');
  return buf;
}

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'document'; source: { type: 'base64'; media_type: 'application/pdf'; data: string } }
  | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string } };

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;

/** Javobdagi faylni Claude uchun tayyorlaydi: PDF/rasm — to‘g‘ridan-to‘g‘ri, Word/Excel/matn — matn sifatida. */
async function submissionContent(sub: { kind: string; body: string; fileId: string | null; fileName: string; mimeType: string }): Promise<ContentBlock[]> {
  const blocks: ContentBlock[] = [];
  const header = sub.body ? `Xodim matni:\n${sub.body}` : 'Xodim matn yubormagan (faqat fayl).';
  blocks.push({ type: 'text', text: header });
  if (!sub.fileId) return blocks;

  const name = sub.fileName.toLowerCase();
  const mime = sub.mimeType.toLowerCase();
  const buf = await downloadFile(sub.fileId);

  if (sub.kind === 'photo' || (IMAGE_TYPES as readonly string[]).includes(mime)) {
    const media = (IMAGE_TYPES as readonly string[]).includes(mime) ? mime : 'image/jpeg';
    blocks.push({ type: 'image', source: { type: 'base64', media_type: media as 'image/jpeg', data: buf.toString('base64') } });
    return blocks;
  }
  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    blocks.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: buf.toString('base64') } });
    return blocks;
  }
  let text = '';
  if (name.endsWith('.docx')) {
    text = (await mammoth.extractRawText({ buffer: buf })).value;
  } else if (/\.(xlsx|xls|csv)$/.test(name) || mime.includes('spreadsheet') || mime === 'text/csv') {
    const wb = XLSX.read(buf, { type: 'buffer' });
    text = wb.SheetNames.map((n) => `[${n}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[n])}`).join('\n\n');
  } else if (name.endsWith('.txt') || mime.startsWith('text/')) {
    text = buf.toString('utf8');
  } else {
    text = `(Bu fayl turi hozircha o‘qilmaydi: ${sub.fileName || mime})`;
  }
  blocks.push({ type: 'text', text: `Fayl (${sub.fileName || 'fayl'}) mazmuni:\n${text.slice(0, 60_000)}` });
  return blocks;
}

const dateInTz = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));

const SYSTEM = [
  'Sen klinika nazorat tizimining tekshiruvchisisan. Xodim topshiriq javobini (matn yoki fayl) tizimdagi',
  'HAQIQIY kunlik ma’lumot bilan solishtirasan. Faqat berilgan ma’lumotga tayaning, hech narsa o‘ylab topma.',
  'Javobni FAQAT bitta JSON obyekt sifatida qaytar, boshqa matn yozma:',
  '{"verdict":"mos"|"farq"|"noaniq","summary":"qisqa xulosa","issues":[{"severity":"high"|"medium"|"low","title":"qisqa sarlavha","detail":"aniq farq: xodim nima yozdi, tizimda nima bor"}]}',
  'Qoidalar:',
  '- verdict="mos" faqat xodim yozgan barcha raqam va faktlar tizim bilan mos kelsa. Bitta ham farq bo‘lsa "farq".',
  '- Yozilgan raqamlarni tizim raqamlari bilan aniq solishtir (sonlar, summalar, bemor ismlari, tashxislar, vaqtlar).',
  '- Pul summalarida 1000 so‘mgacha yaxlitlash farqi xato emas.',
  '- Xodim yozmagan, lekin tizimda bo‘lgan muhim narsa ham xato hisoblanadi (masalan, qabul yoki kirim yozilmagan).',
  '- Tizimda bor, xodim ko‘rsatmagan tashxis yoki ogohlantirish — high yoki medium.',
  '- Qizil ogohlantirish (red) xodim e’tiborsiz qoldirgan bo‘lsa — high.',
  '- Hamma narsa mos bo‘lsa verdict="mos" va issues bo‘sh massiv.',
  '- Ma’lumot yetarli bo‘lmasa yoki fayl o‘qilmasa verdict="noaniq" va buni issue sifatida yoz.',
  '- Barcha matnlar o‘zbek tilida (lotin) yozilsin. Issues eng muhimidan kamiga tartiblansin.',
].join('\n');

function factsText(date: string, doctorName: string, days: Awaited<ReturnType<typeof doctorDayFacts>>): string {
  const visits = days.flatMap((d) => d.list.map((v) => ({
    bemor: v.patient, karta: v.cardNo, vaqt: v.at, tur: v.kind === 'first' ? 'birinchi' : 'qayta',
    tashxis: v.dx, qizil: v.red, sariq: v.yellow, nazoratchi_tomonidan_chiqarilmagan: v.guard, holat: v.status,
  })));
  const totals = days.reduce((a, d) => ({
    qabul: a.qabul + d.visits, bemor: a.bemor + d.patients, tasdiqlangan: a.tasdiqlangan + d.approved,
    tasdiqlanmagan: a.tasdiqlanmagan + d.open, qizil: a.qizil + d.red, sariq: a.sariq + d.yellow,
  }), { qabul: 0, bemor: 0, tasdiqlangan: 0, tasdiqlanmagan: 0, qizil: 0, sariq: 0 });
  return [
    `TIZIM MA’LUMOTI (sana: ${date}, shifokor: ${doctorName || 'noma’lum'}):`,
    JSON.stringify({ jami: totals, qabullar: visits }, null, 2),
    visits.length === 0 ? 'Diqqat: tizimda shu kunda bu shifokorning qabuli yozilmagan.' : '',
  ].filter(Boolean).join('\n');
}

function cashierFactsText(date: string, userName: string, f: { income: number; incomeCount: number; expense: number; expenseCount: number }): string {
  return [
    `TIZIM MA’LUMOTI (sana: ${date}, kassir: ${userName || 'noma’lum'}):`,
    JSON.stringify({
      tushum_jami_som: Math.round(f.income),
      tushum_tolovlar_soni: f.incomeCount,
      rasxod_jami_som: Math.round(f.expense),
      rasxod_yozuvlari_soni: f.expenseCount,
    }, null, 2),
  ].join('\n');
}

function parseResult(raw: string): { verdict: Verdict; summary: string; issues: SubmissionCheck['issues'] } {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  const fallback = { verdict: 'noaniq' as Verdict, summary: 'AI javobini o‘qib bo‘lmadi', issues: [] };
  if (start < 0 || end <= start) return fallback;
  try {
    const j = JSON.parse(raw.slice(start, end + 1)) as Partial<{ verdict: string; summary: string; issues: unknown[] }>;
    const verdict: Verdict = j.verdict === 'mos' || j.verdict === 'farq' ? j.verdict : 'noaniq';
    const sev: Record<string, number> = { high: 0, medium: 1, low: 2 };
    const issues = (Array.isArray(j.issues) ? j.issues : [])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x.title === 'string')
      .map((x) => ({
        severity: (x.severity === 'high' || x.severity === 'medium' || x.severity === 'low' ? x.severity : 'medium') as Severity,
        title: String(x.title).slice(0, 200),
        detail: typeof x.detail === 'string' ? x.detail.slice(0, 1000) : '',
      }))
      .sort((a, b) => sev[a.severity] - sev[b.severity]);
    return { verdict, summary: typeof j.summary === 'string' ? j.summary.slice(0, 1000) : '', issues };
  } catch {
    return fallback;
  }
}

/** Topshiriq javobini tekshiradi va natijani saqlaydi. */
export async function runSubmissionCheck(submissionId: number, checkedBy: string) {
  const sub = await getSubmissionForCheck(submissionId);
  if (!sub) throw new CheckError(404, 'Javob topilmadi');
  const date = dateInTz(sub.createdAt);

  const stop = async (summary: string, title: string, detail: string) => {
    const result = { verdict: 'noaniq' as Verdict, summary, issues: [{ severity: 'medium' as Severity, title, detail }] };
    await saveSubmissionCheck({ submissionId, checkedBy, ...result, facts: {}, model: '' });
    return { ...result, date };
  };

  // Tizim ma’lumoti yo‘q bo‘lsa ham fayl/matn o‘qiladi va mazmuni AI ga beriladi; natija faqat «noaniq» bo‘ladi.
  let facts: string | null = null;
  let missing = '';
  if (!sub.link) {
    missing = 'Xodim klinika tizimiga ulanmagan (klinika hisobi yo‘q).';
  } else if (sub.link.category === 'doctor') {
    if (!sub.link.clinicId) {
      missing = 'Shifokor klinika ID si bilan ulanmagan (qayta ulash kerak).';
    } else {
      const days = await doctorDayFacts(sub.link.clinicId, sub.link.userId, sub.link.branchDb, date);
      facts = factsText(date, sub.link.userName, days);
    }
  } else if (sub.link.category === 'cashier') {
    const f = await cashierDayFacts(sub.link.branchDb, sub.link.userId, date);
    facts = cashierFactsText(date, sub.link.userName, f);
  } else {
    missing = 'Bu rol uchun tizimda solishtiriladigan kunlik ma’lumot yo‘q.';
  }

  const content = await submissionContent(sub);
  content.push({
    type: 'text',
    text: facts
      ? `${facts}\n\nYuqoridagi xodim javobini tizim ma’lumoti bilan solishtir va faqat JSON qaytar.`
      : `TIZIM MA’LUMOTI YO‘Q: ${missing}\nXodim javobini (fayl yoki matn) o‘qi va mazmunini qisqa o‘zbekcha xulosa qil. ` +
        `Solishtirish mumkin emas, shuning uchun verdict="noaniq" bo‘lsin. Issues ichida fayl/matn mazmunini (sanalar, summalar, bemorlar, asosiy raqamlar) yoz, severity="low".`,
  });

  const model = process.env.ANTHROPIC_CHECK_MODEL?.trim() || 'claude-sonnet-5-5';
  const msg = await anthropic().messages.create({
    model,
    max_tokens: 4000,
    system: SYSTEM,
    messages: [{ role: 'user', content: content as never }],
  });
  const raw = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  const parsed = parseResult(raw);
  const result = facts ? parsed : { ...parsed, verdict: 'noaniq' as Verdict };
  if (!facts) {
    result.issues = [{ severity: 'medium' as Severity, title: 'Tizim bilan solishtirilmadi', detail: missing }, ...result.issues];
  }

  await saveSubmissionCheck({
    submissionId, checkedBy, verdict: result.verdict, summary: result.summary, issues: result.issues,
    facts: { date, category: sub.link?.category ?? null, compared: Boolean(facts) }, model,
  });
  return { ...result, date };
}
