import { useState } from "react";
import { getState, newId, remove, setActiveProfile, upsert, useStore, type Profile } from "../lib/store";
import { MEDIA_DEFAULT } from "../lib/media";
import { dayKey } from "../lib/srs";
import { ensureParent, ensureProfilePin, hashPin } from "../lib/pin";
import { todayAmounts } from "../lib/today";
import type { TodaySettings } from "../lib/types";
import { PinSetup } from "../components/PinModal";
import { Confirm, toast, NumberField, Seg } from "../components/ui";

export const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐙", "🦄", "🐬", "🦉", "🐢", "🚀", "⚽", "🌻", "🎸", "🐱", "🐶"];
export const GRADES: [number, string][] = [[0, "Erwachsen"], ...Array.from({ length: 13 }, (_, i) => [i + 1, `Klasse ${i + 1}`] as [number, string])];

export function ProfilePicker({ onPicked }: { onPicked?: () => void }) {
  const profiles = useStore((s) => s.data.profiles);
  const [adding, setAdding] = useState(profiles.length === 0);
  const sorted = [...profiles].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""));
  return (
    <div className="grid narrow">
      <h2 style={{ textAlign: "center" }}>{profiles.length ? "Wer lernt jetzt?" : "Willkommen! Lege das erste Profil an."}</h2>
      {profiles.length > 0 && (
        <div className="pick">
          {sorted.map((p) => (
            <button key={p.id} onClick={async () => { if (await ensureProfilePin(p.name, p.pin_hash)) { setActiveProfile(p.id); onPicked?.(); } }}>
              <span className="avatar">{p.avatar}</span>{p.name}{p.pin_hash ? " 🔒" : ""}
              <span className="small muted">{p.grade ? `Klasse ${p.grade}` : "Erwachsen"}</span>
            </button>
          ))}
        </div>
      )}
      {adding ? <ProfileForm onSaved={(p) => { setAdding(false); if (!profiles.length) setActiveProfile(p.id); }} onCancel={profiles.length ? () => setAdding(false) : undefined} />
        : <div className="row" style={{ justifyContent: "center" }}><button className="btn" onClick={async () => { if (await ensureParent()) setAdding(true); }}>+ Profil hinzufügen</button></div>}
    </div>
  );
}

export function ProfileForm({ profile, onSaved, onCancel }: { profile?: Profile; onSaved?: (p: Profile) => void; onCancel?: () => void }) {
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? AVATARS[0]);
  const [grade, setGrade] = useState(profile?.grade ?? 6);
  const [goal, setGoal] = useState(profile?.daily_goal ?? 20);
  const [subjects, setSubjects] = useState<string[]>(profile?.subjects ?? ["lang", "math"]);
  const schemaOutdated = useStore((st) => st.schemaOutdated);
  const todayMissing = useStore((st) => st.missingFiles.includes("0005_heute_einstellungen.sql"));
  const base = todayAmounts({ ...(profile ?? { grade: 6 }), grade, today: profile?.today } as Profile);
  const [amounts, setAmounts] = useState<TodaySettings>(profile?.today ?? {});
  const amt = (k: "vocab" | "verbs" | "math" | "grammar") => amounts[k] ?? base[k];
  const allUnits = useStore((st) => st.data.units);
  const languages = useStore((st) => st.data.languages);
  const myUnits = profile ? allUnits.filter((u) => u.profile_id === profile.id) : [];
  const chosen = amounts.units ?? [];
  const media = { ...MEDIA_DEFAULT, ...(amounts.media ?? {}) };
  const setMedia = (x: Partial<typeof media>) => setAmounts({ ...amounts, media: { ...media, ...x } });
  const toggleUnit = (id: string) => setAmounts({ ...amounts, units: chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id] });
  const [pinHash, setPinHash] = useState<string | null | undefined>(profile?.pin_hash);
  const [settingPin, setSettingPin] = useState(false);
  const toggle = (s: string) => setSubjects((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const p: Profile = { ...(profile ?? { id: newId(), created_at: new Date().toISOString() }), name: name.trim(), avatar, grade, daily_goal: goal, subjects };
    // pin_hash nur mitschicken, wenn die Datenbank die Spalte schon kennt
    if (!schemaOutdated && pinHash !== undefined) p.pin_hash = pinHash;
    if (!todayMissing) {
      // Eingelöste Zeiten immer vom neuesten Stand nehmen (könnten inzwischen auf einem anderen Gerät dazugekommen sein)
      const latest = profile ? getState().data.profiles.find((x) => x.id === profile.id)?.today?.media : undefined;
      p.today = amounts.media
        ? { ...amounts, media: { ...amounts.media, log: latest?.log ?? amounts.media.log ?? [], since: amounts.media.since || (amounts.media.on ? dayKey() : "") } }
        : amounts;
    }
    upsert("profiles", [p]);
    toast(profile ? "Gespeichert" : `Profil „${p.name}“ angelegt`);
    onSaved?.(p);
  }
  return (
    <form className="card grid" onSubmit={save}>
      <h3>{profile ? `${profile.name} bearbeiten` : "Neues Profil"}</h3>
      <div className="fields">
        <label className="f">Name<input type="text" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="f">Klassenstufe
          <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>{GRADES.map(([g, l]) => <option key={g} value={g}>{l}</option>)}</select>
        </label>
        <NumberField label="Tagesziel (Abfragen)" value={goal} min={5} max={300} onChange={setGoal} />
      </div>
      <div className="grid" style={{ gap: 6 }}>
        <span className="small muted" style={{ fontWeight: 700 }}>Bild</span>
        <div className="emoji-pick">{AVATARS.map((a) => <button type="button" key={a} aria-pressed={a === avatar} onClick={() => setAvatar(a)}>{a}</button>)}</div>
      </div>
      <div className="row">
        <span className="small muted" style={{ fontWeight: 700 }}>Fächer:</span>
        <label className="row small"><input type="checkbox" checked={subjects.includes("lang")} onChange={() => toggle("lang")} /> Sprachen</label>
        <label className="row small"><input type="checkbox" checked={subjects.includes("math")} onChange={() => toggle("math")} /> Mathe</label>
      </div>
      <div className="grid" style={{ gap: 6 }}>
        <span className="small muted" style={{ fontWeight: 700 }}>„Heute lernen“: so viel pro Tag (0 = weglassen)</span>
        {todayMissing ? (
          <span className="small muted">Zum Einstellen fehlt noch das Datenbank-Update <code>0005_heute_einstellungen.sql</code>.</span>
        ) : (
          <div className="fields">
            {subjects.includes("lang") && <NumberField label="Vokabeln pro Sprache" value={amt("vocab")} min={0} max={50} onChange={(n) => setAmounts({ ...amounts, vocab: n })} />}
            {subjects.includes("lang") && (grade === 0 || grade >= 5) && <NumberField label="Unregelmäßige Verben" value={amt("verbs")} min={0} max={30} onChange={(n) => setAmounts({ ...amounts, verbs: n })} />}
            {subjects.includes("lang") && <NumberField label="Grammatik (je Sprache)" value={amt("grammar")} min={0} max={30} onChange={(n) => setAmounts({ ...amounts, grammar: n })} />}
            {subjects.includes("math") && <NumberField label="Mathe-Aufgaben" value={amt("math")} min={0} max={30} onChange={(n) => setAmounts({ ...amounts, math: n })} />}
          </div>
        )}
      </div>
      {!todayMissing && subjects.includes("lang") && amt("vocab") > 0 && myUnits.length > 0 && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Welche Lektionen kommen bei den Vokabeln dran?</span>
          <div className="typechips">
            <button type="button" aria-pressed={chosen.length === 0} onClick={() => setAmounts({ ...amounts, units: [] })}>alle Lektionen</button>
          </div>
          {languages.filter((l) => myUnits.some((u) => u.language_id === l.id)).map((l) => (
            <div key={l.id} className="grid" style={{ gap: 4 }}>
              <span className="small">{l.name}</span>
              <div className="typechips">{myUnits.filter((u) => u.language_id === l.id).map((u) => (
                <button type="button" key={u.id} aria-pressed={chosen.includes(u.id)} onClick={() => toggleUnit(u.id)}>{u.name}</button>
              ))}</div>
            </div>
          ))}
          <span className="small muted">{chosen.length ? "Nur die markierten Lektionen werden abgefragt. Neue Lektionen musst du hier dazu nehmen." : "Alle Lektionen werden abgefragt. Tippe Lektionen an, um nur diese zu üben."} Vokabeln für eine eingetragene Klassenarbeit kommen immer dran.</span>
        </div>
      )}
      {!todayMissing && (
        <div className="grid" style={{ gap: 8 }}>
          <label className="row small" style={{ fontWeight: 700, flexWrap: "nowrap", alignItems: "flex-start" }}><input type="checkbox" checked={media.on} onChange={(e) => setMedia({ on: e.target.checked, since: e.target.checked && !media.on ? "" : media.since })} /> Medienzeit-Konto (z. B. YouTube fürs Lernen)</label>
          {media.on && <>
            <div className="fields">
              <label className="f">Wofür?<input type="text" value={media.label} placeholder="z. B. YouTube" onChange={(e) => setMedia({ label: e.target.value })} /></label>
            </div>
            <Seg value={media.mode} options={[["minutes", "Lernminuten umrechnen"], ["goal", "Tagesziel geschafft"]]} onChange={(v) => setMedia({ mode: v })} />
            <div className="fields">
              {media.mode === "minutes" ? <>
                <NumberField label="Minuten lernen …" value={media.learn} min={1} max={120} onChange={(n) => setMedia({ learn: n })} />
                <NumberField label={`… ergeben Minuten ${media.label || "Medienzeit"}`} value={media.earn} min={1} max={120} onChange={(n) => setMedia({ earn: n })} />
              </> : <NumberField label={`Minuten ${media.label || "Medienzeit"} fürs Tagesziel`} value={media.goalEarn} min={1} max={240} onChange={(n) => setMedia({ goalEarn: n })} />}
              <NumberField label="Höchstens pro Tag (0 = ohne Grenze)" value={media.dailyMax} min={0} max={480} onChange={(n) => setMedia({ dailyMax: n })} />
            </div>
            <label className="row small" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><input type="checkbox" checked={media.bank} onChange={(e) => setMedia({ bank: e.target.checked })} /> Ansparen erlaubt (Guthaben bleibt über Nacht)</label>
            {media.bank && <div className="fields"><NumberField label="Höchstens ansparen (0 = ohne Grenze)" value={media.bankMax} min={0} max={2000} onChange={(n) => setMedia({ bankMax: n })} /></div>}
            <span className="small muted">{media.mode === "minutes"
              ? `${media.learn} Minuten echtes Üben ergeben ${media.earn} Minuten ${media.label || "Medienzeit"}.`
              : `Wer das Tagesziel (${goal} Abfragen) schafft, bekommt ${media.goalEarn} Minuten ${media.label || "Medienzeit"}.`} Gezählt wird ab dem Einschalten. Eingelöst wird im Elternbereich unter Übersicht, die Zeit gibst du dann in Family Link frei.</span>
          </>}
        </div>
      )}
      {!todayMissing && (
        <div className="grid" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Belohnungsziel für die Woche (freiwillig)</span>
          <div className="fields">
            <label className="f">Belohnung<input type="text" value={amounts.reward?.text ?? ""} placeholder="z. B. Kinoabend"
              onChange={(e) => setAmounts({ ...amounts, reward: { text: e.target.value, days: amounts.reward?.days ?? 5 } })} /></label>
            <NumberField label="Lerntage pro Woche" value={amounts.reward?.days ?? 5} min={1} max={7}
              onChange={(n) => setAmounts({ ...amounts, reward: { text: amounts.reward?.text ?? "", days: n } })} />
          </div>
          <span className="small muted">Erscheint auf der Startseite. Gezählt werden Tage von Montag bis Sonntag, an denen gelernt wurde.</span>
        </div>
      )}
      {!schemaOutdated && (
        settingPin ? (
          <PinSetup title={`PIN für ${name || "dieses Profil"}`} onCancel={() => setSettingPin(false)}
            onDone={async (pin) => { setPinHash(await hashPin(pin)); setSettingPin(false); }} />
        ) : (
          <div className="row">
            <span className="small muted" style={{ fontWeight: 700 }}>PIN:</span>
            <span className="small">{pinHash ? "aktiv – beim Profilwechsel wird nach der PIN gefragt" : "keine"}</span>
            <button type="button" className="btn sm" onClick={() => setSettingPin(true)}>{pinHash ? "PIN ändern" : "PIN festlegen"}</button>
            {pinHash && <button type="button" className="btn sm ghost" onClick={() => setPinHash(null)}>PIN entfernen</button>}
          </div>
        )
      )}
      <div className="row">
        {profile && <Confirm label="Profil löschen" confirmLabel="Profil und Lernstand löschen" onConfirm={() => { remove("profiles", [profile]); toast("Profil gelöscht"); onSaved?.(profile); }} />}
        <span className="spacer" />
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Abbrechen</button>}
        <button className="btn primary">Speichern</button>
      </div>
    </form>
  );
}
