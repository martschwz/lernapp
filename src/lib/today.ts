// "Heute lernen": stellt aus allem, was fällig ist, einen kurzen Tagesplan in Stationen zusammen.
// Wiederholungsmix: aktuelles Mathe-Thema (im Kapitel-Tracker "wird geübt") plus ältere Themen.
import type { State } from "./store";
import type { Profile, TodaySettings } from "./types";
import { cardsOf, isKid, langsOfProfile, progressMap, showVerbs } from "./selectors";
import { dayKey, isDue } from "./srs";
import { typeKey, TYPES } from "./fractions";
import { typesForSection } from "./books";
import { allKeys } from "./math";
import { VERBS, verbKey } from "./verbs";

export type Station =
  | { id: string; kind: "vocab"; title: string; detail: string; count: number; minutes: number; languageId: string }
  | { id: string; kind: "verbs"; title: string; detail: string; count: number; minutes: number }
  | { id: string; kind: "frac"; title: string; detail: string; count: number; minutes: number; current: string[]; review: string[] }
  | { id: string; kind: "times"; title: string; detail: string; count: number; minutes: number };

export type Plan = { stations: Station[]; hints: string[] };

export function planToday(s: State, profile: Profile): Plan {
  const pm = progressMap(s, profile.id);
  const stations: Station[] = [];
  const hints: string[] = [];
  const amounts = todayAmounts(profile);

  // 1) Vokabeln: je Sprache die fälligen (neue Karten zählen als fällig)
  if (profile.subjects.includes("lang")) {
    for (const l of langsOfProfile(s, profile.id)) {
      const due = cardsOf(s, profile.id, { languageId: l.id }).filter((c) => isDue(c.p)).length;
      if (!due || !amounts.vocab) continue;
      const count = Math.min(due, amounts.vocab);
      stations.push({ id: `vocab:${l.id}`, kind: "vocab", languageId: l.id, title: `${l.name}: Vokabeln`, count,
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
      if (current.length || review.length) {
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
export function todayAmounts(p: Profile): Required<TodaySettings> {
  const kid = isKid(p.grade);
  const d = { vocab: kid ? 8 : 12, verbs: 5, math: kid ? 8 : 6 };
  return { vocab: p.today?.vocab ?? d.vocab, verbs: p.today?.verbs ?? d.verbs, math: p.today?.math ?? d.math };
}

/* ---------- Welche Stationen heute schon geschafft sind (pro Gerät) ---------- */
const doneKey = (profileId: string) => `lernapp:today:${profileId}:${dayKey()}`;
export function doneStations(profileId: string): string[] {
  try { return JSON.parse(localStorage.getItem(doneKey(profileId)) ?? "[]"); } catch { return []; }
}
export function markStationDone(profileId: string, id: string) {
  try { localStorage.setItem(doneKey(profileId), JSON.stringify([...new Set([...doneStations(profileId), id])])); } catch { /* egal */ }
}
