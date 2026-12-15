import { describe, expect, it } from "vitest";
import { checkFrac, checkNum, dec, F, red, TYPES, type FracInput } from "../fractions";

const inp = (p: Partial<FracInput>): FracInput => ({ neg: false, whole: "", num: "", den: "", ...p });

describe("Bruch-Prüfung", () => {
  const a = { kind: "frac" as const, value: F(3, 4) };
  it("erkennt richtig, ungekürzt und falsch", () => {
    expect(checkFrac(inp({ num: "3", den: "4" }), a)).toBe("right");
    expect(checkFrac(inp({ num: "6", den: "8" }), a)).toBe("unreduced");
    expect(checkFrac(inp({ num: "2", den: "3" }), a)).toBe("wrong");
    expect(checkFrac(inp({ num: "3", den: "4", neg: true }), a)).toBe("wrong");
  });
  it("akzeptiert gemischte Zahl und unechten Bruch", () => {
    const b = { kind: "frac" as const, value: F(11, 4) };
    expect(checkFrac(inp({ whole: "2", num: "3", den: "4" }), b)).toBe("right");
    expect(checkFrac(inp({ num: "11", den: "4" }), b)).toBe("right");
    expect(checkFrac(inp({ num: "11", den: "4" }), { ...b, form: "mixed" })).toBe("form");
    expect(checkFrac(inp({ whole: "2", num: "3", den: "4" }), { ...b, form: "improper" })).toBe("form");
  });
  it("ganze Zahlen und negative Ergebnisse", () => {
    expect(checkFrac(inp({ whole: "2" }), { kind: "frac", value: F(2) })).toBe("right");
    expect(checkFrac(inp({ num: "4", den: "2" }), { kind: "frac", value: F(2) })).toBe("unreduced");
    expect(checkFrac(inp({ neg: true, num: "1", den: "12" }), { kind: "frac", value: F(-1, 12) })).toBe("right");
  });
  it("Erweitern verlangt den vorgegebenen Nenner", () => {
    const e = { kind: "frac" as const, value: F(3, 4), fixedDen: 20 };
    expect(checkFrac(inp({ num: "15", den: "20" }), e)).toBe("right");
    expect(checkFrac(inp({ num: "3", den: "4" }), e)).toBe("form");
  });
  it("Dezimalzahlen mit Komma", () => {
    expect(checkNum("0,75", 0.75)).toBe("right");
    expect(checkNum(" 12.5 ", 12.5)).toBe("right");
    expect(checkNum("−3,2", -3.2)).toBe("right");
    expect(checkNum("0,7", 0.75)).toBe("wrong");
    expect(checkNum("abc", 1)).toBe("wrong");
  });
});

describe("Alle Aufgabentypen", () => {
  for (const t of TYPES) {
    it(`${t.id}: 500 Aufgaben sind lösbar und eindeutig`, () => {
      for (let i = 0; i < 500; i++) {
        const task = t.make();
        expect(task.prompt).not.toMatch(/NaN|undefined|Infinity/);
        const a = task.answer;
        if (a.kind === "num") {
          expect(Number.isFinite(a.value)).toBe(true);
          expect(checkNum(dec(a.value), a.value)).toBe("right");
        } else if (a.kind === "frac") {
          expect(a.value.d).not.toBe(0);
          const r = red(a.value);
          const neg = r.n < 0, n = Math.abs(r.n);
          let given: FracInput;
          if (a.fixedDen) given = inp({ num: String((a.value.n * a.fixedDen) / a.value.d), den: String(a.fixedDen) });
          else if (a.form === "mixed") given = inp({ whole: String(Math.floor(n / r.d)), num: String(n % r.d), den: String(r.d) });
          else if (r.d === 1) given = inp({ neg, whole: String(n) });
          else given = inp({ neg, num: String(n), den: String(r.d) });
          expect(checkFrac(given, a), `${task.prompt} → ${JSON.stringify(given)}`).toBe("right");
        }
      }
    });
  }
  it("Runden rundet kaufmännisch", () => {
    for (let i = 0; i < 300; i++) {
      const task = TYPES.find((t) => t.id === "runden")!.make();
      const x = Number(task.prompt.replace(",", "."));
      const a = task.answer as { value: number };
      expect(Math.abs(a.value - x)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });
});

describe("Gemischte Zahl mal ganze Zahl", () => {
  it("4 · 3 3/7 = 13 5/7 (auch als 96/7), ungekürzt gilt nicht", () => {
    const ans = { kind: "frac" as const, value: F(96, 7) };
    expect(checkFrac(inp({ whole: "13", num: "5", den: "7" }), ans)).toBe("right");
    expect(checkFrac(inp({ num: "96", den: "7" }), ans)).toBe("right");
    expect(checkFrac(inp({ whole: "12", num: "12", den: "7" }), ans)).toBe("unreduced");
  });
  it("Lösungsweg rechnet richtig", () => {
    for (let i = 0; i < 200; i++) {
      const t = TYPES.find((x) => x.id === "mal_gemischt")!.make();
      const [, k, w, n, d] = t.prompt.match(/^(\d+) · \[(\d+) (\d+)\/(\d+)\]$/)!.map(Number);
      const a = t.answer as { kind: "frac"; value: { n: number; d: number } };
      expect(a.value.n * d).toBe(k * (w * d + n) * a.value.d);
    }
  });
});
