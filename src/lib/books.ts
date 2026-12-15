// Kapitelverzeichnisse von Schulbüchern für den Kapitel-Tracker.
// Je Kapitel: Lerneinheiten mit Seitenzahl. "Training & Test" fasst Rückblick, Training und Test zusammen.
export type BookChapter = { title: string; sections: [string, number, string[]?][] };
export type Book = { id: string; name: string; subject: string; chapters: BookChapter[] };

export const BOOKS: Book[] = [
  {
    id: "ls6-bw",
    name: "Lambacher Schweizer 6 (Baden-Württemberg)",
    subject: "Mathe",
    chapters: [
      { title: "I Rationale Zahlen", sections: [
        ["1 Anteile und Brüche", 8, ["anteil"]], ["2 Kürzen und Erweitern", 12, ["kuerzen", "erweitern"]], ["3 Brüche als Quotienten", 16, ["gemischt", "quotient"]],
        ["4 Brüche auf der Zahlengerade", 19, ["zahlengerade"]], ["5 Brüche vergleichen", 22, ["vergleichen"]], ["6 Verhältnisse", 26],
        ["7 Dezimalschreibweise", 28, ["bruch_dez", "dez_bruch"]], ["8 Größen und Dezimalzahlen vergleichen", 31, ["dez_vergleich", "groessen"]], ["Training & Test", 36],
      ] },
      { title: "II Rationale Zahlen addieren und subtrahieren", sections: [
        ["1 Positive Brüche addieren und subtrahieren", 42, ["add_pos"]], ["2 Brüche addieren und subtrahieren", 46, ["add_pos", "add_neg"]],
        ["3 Dezimalzahlen addieren und subtrahieren", 50, ["dez_add"]], ["4 Dezimalzahlen runden und überschlagen", 53, ["runden", "ueberschlag"]],
        ["5 Rechenregeln und Rechenvorteile", 57, ["rechentricks"]], ["6 Größen addieren und subtrahieren", 60, ["groessen_rechnen", "groessen"]], ["Training & Test", 64],
      ] },
      { title: "III Winkel messen und zeichnen", sections: [
        ["1 Winkel und Winkelweite", 72], ["2 Winkel messen und zeichnen", 75], ["3 Winkelarten", 79],
        ["4 Überstumpfe Winkel", 84], ["5 Kreisausschnitte und Kreisdiagramme", 87], ["Training & Test", 91],
      ] },
      { title: "IV Rationale Zahlen multiplizieren und dividieren", sections: [
        ["1 Brüche vervielfachen und teilen", 96, ["mal_ganz", "mal_gemischt"]], ["2 Brüche multiplizieren", 100, ["mal"]], ["3 Brüche dividieren", 105, ["geteilt"]],
        ["4 Rechenarten verbinden – Rechenvorteile", 109, ["mal", "geteilt", "add_pos"]], ["5 Mit Zehnerpotenzen multiplizieren und dividieren", 113, ["zehner"]],
        ["6 Dezimalzahlen multiplizieren", 116, ["dez_mal"]], ["7 Dezimalzahlen durch ganze Zahlen dividieren", 121, ["dez_div"]],
        ["8 Dezimalzahlen dividieren", 124, ["dez_div"]], ["Training & Test", 129],
      ] },
      { title: "V Flächeninhalte von Dreiecken, Vierecken und Kreisen", sections: [
        ["1 Abstände", 136], ["2 Flächeninhalte von Parallelogrammen", 139], ["3 Höhen im Dreieck", 144],
        ["4 Flächeninhalte von Dreiecken", 147], ["5 Flächeninhalte von Trapezen", 151], ["6 Umfang eines Kreises", 155],
        ["7 Flächeninhalte von Kreisen", 158], ["Training & Test", 162],
      ] },
      { title: "VI Dreisatzrechnung – Abhängigkeiten beschreiben", sections: [
        ["1 Proportionale Zusammenhänge", 168], ["2 Dreisatz bei proportionalen Zusammenhängen", 171],
        ["3 Antiproportionale Zusammenhänge", 176], ["4 Dreisatz bei antiproportionalen Zusammenhängen", 179],
        ["5 Zusammenhänge zwischen Größen darstellen", 183], ["Training & Test", 187],
      ] },
      { title: "VII Daten darstellen und interpretieren", sections: [
        ["1 Prozente", 194], ["2 Relative Häufigkeit und Diagramme", 198], ["3 Arithmetisches Mittel", 203],
        ["4 Statistische Untersuchungen", 206], ["Training & Test", 211],
      ] },
    ],
  },
];

/** Aufgabentypen des Bruch-Trainers, die zu einer Lerneinheit im Buch passen. */
export function typesForSection(name: string): string[] {
  for (const b of BOOKS) for (const c of b.chapters) for (const [n, , types] of c.sections) if (n === name) return types ?? [];
  return [];
}
