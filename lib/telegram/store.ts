import 'server-only';
import { query } from '@/lib/db/query';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { runWithDatabase } from '@/lib/db/request-context';
import type { DailyReportCategory } from '@/lib/daily-reports/types';
import { ensureDailyReportsSchema } from '@/lib/daily-reports/schema';

/**
 * Telegram ulanishlari — asosiy bazada (kunlik hisobotlar bilan bir joyda).
 * telegram_link_codes: 6 xonali, qisqa muddatli ulash kodlari.
 * telegram_links: foydalanuvchi ↔ chat_id bog'lanishi va oxirgi ertalabki xabar sanasi.
 */
const SCHEMA_SQL = `
create table if not exists public.telegram_link_codes (
  code text primary key,
  account_kind text not null,
  user_id text not null,
  branch_db text not null default '',
  user_name text not null default '',
  category text not null default 'general',
  expires_at timestamptz not null
);
create table if not exists public.telegram_links (
  account_kind text not null,
  user_id text not null,
  branch_db text not null default '',
  user_name text not null default '',
  category text not null default 'general',
  chat_id bigint not null,
  linked_at timestamptz not null default now(),
  last_morning_date date,
  primary key (account_kind, user_id, branch_db)
);
create table if not exists public.telegram_reminder_log (
  account_kind text not null,
  user_id text not null,
  branch_db text not null default '',
  report_date date not null,
  stage text not null,
  sent_at timestamptz not null default now(),
  primary key (account_kind, user_id, branch_db, report_date, stage)
);
create table if not exists public.telegram_pending_users (
  chat_id bigint primary key,
  tg_name text not null default '',
  tg_username text not null default '',
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create table if not exists public.telegram_members (
  chat_id bigint primary key,
  full_name text not null,
  role text not null,
  tg_name text not null default '',
  tg_username text not null default '',
  assigned_by text not null default '',
  assigned_at timestamptz not null default now()
);
create table if not exists public.telegram_suspensions (
  chat_id bigint primary key,
  suspended_by text not null default '',
  suspended_at timestamptz not null default now(),
  status text not null default 'suspended'
);
alter table public.telegram_suspensions add column if not exists status text not null default 'suspended';
create table if not exists public.telegram_user_messages (
  id bigserial primary key,
  chat_id bigint not null,
  sender_name text not null default '',
  sender_username text not null default '',
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
alter table public.telegram_user_messages add column if not exists reply_body text;
alter table public.telegram_user_messages add column if not exists replied_at timestamptz;
alter table public.telegram_user_messages add column if not exists replied_by text not null default '';
create table if not exists public.telegram_broadcasts (
  id bigserial primary key,
  sent_by text not null default '',
  target text not null default 'selected',
  body text not null,
  sent_at timestamptz not null default now()
);
create table if not exists public.telegram_broadcast_recipients (
  broadcast_id bigint not null references public.telegram_broadcasts(id) on delete cascade,
  chat_id bigint not null,
  user_name text not null default '',
  delivered boolean not null default false,
  primary key (broadcast_id, chat_id)
);
alter table public.telegram_broadcast_recipients add column if not exists acked_at timestamptz;
alter table public.telegram_broadcast_recipients add column if not exists message_id bigint;
alter table public.telegram_links add column if not exists clinic_id text;
alter table public.telegram_link_codes add column if not exists clinic_id text;
create table if not exists public.telegram_report_sessions (
  chat_id bigint primary key,
  broadcast_id bigint not null,
  kind text not null,
  step int not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.telegram_task_submissions (
  id bigserial primary key,
  broadcast_id bigint not null references public.telegram_broadcasts(id) on delete cascade,
  chat_id bigint not null,
  user_name text not null default '',
  kind text not null default 'text',
  body text not null default '',
  file_id text,
  file_name text not null default '',
  mime_type text not null default '',
  file_size bigint,
  created_at timestamptz not null default now()
);
create index if not exists telegram_task_submissions_broadcast_idx on public.telegram_task_submissions (broadcast_id);
alter table public.telegram_task_submissions add column if not exists form jsonb;
create table if not exists public.telegram_submission_checks (
  submission_id bigint primary key references public.telegram_task_submissions(id) on delete cascade,
  checked_at timestamptz not null default now(),
  checked_by text not null default '',
  verdict text not null,
  summary text not null default '',
  issues jsonb not null default '[]'::jsonb,
  facts jsonb not null default '{}'::jsonb,
  model text not null default ''
);
create table if not exists public.telegram_phones (
  chat_id bigint primary key,
  phone text not null,
  shared_at timestamptz not null default now()
);
`;

let schemaReady = false;

export type LinkTarget = {
  accountKind: string;
  userId: string;
  branchDb: string;
  userName: string;
  category: DailyReportCategory;
  clinicId?: string | null;
};

export type TelegramLink = LinkTarget & { chatId: number; lastMorningDate: string | null };

function onMain<T>(fn: () => Promise<T>): Promise<T> {
  return runWithDatabase(getMainDatabaseUrl(), async () => {
    if (!schemaReady) {
      await query(SCHEMA_SQL);
      schemaReady = true;
    }
    return fn();
  });
}

/** Yangi ulash kodi yaratadi (15 daqiqa amal qiladi). Eski muddati o'tganlarni tozalaydi. */
export async function createLinkCode(target: LinkTarget, code: string): Promise<void> {
  await onMain(async () => {
    await query(`delete from public.telegram_link_codes where expires_at < now()`);
    await query(
      `insert into public.telegram_link_codes
         (code, account_kind, user_id, branch_db, user_name, category, clinic_id, expires_at)
       values ($1, $2, $3, $4, $5, $6, $7, now() + interval '15 minutes')`,
      [code, target.accountKind, target.userId, target.branchDb, target.userName, target.category, target.clinicId ?? null],
    );
  });
}

/** Kodni tekshiradi; to'g'ri bo'lsa ulanishni yozadi va kodni o'chiradi. */
export async function consumeLinkCode(code: string, chatId: number): Promise<LinkTarget | null> {
  return onMain(async () => {
    const row = (
      await query<{
        account_kind: string; user_id: string; branch_db: string; user_name: string; category: DailyReportCategory;
        clinic_id: string | null;
      }>(
        `delete from public.telegram_link_codes
          where code = $1 and expires_at > now()
          returning account_kind, user_id, branch_db, user_name, category, clinic_id`,
        [code],
      )
    ).rows[0];
    if (!row) return null;
    await query(
      `insert into public.telegram_links
         (account_kind, user_id, branch_db, user_name, category, chat_id, clinic_id)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (account_kind, user_id, branch_db)
       do update set chat_id = excluded.chat_id, user_name = excluded.user_name,
                     category = excluded.category, clinic_id = excluded.clinic_id, linked_at = now()`,
      [row.account_kind, row.user_id, row.branch_db, row.user_name, row.category, chatId, row.clinic_id],
    );
    return {
      accountKind: row.account_kind,
      userId: row.user_id,
      branchDb: row.branch_db,
      userName: row.user_name,
      category: row.category,
      clinicId: row.clinic_id,
    };
  });
}

/** Ertalabki xabar hali yuborilmagan (bugun uchun) ulanishlar. */
export async function linksNeedingMorning(today: string): Promise<TelegramLink[]> {
  return onMain(async () => {
    const rows = (
      await query<{
        account_kind: string; user_id: string; branch_db: string; user_name: string;
        category: DailyReportCategory; chat_id: string; last_morning_date: string | null;
      }>(
        `select account_kind, user_id, branch_db, user_name, category, chat_id::text as chat_id,
                last_morning_date::text as last_morning_date
           from public.telegram_links
          where last_morning_date is distinct from $1::date
            and chat_id not in (select chat_id from public.telegram_suspensions)`,
        [today],
      )
    ).rows;
    return rows.map((r) => ({
      accountKind: r.account_kind,
      userId: r.user_id,
      branchDb: r.branch_db,
      userName: r.user_name,
      category: r.category,
      chatId: Number(r.chat_id),
      lastMorningDate: r.last_morning_date,
    }));
  });
}

/**
 * Bugun hisobot topshirmagan, lekin ulangan xodimlar — shu bosqich (stage) uchun
 * eslatma hali yuborilmagan bo'lsa.
 */
export async function linksMissingReport(date: string, stage: string): Promise<TelegramLink[]> {
  return onMain(async () => {
    await ensureDailyReportsSchema();
    const rows = (
      await query<{
        account_kind: string; user_id: string; branch_db: string; user_name: string;
        category: DailyReportCategory; chat_id: string; last_morning_date: string | null;
      }>(
        `select l.account_kind, l.user_id, l.branch_db, l.user_name, l.category,
                l.chat_id::text as chat_id, l.last_morning_date::text as last_morning_date
           from public.telegram_links l
          where l.chat_id not in (select chat_id from public.telegram_suspensions)
            and not exists (
                  select 1 from public.daily_work_reports r
                   where r.account_kind = l.account_kind and r.branch_db = l.branch_db
                     and r.user_id = l.user_id and r.report_date = $1::date)
            and not exists (
                  select 1 from public.telegram_reminder_log g
                   where g.account_kind = l.account_kind and g.branch_db = l.branch_db
                     and g.user_id = l.user_id and g.report_date = $1::date and g.stage = $2)`,
        [date, stage],
      )
    ).rows;
    return rows.map((r) => ({
      accountKind: r.account_kind,
      userId: r.user_id,
      branchDb: r.branch_db,
      userName: r.user_name,
      category: r.category,
      chatId: Number(r.chat_id),
      lastMorningDate: r.last_morning_date,
    }));
  });
}

export type TelegramRecipient = TelegramLink;

/** Rol matnidan kategoriya (shifokor / kassir / boshqa). */
function categoryFromRole(role: string): DailyReportCategory {
  const r = role.toLowerCase();
  if (r.includes('shifokor') || r.includes('doctor')) return 'doctor';
  if (r.includes('kassir') || r.includes('cashier')) return 'cashier';
  return 'general';
}

/**
 * Xabar yuborish uchun faol (cheklanmagan va to‘xtatilmagan) foydalanuvchilar:
 * 1) akkaunt bilan bog‘langanlar (telegram_links);
 * 2) Security Center da tasdiqlangan, lekin akkaunt bilan bog‘lanmagan a’zolar (telegram_members).
 * Bir chat ikki marta chiqmaydi.
 */
export async function listLinkedRecipients(): Promise<TelegramRecipient[]> {
  return onMain(async () => {
    const linked = (
      await query<{
        account_kind: string; user_id: string; branch_db: string; user_name: string;
        category: DailyReportCategory; chat_id: string; last_morning_date: string | null;
      }>(
        `select l.account_kind, l.user_id, l.branch_db, l.user_name, l.category,
                l.chat_id::text as chat_id, l.last_morning_date::text as last_morning_date
           from public.telegram_links l
          where l.chat_id not in (select chat_id from public.telegram_suspensions)`,
      )
    ).rows.map((r): TelegramRecipient => ({
      accountKind: r.account_kind,
      userId: r.user_id,
      branchDb: r.branch_db,
      userName: r.user_name,
      category: r.category,
      chatId: Number(r.chat_id),
      lastMorningDate: r.last_morning_date,
    }));

    const linkedIds = new Set(linked.map((r) => r.chatId));
    const members = (
      await query<{ chat_id: string; full_name: string; role: string }>(
        `select m.chat_id::text as chat_id, m.full_name, m.role
           from public.telegram_members m
          where m.chat_id not in (select chat_id from public.telegram_suspensions)`,
      )
    ).rows
      .filter((r) => !linkedIds.has(Number(r.chat_id)))
      .map((r): TelegramRecipient => ({
        accountKind: 'telegram_member',
        userId: '',
        branchDb: '',
        userName: r.full_name,
        category: categoryFromRole(r.role),
        chatId: Number(r.chat_id),
        lastMorningDate: null,
      }));

    return [...linked, ...members].sort((a, b) => a.userName.localeCompare(b.userName));
  });
}

export type BroadcastRecipientResult = {
  chatId: number; userName: string; delivered: boolean; messageId?: number | null;
};

export type TaskSubmission = {
  id: number;
  kind: 'text' | 'document' | 'photo';
  body: string;
  fileId: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number | null;
  userName: string;
  chatId: number;
  createdAt: string;
};

export type BroadcastRecord = {
  id: number;
  sentBy: string;
  target: string;
  body: string;
  sentAt: string;
  recipients: (BroadcastRecipientResult & { ackedAt: string | null; submissions: (TaskSubmission & { check: SubmissionCheck | null })[] })[];
};

/** Yangi xabar yozuvini yaratadi (yuborishdan oldin, tugma ichidagi id uchun). */
export async function createBroadcast(params: { sentBy: string; target: string; body: string }): Promise<number> {
  return onMain(async () => {
    const id = (
      await query<{ id: string }>(
        `insert into public.telegram_broadcasts (sent_by, target, body) values ($1, $2, $3) returning id::text`,
        [params.sentBy, params.target, params.body],
      )
    ).rows[0].id;
    return Number(id);
  });
}

/** Har bir qabul qiluvchining yuborish natijasini yozadi. */
export async function addBroadcastRecipients(id: number, recipients: BroadcastRecipientResult[]): Promise<void> {
  await onMain(async () => {
    for (const r of recipients) {
      await query(
        `insert into public.telegram_broadcast_recipients (broadcast_id, chat_id, user_name, delivered, message_id)
         values ($1, $2, $3, $4, $5)
         on conflict (broadcast_id, chat_id) do nothing`,
        [id, r.chatId, r.userName, r.delivered, r.messageId ?? null],
      );
    }
  });
}

/** Xodim «Qabul qildim» tugmasini bosganda belgilaydi. Faqat yetkazilgan xabarlar uchun. */
export async function markBroadcastAcked(broadcastId: number, chatId: number): Promise<boolean> {
  return onMain(async () => {
    const rows = (
      await query<{ chat_id: string }>(
        `update public.telegram_broadcast_recipients
            set acked_at = coalesce(acked_at, now())
          where broadcast_id = $1 and chat_id = $2 and delivered
        returning chat_id::text`,
        [broadcastId, chatId],
      )
    ).rows;
    return rows.length > 0;
  });
}

/**
 * Xodim xabari qaysi topshiriqqa tegishli: avval reply qilingan xabar (message_id),
 * bo‘lmasa xodimga eng so‘nggi yetkazilgan topshiriq.
 */
export async function findTaskForSubmission(chatId: number, replyMessageId: number | null): Promise<number | null> {
  return onMain(async () => {
    if (replyMessageId) {
      const r = (
        await query<{ broadcast_id: string }>(
          `select broadcast_id::text from public.telegram_broadcast_recipients
            where chat_id = $1 and message_id = $2 limit 1`,
          [chatId, replyMessageId],
        )
      ).rows[0];
      if (r) return Number(r.broadcast_id);
    }
    const last = (
      await query<{ broadcast_id: string }>(
        `select broadcast_id::text from public.telegram_broadcast_recipients
          where chat_id = $1 and delivered order by broadcast_id desc limit 1`,
        [chatId],
      )
    ).rows[0];
    return last ? Number(last.broadcast_id) : null;
  });
}

/** Xodim topshirig‘iga javob (matn yoki fayl) qo‘shadi. Bir topshiriqqa bir nechta javob bo‘lishi mumkin. */
export async function addTaskSubmission(params: {
  broadcastId: number; chatId: number; userName: string; kind: 'text' | 'document' | 'photo';
  body: string; fileId?: string | null; fileName?: string; mimeType?: string; fileSize?: number | null;
  form?: Record<string, unknown> | null;
}): Promise<number> {
  return onMain(async () => {
    const row = (
      await query<{ id: string }>(
        `insert into public.telegram_task_submissions
           (broadcast_id, chat_id, user_name, kind, body, file_id, file_name, mime_type, file_size, form)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb) returning id::text`,
        [params.broadcastId, params.chatId, params.userName, params.kind, params.body,
         params.fileId ?? null, params.fileName ?? '', params.mimeType ?? '', params.fileSize ?? null,
         params.form ? JSON.stringify(params.form) : null],
      )
    ).rows[0];
    return Number(row.id);
  });
}

/** Xodimning davom etayotgan forma sessiyasi (savollarga javob berish paytida). */
export type ReportSession = { broadcastId: number; kind: string; step: number; data: Record<string, unknown> };

export async function getReportSession(chatId: number): Promise<ReportSession | null> {
  return onMain(async () => {
    const r = (
      await query<{ broadcast_id: string; kind: string; step: number; data: Record<string, unknown> }>(
        `select broadcast_id::text, kind, step, data from public.telegram_report_sessions where chat_id = $1`,
        [chatId],
      )
    ).rows[0];
    return r ? { broadcastId: Number(r.broadcast_id), kind: r.kind, step: r.step, data: r.data } : null;
  });
}

export async function saveReportSession(chatId: number, sess: ReportSession): Promise<void> {
  await onMain(() =>
    query(
      `insert into public.telegram_report_sessions (chat_id, broadcast_id, kind, step, data, updated_at)
       values ($1, $2, $3, $4, $5::jsonb, now())
       on conflict (chat_id) do update
         set broadcast_id = excluded.broadcast_id, kind = excluded.kind, step = excluded.step,
             data = excluded.data, updated_at = now()`,
      [chatId, sess.broadcastId, sess.kind, sess.step, JSON.stringify(sess.data)],
    ),
  );
}

export async function clearReportSession(chatId: number): Promise<void> {
  await onMain(() => query(`delete from public.telegram_report_sessions where chat_id = $1`, [chatId]));
}

/** Xodimning ulangan hisobi turi (doctor, cashier, general). Ulanmagan bo‘lsa null. */
export async function getLinkCategory(chatId: number): Promise<string | null> {
  return onMain(async () => {
    const r = (
      await query<{ category: string }>(`select category from public.telegram_links where chat_id = $1 limit 1`, [chatId])
    ).rows[0];
    return r?.category ?? null;
  });
}

/** Bitta fayl javobini id bo‘yicha oladi (yuklab olish uchun). */
export async function getTaskSubmission(id: number): Promise<TaskSubmission & { fileId: string | null } | null> {
  return onMain(async () => {
    const r = (
      await query<{
        id: string; kind: 'text' | 'document' | 'photo'; body: string; file_id: string | null; file_name: string;
        mime_type: string; file_size: string | null; user_name: string; chat_id: string; created_at: Date;
      }>(
        `select id::text, kind, body, file_id, file_name, mime_type, file_size::text, user_name, chat_id::text, created_at
           from public.telegram_task_submissions where id = $1`,
        [id],
      )
    ).rows[0];
    if (!r) return null;
    return {
      id: Number(r.id), kind: r.kind, body: r.body, fileId: r.file_id, fileName: r.file_name, mimeType: r.mime_type,
      fileSize: r.file_size ? Number(r.file_size) : null, userName: r.user_name, chatId: Number(r.chat_id),
      createdAt: r.created_at.toISOString(),
    };
  });
}

export type SubmissionCheck = {
  verdict: 'mos' | 'farq' | 'noaniq';
  summary: string;
  issues: { severity: 'high' | 'medium' | 'low'; title: string; detail: string }[];
  checkedAt: string;
  checkedBy: string;
};

/** AI tekshiruvi uchun: topshiriq javobi, xodimning ulangan klinika/foydalanuvchisi va chat. */
export async function getSubmissionForCheck(id: number) {
  return onMain(async () => {
    const r = (
      await query<{
        id: string; kind: 'text' | 'document' | 'photo'; body: string; file_id: string | null; file_name: string;
        mime_type: string; chat_id: string; created_at: Date; broadcast_id: string;
        clinic_id: string | null; user_id: string | null; branch_db: string | null; account_kind: string | null;
        user_name: string | null; category: string | null;
      }>(
        `select s.id::text, s.kind, s.body, s.file_id, s.file_name, s.mime_type, s.chat_id::text, s.created_at,
                s.broadcast_id::text, l.clinic_id, l.user_id, l.branch_db, l.account_kind, l.user_name, l.category
           from public.telegram_task_submissions s
           left join lateral (
             select clinic_id, user_id, branch_db, account_kind, user_name, category
               from public.telegram_links where chat_id = s.chat_id limit 1
           ) l on true
          where s.id = $1`,
        [id],
      )
    ).rows[0];
    if (!r) return null;
    return {
      id: Number(r.id), kind: r.kind, body: r.body, fileId: r.file_id, fileName: r.file_name, mimeType: r.mime_type,
      chatId: Number(r.chat_id), createdAt: r.created_at.toISOString(), broadcastId: Number(r.broadcast_id),
      link: r.account_kind && r.user_id
        ? {
            clinicId: r.clinic_id, userId: r.user_id, branchDb: r.branch_db ?? '',
            userName: r.user_name ?? '', category: r.category ?? 'general',
          }
        : null,
    };
  });
}

/** AI tekshiruv natijasini saqlaydi (qayta tekshirilsa yangilanadi). */
export async function saveSubmissionCheck(params: {
  submissionId: number; checkedBy: string; verdict: string; summary: string;
  issues: SubmissionCheck['issues']; facts: unknown; model: string;
}): Promise<void> {
  await onMain(() =>
    query(
      `insert into public.telegram_submission_checks
         (submission_id, checked_at, checked_by, verdict, summary, issues, facts, model)
       values ($1, now(), $2, $3, $4, $5::jsonb, $6::jsonb, $7)
       on conflict (submission_id) do update
         set checked_at = now(), checked_by = excluded.checked_by, verdict = excluded.verdict,
             summary = excluded.summary, issues = excluded.issues, facts = excluded.facts, model = excluded.model`,
      [params.submissionId, params.checkedBy, params.verdict, params.summary,
       JSON.stringify(params.issues), JSON.stringify(params.facts), params.model],
    ),
  );
}

/** So‘nggi yuborilgan xabarlar, har biri qabul qiluvchilar natijasi bilan. */
export async function listBroadcasts(limit = 50): Promise<BroadcastRecord[]> {
  return onMain(async () => {
    const broadcasts = (
      await query<{ id: string; sent_by: string; target: string; body: string; sent_at: Date }>(
        `select id::text, sent_by, target, body, sent_at from public.telegram_broadcasts
          order by sent_at desc limit $1`,
        [limit],
      )
    ).rows;
    if (broadcasts.length === 0) return [];
    const recips = (
      await query<{ broadcast_id: string; chat_id: string; user_name: string; delivered: boolean; acked_at: Date | null }>(
        `select broadcast_id::text, chat_id::text, user_name, delivered, acked_at
           from public.telegram_broadcast_recipients
          where broadcast_id = any($1::bigint[])
          order by user_name`,
        [broadcasts.map((b) => b.id)],
      )
    ).rows;
    const subs = (
      await query<{
        id: string; broadcast_id: string; chat_id: string; user_name: string; kind: 'text' | 'document' | 'photo';
        body: string; file_id: string | null; file_name: string; mime_type: string; file_size: string | null; created_at: Date;
        check_verdict: string | null; check_summary: string | null; check_issues: SubmissionCheck['issues'] | null;
        check_at: Date | null; check_by: string | null;
      }>(
        `select s.id::text, s.broadcast_id::text, s.chat_id::text, s.user_name, s.kind, s.body, s.file_id, s.file_name,
                s.mime_type, s.file_size::text, s.created_at,
                c.verdict as check_verdict, c.summary as check_summary, c.issues as check_issues,
                c.checked_at as check_at, c.checked_by as check_by
           from public.telegram_task_submissions s
           left join public.telegram_submission_checks c on c.submission_id = s.id
          where s.broadcast_id = any($1::bigint[])
          order by s.created_at`,
        [broadcasts.map((b) => b.id)],
      )
    ).rows;
    return broadcasts.map((b) => ({
      id: Number(b.id),
      sentBy: b.sent_by,
      target: b.target,
      body: b.body,
      sentAt: b.sent_at.toISOString(),
      recipients: recips
        .filter((r) => r.broadcast_id === b.id)
        .map((r) => ({
          chatId: Number(r.chat_id),
          userName: r.user_name,
          delivered: r.delivered,
          ackedAt: r.acked_at ? r.acked_at.toISOString() : null,
          submissions: subs
            .filter((x) => x.broadcast_id === b.id && x.chat_id === r.chat_id)
            .map((x) => ({
              id: Number(x.id),
              kind: x.kind,
              body: x.body,
              fileId: x.file_id,
              fileName: x.file_name,
              mimeType: x.mime_type,
              fileSize: x.file_size ? Number(x.file_size) : null,
              userName: r.user_name,
              chatId: Number(x.chat_id),
              createdAt: x.created_at.toISOString(),
              check: x.check_verdict ? {
                verdict: x.check_verdict as SubmissionCheck['verdict'],
                summary: x.check_summary ?? '',
                issues: x.check_issues ?? [],
                checkedAt: x.check_at ? x.check_at.toISOString() : '',
                checkedBy: x.check_by ?? '',
              } : null,
            })),
        })),
    }));
  });
}

/** Eslatma yuborildi deb belgilaydi — shu kun va bosqich uchun takrorlanmaydi. */
export async function markReminderSent(link: TelegramLink, date: string, stage: string): Promise<void> {
  await onMain(() =>
    query(
      `insert into public.telegram_reminder_log (account_kind, user_id, branch_db, report_date, stage)
       values ($1, $2, $3, $4::date, $5)
       on conflict do nothing`,
      [link.accountKind, link.userId, link.branchDb, date, stage],
    ),
  );
}

export type PendingTelegramUser = {
  chatId: number;
  tgName: string;
  tgUsername: string;
  firstSeenAt: string;
  phone: string | null;
};

export type MemberStatus = 'active' | 'suspended' | 'stopped';

export type TelegramMember = {
  chatId: number;
  phone: string | null;
  fullName: string;
  role: string;
  tgName: string;
  tgUsername: string;
  assignedBy: string;
  assignedAt: string;
  status: MemberStatus;
};

/**
 * Botga oddiy /start yuborgan foydalanuvchini kutish ro'yxatiga qo'shadi.
 * Allaqachon ulangan yoki tasdiqlangan foydalanuvchilar qayta qo'shilmaydi.
 */
/** Kutish ro‘yxatiga qo‘shadi. Qaytaradi: foydalanuvchi shu paytda birinchi marta qo‘shilganmi. */
export async function touchPendingUser(chatId: number, tgName: string, tgUsername: string): Promise<boolean> {
  return onMain(async () => {
    const r = await query<{ inserted: boolean }>(
      `insert into public.telegram_pending_users (chat_id, tg_name, tg_username)
       select $1::bigint, $2::text, $3::text
        where not exists (select 1 from public.telegram_members where chat_id = $1)
          and not exists (select 1 from public.telegram_links where chat_id = $1)
       on conflict (chat_id) do update
         set tg_name = excluded.tg_name, tg_username = excluded.tg_username, last_seen_at = now()
       returning (xmax = 0) as inserted`,
      [chatId, tgName, tgUsername],
    );
    return Boolean(r.rows[0]?.inserted);
  });
}

export async function listPendingAndMembers(): Promise<{ pending: PendingTelegramUser[]; members: TelegramMember[] }> {
  return onMain(async () => {
    const pending = (
      await query<{ chat_id: string; tg_name: string; tg_username: string; first_seen_at: Date; phone: string | null }>(
        `select u.chat_id::text as chat_id, u.tg_name, u.tg_username, u.first_seen_at, p.phone
           from public.telegram_pending_users u
           left join public.telegram_phones p on p.chat_id = u.chat_id
          order by u.first_seen_at desc`,
      )
    ).rows;
    const members = (
      await query<{
        chat_id: string; full_name: string; role: string; tg_name: string;
        tg_username: string; assigned_by: string; assigned_at: Date; status: MemberStatus; phone: string | null;
      }>(
        `select m.chat_id::text as chat_id, m.full_name, m.role, m.tg_name, m.tg_username, m.assigned_by, m.assigned_at,
                coalesce(s.status, 'active') as status, p.phone
           from public.telegram_members m
           left join public.telegram_suspensions s on s.chat_id = m.chat_id
           left join public.telegram_phones p on p.chat_id = m.chat_id
          order by m.assigned_at desc`,
      )
    ).rows;
    return {
      pending: pending.map((r) => ({
        chatId: Number(r.chat_id), tgName: r.tg_name, tgUsername: r.tg_username,
        firstSeenAt: r.first_seen_at.toISOString(), phone: r.phone,
      })),
      members: members.map((r) => ({
        chatId: Number(r.chat_id), fullName: r.full_name, role: r.role, tgName: r.tg_name,
        tgUsername: r.tg_username, assignedBy: r.assigned_by, assignedAt: r.assigned_at.toISOString(),
        status: r.status, phone: r.phone,
      })),
    };
  });
}

/** Kutish ro'yxatidagi foydalanuvchiga to'liq ism va rol belgilaydi. */
/** Xodim o‘zi yuborgan telefon raqamini saqlaydi (Telegram «request_contact» orqali). */
export async function savePhone(chatId: number, phone: string): Promise<void> {
  await onMain(() =>
    query(
      `insert into public.telegram_phones (chat_id, phone, shared_at) values ($1, $2, now())
       on conflict (chat_id) do update set phone = excluded.phone, shared_at = now()`,
      [chatId, phone],
    ),
  );
}

export async function assignMember(params: {
  chatId: number; fullName: string; role: string; assignedBy: string;
}): Promise<boolean> {
  return onMain(async () => {
    const pending = (
      await query<{ tg_name: string; tg_username: string }>(
        `delete from public.telegram_pending_users where chat_id = $1 returning tg_name, tg_username`,
        [params.chatId],
      )
    ).rows[0];
    // Kutish ro'yxatida bo'lmasa ham (masalan, allaqachon tasdiqlangan) qayta yozish mumkin.
    await query(
      `insert into public.telegram_members (chat_id, full_name, role, tg_name, tg_username, assigned_by)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (chat_id) do update
         set full_name = excluded.full_name, role = excluded.role, assigned_by = excluded.assigned_by,
             assigned_at = now()`,
      [params.chatId, params.fullName, params.role, pending?.tg_name ?? '', pending?.tg_username ?? '', params.assignedBy],
    );
    return true;
  });
}

/** Kutish ro'yxatidagi so'rovni rad etadi (o'chiradi). */
/** Foydalanuvchini botdan chiqaradi: tasdiqlangan a'zolik va ulangan akkaunt bog'lanishini o'chiradi. */
/**
 * Foydalanuvchi holatini o'zgartiradi. Ma'lumotlar o'chirilmaydi:
 * - suspended: vaqtincha cheklangan (eslatma va ertalabki xabar olmaydi);
 * - stopped: botdan to'xtatilgan (ma'lumotlar saqlanadi, faqat tiklash orqali qaytadi);
 * - active: holat yozuvi o'chiriladi, foydalanuvchi odatdagidek ishlaydi.
 */
export async function setMemberStatus(chatId: number, status: MemberStatus, by: string): Promise<void> {
  await onMain(async () => {
    if (status === 'active') {
      await query(`delete from public.telegram_suspensions where chat_id = $1`, [chatId]);
      return;
    }
    await query(
      `insert into public.telegram_suspensions (chat_id, suspended_by, status) values ($1, $2, $3)
       on conflict (chat_id) do update
         set status = excluded.status, suspended_by = excluded.suspended_by`,
      [chatId, by, status],
    );
  });
}

/**
 * Joriy bloklash paytidan beri (telegram_suspensions.suspended_at dan) chat yuborgan xabarlar soni.
 * Har bir yangi bloklash uchun hisob noldan boshlanadi.
 */
export async function countMessagesSinceBlock(chatId: number): Promise<number> {
  return onMain(async () => {
    const rows = (
      await query<{ n: string }>(
        `select count(*)::text as n
           from public.telegram_user_messages m
           join public.telegram_suspensions s on s.chat_id = m.chat_id
          where m.chat_id = $1 and m.created_at >= s.suspended_at`,
        [chatId],
      )
    ).rows;
    return Number(rows[0]?.n ?? 0);
  });
}

/** Cheklangan foydalanuvchi qoldirgan xabarni saqlaydi (administrator Security Center da ko‘radi). */
export async function addUserMessage(chatId: number, senderName: string, senderUsername: string, body: string): Promise<void> {
  await onMain(() =>
    query(
      `insert into public.telegram_user_messages (chat_id, sender_name, sender_username, body) values ($1, $2, $3, $4)`,
      [chatId, senderName, senderUsername, body.slice(0, 2000)],
    ),
  );
}

export type UserMessage = {
  id: number;
  chatId: number;
  senderName: string;
  senderUsername: string;
  body: string;
  createdAt: string;
  read: boolean;
  reply: string | null;
  repliedAt: string | null;
  repliedBy: string;
};

/** Xabarga administrator javobini saqlaydi va foydalanuvchi chat ID sini qaytaradi. */
export async function saveUserMessageReply(id: number, body: string, by: string): Promise<number | null> {
  return onMain(async () => {
    const rows = (
      await query<{ chat_id: string }>(
        `update public.telegram_user_messages
            set reply_body = $2, replied_at = now(), replied_by = $3, read_at = coalesce(read_at, now())
          where id = $1
          returning chat_id::text as chat_id`,
        [id, body.slice(0, 2000), by],
      )
    ).rows;
    return rows[0] ? Number(rows[0].chat_id) : null;
  });
}

/** Xabarlar ro‘yxati: o‘qilmaganlar avval, so‘ngra yangi xabarlar. */
export async function listUserMessages(limit = 100): Promise<UserMessage[]> {
  return onMain(async () => {
    const rows = (
      await query<{
        id: string; chat_id: string; sender_name: string; sender_username: string;
        body: string; created_at: Date; read_at: Date | null;
        reply_body: string | null; replied_at: Date | null; replied_by: string;
      }>(
        `select id::text as id, chat_id::text as chat_id, sender_name, sender_username, body, created_at, read_at,
                reply_body, replied_at, replied_by
           from public.telegram_user_messages
          order by (read_at is null) desc, created_at desc
          limit $1`,
        [limit],
      )
    ).rows;
    return rows.map((r) => ({
      id: Number(r.id),
      chatId: Number(r.chat_id),
      senderName: r.sender_name,
      senderUsername: r.sender_username,
      body: r.body,
      createdAt: r.created_at.toISOString(),
      read: r.read_at !== null,
      reply: r.reply_body,
      repliedAt: r.replied_at ? r.replied_at.toISOString() : null,
      repliedBy: r.replied_by,
    }));
  });
}

export async function markUserMessageRead(id: number): Promise<void> {
  await onMain(() => query(`update public.telegram_user_messages set read_at = now() where id = $1 and read_at is null`, [id]));
}

/** Foydalanuvchining joriy holati — webhook va xabar yuborish shu orqali tekshiradi. */
export async function getMemberStatus(chatId: number): Promise<MemberStatus> {
  return onMain(async () => {
    const rows = (await query<{ status: MemberStatus }>(`select status from public.telegram_suspensions where chat_id = $1`, [chatId])).rows;
    return rows[0]?.status ?? 'active';
  });
}

export async function rejectPending(chatId: number): Promise<void> {
  await onMain(() => query(`delete from public.telegram_pending_users where chat_id = $1`, [chatId]));
}

export async function markMorningSent(link: TelegramLink, today: string): Promise<void> {
  await onMain(() =>
    query(
      `update public.telegram_links set last_morning_date = $4::date
        where account_kind = $1 and user_id = $2 and branch_db = $3`,
      [link.accountKind, link.userId, link.branchDb, today],
    ),
  );
}
