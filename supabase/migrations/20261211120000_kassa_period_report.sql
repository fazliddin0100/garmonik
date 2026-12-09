-- Oy yopilganda o'sha oy hisobotining muzlatilgan nusxasi (PDF shu ma'lumotdan tuziladi).
-- Runtime'da ham qo'llanadi: lib/kassa/ensure-ledger-schema.ts
alter table kassa.period_closes
  add column if not exists report jsonb;
