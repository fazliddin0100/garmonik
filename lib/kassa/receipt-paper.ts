import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { verifySessionToken } from "@/lib/auth/session-jwt";
import { getMainDatabaseUrl } from "@/lib/db/pool";
import { query, queryOne } from "@/lib/db/query";
import { getClinicAddress } from "./receipt-branding";
import { getActiveDatabaseName, runWithDatabase } from "@/lib/db/request-context";
import {
  DEFAULT_RECEIPT_PAPER_WIDTH,
  parseReceiptPaperWidth,
  type ReceiptPaperWidth,
} from "./receipt-paper-shared";

/**
 * Filial bo'yicha chek qog'ozi kengligi (58 / 80 mm).
 * Asosiy bazada (`public.kassa_receipt_settings`) saqlanadi — brauzer localStorage ishlatilmaydi.
 * Kalit: filial bazasining nomi, asosiy baza (Buxoro) uchun `main`.
 * Yozuv bo'lmasa — hozirgi 80 mm format (hech narsa o'zgarmaydi).
 */

const MAIN_BRANCH_KEY = "main";

let tableReady: Promise<void> | null = null;

async function ensureTable(): Promise<void> {
  if (!tableReady) {
    tableReady = query(
      `create table if not exists public.kassa_receipt_settings (
         branch_key text primary key,
         paper_width integer check (paper_width in (58, 80)),
         address text,
         updated_at timestamptz not null default now()
       )`,
    )
      .then(() =>
        query(
          `alter table public.kassa_receipt_settings
             add column if not exists address text,
             alter column paper_width drop not null`,
        ),
      )
      .then(() => undefined)
      .catch((error) => {
        tableReady = null;
        throw error;
      });
  }
  await tableReady;
}

export function branchKeyFor(databaseName: string | null | undefined): string {
  return databaseName?.trim() || MAIN_BRANCH_KEY;
}

/** Joriy so'rovga bog'langan baza (getSession/bindSessionDatabase dan keyin). */
export function activeBranchKey(): string {
  return branchKeyFor(getActiveDatabaseName());
}

/** Layout kabi joylarda: sessiya cookie'sidan filial kaliti. */
export async function branchKeyFromCookie(): Promise<string> {
  try {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    return branchKeyFor(session?.databaseName);
  } catch {
    return MAIN_BRANCH_KEY;
  }
}

/** Bazadagi aniq sozlama; yo'q bo'lsa `null`. */
export async function getReceiptPaperSetting(branchKey: string): Promise<ReceiptPaperWidth | null> {
  try {
    return await runWithDatabase(getMainDatabaseUrl(), async () => {
      await ensureTable();
      const row = await queryOne<{ paper_width: number | null }>(
        `select paper_width from public.kassa_receipt_settings where branch_key = $1`,
        [branchKey],
      );
      return row ? parseReceiptPaperWidth(row.paper_width) : null;
    });
  } catch {
    return null;
  }
}

export async function setReceiptPaperSetting(
  branchKey: string,
  width: ReceiptPaperWidth | null,
): Promise<void> {
  await runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensureTable();
    await query(
      `insert into public.kassa_receipt_settings (branch_key, paper_width, updated_at)
       values ($1, $2, now())
       on conflict (branch_key) do update
         set paper_width = excluded.paper_width, updated_at = now()`,
      [branchKey, width],
    );
  });
}

/** Filial uchun saqlangan chek manzili; yozilmagan bo'lsa `null`. */
export async function getReceiptAddressSetting(branchKey: string): Promise<string | null> {
  try {
    return await runWithDatabase(getMainDatabaseUrl(), async () => {
      await ensureTable();
      const row = await queryOne<{ address: string | null }>(
        `select address from public.kassa_receipt_settings where branch_key = $1`,
        [branchKey],
      );
      return row?.address?.trim() || null;
    });
  } catch {
    return null;
  }
}

export async function setReceiptAddressSetting(branchKey: string, address: string | null): Promise<void> {
  await runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensureTable();
    await query(
      `insert into public.kassa_receipt_settings (branch_key, address, updated_at)
       values ($1, $2, now())
       on conflict (branch_key) do update
         set address = excluded.address, updated_at = now()`,
      [branchKey, address],
    );
  });
}

/**
 * Chekdagi manzil. .env dagi umumiy manzil faqat asosiy bazaga tegishli —
 * boshqa filial chekiga begona manzil chiqmasligi uchun u yerda faqat o'z sozlamasi ishlatiladi.
 */
export async function receiptAddressFor(branchKey: string): Promise<string> {
  const saved = await getReceiptAddressSetting(branchKey);
  return saved ?? (branchKey === MAIN_BRANCH_KEY ? getClinicAddress() : "");
}

/** Joriy sessiya filialining chek manzili (cookie orqali, layoutlar uchun). */
export async function activeReceiptAddress(): Promise<string> {
  return receiptAddressFor(await branchKeyFromCookie());
}

/** Sozlama yoki standart 80 mm — joriy sessiya filiali uchun (cookie orqali, layoutlar uchun). */
export async function activeReceiptPaperWidth(): Promise<ReceiptPaperWidth> {
  const key = await branchKeyFromCookie();
  return (await getReceiptPaperSetting(key)) ?? DEFAULT_RECEIPT_PAPER_WIDTH;
}
