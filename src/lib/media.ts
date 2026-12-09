// Medienzeit-Konto: Lernzeit wird in Medienzeit (z. B. YouTube) umgerechnet.
// Verdient wird aus vorhandenen Daten (Lernprotokoll bzw. Tagesziel), eingelöst wird von den Eltern.
// Gespeichert wird nur die Einstellung samt Einlöse-Liste in profiles.today.media.
import type { State } from "./store";
import type { MediaSettings, Profile } from "./types";
import { dayKey } from "./srs";

export const MEDIA_DEFAULT: MediaSettings = {
  on: false, mode: "minutes", learn: 15, earn: 15, goalEarn: 30, dailyMax: 45, bank: true, bankMax: 0, label: "YouTube", since: "", log: [],
};
export const mediaSettings = (p: Profile): MediaSettings => ({ ...MEDIA_DEFAULT, ...(p.today?.media ?? {}) });

/** Echte Lernzeit pro Tag in Minuten: nur Runden in der App, höchstens 40 s pro beantworteter Frage (offen liegen lassen zählt nicht). */
export function learnedByDay(s: State, profileId: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of s.data.learn_log) {
    if (e.profile_id !== profileId || e.kind !== "app") continue;
    const sec = Math.min(e.seconds, (e.right_count + e.wrong_count) * 40);
    const k = dayKey(new Date(e.started_at));
    m.set(k, (m.get(k) ?? 0) + sec / 60);
  }
  return m;
}

/** An einem Tag verdiente Medienzeit (Minuten). */
export function earnedFor(m: MediaSettings, learnedMin: number, answers: number, dailyGoal: number): number {
  const raw = m.mode === "goal"
    ? (answers >= dailyGoal ? m.goalEarn : 0)
    : Math.floor(learnedMin / Math.max(1, m.learn)) * m.earn;
  return m.dailyMax > 0 ? Math.min(raw, m.dailyMax) : raw;
}

export type MediaStatus = {
  balance: number; // Guthaben jetzt
  earnedToday: number;
  learnedToday: number; // Minuten
  answersToday: number;
  redeemedToday: number;
  maxedToday: boolean; // Tagesgrenze erreicht
  nextIn: number | null; // Minuten (bzw. Fragen im Tagesziel-Modus) bis zur nächsten Belohnung
  nextGain: number;
};

export function mediaStatus(s: State, p: Profile, now = new Date()): MediaStatus {
  const m = mediaSettings(p);
  const learned = learnedByDay(s, p.id);
  const answers = new Map(s.data.activity.filter((a) => a.profile_id === p.id).map((a) => [a.day, a.answers]));
  const redeemed = new Map<string, number>();
  for (const [d, n] of m.log) redeemed.set(d, (redeemed.get(d) ?? 0) + n);
  const goal = p.daily_goal || 20;
  const today = dayKey(now);
  const earnedOn = (d: string) => earnedFor(m, learned.get(d) ?? 0, answers.get(d) ?? 0, goal);

  let balance = 0;
  if (m.bank) {
    // Tag für Tag aufsummieren, damit die Obergrenze fürs Guthaben richtig greift
    const start = new Date(`${m.since || today}T12:00:00`);
    for (let d = start; dayKey(d) <= today; d = new Date(d.getTime() + 86400000)) {
      const k = dayKey(d);
      balance += earnedOn(k);
      if (m.bankMax > 0) balance = Math.min(balance, m.bankMax);
      balance -= redeemed.get(k) ?? 0;
    }
  } else {
    balance = earnedOn(today) - (redeemed.get(today) ?? 0);
  }

  const learnedToday = learned.get(today) ?? 0;
  const answersToday = answers.get(today) ?? 0;
  const earnedToday = earnedOn(today);
  const maxedToday = m.dailyMax > 0 && earnedToday >= m.dailyMax;
  let nextIn: number | null = null, nextGain = 0;
  if (!maxedToday) {
    if (m.mode === "goal") {
      if (answersToday < goal) { nextIn = goal - answersToday; nextGain = m.goalEarn; }
    } else {
      const step = Math.max(1, m.learn);
      nextIn = Math.max(1, Math.ceil(step - (learnedToday % step)));
      nextGain = m.dailyMax > 0 ? Math.min(m.earn, m.dailyMax - earnedToday) : m.earn;
    }
  }
  return { balance: Math.max(0, Math.round(balance)), earnedToday, learnedToday, answersToday, redeemedToday: redeemed.get(today) ?? 0, maxedToday, nextIn, nextGain };
}

/** Neue Einstellung nach dem Einlösen (Liste auf die letzten 200 Einträge begrenzt). */
export function withRedeemed(m: MediaSettings, minutes: number, day = dayKey()): MediaSettings {
  return { ...m, log: [...m.log, [day, minutes] as [string, number]].slice(-200) };
}
