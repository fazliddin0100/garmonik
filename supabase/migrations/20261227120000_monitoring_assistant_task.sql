-- «Қатъий назорат»: ассистентга топшириқ матни (карточка каби шифрланган) ва қўнғироқ санаси.
-- Филиал учун мавжуд branch_id ишлатилади. Эски ёзувларда янги майдонлар бўш қолади.
alter table public.strict_monitoring add column if not exists assistant_task_enc text;
alter table public.strict_monitoring add column if not exists call_date date;
create index if not exists strict_monitoring_call_idx
  on public.strict_monitoring (clinic_id, call_date) where status not in ('completed', 'cancelled');
