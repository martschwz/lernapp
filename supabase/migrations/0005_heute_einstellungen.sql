-- Lernapp: Einstellungen für "Heute lernen" pro Profil (Anzahl Vokabeln, Verben, Mathe-Aufgaben)
-- Nach 0004 im SQL Editor ausführen (einfügen und "Run" klicken).
alter table public.profiles add column if not exists today jsonb not null default '{}'::jsonb;
