// Englisch-Grammatik-Trainer (Green Line 2) und der gemeinsame Bereich "Grammatik".
import { useState } from "react";
import { useStore, type Profile } from "../lib/store";
import { learnsEnglish, learnsLatin, progressMap, showGerman, showVerbs } from "../lib/selectors";
import { GermanGrammar } from "./GermanGrammar";
import { BOX_COLORS, isDue, shuffle } from "../lib/srs";
import { checkEn, EN_TYPES, enTypeById, enTypeKey, type EnTask } from "../lib/english";
import { Summary, type QuizResult } from "../components/Quiz";
import { GrammarQuiz, type GrammarKind } from "../components/GrammarQuiz";
import { NumberField, Seg } from "../components/ui";
import { LatinGrammar } from "./LatinGrammar";
import { VerbTrainer } from "./Verbs";

const EN_KIND: GrammarKind = {
  subject: "Englisch", label: "Englisch", keyOf: enTypeKey, name: (id) => enTypeById(id)?.name ?? id, tip: (id) => enTypeById(id)?.tip ?? "",
  check: (g, t) => checkEn(g, t), placeholder: "Antwort eingeben …",
};

export function EnglishQuiz({ tasks, profileId, onEnd, topic = "Grammatik" }: { tasks: EnTask[]; profileId: string; onEnd: (r: QuizResult) => void; topic?: string }) {
  return <GrammarQuiz tasks={tasks} profileId={profileId} onEnd={onEnd} topic={topic} kind={EN_KIND} />;
}

/** Aufgaben für eine Runde: jeder Typ mindestens einmal, fällige und schwache öfter. */
export function buildEnTasks(pm: Map<string, { box: number; due: string }>, ids: string[], size: number): EnTask[] {
  const weight = (id: string) => { const p = pm.get(enTypeKey(id)); return (isDue(p) ? 3 : 1) * (7 - (p?.box ?? 0)); };
  const bag = ids.flatMap((id) => Array(weight(id)).fill(id) as string[]);
  const list = shuffle(ids).slice(0, size).map((id) => enTypeById(id)!.make());
  while (list.length < size && bag.length) list.push(enTypeById(bag[Math.floor(Math.random() * bag.length)])!.make());
  return shuffle(list);
}

export function EnglishGrammar({ profile, onHome, header }: { profile: Profile; onHome: () => void; header?: React.ReactNode }) {
  const s = useStore((x) => x);
  const pm = progressMap(s, profile.id);
  const started = EN_TYPES.filter((t) => pm.has(enTypeKey(t.id))).map((t) => t.id);
  const [sel, setSel] = useState<string[]>(started.length ? started : ["past_reg", "past_irr", "past_neg"]);
  const [size, setSize] = useState(10);
  const [tasks, setTasks] = useState<EnTask[] | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const due = sel.filter((id) => pm.has(enTypeKey(id)) && isDue(pm.get(enTypeKey(id)))).length;
  const start = (ids = sel) => { if (ids.length) { setResult(null); setTasks(buildEnTasks(pm, ids, size)); } };

  if (result) return <Summary result={result} onHome={onHome} onRetry={() => start([...new Set(result.wrongItems.map((w) => w.key!.replace("eng:", "")))])} />;
  if (tasks) return <EnglishQuiz tasks={tasks} profileId={profile.id} onEnd={(r) => { setTasks(null); if (r.right + r.wrong) setResult(r); }} />;

  return (
    <div className="grid">
    {header}
    <section className="card grid">
      <h2>Englisch-Grammatik</h2>
      <p className="small muted" style={{ margin: 0 }}>Wähle aus, was gerade im Unterricht dran ist. Die Sätze sind immer neu. Kurzformen wie „didn't“ oder „did not“ zählen beide.</p>
      <div className="typechips">
        {EN_TYPES.map((t) => {
          const p = pm.get(enTypeKey(t.id));
          return (
            <button key={t.id} aria-pressed={sel.includes(t.id)} onClick={() => setSel((x) => (x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id]))}>
              <span className="dot" style={{ ["--b" as string]: BOX_COLORS[p?.box ?? 0] }} />{t.name}
            </button>
          );
        })}
      </div>
      <div className="row">
        <NumberField label="Aufgaben pro Runde" value={size} min={3} max={40} onChange={setSize} style={{ maxWidth: 160 }} />
        <span className="spacer" />
        <button className="btn primary big" disabled={!sel.length} onClick={() => start()}>Los geht's{due ? ` (${due} fällig)` : ""}</button>
      </div>
    </section>
    </div>
  );
}

export type GrammarSection = "de" | "en" | "verbs" | "la";

/** Bereich "Grammatik": Englisch, unregelmäßige Verben, Latein – je nachdem, was das Profil lernt. */
export function GrammarHub({ profile, onHome, initial }: { profile: Profile; onHome: () => void; initial?: GrammarSection }) {
  const s = useStore((x) => x);
  const options: [GrammarSection, string][] = [
    ...(showGerman(profile) ? [["de", "Deutsch"]] as [GrammarSection, string][] : []),
    ...(learnsEnglish(s, profile.id) ? [["en", "Englisch"]] as [GrammarSection, string][] : []),
    ...(showVerbs(profile) ? [["verbs", "Unregelmäßige Verben"]] as [GrammarSection, string][] : []),
    ...(learnsLatin(s, profile.id) ? [["la", "Latein"]] as [GrammarSection, string][] : []),
  ];
  const [sec, setSec] = useState<GrammarSection>(initial && options.some(([k]) => k === initial) ? initial : options[0]?.[0] ?? "en");
  if (!options.length) return <section className="card narrow">Grammatik gibt es ab Klasse 5 und sobald eine Lektion in Englisch oder Latein angelegt ist.</section>;
  // Der Umschalter erscheint nur auf den Auswahl-Seiten, nicht während einer Runde
  const header = options.length > 1 ? <Seg value={sec} options={options} onChange={setSec} /> : null;
  return (
    <div className="narrow">
      {sec === "de" && <GermanGrammar profile={profile} onHome={onHome} header={header} />}
      {sec === "en" && <EnglishGrammar profile={profile} onHome={onHome} header={header} />}
      {sec === "verbs" && <VerbTrainer profile={profile} onHome={onHome} header={header} />}
      {sec === "la" && <LatinGrammar profile={profile} onHome={onHome} header={header} />}
    </div>
  );
}
