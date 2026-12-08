import { describe, expect, it } from "vitest";
import { daysThisWeek, longestStreak, stars, stickers } from "../rewards";
import type { State } from "../store";
import type { Profile } from "../types";

const profile: Profile = { id: "p", name: "Lena", avatar: "", grade: 6, daily_goal: 20, subjects: ["lang", "math"] };
const st = (activity: { day: string; answers: number; correct: number }[]): State => ({
  data: { profiles: [profile], family_settings: [], exams: [], learn_log: [], topics: [], progress: [], languages: [], units: [], cards: [],
    activity: activity.map((a) => ({ profile_id: "p", ...a })) },
} as unknown as State);

describe("Belohnungen", () => {
  it("längste Serie", () => {
    expect(longestStreak(new Set(["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-05"]))).toBe(3);
    expect(longestStreak(new Set())).toBe(0);
  });
  it("ein Stern je 10 richtige Antworten", () => {
    expect(stars(st([{ day: "2026-01-01", answers: 30, correct: 25 }]), "p")).toBe(2);
  });
  it("zählt Lerntage der aktuellen Woche ab Montag", () => {
    const wed = new Date(2026, 11, 9); // Mittwoch, 9.12.2026
    const s = st([{ day: "2026-12-07", answers: 5, correct: 5 }, { day: "2026-12-09", answers: 5, correct: 5 }, { day: "2026-12-06", answers: 5, correct: 5 }]);
    expect(daysThisWeek(s, "p", wed)).toBe(2); // Sonntag 6.12. gehört zur Vorwoche
  });
  it("Sticker für eine 3-Tage-Serie", () => {
    const s = st(["2026-01-01", "2026-01-02", "2026-01-03"].map((day) => ({ day, answers: 1, correct: 1 })));
    const list = stickers(s, profile);
    expect(list.find((x) => x.id === "s3")?.earned).toBe(true);
    expect(list.find((x) => x.id === "s7")?.earned).toBe(false);
  });
});
