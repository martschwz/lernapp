import { describe, expect, it } from "vitest";
import { mediaStatus, MEDIA_DEFAULT, withRedeemed } from "../media";
import type { State } from "../store";
import type { Profile } from "../types";
import { dayKey } from "../srs";

const today = new Date(); today.setHours(15, 0, 0, 0);
const ago = (n: number) => { const d = new Date(today); d.setDate(d.getDate() - n); return d; };
const round = (d: Date, min: number, answers = 100) => ({ id: Math.random() + "", profile_id: "p", started_at: d.toISOString(), seconds: min * 60, subject: "x", topic: "x", kind: "app", right_count: answers, wrong_count: 0, mood: "", note: "" });
const st = (log: unknown[], activity: unknown[] = []) => ({ data: { learn_log: log, activity } } as unknown as State);
const prof = (media: Partial<typeof MEDIA_DEFAULT>): Profile => ({ id: "p", name: "L", avatar: "", grade: 6, daily_goal: 20, subjects: [], today: { media: { ...MEDIA_DEFAULT, on: true, since: dayKey(ago(10)), ...media } } });

describe("Medienzeit", () => {
  it("15 min lernen = 15 min, Tagesgrenze 45", () => {
    const r = mediaStatus(st([round(today, 20), round(today, 50)]), prof({}), today);
    expect(r.earnedToday).toBe(45);
    expect(r.maxedToday).toBe(true);
    expect(r.balance).toBe(45);
  });
  it("noch X Minuten bis zur nächsten Belohnung", () => {
    const r = mediaStatus(st([round(today, 10)]), prof({}), today);
    expect(r.earnedToday).toBe(0);
    expect(r.nextIn).toBe(5);
    expect(r.nextGain).toBe(15);
  });
  it("offen liegen lassen zählt nicht (höchstens 40 s pro Frage)", () => {
    const r = mediaStatus(st([round(today, 60, 3)]), prof({}), today);
    expect(r.learnedToday).toBe(2);
  });
  it("ansparen über mehrere Tage, minus eingelöst", () => {
    const p = prof({ log: [[dayKey(ago(1)), 20]] });
    const r = mediaStatus(st([round(ago(2), 30), round(ago(1), 15), round(today, 15)]), p, today);
    expect(r.balance).toBe(30 + 15 + 15 - 20);
  });
  it("ohne Ansparen zählt nur heute", () => {
    const r = mediaStatus(st([round(ago(2), 30), round(today, 15)]), prof({ bank: false }), today);
    expect(r.balance).toBe(15);
  });
  it("Obergrenze fürs Guthaben", () => {
    const r = mediaStatus(st([round(ago(3), 45), round(ago(2), 45), round(ago(1), 45)]), prof({ bankMax: 60 }), today);
    expect(r.balance).toBe(60);
  });
  it("Tagesziel-Modus", () => {
    const p = prof({ mode: "goal", goalEarn: 30 });
    expect(mediaStatus(st([], [{ profile_id: "p", day: dayKey(today), answers: 25, correct: 20 }]), p, today).balance).toBe(30);
    const r = mediaStatus(st([], [{ profile_id: "p", day: dayKey(today), answers: 12, correct: 10 }]), p, today);
    expect(r.balance).toBe(0);
    expect(r.nextIn).toBe(8);
  });
  it("einlösen", () => {
    const m = withRedeemed({ ...MEDIA_DEFAULT }, 15, "2026-12-09");
    expect(m.log).toEqual([["2026-12-09", 15]]);
  });
});
