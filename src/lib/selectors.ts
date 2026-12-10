import { wisTopicsFor } from "./knowledge";
import type { State } from "./store";
import type { Card, Language, Progress, Unit } from "./types";
import { isDue } from "./srs";

export const cardKey = (c: Card) => `card:${c.id}`;

export function progressMap(s: State, profileId: string): Map<string, Progress> {
  return new Map(s.data.progress.filter((p) => p.profile_id === profileId).map((p) => [p.item_key, p]));
}

export type CardWithCtx = { card: Card; unit: Unit; lang: Language; p?: Progress };

export function cardsOf(s: State, profileId: string, filter?: { languageId?: string; unitId?: string }): CardWithCtx[] {
  const pm = progressMap(s, profileId);
  const langs = new Map(s.data.languages.map((l) => [l.id, l]));
  const units = new Map(
    s.data.units
      .filter((u) => u.profile_id === profileId && (!filter?.languageId || u.language_id === filter.languageId) && (!filter?.unitId || u.id === filter.unitId))
      .map((u) => [u.id, u]),
  );
  const out: CardWithCtx[] = [];
  for (const c of s.data.cards) {
    const unit = units.get(c.unit_id);
    if (!unit) continue;
    const lang = langs.get(unit.language_id);
    if (!lang) continue;
    out.push({ card: c, unit, lang, p: pm.get(cardKey(c)) });
  }
  return out;
}

export function boxCounts(ps: (Progress | undefined)[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const p of ps) counts[p?.box ?? 0]++;
  return counts;
}

export const dueCount = (ps: (Progress | undefined)[]) => ps.filter((p) => isDue(p)).length;

export function langsOfProfile(s: State, profileId: string): Language[] {
  const ids = new Set(s.data.units.filter((u) => u.profile_id === profileId).map((u) => u.language_id));
  return s.data.languages.filter((l) => ids.has(l.id)).sort((a, b) => a.name.localeCompare(b.name, "de"));
}

export const isKid = (grade: number) => grade > 0 && grade <= 4;

/** Unregelmäßige Verben ab Klasse 5 und für Erwachsene, sobald Sprachen gelernt werden. */
export const showVerbs = (p: { subjects: string[]; grade: number }) => p.subjects.includes("lang") && (p.grade === 0 || p.grade >= 5);

/** Lernt dieses Profil Latein (es gibt eine Lektion in einer Sprache "Latein" bzw. Kürzel LA)? */
export function learnsLatin(s: State, profileId: string): boolean {
  return langsOfProfile(s, profileId).some((l) => l.short.toUpperCase() === "LA" || /latein/i.test(l.name));
}

/** Lernt dieses Profil Englisch? */
export function learnsEnglish(s: State, profileId: string): boolean {
  return langsOfProfile(s, profileId).some((l) => l.short.toUpperCase() === "EN" || /englisch|english/i.test(l.name));
}

/** Deutsch-Grammatik für Schulkinder ab Klasse 5. */
export const showGerman = (p: { grade: number }) => p.grade >= 5;
/** Wissensfächer (Biologie, Sachunterricht …): wenn es Themen für die Klassenstufe gibt. */
export const showKnowledge = (p: { grade: number }) => wisTopicsFor(p.grade).length > 0;
/** Deutsche Lernwörter: werden als Diktat abgefragt (vorlesen + aufschreiben). */
export const isDictLang = (l: Pick<Language, "tts" | "name">) => (l.tts ?? "").toLowerCase().startsWith("de") || /deutsch|lernw/i.test(l.name);
