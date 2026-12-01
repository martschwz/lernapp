-- Lernapp: Lernprotokoll und Kapitel-Tracker
-- Nach 0001 und 0002 im SQL Editor ausführen (einfügen und "Run" klicken).

-- Jede Lernrunde und jeder Eintrag aus dem Heft
create table if not exists public.learn_log (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  seconds int not null default 0,
  subject text not null,          -- z. B. Englisch, Latein, Mathe
  topic text not null default '', -- z. B. Unit 2, Brüche addieren
  topic_id uuid,                  -- Kapitel im Tracker (bei Heft-Einträgen)
  kind text not null default 'app', -- 'app' = Runde in der App, 'heft' = selbst eingetragen
  right_count int not null default 0,
  wrong_count int not null default 0,
  mood text not null default '',  -- gut / mittel / schwer
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists learn_log_profile_idx on public.learn_log(profile_id, started_at);

-- Kapitel aus dem Schulbuch mit Lernstand (Ampel)
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null default 'Mathe',
  book text not null default '',
  chapter text not null default '',
  name text not null,
  page int,
  position int not null default 0,
  status int not null default 0,  -- 0 noch nicht dran, 1 wird geübt, 2 sitzt
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists topics_profile_idx on public.topics(profile_id);

alter table public.learn_log enable row level security;
drop policy if exists "own rows" on public.learn_log;
create policy "own rows" on public.learn_log for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

alter table public.topics enable row level security;
drop policy if exists "own rows" on public.topics;
create policy "own rows" on public.topics for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
