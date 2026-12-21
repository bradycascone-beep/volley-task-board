-- VolleyLife Task Board: database schema

-- Tasks table
create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'todo'
    check (status in ('todo','in_progress','in_review','done')),
  user_id uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

-- Lock the table, then allow signed-in users
alter table tasks enable row level security;
grant select, insert, update, delete on tasks to authenticated;

-- Each user can only use their own tasks
create policy "read own tasks" on tasks
  for select to authenticated
  using (auth.uid() = user_id);

create policy "insert own tasks" on tasks
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "update own tasks" on tasks
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "delete own tasks" on tasks
  for delete to authenticated
  using (auth.uid() = user_id);

alter table tasks
  add if not exists column priority text not null default 'normal'
    check (priority in ('low','normal','high')),
  add if not exists column due_date date;
-- Opponent teams (shared, read-only)
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text not null,
  color_1 text not null,
  color_2 text not null
);

alter table teams enable row level security;
grant select on teams to authenticated;

create policy "signed-in users can read teams" on teams
  for select to authenticated
  using (true);

insert into teams (name, short_name, color_1, color_2) values
  ('Springfield',  'SC',  '#8a1538', '#ffffff'),
  ('Vassar',       'VC',  '#6d1a36', '#b1b3b3'),
  ('Juniata',      'JC',  '#003a70', '#ffb81c'),
  ('Misericordia', 'MU',  '#002f6c', '#c5a253'),
  ('MIT',          'MIT', '#a31f34', '#8a8b8c'),
  ('NYU',          'NYU', '#57068c', '#ffffff'),
  ('Kean',         'KU',  '#00467f', '#a7a9ac'),
  ('Ramapo',       'RC',  '#7a1f2b', '#ffffff');

-- Let tasks be games
alter table tasks
  add column if not exists task_type text not null default 'task'
    check (task_type in ('task','match')),
  add column if not exists opponent_id uuid references teams(id);

notify pgrst, 'reload schema';
alter table tasks
  add column if not exists np_sets int check (np_sets between 0 and 3),
  add column if not exists opp_sets int check (opp_sets between 0 and 3);

alter table tasks
  add constraint valid_match_score check (
    (np_sets is null and opp_sets is null)
    or (greatest(np_sets, opp_sets) = 3 and least(np_sets, opp_sets) between 0 and 2)
  );

notify pgrst, 'reload schema';
alter table tasks
  add column if not exists completed_at timestamptz,
  add column if not exists deleted_at timestamptz;

notify pgrst, 'reload schema';
alter table tasks
  add column if not exists archived boolean not null default false;

notify pgrst, 'reload schema';