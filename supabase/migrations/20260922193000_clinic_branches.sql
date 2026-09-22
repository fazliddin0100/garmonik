create table if not exists public.clinic_branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  database_name text not null unique,
  admin_login text not null,
  created_at timestamptz not null default now()
);

create index if not exists clinic_branches_created_at
  on public.clinic_branches (created_at desc);
