-- Gormonik Plus — Тезкор 5.22: «Қандли диабет — қабул листи» (qabul.js) Word + JSON архиви
-- gormonik_stationary_sheets жадвалида kind = 'qabul' сифатида сақланади (payload шифрланган).
-- lib/gormonik-tashxis/stationary-schema.ts ensureQabulKind() билан бир хил.

alter table public.gormonik_stationary_sheets drop constraint if exists gormonik_stationary_sheets_kind_check;
alter table public.gormonik_stationary_sheets
  add constraint gormonik_stationary_sheets_kind_check check (kind in ('course', 'emergency', 'qabul'));
