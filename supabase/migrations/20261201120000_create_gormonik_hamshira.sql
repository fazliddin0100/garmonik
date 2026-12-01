-- «Ҳамшира — анамнез» (Tezkor 5.12, hamshira/hamshira_anamnez.html 4.1) — server bazasi.
-- Planshetdagi localStorage o'rniga: bemor bazasi (takroriy ko'rik uchun), qabul yozuvlari, qoralama
-- va shifokorga yuborilganlar. Bemor ma'lumoti shifrlangan (AES-256-GCM, lib/gormonik-tashxis/crypto.ts),
-- qidiruv — ko'r indeks (HMAC) orqali. lib/gormonik-tashxis/hamshira.ts dagi MIGRATION_SQL bilan bir xil.

-- Bemor bazasi: bitta bemor = bitta yozuv {pid, p, baseline, visits}
create table if not exists public.gormonik_hamshira_bemorlar (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  pid_token text not null,
  data_enc text not null,
  search_tokens text[] not null default '{}',
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  visit_count int not null default 0,
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_hamshira_bemorlar_pid_unique unique (clinic_id, pid_token)
);
create index if not exists gormonik_hamshira_bemorlar_recent_idx
  on public.gormonik_hamshira_bemorlar (clinic_id, updated_at desc);
create index if not exists gormonik_hamshira_bemorlar_tokens_idx
  on public.gormonik_hamshira_bemorlar using gin (search_tokens);

-- Har bir to'ldirilgan anamnez (dasturdagi to'liq holat) — keyin qayta ko'rish va tekshirish uchun
create table if not exists public.gormonik_hamshira_qabullar (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  rec_id text not null,
  data_enc text not null,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_hamshira_qabullar_rec_unique unique (clinic_id, rec_id)
);

-- Hamshiraning tugallanmagan anamnezi (qoralama) — har bir xodimga bittadan, brauzerda emas
create table if not exists public.gormonik_hamshira_qoralama (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id text not null,
  data_enc text not null,
  updated_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);

-- Shifokorga yuborilganlar (HAMSHIRA_YUBOR): birinchi qabul va takroriy ko'rik / chiqish
create table if not exists public.gormonik_hamshira_yuborish (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  tur text not null check (tur in ('hamshira_qabul', 'hamshira_kuzatuv')),
  rec_id text not null default '',
  pid_token text not null default '',
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  payload_enc text not null,
  search_tokens text[] not null default '{}',
  qizil_soni int not null default 0,
  created_by text not null default '',
  created_by_name text not null default '',
  linked_by text not null default '',
  linked_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists gormonik_hamshira_yuborish_patient_idx
  on public.gormonik_hamshira_yuborish (clinic_id, patient_id, created_at desc);
create index if not exists gormonik_hamshira_yuborish_recent_idx
  on public.gormonik_hamshira_yuborish (clinic_id, created_at desc);
create index if not exists gormonik_hamshira_yuborish_tokens_idx
  on public.gormonik_hamshira_yuborish using gin (search_tokens);

alter table public.gormonik_hamshira_bemorlar enable row level security;
alter table public.gormonik_hamshira_qabullar enable row level security;
alter table public.gormonik_hamshira_qoralama enable row level security;
alter table public.gormonik_hamshira_yuborish enable row level security;
