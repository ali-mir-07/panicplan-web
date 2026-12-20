-- PanicPlan Web — Initial schema (Phase P3)
-- Paste this file into the Supabase Dashboard > SQL Editor and run it once.
-- Prerequisite: enable Authentication > Sign In / Providers > Anonymous Sign-Ins.
-- All tables enforce Row Level Security scoped to auth.uid().

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'Exam',
  deadline_at timestamptz not null,
  hours_per_day numeric(4,2) not null check (hours_per_day >= 0.5 and hours_per_day <= 16),
  start_time text not null default '09:00',
  status text not null default 'SHORT' check (status in ('FITS', 'TIGHT', 'SHORT')),
  created_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete cascade,
  title text not null,
  topics jsonb not null default '[]'::jsonb,
  hours numeric(5,2) not null check (hours >= 0),
  importance smallint not null default 2 check (importance between 1 and 3),
  weakness smallint not null default 2 check (weakness between 1 and 3),
  position integer not null default 0
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  day integer not null check (day >= 1),
  start_min integer not null check (start_min >= 0),
  duration_min integer not null check (duration_min > 0),
  title text not null default '',
  topics text not null default '',
  kind text not null check (kind in ('study', 'skim', 'break', 'lunch')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done', 'skipped'))
);

create index if not exists idx_plans_user_created on public.plans (user_id, created_at desc);
create index if not exists idx_chapters_plan_pos on public.chapters (plan_id, position);
create index if not exists idx_chapters_user on public.chapters (user_id);
create index if not exists idx_tasks_plan_day_start on public.tasks (plan_id, day, start_min);
create index if not exists idx_tasks_user on public.tasks (user_id);

alter table public.plans enable row level security;
alter table public.chapters enable row level security;
alter table public.tasks enable row level security;

-- plans policies
create policy "plans_select_own" on public.plans
  for select to authenticated
  using (user_id = auth.uid());

create policy "plans_insert_own" on public.plans
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "plans_update_own" on public.plans
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "plans_delete_own" on public.plans
  for delete to authenticated
  using (user_id = auth.uid());

-- chapters policies
create policy "chapters_select_own" on public.chapters
  for select to authenticated
  using (user_id = auth.uid());

create policy "chapters_insert_own" on public.chapters
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "chapters_update_own" on public.chapters
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "chapters_delete_own" on public.chapters
  for delete to authenticated
  using (user_id = auth.uid());

-- tasks policies
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using (user_id = auth.uid());

create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using (user_id = auth.uid());
