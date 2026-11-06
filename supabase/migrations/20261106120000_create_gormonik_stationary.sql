-- Gormonik Plus — «Стационар» bo'limi: kurs bo'yicha davolash rejalari va endokrin shoshilinch tayinlash varaqalari.
-- Bemor F.I.Sh., ko'rsatkichlar, tashxislar va reja AES-256-GCM bilan shifrlanadi (lib/gormonik-tashxis/crypto.ts);
-- ochiq ustunlarda faqat tur, protokol kaliti, kunlar soni, holat va shifokor.
-- Protokollar tasdig'i: doctor_gormonik_settings jadvalida «tashxis:stationary» kaliti bilan.
-- Bog'liqlik: 20261104180000_create_gormonik_tashxis_episodes.sql (gormonik_tashxis_patients).

create table if not exists public.gormonik_stationary_sheets (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  kind text not null check (kind in ('course', 'emergency')),
  protocol_key text not null default '',
  course_days int check (course_days is null or course_days between 1 and 60),
  status text not null default 'draft' check (status in ('draft', 'issued')),
  payload_enc text not null,
  doctor_user_id text not null default '',
  doctor_name text not null default '',
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_stationary_sheets_clinic_idx
  on public.gormonik_stationary_sheets (clinic_id, updated_at desc);
create index if not exists gormonik_stationary_sheets_patient_idx
  on public.gormonik_stationary_sheets (patient_id, updated_at desc);

alter table public.gormonik_stationary_sheets enable row level security;
