// Gemeinsame Grammatik-Abfrage (Latein, Englisch).
import { useEffect, useRef, useState } from "react";
import { countAnswer, gradeItem, setBusy, type LogItem } from "../lib/store";
import { logRound, type QuizResult } from "./Quiz";

export type GTask = { type: string; prompt: string; question: string; accept: string[]; solution: string; options?: string[]; note?: string };
export type GrammarKind = {
  subject: string; label: string; keyOf: (type: string) => string; name: (type: string) => string; tip: (type: string) => string;
  check: (given: string, t: GTask) => boolean; chars?: string[]; placeholder: string;
};

/** Gemeinsame Abfrage für Grammatik (Latein, Englisch): Eintippen oder Auswahl, Karteikasten pro Aufgabentyp. */
export function GrammarQuiz({ tasks, profileId, onEnd, topic, kind }: { tasks: GTask[]; profileId: string; onEnd: (r: QuizResult) => void; topic: string; kind: GrammarKind }) {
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
  const typeName = kind.name(t.type);

  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  useEffect(() => { if (ok !== null) nextRef.current?.focus(); else inputRef.current?.focus(); }, [i, ok]);

  function finish(sc: QuizResult) {
    for (const [id, c] of perType.current) gradeItem(profileId, kind.keyOf(id), c.right / (c.right + c.wrong) >= 0.8, c);
    logRound(profileId, { subject: kind.subject, topic }, startedAt.current, sc, asked.current);
    onEnd(sc);
  }
  function grade(g: string) {
    if (ok !== null) return;
    const r = kind.check(g, t);
    setGiven(g); setOk(r);
    countAnswer(profileId, r);
    const c = perType.current.get(t.type) ?? { right: 0, wrong: 0 };
    perType.current.set(t.type, r ? { ...c, right: c.right + 1 } : { ...c, wrong: c.wrong + 1 });
    asked.current.push({ q: `${t.prompt} · ${t.question}`, a: t.solution, g, ok: r });
    setScore((s) => r ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1, wrongItems: [...s.wrongItems, { key: kind.keyOf(t.type), prompt: `${t.prompt}: ${t.question}`, answer: t.solution, from: "", to: "" }] });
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
        <span className="from">{kind.label} · {typeName}</span>
        <div className={`q${t.prompt.length > 28 ? " sentence" : ""}`}>{marked(t.prompt)}</div>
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
              autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder={kind.placeholder} aria-label="Antwort" />
            {ok === null && kind.chars && <div className="charbar">{kind.chars.map((c) => <button type="button" key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(c)}>{c}</button>)}</div>}
          </>
        )}
        {ok !== null ? (
          <>
            <div className={`feedback ${ok ? "right" : "wrong"}`} role="status">
              <b>{ok ? "Richtig!" : given ? "Leider falsch." : "Kein Problem, jetzt weißt du es."}</b>
              {!ok && given && !t.options && <span className="small">Deine Antwort: {given}</span>}
              <span className="sol">{t.solution}</span>
              {t.note && <span className="small" style={{ color: "var(--ink)" }}>{t.note}</span>}
              {!ok && <span className="small" style={{ color: "var(--ink)" }}>Tipp: {kind.tip(t.type)}</span>}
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

/** "**Wort**" im Aufgabentext hervorheben. */
function marked(text: string) {
  return text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? <mark key={i} className="hl">{part}</mark> : part));
}
