// Lernspiele: Memory, Zuordnen, Buchstabensalat (mit den eigenen Vokabeln) und 1×1-Rennen.
// Spiele zählen fürs Tagesziel und landen im Lernprotokoll, verändern aber den Karteikasten nicht.
import { useEffect, useRef, useState } from "react";
import { countAnswer, getState, logSession, setBusy, useStore, type LogItem, type Profile } from "../lib/store";
import { cardsOf, isKid, langsOfProfile, progressMap, type CardWithCtx } from "../lib/selectors";
import { isDue, shuffle } from "../lib/srs";
import { memoryStars, puzzleWord, scramble, shortMeaning } from "../lib/games";
import { allKeys, itemFromKey } from "../lib/math";
import { speak } from "../lib/speech";
import { Numpad } from "../components/Quiz";
import { Icon } from "../components/Icons";
import { Seg } from "../components/ui";

type Game = "memory" | "match" | "puzzle" | "race";
type Source = { languageId: string; unitId: string };

function logGame(profileId: string, subject: string, game: string, startedAt: number, right: number, wrong: number, items: LogItem[]) {
  if (!right && !wrong) return;
  logSession({
    profile_id: profileId, started_at: new Date(startedAt).toISOString(), seconds: Math.min(3600, Math.round((Date.now() - startedAt) / 1000)),
    subject, topic: `Spiel: ${game}`, kind: "app", right_count: right, wrong_count: wrong, mood: "", note: "", items,
  });
}

/** Wörter für ein Spiel: fällige und schwache zuerst, dann gemischt. */
function pickWords(profileId: string, src: Source, n: number, filter: (c: CardWithCtx) => boolean = () => true): CardWithCtx[] {
  const all = cardsOf(getState(), profileId, { languageId: src.languageId, unitId: src.unitId || undefined }).filter(filter);
  const seen = new Set<string>();
  const unique = shuffle(all).filter((c) => { const k = c.card.term.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  return unique.sort((a, b) => Number(isDue(b.p)) - Number(isDue(a.p)) || (a.p?.box ?? 0) - (b.p?.box ?? 0)).slice(0, n);
}

export function Games({ profile, initial }: { profile: Profile; initial?: Game }) {
  const s = useStore((x) => x);
  const kid = isKid(profile.grade);
  const langs = profile.subjects.includes("lang") ? langsOfProfile(s, profile.id) : [];
  const [game, setGame] = useState<Game | null>(initial ?? null);
  const [src, setSrc] = useState<Source>({ languageId: langs[0]?.id ?? "", unitId: "" });
  const [round, setRound] = useState(0);
  const lang = langs.find((l) => l.id === src.languageId) ?? langs[0];
  const units = lang ? s.data.units.filter((u) => u.profile_id === profile.id && u.language_id === lang.id) : [];
  const words = lang ? cardsOf(s, profile.id, { languageId: lang.id, unitId: src.unitId || undefined }) : [];
  const source = { languageId: lang?.id ?? "", unitId: src.unitId };

  if (game) {
    const back = () => setGame(null);
    const again = () => setRound((r) => r + 1);
    const props = { key: round, profile, source, langName: lang?.name ?? "", onBack: back, onAgain: again };
    if (game === "memory") return <Memory {...props} pairs={kid ? 4 : 6} />;
    if (game === "match") return <Match {...props} pairs={kid ? 4 : 6} />;
    if (game === "puzzle") return <Puzzle {...props} rounds={kid ? 5 : 8} />;
    return <Race key={round} profile={profile} onBack={back} onAgain={again} />;
  }

  const enough = words.length >= 4;
  const games: { id: Game; name: string; info: string; icon: React.ReactNode; tint: string; ink: string; needWords: boolean }[] = [
    { id: "memory", name: "Memory", info: "Finde die Wortpaare", icon: <Icon name="grid" />, tint: "var(--tint-purple)", ink: "var(--ink-purple)", needWords: true },
    { id: "match", name: "Zuordnen", info: "Verbinde Wort und Übersetzung", icon: <Icon name="list" />, tint: "var(--tint-teal)", ink: "var(--ink-teal)", needWords: true },
    { id: "puzzle", name: "Buchstabensalat", info: "Lege das Wort aus Buchstaben", icon: <Icon name="pencil" />, tint: "var(--tint-orange)", ink: "var(--ink-orange)", needWords: true },
    ...(profile.subjects.includes("math") ? [{ id: "race" as Game, name: "1×1-Rennen", info: `60 Sekunden – deine Bestzeit: ${raceBest(profile.id)}`, icon: <span style={{ fontWeight: 800 }}>1×1</span>, tint: "var(--tint-blue)", ink: "var(--accent)", needWords: false }] : []),
  ];

  return (
    <div className="grid narrow">
      <h2>Lernspiele</h2>
      {langs.length > 0 && (
        <section className="card grid" style={{ gap: 10 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Mit welchen Wörtern?</span>
          {langs.length > 1 && <Seg value={lang!.id} options={langs.map((l) => [l.id, l.name] as [string, string])} onChange={(v) => setSrc({ languageId: v, unitId: "" })} />}
          <select value={src.unitId} onChange={(e) => setSrc({ ...src, languageId: lang!.id, unitId: e.target.value })} aria-label="Lektion">
            <option value="">Alle Lektionen ({lang?.name})</option>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          {!enough && <span className="small muted">Für die Wortspiele braucht es mindestens 4 Wörter in der Auswahl.</span>}
        </section>
      )}
      {games.map((g) => (
        <button key={g.id} className="listtile" disabled={g.needWords && (!langs.length || !enough)} onClick={() => setGame(g.id)}>
          <span className="tileicon" style={{ background: g.tint, color: g.ink }}>{g.icon}</span>
          <span style={{ flex: 1, minWidth: 0 }}><b>{g.name}</b><span className="small muted" style={{ display: "block" }}>{g.info}</span></span>
          <span className="muted"><Icon name="chevron" size={20} /></span>
        </button>
      ))}
    </div>
  );
}

type WordGameProps = { profile: Profile; source: Source; langName: string; onBack: () => void; onAgain: () => void };

function GameHeader({ title, info, onBack }: { title: string; info: string; onBack: () => void }) {
  return (
    <div className="row">
      <button className="btn ghost sm" onClick={onBack}>✕ Beenden</button>
      <b style={{ flex: 1, textAlign: "center" }}>{title}</b>
      <span className="small muted" style={{ fontVariantNumeric: "tabular-nums", minWidth: 70, textAlign: "right" }}>{info}</span>
    </div>
  );
}

function Finish({ title, text, starsN, onBack, onAgain }: { title: string; text: string; starsN?: number; onBack: () => void; onAgain: () => void }) {
  return (
    <section className="card grid" style={{ textAlign: "center", justifyItems: "center" }}>
      <h2>{title}</h2>
      {starsN !== undefined && (
        <div className="kidstars" style={{ fontSize: 0 }} aria-label={`${starsN} von 3 Sternen`}>
          {[0, 1, 2].map((i) => <span key={i} className={i < starsN ? "on" : ""}><Icon name="star" size={36} /></span>)}
        </div>
      )}
      <p className="muted" style={{ margin: 0 }}>{text}</p>
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="btn" onClick={onBack}>Andere Spiele</button>
        <button className="btn primary big" onClick={onAgain}>Nochmal spielen</button>
      </div>
    </section>
  );
}

/* ---------- Memory ---------- */
function Memory({ profile, source, langName, onBack, onAgain, pairs }: WordGameProps & { pairs: number }) {
  const [tiles] = useState(() => {
    const words = pickWords(profile.id, source, pairs);
    return shuffle(words.flatMap((c, i) => [
      { id: `${i}a`, pair: i, text: c.card.term, fs: true },
      { id: `${i}b`, pair: i, text: shortMeaning(c.card.translation), fs: false },
    ]));
  });
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const startedAt = useRef(Date.now());
  const total = tiles.length / 2;
  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  useEffect(() => {
    if (found.length === total && total) {
      logGame(profile.id, langName, "Memory", startedAt.current, total, 0,
        found.map((p) => { const a = tiles.find((t) => t.pair === p && t.fs)!, b = tiles.find((t) => t.pair === p && !t.fs)!; return { q: a.text, a: b.text, g: b.text, ok: true }; }));
    }
  }, [found.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function flip(id: string) {
    const t = tiles.find((x) => x.id === id)!;
    if (found.includes(t.pair) || open.includes(id) || open.length === 2) return;
    const next = [...open, id];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next.map((x) => tiles.find((y) => y.id === x)!);
      if (a.pair === b.pair) { setFound((f) => [...f, a.pair]); setOpen([]); countAnswer(profile.id, true); }
      else window.setTimeout(() => setOpen([]), 1000);
    }
  }

  if (found.length === total && total) {
    const st = memoryStars(total, moves);
    return <div className="quiz"><Finish title="Alle Paare gefunden!" text={`Du hast ${moves} Versuche gebraucht.`} starsN={st} onBack={onBack} onAgain={onAgain} /></div>;
  }
  return (
    <div className="quiz">
      <GameHeader title="Memory" info={`${found.length}/${total} · ${moves} Züge`} onBack={onBack} />
      <p className="small muted" style={{ margin: 0, textAlign: "center" }}>Decke zwei Karten auf. Passen Wort und Übersetzung zusammen, bleiben sie offen.</p>
      <div className="memory" style={{ gridTemplateColumns: `repeat(${tiles.length > 8 ? 3 : 2}, minmax(0, 1fr))` }}>
        {tiles.map((t) => {
          const isOpen = open.includes(t.id) || found.includes(t.pair);
          return (
            <button key={t.id} className={`mcard${isOpen ? " open" : ""}${found.includes(t.pair) ? " found" : ""}${t.fs ? " fs" : ""}`}
              onClick={() => flip(t.id)} aria-label={isOpen ? t.text : "verdeckte Karte"}>
              {isOpen ? t.text : <Icon name="star" size={22} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Zuordnen ---------- */
function Match({ profile, source, langName, onBack, onAgain, pairs }: WordGameProps & { pairs: number }) {
  const [words] = useState(() => pickWords(profile.id, source, pairs));
  const [right] = useState(() => shuffle(words.map((_, i) => i)));
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState<[number, number] | null>(null);
  const [mistakes, setMistakes] = useState<number[]>([]);
  const startedAt = useRef(Date.now());
  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);

  function pickRight(i: number) {
    if (sel === null || done.includes(i)) return;
    if (sel === i) {
      setDone((d) => [...d, i]); setSel(null);
      countAnswer(profile.id, !mistakes.includes(i));
      if (done.length + 1 === words.length) {
        const wrong = new Set(mistakes).size;
        logGame(profile.id, langName, "Zuordnen", startedAt.current, words.length - wrong, wrong,
          words.map((c, k) => ({ q: c.card.term, a: shortMeaning(c.card.translation), g: shortMeaning(c.card.translation), ok: !mistakes.includes(k) })));
      }
    } else {
      setMistakes((m) => [...m, sel]);
      setWrongFlash([sel, i]); window.setTimeout(() => setWrongFlash(null), 700);
      setSel(null);
    }
  }

  if (done.length === words.length && words.length) {
    const wrong = new Set(mistakes).size;
    return <div className="quiz"><Finish title="Alles zugeordnet!" text={wrong ? `${words.length - wrong} von ${words.length} beim ersten Versuch richtig.` : "Alles beim ersten Versuch richtig. Super!"}
      starsN={wrong === 0 ? 3 : wrong <= 2 ? 2 : 1} onBack={onBack} onAgain={onAgain} /></div>;
  }
  return (
    <div className="quiz">
      <GameHeader title="Zuordnen" info={`${done.length}/${words.length}`} onBack={onBack} />
      <p className="small muted" style={{ margin: 0, textAlign: "center" }}>Tippe links ein Wort an und dann rechts die passende Übersetzung.</p>
      <div className="matchgrid">
        <div className="grid" style={{ gap: 8 }}>
          {words.map((c, i) => (
            <button key={i} className={`mbtn${sel === i ? " sel" : ""}${done.includes(i) ? " ok" : ""}${wrongFlash?.[0] === i ? " no" : ""}`}
              disabled={done.includes(i)} onClick={() => setSel(i)}>{c.card.term}</button>
          ))}
        </div>
        <div className="grid" style={{ gap: 8 }}>
          {right.map((i) => (
            <button key={i} className={`mbtn${done.includes(i) ? " ok" : ""}${wrongFlash?.[1] === i ? " no" : ""}`}
              disabled={done.includes(i)} onClick={() => pickRight(i)}>{shortMeaning(words[i].card.translation)}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Buchstabensalat ---------- */
function Puzzle({ profile, source, langName, onBack, onAgain, rounds }: WordGameProps & { rounds: number }) {
  const [words] = useState(() => pickWords(profile.id, source, rounds, (c) => !!puzzleWord(c.card.term)));
  const [i, setI] = useState(0);
  const [letters, setLetters] = useState<string[]>(() => (words[0] ? scramble(puzzleWord(words[0].card.term)!) : []));
  const [used, setUsed] = useState<number[]>([]);
  const [state, setState] = useState<"play" | "ok" | "no" | "shown">("play");
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const tried = useRef(false);
  const items = useRef<LogItem[]>([]);
  const startedAt = useRef(Date.now());
  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  const c = words[i];
  const word = c ? puzzleWord(c.card.term)! : "";
  const listenOnly = !!c && c.card.term.trim().toLowerCase() === c.card.translation.trim().toLowerCase(); // z. B. deutsche Lernwörter
  useEffect(() => { if (c && listenOnly) speak(word, c.lang.tts ?? "de-DE"); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!words.length) return <div className="quiz"><Finish title="Keine passenden Wörter" text="Für den Buchstabensalat braucht es Einzelwörter mit 3 bis 12 Buchstaben." onBack={onBack} onAgain={onBack} /></div>;
  if (i >= words.length) {
    return <div className="quiz"><Finish title="Geschafft!" text={`${score.right} von ${words.length} Wörtern beim ersten Versuch richtig.`}
      starsN={score.right === words.length ? 3 : score.right >= words.length * 0.6 ? 2 : 1} onBack={onBack} onAgain={onAgain} /></div>;
  }
  const built = used.map((k) => letters[k]).join("");

  function tap(k: number) {
    if (state !== "play" || used.includes(k)) return;
    const next = [...used, k];
    setUsed(next);
    if (next.length === letters.length) {
      const guess = next.map((x) => letters[x]).join("");
      if (guess.toLowerCase() === word.toLowerCase()) {
        setState("ok");
        if (!tried.current) setScore((sc) => ({ ...sc, right: sc.right + 1 }));
        countAnswer(profile.id, !tried.current);
        items.current.push({ q: listenOnly ? "(vorgelesen)" : c.card.translation, a: word, g: guess, ok: !tried.current });
      } else { setState("no"); tried.current = true; }
    }
  }
  function next() {
    const n = i + 1;
    if (n >= words.length) logGame(profile.id, langName, "Buchstabensalat", startedAt.current, score.right, words.length - score.right, items.current);
    setI(n); setUsed([]); setState("play"); tried.current = false;
    if (words[n]) setLetters(scramble(puzzleWord(words[n].card.term)!));
  }
  function show() {
    tried.current = true; setState("shown");
    setScore((sc) => ({ ...sc, wrong: sc.wrong + 1 }));
    countAnswer(profile.id, false);
    items.current.push({ q: listenOnly ? "(vorgelesen)" : c.card.translation, a: word, g: built, ok: false });
  }

  return (
    <div className="quiz">
      <GameHeader title="Buchstabensalat" info={`${i + 1}/${words.length}`} onBack={onBack} />
      <div className="flash">
        {listenOnly ? (
          <>
            <span className="from">Hör zu und lege das Wort</span>
            <button className="speakbig" style={{ justifySelf: "center" }} aria-label="Nochmal vorlesen" onClick={() => speak(word, c.lang.tts ?? "de-DE")}><Icon name="speaker" size={28} /></button>
          </>
        ) : (
          <>
            <span className="from">{c.lang.name}: Wie heißt das Wort?</span>
            <div className="q sentence">{c.card.translation}</div>
            {c.card.term.toLowerCase().startsWith("to ") && <span className="small muted">to …</span>}
          </>
        )}
        <div className={`builtword${state === "no" ? " shake" : ""}`}>
          {[...word].map((_, k) => <span key={k} className={state === "ok" || state === "shown" ? "good" : ""}>{state === "shown" ? word[k] : built[k] ?? ""}</span>)}
        </div>
      </div>
      {state === "play" && (
        <div className="letters">
          {letters.map((l, k) => <button key={k} disabled={used.includes(k)} onClick={() => tap(k)}>{l}</button>)}
        </div>
      )}
      {state === "no" && <div className="feedback wrong"><b>Noch nicht ganz. Versuch es nochmal!</b></div>}
      <div className="row">
        {state === "play" && used.length > 0 && <button className="btn ghost" onClick={() => setUsed(used.slice(0, -1))}>⌫ Zurück</button>}
        {state === "no" && <button className="btn" onClick={() => { setUsed([]); setState("play"); }}>Nochmal</button>}
        {(state === "play" || state === "no") && <button className="btn ghost" onClick={show}>Lösung zeigen</button>}
        <span className="spacer" />
        {(state === "ok" || state === "shown") && <button className="btn primary big" onClick={next} autoFocus>{state === "ok" ? "Richtig! Weiter" : "Weiter"}</button>}
      </div>
    </div>
  );
}

/* ---------- 1×1-Rennen ---------- */
const RACE_SECONDS = 60;
function raceBest(profileId: string): number {
  const fromLog = getState().data.learn_log.filter((e) => e.profile_id === profileId && e.topic === "Spiel: 1×1-Rennen").map((e) => e.right_count);
  let local = 0;
  try { local = Number(localStorage.getItem(`lernapp:race:${profileId}`) ?? 0); } catch { /* egal */ }
  return Math.max(0, local, ...fromLog);
}

function Race({ profile, onBack, onAgain }: { profile: Profile; onBack: () => void; onAgain: () => void }) {
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [left, setLeft] = useState(RACE_SECONDS);
  const [val, setVal] = useState("");
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [flash, setFlash] = useState<"ok" | "no" | null>(null);
  const best = useRef(raceBest(profile.id));
  const items = useRef<LogItem[]>([]);
  const startedAt = useRef(0);
  // Schwache und fällige Aufgaben kommen öfter dran
  const bag = useRef<string[]>([]);
  const [task, setTask] = useState(() => nextTask());
  useEffect(() => { setBusy(true); return () => { setBusy(false); }; }, []);
  useEffect(() => {
    if (phase !== "run") return;
    const t = window.setInterval(() => setLeft((l) => {
      if (l <= 1) { window.clearInterval(t); setPhase("end"); return 0; }
      return l - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (phase !== "end") return;
    logGame(profile.id, "Mathe", "1×1-Rennen", startedAt.current, score.right, score.wrong, items.current);
    try { if (score.right > best.current) localStorage.setItem(`lernapp:race:${profile.id}`, String(score.right)); } catch { /* egal */ }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  function nextTask() {
    if (!bag.current.length) {
      const pm = progressMap(getState(), profile.id);
      const keys = allKeys(profile.grade > 0 && profile.grade <= 2 ? "mul" : Math.random() < 0.7 ? "mul" : "div");
      bag.current = shuffle(keys.flatMap((k) => Array((pm.get(k)?.box ?? 0) <= 2 || isDue(pm.get(k)) ? 3 : 1).fill(k) as string[]));
    }
    return itemFromKey(bag.current.pop()!);
  }
  function submit() {
    if (phase !== "run" || !val) return;
    const ok = val === String(task.answer);
    setScore((s) => (ok ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1 }));
    items.current.push({ q: task.prompt, a: String(task.answer), g: val, ok });
    countAnswer(profile.id, ok);
    setFlash(ok ? "ok" : "no"); window.setTimeout(() => setFlash(null), 300);
    setVal(""); setTask(nextTask());
  }

  if (phase === "ready") return (
    <div className="quiz">
      <GameHeader title="1×1-Rennen" info="" onBack={onBack} />
      <section className="card grid" style={{ textAlign: "center", justifyItems: "center" }}>
        <h2>Wie viele schaffst du in 60 Sekunden?</h2>
        <p className="muted" style={{ margin: 0 }}>Deine Bestzeit: <b>{best.current}</b> richtige Aufgaben</p>
        <button className="btn primary big" onClick={() => { startedAt.current = Date.now(); setPhase("run"); }}>Start!</button>
      </section>
    </div>
  );
  if (phase === "end") {
    const record = score.right > best.current;
    return <div className="quiz"><Finish title={record ? "Neuer Rekord!" : "Zeit ist um!"}
      text={`${score.right} richtig${score.wrong ? `, ${score.wrong} falsch` : ""}. ${record ? `Vorher waren es ${best.current}.` : `Deine Bestzeit: ${best.current}.`}`}
      starsN={record ? 3 : score.right >= best.current * 0.8 ? 2 : 1} onBack={onBack} onAgain={onAgain} /></div>;
  }
  return (
    <div className="quiz">
      <GameHeader title="1×1-Rennen" info={`✓ ${score.right}`} onBack={onBack} />
      <div className="progress"><i style={{ width: `${(left / RACE_SECONDS) * 100}%`, background: left <= 10 ? "var(--bad)" : undefined }} /></div>
      <div className={`flash racecard${flash ? " " + flash : ""}`}>
        <span className="from">noch {left} Sekunden</span>
        <div className="q">{task.prompt}</div>
      </div>
      <Numpad value={val} onChange={setVal} onSubmit={submit} />
    </div>
  );
}
