// Deutsch-Grammatik-Trainer (Klasse 6, BW): Wortarten und Wortgruppen untersuchen.
import { useState } from "react";
import { useStore, type Profile } from "../lib/store";
import { progressMap } from "../lib/selectors";
import { BOX_COLORS, isDue, shuffle } from "../lib/srs";
import { checkDe, DE_TYPES, deTypeById, deTypeKey, type DeTask } from "../lib/german";
import { Summary, type QuizResult } from "../components/Quiz";
import { GrammarQuiz, type GrammarKind } from "../components/GrammarQuiz";
import { NumberField } from "../components/ui";

const DE_KIND: GrammarKind = {
  subject: "Deutsch", label: "Deutsch", keyOf: deTypeKey, name: (id) => deTypeById(id)?.name ?? id, tip: (id) => deTypeById(id)?.tip ?? "",
  check: (g, t) => checkDe(g, t), chars: ["ä", "ö", "ü", "ß"], placeholder: "Antwort eingeben …",
};

export function GermanQuiz({ tasks, profileId, onEnd, topic = "Grammatik" }: { tasks: DeTask[]; profileId: string; onEnd: (r: QuizResult) => void; topic?: string }) {
  return <GrammarQuiz tasks={tasks} profileId={profileId} onEnd={onEnd} topic={topic} kind={DE_KIND} />;
}

/** Aufgaben für eine Runde: jeder Typ mindestens einmal, fällige und schwache öfter. */
export function buildDeTasks(pm: Map<string, { box: number; due: string }>, ids: string[], size: number): DeTask[] {
  const weight = (id: string) => { const p = pm.get(deTypeKey(id)); return (isDue(p) ? 3 : 1) * (7 - (p?.box ?? 0)); };
  const bag = ids.flatMap((id) => Array(weight(id)).fill(id) as string[]);
  const list = shuffle(ids).slice(0, size).map((id) => deTypeById(id)!.make());
  while (list.length < size && bag.length) list.push(deTypeById(bag[Math.floor(Math.random() * bag.length)])!.make());
  return shuffle(list);
}

export function GermanGrammar({ profile, onHome, header }: { profile: Profile; onHome: () => void; header?: React.ReactNode }) {
  const s = useStore((x) => x);
  const pm = progressMap(s, profile.id);
  const started = DE_TYPES.filter((t) => pm.has(deTypeKey(t.id))).map((t) => t.id);
  const [sel, setSel] = useState<string[]>(started.length ? started : DE_TYPES.map((t) => t.id));
  const [size, setSize] = useState(15);
  const [tasks, setTasks] = useState<DeTask[] | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const due = sel.filter((id) => pm.has(deTypeKey(id)) && isDue(pm.get(deTypeKey(id)))).length;
  const start = (ids = sel) => { if (ids.length) { setResult(null); setTasks(buildDeTasks(pm, ids, size)); } };

  if (result) return <Summary result={result} onHome={onHome} onRetry={() => start([...new Set(result.wrongItems.map((w) => w.key!.replace("deu:", "")))])} />;
  if (tasks) return <GermanQuiz tasks={tasks} profileId={profile.id} onEnd={(r) => { setTasks(null); if (r.right + r.wrong) setResult(r); }} />;

  return (
    <div className="grid">
      {header}
      <section className="card grid">
        <h2>Deutsch-Grammatik</h2>
        <p className="small muted" style={{ margin: 0 }}>Wortarten und Wortgruppen untersuchen. Wähle aus, was du üben möchtest. Das markierte Wort im Satz ist gemeint.</p>
        <div className="row">
          <button className="btn sm ghost" onClick={() => setSel(DE_TYPES.map((t) => t.id))}>alle</button>
          <button className="btn sm ghost" onClick={() => setSel([])}>keine</button>
        </div>
        <div className="typechips">
          {DE_TYPES.map((t) => {
            const p = pm.get(deTypeKey(t.id));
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
