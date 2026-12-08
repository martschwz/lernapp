# Lernapp – Hinweise für die Weiterentwicklung

Familien-Lern-App (Vokabeln + Mathe) mit Karteikasten. Die Familie pflegt den Code ausschließlich über Claude; Erklärungen an die Nutzer auf Deutsch, einfach und ohne Fachjargon.

## Technik
- React 18 + TypeScript + Vite 6, PWA über `vite-plugin-pwa`. Kein Router: `src/App.tsx` schaltet Ansichten über einen `view`-State. Navigation unten mit 4 Bereichen (Heute · Üben · Fortschritt/Sticker · Eltern); alle Lernansichten gehören zum Bereich „Üben“ (`src/views/Practice.tsx`).
- Supabase (Auth mit E-Mail/Passwort, Postgres mit RLS „owner = auth.uid()“). Ein Login = eine Familie; Kinder sind Zeilen in `profiles`.
- Hosting: GitHub Pages unter `/lernapp/` (Workflow `.github/workflows/deploy.yml`, `base` in `vite.config.ts`).
- Fotoerkennung: Supabase Edge Function `supabase/functions/scan-vocab` ruft die Claude API auf (Secret `ANTHROPIC_API_KEY`). Der Schlüssel darf nie in den Frontend-Code.

## Daten (`supabase/migrations/`)
`profiles`, `languages` (frei anlegbar, mit Sonderzeichen, TTS-Code, Prüfmodus), `units` (Lektion, gehört zu Profil + Sprache), `cards`, `progress` (Karteikasten pro Profil, Schlüssel `item_key`: `card:<uuid>`, `irr:<verb>`, `frac:<typ>`, `lat:<typ>`, `eng:<typ>`, `mul:<reihe>:<faktor>`, `div:…`, `big:…`, `sq:<n>`), `activity` (Tagesstatistik), `family_settings` (Eltern-PIN, Migration 0002), `learn_log` (Lernprotokoll: jede Runde `kind=app` und Heft-Einträge `kind=heft`), `topics` (Kapitel-Tracker pro Profil mit Status 0/1/2; beide Migration 0003), `learn_log.items` (einzelne Fragen einer Runde `{q,a,g,ok}`, Migration 0004; fehlt die Spalte, lässt `logSession` sie weg). `profiles.today` (Mengen für „Heute lernen“ `{vocab, verbs, math, grammar}` und Belohnungsziel `reward: {text, days}`, 0 = Station aus, Migration 0005; Standard in `todayAmounts`). `exams` (Klassenarbeiten/Tests pro Profil: Fach, Titel, Datum, `unit_ids`, `topic_ids`, `lat_types` (Latein-Grammatik-Typen; Englisch-Grammatik mit Vorsilbe `en:`), Note; Migration 0006). Fehlende Updates stehen in `state.missingFiles`. Zuordnung Tabelle → Migrationsdatei in `MIGRATION_OF` (store.ts) für den Hinweis im Elternbereich. Neue Tabellen aus späteren Migrationen in `OPTIONAL_TABLES` (store.ts) aufnehmen, damit die App auch ohne das Update weiterläuft.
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
- `src/lib/today.ts` + `src/views/Today.tsx` – „Heute lernen“: Tagesplan in Stationen (Mengen pro Profil einstellbar unter Eltern → Profile; Standard: Vokabeln je Sprache 12/Kinder 8, Verben 5, Grammatik je Sprache 6, Mathe 6/Kinder 8; Mathe ab Kl. 5 Brüche mit ⅔ aktuellem Thema + ⅓ Wiederholung). Aktuelles Thema = Tracker-Lerneinheiten mit Status „wird geübt“, Zuordnung zu Aufgabentypen in `books.ts` (3. Element je Lerneinheit, `typesForSection`). Geschaffte Stationen pro Gerät in localStorage.
- `src/lib/latin.ts` + `src/views/LatinGrammar.tsx` – Latein-Grammatik (Roma 1. Lernjahr): Präsens a-/e-/i-Konjugation + dare, esse/adesse/deesse/velle/nōlle, Imperativ, a-/o-Deklination, Präpositionen mit Akk./Abl. Formen werden aus Wortlisten erzeugt, Längenzeichen beim Prüfen egal (`normLat`), mehrdeutige Formen haben mehrere richtige Antworten. Karteikasten pro Typ `lat:<typ>` (≥ 80 % → ein Fach weiter). Fall-/Personen-Auswahl pro Profil in localStorage. Tab nur, wenn das Profil Latein lernt (`learnsLatin`).
- `src/lib/english.ts` + `src/views/EnglishGrammar.tsx` – Englisch-Grammatik (Green Line 2): simple past (regelmäßig, unregelmäßig, Verneinung, Fragen), past progressive, present perfect, simple past vs. present perfect, Steigerung, Adverbien, some/any. Sätze aus Bausteinen, Prüfung mit `normEn` (Kurzformen, Groß-/Kleinschreibung, Satzzeichen egal). Karteikasten `eng:<typ>`. `GrammarHub` = Reiter „Grammatik“ (Englisch / Unregelmäßige Verben / Latein, je nach Profil); gemeinsame Abfrage in `src/components/GrammarQuiz.tsx`.
- `src/lib/exams.ts` + `src/views/Exams.tsx` – Klassenarbeiten: Countdown, „% sitzen sicher“ (`readiness`), Stationen für „Heute lernen“ ab 14 Tage vorher (Vokabeln der Arbeit gleichmäßig verteilt, Mathe-Bruchtypen aus den gewählten Kapiteln, Latein-Grammatik; letzte 2 Tage Probetest/Probearbeit mit grober Notenschätzung `gradeEstimate`). Kapitel ohne Aufgabentypen (Geometrie) erscheinen als Hinweis „im Heft wiederholen“. Elternübersicht zeigt Note und Lernzeit der 14 Tage davor.
- `src/views/Home.tsx` – Startseite: „Heute lernen“-Karte mit Ring, nächste Arbeit, Fach-Kacheln, Belohnungsziel. Klasse 1–4: eigene `KidHome` (großer Los-geht's-Knopf, Vorlesen per `speak(…, "de-DE")`, große Kacheln, Sticker).
- `src/lib/rewards.ts` + `src/views/Progress.tsx` – Sterne (1 je 10 richtige Antworten), Sticker aus vorhandenen Daten berechnet (Serien, Wörter sicher, 1×1, Brüche, Probetest …), Lerntage der Woche fürs Belohnungsziel. Nichts wird extra gespeichert.
- `src/components/Icons.tsx` – Strich-Symbole und Fortschrittsring (keine Emojis in der Oberfläche, außer den Profilbildern).
- `src/views/*` – Ansichten. Kindermodus (Klasse 1–4) über `body.kid`.

## Regeln
- Vor jedem Commit: `npx tsc --noEmit`, `npm test`, `npm run build`.
- Texte in der App auf Deutsch, kindgerecht und kurz.
- Geplante Erweiterungen: Lernspiele (Memory, Zuordnen, 1×1-Rennen), Lernwörter-Diktat (Deutsch, Vorlesen + Eintippen), weitere Latein-Grammatik je nach Lektion (Perfekt, 3. Deklination …), KI-Schnelleingabe (Wort → Übersetzung vorschlagen), eigene Tonaufnahmen und dritte Kartenseite (Schlesisch).
