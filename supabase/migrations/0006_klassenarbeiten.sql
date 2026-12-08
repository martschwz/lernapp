-- Lernapp: Klassenarbeiten und Tests mit Lernplan und Note
-- Nach 0005 im SQL Editor ausführen (einfügen und "Run" klicken).
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,            -- z. B. Englisch, Latein, Mathe
  title text not null,              -- z. B. Vokabeltest Unit 2
  date date not null,
  unit_ids jsonb not null default '[]'::jsonb,   -- Lektionen (Vokabeln)
  topic_ids jsonb not null default '[]'::jsonb,  -- Buch-Kapitel aus dem Tracker
  lat_types jsonb not null default '[]'::jsonb,  -- Latein-Grammatik-Themen
  grade text not null default '',   -- Note, z. B. "2-"
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exams_profile_idx on public.exams(profile_id, date);

alter table public.exams enable row level security;
drop policy if exists "own rows" on public.exams;
create policy "own rows" on public.exams for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
