-- شغّل هذا الاستعلام في Supabase > SQL Editor
create table if not exists public.harak_boards (
  id text primary key,
  data jsonb not null default '[]'::jsonb,
  updated_at timestamptz default now()
);

alter table public.harak_boards enable row level security;

-- تنبيه: هذا الإعداد يجعل أي شخص يملك رابط اللوحة قادرًا على قراءة محتواها وتعديله.
-- لا تضعوا معلومات شخصية أو حساسة في اللوحة.
create policy "Anyone with board link can read" on public.harak_boards
for select to anon using (true);

create policy "Anyone with board link can create" on public.harak_boards
for insert to anon with check (true);

create policy "Anyone with board link can update" on public.harak_boards
for update to anon using (true) with check (true);

alter publication supabase_realtime add table public.harak_boards;
