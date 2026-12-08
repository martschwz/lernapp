// "Mein Fortschritt": Sterne, Sticker-Album, Lernzeit der Woche und Karteikästen.
import { useStore, type Profile } from "../lib/store";
import { boxCounts, cardsOf, isKid, langsOfProfile, progressMap } from "../lib/selectors";
import { dayKey, streak } from "../lib/srs";
import { learnDays, stars, stickers, type Sticker } from "../lib/rewards";
import { allKeys } from "../lib/math";
import { Kasten, Tag } from "../components/ui";

const COLORS: Record<Sticker["color"], [string, string, string]> = {
  gold: ["var(--tint-orange)", "var(--box2)", "var(--ink-orange)"],
  green: ["var(--good-bg)", "var(--good)", "var(--good)"],
  blue: ["var(--tint-blue)", "var(--accent)", "var(--accent)"],
  red: ["var(--bad-bg)", "var(--bad)", "var(--bad)"],
  purple: ["var(--tint-purple)", "var(--ink-purple)", "var(--ink-purple)"],
};

export function StickerBadge({ sticker, size = 64 }: { sticker: Sticker; size?: number }) {
  const [bg, ring, ink] = sticker.earned ? COLORS[sticker.color] : ["var(--surface-2)", "var(--line)", "var(--muted)"];
  return (
    <span className="sticker" style={{ width: size, height: size, background: bg, borderColor: ring, color: ink, borderStyle: sticker.earned ? "solid" : "dashed" }}
      title={sticker.label} aria-label={`${sticker.label}${sticker.earned ? "" : " (noch nicht geschafft)"}`}>
      {sticker.earned ? sticker.mark : "?"}
    </span>
  );
}

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

export function Progress({ profile }: { profile: Profile }) {
  const s = useStore((x) => x);
  const kid = isKid(profile.grade);
  const list = stickers(s, profile);
  const got = list.filter((x) => x.earned).length;
  const sure = cardsOf(s, profile.id).filter((c) => (c.p?.box ?? 0) >= 4).length;
  const pm = progressMap(s, profile.id);
  const log = s.data.learn_log.filter((e) => e.profile_id === profile.id);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
  const perDay = days.map((d) => {
    const k = dayKey(d);
    return log.length
      ? Math.round(log.filter((e) => dayKey(new Date(e.started_at)) === k).reduce((n, e) => n + e.seconds, 0) / 60)
      : s.data.activity.find((a) => a.profile_id === profile.id && a.day === k)?.answers ?? 0;
  });
  const max = Math.max(1, ...perDay);
  const langs = profile.subjects.includes("lang") ? langsOfProfile(s, profile.id) : [];

  return (
    <div className="grid narrow">
      <h2>{kid ? "Meine Sticker" : "Mein Fortschritt"}</h2>
      <div className="statrow">
        <div className="card"><b style={{ color: "var(--warn)" }}>{stars(s, profile.id)}</b><span>Sterne</span></div>
        {profile.subjects.includes("lang") && <div className="card"><b style={{ color: "var(--good)" }}>{sure}</b><span>Wörter sicher</span></div>}
        <div className="card"><b style={{ color: "var(--accent)" }}>{streak(learnDays(s, profile.id))}</b><span>Tage am Stück</span></div>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Für je 10 richtige Antworten gibt es einen Stern.</p>

      <section className="card grid">
        <div className="row"><h3 style={{ flex: 1 }}>Sticker-Album</h3><span className="small muted" style={{ fontWeight: 700 }}>{got} von {list.length}</span></div>
        <div className="album">
          {list.map((x) => (
            <div key={x.id} className="albumitem">
              <StickerBadge sticker={x} />
              <span>{x.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card grid">
        <h3>{log.length ? "Minuten gelernt" : "Aufgaben gelöst"} (letzte 7 Tage)</h3>
        <div className="bars7">
          {perDay.map((v, i) => <div key={i}><span className="small" style={{ fontSize: ".7rem" }}>{v}</span><i style={{ height: `${(v / max) * 70}%` }} /><span>{WD[days[i].getDay()]}</span></div>)}
        </div>
      </section>

      {!kid && langs.map((l) => {
        const cs = cardsOf(s, profile.id, { languageId: l.id });
        return (
          <section className="card" key={l.id}>
            <div className="row"><Tag short={l.short} color={l.color} /><h3>{l.name}</h3><span className="spacer" /><span className="small muted">{cs.length} Vokabeln</span></div>
            <Kasten counts={boxCounts(cs.map((c) => c.p))} />
          </section>
        );
      })}
      {profile.subjects.includes("math") && (
        <section className="card">
          <div className="row"><Tag short="1×1" color="var(--accent)" /><h3>Einmaleins</h3></div>
          <Kasten counts={boxCounts(allKeys("mul").map((k) => pm.get(k)))} />
        </section>
      )}
      <p className="small muted">Der Karteikasten: Jede richtige Antwort schiebt eine Karte ein Fach weiter (Wiederholung nach 1, 3, 9, 29 und 90 Tagen), eine falsche zurück in Fach 1.</p>
    </div>
  );
}
