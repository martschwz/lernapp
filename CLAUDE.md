# Lernapp – Hinweise für die Weiterentwicklung

Familien-Lern-App (Vokabeln + Mathe) mit Karteikasten. Die Familie pflegt den Code ausschließlich über Claude; Erklärungen an die Nutzer auf Deutsch, einfach und ohne Fachjargon.

## Technik
- React 18 + TypeScript + Vite 6, PWA über `vite-plugin-pwa`. Kein Router: `src/App.tsx` schaltet Ansichten über einen `view`-State.
- Supabase (Auth mit E-Mail/Passwort, Postgres mit RLS „owner = auth.uid()“). Ein Login = eine Familie; Kinder sind Zeilen in `profiles`.
- Hosting: GitHub Pages unter `/lernapp/` (Workflow `.github/workflows/deploy.yml`, `base` in `vite.config.ts`).
- Fotoerkennung: Supabase Edge Function `supabase/functions/scan-vocab` ruft die Claude API auf (Secret `ANTHROPIC_API_KEY`). Der Schlüssel darf nie in den Frontend-Code.

## Daten (`supabase/migrations/`)
`profiles`, `languages` (frei anlegbar, mit Sonderzeichen, TTS-Code, Prüfmodus), `units` (Lektion, gehört zu Profil + Sprache), `cards`, `progress` (Karteikasten pro Profil, Schlüssel `item_key`: `card:<uuid>`, `irr:<verb>`, `frac:<typ>`, `mul:<reihe>:<faktor>`, `div:…`, `big:…`, `sq:<n>`), `activity` (Tagesstatistik), `family_settings` (Eltern-PIN, Migration 0002), `learn_log` (Lernprotokoll: jede Runde `kind=app` und Heft-Einträge `kind=heft`), `topics` (Kapitel-Tracker pro Profil mit Status 0/1/2; beide Migration 0003), `learn_log.items` (einzelne Fragen einer Runde `{q,a,g,ok}`, Migration 0004; fehlt die Spalte, lässt `logSession` sie weg). `profiles.today` (Mengen für „Heute lernen“ `{vocab, verbs, math}`, 0 = Station aus, Migration 0005; Standard in `todayAmounts`). Fehlende Updates stehen in `state.missingFiles`. Zuordnung Tabelle → Migrationsdatei in `MIGRATION_OF` (store.ts) für den Hinweis im Elternbereich. Neue Tabellen aus späteren Migrationen in `OPTIONAL_TABLES` (store.ts) aufnehmen, damit die App auch ohne das Update weiterläuft.
Schemaänderungen immer als neue Datei `supabase/migrations/000N_….sql` (idempotent) und dem Nutzer sagen, dass er sie im SQL Editor ausführen muss.

## Wichtige Dateien
- `src/lib/store.ts` – lädt alle Daten, Cache in localStorage, Outbox-Warteschlange für Offline-Änderungen (`upsert`, `remove`, `recordAnswer`). Von der Datenbank dauerhaft abgelehnte Änderungen (Postgres-Codes 22/23/42, PGRST2xx) blockieren die Warteschlange nicht, sondern landen in `state.failed` (Eltern → Konto: erneut versuchen/verwerfen).
- `src/lib/srs.ts` – Karteikasten (Fächer 0–6, Intervalle 0/0/1/3/9/29/90 Tage).
- `src/lib/check.ts` – tolerante Antwortprüfung (Bedeutungen mit `;`, Tippfehler, Akzente).
- `src/lib/math.ts` – Mathe-Themen und Aufgaben-Schlüssel.
- `src/lib/fractions.ts` + `src/views/Fractions.tsx` – Brüche & Dezimalzahlen (16 Aufgabentypen nach LS6-Kapitel I, II, IV; Aufgaben werden erzeugt, Bruch-Markup `[3/4]`, `[2 3/4]`, `[-3/4]`). Karteikasten pro Aufgabentyp `frac:<typ>`, ein Fach weiter bei ≥ 80 % richtig in der Runde (`gradeItem`). Ungekürzte Ergebnisse gelten als falsch (Hinweis „noch kürzen“). Jeder Typ hat Tipp und Lösungsweg. Tests in `src/lib/__tests__/fractions.test.ts` prüfen alle Generatoren.
- `src/lib/verbs.ts` + `src/views/Verbs.tsx` – unregelmäßige englische Verben (eingebaute Liste, `basic` = Grundliste, Karteikasten-Schlüssel `irr:<infinitiv>`; strenge Prüfung ohne Tippfehler-Toleranz, `/` = gleichwertige Formen). Sichtbar ab Klasse 5 und für Erwachsene (`showVerbs`).
- `src/components/Quiz.tsx` – gemeinsame Abfrage (Eintippen, Auswahl, Karteikarte, Zahlenblock).
- `src/lib/pin.ts` + `src/components/PinModal.tsx` – Eltern-PIN (schützt Elternbereich, Lektion löschen/zurücksetzen, neues Profil) und optionale Profil-PIN (beim Profilwechsel; Eltern-PIN gilt immer). Nur SHA-256-Hash gespeichert, Kinderschutz statt Hochsicherheit.
- `src/components/Quiz.tsx` `logRound` + Prop `log` – jede Abfrage-Runde landet im Lernprotokoll.
- `src/lib/books.ts` – Kapitelverzeichnisse (Lambacher Schweizer 6 BW) für `src/views/Tracker.tsx` (Tab „Kapitel im Buch“ unter Mathe).
- `src/views/Settings.tsx` `ChildReport` – Elternübersicht: Lernzeit, Fächer, Kapitel-Ampel, Lernprotokoll.
- `src/lib/today.ts` + `src/views/Today.tsx` – „Heute lernen“: Tagesplan in Stationen (Mengen pro Profil einstellbar unter Eltern → Profile; Standard: Vokabeln je Sprache 12/Kinder 8, Verben 5, Mathe 6/Kinder 8; Mathe ab Kl. 5 Brüche mit ⅔ aktuellem Thema + ⅓ Wiederholung). Aktuelles Thema = Tracker-Lerneinheiten mit Status „wird geübt“, Zuordnung zu Aufgabentypen in `books.ts` (3. Element je Lerneinheit, `typesForSection`). Geschaffte Stationen pro Gerät in localStorage.
- `src/views/*` – Ansichten. Kindermodus (Klasse 1–4) über `body.kid`.

## Regeln
- Vor jedem Commit: `npx tsc --noEmit`, `npm test`, `npm run build`.
- Texte in der App auf Deutsch, kindgerecht und kurz.
- Geplante Erweiterungen: Lernwörter-Diktat (Deutsch, Vorlesen + Eintippen), Lernplan für Klassenarbeiten mit Noten, Grammatik-Trainer (Latein-Deklinationen und -Konjugationen), KI-Schnelleingabe (Wort → Übersetzung vorschlagen), eigene Tonaufnahmen und dritte Kartenseite (Schlesisch).
