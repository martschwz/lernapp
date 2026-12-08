// Motivation: Sterne, Sticker (Abzeichen) und das Belohnungsziel der Woche.
// Alles wird aus den vorhandenen Lerndaten berechnet – nichts muss extra gespeichert werden.
import type { State } from "./store";
import type { Profile } from "./types";
import { cardsOf, progressMap } from "./selectors";
import { dayKey, startOfDay } from "./srs";
import { allKeys } from "./math";
import { TYPES as FRAC_TYPES, typeKey } from "./fractions";
import { VERBS, verbKey } from "./verbs";

/** Tage, an denen gelernt wurde (Abfragen oder Heft-Einträge). */
export function learnDays(s: State, profileId: string): Set<string> {
  const days = new Set(s.data.activity.filter((a) => a.profile_id === profileId && a.answers > 0).map((a) => a.day));
  for (const e of s.data.learn_log) if (e.profile_id === profileId) days.add(dayKey(new Date(e.started_at)));
  return days;
}

/** Längste Lernserie (aufeinanderfolgende Tage) aller Zeiten. */
export function longestStreak(days: Set<string>): number {
  const sorted = [...days].sort();
  let best = 0, run = 0, prev: number | null = null;
  for (const d of sorted) {
    const [y, m, dd] = d.split("-").map(Number);
    const t = new Date(y, m - 1, dd).getTime();
    run = prev !== null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

/** Für je 10 richtige Antworten gibt es einen Stern. */
export function stars(s: State, profileId: string): number {
  return Math.floor(s.data.activity.filter((a) => a.profile_id === profileId).reduce((n, a) => n + a.correct, 0) / 10);
}

/** Lerntage in der aktuellen Woche (Montag bis Sonntag). */
export function daysThisWeek(s: State, profileId: string, now = new Date()): number {
  const start = startOfDay(now);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // Montag
  const days = learnDays(s, profileId);
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (days.has(dayKey(d))) n++;
  }
  return n;
}

export type Sticker = { id: string; label: string; mark: string; earned: boolean; color: "gold" | "green" | "blue" | "red" | "purple" };

/** Alle Sticker mit Angabe, ob sie schon verdient sind. */
export function stickers(s: State, profile: Profile): Sticker[] {
  const pm = progressMap(s, profile.id);
  const days = learnDays(s, profile.id);
  const longest = longestStreak(days);
  const sure = cardsOf(s, profile.id).filter((c) => (c.p?.box ?? 0) >= 4).length;
  const st = stars(s, profile.id);
  const minutes = s.data.learn_log.filter((e) => e.profile_id === profile.id).reduce((n, e) => n + e.seconds, 0) / 60;
  const list: Sticker[] = [
    { id: "start", label: "Erster Lerntag", mark: "1", earned: days.size >= 1, color: "green" },
    { id: "s3", label: "3 Tage am Stück", mark: "3", earned: longest >= 3, color: "gold" },
    { id: "s7", label: "7 Tage am Stück", mark: "7", earned: longest >= 7, color: "gold" },
    { id: "s30", label: "30 Tage am Stück", mark: "30", earned: longest >= 30, color: "gold" },
    { id: "d50", label: "50 Lerntage", mark: "50", earned: days.size >= 50, color: "purple" },
    { id: "st50", label: "50 Sterne", mark: "★", earned: st >= 50, color: "gold" },
    { id: "t10", label: "10 Stunden gelernt", mark: "10h", earned: minutes >= 600, color: "purple" },
  ];
  if (profile.subjects.includes("lang")) list.push(
    { id: "w10", label: "10 Wörter sicher", mark: "10", earned: sure >= 10, color: "blue" },
    { id: "w100", label: "100 Wörter sicher", mark: "100", earned: sure >= 100, color: "blue" },
    { id: "w500", label: "500 Wörter sicher", mark: "500", earned: sure >= 500, color: "blue" },
    { id: "probe", label: "Erster Probetest", mark: "P", earned: s.data.learn_log.some((e) => e.profile_id === profile.id && /Probe/.test(e.topic)), color: "red" },
  );
  if (profile.subjects.includes("lang") && (profile.grade === 0 || profile.grade >= 5)) {
    const verbsSure = VERBS.filter((v) => (pm.get(verbKey(v))?.box ?? 0) >= 3).length;
    list.push({ id: "verbs", label: "20 Verben sicher", mark: "V", earned: verbsSure >= 20, color: "red" });
  }
  if (profile.subjects.includes("math")) {
    const times = allKeys("mul");
    list.push({ id: "1x1", label: "Ganzes 1×1 sicher", mark: "1×1", earned: times.every((k) => (pm.get(k)?.box ?? 0) >= 3), color: "green" });
    if (profile.grade === 0 || profile.grade >= 5) {
      const fracSure = FRAC_TYPES.filter((t) => (pm.get(typeKey(t.id))?.box ?? 0) >= 3).length;
      list.push({ id: "frac", label: "Brüche-Profi", mark: "½", earned: fracSure >= 8, color: "green" });
    }
  }
  return list;
}
