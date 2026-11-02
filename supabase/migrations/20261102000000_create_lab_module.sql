-- Gormonik: Tahlil buyurtmasi moduli uchun jadvallar
-- lab_price_items: laboratoriya narxnomasi
-- lab_orders: shifokor tomonidan buyurilgan tahlillar

create table if not exists public.lab_price_items (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  name        text not null,
  price       numeric(12, 2) not null default 0,
  group_name  text not null default 'Boshqa',
  prep        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists lab_price_items_clinic_id
  on public.lab_price_items (clinic_id);

create index if not exists lab_price_items_clinic_name
  on public.lab_price_items (clinic_id, lower(name));

-- lab_orders: bir ташрифга ёзилган tahlil buyurtmasi
create table if not exists public.lab_orders (
  id              uuid primary key default gen_random_uuid(),
  clinic_id       uuid not null references public.clinics (id) on delete cascade,
  patient_id      uuid references public.patients (id) on delete set null,
  doctor_user_id  uuid,
  patient_name    text not null default '',
  patient_byear   text not null default '',
  complaint       text not null default '',
  objective       text not null default '',
  -- JSON array: [{item_id, name, price, why, zarur, prep}]
  items           jsonb not null default '[]',
  total_price     numeric(12, 2) not null default 0,
  preparation     text not null default '',
  initial_thought text not null default '',
  note            text not null default '',
  status          text not null default 'pending'
    check (status in ('pending', 'done', 'cancelled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists lab_orders_clinic_id
  on public.lab_orders (clinic_id, created_at desc);

create index if not exists lab_orders_patient_id
  on public.lab_orders (patient_id);

create index if not exists lab_orders_doctor_user_id
  on public.lab_orders (doctor_user_id);

-- RLS: faqat servis/admin tomonidan boshqariladi (API orqali)
alter table public.lab_price_items enable row level security;
alter table public.lab_orders enable row level security;
