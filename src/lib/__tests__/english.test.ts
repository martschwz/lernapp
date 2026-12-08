import { describe, expect, it } from "vitest";
import { checkEn, EN_TYPES, ingOf, normEn, pastOf } from "../english";

describe("Formen", () => {
  it("simple past regelmäßig mit Rechtschreibregeln", () => {
    expect(pastOf({ v: "play", obj: "" })).toBe("played");
    expect(pastOf({ v: "try", obj: "" })).toBe("tried");
    expect(pastOf({ v: "dance", obj: "" })).toBe("danced");
    expect(pastOf({ v: "stop", obj: "" })).toBe("stopped");
    expect(pastOf({ v: "travel", obj: "", past: "travelled" })).toBe("travelled");
  });
  it("-ing-Form", () => {
    expect(ingOf({ v: "dance", obj: "" })).toBe("dancing");
    expect(ingOf({ v: "swim", obj: "" })).toBe("swimming");
    expect(ingOf({ v: "see", obj: "" })).toBe("seeing");
    expect(ingOf({ v: "play", obj: "" })).toBe("playing");
  });
});

describe("Prüfung", () => {
  it("Kurzformen, Großschreibung und Satzzeichen sind egal", () => {
    expect(normEn("Didn't GO.")).toBe("did not go");
    expect(checkEn("did not play", { accept: ["didn't play"] })).toBe(true);
    expect(checkEn("'s just eaten", { accept: ["has just eaten"] })).toBe(true);
    expect(checkEn("did you see a great film yesterday", { accept: ["Did you see a great film yesterday?"] })).toBe(true);
    expect(checkEn("goed", { accept: ["went"] })).toBe(false);
    expect(checkEn("", { accept: ["went"] })).toBe(false);
  });
});

describe("Alle Aufgabentypen", () => {
  for (const t of EN_TYPES) {
    it(`${t.id}: 500 Aufgaben sind lösbar`, () => {
      for (let i = 0; i < 500; i++) {
        const task = t.make();
        expect(task.prompt).not.toMatch(/undefined|NaN/);
        expect(task.accept.length).toBeGreaterThan(0);
        expect(checkEn(task.solution, task)).toBe(true);
        if (task.options) {
          for (const a of task.accept) expect(task.options).toContain(a);
          expect(new Set(task.options).size).toBe(task.options.length);
        }
      }
    });
  }
});
