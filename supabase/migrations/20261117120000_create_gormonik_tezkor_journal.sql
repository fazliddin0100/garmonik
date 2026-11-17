-- Gormonik Plus — «Тезкор» журнали (TZ_Tezkor_bolimi, 7-бўлим).
-- Ҳар бир бланка (Word) тузилганда бир қатор, ИСМСИЗ: қайси режим, протоколлар, МКБ кодлари,
-- шифокор протоколга қўшган ва олиб ташлаган дорилар, қизил огоҳлантиришлар сони, протокол версияси.
-- Ойда бир марта Excel га юкланади (Назорат → «Тезкор журнали»).

create table if not exists public.gormonik_tezkor_journal (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  rejim text not null check (rejim in ('tezkor', 'ai')),
  protokollar text[] not null default '{}',
  mkb text[] not null default '{}',
  qoshilgan_dorilar text[] not null default '{}',
  olingan_dorilar text[] not null default '{}',
  qizil_soni int not null default 0 check (qizil_soni >= 0),
  sariq_soni int not null default 0 check (sariq_soni >= 0),
  versiya text not null default '',
  created_by text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists gormonik_tezkor_journal_clinic_idx
  on public.gormonik_tezkor_journal (clinic_id, created_at desc);

alter table public.gormonik_tezkor_journal enable row level security;
