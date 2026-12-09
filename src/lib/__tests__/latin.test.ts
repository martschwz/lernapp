import { describe, expect, it } from "vitest";
import { checkLat, decline, DEFAULT_LAT, imperative, LAT_NOUNS, LAT_TYPES, LAT_VERBS, normLat, present } from "../latin";

const verb = (inf: string) => LAT_VERBS.find((v) => v.inf === inf)!;
const noun = (nom: string) => LAT_NOUNS.find((n) => n.nom === nom)!;

describe("Konjugation", () => {
  it("a-, e-, i-Konjugation und dare", () => {
    expect(present(verb("amāre"))).toEqual(["amō", "amās", "amat", "amāmus", "amātis", "amant"]);
    expect(present(verb("vidēre"))).toEqual(["videō", "vidēs", "videt", "vidēmus", "vidētis", "vident"]);
    expect(present(verb("venīre"))).toEqual(["veniō", "venīs", "venit", "venīmus", "venītis", "veniunt"]);
    expect(present(verb("dare"))).toEqual(["dō", "dās", "dat", "damus", "datis", "dant"]);
    expect(present(verb("stāre"))[0]).toBe("stō");
  });
  it("Imperativ", () => {
    expect(imperative(verb("vocāre"))).toEqual(["vocā", "vocāte"]);
    expect(imperative(verb("vidēre"))).toEqual(["vidē", "vidēte"]);
    expect(imperative(verb("audīre"))).toEqual(["audī", "audīte"]);
  });
});

describe("Deklination", () => {
  it("a- und o-Deklination", () => {
    expect(decline(noun("puella"), 3, true)).toBe("puellās");
    expect(decline(noun("puella"), 4, false)).toBe("puellā");
    expect(decline(noun("dominus"), 4, true)).toBe("dominīs");
    expect(decline(noun("servus"), 1, true)).toBe("servōrum");
  });
});

describe("Prüfung", () => {
  it("Längenzeichen sind freiwillig, Ausrufezeichen egal", () => {
    expect(normLat("Puellās")).toBe("puellas");
    const t = { type: "imp", prompt: "", question: "", accept: ["vocāte"], solution: "vocāte!" };
    expect(checkLat("vocate!", t)).toBe(true);
    expect(checkLat("vocate", t)).toBe(true);
    expect(checkLat("vocat", t)).toBe(false);
  });
});

describe("Alle Aufgabentypen", () => {
  for (const t of LAT_TYPES) {
    it(`${t.id}: 400 Aufgaben sind lösbar`, () => {
      for (const opts of [DEFAULT_LAT, { cases: [0, 1, 2, 3, 4], persons: "third" as const }]) {
        for (let i = 0; i < 200; i++) {
          const task = t.make(opts);
          expect(task.accept.length).toBeGreaterThan(0);
          expect(task.prompt).not.toMatch(/undefined|NaN/);
          expect(checkLat(task.accept[0], task)).toBe(true);
          if (task.options) for (const a of task.accept) expect(task.options).toContain(a);
        }
      }
    });
  }
  it("mehrdeutige Formen: puellae ist Nom. Pl. und Gen./Dat. Sg.", () => {
    const t = LAT_TYPES.find((x) => x.id === "dekl_best")!;
    for (let i = 0; i < 2000; i++) {
      const task = t.make({ cases: [0, 1, 2, 3, 4], persons: "all" });
      if (task.prompt === "puellae") { expect(task.accept).toEqual(expect.arrayContaining(["Nominativ Plural", "Genitiv Singular", "Dativ Singular"])); return; }
    }
  });
});

describe("Perfekt", () => {
  it("bildet Perfektstamm und Formen", async () => {
    const { PERF_VERBS, perfect } = await import("../latin");
    const pv = (inf: string) => PERF_VERBS.find((v) => v.inf === inf)!.perf;
    expect(pv("vocāre")).toBe("vocāvī");
    expect(pv("vidēre")).toBe("vīdī");
    expect(pv("audīre")).toBe("audīvī");
    expect(pv("dare")).toBe("dedī");
    expect(pv("esse")).toBe("fuī");
    expect(pv("timēre")).toBe("timuī");
    expect(perfect("vocāvī")).toEqual(["vocāvī", "vocāvistī", "vocāvit", "vocāvimus", "vocāvistis", "vocāvērunt"]);
    expect(PERF_VERBS.some((v) => v.inf === "gaudēre")).toBe(false);
  });
  it("alle Typen erzeugen lösbare Aufgaben", () => {
    for (const t of LAT_TYPES) for (let i = 0; i < 300; i++) {
      const task = t.make(DEFAULT_LAT);
      expect(task.accept.length).toBeGreaterThan(0);
      expect(checkLat(task.accept[0], task)).toBe(true);
      if (task.options) for (const a of task.accept) expect(task.options).toContain(a);
    }
  });
});
