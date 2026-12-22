import { query } from '@/lib/db/query';
import { DEFAULT_PAYMENT_CATEGORIES } from './constants';

/**
 * «Тўловлар» модули жадваллари — ASOSIY bazada turadi (filial xodimlari ham shu yerga yozadi).
 * Idempotent: `create ... if not exists`, jarayon boshida bir marta ishga tushadi.
 */
export const PAYMENTS_SQL = `
create table if not exists public.payment_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  paid_at timestamptz not null default now(),
  amount bigint not null check (amount > 0),
  payee text not null,
  note text,
  category text not null,
  method text not null check (method in ('CASH', 'CARD', 'TRANSFER')),
  branch_id text not null,
  receipt_url text,
  request_id uuid,
  approved_by text,
  source text not null default 'WEB' check (source in ('BOT_TEXT', 'BOT_PHOTO', 'WEB')),
  created_by_id text not null,
  created_by_name text not null default '',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_paid_at_idx on public.payments (paid_at);
create index if not exists payments_branch_paid_idx on public.payments (branch_id, paid_at);

create table if not exists public.payment_day_closes (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  branch_id text not null,
  closed_by_id text not null,
  closed_by_name text not null default '',
  closed_at timestamptz not null default now(),
  constraint payment_day_closes_one_per_day unique (day, branch_id)
);

create table if not exists public.payment_audit_log (
  id bigserial primary key,
  payment_id uuid,
  action text not null check (action in ('CREATE', 'UPDATE', 'DELETE', 'CLOSE_DAY', 'CATEGORY_CREATE', 'CATEGORY_UPDATE')),
  actor_id text not null,
  actor_name text not null default '',
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payment_audit_payment_idx on public.payment_audit_log (payment_id);
`;

let ready: Promise<void> | null = null;

export function ensurePaymentsSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await query(PAYMENTS_SQL);
      for (const [i, name] of DEFAULT_PAYMENT_CATEGORIES.entries()) {
        await query(
          `insert into public.payment_categories (name, sort_order) values ($1, $2) on conflict (name) do nothing`,
          [name, (i + 1) * 10],
        );
      }
    })().catch((error) => {
      ready = null; // keyingi so'rovda qayta urinadi
      throw error;
    });
  }
  return ready;
}
