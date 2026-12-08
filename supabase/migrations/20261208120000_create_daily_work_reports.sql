-- Kunlik ish hisobotlari: barcha rollar kun oxirida yuboradi, bosh shifokor tizim ma'lumoti bilan solishtiradi.
create table if not exists public.daily_work_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null,
  account_kind text not null check (account_kind in ('staff', 'admin', 'kassa')),
  user_id text not null,
  user_name text not null default '',
  role text not null default '',
  role_label text not null default '',
  category text not null default 'general' check (category in ('doctor', 'cashier', 'general')),
  clinic_id text,
  branch_db text not null default '',
  payload jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_work_reports_one_per_day unique (account_kind, branch_db, user_id, report_date)
);
create index if not exists daily_work_reports_date_idx on public.daily_work_reports (report_date desc);
alter table public.daily_work_reports enable row level security;
