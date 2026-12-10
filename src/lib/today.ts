// "Heute lernen": stellt aus allem, was fällig ist, einen kurzen Tagesplan in Stationen zusammen.
// Wiederholungsmix: aktuelles Mathe-Thema (im Kapitel-Tracker "wird geübt") plus ältere Themen.
import type { State } from "./store";
import type { Profile, TodaySettings } from "./types";
import { cardsOf, isDictLang, isKid, langsOfProfile, learnsEnglish, learnsLatin, progressMap, showGerman, showKnowledge, showVerbs } from "./selectors";
import { DE_TYPES, deTypeKey } from "./german";
import { EN_TYPES, enTypeKey } from "./english";
import { LAT_TYPES, latTypeKey } from "./latin";
import { dayKey, isDue } from "./srs";
import { typeKey, TYPES } from "./fractions";
import { typesForSection } from "./books";
import { allKeys } from "./math";
import { VERBS, verbKey } from "./verbs";
import { examStations, type ExamStation } from "./exams";
import { wisKey, wisTopicsFor } from "./knowledge";

export type Station =
  | { id: string; kind: "vocab"; title: string; detail: string; count: number; minutes: number; languageId: string }
  | { id: string; kind: "verbs"; title: string; detail: string; count: number; minutes: number }
  | { id: string; kind: "frac"; title: string; detail: string; count: number; minutes: number; current: string[]; review: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "times"; title: string; detail: string; count: number; minutes: number }
  | { id: string; kind: "latin"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "english"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "german"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "knowledge"; title: string; detail: string; count: number; minutes: number; topics: string[]; cardIds?: string[]; probe?: boolean; examId?: string }
  | ExamStation;

export type Plan = { stations: Station[]; hints: string[] };

export function planToday(s: State, profile: Profile): Plan {
  const pm = progressMap(s, profile.id);
  const stations: Station[] = [];
  const hints: string[] = [];
  const amounts = todayAmounts(profile);
  // 0) Klassenarbeiten in den nächsten 14 Tagen haben Vorrang
  const ex = examStations(s, profile, amounts.math);
  stations.push(...ex.stations);
  hints.push(...ex.hints);

  // 1) Vokabeln: je Sprache die fälligen (neue Karten zählen als fällig)
  if (profile.subjects.includes("lang")) {
    for (const l of langsOfProfile(s, profile.id)) {
      // Vokabeln einer anstehenden Arbeit laufen schon in der Arbeits-Station
      const due = cardsOf(s, profile.id, { languageId: l.id }).filter((c) => isDue(c.p) && !ex.examUnits.has(c.unit.id) && todayUnit(profile, c.unit.id)).length;
      if (!due || !amounts.vocab) continue;
      const count = Math.min(due, amounts.vocab);
      stations.push({ id: `vocab:${l.id}`, kind: "vocab", languageId: l.id, title: isDictLang(l) ? `${l.name}: Diktat` : `${l.name}: Vokabeln`, count,
        detail: due > count ? `${count} von ${due} fälligen` : `${count} fällige`, minutes: Math.ceil(count * 0.3) });
    }
  }

  // 2) Unregelmäßige Verben: nur wenn schon begonnen und etwas fällig ist
  if (showVerbs(profile) && amounts.verbs) {
    const started = VERBS.filter((v) => pm.has(verbKey(v)));
    const due = started.filter((v) => isDue(pm.get(verbKey(v)))).length;
    const n = Math.min(due, amounts.verbs);
    if (due) stations.push({ id: "verbs", kind: "verbs", title: "Unregelmäßige Verben", detail: `${n} fällige`, count: n, minutes: Math.ceil(n * 0.6) });
  }

  // 2b) Latein-Grammatik: begonnene Themen, fällige zuerst
  if (amounts.grammar && learnsLatin(s, profile.id)) {
    const started = LAT_TYPES.map((t) => t.id).filter((id) => pm.has(latTypeKey(id)));
    const due = started.filter((id) => isDue(pm.get(latTypeKey(id))));
    if (due.length) stations.push({ id: "latin", kind: "latin", title: "Latein: Grammatik", types: due, count: amounts.grammar,
      detail: due.map((id) => LAT_TYPES.find((t) => t.id === id)!.name).join(", "), minutes: Math.ceil(amounts.grammar * 0.4) });
  }

  // 2b2) Deutsch-Grammatik: begonnene Themen, fällige zuerst
  if (amounts.grammar && showGerman(profile)) {
    const due = DE_TYPES.map((t) => t.id).filter((id) => pm.has(deTypeKey(id)) && isDue(pm.get(deTypeKey(id))));
    if (due.length) stations.push({ id: "german", kind: "german", title: "Deutsch: Grammatik", types: due, count: amounts.grammar,
      detail: due.map((id) => DE_TYPES.find((t) => t.id === id)!.name).join(", "), minutes: Math.ceil(amounts.grammar * 0.4) });
  }

  // 2c) Englisch-Grammatik: begonnene Themen, fällige zuerst
  if (amounts.grammar && learnsEnglish(s, profile.id)) {
    const due = EN_TYPES.map((t) => t.id).filter((id) => pm.has(enTypeKey(id)) && isDue(pm.get(enTypeKey(id))));
    if (due.length) stations.push({ id: "english", kind: "english", title: "Englisch: Grammatik", types: due, count: amounts.grammar,
      detail: due.map((id) => EN_TYPES.find((t) => t.id === id)!.name).join(", "), minutes: Math.ceil(amounts.grammar * 0.5) });
  }

  // 2d) Biologie & Co.: begonnene Themen (nicht schon in einer Klassenarbeit), fällige Fragen
  if (showKnowledge(profile)) {
    const topics = wisTopicsFor(profile.grade).filter((t) => !ex.examWis.has(t.id) && t.groups.some((g) => g.cards.some((c) => pm.has(wisKey(c.id)))));
    const due = topics.flatMap((t) => t.groups.flatMap((g) => g.cards)).filter((c) => isDue(pm.get(wisKey(c.id)))).length;
    const n = Math.min(due, 8);
    if (n) stations.push({ id: "knowledge", kind: "knowledge", title: [...new Set(topics.map((t) => t.subject))].join(" & "), topics: topics.map((t) => t.id), count: n,
      detail: `${n} fällige Fragen: ${topics.map((t) => t.name).join(", ")}`, minutes: Math.ceil(n * 0.4) });
  }

  // 3) Mathe
  if (profile.subjects.includes("math") && amounts.math) {
    if (profile.grade > 0 && profile.grade <= 4) {
      const keys = allKeys("mul");
      const open = keys.filter((k) => !pm.has(k) || isDue(pm.get(k))).length;
      if (open) stations.push({ id: "times", kind: "times", title: "Mathe: 1×1", detail: `${amounts.math} Aufgaben, Schwieriges zuerst`, count: amounts.math, minutes: Math.ceil(amounts.math * 0.3) });
    } else {
      const current = [...new Set(s.data.topics
        .filter((t) => t.profile_id === profile.id && t.status === 1)
        .flatMap((t) => typesForSection(t.name)))];
      const started = TYPES.map((t) => t.id).filter((id) => pm.has(typeKey(id)) && !current.includes(id));
      // Ältere Themen: fällige zuerst, dann die schwächsten
      const review = started.sort((a, b) =>
        Number(isDue(pm.get(typeKey(b)))) - Number(isDue(pm.get(typeKey(a)))) || pm.get(typeKey(a))!.box - pm.get(typeKey(b))!.box).slice(0, 3);
      if (ex.mathCovered) {
        // Mathe läuft schon über die Klassenarbeit
      } else if (current.length || review.length) {
        const count = amounts.math;
        stations.push({ id: "frac", kind: "frac", title: "Mathe: Brüche & Dezimalzahlen", count, minutes: Math.ceil(count * 0.8), current, review,
          detail: current.length && review.length ? "aktuelles Thema + Wiederholung" : current.length ? "aktuelles Thema" : "Wiederholung" });
      } else if (profile.grade >= 5) {
        hints.push("Mathe fehlt noch im Plan: Stelle unter Mathe → „Kapitel im Buch“ das aktuelle Thema auf „wird geübt“, oder übe einmal Brüche & Dezimalzahlen.");
      }
    }
  }
  return { stations, hints };
}

/** Mengen pro Station: Einstellung des Profils oder Standard (Grundschule kleiner). */
export function todayAmounts(p: Profile): Required<Omit<TodaySettings, "reward" | "units" | "media">> {
  const kid = isKid(p.grade);
  const d = { vocab: kid ? 8 : 12, verbs: 5, math: kid ? 8 : 6, grammar: 6 };
  return { vocab: p.today?.vocab ?? d.vocab, verbs: p.today?.verbs ?? d.verbs, math: p.today?.math ?? d.math, grammar: p.today?.grammar ?? d.grammar };
}

/** Ob eine Lektion in „Heute lernen“ abgefragt wird (Auswahl der Eltern; leer = alle). */
export function todayUnit(p: Profile, unitId: string): boolean {
  const u = p.today?.units;
  return !u?.length || u.includes(unitId);
}

/* ---------- Welche Stationen heute schon geschafft sind (pro Gerät) ---------- */
const doneKey = (profileId: string) => `lernapp:today:${profileId}:${dayKey()}`;
export function doneStations(profileId: string): string[] {
  try { return JSON.parse(localStorage.getItem(doneKey(profileId)) ?? "[]"); } catch { return []; }
}
export function markStationDone(profileId: string, id: string) {
  try { localStorage.setItem(doneKey(profileId), JSON.stringify([...new Set([...doneStations(profileId), id])])); } catch { /* egal */ }
}
