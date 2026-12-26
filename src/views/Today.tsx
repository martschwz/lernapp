// "Heute lernen": Tagesplan in Stationen, eine nach der anderen.
import { useEffect, useState } from "react";
import { getState, useStore, type Profile } from "../lib/store";
import { cardsOf, isDictLang, isKid, progressMap } from "../lib/selectors";
import { isDue, shuffle } from "../lib/srs";
import { allKeys, itemFromKey } from "../lib/math";
import { doneStations, markStationDone, planToday, todayAmounts, todayUnit, type Station } from "../lib/today";
import { gradeEstimate, stationsForExam } from "../lib/exams";
import { Quiz, type QuizItem, type QuizMode, type QuizResult } from "../components/Quiz";
import { Seg } from "../components/ui";
import { vocabItem } from "./Vocab";
import { pickVerbs, VerbQuiz } from "./Verbs";
import { buildFracTasks, FracQuiz } from "./Fractions";
import type { Task } from "../lib/fractions";
import type { Verb } from "../lib/verbs";
import type { LatTask } from "../lib/latin";
import type { EnTask } from "../lib/english";
import type { DeTask } from "../lib/german";
import { buildDeTasks, GermanQuiz } from "./GermanGrammar";
import { buildEnTasks, EnglishQuiz } from "./EnglishGrammar";
import { buildLatTasks, LatinQuiz, loadLatOptions } from "./LatinGrammar";
import { pickWis, wisItem } from "./Knowledge";
import { wisCardById, wisCards, wisTopicById } from "../lib/knowledge";

type Running =
  | { st: Station; kind: "quiz"; items: QuizItem[]; mode: "type" | "card" | "numpad" | "mc"; log: { subject: string; topic: string } }
  | { st: Station; kind: "verbs"; verbs: Verb[] }
  | { st: Station; kind: "frac"; tasks: Task[] }
  | { st: Station; kind: "latin"; tasks: LatTask[] }
  | { st: Station; kind: "english"; tasks: EnTask[] }
  | { st: Station; kind: "german"; tasks: DeTask[] };

export function Today({ profile, onHome, examId, startId }: { profile: Profile; onHome: () => void; examId?: string; startId?: string }) {
  const s = useStore((x) => x);
  const exam = examId ? s.data.exams.find((e) => e.id === examId) : undefined;
  // Plan beim Öffnen einmal festlegen, damit er sich während des Lernens nicht verschiebt.
  // Mit examId: nur der Stoff dieser einen Arbeit (freiwillig üben, beliebig oft).
  const [plan] = useState(() => {
    const st = getState();
    const e = examId ? st.data.exams.find((x) => x.id === examId) : undefined;
    if (!e) return planToday(st, profile);
    const r = stationsForExam(st, profile, e, todayAmounts(profile).math || 8, true);
    return { stations: r.stations as Station[], hints: r.hints };
  });
  const [done, setDone] = useState<string[]>(() => examId ? [] : doneStations(profile.id));
  const [run, setRun] = useState<Running | null>(null);
  const [results, setResults] = useState<Record<string, QuizResult>>({});
  const [between, setBetween] = useState<Station | null>(null);
  const kid = isKid(profile.grade);
  // Abfrageart für Vokabeln (Eintippen, Auswahl, Karteikarte), pro Profil gemerkt
  const modeKey = `lernapp.vocabMode.${profile.id}`;
  const [vocabMode, setVocabModeState] = useState<QuizMode>(() => {
    const m = localStorage.getItem(modeKey);
    return m === "type" || m === "mc" || m === "card" ? m : kid ? "card" : "type";
  });
  const setVocabMode = (m: QuizMode) => { setVocabModeState(m); localStorage.setItem(modeKey, m); };
  const hasVocab = plan.stations.some((x) => x.kind === "vocab" || (x.kind === "examVocab" && !x.probe));
  const open = plan.stations.filter((x) => !done.includes(x.id));
  const total = Object.values(results).reduce((a, r) => ({ right: a.right + r.right, wrong: a.wrong + r.wrong }), { right: 0, wrong: 0 });

  // Von der Startseite aus eine bestimmte Station direkt starten
  useEffect(() => {
    const st = startId ? plan.stations.find((x) => x.id === startId) : undefined;
    if (st) begin(st);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function begin(st: Station) {
    setBetween(null);
    const pm = progressMap(getState(), profile.id);
    if (st.kind === "examVocab") {
      const all = cardsOf(getState(), profile.id);
      const ids = new Set(st.cardIds);
      const pick = all.filter((c) => ids.has(c.card.id));
      setRun({ st, kind: "quiz", items: shuffle(pick).map((c) => vocabItem(c, all.filter((x) => x.lang.id === c.lang.id))), mode: pick.some((c) => isDictLang(c.lang)) || st.probe ? "type" : vocabMode,
        log: { subject: pick[0]?.lang.name ?? "Vokabeln", topic: st.probe ? `Probetest: ${st.title}` : `Klassenarbeit: ${st.title}` } });
    } else if (st.kind === "vocab") {
      const all = cardsOf(getState(), profile.id, { languageId: st.languageId });
      const pick = shuffle(all.filter((c) => isDue(c.p) && todayUnit(profile, c.unit.id))).sort((a, b) => (a.p?.box ?? 0) - (b.p?.box ?? 0)).slice(0, st.count);
      setRun({ st, kind: "quiz", items: shuffle(pick).map((c) => vocabItem(c, all)), mode: pick.some((c) => isDictLang(c.lang)) ? "type" : vocabMode,
        log: { subject: all[0]?.lang.name ?? "Vokabeln", topic: "Heute lernen" } });
    } else if (st.kind === "knowledge") {
      // Probetest als Auswahl (wie in der Arbeit ohne Hilfe), sonst Karteikarte
      const cards = st.cardIds ? st.cardIds.map((id) => wisCardById(id)?.card).filter((c) => !!c) : pickWis(pm, wisCards(st.topics), st.count);
      setRun({ st, kind: "quiz", mode: st.probe || kid ? "mc" : "card", items: shuffle(cards).map((c) => wisItem(c, !!st.probe || kid, kid)),
        log: { subject: wisTopicById(st.topics[0])?.subject ?? "Wissen", topic: st.examId ? (st.probe ? `Probetest: ${st.title}` : `Klassenarbeit: ${st.title}`) : "Heute lernen" } });
    } else if (st.kind === "german") {
      setRun({ st, kind: "german", tasks: buildDeTasks(pm, st.types, st.count) });
    } else if (st.kind === "english") {
      setRun({ st, kind: "english", tasks: buildEnTasks(pm, st.types, st.count) });
    } else if (st.kind === "latin") {
      setRun({ st, kind: "latin", tasks: buildLatTasks(pm, st.types, st.count, loadLatOptions(profile.id)) });
    } else if (st.kind === "verbs") {
      setRun({ st, kind: "verbs", verbs: pickVerbs(profile.id, st.count, false, true) });
    } else if (st.kind === "frac") {
      // Zwei Drittel zum aktuellen Thema, ein Drittel Wiederholung (oder alles aus einem Teil, wenn der andere leer ist)
      const curN = st.review.length ? Math.max(1, Math.round(st.count * 2 / 3)) : st.count;
      const cur = st.current.length ? buildFracTasks(pm, st.current, Math.min(curN, st.count)) : [];
      const rev = st.review.length ? buildFracTasks(pm, st.review, st.count - cur.length) : [];
      setRun({ st, kind: "frac", tasks: shuffle([...cur, ...rev]) });
    } else {
      const keys = allKeys("mul");
      const due = keys.filter((k) => pm.has(k) && isDue(pm.get(k)));
      const fresh = keys.filter((k) => !pm.has(k));
      const ks = [...shuffle(due), ...shuffle(fresh)].slice(0, st.count);
      setRun({ st, kind: "quiz", mode: "numpad", log: { subject: "Mathe", topic: "Heute lernen · 1×1" },
        items: shuffle(ks).map((k) => { const m = itemFromKey(k); return { key: m.key, prompt: m.prompt, answer: String(m.answer), from: "1×1", to: "" }; }) });
    }
  }
  function finish(st: Station, r: QuizResult, complete: boolean) {
    setRun(null);
    if (r.right + r.wrong) setResults((x) => ({ ...x, [st.id]: r }));
    if (complete) { markStationDone(profile.id, st.id); setDone((d) => [...d, st.id]); setBetween(st); }
  }

  if (run) {
    if (run.kind === "quiz") return <Quiz items={run.items} mode={run.mode} profileId={profile.id} log={run.log}
      onDone={(r) => finish(run.st, r, true)} onQuit={(r) => finish(run.st, r, false)} />;
    if (run.kind === "german") return <GermanQuiz tasks={run.tasks} profileId={profile.id} topic={"examId" in run.st && run.st.examId ? (run.st.probe ? `Probetest: ${run.st.title}` : `Klassenarbeit: ${run.st.title}`) : "Heute lernen · Grammatik"}
      onEnd={(r) => finish(run.st, r, r.right + r.wrong >= run.tasks.length)} />;
    if (run.kind === "english") return <EnglishQuiz tasks={run.tasks} profileId={profile.id} topic={"examId" in run.st && run.st.examId ? `Klassenarbeit: ${run.st.title}` : "Heute lernen · Grammatik"}
      onEnd={(r) => finish(run.st, r, r.right + r.wrong >= run.tasks.length)} />;
    if (run.kind === "latin") return <LatinQuiz tasks={run.tasks} profileId={profile.id} topic="Heute lernen · Grammatik"
      onEnd={(r) => finish(run.st, r, r.right + r.wrong >= run.tasks.length)} />;
    if (run.kind === "verbs") return <VerbQuiz verbs={run.verbs} mode={kid ? "past" : "both"} profileId={profile.id}
      onEnd={(r) => finish(run.st, r, r.right + r.wrong >= run.verbs.length)} />;
    return <FracQuiz tasks={run.tasks} profileId={profile.id} topic="Heute lernen · Brüche"
      onEnd={(r) => finish(run.st, r, r.right + r.wrong >= run.tasks.length)} />;
  }

  // Zwischenstopp nach einer Station
  if (between) {
    const r = results[between.id];
    const next = open[0];
    return (
      <div className="quiz">
        <section className="card grid" style={{ textAlign: "center", justifyItems: "center" }}>
          <div style={{ fontSize: "2.4rem" }} aria-hidden="true">{next ? "✅" : "🏆"}</div>
          <h2>{next ? `${between.title} geschafft!` : "Für heute alles geschafft!"}</h2>
          {r && <p className="muted" style={{ margin: 0 }}>{r.right} von {r.right + r.wrong} richtig</p>}
          {r && "probe" in between && between.probe && r.right + r.wrong > 0 && (
            <p style={{ margin: 0 }}>Wäre das die Arbeit, entspräche das ungefähr einer <b>{gradeEstimate(r.right / (r.right + r.wrong))}</b>. (grobe Schätzung)</p>
          )}
          {!next && total.right + total.wrong > 0 && (
            <p style={{ margin: 0 }}>Heute insgesamt: <b>{total.right} von {total.right + total.wrong}</b> richtig.{" "}
              {total.right / (total.right + total.wrong) >= 0.8 ? "Super gemacht!" : total.right / (total.right + total.wrong) >= 0.5 ? "Gut gemacht!" : "Stark, dass du drangeblieben bist. Die Fehler kommen bald wieder dran."}</p>
          )}
          <div className="row" style={{ justifyContent: "center" }}>
            {next ? (
              <>
                <button className="btn" onClick={() => setBetween(null)}>Pause</button>
                <button className="btn primary big" onClick={() => begin(next)}>Weiter: {next.title}</button>
              </>
            ) : <button className="btn primary big" onClick={onHome}>{exam ? "Zurück" : "Zur Übersicht"}</button>}
          </div>
        </section>
      </div>
    );
  }

  const minutes = open.reduce((n, x) => n + x.minutes, 0);
  return (
    <div className="grid narrow">
      <section className="card grid">
        <h2>{exam ? `Üben: ${exam.title}` : "Heute lernen"}</h2>
        {exam && plan.stations.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Für diese Arbeit ist noch kein Stoff ausgewählt. Tippe bei der Arbeit auf „Bearbeiten“ und wähle Lektionen, Kapitel oder Grammatik aus.</p>
        ) : exam && open.length === 0 ? (
          <p style={{ margin: 0 }}>🏆 Alles geschafft! Du kannst jederzeit nochmal üben.</p>
        ) : plan.stations.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Für heute ist nichts fällig. Super! Du kannst trotzdem freiwillig üben, z. B. neue Vokabeln oder Mathe.</p>
        ) : open.length === 0 ? (
          <p style={{ margin: 0 }}>🏆 Alles geschafft für heute. Morgen geht es weiter!</p>
        ) : (
          <p className="muted" style={{ margin: 0 }}>{open.length} {open.length === 1 ? "Station" : "Stationen"}, etwa {minutes} Minuten. Du kannst zwischendurch Pause machen.</p>
        )}
        <ol className="stations">
          {plan.stations.map((st) => {
            const isDone = done.includes(st.id);
            const r = results[st.id];
            return (
              <li key={st.id} className={isDone ? "done" : ""} onClick={() => !isDone && begin(st)} style={isDone ? undefined : { cursor: "pointer" }}>
                <span className="stmark" aria-hidden="true">{isDone ? "✓" : ""}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b>{st.title}</b>
                  <span className="small muted" style={{ display: "block" }}>{isDone ? (r ? `${r.right} von ${r.right + r.wrong} richtig` : "heute geschafft") : `${st.detail} · ca. ${st.minutes} min`}</span>
                </span>
                {!isDone ? <button className="btn sm" onClick={(e) => { e.stopPropagation(); begin(st); }}>Start</button> : <button className="btn sm ghost" onClick={(e) => { e.stopPropagation(); begin(st); }}>Nochmal</button>}
              </li>
            );
          })}
        </ol>
        {hasVocab && (
          <div className="grid" style={{ gap: 4 }}>
            <span className="small muted">Vokabeln abfragen als</span>
            <Seg value={vocabMode} options={[["type", "Eintippen"], ["mc", "Auswahl"], ["card", "Karteikarte"]]} onChange={setVocabMode} />
          </div>
        )}
        {open.length > 0 && <button className="btn primary big" onClick={() => begin(open[0])}>{open.length === plan.stations.length ? "Los geht's" : "Weitermachen"}</button>}
        {plan.hints.map((h) => <p key={h} className="small muted" style={{ margin: 0 }}>{h}</p>)}
      </section>
      {!exam && <p className="small muted">Der Plan nimmt alles, was heute im Karteikasten fällig ist. Bei Mathe kommt das aktuelle Thema dran ({s.data.topics.some((t) => t.profile_id === profile.id && t.status === 1) ? "aus „Kapitel im Buch“" : "noch nicht festgelegt"}) und dazu ältere Themen zur Wiederholung.</p>}
    </div>
  );
}
