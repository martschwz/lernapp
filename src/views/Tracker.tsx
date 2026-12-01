// Kapitel-Tracker: Lernstand pro Buchkapitel (Ampel) und Einträge für Lernen im Heft.
import { useState } from "react";
import { logSession, newId, remove, upsert, useStore, type Profile, type Topic } from "../lib/store";
import { BOOKS } from "../lib/books";
import { Confirm, NumberField, Seg, toast } from "../components/ui";

export const STATUS = [
  { label: "noch nicht dran", color: "var(--surface-2)", ink: "var(--muted)" },
  { label: "wird geübt", color: "var(--warn-bg)", ink: "var(--warn)" },
  { label: "sitzt", color: "var(--good-bg)", ink: "var(--good)" },
];
export const MOODS: [string, string][] = [["gut", "🙂 lief gut"], ["mittel", "😐 ging so"], ["schwer", "🙁 war schwer"]];

export function Tracker({ profile, subject = "Mathe" }: { profile: Profile; subject?: string }) {
  const missing = useStore((s) => s.missingTables.includes("topics"));
  const topics = useStore((s) => s.data.topics).filter((t) => t.profile_id === profile.id && t.subject === subject)
    .sort((a, b) => a.position - b.position);
  const [adding, setAdding] = useState(false);

  if (missing) {
    return (
      <section className="card grid">
        <h3>Kapitel im Buch</h3>
        <div className="notice">Für den Kapitel-Tracker fehlt noch ein Datenbank-Update (<code>0003_lernprotokoll.sql</code>). Die Anleitung steht im Elternbereich.</div>
      </section>
    );
  }

  function importBook(bookId: string) {
    const book = BOOKS.find((b) => b.id === bookId)!;
    let pos = Math.max(0, ...topics.map((t) => t.position)) + 1;
    upsert("topics", book.chapters.flatMap((c) => c.sections.map(([name, page]) => ({
      id: newId(), profile_id: profile.id, subject, book: book.name, chapter: c.title, name, page, position: pos++, status: 0, note: "",
    }))));
    toast("Kapitel übernommen");
  }

  const chapters = [...new Set(topics.map((t) => t.chapter))];
  return (
    <div className="grid">
      {!topics.length && (
        <section className="card grid">
          <h3>Kapitel im Buch</h3>
          <p className="muted" style={{ margin: 0 }}>Hier hältst du fest, welche Kapitel schon sitzen, und trägst ein, was du im Heft geübt hast, z. B. Geometrie oder Textaufgaben.</p>
          <div className="row">
            {BOOKS.filter((b) => b.subject === subject).map((b) => <button key={b.id} className="btn primary" onClick={() => importBook(b.id)}>{b.name} übernehmen</button>)}
            <button className="btn" onClick={() => setAdding(true)}>Eigenes Kapitel anlegen</button>
          </div>
        </section>
      )}
      {chapters.map((ch) => <Chapter key={ch} title={ch} topics={topics.filter((t) => t.chapter === ch)} profile={profile} />)}
      {topics.length > 0 && !adding && <div><button className="btn sm" onClick={() => setAdding(true)}>+ Eigenes Kapitel</button></div>}
      {adding && <NewTopic profile={profile} subject={subject} chapters={chapters} nextPos={Math.max(0, ...topics.map((t) => t.position)) + 1} onDone={() => setAdding(false)} />}
    </div>
  );
}

function Chapter({ title, topics, profile }: { title: string; topics: Topic[]; profile: Profile }) {
  const done = topics.filter((t) => t.status === 2).length;
  const busy = topics.some((t) => t.status === 1);
  return (
    <details className="unit" open={busy || undefined}>
      <summary>
        <b>{title}</b><span className="spacer" />
        <span className="small muted">{done} von {topics.length} sitzen</span>
        <span aria-hidden="true" style={{ display: "inline-flex", gap: 2 }}>
          {topics.map((t) => <i key={t.id} style={{ width: 8, height: 8, borderRadius: 2, background: STATUS[t.status].ink, opacity: t.status ? 1 : 0.25 }} />)}
        </span>
      </summary>
      <div className="body">{topics.map((t) => <TopicRow key={t.id} topic={t} profile={profile} />)}</div>
    </details>
  );
}

function TopicRow({ topic, profile }: { topic: Topic; profile: Profile }) {
  const [open, setOpen] = useState(false);
  const entries = useStore((s) => s.data.learn_log).filter((e) => e.topic_id === topic.id)
    .sort((a, b) => b.started_at.localeCompare(a.started_at));
  const st = STATUS[topic.status];
  const minutes = Math.round(entries.reduce((n, e) => n + e.seconds, 0) / 60);
  return (
    <div className="grid" style={{ gap: 8, borderTop: "1px solid var(--line)", paddingTop: 10 }}>
      <div className="row">
        <span style={{ fontWeight: 700, flex: 1, minWidth: 180 }}>{topic.name}{topic.page ? <span className="small muted"> · S. {topic.page}</span> : null}</span>
        <button className="chip" style={{ background: st.color, color: st.ink, border: 0, cursor: "pointer" }}
          title="Antippen zum Ändern" onClick={() => upsert("topics", [{ ...topic, status: (topic.status + 1) % 3 }])}>{st.label}</button>
        <button className="btn sm" onClick={() => setOpen(!open)}>{open ? "Schließen" : "+ Eintrag"}</button>
      </div>
      {entries.length > 0 && (
        <div className="small muted">
          {entries.length} {entries.length === 1 ? "Eintrag" : "Einträge"}, {minutes} min · zuletzt {new Date(entries[0].started_at).toLocaleDateString("de-DE")}
          {entries[0].note ? `: „${entries[0].note}“` : ""}
        </div>
      )}
      {open && <EntryForm topic={topic} profile={profile} onDone={() => setOpen(false)} />}
    </div>
  );
}

function EntryForm({ topic, profile, onDone }: { topic: Topic; profile: Profile; onDone: () => void }) {
  const [minutes, setMinutes] = useState(20);
  const [what, setWhat] = useState("");
  const [right, setRight] = useState("");
  const [total, setTotal] = useState("");
  const [mood, setMood] = useState("gut");
  const [status, setStatus] = useState(Math.max(1, topic.status));
  function save(e: React.FormEvent) {
    e.preventDefault();
    const t = parseInt(total, 10) || 0, r = Math.min(t, parseInt(right, 10) || 0);
    logSession({
      profile_id: profile.id, started_at: new Date(Date.now() - minutes * 60000).toISOString(), seconds: minutes * 60,
      subject: topic.subject, topic: topic.name, topic_id: topic.id, kind: "heft",
      right_count: r, wrong_count: t - r, mood, note: what.trim(),
    });
    if (status !== topic.status) upsert("topics", [{ ...topic, status }]);
    toast("Eintrag gespeichert");
    onDone();
  }
  return (
    <form className="grid" onSubmit={save} style={{ background: "var(--surface-2)", padding: 12, borderRadius: 12 }}>
      <div className="fields">
        <NumberField label="Wie lange? (Minuten)" value={minutes} min={1} max={180} onChange={setMinutes} />
        <label className="f">Was wurde gemacht?<input type="text" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="z. B. S. 84 Nr. 3–6" /></label>
      </div>
      <div className="row">
        <span className="small" style={{ fontWeight: 700 }}>Aufgaben richtig (freiwillig):</span>
        <input type="number" inputMode="numeric" min={0} value={right} onChange={(e) => setRight(e.target.value)} style={{ width: 70 }} aria-label="richtig" />
        <span className="small">von</span>
        <input type="number" inputMode="numeric" min={0} value={total} onChange={(e) => setTotal(e.target.value)} style={{ width: 70 }} aria-label="Aufgaben gesamt" />
      </div>
      <div className="row"><span className="small" style={{ fontWeight: 700 }}>Wie lief es?</span><Seg value={mood} options={MOODS} onChange={setMood} /></div>
      <div className="row"><span className="small" style={{ fontWeight: 700 }}>Stand danach:</span>
        <Seg value={String(status)} options={STATUS.map((x, i) => [String(i), x.label] as [string, string])} onChange={(v) => setStatus(Number(v))} /></div>
      <div className="row"><span className="spacer" /><button type="button" className="btn ghost" onClick={onDone}>Abbrechen</button><button className="btn primary">Speichern</button></div>
    </form>
  );
}

function NewTopic({ profile, subject, chapters, nextPos, onDone }: { profile: Profile; subject: string; chapters: string[]; nextPos: number; onDone: () => void }) {
  const [chapter, setChapter] = useState(chapters[0] ?? "");
  const [name, setName] = useState("");
  return (
    <form className="card grid" onSubmit={(e) => {
      e.preventDefault();
      if (!name.trim() || !chapter.trim()) return;
      upsert("topics", [{ id: newId(), profile_id: profile.id, subject, book: "", chapter: chapter.trim(), name: name.trim(), page: null, position: nextPos, status: 0, note: "" }]);
      toast("Kapitel angelegt"); onDone();
    }}>
      <h3>Eigenes Kapitel</h3>
      <div className="fields">
        <label className="f">Oberkapitel<input type="text" list="chapters" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="z. B. Textaufgaben" required /></label>
        <datalist id="chapters">{chapters.map((c) => <option key={c} value={c} />)}</datalist>
        <label className="f">Thema<input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Sachaufgaben zum Dreisatz" required /></label>
      </div>
      <div className="row"><span className="spacer" /><button type="button" className="btn ghost" onClick={onDone}>Abbrechen</button><button className="btn primary">Anlegen</button></div>
    </form>
  );
}

/** Für den Elternbereich: alle Kapitel eines Profils entfernen (z. B. neues Schuljahr). */
export function ResetTopics({ profile }: { profile: Profile }) {
  const topics = useStore((s) => s.data.topics).filter((t) => t.profile_id === profile.id);
  if (!topics.length) return null;
  return <Confirm label={`Kapitel von ${profile.name} entfernen`} confirmLabel="Ja, alle Kapitel entfernen" onConfirm={() => remove("topics", topics)} />;
}
