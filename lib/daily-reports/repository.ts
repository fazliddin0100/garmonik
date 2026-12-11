import 'server-only';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import { query } from '@/lib/db/query';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { databaseUrlWithName } from '@/lib/db/database-url';
import { runWithDatabase } from '@/lib/db/request-context';
import { listClinicBranches } from '@/lib/filials/branches';
import { doctorActivity } from '@/lib/gormonik-tashxis/doctor-activity';
import { prisma } from '@/lib/kassa/prisma';
import { STAFF_ROLE_LABELS, isStaffRole } from '@/lib/staff-portal/types';
import { ensureDailyReportsSchema } from './schema';
import type {
  CashierSystemDay, ChiefDailyReports, ChiefMissingRow, ChiefReportRow, DailyReportCategory,
  DailyReportPayload, DoctorSystemDay, MyDailyReport, SystemDay,
} from './types';

const TZ = 'Asia/Tashkent';
const MAIN_BRANCH = () => (process.env.NEXT_PUBLIC_CLINIC_BRANCH || '').trim() || 'Toshkent';

export class DailyReportError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Toshkent vaqti bo'yicha bugungi sana (YYYY-MM-DD). */
export function todayInClinic(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function isIsoDate(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

type Identity = {
  accountKind: 'staff' | 'admin' | 'kassa';
  userId: string;
  userName: string;
  role: string;
  roleLabel: string;
  category: DailyReportCategory;
  clinicId: string | null;
  branchDb: string;
};

/** Sessiyadan hisobot egasini aniqlaydi (har qanday rol). */
export function identityOf(s: VerifiedSession): Identity {
  if (s.kind === 'staff') {
    return {
      accountKind: 'staff', userId: s.id, userName: s.fullName, role: s.role,
      roleLabel: STAFF_ROLE_LABELS[s.role] ?? s.role,
      category: s.role === 'doctor' || s.role === 'shifokor' ? 'doctor' : 'general',
      clinicId: s.clinicId, branchDb: s.databaseName ?? '',
    };
  }
  if (s.kind === 'admin') {
    return {
      accountKind: 'admin', userId: s.id, userName: s.displayName || s.login, role: s.routeGroup,
      roleLabel: s.roleLabel || s.routeGroup,
      category: s.routeGroup === 'clinical' ? 'doctor' : s.routeGroup === 'kassa' ? 'cashier' : 'general',
      clinicId: s.clinicId, branchDb: s.databaseName ?? '',
    };
  }
  return {
    accountKind: 'kassa', userId: s.id, userName: s.fullName || s.login, role: s.role,
    roleLabel: s.role === 'ADMIN' ? 'Kassa admini' : 'Kassir',
    category: 'cashier', clinicId: null, branchDb: s.databaseName ?? '',
  };
}

const onMain = <T,>(fn: () => Promise<T>) => runWithDatabase(getMainDatabaseUrl(), async () => {
  await ensureDailyReportsSchema();
  return fn();
});

export const dbUrlFor = (branchDb: string) => (branchDb ? databaseUrlWithName(getMainDatabaseUrl(), branchDb) : getMainDatabaseUrl());

const txt = (v: unknown, max = 4000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[\s,]/g, ''));
  return Number.isFinite(n) && n >= 0 && n < 1e13 ? Math.round(n * 100) / 100 : null;
};

/** Faqat ruxsat etilgan maydonlarni oladi. */
export function cleanPayload(raw: unknown): DailyReportPayload {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    done: txt(b.done), problems: txt(b.problems), achievements: txt(b.achievements), note: txt(b.note, 2000),
    diagnoses: txt(b.diagnoses), patients: num(b.patients), income: num(b.income), expense: num(b.expense),
    cashLeft: num(b.cashLeft), count: num(b.count),
  };
}

type Row = {
  id: string; report_date: string; account_kind: 'staff' | 'admin' | 'kassa'; user_id: string; user_name: string;
  role: string; role_label: string; category: DailyReportCategory; clinic_id: string | null; branch_db: string;
  payload: DailyReportPayload; submitted_at: Date; updated_at: Date;
};

export async function getMyReport(s: VerifiedSession, date: string): Promise<MyDailyReport> {
  const id = identityOf(s);
  const r = await onMain(() => query<Row>(
    `select *, report_date::text as report_date from public.daily_work_reports
      where account_kind = $1 and branch_db = $2 and user_id = $3 and report_date = $4::date`,
    [id.accountKind, id.branchDb, id.userId, date],
  ));
  const row = r.rows[0];
  return {
    date, category: id.category, userName: id.userName, roleLabel: id.roleLabel,
    payload: row?.payload ?? null,
    submittedAt: row ? row.submitted_at.toISOString() : null,
    updatedAt: row ? row.updated_at.toISOString() : null,
  };
}

/** Bugungi hisobotni yozadi yoki yangilaydi (bir kunda bitta hisobot). */
export async function saveMyReport(s: VerifiedSession, payloadRaw: unknown): Promise<MyDailyReport> {
  const id = identityOf(s);
  const date = todayInClinic();
  const payload = cleanPayload(payloadRaw);
  const hasText = [payload.done, payload.problems, payload.achievements, payload.diagnoses].some((x) => x);
  if (!hasText) throw new DailyReportError(400, 'Hisobotda kamida «Bajarilgan ishlar» yozilishi kerak');
  await onMain(() => query(
    `insert into public.daily_work_reports
       (report_date, account_kind, user_id, user_name, role, role_label, category, clinic_id, branch_db, payload)
     values ($1::date, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
     on conflict (account_kind, branch_db, user_id, report_date) do update set
       user_name = excluded.user_name, role = excluded.role, role_label = excluded.role_label,
       category = excluded.category, clinic_id = excluded.clinic_id, payload = excluded.payload, updated_at = now()`,
    [date, id.accountKind, id.userId, id.userName, id.role, id.roleLabel, id.category, id.clinicId, id.branchDb, JSON.stringify(payload)],
  ));
  return getMyReport(s, date);
}

/* ------------------------------ tizim ma'lumoti ------------------------------ */

/** Kassirning berilgan kundagi haqiqiy tushum va rasxodi (kassa yozuvlari) — AI tekshiruvi uchun. */
export async function cashierDayFacts(branchDb: string, userId: string, date: string) {
  return runWithDatabase(dbUrlFor(branchDb), () => cashierSystem(userId, date));
}

/** Shifokorning berilgan kundagi haqiqiy qabullari (bemor, tashxis, ogohlantirish) — AI tekshiruvi uchun. */
export async function doctorDayFacts(clinicId: string, doctorId: string, branchDb: string, date: string) {
  return runWithDatabase(dbUrlFor(branchDb), async () => {
    const r = await doctorActivity(clinicId, { from: date, to: date });
    return r.doctors.filter((d) => d.doctorId === doctorId);
  });
}

async function doctorSystem(clinicId: string, doctorId: string, date: string): Promise<DoctorSystemDay | null> {
  const r = await doctorActivity(clinicId, { from: date, to: date });
  const mine = r.doctors.filter((d) => d.doctorId === doctorId);
  if (!mine.length) {
    return { kind: 'doctor', visits: 0, first: 0, revisit: 0, patients: 0, approved: 0, open: 0, topDx: [], red: 0, yellow: 0,
      guard: 0, added: 0, removed: 0, dynTarget: 0, dynImproved: 0, dynWorsened: 0, monCompleted: 0, monOverdue: 0 };
  }
  const sum = (k: keyof DoctorSystemDay) => mine.reduce((s, d) => s + (Number((d as unknown as Record<string, unknown>)[k]) || 0), 0);
  const dx = new Map<string, number>();
  for (const d of mine) for (const x of d.topDx) dx.set(x.dx, (dx.get(x.dx) ?? 0) + x.n);
  return {
    kind: 'doctor', visits: sum('visits'), first: sum('first'), revisit: sum('revisit'), patients: sum('patients'),
    approved: sum('approved'), open: sum('open'), red: sum('red'), yellow: sum('yellow'), guard: sum('guard'),
    added: sum('added'), removed: sum('removed'), dynTarget: sum('dynTarget'), dynImproved: sum('dynImproved'),
    dynWorsened: sum('dynWorsened'), monCompleted: sum('monCompleted'), monOverdue: sum('monOverdue'),
    topDx: [...dx.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([d, n]) => ({ dx: d, n })),
  };
}

async function cashierSystem(userId: string, date: string): Promise<CashierSystemDay> {
  const start = new Date(`${date}T00:00:00+05:00`);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  const [inc, exp] = await Promise.all([
    prisma.invoicePayment.aggregate({ where: { cashierId: userId, createdAt: { gte: start, lt: end } }, _sum: { amount: true }, _count: true }),
    prisma.expensePayment.aggregate({ where: { createdById: userId, createdAt: { gte: start, lt: end } }, _sum: { amount: true }, _count: true }),
  ]);
  return {
    kind: 'cashier',
    income: Number(inc._sum.amount ?? 0), incomeCount: inc._count,
    expense: Number(exp._sum.amount ?? 0), expenseCount: exp._count,
  };
}

const money = (n: number) => `${Math.round(n).toLocaleString('ru-RU')} so'm`;

/** Hisobotni tizim bilan solishtiradi: farqlar, xatolik/kamchiliklar va yutuqlar. */
function compare(p: DailyReportPayload, sys: SystemDay | null) {
  const mismatches: string[] = [];
  const issues: string[] = [];
  const wins: string[] = [];
  if (!sys) return { mismatches, issues, wins };
  if (sys.kind === 'doctor') {
    if (p.patients != null && p.patients !== sys.patients && sys.visits > 0) {
      mismatches.push(`Bemorlar soni: hisobotda ${p.patients}, tizimda ${sys.patients} (${sys.visits} ta qabul)`);
    }
    if (p.patients == null && sys.visits > 0) mismatches.push(`Hisobotda bemorlar soni yozilmagan, tizimda ${sys.patients} ta bemor`);
    if (sys.visits === 0 && (p.patients ?? 0) > 0) mismatches.push('Tizimda shu kunda birorta qabul yozilmagan — bemorlar dasturga kiritilmagan');
    if (sys.red) issues.push(`Dastur ${sys.red} ta qizil ogohlantirish bergan — tashxis yoki davoda xavf bor, qayta ko'rib chiqing`);
    if (sys.yellow) issues.push(`${sys.yellow} ta sariq ogohlantirish (e'tibor talab qiladi)`);
    if (sys.guard) issues.push(`${sys.guard} ta jumla bemorga chiqarilmagan — eslatma nazoratchisi to'xtatgan`);
    if (sys.added || sys.removed) issues.push(`Protokoldan chetga chiqish: ${sys.added} ta dori qo'shilgan, ${sys.removed} ta olib tashlangan`);
    if (sys.open) issues.push(`${sys.open} ta qabul tasdiqlanmagan (reja yakunlanmagan)`);
    if (sys.monOverdue) issues.push(`${sys.monOverdue} ta qat'iy nazoratdagi bemorning qayta ko'rigi kechikkan`);
    if (sys.dynWorsened) issues.push(`${sys.dynWorsened} ta ko'rsatkich yomonlashgan (qayta ko'rikda)`);
    if (sys.approved && !sys.open && !sys.red) wins.push(`Barcha ${sys.approved} ta qabul tasdiqlangan, qizil ogohlantirish yo'q`);
    else if (sys.approved) wins.push(`${sys.approved} ta qabul tasdiqlangan`);
    if (sys.dynTarget) wins.push(`${sys.dynTarget} ta ko'rsatkich maqsadga yetgan`);
    if (sys.dynImproved) wins.push(`${sys.dynImproved} ta ko'rsatkich yaxshilangan`);
    if (sys.monCompleted) wins.push(`${sys.monCompleted} ta qat'iy nazorat yakunlangan (bemor qayta ko'rikka kelgan)`);
  } else {
    const tol = 1000;
    if (p.income != null && Math.abs(p.income - sys.income) > tol) {
      mismatches.push(`Tushum: hisobotda ${money(p.income)}, kassada ${money(sys.income)} (farq ${money(p.income - sys.income)})`);
    }
    if (p.income == null && sys.income > 0) mismatches.push(`Hisobotda tushum yozilmagan, kassada ${money(sys.income)}`);
    if (p.expense != null && Math.abs(p.expense - sys.expense) > tol) {
      mismatches.push(`Rasxod: hisobotda ${money(p.expense)}, kassada ${money(sys.expense)} (farq ${money(p.expense - sys.expense)})`);
    }
    if (p.expense == null && sys.expense > 0) mismatches.push(`Hisobotda rasxod yozilmagan, kassada ${money(sys.expense)}`);
    if (!mismatches.length && (sys.income > 0 || sys.expense > 0)) wins.push('Tushum va rasxod kassa ma\'lumoti bilan mos');
  }
  return { mismatches, issues, wins };
}

async function systemFor(row: Row): Promise<SystemDay | null> {
  try {
    return await runWithDatabase(dbUrlFor(row.branch_db), async () => {
      if (row.category === 'doctor' && row.clinic_id) return doctorSystem(row.clinic_id, row.user_id, row.report_date);
      if (row.category === 'cashier' && row.account_kind === 'kassa') return cashierSystem(row.user_id, row.report_date);
      return null;
    });
  } catch (error) {
    console.error('daily-report system:', error instanceof Error ? error.message : error);
    return null;
  }
}

/* --------------------------- topshirmaganlar ro'yxati --------------------------- */

type Expected = { key: string; userName: string; roleLabel: string; branch: string };

async function expectedUsers(branches: { db: string; name: string }[]): Promise<Expected[]> {
  const out: Expected[] = [];
  for (const b of branches) {
    await runWithDatabase(dbUrlFor(b.db), async () => {
      try {
        const p = await query<{ user_id: string; display_name: string; account_kind: string; staff_role: string | null; admin_route_group: string | null; role_label: string | null }>(
          `select user_id::text as user_id, display_name, account_kind, staff_role, admin_route_group, role_label
             from public.portal_user_profiles
            where is_active and (account_kind = 'staff'
              or (account_kind = 'admin' and coalesce(admin_route_group, '') not in ('superadmin', 'admin_only')
                  and lower(coalesce(role_label, '')) <> 'bosh shifokor'))`,
        );
        for (const u of p.rows) {
          const kind = u.account_kind === 'staff' ? 'staff' : 'admin';
          const label = kind === 'staff' && u.staff_role && isStaffRole(u.staff_role) ? STAFF_ROLE_LABELS[u.staff_role] : (u.role_label || u.admin_route_group || '');
          out.push({ key: `${kind}|${b.db}|${u.user_id}`, userName: u.display_name || '—', roleLabel: label, branch: b.name });
        }
      } catch { /* bu bazada portal jadvali yo'q */ }
      try {
        const cashiers = await prisma.user.findMany({ where: { isActive: true, role: 'CASHIER' }, select: { id: true, fullName: true, login: true } });
        for (const c of cashiers) {
          if (c.login.toLowerCase().startsWith('bosh.')) continue;
          out.push({ key: `kassa|${b.db}|${c.id}`, userName: c.fullName || c.login, roleLabel: 'Kassir', branch: b.name });
        }
      } catch { /* bu bazada kassa yo'q */ }
    });
  }
  return out;
}

async function allBranches(): Promise<{ db: string; name: string }[]> {
  let rows: Awaited<ReturnType<typeof listClinicBranches>> = [];
  try { rows = await listClinicBranches(); } catch { rows = []; }
  const main = MAIN_BRANCH();
  return [
    { db: '', name: main },
    ...rows.filter((r) => !/\btest\b/i.test(r.name) && r.name.trim().toLowerCase() !== main.toLowerCase()).map((r) => ({ db: r.database_name, name: r.name })),
  ];
}

/** Bosh shifokor: tanlangan kundagi barcha hisobotlar tizim bilan solishtirilgan holda. */
export async function chiefDailyReports(date: string): Promise<ChiefDailyReports> {
  const branches = await allBranches();
  const branchName = (db: string) => branches.find((b) => b.db === db)?.name ?? (db || MAIN_BRANCH());
  const r = await onMain(() => query<Row>(
    `select *, report_date::text as report_date from public.daily_work_reports
      where report_date = $1::date order by category, user_name`,
    [date],
  ));
  const reports: ChiefReportRow[] = [];
  for (const row of r.rows) {
    const system = await systemFor(row);
    const payload = row.payload ?? {};
    reports.push({
      id: row.id, accountKind: row.account_kind, userId: row.user_id, userName: row.user_name, role: row.role,
      roleLabel: row.role_label, category: row.category, branch: branchName(row.branch_db), payload,
      submittedAt: row.submitted_at.toISOString(), updatedAt: row.updated_at.toISOString(),
      system, ...compare(payload, system),
    });
  }
  const done = new Set(r.rows.map((x) => `${x.account_kind}|${x.branch_db}|${x.user_id}`));
  let missing: ChiefMissingRow[] = [];
  try {
    missing = (await expectedUsers(branches))
      .filter((u) => !done.has(u.key))
      .map(({ userName, roleLabel, branch }) => ({ userName, roleLabel, branch }))
      .sort((a, b) => a.branch.localeCompare(b.branch) || a.roleLabel.localeCompare(b.roleLabel) || a.userName.localeCompare(b.userName));
  } catch (error) {
    console.error('daily-report missing:', error instanceof Error ? error.message : error);
  }
  return { date, reports, missing };
}
