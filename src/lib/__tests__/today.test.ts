import { describe, expect, it } from "vitest";
import { planToday } from "../today";
import type { State } from "../store";
import type { Profile } from "../types";

const profile: Profile = { id: "p", name: "Lena", avatar: "🦊", grade: 6, daily_goal: 20, subjects: ["lang", "math"] };
function state(extra: Partial<State["data"]> = {}): State {
  const cards = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, unit_id: "u", term: `t${i}`, translation: `d${i}`, info: "", position: i }));
  return {
    data: {
      profiles: [profile], family_settings: [], activity: [], learn_log: [], topics: [], progress: [],
      languages: [{ id: "en", name: "Englisch", short: "EN", tts: null, chars: "", info_label: "", lenient: false, color: "#000", default_dir: "de" }],
      units: [{ id: "u", profile_id: "p", language_id: "en", name: "Unit 1" }], cards, ...extra,
    },
  } as unknown as State;
}

describe("Heute lernen", () => {
  it("nimmt höchstens 12 fällige Vokabeln", () => {
    const st = planToday(state(), profile).stations;
    expect(st.find((x) => x.kind === "vocab")?.count).toBe(12);
  });
  it("mischt aktuelles Mathe-Thema mit Wiederholung", () => {
    const plan = planToday(state({
      topics: [{ id: "t", profile_id: "p", subject: "Mathe", book: "", chapter: "I", name: "2 Kürzen und Erweitern", position: 1, status: 1, note: "" }],
      progress: [{ profile_id: "p", item_key: "frac:anteil", box: 2, due: "2000-01-01T00:00:00Z", right_count: 1, wrong_count: 0 }],
    }), profile);
    const frac = plan.stations.find((x) => x.kind === "frac");
    expect(frac && frac.kind === "frac" && frac.current).toEqual(["kuerzen", "erweitern"]);
    expect(frac && frac.kind === "frac" && frac.review).toEqual(["anteil"]);
  });
  it("gibt einen Hinweis, wenn für Mathe noch nichts festgelegt ist", () => {
    const plan = planToday(state(), profile);
    expect(plan.stations.some((x) => x.kind === "frac")).toBe(false);
    expect(plan.hints.length).toBe(1);
  });
  it("Grundschulkinder bekommen das 1×1", () => {
    const kid = { ...profile, grade: 3 };
    expect(planToday(state(), kid).stations.some((x) => x.kind === "times")).toBe(true);
  });
});

describe("Heute lernen: eigene Mengen", () => {
  it("nimmt die eingestellte Anzahl Vokabeln", () => {
    const p = { ...profile, today: { vocab: 5 } };
    expect(planToday(state(), p).stations.find((x) => x.kind === "vocab")?.count).toBe(5);
  });
  it("0 schaltet die Station aus", () => {
    const p = { ...profile, grade: 3, today: { vocab: 0, math: 0 } };
    expect(planToday(state(), p).stations).toEqual([]);
  });
});
