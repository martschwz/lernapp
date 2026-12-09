import { useState } from "react";
import { newId, remove, setActiveProfile, upsert, useStore, type Profile } from "../lib/store";
import { ensureParent, ensureProfilePin, hashPin } from "../lib/pin";
import { todayAmounts } from "../lib/today";
import type { TodaySettings } from "../lib/types";
import { PinSetup } from "../components/PinModal";
import { Confirm, toast, NumberField } from "../components/ui";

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
    if (!todayMissing) p.today = amounts;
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
