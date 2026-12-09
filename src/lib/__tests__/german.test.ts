import { describe, expect, it } from "vitest";
import { checkDe, DE_TYPES, DE_VERBS, tempusForm } from "../german";

const v = (inf: string) => DE_VERBS.find((x) => x.inf === inf)!;
describe("Deutsch: Tempus", () => {
  it("bildet alle Tempusformen", () => {
    expect(tempusForm(v("gehen"), 0, 2)).toBe("geht");
    expect(tempusForm(v("gehen"), 1, 3)).toBe("gingen");
    expect(tempusForm(v("gehen"), 2, 0)).toBe("bin gegangen");
    expect(tempusForm(v("spielen"), 3, 1)).toBe("hattest gespielt");
    expect(tempusForm(v("lesen"), 4, 4)).toBe("werdet lesen");
    expect(tempusForm(v("fahren"), 5, 2)).toBe("wird gefahren sein");
    expect(tempusForm(v("spielen"), 1, 4)).toBe("spieltet");
  });
  it("Antworten mit und ohne Pronomen", () => {
    expect(checkDe("Er ist gegangen.", { accept: ["ist gegangen", "er ist gegangen"] })).toBe(true);
    expect(checkDe("ist gegangen", { accept: ["ist gegangen"] })).toBe(true);
    expect(checkDe("ist gegehen", { accept: ["ist gegangen"] })).toBe(false);
  });
});
describe("Deutsch: alle Aufgabentypen", () => {
  for (const t of DE_TYPES) {
    it(`${t.id}: 400 Aufgaben sind lösbar`, () => {
      for (let i = 0; i < 400; i++) {
        const task = t.make();
        expect(task.prompt).not.toMatch(/undefined|NaN/);
        expect(checkDe(task.solution, task)).toBe(true);
        if (task.options) { for (const a of task.accept) expect(task.options).toContain(a); expect(new Set(task.options).size).toBe(task.options.length); }
      }
    });
  }
});
