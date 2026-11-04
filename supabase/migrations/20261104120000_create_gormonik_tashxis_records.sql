create table if not exists public.gormonik_tashxis_records (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  created_by text not null default '',
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists gormonik_tashxis_records_clinic_created_idx
  on public.gormonik_tashxis_records (clinic_id, created_at desc);

