import { describe, expect, it } from "vitest";
import { planToday } from "../today";
import type { State } from "../store";
import type { Profile } from "../types";

const profile: Profile = { id: "p", name: "Lena", avatar: "🦊", grade: 6, daily_goal: 20, subjects: ["lang", "math"] };
function state(extra: Partial<State["data"]> = {}): State {
  const cards = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, unit_id: "u", term: `t${i}`, translation: `d${i}`, info: "", position: i }));
  return {
    data: {
      profiles: [profile], family_settings: [], exams: [], activity: [], learn_log: [], topics: [], progress: [],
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

describe("Klassenarbeiten im Tagesplan", () => {
  const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const exam = (days: number, extra = {}) => ({ id: "x", profile_id: "p", subject: "Englisch", title: "Vokabeltest", date: inDays(days), unit_ids: ["u"], topic_ids: [], lat_types: [], grade: "", note: "", ...extra });
  it("verteilt die Vokabeln auf die Tage bis zur Arbeit", () => {
    const plan = planToday(state({ exams: [exam(6)] }), profile);
    const st = plan.stations[0];
    expect(st.kind).toBe("examVocab");
    expect(st.count).toBe(5); // 20 Vokabeln auf 4 Tage
    // Die normale Vokabel-Station nimmt die Arbeits-Lektion nicht doppelt
    expect(plan.stations.some((x) => x.kind === "vocab")).toBe(false);
  });
  it("macht in den letzten zwei Tagen einen Probetest mit allem", () => {
    const st = planToday(state({ exams: [exam(2)] }), profile).stations[0];
    expect(st.kind === "examVocab" && st.probe).toBe(true);
    expect(st.count).toBe(20);
  });
  it("ignoriert Arbeiten, die weiter als 14 Tage weg oder vorbei sind", () => {
    expect(planToday(state({ exams: [exam(20)] }), profile).stations[0].kind).toBe("vocab");
    expect(planToday(state({ exams: [exam(-1)] }), profile).stations[0].kind).toBe("vocab");
  });
  it("Mathe-Arbeit übernimmt die Bruch-Typen aus den Kapiteln", () => {
    const plan = planToday(state({
      topics: [{ id: "t", profile_id: "p", subject: "Mathe", book: "", chapter: "IV", name: "3 Brüche dividieren", position: 1, status: 0, note: "" }],
      exams: [exam(5, { subject: "Mathe", unit_ids: [], topic_ids: ["t"] })],
    }), profile);
    const m = plan.stations.find((x) => x.kind === "frac");
    expect(m && m.kind === "frac" && m.current).toEqual(["geteilt"]);
  });
});

describe("Englisch-Grammatik", () => {
  it("Klassenarbeit mit Englisch-Grammatik bekommt eine eigene Station", () => {
    const d = new Date(); d.setDate(d.getDate() + 6);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const ex = { id: "x", profile_id: "p", subject: "Englisch", title: "Test", date, unit_ids: [], topic_ids: [], lat_types: ["en:past_reg", "en:compare"], grade: "", note: "" };
    const st = planToday(state({ exams: [ex] }), profile).stations.find((x) => x.kind === "english");
    expect(st && st.kind === "english" && st.types).toEqual(["past_reg", "compare"]);
  });
  it("begonnene, fällige Themen kommen in den Tagesplan", () => {
    const st = planToday(state({ progress: [{ profile_id: "p", item_key: "eng:adverb", box: 1, due: "2000-01-01T00:00:00Z", right_count: 0, wrong_count: 1 }] }), profile)
      .stations.find((x) => x.kind === "english");
    expect(st && st.kind === "english" && st.types).toEqual(["adverb"]);
  });
});

describe("Deutsch-Grammatik", () => {
  it("Deutsch-Arbeit in 2 Tagen gibt einen Probetest mit allen Themen", () => {
    const d = new Date(); d.setDate(d.getDate() + 2);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const ex = { id: "x", profile_id: "p", subject: "Deutsch", title: "Klassenarbeit Wortarten", date, unit_ids: [], topic_ids: [], lat_types: ["de:wortart", "de:junktion"], grade: "", note: "" };
    const st = planToday(state({ exams: [ex] }), profile).stations.find((x) => x.kind === "german");
    expect(st && st.kind === "german" && st.probe).toBe(true);
    expect(st && st.kind === "german" && st.types).toEqual(["wortart", "junktion"]);
  });
});

describe("Arbeit direkt üben", () => {
  it("gibt auch am Tag der Arbeit und 20 Tage vorher Aufgaben", async () => {
    const { stationsForExam } = await import("../exams");
    for (const plus of [0, 20]) {
      const d = new Date(); d.setDate(d.getDate() + plus);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const ex = { id: "x", profile_id: "p", subject: "Deutsch", title: "KA", date, unit_ids: ["u"], topic_ids: [], lat_types: ["de:wortart"], grade: "", note: "" };
      const r = stationsForExam(state({ exams: [ex] }), profile, ex, 8, true);
      expect(r.stations.map((x) => x.kind).sort()).toEqual(["examVocab", "german"]);
    }
  });
});

describe("Lektionen auswählen", () => {
  it("lässt nicht ausgewählte Lektionen weg", () => {
    const p2 = { ...profile, today: { units: ["andere"] } };
    expect(planToday(state(), p2).stations.some((x) => x.kind === "vocab")).toBe(false);
    const p3 = { ...profile, today: { units: ["u"] } };
    expect(planToday(state(), p3).stations.some((x) => x.kind === "vocab")).toBe(true);
  });
});

describe("Auswertung Klassenarbeit", () => {
  it("sortiert Haken nach vorne", async () => {
    const { examBreakdown } = await import("../exams");
    const ex = { id: "x", profile_id: "p", subject: "Deutsch", title: "KA", date: "2099-01-01", unit_ids: [], topic_ids: [], lat_types: ["de:wortart", "de:junktion", "de:nomen"], grade: "", note: "" };
    const progress = [
      { profile_id: "p", item_key: "deu:wortart", box: 3, due: "2099-01-01", right_count: 18, wrong_count: 2 },
      { profile_id: "p", item_key: "deu:junktion", box: 1, due: "2000-01-01", right_count: 3, wrong_count: 7 },
    ];
    const b = examBreakdown(state({ exams: [ex], progress } as never), "p", ex);
    expect(b.parts.map((x) => [x.level, x.right])).toEqual([[1, 3], [0, 0], [3, 18]]);
  });
});

describe("Mathe-Arbeit mit direkt gewählten Aufgabentypen", () => {
  it("nimmt fr:-Typen in die Station", async () => {
    const { stationsForExam } = await import("../exams");
    const ex = { id: "m", profile_id: "p", subject: "Mathe", title: "KA Brüche", date: "2099-01-01", unit_ids: [], topic_ids: [], lat_types: ["fr:add_pos", "fr:groessen"], grade: "", note: "" };
    const r = stationsForExam(state({ exams: [ex] }), profile, ex, 8, true);
    const st = r.stations.find((x) => x.kind === "frac");
    expect(st && st.kind === "frac" && st.current).toEqual(["add_pos", "groessen"]);
    expect(r.stations.some((x) => x.kind === "latin")).toBe(false);
  });
});

describe("Biologie", () => {
  it("hat eindeutige Karten-IDs, alle Abbildungsnummern und sinnvolle Auswahl-Antworten", async () => {
    const { WIS_TOPICS, FIGURES, wisOptions } = await import("../knowledge");
    const cards = WIS_TOPICS.flatMap((t) => t.groups.flatMap((g) => g.cards));
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    for (const c of cards) {
      expect(c.q && c.a).toBeTruthy();
      const o = wisOptions(c);
      expect(o).toContain(c.a);
      expect(new Set(o).size).toBe(o.length);
      expect(o.length).toBe(4);
      if (c.fig) expect(FIGURES[c.fig.id].labels[c.fig.n - 1]).toBe(c.a);
    }
  });
  it("nimmt begonnene Themen mit fälligen Fragen in „Heute lernen“, aber nicht ungeöffnete", () => {
    expect(planToday(state(), profile).stations.some((x) => x.kind === "knowledge")).toBe(false);
    const progress = [{ profile_id: "p", item_key: "wis:wurm.bau.1", box: 1, due: "2000-01-01T00:00:00Z", right_count: 0, wrong_count: 1 }];
    const st = planToday(state({ progress } as never), profile).stations.find((x) => x.kind === "knowledge");
    expect(st && st.kind === "knowledge" && st.topics).toEqual(["wurm"]);
    expect(st?.count).toBe(8);
  });
  it("Bio-Arbeit: Station, Bereitschaft und Auswertung je „Ich kann …“-Punkt", async () => {
    const { stationsForExam, readiness, examBreakdown, examContent } = await import("../exams");
    const ex = { id: "b", profile_id: "p", subject: "Biologie", title: "KA Bio", date: "2099-01-01", unit_ids: [], topic_ids: [], lat_types: ["wi:wurm", "wi:insekt"], grade: "", note: "" };
    const s = state({ exams: [ex] } as never);
    expect(examContent(s, "p", ex).latTypes).toEqual([]);
    const st = stationsForExam(s, profile, ex, 8, true).stations.find((x) => x.kind === "knowledge");
    expect(st && st.kind === "knowledge" && st.cardIds?.length).toBe(6);
    expect(readiness(s, "p", ex)).toBe(0);
    expect(examBreakdown(s, "p", ex).parts).toHaveLength(8);
    // zwei Tage vorher: Probetest mit 20 Fragen
    const soon = new Date(); soon.setDate(soon.getDate() + 2);
    const ex2 = { ...ex, date: `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, "0")}-${String(soon.getDate()).padStart(2, "0")}` };
    const st2 = stationsForExam(state({ exams: [ex2] } as never), profile, ex2, 8).stations[0];
    expect(st2.kind === "knowledge" && st2.probe && st2.count).toBe(20);
  });
});

describe("Sachunterricht (Klasse 3)", () => {
  it("zeigt Klasse 3 nur Sachunterricht, Klasse 6 nur Biologie, Erwachsenen nichts", async () => {
    const { wisSubjectsFor } = await import("../knowledge");
    expect(wisSubjectsFor(3)).toEqual(["Sachunterricht"]);
    expect(wisSubjectsFor(6)).toEqual(["Biologie"]);
    expect(wisSubjectsFor(0)).toEqual([]);
  });
  it("Wetter-Arbeit gibt eine Station und zählt nicht für Biologie", async () => {
    const { stationsForExam } = await import("../exams");
    const kid: Profile = { ...profile, id: "k", grade: 3 };
    const ex = { id: "w", profile_id: "k", subject: "Sachunterricht", title: "KA Wetter", date: "2099-01-01", unit_ids: [], topic_ids: [], lat_types: ["wi:wetter"], grade: "", note: "" };
    const st = stationsForExam(state({ exams: [ex], profiles: [kid] } as never), kid, ex, 8, true).stations[0];
    expect(st.kind === "knowledge" && st.topics).toEqual(["wetter"]);
    const progress = [{ profile_id: "k", item_key: "wis:wetter.sonne.1", box: 1, due: "2000-01-01T00:00:00Z", right_count: 0, wrong_count: 1 }];
    const plan = planToday(state({ progress, profiles: [kid] } as never), kid);
    expect(plan.stations.find((x) => x.kind === "knowledge")?.title).toBe("Sachunterricht");
  });
});

describe("Auswahl-Antworten", () => {
  it("nimmt bei Wetter die eigenen falschen Antworten", async () => {
    const { wisTopicById, wisOptions } = await import("../knowledge");
    const cards = wisTopicById("wetter")!.groups.flatMap((g) => g.cards).filter((c) => !c.fig);
    for (const c of cards) {
      expect(c.wrong).toHaveLength(3);
      expect(new Set(wisOptions(c))).toEqual(new Set([c.a, ...c.wrong!]));
    }
  });
});
