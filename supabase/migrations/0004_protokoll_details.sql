-- Lernapp: Einzelne Aufgaben im Lernprotokoll speichern (welche Vokabel, welche Antwort, richtig/falsch)
-- Nach 0003 im SQL Editor ausführen (einfügen und "Run" klicken).
alter table public.learn_log add column if not exists items jsonb not null default '[]'::jsonb;
