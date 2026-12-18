import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import {
  getSetting,
  setSetting,
  SETTING_KEYS,
  SHARED_WRITE_KEYS,
  type TashxisSettingKey,
} from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ key: string }> };
const isKey = (k: string): k is TashxisSettingKey => (SETTING_KEYS as readonly string[]).includes(k);
const MAX_BYTES: Record<TashxisSettingKey, number> = {
  videos: 20_000,
  protocols: 200_000,
  branding: 3_000_000, // Buxoro blanka shapkasi (JPEG data URL)
  stationary: 2_000, // «Стационар» протоколлари тасдиғи: {approved, by, at}
  st_drugs: 400_000, // стационар дорилар базаси: {items:[…]}
  kurs_shablon: 800_000, // курс шаблонлари: {items:[…]}
  fizio_apparat: 100_000, // физиотерапия аппаратлари: {items:[…]}
  fizio_band: 300_000, // аппарат банд вақтлари: {items:[{sana,vaqt,apparat,bemor_id}]}
  st_taklif: 100_000, // таклиф қилинган дорилар: {items:[{dori,n,last}]}
  lab_norms: 4_000, // Тезкор 5.15: лаборатория нормалари {alp:[null,'306'], ft4:['10','22'], …}
  tezkor_opts: 500, // Тезкор 5.16: {dx_raqam: boolean}; 5.19.2: {ai_tekshiruv: boolean}
};

/** Тезкор умумий танловлари: фақат маълум калитлар, қиймати boolean. */
const OPT_KEYS = ['dx_raqam', 'ai_tekshiruv'];
function cleanOpts(body: Record<string, unknown>): Record<string, boolean> | string {
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(body)) {
    if (!OPT_KEYS.includes(k)) return `Номаълум танлов: ${k}`;
    if (typeof v !== 'boolean') return `Танлов true/false бўлиши керак: ${k}`;
    out[k] = v;
  }
  return out;
}

/** Тезкор нормалари: фақат маълум калитлар, ҳар бири [пастки, юқори] — манфий бўлмаган сон ёки null; пастки ≤ юқори. */
const NORM_KEYS = ['alp', 'lh', 'fsh', 'ft4', 'ft3', 'calc_f', 'calc_m', 'tsh', 'testo', 'prl_f', 'prl_m'];
function cleanNorms(body: Record<string, unknown>): Record<string, [string | null, string | null]> | string {
  const out: Record<string, [string | null, string | null]> = {};
  for (const [k, v] of Object.entries(body)) {
    if (!NORM_KEYS.includes(k)) return `Номаълум норма: ${k}`;
    if (!Array.isArray(v) || v.length !== 2) return `Норма нотўғри: ${k}`;
    const pair = v.map((x) => {
      if (x == null || x === '') return null;
      const s = String(x).replace(',', '.').trim();
      return /^\d{1,6}(\.\d{1,4})?$/.test(s) ? s : undefined;
    });
    if (pair.some((x) => x === undefined)) return `Норма рақам эмас: ${k}`;
    const [lo, hi] = pair as (string | null)[];
    if (lo != null && hi != null && Number(lo) > Number(hi)) return `Пастки чегара юқорисидан катта: ${k}`;
    if (lo != null || hi != null) out[k] = [lo, hi];
  }
  return out;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const data = await getSetting(ctx.clinicId, key);
    return NextResponse.json({ exists: data !== null, data });
  });
}

/** Sozlamalarni faqat muharrir (bosh shifokor) yozadi; fizio_band va st_taklif — har bir shifokor (umumiy jadval/hisob). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    if (JSON.stringify(body).length > MAX_BYTES[key]) {
      return NextResponse.json({ error: 'Ҳажм жуда катта' }, { status: 413 });
    }
    let data: Record<string, unknown> = body;
    if (key === 'lab_norms') {
      const n = cleanNorms(body);
      if (typeof n === 'string') return NextResponse.json({ error: n }, { status: 400 });
      data = n;
    }
    if (key === 'tezkor_opts') {
      const o = cleanOpts(body);
      if (typeof o === 'string') return NextResponse.json({ error: o }, { status: 400 });
      data = o;
    }
    await setSetting(ctx.clinicId, ctx.userId, key, data);
    return NextResponse.json({ ok: true });
  }, { editorOnly: !SHARED_WRITE_KEYS.includes(key) });
}
