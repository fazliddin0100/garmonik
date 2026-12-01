-- Қалқонсимон без УЗИ кўриги (Тезкор 5.14, tiroid_usi.js): ҳар бир қабулдаги УЗИ — алоҳида қатор.
-- Қабул сақланганда (episodes API) ёзилади, қабул ўчирилса — бирга ўчади.
-- Киритилган ўлчамлар ва тайёр хулоса шифрланган (data_enc); очиқ устунлар — фақат рақамлар (динамика ва ҳисобот учун).
create table if not exists public.gormonik_tiroid_uzi (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.gormonik_tashxis_patients (id) on delete cascade,
  episode_id uuid not null references public.gormonik_tashxis_episodes (id) on delete cascade,
  hajm numeric(6, 1),
  tirads smallint check (tirads between 1 and 5),
  tugun_mm smallint,
  tugun_soni smallint not null default 0,
  ait boolean not null default false,
  tab boolean not null default false,
  otkir boolean not null default false,
  limfa text not null default '' check (limfa in ('', 'norma', 'katta', 'shubha')),
  data_enc text not null,
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_tiroid_uzi_episode_unique unique (episode_id)
);
create index if not exists gormonik_tiroid_uzi_patient_idx
  on public.gormonik_tiroid_uzi (clinic_id, patient_id, created_at desc);
alter table public.gormonik_tiroid_uzi enable row level security;
