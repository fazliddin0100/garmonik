-- Gormonik Жамоа — директор (бош шифокор) учун жамоа бошқаруви. Жадваллар ФАҚАТ асосий базада.
create table if not exists public.jamoa_branches (
  id text primary key,
  name text not null,
  beds integer not null default 0,
  deputy_id uuid,
  sort integer not null default 0
);
create table if not exists public.jamoa_employees (
  id uuid primary key default gen_random_uuid(),
  key text unique,
  full_name text not null,
  role text not null default '',
  branch_id text references public.jamoa_branches(id),
  manager_id uuid references public.jamoa_employees(id),
  is_director boolean not null default false,
  is_leader boolean not null default false,
  scope text not null default 'SELF' check (scope in ('ALL','BRANCH','TEAM','SELF')),
  personal_line boolean not null default false,
  command_cats text[] not null default '{}',
  telegram_id bigint unique,
  invite_code text unique,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.jamoa_plan_items (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  title text not null,
  time text not null default '09:00',
  freq text not null default 'DAILY' check (freq in ('DAILY','WEEKLY','MONTHLY')),
  weekday integer,
  monthday integer,
  metric_label text,
  critical boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists jamoa_plan_items_emp_idx on public.jamoa_plan_items (employee_id, active);
create table if not exists public.jamoa_tasks (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  kind text not null default 'PLAN' check (kind in ('PLAN','ADHOC')),
  plan_item_id uuid references public.jamoa_plan_items(id),
  date text not null,
  due_date text not null,
  due_time text not null default '17:00',
  title text not null,
  metric_label text,
  critical boolean not null default false,
  line text not null default 'WORK' check (line in ('WORK','PERSONAL')),
  status text not null default 'PENDING' check (status in ('PENDING','DONE','PARTIAL','NOT_DONE')),
  value text,
  comment text,
  assigned_by_id uuid references public.jamoa_employees(id),
  asked_at timestamptz,
  reminded_at timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists jamoa_tasks_plan_date_uq on public.jamoa_tasks (plan_item_id, date) where plan_item_id is not null;
create index if not exists jamoa_tasks_emp_date_idx on public.jamoa_tasks (employee_id, date);
create index if not exists jamoa_tasks_due_idx on public.jamoa_tasks (due_date, status);
create table if not exists public.jamoa_daily_reports (
  employee_id uuid not null references public.jamoa_employees(id),
  date text not null,
  submitted_at timestamptz,
  numbers jsonb not null default '{}'::jsonb,
  win text,
  problem text,
  note text,
  morning_top3 text[] not null default '{}',
  photo_file_id text,
  ai_parsed jsonb,
  primary key (employee_id, date)
);
create table if not exists public.jamoa_questions (
  id uuid primary key default gen_random_uuid(),
  to_id uuid not null references public.jamoa_employees(id),
  from_id uuid references public.jamoa_employees(id),
  kind text not null default 'QUESTION' check (kind in ('QUESTION','TASK')),
  text text not null,
  command_key text,
  task_id uuid references public.jamoa_tasks(id),
  answer text,
  answered_at timestamptz,
  tg_message_id bigint,
  recurring_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists jamoa_questions_to_idx on public.jamoa_questions (to_id, created_at desc);
create table if not exists public.jamoa_recurring_questions (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  text text not null,
  time text not null default '18:00',
  active boolean not null default true,
  last_sent_date text,
  created_at timestamptz not null default now()
);
create table if not exists public.jamoa_issues (
  id uuid primary key default gen_random_uuid(),
  branch_id text references public.jamoa_branches(id),
  raised_by_id uuid references public.jamoa_employees(id),
  owner_id uuid references public.jamoa_employees(id),
  task_id uuid references public.jamoa_tasks(id),
  title text not null,
  severity integer not null default 0,
  source text not null default 'task',
  due_at timestamptz not null default now(),
  status text not null default 'OPEN' check (status in ('OPEN','ESCALATED','SNOOZED','RESOLVED')),
  escalated_at timestamptz,
  snoozed_until timestamptz,
  director_action text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists jamoa_issues_task_uq on public.jamoa_issues (task_id) where task_id is not null;
create index if not exists jamoa_issues_status_idx on public.jamoa_issues (status, due_at);
create table if not exists public.jamoa_promises (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  text text not null,
  due_at timestamptz not null,
  source text not null default 'report',
  status text not null default 'OPEN' check (status in ('OPEN','KEPT','BROKEN')),
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.jamoa_kpis (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  name text not null,
  unit text not null default '',
  target numeric,
  higher_is_better boolean not null default true,
  period text not null default 'DAY' check (period in ('DAY','WEEK','MONTH')),
  sort integer not null default 0
);
create table if not exists public.jamoa_kpi_values (
  kpi_id uuid not null references public.jamoa_kpis(id) on delete cascade,
  date text not null,
  value numeric,
  raw text,
  primary key (kpi_id, date)
);
create table if not exists public.jamoa_weekly_reviews (
  employee_id uuid not null references public.jamoa_employees(id),
  week_start text not null,
  avg numeric,
  green integer not null default 0,
  yellow integer not null default 0,
  red integer not null default 0,
  missing integer not null default 0,
  late integer not null default 0,
  recommendation text not null default 'NONE',
  self_assessment integer,
  next_week_plan text,
  decision text,
  approved boolean not null default false,
  approved_at timestamptz,
  primary key (employee_id, week_start)
);
create table if not exists public.jamoa_one_on_ones (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  date text not null,
  agenda jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.jamoa_improvement_plans (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.jamoa_employees(id),
  start_date text not null,
  end_date text not null,
  goals jsonb not null default '[]'::jsonb,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','PASSED','FAILED')),
  created_at timestamptz not null default now()
);
create table if not exists public.jamoa_summaries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('DAILY','WEEKLY','VERDICT','PERSON_NOTE')),
  date text not null,
  scope text not null default '',
  text text not null default '',
  data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists jamoa_summaries_idx on public.jamoa_summaries (kind, date, scope);
create table if not exists public.jamoa_bot_sessions (
  telegram_id bigint primary key,
  state jsonb not null default '{"step":"idle"}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.jamoa_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.jamoa_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor text not null default '',
  action text not null,
  entity text not null default '',
  entity_id text,
  label text not null default '',
  before jsonb,
  payload jsonb,
  undone boolean not null default false,
  at timestamptz not null default now()
);
create index if not exists jamoa_audit_at_idx on public.jamoa_audit_log (at desc);
