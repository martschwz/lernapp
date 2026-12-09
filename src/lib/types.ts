export type Profile = {
  id: string;
  name: string;
  avatar: string;
  grade: number; // 0 = erwachsen
  daily_goal: number;
  subjects: string[]; // "lang" | "math"
  pin_hash?: string | null; // PIN des Profils (gehasht), null = keine PIN
  today?: TodaySettings; // Mengen für "Heute lernen" (ab Migration 0005)
  created_at?: string;
};

/** Wie viel "Heute lernen" pro Station nimmt. 0 = Station ausgeschaltet, fehlt = Standard. */
export type TodaySettings = { vocab?: number; verbs?: number; math?: number; grammar?: number; reward?: { text: string; days: number };
  /** Nur diese Lektionen bei den Vokabeln in „Heute lernen“; fehlt oder leer = alle. */
  units?: string[];
  /** Medienzeit-Konto (z. B. YouTube), siehe lib/media.ts */
  media?: MediaSettings };

export type MediaSettings = {
  on: boolean;
  mode: "minutes" | "goal"; // Lernminuten umrechnen oder feste Zeit fürs geschaffte Tagesziel
  learn: number; // so viele Minuten lernen …
  earn: number; // … ergeben so viele Minuten Medienzeit
  goalEarn: number; // Minuten fürs geschaffte Tagesziel
  dailyMax: number; // höchstens pro Tag verdienbar (0 = ohne Grenze)
  bank: boolean; // ansparen erlaubt
  bankMax: number; // höchstens so viel Guthaben (0 = ohne Grenze)
  label: string; // wofür, z. B. "YouTube"
  since: string; // ab diesem Tag wird gezählt (YYYY-MM-DD)
  log: [string, number][]; // eingelöst: [Tag, Minuten]
};

export type Language = {
  id: string;
  name: string;
  short: string;
  tts: string | null;
  chars: string;
  info_label: string;
  lenient: boolean;
  color: string;
  default_dir: "de" | "fs";
  created_at?: string;
};

export type Unit = {
  id: string;
  profile_id: string;
  language_id: string;
  name: string;
  created_at?: string;
};

export type Card = {
  id: string;
  unit_id: string;
  term: string;
  translation: string;
  info: string;
  position: number;
  created_at?: string;
};

export type Progress = {
  profile_id: string;
  item_key: string;
  box: number;
  due: string;
  right_count: number;
  wrong_count: number;
};

export type Activity = {
  profile_id: string;
  day: string; // YYYY-MM-DD
  answers: number;
  correct: number;
};

export type FamilySettings = {
  owner: string;
  parent_pin_hash: string | null;
};

/** Eine einzelne Abfrage in einer Runde: Frage, richtige Lösung, Antwort des Kindes, richtig? */
export type LogItem = { q: string; a: string; g: string; ok: boolean };

export type LogEntry = {
  id: string;
  profile_id: string;
  started_at: string;
  seconds: number;
  subject: string;
  topic: string;
  topic_id?: string | null;
  kind: "app" | "heft";
  right_count: number;
  wrong_count: number;
  mood: string; // "gut" | "mittel" | "schwer" | ""
  note: string;
  items?: LogItem[]; // ab Migration 0004
};

export type Topic = {
  id: string;
  profile_id: string;
  subject: string;
  book: string;
  chapter: string;
  name: string;
  page?: number | null;
  position: number;
  status: number; // 0 noch nicht dran, 1 wird geübt, 2 sitzt
  note: string;
};

export type Exam = {
  id: string;
  profile_id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD
  unit_ids: string[];
  topic_ids: string[];
  lat_types: string[];
  grade: string;
  note: string;
};

export type Tables = {
  exams: Exam;
  learn_log: LogEntry;
  topics: Topic;
  family_settings: FamilySettings;
  profiles: Profile;
  languages: Language;
  units: Unit;
  cards: Card;
  progress: Progress;
  activity: Activity;
};
export type TableName = keyof Tables;
