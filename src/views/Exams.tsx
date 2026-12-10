// Klassenarbeiten und Tests: eintragen, Stoff wählen, Countdown, Note nachtragen.
import { useState } from "react";
import { CHAPTERS as FRAC_CHAPTERS, TYPES as FRAC_TYPES } from "../lib/fractions";
import { newId, remove, upsert, useStore, type Exam, type Profile } from "../lib/store";
import { langsOfProfile } from "../lib/selectors";
import { daysUntil, readiness, examBreakdown, LEVEL_NAMES, gradeEstimate } from "../lib/exams";
import { LAT_TYPES } from "../lib/latin";
import { EN_TYPES } from "../lib/english";
import { DE_TYPES } from "../lib/german";
import { showGerman } from "../lib/selectors";
import { WIS_SUBJECTS, WIS_TOPICS, wisSubjectsFor } from "../lib/knowledge";
import { ensureParent } from "../lib/pin";
import { Confirm, toast } from "../components/ui";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
export const fmtDate = (d: string) => { const [y, m, day] = d.split("-").map(Number); const x = new Date(y, m - 1, day); return `${WD[x.getDay()]} ${day}.${m}.`; };
export const countdown = (d: string) => { const n = daysUntil(d); return n === 0 ? "heute" : n === 1 ? "morgen" : n > 0 ? `noch ${n} Tage` : `vor ${-n} Tagen`; };

export function Exams({ profile, onPractice }: { profile: Profile; onPractice: (examId: string) => void }) {
  const s = useStore((x) => x);
  const missing = s.missingTables.includes("exams");
  const [edit, setEdit] = useState<string | null>(null);
  const exams = s.data.exams.filter((e) => e.profile_id === profile.id).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = exams.filter((e) => daysUntil(e.date) >= 0);
  const past = exams.filter((e) => daysUntil(e.date) < 0).reverse();

  if (missing) return (
    <section className="card grid narrow">
      <h2>Klassenarbeiten</h2>
      <div className="notice">Dafür fehlt noch das Datenbank-Update <code>0006_klassenarbeiten.sql</code>. Die Anleitung steht im Elternbereich.</div>
    </section>
  );

  return (
    <div className="grid narrow">
      <section className="card grid">
        <div className="row"><h2>Klassenarbeiten & Tests</h2><span className="spacer" />
          {edit !== "new" && <button className="btn primary sm" onClick={() => setEdit("new")}>+ Eintragen</button>}</div>
        <p className="small muted" style={{ margin: 0 }}>Trage ein, wann eine Arbeit oder ein Test ist und was drankommt. „Heute lernen“ verteilt den Stoff dann auf die Tage davor. In den letzten zwei Tagen gibt es einen Probetest.</p>
      </section>
      {edit === "new" && <ExamForm profile={profile} onDone={() => setEdit(null)} />}
      {upcoming.length === 0 && edit !== "new" && <div className="card muted">Keine Termine eingetragen.</div>}
      {upcoming.map((e) => edit === e.id ? <ExamForm key={e.id} profile={profile} exam={e} onDone={() => setEdit(null)} /> : <ExamCard key={e.id} exam={e} profile={profile} onEdit={() => setEdit(e.id)} onPractice={() => onPractice(e.id)} />)}
      {past.length > 0 && <h3 style={{ marginTop: 8 }}>Vorbei</h3>}
      {past.map((e) => edit === e.id ? <ExamForm key={e.id} profile={profile} exam={e} onDone={() => setEdit(null)} /> : <ExamCard key={e.id} exam={e} profile={profile} onEdit={() => setEdit(e.id)} />)}
    </div>
  );
}

function ExamCard({ exam: e, profile, onEdit, onPractice }: { exam: Exam; profile: Profile; onEdit: () => void; onPractice?: () => void }) {
  const s = useStore((x) => x);
  const r = readiness(s, profile.id, e);
  const d = daysUntil(e.date);
  const [grade, setGrade] = useState(e.grade);
  return (
    <section className="card grid" style={{ gap: 8 }}>
      <div className="row">
        <span className="chip" style={d >= 0 && d <= 3 ? { background: "var(--warn-bg)", color: "var(--warn)" } : undefined}>{fmtDate(e.date)} · {countdown(e.date)}</span>
        <span className="spacer" /><button className="btn sm ghost" onClick={onEdit}>Bearbeiten</button>
      </div>
      <div><b>{e.subject}</b> · {e.title}</div>
      {d >= 0 && r !== null && (
        <div className="grid" style={{ gap: 4 }}>
          <div className="goal" aria-label="Vorbereitung"><i style={{ width: `${Math.round(r * 100)}%` }} /></div>
          <span className="small muted">{Math.round(r * 100)} % sitzen schon sicher</span>
        </div>
      )}
      {d >= 0 && onPractice && <button className="btn primary" onClick={onPractice}>Jetzt üben</button>}
      <ExamBreakdown exam={e} profileId={profile.id} />
      {d < 0 && (
        <div className="row">
          <label className="small" htmlFor={`g-${e.id}`} style={{ fontWeight: 700 }}>Note:</label>
          <input id={`g-${e.id}`} type="text" value={grade} onChange={(x) => setGrade(x.target.value)} style={{ width: 80 }} placeholder="z. B. 2-" />
          {grade !== e.grade && <button className="btn sm" onClick={() => { upsert("exams", [{ ...e, grade: grade.trim() }]); toast("Note gespeichert"); }}>Speichern</button>}
        </div>
      )}
      {e.note && <div className="small muted">{e.note}</div>}
    </section>
  );
}

function ExamForm({ profile, exam, onDone }: { profile: Profile; exam?: Exam; onDone: () => void }) {
  const s = useStore((x) => x);
  const langs = langsOfProfile(s, profile.id);
  const subjects = [...(showGerman(profile) && !langs.some((l) => l.name === "Deutsch") ? ["Deutsch"] : []), ...langs.map((l) => l.name), ...(profile.subjects.includes("math") ? ["Mathe"] : []),
    ...wisSubjectsFor(profile.grade), "Sonstiges"];
  const [subject, setSubject] = useState(exam?.subject ?? subjects[0] ?? "Mathe");
  const [title, setTitle] = useState(exam?.title ?? "");
  const [date, setDate] = useState(exam?.date ?? "");
  const [units, setUnits] = useState<string[]>(exam?.unit_ids ?? []);
  const [topics, setTopics] = useState<string[]>(exam?.topic_ids ?? []);
  const [lat, setLat] = useState<string[]>(exam?.lat_types ?? []);
  const [note, setNote] = useState(exam?.note ?? "");
  const lang = langs.find((l) => l.name === subject);
  const langUnits = lang ? s.data.units.filter((u) => u.profile_id === profile.id && u.language_id === lang.id).sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true })) : [];
  const myTopics = s.data.topics.filter((t) => t.profile_id === profile.id && t.subject === "Mathe").sort((a, b) => a.position - b.position);
  const chapters = [...new Set(myTopics.map((t) => t.chapter))];
  const isLatin = !!lang && (lang.short.toUpperCase() === "LA" || /latein/i.test(lang.name));
  const isEnglish = !!lang && (lang.short.toUpperCase() === "EN" || /englisch|english/i.test(lang.name));
  const toggle = (list: string[], set: (x: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (!title.trim() || !date) return toast("Bitte Titel und Datum angeben");
    upsert("exams", [{
      ...(exam ?? { id: newId(), grade: "" }), profile_id: profile.id, subject, title: title.trim(), date, note: note.trim(),
      unit_ids: lang ? units : [], topic_ids: subject === "Mathe" ? topics : [],
      lat_types: isLatin ? lat.filter((x) => !/^(en|de|fr|wi):/.test(x)) : isEnglish ? lat.filter((x) => x.startsWith("en:"))
        : subject === "Deutsch" ? lat.filter((x) => x.startsWith("de:")) : subject === "Mathe" ? lat.filter((x) => x.startsWith("fr:"))
        : WIS_SUBJECTS.includes(subject) ? lat.filter((x) => x.startsWith("wi:")) : [],
    } as Exam]);
    toast(exam ? "Gespeichert" : "Termin eingetragen");
    onDone();
  }

  return (
    <form className="card grid" onSubmit={save}>
      <h3>{exam ? "Termin bearbeiten" : "Neuer Termin"}</h3>
      <div className="fields">
        <label className="f">Fach<select value={subject} onChange={(e) => setSubject(e.target.value)}>{subjects.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="f">Was?<input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lang ? "z. B. Vokabeltest Unit 2" : "z. B. Klassenarbeit Brüche"} required /></label>
        <label className="f">Datum<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
      </div>
      {lang && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Lektionen kommen dran?</span>
          {langUnits.length ? <div className="typechips">{langUnits.map((u) => <button type="button" key={u.id} aria-pressed={units.includes(u.id)} onClick={() => toggle(units, setUnits, u.id)}>{u.name}</button>)}</div>
            : <span className="small muted">Für {lang.name} gibt es noch keine Lektionen.</span>}
        </div>
      )}
      {isLatin && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Grammatik kommt dran?</span>
          <div className="typechips">{LAT_TYPES.map((t) => <button type="button" key={t.id} aria-pressed={lat.includes(t.id)} onClick={() => toggle(lat, setLat, t.id)}>{t.name}</button>)}</div>
        </div>
      )}
      {subject === "Deutsch" && showGerman(profile) && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Grammatik kommt dran?</span>
          <div className="typechips">{DE_TYPES.map((t) => <button type="button" key={t.id} aria-pressed={lat.includes(`de:${t.id}`)} onClick={() => toggle(lat, setLat, `de:${t.id}`)}>{t.name}</button>)}</div>
          <button type="button" className="btn sm ghost" style={{ justifySelf: "start" }} onClick={() => setLat([...new Set([...lat, ...DE_TYPES.map((t) => `de:${t.id}`)])])}>alle auswählen</button>
        </div>
      )}
      {isEnglish && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Grammatik kommt dran?</span>
          <div className="typechips">{EN_TYPES.map((t) => <button type="button" key={t.id} aria-pressed={lat.includes(`en:${t.id}`)} onClick={() => toggle(lat, setLat, `en:${t.id}`)}>{t.name}</button>)}</div>
        </div>
      )}
      {WIS_SUBJECTS.includes(subject) && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Themen kommen dran?</span>
          <div className="typechips">{WIS_TOPICS.filter((t) => t.subject === subject && profile.grade >= t.grades[0] && profile.grade <= t.grades[1]).map((t) => <button type="button" key={t.id} aria-pressed={lat.includes(`wi:${t.id}`)} onClick={() => toggle(lat, setLat, `wi:${t.id}`)}>{t.name}</button>)}</div>
        </div>
      )}
      {subject === "Mathe" && profile.grade >= 5 && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Aufgaben kommen dran?</span>
          {FRAC_CHAPTERS.map((c) => {
            const ts = FRAC_TYPES.filter((t) => t.chapter === c.id);
            const all = ts.every((t) => lat.includes(`fr:${t.id}`));
            return (
              <details key={c.id} open={ts.some((t) => lat.includes(`fr:${t.id}`)) || undefined}>
                <summary className="small" style={{ cursor: "pointer", fontWeight: 700 }}>{c.title}{ts.some((t) => lat.includes(`fr:${t.id}`)) ? ` (${ts.filter((t) => lat.includes(`fr:${t.id}`)).length} gewählt)` : ""}</summary>
                <div className="typechips" style={{ marginTop: 6 }}>
                  <button type="button" aria-pressed={all} onClick={() => setLat(all ? lat.filter((x) => !ts.some((t) => x === `fr:${t.id}`)) : [...new Set([...lat, ...ts.map((t) => `fr:${t.id}`)])])}>alle</button>
                  {ts.map((t) => <button type="button" key={t.id} aria-pressed={lat.includes(`fr:${t.id}`)} onClick={() => toggle(lat, setLat, `fr:${t.id}`)}>{t.name}</button>)}
                </div>
              </details>
            );
          })}
        </div>
      )}
      {subject === "Mathe" && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Kapitel kommen dran? (für Themen ohne Aufgaben in der App, z. B. Winkel)</span>
          {!myTopics.length && <span className="small muted">Übernimm zuerst die Buchkapitel unter Mathe → „Kapitel im Buch“.</span>}
          {chapters.map((c) => {
            const ts = myTopics.filter((t) => t.chapter === c);
            const all = ts.every((t) => topics.includes(t.id));
            return (
              <details key={c} open={ts.some((t) => topics.includes(t.id)) || undefined}>
                <summary className="small" style={{ cursor: "pointer", fontWeight: 700 }}>{c}{ts.some((t) => topics.includes(t.id)) ? ` (${ts.filter((t) => topics.includes(t.id)).length} gewählt)` : ""}</summary>
                <div className="typechips" style={{ marginTop: 6 }}>
                  <button type="button" aria-pressed={all} onClick={() => setTopics(all ? topics.filter((id) => !ts.some((t) => t.id === id)) : [...new Set([...topics, ...ts.map((t) => t.id)])])}>ganzes Kapitel</button>
                  {ts.map((t) => <button type="button" key={t.id} aria-pressed={topics.includes(t.id)} onClick={() => toggle(topics, setTopics, t.id)}>{t.name}</button>)}
                </div>
              </details>
            );
          })}
        </div>
      )}
      <label className="f">Notiz (freiwillig)<input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. auch Grammatik S. 34" /></label>
      <div className="row">
        {exam && <Confirm label="Termin löschen" onConfirm={async () => { if (await ensureParent()) { remove("exams", [exam]); toast("Gelöscht"); onDone(); } }} />}
        <span className="spacer" />
        <button type="button" className="btn ghost" onClick={onDone}>Abbrechen</button>
        <button className="btn primary">Speichern</button>
      </div>
    </form>
  );
}

const LEVEL_COLORS = ["var(--line)", "var(--bad)", "var(--warn)", "var(--good)"];
const markedQ = (q: string) => q.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <mark key={i} className="hl">{x}</mark> : x));

/** „Wo hakt es?“: Themen der Arbeit nach Stand sortiert, schwierige Wörter, letzte Probetests. */
export function ExamBreakdown({ exam, profileId, open: initial = false }: { exam: Exam; profileId: string; open?: boolean }) {
  const s = useStore((x) => x);
  const [open, setOpen] = useState(initial);
  const [showErr, setShowErr] = useState(false);
  const b = examBreakdown(s, profileId, exam);
  if (!b.parts.length && !b.tests.length) return null;
  const lastProbe = b.tests.find((t) => t.probe);
  const errors = lastProbe ? lastProbe.items.filter((x) => !x.ok) : [];
  return (
    <div className="grid" style={{ gap: 6 }}>
      <button className="btn sm ghost" style={{ justifySelf: "start" }} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Auswertung ausblenden" : "Wo hakt es? Auswertung ansehen"}</button>
      {open && <>
        {b.parts.map((x) => (
          <div key={x.label} className="row" style={{ gap: 8, flexWrap: "nowrap", alignItems: "flex-start" }}>
            <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 99, background: LEVEL_COLORS[x.level], flex: "none", marginTop: 4 }} />
            <span className="small" style={{ flex: 1, minWidth: 0 }}>{x.label}</span>
            <span className="small muted" style={{ whiteSpace: "nowrap", textAlign: "right" }}>
              <b style={{ color: x.level === 1 ? "var(--bad)" : x.level === 3 ? "var(--good)" : undefined }}>{LEVEL_NAMES[x.level]}</b>
              {x.right + x.wrong > 0 && <span style={{ display: "block" }}>{x.right} von {x.right + x.wrong} richtig ({Math.round((x.right / (x.right + x.wrong)) * 100)} %)</span>}
            </span>
          </div>
        ))}
        {b.hardQuestions.length > 0 && (
          <div className="small grid" style={{ gap: 2 }}>
            <b>Schwierige Fragen:</b>
            {b.hardQuestions.map((h) => <span key={h.q}>{h.q} → <i>{h.a}</i> ({h.wrong}× falsch)</span>)}
          </div>
        )}
        {b.hardWords.length > 0 && <div className="small"><b>Schwierige Wörter:</b> {b.hardWords.map((w) => `${w.term} (${w.translation})`).join(", ")}</div>}
        {b.tests.length > 0 && (
          <div className="small grid" style={{ gap: 2 }}>
            <b>Letzte Runden zu dieser Arbeit:</b>
            {b.tests.map((t) => (
              <span key={t.at}>{new Date(t.at).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" })} · {t.probe ? "Probetest" : "Übung"}: {t.right} von {t.total} richtig{t.probe ? ` · etwa Note ${gradeEstimate(t.right / t.total)}` : ""}</span>
            ))}
          </div>
        )}
        {errors.length > 0 && <>
          <button className="btn sm ghost" style={{ justifySelf: "start" }} onClick={() => setShowErr(!showErr)}>{showErr ? "Fehler ausblenden" : `Fehler im letzten Probetest ansehen (${errors.length})`}</button>
          {showErr && <div className="grid" style={{ gap: 6 }}>{errors.map((x, i) => (
            <div key={i} className="small" style={{ padding: 8, borderRadius: 10, background: "var(--surface-2)" }}>
              <div>{markedQ(x.q)}</div>
              <div><span style={{ color: "var(--bad)" }}>{x.g || "(keine Antwort)"}</span> → richtig: <b>{x.a}</b></div>
            </div>
          ))}</div>}
        </>}
        <span className="small muted">Grün = sitzt, gelb = wackelt, rot = hakt noch, grau = noch nicht geübt. „Jetzt üben“ nimmt die schwachen Themen öfter dran.</span>
      </>}
    </div>
  );
}
