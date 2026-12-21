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