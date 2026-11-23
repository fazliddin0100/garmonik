import { NextResponse, type NextRequest } from 'next/server';
import {
  BROWSER_IMPORT_KEYS as K,
  BROWSER_OBSOLETE_KEYS,
  isBrowserImportKey,
  TASHXIS_TPL_PREFIX,
  TASHXIS_USER_TPL_PREFIX,
} from '@/lib/browser-import/keys';
import { readClinicResourcePayload, upsertClinicResourcePayload } from '@/lib/db/clinic-json-resources';
import { readUserStore, writeUserStore } from '@/lib/db/user-store';
import { canAccessGormonikPlus } from '@/lib/gormonik-plus/access';
import { createInitialSeed } from '@/lib/gormonik-plus/storage';
import { getTextTemplates, setTextTemplates, type TextTemplates } from '@/lib/gormonik-tashxis/repository';
import { ensureTashxisSchema } from '@/lib/gormonik-tashxis/schema';
import { normalizeTemplate } from '@/lib/patients/examination-field-template-model';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { getUserStoreSession, type UserStoreSession } from '@/lib/user-store/server-session';

export const runtime = 'nodejs';

const MAX_TOTAL_BYTES = 20_000_000;

type Report = { done: string[]; kept: string[]; imported: number };

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/* ----------------------------- Ko'rik shablonlari ----------------------------- */
async function importExamTemplates(s: UserStoreSession, raw: string): Promise<number> {
  const local = parseJson(raw);
  const incoming = (Array.isArray(local) ? local : []).map(normalizeTemplate).filter((x) => x !== null);
  if (!incoming.length) return 0;
  const current = await readUserStore(s.clinicId, s.id, 'exam-field-templates');
  const list = (Array.isArray(current) ? current : []).map(normalizeTemplate).filter((x) => x !== null);
  const ids = new Set(list.map((t) => t.id));
  const add = incoming.filter((t) => !ids.has(t.id));
  if (add.length) await writeUserStore(s.clinicId, s.id, 'exam-field-templates', [...add, ...list]);
  return add.length;
}

/* ------------------------------- Gormonik Plus -------------------------------- */
/**
 * Bazadagi yozuvlar ustun: brauzerdagi nusxadan faqat bazada YO'Q yozuvlar qo'shiladi.
 * Namuna (demo) yozuvlar qo'shilmaydi — ular bazada o'chirilgan bo'lsa, qayta tirilmasin.
 */
async function importGormonikPlus(raw: string): Promise<number> {
  const local = parseJson(raw);
  if (!isObj(local)) return 0;
  const clinicId = await getDefaultClinicId();
  const db = await readClinicResourcePayload(clinicId, 'gormonik-plus');
  const base: Record<string, Record<string, unknown>> = isObj(db) ? (structuredClone(db) as Record<string, Record<string, unknown>>) : {};
  const seed = createInitialSeed() as unknown as Record<string, Record<string, unknown>>;
  let added = 0;
  for (const [col, recs] of Object.entries(local)) {
    if (!/^[a-z]{2,10}$/.test(col) || !isObj(recs)) continue;
    const target = isObj(base[col]) ? base[col] : (base[col] = {});
    const seedIds = new Set(Object.keys(isObj(seed[col]) ? seed[col] : {}));
    for (const [id, rec] of Object.entries(recs)) {
      if (id in target || seedIds.has(id) || rec === null || typeof rec !== 'object') continue;
      target[id] = rec;
      added++;
    }
  }
  if (added) await upsertClinicResourcePayload(clinicId, 'gormonik-plus', base);
  return added;
}

/* ------------------------------ Ташхис шаблонлари ----------------------------- */
function isTashxisDoctor(s: UserStoreSession): boolean {
  if (s.kind === 'staff') return s.role === 'doctor' || s.role === 'shifokor';
  return s.routeGroup === 'clinical';
}

/** Kalit → maydon nomi; boshqa foydalanuvchiga tegishli bo'lsa null. */
function tplFieldOf(key: string, s: UserStoreSession): string | null {
  if (key === K.tashxisComplaintTpl) return 'complaint';
  if (key.startsWith(TASHXIS_USER_TPL_PREFIX)) {
    const uid = s.id.replace(/[^A-Za-z0-9_-]/g, '');
    const rest = key.slice(TASHXIS_USER_TPL_PREFIX.length);
    return rest.startsWith(`${uid}_`) ? rest.slice(uid.length + 1) : null;
  }
  return key.slice(TASHXIS_TPL_PREFIX.length);
}

async function importTashxisTemplates(
  s: UserStoreSession,
  entries: [string, string][],
  report: Report,
): Promise<void> {
  if (!entries.length) return;
  if (!isTashxisDoctor(s)) {
    report.kept.push(...entries.map(([k]) => k));
    return;
  }
  await ensureTashxisSchema();
  const fields: TextTemplates = (await getTextTemplates(s.clinicId, s.id)) ?? {};
  let added = 0;
  for (const [key, raw] of entries) {
    const field = tplFieldOf(key, s);
    if (!field) {
      report.kept.push(key); // shu kompyuterdagi boshqa shifokorniki — u kirganda ko'chiriladi
      continue;
    }
    report.done.push(key);
    const list = parseJson(raw);
    if (!/^[a-z0-9_]{1,40}$/.test(field) || !Array.isArray(list)) continue;
    const cur = fields[field] ?? [];
    const ids = new Set(cur.map((t) => t.id));
    const add = list.filter((t) => isObj(t) && typeof t.text === 'string' && t.text.trim() && !ids.has(String(t.id)));
    if (add.length) {
      fields[field] = [...cur, ...(add as unknown as TextTemplates[string])];
      added += add.length;
    }
  }
  if (added) await setTextTemplates(s.clinicId, s.id, fields);
  report.imported += added;
}

/* ---------------------------------- Route ------------------------------------ */
/**
 * POST { entries: { [localStorageKalit]: qiymat } }
 * Javob: { done: [...] } — bazaga ko'chirilgan (yoki keraksiz) kalitlar, brauzer ularni o'chiradi;
 *        kept — huquq yetmagani uchun hozircha brauzerda qoldirilganlar.
 */
export async function POST(request: NextRequest) {
  if (await isRequestIpBlocked(request)) return blockedIpResponse();
  const session = await getUserStoreSession(request);
  if (!session) return NextResponse.json({ error: 'Avval tizimga kiring' }, { status: 401 });

  const text = await request.text();
  if (text.length > MAX_TOTAL_BYTES) return NextResponse.json({ error: 'Hajm juda katta' }, { status: 413 });
  const body = parseJson(text);
  if (!isObj(body) || !isObj(body.entries)) {
    return NextResponse.json({ error: 'So‘rov formati noto‘g‘ri' }, { status: 400 });
  }
  const entries = Object.entries(body.entries).filter(
    (e): e is [string, string] => typeof e[1] === 'string' && isBrowserImportKey(e[0]),
  );
  const get = (k: string) => entries.find(([key]) => key === k)?.[1];
  const report: Report = { done: [], kept: [], imported: 0 };
  const s = session;

  try {
    for (const k of BROWSER_OBSOLETE_KEYS) if (get(k) !== undefined) report.done.push(k);

    const exam = get(K.examTemplates);
    if (exam !== undefined) {
      report.imported += await importExamTemplates(s, exam);
      report.done.push(K.examTemplates);
    }

    const gp = get(K.gormonikPlusStore);
    if (gp !== undefined) {
      if (canAccessGormonikPlus(s)) {
        report.imported += await importGormonikPlus(gp);
        report.done.push(K.gormonikPlusStore);
      } else {
        report.kept.push(K.gormonikPlusStore);
      }
    }

    const gpName = get(K.gormonikPlusUser);
    const gpRole = get(K.gormonikPlusRole);
    if (gpName !== undefined || gpRole !== undefined) {
      const cur = await readUserStore(s.clinicId, s.id, 'gormonik-plus-user');
      if (!cur) {
        await writeUserStore(s.clinicId, s.id, 'gormonik-plus-user', {
          name: (gpName ?? '').slice(0, 120),
          role: (gpRole ?? '').slice(0, 40),
        });
        report.imported++;
      }
      if (gpName !== undefined) report.done.push(K.gormonikPlusUser);
      if (gpRole !== undefined) report.done.push(K.gormonikPlusRole);
    }

    const prefKeys: [string, string][] = [
      [K.tashxisDoctor, 'doctor'],
      [K.tashxisBranch, 'branch'],
      [K.tashxisClSeen, 'clSeen'],
    ];
    const prefIncoming = prefKeys.filter(([k]) => get(k) !== undefined);
    if (prefIncoming.length) {
      const cur = await readUserStore(s.clinicId, s.id, 'tashxis-prefs');
      const prefs: Record<string, unknown> = isObj(cur) ? { ...cur } : {};
      let changed = false;
      for (const [k, name] of prefIncoming) {
        const v = (get(k) ?? '').trim().slice(0, 200);
        if (v && !prefs[name]) {
          prefs[name] = v;
          changed = true;
        }
        report.done.push(k);
      }
      if (changed) {
        await writeUserStore(s.clinicId, s.id, 'tashxis-prefs', prefs);
        report.imported++;
      }
    }

    const draft = get(K.tashxisCardDraft);
    if (draft !== undefined) {
      const d = parseJson(draft);
      const cur = await readUserStore(s.clinicId, s.id, 'tashxis-card-draft');
      if (isObj(d) && isObj(d.snap) && !cur && draft.length <= 3_000_000) {
        await writeUserStore(s.clinicId, s.id, 'tashxis-card-draft', d);
        report.imported++;
      }
      report.done.push(K.tashxisCardDraft);
    }

    const tpl = entries.filter(
      ([k]) =>
        k === K.tashxisComplaintTpl ||
        (k.startsWith(TASHXIS_TPL_PREFIX) && !(BROWSER_OBSOLETE_KEYS as readonly string[]).includes(k)),
    );
    await importTashxisTemplates(s, tpl, report);
  } catch (e) {
    console.error('browser-import', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Bazaga ko‘chirib bo‘lmadi', ...report }, { status: 500 });
  }

  return NextResponse.json({ ok: true, ...report });
}
