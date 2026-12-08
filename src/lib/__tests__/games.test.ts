import { describe, expect, it } from "vitest";
import { memoryStars, puzzleWord, scramble, shortMeaning } from "../games";

describe("Lernspiele", () => {
  it("kurze Bedeutung", () => {
    expect(shortMeaning("Ferien; Urlaub")).toBe("Ferien");
    expect(shortMeaning("(sich) ausleihen")).toBe("ausleihen");
  });
  it("Wörter für den Buchstabensalat", () => {
    expect(puzzleWord("to arrive")).toBe("arrive");
    expect(puzzleWord("Fahrrad")).toBe("Fahrrad");
    expect(puzzleWord("rock climbing")).toBeNull();
    expect(puzzleWord("ab")).toBeNull();
    expect(puzzleWord("Straße")).toBe("Straße");
  });
  it("Buchstaben sind gemischt, aber vollständig", () => {
    for (let i = 0; i < 200; i++) {
      const s = scramble("castle");
      expect(s.join("")).not.toBe("castle");
      expect([...s].sort().join("")).toBe([..."castle"].sort().join(""));
    }
  });
  it("Sterne beim Memory", () => {
    expect(memoryStars(6, 7)).toBe(3);
    expect(memoryStars(6, 12)).toBe(2);
    expect(memoryStars(6, 20)).toBe(1);
  });
});
