// Wissensfächer (Biologie, Sachunterricht …): Fragekarten nach den "Ich kann …"-Punkten der Checkliste.
import { useState } from "react";
import { useStore, type Profile } from "../lib/store";
import { progressMap } from "../lib/selectors";
import { BOX_COLORS, isDue, shuffle } from "../lib/srs";
import { FIGURES, wisCardById, wisKey, wisOptions, wisTopicsFor, type FigId, type WisCard } from "../lib/knowledge";
import { isKid } from "../lib/selectors";
import { Quiz, Summary, type QuizItem, type QuizResult } from "../components/Quiz";
import { BioFigure } from "../components/BioFigures";
import { NumberField, Seg } from "../components/ui";

type PM = Map<string, { box: number; due: string }>;

/** Fällige zuerst, dann die mit dem niedrigsten Fach. */
export function pickWis(pm: PM, cards: WisCard[], n: number): WisCard[] {
  return shuffle(cards).sort((a, b) => Number(isDue(pm.get(wisKey(b.id)))) - Number(isDue(pm.get(wisKey(a.id)))) || (pm.get(wisKey(a.id))?.box ?? 0) - (pm.get(wisKey(b.id))?.box ?? 0)).slice(0, n);
}

/** Abfrage-Karte; `kid` = Grundschule: Frage zum Vorlesen. */
export function wisItem(c: WisCard, mc: boolean, kid = false): QuizItem {
  const info = wisCardById(c.id);
  return {
    key: wisKey(c.id), prompt: c.q, answer: c.a, from: info?.topic.name ?? "Wissen", to: "",
    ...(kid ? { speakText: c.q, speakLang: "de-DE", speakInQuestion: true } : {}),
    context: c.fig ? FIGURES[c.fig.id].title : info ? (info.topic.grades[1] <= 4 ? info.group.can : `Ich kann … ${info.group.can}`) : undefined,
    figure: c.fig ? <BioFigure id={c.fig.id} hi={c.fig.n} /> : undefined,
    options: mc ? wisOptions(c) : undefined,
  };
}

export function Knowledge({ profile }: { profile: Profile }) {
  const s = useStore((x) => x);
  const pm = progressMap(s, profile.id);
  const kid = isKid(profile.grade);
  const WIS_TOPICS = wisTopicsFor(profile.grade);
  const subjects = [...new Set(WIS_TOPICS.map((t) => t.subject))].join(" & ");
  const [sel, setSel] = useState<string[]>(() => {
    const started = WIS_TOPICS.filter((t) => t.groups.some((g) => g.cards.some((c) => pm.has(wisKey(c.id))))).map((t) => t.id);
    return started.length ? started : WIS_TOPICS.map((t) => t.id);
  });
  const [mode, setMode] = useState<"card" | "mc">(kid ? "mc" : "card");
  const [size, setSize] = useState(10);
  const [run, setRun] = useState<{ items: QuizItem[]; topic: string } | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [fig, setFig] = useState<FigId | null>(null);

  const topics = WIS_TOPICS.filter((t) => sel.includes(t.id));
  const selCards = topics.flatMap((t) => t.groups.flatMap((g) => g.cards));
  const dueN = selCards.filter((c) => isDue(pm.get(wisKey(c.id)))).length;
  const start = (cards: WisCard[], topic: string) => {
    if (!cards.length) return;
    setResult(null);
    setRun({ items: pickWis(pm, cards, size).map((c) => wisItem(c, mode === "mc", kid)), topic });
  };

  if (result) return <Summary result={result} homeLabel={`Zurück zu ${subjects}`} onHome={() => { setResult(null); window.scrollTo(0, 0); }} onRetry={() => setRun({ items: shuffle(result.wrongItems.map((w) => wisItem(wisCardById(w.key!.slice(4))!.card, mode === "mc", kid))), topic: "Fehler wiederholen" })} />;
  if (run) return <Quiz items={run.items} mode={mode} profileId={profile.id} log={{ subject: subjects, topic: run.topic }}
    onDone={(r) => { setRun(null); setResult(r); }} onQuit={(r) => { setRun(null); if (r.right + r.wrong) setResult(r); }} />;

  return (
    <div className="grid narrow">
      <section className="card grid">
        <h2>{subjects}</h2>
        <p className="small muted" style={{ margin: 0 }}>{kid ? "Fragen zu deiner Klassenarbeit. Bei „Auswahl“ tippst du die richtige Antwort an. Bei „Karteikarte“ überlegst du erst selbst und drehst dann um." : "Fragen zu deiner Checkliste. Bei „Karteikarte“ überlegst du dir die Antwort, drehst die Karte um und sagst ehrlich, ob du es gewusst hast. Bei „Auswahl“ tippst du die richtige Antwort an."}</p>
        <div className="typechips">
          {WIS_TOPICS.map((t) => (
            <button key={t.id} aria-pressed={sel.includes(t.id)} onClick={() => setSel((x) => (x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id]))}>{t.name}</button>
          ))}
        </div>
        <div className="row">
          <Seg value={mode} options={kid ? [["mc", "Auswahl"], ["card", "Karteikarte"]] : [["card", "Karteikarte"], ["mc", "Auswahl"]]} onChange={setMode} />
          <NumberField label="Fragen" value={size} min={5} max={40} onChange={setSize} />
        </div>
        <button className="btn primary big" disabled={!selCards.length} onClick={() => start(selCards, topics.map((t) => t.name).join(", "))}>
          {dueN ? `Los geht's (${Math.min(dueN, size)} fällige)` : "Nochmal wiederholen"}
        </button>
      </section>

      {topics.map((t) => (
        <section key={t.id} className="card grid">
          <h3>{t.name}{kid ? "" : ": Ich kann …"}</h3>
          {t.groups.map((g) => {
            const sure = g.cards.filter((c) => (pm.get(wisKey(c.id))?.box ?? 0) >= 3).length;
            const seen = g.cards.filter((c) => pm.has(wisKey(c.id))).length;
            const box = seen ? Math.round(g.cards.reduce((a, c) => a + (pm.get(wisKey(c.id))?.box ?? 0), 0) / g.cards.length) : 0;
            return (
              <button key={g.id} className="listtile" onClick={() => start(g.cards, `${t.name}: ${g.can}`)}>
                <span className="dot" style={{ ["--b" as string]: BOX_COLORS[box], flex: "none" }} />
                <span style={{ flex: 1, minWidth: 0 }}><b>{g.can}</b>
                  <span className="small muted" style={{ display: "block" }}>{seen ? `${sure} von ${g.cards.length} Fragen sitzen sicher` : `${g.cards.length} Fragen, noch nicht geübt`}</span></span>
                <span className="btn sm">Üben</span>
              </button>
            );
          })}
        </section>
      ))}

      <section className="card grid">
        <h3>Abbildungen zum Lernen</h3>
        <p className="small muted" style={{ margin: 0 }}>Schau dir die Bilder mit Beschriftung an. Beim Üben wird dann nach einzelnen Nummern gefragt.</p>
        <div className="typechips">
          {[...new Set(WIS_TOPICS.flatMap((t) => t.groups.flatMap((g) => g.cards.flatMap((c) => (c.fig ? [c.fig.id] : [])))))].map((f) => <button key={f} aria-pressed={fig === f} onClick={() => setFig(fig === f ? null : f)}>{FIGURES[f].title}</button>)}
        </div>
        {fig && (
          <div className="grid" style={{ gap: 8 }}>
            <BioFigure id={fig} />
            <ol className="small" style={{ margin: 0, paddingLeft: 24, columns: 2 }}>{FIGURES[fig].labels.map((l) => <li key={l}>{l}</li>)}</ol>
          </div>
        )}
      </section>
    </div>
  );
}
