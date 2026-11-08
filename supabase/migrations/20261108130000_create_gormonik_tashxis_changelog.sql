-- Gormonik Plus «Ташхис ва даво» — Ўзгаришлар журнали (Xavfsiz_joriy_qilish_qollanmasi, 7-бўлим).
-- Ҳар бир чиқаришдан кейин бир қатор: сана, версия, нима ўзгарди, синов натижаси (4-бўлим текшируви, 5 та синов бемори),
-- ким чиқарди ва шифокорларга қисқа хабар. Ёзиш — муҳаррир (бош шифокор), ўқиш — шифокорлар.

create table if not exists public.gormonik_tashxis_changelog (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  released_on date not null default current_date,
  version text not null default '',
  summary text not null,
  doctor_note text not null default '',
  checks jsonb not null default '{}'::jsonb,
  patients_ok int not null default 0 check (patients_ok between 0 and 5),
  released_by text not null default '',
  created_by text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists gormonik_tashxis_changelog_clinic_idx
  on public.gormonik_tashxis_changelog (clinic_id, released_on desc, created_at desc);

alter table public.gormonik_tashxis_changelog enable row level security;
