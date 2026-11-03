-- Gormonik Plus — «Ташхис ва даво» moduli (shifokor kabineti → Gormonik Plus)
-- Sozlamalar mavjud doctor_gormonik_settings jadvalida («tashxis:» prefiksi bilan) saqlanadi
-- (20261102001000_create_gormonik_plus_doctor_module.sql); qolganlari — yangi jadvallar.

-- Dorilar bazasi (asl dasturdagidek: bir xalqaro nomning bir nechta shakli bo‘lishi mumkin, shuning uchun unique yo‘q).
-- Bo‘sh bo‘lsa, birinchi ochilishda 440 ta dori + eski doctor_gormonik_drugs dagi saqlangan dorilar bilan to‘ldiriladi.
create table if not exists public.gormonik_tashxis_drugs (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  inn text not null,
  trade text not null default '',
  dose text not null default '',
  group_name text not null default '',
  note text not null default '',
  pharmacy boolean not null default false,
  max_months numeric(8, 2),
  max_daily_dose numeric(12, 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_tashxis_drugs_clinic_idx
  on public.gormonik_tashxis_drugs (clinic_id, group_name, inn);

create table if not exists public.doctor_gormonik_settings (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  setting_key text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_by text not null default '',
  updated_at timestamptz not null default now(),
  primary key (clinic_id, setting_key)
);

-- Laboratoriya narxnomasi: Toshkent va Buxoro filiali narxlari
create table if not exists public.gormonik_tashxis_labs (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  name text not null,
  price_tash numeric(14, 2) not null default 0,
  price_bux numeric(14, 2) not null default 0,
  group_name text not null default '',
  prep text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_tashxis_labs_clinic_idx
  on public.gormonik_tashxis_labs (clinic_id, group_name, name);

-- Shifrlangan bemor arxivi. Server faqat shifrlangan matnni (AES-256-GCM) saqlaydi:
-- iv + ct — brauzerda klinika paroli bilan shifrlanadi; pk/sk — HMAC kalitlar (ism ochiq emas).
create table if not exists public.gormonik_tashxis_archive (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  at text not null,
  cat text not null default '',
  pk text not null default '',
  sk text not null default '',
  pending boolean not null default false,
  iv text not null,
  ct text not null,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_tashxis_archive_clinic_at_idx
  on public.gormonik_tashxis_archive (clinic_id, at);

create index if not exists gormonik_tashxis_archive_clinic_pk_idx
  on public.gormonik_tashxis_archive (clinic_id, pk);

-- Bosh shifokor nazorati: har bir shifokor yuklab olgan blankalar (bemor faqat bosh harflari bilan)
create table if not exists public.gormonik_tashxis_blanks (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id text not null,
  records jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);
