// Trainer für Brüche und Dezimalzahlen (Klasse 6).
import { Fragment, useEffect, useRef, useState } from "react";
import { countAnswer, gradeItem, setBusy, useStore, type LogItem, type Profile } from "../lib/store";
import { progressMap } from "../lib/selectors";
import { BOX_COLORS, isDue, shuffle } from "../lib/srs";
import { CHAPTERS, checkFrac, checkNum, plain, solution, typeById, typeKey, TYPES, type Check, type FracInput, type Task } from "../lib/fractions";
import { logRound, Summary, type QuizResult } from "../components/Quiz";
import { NumberField } from "../components/ui";

/* ---------- Darstellung von Brüchen ---------- */
export function MathText({ text, big }: { text: string; big?: boolean }) {
  const parts: React.ReactNode[] = [];
  const re = /\[(-?)(?:(\d+) )?(\d+)\/(\d+)\]/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(<Fragment key={k++}>{text.slice(last, m.index).replace(/-/g, "−")}</Fragment>);
    parts.push(
      <span className="fracwrap" key={k++}>
        {m[1] && "−"}{m[2] && <span className="fracwhole">{m[2]}</span>}
        <span className="frac"><span>{m[3]}</span><span>{m[4]}</span></span>
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={k++}>{text.slice(last).replace(/-/g, "−")}</Fragment>);
  return <span className={`mathtext${big ? " big" : ""}`}>{parts}</span>;
}

/* ---------- Auswahl ---------- */
export function FractionTrainer({ profile, onHome, header }: { profile: Profile; onHome: () => void; header?: React.ReactNode }) {
  const s = useStore((x) => x);
  const pm = progressMap(s, profile.id);
  const started = TYPES.filter((t) => pm.has(typeKey(t.id))).map((t) => t.id);
  const [sel, setSel] = useState<string[]>(started.length ? started : TYPES.filter((t) => t.chapter === "I").map((t) => t.id));
  const [size, setSize] = useState(10);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const toggle = (id: string) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const due = sel.filter((id) => pm.has(typeKey(id)) && isDue(pm.get(typeKey(id)))).length;

  function start(only?: string[]) {
    const ids = only ?? sel;
    if (!ids.length) return;
    setResult(null);
    setTasks(buildFracTasks(pm, ids, size));
  }

  if (result) return <Summary result={result} onHome={onHome} onRetry={() => start([...new Set(result.wrongItems.map((w) => w.key!.replace("frac:", "")))])} />;
  if (tasks) return <FracQuiz tasks={tasks} profileId={profile.id} onEnd={(r) => { setTasks(null); if (r.right + r.wrong) setResult(r); }} />;

  return (
    <div className="grid">
      {header}
      <section className="card grid">
        <h2>Brüche & Dezimalzahlen</h2>
        <p className="small muted" style={{ margin: 0 }}>Wähle aus, was du üben möchtest. Die Aufgaben sind immer neu. Was dir schwerfällt, kommt öfter dran.</p>
        {CHAPTERS.map((c) => {
          const ts = TYPES.filter((t) => t.chapter === c.id);
          const all = ts.every((t) => sel.includes(t.id));
          return (
            <div key={c.id} className="grid" style={{ gap: 6 }}>
              <div className="row">
                <b className="small">{c.title}</b><span className="spacer" />
                <button className="btn sm ghost" onClick={() => setSel((x) => (all ? x.filter((id) => !ts.some((t) => t.id === id)) : [...new Set([...x, ...ts.map((t) => t.id)])]))}>{all ? "keine" : "alle"}</button>
              </div>
              <div className="typechips">
                {ts.map((t) => {
                  const p = pm.get(typeKey(t.id));
                  return (
                    <button key={t.id} aria-pressed={sel.includes(t.id)} onClick={() => toggle(t.id)}>
                      <span className="dot" style={{ ["--b" as string]: BOX_COLORS[p?.box ?? 0] }} />{t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div className="row">
          <NumberField label="Aufgaben pro Runde" value={size} min={3} max={40} onChange={setSize} style={{ maxWidth: 160 }} />
          <span className="spacer" />
          <button className="btn primary big" disabled={!sel.length} onClick={() => start()}>Los geht's{due ? ` (${due} fällig)` : ""}</button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>Der Punkt vor jedem Thema zeigt das Fach im Karteikasten: grau = neu, rot → blau = immer sicherer.</p>
      </section>
    </div>
  );
}

/* ---------- Abfrage ---------- */
const emptyFrac: FracInput = { neg: false, whole: "", num: "", den: "" };

export function FracQuiz({ tasks, profileId, onEnd, topic = "Brüche & Dezimalzahlen" }: { tasks: Task[]; profileId: string; onEnd: (r: QuizResult) => void; topic?: string }) {
  const [i, setI] = useState(0);
  const [frac, setFrac] = useState<FracInput>(emptyFrac);
  const [numIn, setNumIn] = useState("");
  const [res, setRes] = useState<Check | null>(null);
  const [given, setGiven] = useState<number | null>(null);
  const [score, setScore] = useState<QuizResult>({ right: 0, wrong: 0, wrongItems: [] });
  const perType = useRef(new Map<string, { right: number; wrong: number }>());
  const startedAt = useRef(Date.now());
  const asked = useRef<LogItem[]>([]);
  const firstRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const t = tasks[i];
  const type = typeById(t.type)!;
  const a = t.answer;

  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  useEffect(() => { if (res) nextRef.current?.focus(); else firstRef.current?.focus(); }, [i, res]);

  function finish(sc: QuizResult) {
    // Karteikasten pro Aufgabentyp: mindestens 80 % richtig → ein Fach weiter
    for (const [id, c] of perType.current) gradeItem(profileId, typeKey(id), c.right / (c.right + c.wrong) >= 0.8, c);
    logRound(profileId, { subject: "Mathe", topic }, startedAt.current, sc, asked.current);
    onEnd(sc);
  }
  function grade(r: Check, cmpGiven?: number) {
    if (res) return;
    const g = a.kind === "num" ? numIn : a.kind === "cmp" ? (cmpGiven === undefined ? "" : cmpGiven < 0 ? "<" : cmpGiven > 0 ? ">" : "=")
      : [frac.neg ? "−" : "", frac.whole, frac.num || frac.den ? `${frac.num}/${a.fixedDen ?? frac.den}` : ""].filter(Boolean).join(" ");
    asked.current.push({ q: `${plain(t.prompt)} (${type.name})`, a: plain(solution(t)), g: g.trim(), ok: r === "right" });
    setRes(r); if (cmpGiven !== undefined) setGiven(cmpGiven);
    const ok = r === "right";
    countAnswer(profileId, ok);
    const c = perType.current.get(t.type) ?? { right: 0, wrong: 0 };
    perType.current.set(t.type, ok ? { ...c, right: c.right + 1 } : { ...c, wrong: c.wrong + 1 });
    setScore((s) => ok ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1, wrongItems: [...s.wrongItems, { key: typeKey(t.type), prompt: plain(t.prompt), answer: plain(solution(t)), from: "", to: "" }] });
  }
  function submit() {
    if (a.kind === "num") grade(checkNum(numIn, a.value));
    else if (a.kind === "frac") grade(checkFrac(a.fixedDen ? { ...frac, den: String(a.fixedDen), whole: "" } : frac, a));
  }
  function next() {
    if (i + 1 >= tasks.length) return finish(score);
    setI(i + 1); setFrac(emptyFrac); setNumIn(""); setRes(null); setGiven(null);
  }

  const head = res === "right" ? "Richtig!" : res === "unreduced" ? "Der Wert stimmt, aber du musst noch vollständig kürzen." : res === "form" ? "Der Wert stimmt, aber die Schreibweise passt nicht zur Aufgabe." : "Leider falsch.";
  return (
    <div className="quiz">
      <div className="row">
        <button className="btn ghost sm" onClick={() => finish(score)}>✕ Beenden</button>
        <span className="spacer" />
        <span className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>{i + 1} / {tasks.length} · ✓ {score.right} · ✗ {score.wrong}</span>
      </div>
      <div className="progress"><i style={{ width: `${(i / tasks.length) * 100}%` }} /></div>
      <div className="flash">
        <span className="from">{type.name}</span>
        <div className="q"><MathText text={t.prompt} big /></div>
        <div className="muted" style={{ fontWeight: 700 }}>{t.question}</div>
      </div>

      <form className="grid" onSubmit={(e) => { e.preventDefault(); if (res) next(); else submit(); }}>
        {a.kind === "cmp" ? (
          <div className="cmpbtns">
            {([[-1, "<"], [0, "="], [1, ">"]] as [number, string][]).map(([v, l]) => (
              <button type="button" key={l} disabled={!!res}
                className={res ? (v === a.value ? "right" : v === given ? "wrong" : "") : ""}
                onClick={() => grade(v === a.value ? "right" : "wrong", v)}>{l}</button>
            ))}
          </div>
        ) : a.kind === "num" ? (
          <input ref={firstRef} type="text" inputMode="decimal" className="answer" value={numIn} readOnly={!!res}
            onChange={(e) => setNumIn(e.target.value)} placeholder="Ergebnis, z. B. 0,75" aria-label="Ergebnis" autoComplete="off" />
        ) : (
          <FractionInput value={frac} onChange={setFrac} fixedDen={a.fixedDen} allowWhole={!a.fixedDen && a.form !== "improper"} firstRef={firstRef} readOnly={!!res} />
        )}

        {res ? (
          <>
            <div className={`feedback ${res === "right" ? "right" : res === "wrong" ? "wrong" : "typo"}`} role="status">
              <b>{head}</b>
              <span className="sol"><MathText text={solution(t)} /></span>
              {res !== "right" && t.steps && (
                <div className="steps">{t.steps.map((st, k) => <div key={k}><MathText text={st} /></div>)}</div>
              )}
              {res !== "right" && <span className="small" style={{ color: "var(--ink)" }}>Tipp: {type.tip}</span>}
            </div>
            <div className="row"><span className="spacer" /><button ref={nextRef} className="btn primary big">Weiter</button></div>
          </>
        ) : a.kind !== "cmp" && (
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => grade("wrong")}>Weiß ich nicht</button>
            <span className="spacer" />
            <button className="btn primary">Prüfen</button>
          </div>
        )}
      </form>
    </div>
  );
}

/** Eingabe als Bruch: Vorzeichen, Ganze (für gemischte Zahlen), Zähler über Nenner. */
function FractionInput({ value, onChange, fixedDen, allowWhole, firstRef, readOnly }: {
  value: FracInput; onChange: (v: FracInput) => void; fixedDen?: number; allowWhole: boolean;
  firstRef: React.RefObject<HTMLInputElement>; readOnly: boolean;
}) {
  const numRef = useRef<HTMLInputElement>(null);
  const denRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof FracInput, v: string) => onChange({ ...value, [k]: v.replace(/\D/g, "").slice(0, 5) });
  const jump = (e: React.KeyboardEvent, to: React.RefObject<HTMLInputElement>) => { if (e.key === "Enter" && to.current && !to.current.value) { e.preventDefault(); to.current.focus(); } };
  return (
    <div className="fracin">
      <button type="button" className={`signbtn${value.neg ? " on" : ""}`} disabled={readOnly} onClick={() => onChange({ ...value, neg: !value.neg })} aria-pressed={value.neg} aria-label="Minuszeichen">−</button>
      {allowWhole && (
        <input ref={firstRef} className="whole" inputMode="numeric" value={value.whole} readOnly={readOnly} onChange={(e) => set("whole", e.target.value)}
          onKeyDown={(e) => jump(e, numRef)} aria-label="Ganze (bei gemischten Zahlen)" placeholder="Ganze" />
      )}
      <span className="fracbox">
        <input ref={allowWhole ? numRef : firstRef} inputMode="numeric" value={value.num} readOnly={readOnly} onChange={(e) => set("num", e.target.value)}
          onKeyDown={(e) => jump(e, denRef)} aria-label="Zähler" placeholder="Zähler" />
        <i />
        {fixedDen ? <span className="fixedden">{fixedDen}</span> : (
          <input ref={denRef} inputMode="numeric" value={value.den} readOnly={readOnly} onChange={(e) => set("den", e.target.value)} aria-label="Nenner" placeholder="Nenner" />
        )}
      </span>
    </div>
  );
}

/** Name eines Aufgabentyps für die Elternübersicht. */
export const fracLabel = (key: string) => typeById(key.replace("frac:", ""))?.name ?? key;

/** Aufgaben für eine Runde: jeder Typ mindestens einmal, fällige und schwache Typen öfter. */
export function buildFracTasks(pm: Map<string, { box: number; due: string }>, ids: string[], size: number): Task[] {
  const weight = (id: string) => { const p = pm.get(typeKey(id)); return (isDue(p) ? 3 : 1) * (7 - (p?.box ?? 0)); };
  const bag = ids.flatMap((id) => Array(weight(id)).fill(id) as string[]);
  const list: Task[] = shuffle(ids).slice(0, size).map((id) => typeById(id)!.make());
  while (list.length < size && bag.length) list.push(typeById(bag[Math.floor(Math.random() * bag.length)])!.make());
  return shuffle(list);
}
