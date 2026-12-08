// Hilfsfunktionen für die Lernspiele (ohne Oberfläche, damit sie testbar sind).
import { shuffle } from "./srs";

/** Erste Bedeutung einer Übersetzung, ohne Klammern – für kurze Spielkarten. */
export function shortMeaning(s: string): string {
  return s.split(";")[0].replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim() || s.trim();
}

/** Wort für den Buchstabensalat: "to arrive" → "arrive"; nur ein Wort mit 3–12 Buchstaben, sonst null. */
export function puzzleWord(term: string): string | null {
  const w = term.trim().replace(/^to /i, "");
  return /^[\p{L}]{3,12}$/u.test(w) ? w : null;
}

/** Buchstaben mischen, aber nie in der richtigen Reihenfolge lassen (außer alle gleich). */
export function scramble(word: string): string[] {
  const letters = [...word];
  if (new Set(letters.map((l) => l.toLowerCase())).size < 2) return letters;
  for (let i = 0; i < 20; i++) {
    const s = shuffle(letters);
    if (s.join("") !== word) return s;
  }
  return [...letters].reverse();
}

/** Sterne beim Memory: wenige Versuche = mehr Sterne. */
export function memoryStars(pairs: number, moves: number): number {
  return moves <= pairs * 1.5 ? 3 : moves <= pairs * 2.2 ? 2 : 1;
}
