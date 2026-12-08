// Latein-Grammatik-Trainer: Konjugation, Deklination, Imperativ, Präpositionen.
import { useEffect, useRef, useState } from "react";
import { countAnswer, gradeItem, setBusy, useStore, type LogItem, type Profile } from "../lib/store";
import { progressMap } from "../lib/selectors";
import { BOX_COLORS, isDue, shuffle } from "../lib/srs";
import { CASES, checkLat, DEFAULT_LAT, LAT_TYPES, latTypeById, latTypeKey, type LatOptions, type LatTask } from "../lib/latin";
import { logRound, Summary, type QuizResult } from "../components/Quiz";
import { NumberField, Seg } from "../components/ui";

const optKey = (pid: string) => `lernapp:latopts:${pid}`;
export function loadLatOptions(pid: string): LatOptions {
  try { return { ...DEFAULT_LAT, ...JSON.parse(localStorage.getItem(optKey(pid)) ?? "{}") }; } catch { return DEFAULT_LAT; }
}

/** Aufgaben für eine Runde: jeder Typ mindestens einmal, fällige und schwache öfter. */
export function buildLatTasks(pm: Map<string, { box: number; due: string }>, ids: string[], size: number, opts: LatOptions): LatTask[] {
  const weight = (id: string) => { const p = pm.get(latTypeKey(id)); return (isDue(p) ? 3 : 1) * (7 - (p?.box ?? 0)); };
  const bag = ids.flatMap((id) => Array(weight(id)).fill(id) as string[]);
  const list = shuffle(ids).slice(0, size).map((id) => latTypeById(id)!.make(opts));
  while (list.length < size && bag.length) list.push(latTypeById(bag[Math.floor(Math.random() * bag.length)])!.make(opts));
  return shuffle(list);
}

export function LatinGrammar({ profile, onHome }: { profile: Profile; onHome: () => void }) {
  const s = useStore((x) => x);
  const pm = progressMap(s, profile.id);
  const started = LAT_TYPES.filter((t) => pm.has(latTypeKey(t.id))).map((t) => t.id);
  const [sel, setSel] = useState<string[]>(started.length ? started : ["konj", "konj_best", "esse"]);
  const [opts, setOpts] = useState<LatOptions>(() => loadLatOptions(profile.id));
  const [size, setSize] = useState(10);
  const [tasks, setTasks] = useState<LatTask[] | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const saveOpts = (o: LatOptions) => { setOpts(o); try { localStorage.setItem(optKey(profile.id), JSON.stringify(o)); } catch { /* egal */ } };
  const due = sel.filter((id) => pm.has(latTypeKey(id)) && isDue(pm.get(latTypeKey(id)))).length;
  const start = (ids = sel) => { if (ids.length) { setResult(null); setTasks(buildLatTasks(pm, ids, size, opts)); } };

  if (result) return <Summary result={result} onHome={onHome} onRetry={() => start([...new Set(result.wrongItems.map((w) => w.key!.replace("lat:", "")))])} />;
  if (tasks) return <LatinQuiz tasks={tasks} profileId={profile.id} onEnd={(r) => { setTasks(null); if (r.right + r.wrong) setResult(r); }} />;

  return (
    <div className="grid narrow">
      <section className="card grid">
        <h2>Latein-Grammatik</h2>
        <p className="small muted" style={{ margin: 0 }}>Wähle aus, was du üben möchtest. Die Aufgaben sind immer neu und nutzen Wörter aus deinen Lektionen. Längenzeichen (ā, ē …) musst du nicht tippen.</p>
        <div className="typechips">
          {LAT_TYPES.map((t) => {
            const p = pm.get(latTypeKey(t.id));
            return (
              <button key={t.id} aria-pressed={sel.includes(t.id)} onClick={() => setSel((x) => (x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id]))}>
                <span className="dot" style={{ ["--b" as string]: BOX_COLORS[p?.box ?? 0] }} />{t.name}
              </button>
            );
          })}
        </div>
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Fälle kennst du schon?</span>
          <div className="typechips">
            {CASES.map((c, i) => (
              <button key={c} aria-pressed={opts.cases.includes(i)}
                onClick={() => saveOpts({ ...opts, cases: opts.cases.includes(i) ? (opts.cases.length > 1 ? opts.cases.filter((x) => x !== i) : opts.cases) : [...opts.cases, i].sort() })}>{c}</button>
            ))}
          </div>
        </div>
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Personen bei den Verben?</span>
          <Seg value={opts.persons} options={[["all", "alle (ich … sie)"], ["third", "nur 3. Person (er/sie)"]]} onChange={(v) => saveOpts({ ...opts, persons: v })} />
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

export function LatinQuiz({ tasks, profileId, onEnd, topic = "Grammatik" }: { tasks: LatTask[]; profileId: string; onEnd: (r: QuizResult) => void; topic?: string }) {
  const [i, setI] = useState(0);
  const [given, setGiven] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const [score, setScore] = useState<QuizResult>({ right: 0, wrong: 0, wrongItems: [] });
  const perType = useRef(new Map<string, { right: number; wrong: number }>());
  const asked = useRef<LogItem[]>([]);
  const startedAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const t = tasks[i];
  const type = latTypeById(t.type)!;

  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  useEffect(() => { if (ok !== null) nextRef.current?.focus(); else inputRef.current?.focus(); }, [i, ok]);

  function finish(sc: QuizResult) {
    for (const [id, c] of perType.current) gradeItem(profileId, latTypeKey(id), c.right / (c.right + c.wrong) >= 0.8, c);
    logRound(profileId, { subject: "Latein", topic }, startedAt.current, sc, asked.current);
    onEnd(sc);
  }
  function grade(g: string) {
    if (ok !== null) return;
    const r = checkLat(g, t);
    setGiven(g); setOk(r);
    countAnswer(profileId, r);
    const c = perType.current.get(t.type) ?? { right: 0, wrong: 0 };
    perType.current.set(t.type, r ? { ...c, right: c.right + 1 } : { ...c, wrong: c.wrong + 1 });
    asked.current.push({ q: `${t.prompt} · ${t.question}`, a: t.solution, g, ok: r });
    setScore((s) => r ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1, wrongItems: [...s.wrongItems, { key: latTypeKey(t.type), prompt: `${t.prompt}: ${t.question}`, answer: t.solution, from: "", to: "" }] });
  }
  function next() {
    if (i + 1 >= tasks.length) return finish(score);
    setI(i + 1); setGiven(""); setOk(null);
  }
  const insert = (ch: string) => { setGiven((g) => g + ch); inputRef.current?.focus(); };

  return (
    <div className="quiz">
      <div className="row">
        <button className="btn ghost sm" onClick={() => finish(score)}>✕ Beenden</button>
        <span className="spacer" />
        <span className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>{i + 1} / {tasks.length} · ✓ {score.right} · ✗ {score.wrong}</span>
      </div>
      <div className="progress"><i style={{ width: `${(i / tasks.length) * 100}%` }} /></div>
      <div className="flash">
        <span className="from">Latein · {type.name}</span>
        <div className="q">{t.prompt}</div>
        <div className="muted" style={{ fontWeight: 700 }}>{t.question}</div>
      </div>
      <form className="grid" onSubmit={(e) => { e.preventDefault(); if (ok !== null) next(); else if (!t.options) grade(given); }}>
        {t.options ? (
          <div className="mc">
            {t.options.map((o) => {
              const cls = ok === null ? "" : t.accept.includes(o) ? "right" : o === given ? "wrong" : "";
              return <button type="button" key={o} className={cls} disabled={ok !== null} onClick={() => grade(o)}>{o}</button>;
            })}
          </div>
        ) : (
          <>
            <input ref={inputRef} type="text" className="answer" value={given} readOnly={ok !== null} onChange={(e) => setGiven(e.target.value)}
              autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Form eingeben …" aria-label="Antwort" />
            {ok === null && <div className="charbar">{["ā", "ē", "ī", "ō", "ū"].map((c) => <button type="button" key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(c)}>{c}</button>)}</div>}
          </>
        )}
        {ok !== null ? (
          <>
            <div className={`feedback ${ok ? "right" : "wrong"}`} role="status">
              <b>{ok ? "Richtig!" : given ? "Leider falsch." : "Kein Problem, jetzt weißt du es."}</b>
              {!ok && given && !t.options && <span className="small">Deine Antwort: {given}</span>}
              <span className="sol">{t.solution}</span>
              {t.note && <span className="small" style={{ color: "var(--ink)" }}>{t.note}</span>}
              {!ok && <span className="small" style={{ color: "var(--ink)" }}>Tipp: {type.tip}</span>}
            </div>
            <div className="row"><span className="spacer" /><button ref={nextRef} className="btn primary big">Weiter</button></div>
          </>
        ) : !t.options && (
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => grade("")}>Weiß ich nicht</button>
            <span className="spacer" />
            <button className="btn primary">Prüfen</button>
          </div>
        )}
      </form>
    </div>
  );
}
