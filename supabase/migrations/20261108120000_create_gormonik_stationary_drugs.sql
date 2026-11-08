-- Gormonik Plus — «Стационар дорилари» базаси (ТЗ 2А).
-- Стационар режаси ФАҚАТ шу базадаги дорилардан тузилади; амбулатор «Дорилар рўйхати» (gormonik_tashxis_drugs) дан АЛОҲИДА.
-- Ёзиш — муҳаррир (бош шифокор) ёки катта ҳамшира; ўқиш — шифокорлар.

create table if not exists public.gormonik_stationary_drugs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  inn text not null,
  savdo text not null default '',
  shakl text not null default 'ампула',
  kuch text not null default '',
  yol text[] not null default '{}',
  guruh text not null default '',
  dalil text not null default 'B' check (dalil in ('A', 'B', 'C')),
  qarshi text not null default '',
  eritma_mos text not null default '',
  narx numeric(14, 2) not null default 0 check (narx >= 0),
  qoldiq int check (qoldiq is null or qoldiq >= 0),
  faol boolean not null default true,
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_stationary_drugs_clinic_idx
  on public.gormonik_stationary_drugs (clinic_id, lower(inn));

alter table public.gormonik_stationary_drugs enable row level security;
