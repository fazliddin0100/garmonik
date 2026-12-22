import type { QueryResult, QueryResultRow } from 'pg';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { query, queryOne, withTransaction } from '@/lib/db/query';
import { runWithDatabase } from '@/lib/db/request-context';
import {
  PAYMENT_EXPORT_MAX_ROWS,
  PAYMENT_LIST_MAX_LIMIT,
  PAYMENT_TZ,
  type PaymentMethod,
  type PaymentSource,
} from './constants';
import { ensurePaymentsSchema } from './schema';
import type { PaymentCreateInput, PaymentPatchInput } from './validation';

/* ---------- tiplar ---------- */

export type Actor = { id: string; name: string };

export class PaymentError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'PaymentError';
  }
}

export type PaymentDto = {
  id: string;
  paidAt: string;
  amount: number;
  payee: string;
  note: string | null;
  category: string;
  method: PaymentMethod;
  branchId: string;
  receiptUrl: string | null;
  requestId: string | null;
  approvedBy: string | null;
  source: PaymentSource;
  createdBy: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
  /** Kun yopilgandan keyin tahrirlangan (yoki qo'shilgan) — direktorga belgi. */
  changedAfterClose: boolean;
};

export type PaymentFilter = {
  from: string;
  to: string;
  branchId?: string | null;
  category?: string | null;
  method?: PaymentMethod | null;
  q?: string | null;
};

/** Klient (UI) uchun ham ishlatiladi — `components/payments/payments-board.tsx` shu shaklni kutadi. */
export type DayCloseDto = {
  date: string;
  branchId: string;
  closedAt: string;
  closedByName: string;
};

export type CategoryDto = {
  id: string;
  name: string;
  sortOrder: number;
  active: boolean;
};

type Db = { query: <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<QueryResult<R>> };

/* ---------- ichki yordamchilar ---------- */

const DAY_EXPR = `((p.paid_at at time zone '${PAYMENT_TZ}')::date)`;

/** Barcha tanlashlarda bir xil ustunlar (mapRow bilan mos). */
const SELECT_COLS = `
  p.id, p.paid_at, p.amount::text as amount, p.payee, p.note, p.category, p.method,
  p.branch_id, p.receipt_url, p.request_id, p.approved_by, p.source,
  p.created_by_id, p.created_by_name, p.created_at, p.updated_at,
  exists (
    select 1 from public.payment_day_closes c
    where c.day = ${DAY_EXPR} and c.branch_id = p.branch_id and p.updated_at > c.closed_at
  ) as changed_after_close
`;

type PaymentRow = {
  id: string;
  paid_at: Date | string;
  amount: string;
  payee: string;
  note: string | null;
  category: string;
  method: PaymentMethod;
  branch_id: string;
  receipt_url: string | null;
  request_id: string | null;
  approved_by: string | null;
  source: PaymentSource;
  created_by_id: string;
  created_by_name: string;
  created_at: Date | string;
  updated_at: Date | string;
  changed_after_close: boolean;
};

const iso = (v: Date | string) => new Date(v).toISOString();

function mapRow(r: PaymentRow): PaymentDto {
  return {
    id: r.id,
    paidAt: iso(r.paid_at),
    amount: Number(r.amount),
    payee: r.payee,
    note: r.note,
    category: r.category,
    method: r.method,
    branchId: r.branch_id,
    receiptUrl: r.receipt_url,
    requestId: r.request_id,
    approvedBy: r.approved_by,
    source: r.source,
    createdBy: { id: r.created_by_id, name: r.created_by_name },
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    changedAfterClose: Boolean(r.changed_after_close),
  };
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** Filtrlar → WHERE (parametrlar `params` ga qo'shiladi). Faqat o'chirilmaganlar. */
function whereClause(f: PaymentFilter, params: unknown[]): string {
  params.push(f.from, f.to);
  const conds = ['p.deleted_at is null', `${DAY_EXPR} between $1::date and $2::date`];
  if (f.branchId) {
    params.push(f.branchId);
    conds.push(`p.branch_id = $${params.length}`);
  }
  if (f.category) {
    params.push(f.category);
    conds.push(`p.category = $${params.length}`);
  }
  if (f.method) {
    params.push(f.method);
    conds.push(`p.method = $${params.length}`);
  }
  if (f.q) {
    params.push(`%${escapeLike(f.q)}%`);
    const n = params.length;
    conds.push(`(p.payee ilike $${n} or coalesce(p.note, '') ilike $${n})`);
  }
  return `where ${conds.join(' and ')}`;
}

async function categoryIsActive(db: Db, name: string): Promise<boolean> {
  const r = await db.query(`select 1 from public.payment_categories where name = $1 and active = true`, [name]);
  return r.rows.length > 0;
}

async function loadPayment(db: Db, id: string, forUpdate = false): Promise<PaymentDto | null> {
  const r = await db.query<PaymentRow>(
    `select ${SELECT_COLS} from public.payments p where p.id = $1 and p.deleted_at is null${forUpdate ? ' for update' : ''}`,
    [id],
  );
  return r.rows[0] ? mapRow(r.rows[0]) : null;
}

async function audit(
  db: Db,
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'CLOSE_DAY' | 'CATEGORY_CREATE' | 'CATEGORY_UPDATE',
  actor: Actor,
  paymentId: string | null,
  before: unknown,
  after: unknown,
) {
  await db.query(
    `insert into public.payment_audit_log (payment_id, action, actor_id, actor_name, before_data, after_data)
     values ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
    [paymentId, action, actor.id, actor.name, before === null ? null : JSON.stringify(before), after === null ? null : JSON.stringify(after)],
  );
}

/**
 * Barcha «Тўловлар» so'rovlari shu funksiya orqali o'tadi: ma'lumot ASOSIY bazada,
 * jadvallar mavjudligi kafolatlanadi.
 */
export function inMainDatabase<T>(fn: () => Promise<T>): Promise<T> {
  return runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensurePaymentsSchema();
    return fn();
  });
}

/* ---------- to'lovlar ---------- */

export async function listPayments(
  f: PaymentFilter,
  opts: { limit: number; offset: number },
): Promise<{ items: PaymentDto[]; count: number; total: number }> {
  const limit = Math.min(Math.max(1, opts.limit), PAYMENT_LIST_MAX_LIMIT);
  const offset = Math.max(0, opts.offset);

  const params: unknown[] = [];
  const where = whereClause(f, params);

  const agg = await queryOne<{ count: number; total: string }>(
    `select count(*)::int as count, coalesce(sum(p.amount), 0)::text as total from public.payments p ${where}`,
    params,
  );

  const listParams = [...params, limit, offset];
  const rows = await query<PaymentRow>(
    `select ${SELECT_COLS} from public.payments p ${where}
     order by p.paid_at desc, p.id desc
     limit $${listParams.length - 1} offset $${listParams.length}`,
    listParams,
  );

  return {
    items: rows.rows.map(mapRow),
    count: agg?.count ?? 0,
    total: Number(agg?.total ?? 0),
  };
}

export async function getPayment(id: string): Promise<PaymentDto | null> {
  return loadPayment({ query }, id);
}

export async function createPayment(input: PaymentCreateInput, actor: Actor, source: PaymentSource = 'WEB'): Promise<PaymentDto> {
  return withTransaction(async (client) => {
    if (!(await categoryIsActive(client, input.category))) {
      throw new PaymentError(422, 'Bunday tur yo‘q yoki o‘chirilgan — avval Созламаларда қўшинг');
    }
    const ins = await client.query<{ id: string }>(
      `insert into public.payments
         (paid_at, amount, payee, note, category, method, branch_id, receipt_url, request_id, approved_by,
          source, created_by_id, created_by_name)
       values (coalesce($1::timestamptz, now()), $2, $3, $4, $5, $6, $7, $8, $9::uuid, $10, $11, $12, $13)
       returning id`,
      [
        input.paidAt ?? null,
        input.amount,
        input.payee,
        input.note,
        input.category,
        input.method,
        input.branchId,
        input.receiptUrl,
        input.requestId,
        input.approvedBy,
        source,
        actor.id,
        actor.name,
      ],
    );
    const id = ins.rows[0].id;
    const after = await loadPayment(client, id);
    await audit(client, 'CREATE', actor, id, null, after);
    return after!;
  });
}

export async function updatePayment(id: string, patch: PaymentPatchInput, actor: Actor): Promise<PaymentDto> {
  return withTransaction(async (client) => {
    const before = await loadPayment(client, id, true);
    if (!before) throw new PaymentError(404, 'Тўлов topilmadi');

    if (patch.category !== undefined && !(await categoryIsActive(client, patch.category))) {
      throw new PaymentError(422, 'Bunday tur yo‘q yoki o‘chirilgan');
    }

    const next = {
      paidAt: patch.paidAt ?? before.paidAt,
      amount: patch.amount ?? before.amount,
      payee: patch.payee ?? before.payee,
      note: patch.note !== undefined ? patch.note : before.note,
      category: patch.category ?? before.category,
      method: patch.method ?? before.method,
      branchId: patch.branchId ?? before.branchId,
      receiptUrl: patch.receiptUrl !== undefined ? patch.receiptUrl : before.receiptUrl,
      requestId: patch.requestId !== undefined ? patch.requestId : before.requestId,
      approvedBy: patch.approvedBy !== undefined ? patch.approvedBy : before.approvedBy,
    };

    await client.query(
      `update public.payments set
         paid_at = $2::timestamptz, amount = $3, payee = $4, note = $5, category = $6, method = $7,
         branch_id = $8, receipt_url = $9, request_id = $10::uuid, approved_by = $11, updated_at = now()
       where id = $1`,
      [
        id,
        next.paidAt,
        next.amount,
        next.payee,
        next.note,
        next.category,
        next.method,
        next.branchId,
        next.receiptUrl,
        next.requestId,
        next.approvedBy,
      ],
    );

    const after = await loadPayment(client, id);
    await audit(client, 'UPDATE', actor, id, before, after);
    return after!;
  });
}

export async function deletePayment(id: string, actor: Actor): Promise<void> {
  await withTransaction(async (client) => {
    const before = await loadPayment(client, id, true);
    if (!before) throw new PaymentError(404, 'Тўлов topilmadi');
    await client.query(`update public.payments set deleted_at = now(), updated_at = now() where id = $1`, [id]);
    await audit(client, 'DELETE', actor, id, before, null);
  });
}

/* ---------- hisobot ---------- */

export async function paymentSummary(f: PaymentFilter) {
  const params: unknown[] = [];
  const where = whereClause(f, params);

  const totals = await queryOne<{ count: number; total: string; max: string }>(
    `select count(*)::int as count, coalesce(sum(p.amount), 0)::text as total, coalesce(max(p.amount), 0)::text as max
     from public.payments p ${where}`,
    params,
  );

  const biggestRow = await query<PaymentRow>(
    `select ${SELECT_COLS} from public.payments p ${where} order by p.amount desc, p.paid_at desc limit 1`,
    params,
  );

  const byCategory = await query<{ category: string; total: string; count: number }>(
    `select p.category, sum(p.amount)::text as total, count(*)::int as count
     from public.payments p ${where} group by p.category order by sum(p.amount) desc`,
    params,
  );

  const byMethod = await query<{ method: PaymentMethod; total: string; count: number }>(
    `select p.method, sum(p.amount)::text as total, count(*)::int as count
     from public.payments p ${where} group by p.method`,
    params,
  );

  const byBranch = await query<{ branch_id: string; total: string; count: number }>(
    `select p.branch_id, sum(p.amount)::text as total, count(*)::int as count
     from public.payments p ${where} group by p.branch_id order by sum(p.amount) desc`,
    params,
  );

  const topPayees = await query<{ payee: string; total: string; count: number }>(
    `select p.payee, sum(p.amount)::text as total, count(*)::int as count
     from public.payments p ${where} group by p.payee order by sum(p.amount) desc limit 7`,
    params,
  );

  const closeParams: unknown[] = [f.from, f.to];
  let closeBranch = '';
  if (f.branchId) {
    closeParams.push(f.branchId);
    closeBranch = ` and branch_id = $3`;
  }
  const closes = await query<{ day: string; branch_id: string; closed_at: Date | string; closed_by_name: string }>(
    `select to_char(day, 'YYYY-MM-DD') as day, branch_id, closed_at, closed_by_name
     from public.payment_day_closes where day between $1::date and $2::date${closeBranch}
     order by day desc`,
    closeParams,
  );

  const num = (v: string | number) => Number(v);
  return {
    count: totals?.count ?? 0,
    total: num(totals?.total ?? 0),
    maxPayment: biggestRow.rows[0] ? mapRow(biggestRow.rows[0]) : null,
    maxAmount: num(totals?.max ?? 0),
    byCategory: byCategory.rows.map((r) => ({ category: r.category, total: num(r.total), count: r.count })),
    byMethod: byMethod.rows.map((r) => ({ method: r.method, total: num(r.total), count: r.count })),
    byBranch: byBranch.rows.map((r) => ({ branchId: r.branch_id, total: num(r.total), count: r.count })),
    topPayees: topPayees.rows.map((r) => ({ payee: r.payee, total: num(r.total), count: r.count })),
    closes: closes.rows.map((r) => ({
      date: r.day,
      branchId: r.branch_id,
      closedAt: iso(r.closed_at),
      closedByName: r.closed_by_name,
    })),
  };
}

/** Ko'rish uchun barcha filtrlangan yozuvlar (CSV eksport). */
export async function paymentsForExport(f: PaymentFilter): Promise<PaymentDto[]> {
  const params: unknown[] = [];
  const where = whereClause(f, params);
  params.push(PAYMENT_EXPORT_MAX_ROWS + 1);
  const rows = await query<PaymentRow>(
    `select ${SELECT_COLS} from public.payments p ${where} order by p.paid_at asc, p.id asc limit $${params.length}`,
    params,
  );
  if (rows.rows.length > PAYMENT_EXPORT_MAX_ROWS) {
    throw new PaymentError(413, `Juda ko‘p yozuv (${PAYMENT_EXPORT_MAX_ROWS}+). Sanani toraytiring`);
  }
  return rows.rows.map(mapRow);
}

/* ---------- kunni yopish ---------- */

export async function getDayClose(date: string, branchId: string): Promise<DayCloseDto | null> {
  const r = await query<{ day: string; branch_id: string; closed_at: Date | string; closed_by_name: string }>(
    `select to_char(day, 'YYYY-MM-DD') as day, branch_id, closed_at, closed_by_name
     from public.payment_day_closes where day = $1::date and branch_id = $2`,
    [date, branchId],
  );
  const row = r.rows[0];
  return row ? { date: row.day, branchId: row.branch_id, closedAt: iso(row.closed_at), closedByName: row.closed_by_name } : null;
}

/** Kunni yopadi. Allaqachon yopilgan bo'lsa — mavjud yozuvni qaytaradi (idempotent). */
export async function closeDay(date: string, branchId: string, actor: Actor): Promise<{ close: DayCloseDto; created: boolean }> {
  return withTransaction(async (client) => {
    const existing = await client.query<{ day: string; branch_id: string; closed_at: Date | string; closed_by_name: string }>(
      `select to_char(day, 'YYYY-MM-DD') as day, branch_id, closed_at, closed_by_name
       from public.payment_day_closes where day = $1::date and branch_id = $2 for update`,
      [date, branchId],
    );
    if (existing.rows[0]) {
      const row = existing.rows[0];
      return {
        created: false,
        close: { date: row.day, branchId: row.branch_id, closedAt: iso(row.closed_at), closedByName: row.closed_by_name },
      };
    }

    const totals = await client.query<{ count: number; total: string }>(
      `select count(*)::int as count, coalesce(sum(p.amount), 0)::text as total
       from public.payments p
       where p.deleted_at is null and p.branch_id = $2 and ${DAY_EXPR} = $1::date`,
      [date, branchId],
    );

    const ins = await client.query<{ day: string; branch_id: string; closed_at: Date | string; closed_by_name: string }>(
      `insert into public.payment_day_closes (day, branch_id, closed_by_id, closed_by_name)
       values ($1::date, $2, $3, $4)
       returning to_char(day, 'YYYY-MM-DD') as day, branch_id, closed_at, closed_by_name`,
      [date, branchId, actor.id, actor.name],
    );
    const row = ins.rows[0];
    const close: DayCloseDto = { date: row.day, branchId: row.branch_id, closedAt: iso(row.closed_at), closedByName: row.closed_by_name };
    await audit(client, 'CLOSE_DAY', actor, null, null, {
      ...close,
      count: totals.rows[0]?.count ?? 0,
      total: Number(totals.rows[0]?.total ?? 0),
    });
    return { created: true, close };
  });
}

/* ---------- tўлов turlari (kategoriyalar) ---------- */

export async function listCategories(includeInactive: boolean): Promise<CategoryDto[]> {
  const r = await query<{ id: string; name: string; sort_order: number; active: boolean }>(
    `select id, name, sort_order, active from public.payment_categories
     ${includeInactive ? '' : 'where active = true'}
     order by sort_order asc, name asc`,
  );
  return r.rows.map((x) => ({ id: x.id, name: x.name, sortOrder: x.sort_order, active: x.active }));
}

export async function createCategory(name: string, sortOrder: number | undefined, actor: Actor): Promise<CategoryDto> {
  return withTransaction(async (client) => {
    try {
      const r = await client.query<{ id: string; name: string; sort_order: number; active: boolean }>(
        `insert into public.payment_categories (name, sort_order)
         values ($1, coalesce($2::int, (select coalesce(max(sort_order), 0) + 10 from public.payment_categories)))
         returning id, name, sort_order, active`,
        [name, sortOrder ?? null],
      );
      const row = r.rows[0];
      const dto = { id: row.id, name: row.name, sortOrder: row.sort_order, active: row.active };
      await audit(client, 'CATEGORY_CREATE', actor, null, null, dto);
      return dto;
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new PaymentError(409, 'Bunday tur allaqachon bor');
      throw error;
    }
  });
}

export async function updateCategory(
  id: string,
  patch: { name?: string; sortOrder?: number; active?: boolean },
  actor: Actor,
): Promise<CategoryDto> {
  return withTransaction(async (client) => {
    const cur = await client.query<{ id: string; name: string; sort_order: number; active: boolean }>(
      `select id, name, sort_order, active from public.payment_categories where id = $1::uuid for update`,
      [id],
    );
    const old = cur.rows[0];
    if (!old) throw new PaymentError(404, 'Tur topilmadi');

    try {
      const r = await client.query<{ id: string; name: string; sort_order: number; active: boolean }>(
        `update public.payment_categories set name = $2, sort_order = $3, active = $4
         where id = $1::uuid returning id, name, sort_order, active`,
        [id, patch.name ?? old.name, patch.sortOrder ?? old.sort_order, patch.active ?? old.active],
      );
      const row = r.rows[0];
      // Nomi o'zgarsa — tarixiy yozuvlar ham yangi nom bilan bog'lansin.
      if (row.name !== old.name) {
        await client.query(`update public.payments set category = $2 where category = $1`, [old.name, row.name]);
      }
      const dto = { id: row.id, name: row.name, sortOrder: row.sort_order, active: row.active };
      await audit(client, 'CATEGORY_UPDATE', actor, null, { name: old.name, sortOrder: old.sort_order, active: old.active }, dto);
      return dto;
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new PaymentError(409, 'Bunday tur allaqachon bor');
      throw error;
    }
  });
}
