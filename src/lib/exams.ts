// Klassenarbeiten: Countdown, Stand der Vorbereitung und Stationen für "Heute lernen".
import type { State } from "./store";
import type { Exam, Profile } from "./types";
import { cardsOf, progressMap } from "./selectors";
import { isDue, shuffle, startOfDay } from "./srs";
import { typesForSection } from "./books";
import { typeById, typeKey } from "./fractions";
import { latTypeById, latTypeKey } from "./latin";
import { enTypeById, enTypeKey } from "./english";
import { deTypeById, deTypeKey } from "./german";
import { wisCards, wisKey, wisTopicById } from "./knowledge";

/** Tage bis zum Termin (0 = heute, 1 = morgen). */
export function daysUntil(date: string, now = new Date()): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - startOfDay(now).getTime()) / 864e5);
}
export const PLAN_DAYS = 14; // ab so vielen Tagen vorher kommt die Arbeit in den Tagesplan
export const PROBE_DAYS = 2; // die letzten Tage: Probetest mit allem

export function upcomingExams(s: State, profileId: string): Exam[] {
  return s.data.exams.filter((e) => e.profile_id === profileId && daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
}

/** Was zu einer Arbeit gehört: Vokabeln, Bruch-Aufgabentypen, Latein-Grammatik, Heft-Themen. */
export function examContent(s: State, profileId: string, e: Exam) {
  const units = new Set(e.unit_ids);
  const cards = cardsOf(s, profileId).filter((c) => units.has(c.unit.id));
  const topics = s.data.topics.filter((t) => e.topic_ids.includes(t.id));
  // Mathe: aus den gewählten Buchkapiteln und direkt gewählten Aufgabentypen ("fr:<typ>")
  const fracTypes = [...new Set([...topics.flatMap((t) => typesForSection(t.name)), ...e.lat_types.filter((x) => x.startsWith("fr:")).map((x) => x.slice(3))])];
  const heft = topics.filter((t) => !typesForSection(t.name).length);
  // Grammatik-Themen liegen im Feld lat_types; Englisch mit Vorsilbe "en:"
  const latTypes = e.lat_types.filter((x) => !/^(en|de|fr|wi):/.test(x));
  const deTypes = e.lat_types.filter((x) => x.startsWith("de:")).map((x) => x.slice(3));
  const enTypes = e.lat_types.filter((x) => x.startsWith("en:")).map((x) => x.slice(3));
  // Wissensfächer (Biologie): Themen mit Vorsilbe "wi:"
  const wisTopics = e.lat_types.filter((x) => x.startsWith("wi:")).map((x) => x.slice(3)).filter((id) => wisTopicById(id));
  return { cards, topics, fracTypes, latTypes, enTypes, deTypes, wisTopics, heft };
}

/** Anteil, der schon sicher sitzt (Fach 3 oder höher bzw. Kapitel "sitzt"). */
export function readiness(s: State, profileId: string, e: Exam): number | null {
  const pm = progressMap(s, profileId);
  const c = examContent(s, profileId, e);
  const parts: number[] = [
    ...c.cards.map((x) => ((x.p?.box ?? 0) >= 3 ? 1 : 0)),
    ...c.fracTypes.map((id) => ((pm.get(typeKey(id))?.box ?? 0) >= 3 ? 1 : 0)),
    ...c.latTypes.map((id) => ((pm.get(latTypeKey(id))?.box ?? 0) >= 3 ? 1 : 0)),
    ...c.enTypes.map((id) => ((pm.get(enTypeKey(id))?.box ?? 0) >= 3 ? 1 : 0)),
    ...c.deTypes.map((id) => ((pm.get(deTypeKey(id))?.box ?? 0) >= 3 ? 1 : 0)),
    ...wisCards(c.wisTopics).map((x) => ((pm.get(wisKey(x.id))?.box ?? 0) >= 3 ? 1 : 0)),
    ...c.heft.map((t) => (t.status === 2 ? 1 : t.status === 1 ? 0.5 : 0)),
  ];
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null;
}

/** Grobe Einschätzung einer Probearbeit in Schulnoten. */
export function gradeEstimate(ratio: number): string {
  return ratio >= 0.92 ? "1" : ratio >= 0.81 ? "2" : ratio >= 0.67 ? "3" : ratio >= 0.5 ? "4" : ratio >= 0.3 ? "5" : "6";
}

export type ExamStation =
  | { id: string; kind: "examVocab"; title: string; detail: string; count: number; minutes: number; cardIds: string[]; probe: boolean; examId: string }
  | { id: string; kind: "frac"; title: string; detail: string; count: number; minutes: number; current: string[]; review: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "latin"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "english"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "german"; title: string; detail: string; count: number; minutes: number; types: string[]; probe?: boolean; examId?: string }
  | { id: string; kind: "knowledge"; title: string; detail: string; count: number; minutes: number; topics: string[]; cardIds?: string[]; probe?: boolean; examId?: string };

/** Stationen für alle Arbeiten in den nächsten 14 Tagen. */
export function examStations(s: State, profile: Profile, mathCount: number): { stations: ExamStation[]; hints: string[]; examUnits: Set<string>; examWis: Set<string>; mathCovered: boolean } {
  const stations: ExamStation[] = [];
  const hints: string[] = [];
  const examUnits = new Set<string>();
  const examWis = new Set<string>();
  let mathCovered = false;
  for (const e of upcomingExams(s, profile.id)) {
    const days = daysUntil(e.date);
    if (days > PLAN_DAYS || days === 0) continue;
    const r = stationsForExam(s, profile, e, mathCount);
    stations.push(...r.stations); hints.push(...r.hints);
    e.unit_ids.forEach((u) => examUnits.add(u));
    examContent(s, profile.id, e).wisTopics.forEach((t) => examWis.add(t));
    if (r.mathCovered) mathCovered = true;
  }
  return { stations, hints, examUnits, examWis, mathCovered };
}

/** Stationen für eine einzelne Arbeit. `force` = freiwillig üben (auch, wenn alles schon sitzt). */
export function stationsForExam(s: State, profile: Profile, e: Exam, mathCount: number, force = false): { stations: ExamStation[]; hints: string[]; mathCovered: boolean } {
  const stations: ExamStation[] = [];
  const hints: string[] = [];
  let mathCovered = false;
  const days = daysUntil(e.date);
  const probe = days <= PROBE_DAYS;
  const when = days <= 0 ? "heute" : days === 1 ? "morgen" : `in ${days} Tagen`;
  const c = examContent(s, profile.id, e);

  if (c.cards.length) {
    let pick;
    if (probe) pick = shuffle(c.cards).slice(0, 40);
    else {
      // Noch nicht Sichere gleichmäßig auf die Tage bis zur Arbeit verteilen, Fällige zuerst
      const open = c.cards.filter((x) => (x.p?.box ?? 0) < 3 || isDue(x.p));
      const perDay = Math.min(30, Math.max(5, Math.ceil(open.length / Math.max(1, days - PROBE_DAYS))));
      pick = shuffle(open).sort((a, b) => Number(isDue(b.p)) - Number(isDue(a.p)) || (a.p?.box ?? 0) - (b.p?.box ?? 0)).slice(0, perDay);
      // Beim freiwilligen Üben auch dann etwas abfragen, wenn schon alles sitzt
      if (!pick.length && force) pick = shuffle(c.cards).slice(0, 20);
    }
    if (pick.length) stations.push({ id: `exam:${e.id}:vocab`, kind: "examVocab", examId: e.id, probe, cardIds: pick.map((x) => x.card.id), count: pick.length,
      title: `${e.title} (${when})${probe ? ": Probetest" : ""}`, detail: probe ? `${pick.length} Vokabeln aus dem ganzen Stoff` : `${pick.length} Vokabeln, die noch nicht sicher sitzen`, minutes: Math.ceil(pick.length * 0.3) });
  }
  if (c.fracTypes.length) {
    mathCovered = true;
    const n = probe ? 12 : Math.max(mathCount, 8);
    stations.push({ id: `exam:${e.id}:math`, kind: "frac", examId: e.id, probe, current: c.fracTypes, review: [], count: n,
      title: `${e.title} (${when})${probe ? ": Probearbeit" : ""}`, detail: probe ? `${n} gemischte Aufgaben wie in der Arbeit` : `${n} Aufgaben zum Stoff der Arbeit`, minutes: Math.ceil(n * 0.8) });
  }
  if (c.latTypes.length) {
    const n = probe ? 12 : 8;
    stations.push({ id: `exam:${e.id}:latin`, kind: "latin", examId: e.id, probe, types: c.latTypes, count: n,
      title: `${e.title} (${when}): Grammatik`, detail: `${n} Aufgaben`, minutes: Math.ceil(n * 0.4) });
  }
  if (c.deTypes.length) {
    const n = probe ? 15 : 10;
    stations.push({ id: `exam:${e.id}:german`, kind: "german", examId: e.id, probe, types: c.deTypes, count: n,
      title: `${e.title} (${when})${probe ? ": Probetest" : ""}`, detail: `${n} Grammatik-Aufgaben`, minutes: Math.ceil(n * 0.4) });
  }
  if (c.enTypes.length) {
    const n = probe ? 12 : 8;
    stations.push({ id: `exam:${e.id}:english`, kind: "english", examId: e.id, probe, types: c.enTypes, count: n,
      title: `${e.title} (${when}): Grammatik`, detail: `${n} Aufgaben`, minutes: Math.ceil(n * 0.5) });
  }
  if (c.wisTopics.length) {
    const pm = progressMap(s, profile.id);
    const all = wisCards(c.wisTopics);
    let pick;
    if (probe) pick = shuffle(all).slice(0, 20);
    else {
      const open = all.filter((x) => (pm.get(wisKey(x.id))?.box ?? 0) < 3 || isDue(pm.get(wisKey(x.id))));
      const perDay = Math.min(20, Math.max(6, Math.ceil(open.length / Math.max(1, days - PROBE_DAYS))));
      pick = shuffle(open).sort((a, b) => Number(isDue(pm.get(wisKey(b.id)))) - Number(isDue(pm.get(wisKey(a.id)))) || (pm.get(wisKey(a.id))?.box ?? 0) - (pm.get(wisKey(b.id))?.box ?? 0)).slice(0, perDay);
      if (!pick.length && force) pick = shuffle(all).slice(0, 12);
    }
    if (pick.length) stations.push({ id: `exam:${e.id}:wis`, kind: "knowledge", examId: e.id, probe, topics: c.wisTopics, cardIds: pick.map((x) => x.id), count: pick.length,
      title: `${e.title} (${when})${probe ? ": Probetest" : ""}`, detail: probe ? `${pick.length} Fragen aus dem ganzen Stoff (Auswahl)` : `${pick.length} Fragen, die noch nicht sicher sitzen`, minutes: Math.ceil(pick.length * 0.4) });
  }
  if (c.heft.length) hints.push(`Für „${e.title}“ im Heft wiederholen: ${c.heft.map((t) => t.name.replace(/^\d+ /, "")).join(", ")}.`);

  return { stations, hints, mathCovered };
}

/* ---------- Auswertung: Wo hakt es? ---------- */
/** 0 = noch nicht geübt, 1 = hakt, 2 = wackelt, 3 = sitzt */
export type ExamPart = { label: string; right: number; wrong: number; level: 0 | 1 | 2 | 3 };
export const LEVEL_NAMES = ["noch nicht geübt", "hakt noch", "wackelt", "sitzt"];

const levelOf = (right: number, wrong: number, sure: boolean): ExamPart["level"] =>
  right + wrong === 0 ? 0 : sure ? 3 : right / (right + wrong) < 0.65 ? 1 : 2;

export function examBreakdown(s: State, profileId: string, e: Exam) {
  const pm = progressMap(s, profileId);
  const c = examContent(s, profileId, e);
  const parts: ExamPart[] = [];
  const typePart = (key: string, label: string) => {
    const p = pm.get(key);
    parts.push({ label, right: p?.right_count ?? 0, wrong: p?.wrong_count ?? 0, level: levelOf(p?.right_count ?? 0, p?.wrong_count ?? 0, (p?.box ?? 0) >= 3) });
  };
  c.deTypes.forEach((id) => typePart(deTypeKey(id), deTypeById(id)?.name ?? id));
  c.enTypes.forEach((id) => typePart(enTypeKey(id), enTypeById(id)?.name ?? id));
  c.latTypes.forEach((id) => typePart(latTypeKey(id), latTypeById(id)?.name ?? id));
  c.fracTypes.forEach((id) => typePart(typeKey(id), typeById(id)?.name ?? id));
  // Vokabeln: pro Lektion zusammengefasst
  for (const uid of e.unit_ids) {
    const cs = c.cards.filter((x) => x.unit.id === uid);
    if (!cs.length) continue;
    const right = cs.reduce((a, x) => a + (x.p?.right_count ?? 0), 0), wrong = cs.reduce((a, x) => a + (x.p?.wrong_count ?? 0), 0);
    const sure = cs.filter((x) => (x.p?.box ?? 0) >= 3).length;
    parts.push({ label: `Vokabeln ${cs[0].unit.name} (${sure} von ${cs.length} sicher)`, right, wrong, level: levelOf(right, wrong, sure / cs.length >= 0.8) });
  }
  // Wissensfächer: pro "Ich kann …"-Punkt der Checkliste
  for (const tid of c.wisTopics) {
    for (const g of wisTopicById(tid)!.groups) {
      const ps = g.cards.map((x) => pm.get(wisKey(x.id)));
      const right = ps.reduce((a, p) => a + (p?.right_count ?? 0), 0), wrong = ps.reduce((a, p) => a + (p?.wrong_count ?? 0), 0);
      const sure = ps.filter((p) => (p?.box ?? 0) >= 3).length;
      parts.push({ label: `${g.can} (${sure} von ${g.cards.length} sicher)`, right, wrong, level: levelOf(right, wrong, sure / g.cards.length >= 0.8) });
    }
  }
  c.heft.forEach((t) => parts.push({ label: `${t.name.replace(/^\d+ /, "")} (im Heft)`, right: 0, wrong: 0, level: t.status === 2 ? 3 : t.status === 1 ? 2 : 0 }));
  const order = [1, 0, 2, 3];
  parts.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || (a.right + a.wrong ? a.right / (a.right + a.wrong) : 1) - (b.right + b.wrong ? b.right / (b.right + b.wrong) : 1));
  const hardWords = c.cards.filter((x) => (x.p?.wrong_count ?? 0) >= 2 && (x.p?.box ?? 0) < 3)
    .sort((a, b) => (b.p!.wrong_count - a.p!.wrong_count)).slice(0, 8).map((x) => ({ term: x.card.term, translation: x.card.translation, wrong: x.p!.wrong_count }));
  const hardQuestions = wisCards(c.wisTopics).map((x) => ({ x, p: pm.get(wisKey(x.id)) }))
    .filter(({ p }) => (p?.wrong_count ?? 0) >= 2 && (p?.box ?? 0) < 3)
    .sort((a, b) => b.p!.wrong_count - a.p!.wrong_count).slice(0, 6).map(({ x, p }) => ({ q: x.fig ? `${x.a} (Abbildung)` : x.q, a: x.a, wrong: p!.wrong_count }));
  // Probetests und Übungsrunden zu dieser Arbeit aus dem Lernprotokoll
  const tests = s.data.learn_log.filter((x) => x.profile_id === profileId && x.topic.includes(e.title) && x.right_count + x.wrong_count > 0)
    .sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 6)
    .map((x) => ({ at: x.started_at, probe: x.topic.startsWith("Probe"), right: x.right_count, total: x.right_count + x.wrong_count, items: x.items ?? [] }));
  return { parts, hardWords, hardQuestions, tests };
}
