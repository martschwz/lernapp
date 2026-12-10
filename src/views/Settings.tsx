import { useEffect, useState } from "react";
import { discardFailed, duplicateLanguages, retryFailed, getState, mergeDuplicateLanguages, mergeLanguage, newId, remove, upsert, useStore, type Language, type Profile } from "../lib/store";
import { supabase } from "../lib/supabase";
import { dayKey, streak } from "../lib/srs";
import { TTS_OPTIONS } from "../lib/speech";
import { Confirm, Seg, Tag, toast } from "../components/ui";
import { ProfileForm } from "./Profiles";
import { ensureParent, isParentUnlocked, parentPinHash, setParentPin, unlockParent } from "../lib/pin";
import { PinSetup } from "../components/PinModal";
import { MOODS, STATUS } from "./Tracker";
import { fracLabel } from "./Fractions";
import { plain } from "../lib/fractions";
import { latTypeById } from "../lib/latin";
import { enTypeById } from "../lib/english";
import { deTypeById } from "../lib/german";
import { wisCardById } from "../lib/knowledge";
import { daysUntil, readiness } from "../lib/exams";
import { countdown, ExamBreakdown, fmtDate } from "./Exams";
import { mediaSettings, mediaStatus, withRedeemed } from "../lib/media";
import { NumberField } from "../components/ui";

type Tab = "family" | "profiles" | "languages" | "account";

export function Settings() {
  const [tab, setTab] = useState<Tab>("family");
  const schemaOutdated = useStore((s) => s.schemaOutdated);
  const missingFiles = useStore((s) => s.missingFiles);
  const hasPin = useStore(() => !!parentPinHash());
  const [unlocked, setUnlocked] = useState(isParentUnlocked());

  useEffect(() => {
    if (!unlocked && hasPin) ensureParent().then(setUnlocked);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!schemaOutdated && !hasPin) {
    return (
      <section className="card grid narrow">
        <h2>Eltern-PIN festlegen</h2>
        <p className="muted" style={{ margin: 0 }}>Mit der Eltern-PIN schützt du diesen Bereich: Profile, Sprachen, Abmelden sowie das Löschen von Lektionen. Die Kinder lernen ganz normal weiter.</p>
        <PinSetup title="Neue Eltern-PIN" onDone={async (pin) => { await setParentPin(pin); unlockParent(); setUnlocked(true); toast("Eltern-PIN gespeichert"); }} />
      </section>
    );
  }
  if (hasPin && !unlocked) {
    return (
      <section className="card grid narrow" style={{ justifyItems: "center", textAlign: "center" }}>
        <h2>🔒 Elternbereich</h2>
        <p className="muted" style={{ margin: 0 }}>Dieser Bereich ist mit der Eltern-PIN geschützt.</p>
        <button className="btn primary" onClick={() => ensureParent().then(setUnlocked)}>PIN eingeben</button>
      </section>
    );
  }
  return (
    <div className="grid narrow">
      {missingFiles.length > 0 && (
        <div className="notice err">
          Es fehlt noch ein Datenbank-Update: Öffne in Supabase den SQL Editor, füge nacheinander den Inhalt von
          {" "}{missingFiles.map((f, i) => <span key={f}>{i ? " und " : ""}<code>supabase/migrations/{f}</code></span>)} ein und klicke jeweils auf „Run“. Danach die App neu laden.
        </div>
      )}
      <Seg value={tab} options={[["family", "Übersicht"], ["profiles", "Profile"], ["languages", "Sprachen"], ["account", "Konto"]]} onChange={setTab} />
      {tab === "family" && <Family />}
      {tab === "profiles" && <ProfilesAdmin />}
      {tab === "languages" && <Languages />}
      {tab === "account" && <Account />}
    </div>
  );
}

function Family() {
  const s = useStore((x) => x);
  const [range, setRange] = useState<"7" | "28">("7");
  return (
    <>
      <Seg value={range} options={[["7", "Letzte 7 Tage"], ["28", "Letzte 4 Wochen"]]} onChange={setRange} />
      {s.data.profiles.map((p) => <ChildReport key={p.id} profile={p} days={Number(range)} />)}
    </>
  );
}

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const fmtMin = (sec: number) => { if (sec > 0 && sec < 60) return "< 1 min"; const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

/** Medienzeit-Konto: Guthaben ansehen und eingelöste Zeit abziehen. */
function MediaRedeem({ profile }: { profile: Profile }) {
  const s = useStore((x) => x);
  const p = s.data.profiles.find((x) => x.id === profile.id) ?? profile;
  const m = mediaSettings(p);
  const r = mediaStatus(s, p);
  const [n, setN] = useState(15);
  if (!m.on) return null;
  const label = m.label || "Medienzeit";
  function redeem(min: number) {
    const cur = getState().data.profiles.find((x) => x.id === p.id) ?? p;
    upsert("profiles", [{ ...cur, today: { ...(cur.today ?? {}), media: withRedeemed(mediaSettings(cur), min) } }]);
    toast(`${min} min ${label} eingelöst. Jetzt in Family Link freigeben.`);
  }
  const recent = [...m.log].reverse().slice(0, 5);
  return (
    <div className="grid" style={{ gap: 8, padding: 12, borderRadius: 14, background: "var(--surface-2)" }}>
      <div className="row"><b style={{ flex: 1 }}>{label}-Guthaben</b><span style={{ fontWeight: 800, fontSize: "1.3rem" }}>{r.balance} min</span></div>
      <span className="small muted">Heute {Math.round(r.learnedToday)} min gelernt, {r.earnedToday} min verdient{r.redeemedToday ? `, ${r.redeemedToday} min eingelöst` : ""}.{m.bank ? "" : " Nicht eingelöste Zeit verfällt am Abend."}</span>
      {r.balance > 0 && (
        <div className="row">
          <NumberField label="Minuten einlösen" value={Math.min(n, r.balance)} min={1} max={r.balance} onChange={setN} style={{ maxWidth: 160 }} />
          <button className="btn primary" onClick={() => redeem(Math.min(n, r.balance))}>Einlösen</button>
          <button className="btn" onClick={() => redeem(r.balance)}>Alles ({r.balance} min)</button>
        </div>
      )}
      {recent.length > 0 && <button className="btn sm ghost" style={{ justifySelf: "start" }} onClick={() => {
        const cur = getState().data.profiles.find((x) => x.id === p.id) ?? p; const cm = mediaSettings(cur);
        upsert("profiles", [{ ...cur, today: { ...(cur.today ?? {}), media: { ...cm, log: cm.log.slice(0, -1) } } }]); toast("Letztes Einlösen zurückgenommen");
      }}>Letztes Einlösen zurücknehmen</button>}
      {recent.length > 0 && <span className="small muted">Zuletzt eingelöst: {recent.map(([d, x]) => `${new Date(`${d}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })} ${x} min`).join(" · ")}</span>}
    </div>
  );
}

function ChildReport({ profile: p, days: n }: { profile: Profile; days: number }) {
  const s = useStore((x) => x);
  const [showAll, setShowAll] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - (n - 1));
  const acts = s.data.activity.filter((a) => a.profile_id === p.id);
  const log = s.data.learn_log.filter((e) => e.profile_id === p.id).sort((a, b) => b.started_at.localeCompare(a.started_at));
  const inRange = log.filter((e) => new Date(e.started_at) >= since);
  const seconds = inRange.reduce((x, e) => x + e.seconds, 0);
  const answered = inRange.reduce((x, e) => x + e.right_count + e.wrong_count, 0);
  const right = inRange.reduce((x, e) => x + e.right_count, 0);
  // Ohne Lernprotokoll (altes Datenbank-Update) auf die Tagesstatistik zurückfallen
  const actIn = acts.filter((a) => new Date(a.day) >= since);
  const answers = log.length ? answered : actIn.reduce((x, a) => x + a.answers, 0);
  const correct = log.length ? right : actIn.reduce((x, a) => x + a.correct, 0);

  const dayList = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
  const perDay = dayList.map((d) => {
    const k = dayKey(d);
    return log.length
      ? Math.round(log.filter((e) => dayKey(new Date(e.started_at)) === k).reduce((x, e) => x + e.seconds, 0) / 60)
      : acts.find((a) => a.day === k)?.answers ?? 0;
  });
  const maxDay = Math.max(1, ...perDay);
  const bySubject = [...inRange.reduce((m, e) => m.set(e.subject, (m.get(e.subject) ?? 0) + e.seconds), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const maxSub = Math.max(1, ...bySubject.map(([, v]) => v));
  const prog = s.data.progress.filter((x) => x.profile_id === p.id);
  const weak = [...prog].filter((x) => x.wrong_count >= 2).sort((a, b) => b.wrong_count - a.wrong_count).slice(0, 6);
  const topics = s.data.topics.filter((t) => t.profile_id === p.id).sort((a, b) => a.position - b.position);
  const exams = s.data.exams.filter((e) => e.profile_id === p.id && daysUntil(e.date) > -120).sort((a, b) => b.date.localeCompare(a.date));
  const chapters = [...new Set(topics.map((t) => t.chapter))];
  const current = topics.filter((t) => t.status === 1);
  const st = streak(new Set(acts.filter((a) => a.answers > 0).map((a) => a.day).concat(log.map((e) => dayKey(new Date(e.started_at))))));

  return (
    <section className="card grid">
      <div className="row"><span className="avatar">{p.avatar}</span><h3>{p.name}</h3><span className="spacer" />
        <span className="chip">{st === 1 ? "1 Tag" : `${st} Tage`} am Stück</span></div>

      <MediaRedeem profile={p} />

      <div className="stats">
        {log.length > 0 && <div className="stat"><b>{fmtMin(seconds)}</b><span>Lernzeit</span></div>}
        {log.length > 0 && <div className="stat"><b>{inRange.length}</b><span>Runden & Einträge</span></div>}
        <div className="stat"><b>{answers}</b><span>Aufgaben</span></div>
        <div className="stat"><b>{answers ? Math.round((correct / answers) * 100) : 0} %</b><span>richtig</span></div>
      </div>

      <div className="grid" style={{ gap: 4 }}>
        <span className="small muted" style={{ fontWeight: 700 }}>{log.length ? "Minuten pro Tag" : "Abfragen pro Tag"} (letzte 7 Tage)</span>
        <div className="bars7">
          {perDay.map((v, i) => {
            const k = dayKey(dayList[i]);
            return (
              <button key={i} type="button" className={`barbtn${day === k ? " on" : ""}`} disabled={!log.length}
                aria-pressed={day === k} aria-label={`${WD[dayList[i].getDay()]}: ${v}`} onClick={() => { setDay(day === k ? null : k); setShowAll(true); }}>
                <span className="small" style={{ fontSize: ".7rem" }}>{v}</span><i style={{ height: `${(v / maxDay) * 70}%` }} /><span>{WD[dayList[i].getDay()]}</span>
              </button>
            );
          })}
        </div>
        {log.length > 0 && <span className="small muted">Tipp: Tag antippen, um nur diesen Tag im Lernprotokoll zu sehen.</span>}
      </div>

      {bySubject.length > 0 && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Lernzeit nach Fach</span>
          {bySubject.map(([sub, sec]) => (
            <div key={sub} className="row" style={{ flexWrap: "nowrap" }}>
              <span className="small" style={{ width: 90, flexShrink: 0 }}>{sub}</span>
              <span style={{ flex: 1, height: 10, borderRadius: 99, background: "var(--surface-2)", overflow: "hidden" }}>
                <i style={{ display: "block", height: "100%", width: `${(sec / maxSub) * 100}%`, background: "var(--accent)" }} />
              </span>
              <span className="small" style={{ width: 70, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fmtMin(sec)}</span>
            </div>
          ))}
        </div>
      )}

      {chapters.length > 0 && (
        <div className="grid" style={{ gap: 4 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Mathe-Kapitel</span>
          {chapters.map((c) => {
            const ts = topics.filter((t) => t.chapter === c);
            return (
              <div key={c} className="row small" style={{ flexWrap: "nowrap" }}>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c}</span>
                <span aria-label={`${ts.filter((t) => t.status === 2).length} von ${ts.length} sitzen`} style={{ display: "inline-flex", gap: 2 }}>
                  {ts.map((t) => <i key={t.id} title={`${t.name}: ${STATUS[t.status].label}`} style={{ width: 10, height: 10, borderRadius: 2, background: STATUS[t.status].ink, opacity: t.status ? 1 : 0.25 }} />)}
                </span>
              </div>
            );
          })}
          {current.length > 0 && <span className="small">Wird gerade geübt: {current.map((t) => t.name.replace(/^\d+ /, "")).join(", ")}</span>}
        </div>
      )}

      {weak.length > 0 && <div className="small">Fällt schwer: {weak.map((w) => label(w.item_key)).join(", ")}</div>}

      {exams.length > 0 && (
        <div className="grid" style={{ gap: 4 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Klassenarbeiten & Tests</span>
          <div className="logrows">
            {exams.map((e) => {
              const d = daysUntil(e.date);
              const r = readiness(s, p.id, e);
              // Lernzeit für dieses Fach in den 14 Tagen vor der Arbeit
              const end = new Date(e.date + "T00:00:00"), start = new Date(end); start.setDate(start.getDate() - 14);
              const sec = log.filter((x) => x.subject === e.subject && new Date(x.started_at) >= start && new Date(x.started_at) < end).reduce((a, x) => a + x.seconds, 0);
              return (
                <div key={e.id} className="grid" style={{ gap: 4 }}><div className="loghead" style={{ cursor: "default" }}>
                  <span className="small" style={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}</span>
                  <span className="small" style={{ flex: 1, minWidth: 0 }}><b>{e.subject}</b> · {e.title}</span>
                  <span className="small" style={{ whiteSpace: "nowrap" }}>{d >= 0 ? `${countdown(e.date)}${r !== null ? ` · ${Math.round(r * 100)} % sicher` : ""}` : `${fmtMin(sec)} gelernt`}</span>
                  <span className="small" style={{ whiteSpace: "nowrap", fontWeight: 800 }}>{d < 0 ? (e.grade ? `Note ${e.grade}` : "Note fehlt") : ""}</span>
                </div>
                {d >= -7 && <div style={{ paddingLeft: 8 }}><ExamBreakdown exam={e} profileId={p.id} /></div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {log.length > 0 && (() => {
        const shown = (day ? log.filter((e) => dayKey(new Date(e.started_at)) === day) : log).slice(0, showAll || day ? 200 : 8);
        return (
          <div className="grid" style={{ gap: 4 }}>
            <div className="row">
              <span className="small muted" style={{ fontWeight: 700 }}>Lernprotokoll{day ? ` vom ${new Date(day).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "numeric" })}` : ""}</span>
              {day && <button className="btn sm ghost" onClick={() => setDay(null)}>alle Tage</button>}
            </div>
            {!shown.length && <span className="small muted">An diesem Tag wurde nichts eingetragen.</span>}
            <div className="logrows">
              {shown.map((e) => {
                const items = e.items ?? [];
                const isOpen = open === e.id;
                return (
                  <div key={e.id} className="logrow">
                    <button type="button" className="loghead" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen} disabled={!items.length && !e.note}>
                      <span className="small" style={{ whiteSpace: "nowrap" }}>{WD[new Date(e.started_at).getDay()]} {new Date(e.started_at).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })} · {new Date(e.started_at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
                      <span className="small" style={{ flex: 1, minWidth: 0 }}><b>{e.subject}</b> · {e.topic}{e.kind === "heft" ? " (Heft)" : ""}</span>
                      <span className="small" style={{ whiteSpace: "nowrap" }}>{fmtMin(e.seconds)}</span>
                      <span className="small" style={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                        {e.right_count + e.wrong_count > 0 ? `${e.right_count}/${e.right_count + e.wrong_count}` : ""}
                        {e.mood ? ` ${MOODS.find(([k]) => k === e.mood)?.[1].split(" ")[0] ?? ""}` : ""}
                      </span>
                      {(items.length > 0 || e.note) && <span aria-hidden="true" className="small muted">{isOpen ? "▲" : "▼"}</span>}
                    </button>
                    {isOpen && (
                      <div className="logitems">
                        {e.note && <div className="small muted">{e.note}</div>}
                        {items.map((it, k) => (
                          <div key={k} className={`logitem ${it.ok ? "ok" : "no"}`}>
                            <span aria-label={it.ok ? "richtig" : "falsch"}>{it.ok ? "✓" : "✗"}</span>
                            <span style={{ minWidth: 0 }}>
                              <b>{plain(it.q)}</b> → {plain(it.a)}
                              {!it.ok && <span className="muted"> · Antwort: {it.g ? plain(it.g) : "keine"}</span>}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {!day && log.length > 8 && <div><button className="btn sm ghost" onClick={() => setShowAll(!showAll)}>{showAll ? "Weniger anzeigen" : `Alle ${log.length} anzeigen`}</button></div>}
            {log.some((e) => e.kind === "app") && !log.some((e) => (e.items ?? []).length) && (
              <span className="small muted">Welche Aufgaben genau abgefragt wurden, erscheint bei allen neuen Runden (ab dem Datenbank-Update 0004).</span>
            )}
          </div>
        );
      })()}
    </section>
  );
}
function label(key: string): string {
  const [t, a, b] = key.split(":");
  if (t === "card") { const c = getState().data.cards.find((x) => x.id === a); return c ? c.term : "?"; }
  if (t === "mul") return `${b}·${a}`;
  if (t === "div") return `${Number(a) * Number(b)}:${a}`;
  if (t === "big") return `${a}·${b}`;
  if (t === "sq") return `${a}²`;
  if (t === "irr") return a;
  if (t === "frac") return fracLabel(key);
  if (t === "lat") return `Latein: ${latTypeById(a)?.name ?? a}`;
  if (t === "eng") return `Englisch: ${enTypeById(a)?.name ?? a}`;
  if (t === "deu") return `Deutsch: ${deTypeById(a)?.name ?? a}`;
  if (t === "wis") { const c = wisCardById(a)?.card; return c ? (c.fig ? `Bio: ${c.a} (Abbildung)` : `Bio: ${c.q}`) : key; }
  return key;
}

function ProfilesAdmin() {
  const profiles = useStore((s) => s.data.profiles);
  const [edit, setEdit] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  return (
    <>
      {profiles.map((p: Profile) => edit === p.id
        ? <ProfileForm key={p.id} profile={p} onSaved={() => setEdit(null)} onCancel={() => setEdit(null)} />
        : (
          <section className="card row" key={p.id}>
            <span className="avatar">{p.avatar}</span><b>{p.name}</b><span className="small muted">{p.grade ? `Klasse ${p.grade}` : "Erwachsen"}</span>
            <span className="spacer" /><button className="btn sm" onClick={() => setEdit(p.id)}>Bearbeiten</button>
          </section>
        ))}
      {adding ? <ProfileForm onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} /> : <div><button className="btn" onClick={() => setAdding(true)}>+ Profil hinzufügen</button></div>}
    </>
  );
}

function Languages() {
  const langs = useStore((s) => s.data.languages);
  useStore((s) => s.data.units);
  const dups = duplicateLanguages();
  const [edit, setEdit] = useState<string | null>(null);
  const blank: Language = { id: "", name: "", short: "", tts: null, chars: "", info_label: "Hinweis", lenient: false, color: "#5b6782", default_dir: "de" };
  return (
    <>
      <p className="small muted" style={{ margin: 0 }}>Sprachen gelten für die ganze Familie. Sonderzeichen erscheinen beim Eintippen als Tasten.</p>
      {dups.length > 0 && (
        <div className="notice row">
          <span>Doppelt vorhanden: {dups.map((g) => `${g[0].name} (${g.length}×)`).join(", ")}. Beim Zusammenführen bleiben alle Lektionen, Vokabeln und der Lernstand erhalten.</span>
          <button className="btn sm primary" onClick={() => toast(`${mergeDuplicateLanguages()} doppelte Sprachen zusammengeführt`)}>Zusammenführen</button>
        </div>
      )}
      {[...langs].sort((a, b) => a.name.localeCompare(b.name, "de")).map((l) => edit === l.id
        ? <LangForm key={l.id} lang={l} onDone={() => setEdit(null)} />
        : (
          <section className="card row" key={l.id}>
            <Tag short={l.short} color={l.color} /><b>{l.name}</b>
            <span className="small muted">{l.tts ? "mit Stimme" : "ohne Stimme"}{l.chars ? ` · ${l.chars}` : ""}</span>
            <span className="spacer" /><button className="btn sm" onClick={() => setEdit(l.id)}>Bearbeiten</button>
          </section>
        ))}
      {edit === "new" ? <LangForm lang={blank} onDone={() => setEdit(null)} /> : <div><button className="btn" onClick={() => setEdit("new")}>+ Sprache hinzufügen</button></div>}
    </>
  );
}

function LangForm({ lang, onDone }: { lang: Language; onDone: () => void }) {
  const [v, setV] = useState<Language>(lang);
  const f = <K extends keyof Language>(k: K, val: Language[K]) => setV({ ...v, [k]: val });
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!v.name.trim()) return;
    upsert("languages", [{ ...v, id: v.id || newId(), name: v.name.trim(), short: (v.short.trim() || v.name.slice(0, 2)).toUpperCase().slice(0, 3), tts: v.tts || null }]);
    toast("Gespeichert");
    onDone();
  }
  const used = useStore((s) => s.data.units.filter((u) => u.language_id === lang.id).length);
  const others = useStore((s) => s.data.languages).filter((o) => o.id !== lang.id);
  const [mergeTo, setMergeTo] = useState("");
  return (
    <form className="card grid" onSubmit={save}>
      <div className="fields">
        <label className="f">Name<input type="text" value={v.name} onChange={(e) => f("name", e.target.value)} required /></label>
        <label className="f">Kürzel<input type="text" value={v.short} maxLength={3} onChange={(e) => f("short", e.target.value)} /></label>
        <label className="f">Farbe<input type="color" value={v.color} onChange={(e) => f("color", e.target.value)} style={{ height: 44, width: "100%" }} /></label>
        <label className="f">Vorlesen<select value={v.tts ?? ""} onChange={(e) => f("tts", e.target.value || null)}>{TTS_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}</select></label>
        <label className="f">Sonderzeichen-Tasten<input type="text" value={v.chars} onChange={(e) => f("chars", e.target.value.replace(/\s/g, ""))} placeholder="z. B. ąćęłńóśźż" /></label>
        <label className="f">Name der Zusatzspalte<input type="text" value={v.info_label} onChange={(e) => f("info_label", e.target.value)} /></label>
        <label className="f">Empfohlene Richtung<select value={v.default_dir} onChange={(e) => f("default_dir", e.target.value as "de" | "fs")}><option value="de">Deutsch → {v.name || "Fremdsprache"}</option><option value="fs">{v.name || "Fremdsprache"} → Deutsch</option></select></label>
      </div>
      <label className="row small"><input type="checkbox" checked={v.lenient} onChange={(e) => f("lenient", e.target.checked)} /> Großzügige Prüfung der Schreibweise (z. B. für Sprachen ohne feste Rechtschreibung)</label>
      {lang.id && others.length > 0 && (
        <div className="row small">
          <span>Alle Lektionen verschieben nach</span>
          <select value={mergeTo} onChange={(e) => setMergeTo(e.target.value)} style={{ width: "auto" }} aria-label="Ziel-Sprache">
            <option value="">– Sprache wählen –</option>
            {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          {mergeTo && <Confirm label="und diese Sprache löschen" confirmLabel="Ja, verschieben" onConfirm={() => { mergeLanguage(lang, others.find((o) => o.id === mergeTo)!); toast("Lektionen verschoben"); onDone(); }} />}
        </div>
      )}
      <div className="row">
        {lang.id && <Confirm label="Sprache löschen" confirmLabel={used ? `Mit ${used} Lektionen löschen` : "Ja, löschen"} onConfirm={() => { remove("languages", [lang]); onDone(); }} />}
        <span className="spacer" /><button type="button" className="btn ghost" onClick={onDone}>Abbrechen</button><button className="btn primary">Speichern</button>
      </div>
    </form>
  );
}

function Account() {
  const email = useStore((s) => s.session?.user.email);
  const pending = useStore((s) => s.pending);
  const failed = useStore((s) => s.failed);
  const [pw, setPw] = useState("");
  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    toast(error ? "Das Passwort konnte nicht geändert werden (mindestens 6 Zeichen)." : "Passwort geändert");
    if (!error) setPw("");
  }
  return (
    <section className="card grid">
      <div>Angemeldet als <b>{email}</b></div>
      {pending > 0 && <div className="notice">{pending === 1 ? "1 Änderung wartet" : `${pending} Änderungen warten`} noch auf Internet und {pending === 1 ? "wird" : "werden"} automatisch übertragen.</div>}
      {failed.length > 0 && (
        <div className="notice err grid" style={{ gap: 6 }}>
          <b>{failed.length === 1 ? "1 Änderung" : `${failed.length} Änderungen`} konnte die Datenbank nicht speichern.</b>
          <span className="small">Grund: {[...new Set(failed.map((f) => f.reason))].join("; ")}. Betroffen: {[...new Set(failed.map((f) => TABLE_NAMES[f.t] ?? f.t))].join(", ")}.</span>
          <span className="small">Wenn ein Datenbank-Update gefehlt hat: erst das Update ausführen, dann „Erneut versuchen“.</span>
          <div className="row">
            <button className="btn sm" onClick={() => { retryFailed(); toast("Wird erneut versucht"); }}>Erneut versuchen</button>
            <Confirm label="Verwerfen" confirmLabel="Ja, verwerfen" onConfirm={() => { discardFailed(); toast("Verworfen"); }} />
          </div>
        </div>
      )}
      <form className="row" onSubmit={changePw}>
        <input type="password" placeholder="Neues Passwort" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} style={{ maxWidth: 260 }} aria-label="Neues Passwort" autoComplete="new-password" />
        <button className="btn" disabled={pw.length < 6}>Passwort ändern</button>
      </form>
      <ParentPinChange />
      <div><button className="btn" onClick={() => supabase.auth.signOut()} disabled={pending > 0} title={pending ? "Erst abmelden, wenn alles übertragen ist" : ""}>Abmelden</button></div>
    </section>
  );
}

function ParentPinChange() {
  const schemaOutdated = useStore((s) => s.schemaOutdated);
  const [open, setOpen] = useState(false);
  if (schemaOutdated) return null;
  if (!open) return <div><button className="btn" onClick={() => setOpen(true)}>Eltern-PIN ändern</button></div>;
  return <PinSetup title="Neue Eltern-PIN" onCancel={() => setOpen(false)} onDone={async (pin) => { await setParentPin(pin); setOpen(false); toast("Eltern-PIN geändert"); }} />;
}

const TABLE_NAMES: Record<string, string> = {
  profiles: "Profile", languages: "Sprachen", units: "Lektionen", cards: "Vokabeln", progress: "Lernstand",
  activity: "Tagesstatistik", family_settings: "Eltern-PIN", learn_log: "Lernprotokoll", topics: "Buch-Kapitel",
};
