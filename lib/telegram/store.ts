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
`;

let schemaReady = false;

export type LinkTarget = {
  accountKind: string;
  userId: string;
  branchDb: string;
  userName: string;
  category: DailyReportCategory;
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
         (code, account_kind, user_id, branch_db, user_name, category, expires_at)
       values ($1, $2, $3, $4, $5, $6, now() + interval '15 minutes')`,
      [code, target.accountKind, target.userId, target.branchDb, target.userName, target.category],
    );
  });
}

/** Kodni tekshiradi; to'g'ri bo'lsa ulanishni yozadi va kodni o'chiradi. */
export async function consumeLinkCode(code: string, chatId: number): Promise<LinkTarget | null> {
  return onMain(async () => {
    const row = (
      await query<{
        account_kind: string; user_id: string; branch_db: string; user_name: string; category: DailyReportCategory;
      }>(
        `delete from public.telegram_link_codes
          where code = $1 and expires_at > now()
          returning account_kind, user_id, branch_db, user_name, category`,
        [code],
      )
    ).rows[0];
    if (!row) return null;
    await query(
      `insert into public.telegram_links
         (account_kind, user_id, branch_db, user_name, category, chat_id)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (account_kind, user_id, branch_db)
       do update set chat_id = excluded.chat_id, user_name = excluded.user_name,
                     category = excluded.category, linked_at = now()`,
      [row.account_kind, row.user_id, row.branch_db, row.user_name, row.category, chatId],
    );
    return {
      accountKind: row.account_kind,
      userId: row.user_id,
      branchDb: row.branch_db,
      userName: row.user_name,
      category: row.category,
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
          where last_morning_date is distinct from $1::date`,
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
          where not exists (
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

export async function markMorningSent(link: TelegramLink, today: string): Promise<void> {
  await onMain(() =>
    query(
      `update public.telegram_links set last_morning_date = $4::date
        where account_kind = $1 and user_id = $2 and branch_db = $3`,
      [link.accountKind, link.userId, link.branchDb, today],
    ),
  );
}
