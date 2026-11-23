-- «Word — русча» (Тезкор 4.2) таржималари — клиника бўйича.
-- Илгари браузерда (localStorage) сақланарди; энди серверда, ҳамма шифокорлар учун битта луғат.
-- lib/gormonik-tashxis/translations-repository.ts ҳам шу жадвални (йўқ бўлса) яратади.
create table if not exists public.gormonik_tashxis_translations (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  src_hash text not null,
  src text not null,
  ru text not null,
  created_by text not null default '',
  updated_at timestamptz not null default now(),
  primary key (clinic_id, src_hash)
);

create index if not exists gormonik_tashxis_translations_updated_idx
  on public.gormonik_tashxis_translations (clinic_id, updated_at desc);
