// Startseite: "Heute lernen" im Mittelpunkt, darunter nächste Arbeit, Fächer und Belohnungsziel.
// Für Klasse 1–4 eine eigene, einfachere Startseite mit großen Knöpfen und Vorlesen.
import { useState } from "react";
import { useStore, type Profile } from "../lib/store";
import { cardsOf, isKid, langsOfProfile, learnsEnglish, learnsLatin, progressMap, showGerman, showVerbs } from "../lib/selectors";
import { DE_TYPES, deTypeKey } from "../lib/german";
import { isDue, streak } from "../lib/srs";
import { doneStations, planToday } from "../lib/today";
import { daysUntil, readiness, upcomingExams } from "../lib/exams";
import { daysThisWeek, learnDays, stickers } from "../lib/rewards";
import { mediaSettings, mediaStatus } from "../lib/media";
import { allKeys } from "../lib/math";
import { EN_TYPES, enTypeKey } from "../lib/english";
import { LAT_TYPES, latTypeKey } from "../lib/latin";
import { TYPES as FRAC_TYPES, typeKey } from "../lib/fractions";
import { typesForSection } from "../lib/books";
import { speak } from "../lib/speech";
import { wisKey, wisTopicsFor } from "../lib/knowledge";
import { Icon, Ring } from "../components/Icons";
import { StickerBadge } from "./Progress";
import { countdown } from "./Exams";
import type { View } from "../App";
import type { GrammarSection } from "./EnglishGrammar";

type Go = (v: View, opts?: { languageId?: string; section?: GrammarSection; examId?: string; stationId?: string }) => void;
const DATE = new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" });

export function Home({ profile, go }: { profile: Profile; go: Go }) {
  return isKid(profile.grade) ? <KidHome profile={profile} go={go} /> : <TeenHome profile={profile} go={go} />;
}

function useHomeData(profile: Profile) {
  const s = useStore((x) => x);
  const plan = planToday(s, profile);
  const done = doneStations(profile.id);
  const doneN = plan.stations.filter((x) => done.includes(x.id)).length;
  const open = plan.stations.filter((x) => !done.includes(x.id));
  const st = streak(learnDays(s, profile.id));
  const reward = profile.today?.reward;
  const week = daysThisWeek(s, profile.id);
  return { s, plan, done, doneN, open, st, reward, week };
}

function TeenHome({ profile, go }: { profile: Profile; go: Go }) {
  const { s, plan, done, doneN, open, st, reward, week } = useHomeData(profile);
  const pm = progressMap(s, profile.id);
  // alle Arbeiten der nächsten 30 Tage (höchstens drei), die nächste zuerst
  const exams = s.missingTables.includes("exams") ? [] : upcomingExams(s, profile.id).filter((e) => daysUntil(e.date) <= 30).slice(0, 3);
  const minutes = open.reduce((n, x) => n + x.minutes, 0);
  const langs = profile.subjects.includes("lang") ? langsOfProfile(s, profile.id) : [];
  const grammarDue = [
    ...(showGerman(profile) ? DE_TYPES.map((t) => deTypeKey(t.id)) : []),
    ...(learnsEnglish(s, profile.id) ? EN_TYPES.map((t) => enTypeKey(t.id)) : []),
    ...(learnsLatin(s, profile.id) ? LAT_TYPES.map((t) => latTypeKey(t.id)) : []),
  ].filter((k) => pm.has(k) && isDue(pm.get(k))).length;
  const hasGrammar = showGerman(profile) || learnsEnglish(s, profile.id) || learnsLatin(s, profile.id) || showVerbs(profile);
  const current = s.data.topics.find((t) => t.profile_id === profile.id && t.status === 1 && typesForSection(t.name).length);
  const fracDue = FRAC_TYPES.filter((t) => pm.has(typeKey(t.id)) && isDue(pm.get(typeKey(t.id)))).length;

  const tiles: { short: string; name: string; info: string; tint: string; ink: string; onClick: () => void }[] = [
    ...langs.map((l) => {
      const due = cardsOf(s, profile.id, { languageId: l.id }).filter((c) => isDue(c.p)).length;
      return { short: l.short, name: l.name, info: due ? `${due} Wörter fällig` : "alles wiederholt", tint: `color-mix(in srgb, ${l.color} 16%, var(--surface))`, ink: l.color, onClick: () => go("learn", { languageId: l.id }) };
    }),
    ...(hasGrammar ? [{ short: "Gr", name: "Grammatik", info: grammarDue ? `${grammarDue} Themen fällig` : "Deutsch, Englisch, Latein", tint: "var(--tint-purple)", ink: "var(--ink-purple)", onClick: () => go("grammar") }] : []),
    ...(profile.subjects.includes("math") ? [{ short: "½", name: "Mathe", info: current ? current.name.replace(/^\d+ /, "") : fracDue ? `${fracDue} Themen fällig` : "Brüche, 1×1, Buch", tint: "var(--tint-blue)", ink: "var(--accent)", onClick: () => go("math") }] : []),
  ];

  return (
    <div className="grid home">
      <div className="hello">
        <span className="avatar big">{profile.avatar}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="small muted" style={{ fontWeight: 700 }}>{DATE.format(new Date())}</div>
          <h2 className="hello-name">Hallo {profile.name}!</h2>
        </div>
        {st > 0 && <span className="streak"><Icon name="flame" size={18} />{st === 1 ? "1 Tag" : `${st} Tage`}</span>}
      </div>

      <section className="todaycard">
        <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
          <Ring done={doneN} total={plan.stations.length} />
          <div style={{ minWidth: 0 }}>
            <div className="todaytitle">Heute lernen</div>
            <div className="todaysub">
              {!plan.stations.length ? "Heute ist nichts fällig. Super!" : open.length ? `Noch ${open.length} ${open.length === 1 ? "Station" : "Stationen"}, etwa ${minutes} Minuten` : "Alles geschafft für heute!"}
            </div>
          </div>
        </div>
        {plan.stations.length > 0 && (
          <div className="stchips">
            {plan.stations.map((x) => (
              <button key={x.id} type="button" className={done.includes(x.id) ? "done" : x === open[0] ? "next" : ""} onClick={() => go("today", { stationId: x.id })}
                aria-label={`${x.title} starten`}>{x.title.split(/[:(]/)[0].trim()} · {x.count}</button>
            ))}
          </div>
        )}
        <button className="todaybtn" onClick={() => (open.length ? go("today") : go("practice"))}>
          {!plan.stations.length || !open.length ? "Freiwillig üben" : doneN ? "Weiter lernen" : "Los geht's"}
        </button>
      </section>

      {exams.map((exam) => {
        const r = readiness(s, profile.id, exam);
        return (
          <button key={exam.id} className="infocard" onClick={() => go("today", { examId: exam.id })}>
            <span className="iconbox warm"><Icon name="calendar" /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b>{exam.title}</b>
              <span className="small muted" style={{ display: "block" }}>{exam.subject} · {countdown(exam.date)}</span>
              {r !== null && <span className="goal" style={{ display: "block" }}><i style={{ width: `${Math.round(r * 100)}%` }} /></span>}
            </span>
            {r !== null && <b style={{ color: "var(--good)" }}>{Math.round(r * 100)} %</b>}
          </button>
        );
      })}

      {tiles.length > 0 && (
        <div className="tiles">
          {tiles.map((t) => (
            <button key={t.name} className="tile" onClick={t.onClick}>
              <span className="tileicon" style={{ background: t.tint, color: t.ink }}>{t.short}</span>
              <b>{t.name}</b>
              <span className="small muted" style={{ fontWeight: 700 }}>{t.info}</span>
            </button>
          ))}
        </div>
      )}
      {profile.subjects.includes("lang") && !langs.length && (
        <section className="card grid">
          <h3>Noch keine Vokabeln</h3>
          <p className="muted" style={{ margin: 0 }}>Leg eine Lektion an: per Foto, Excel/CSV oder von Hand.</p>
          <div><button className="btn primary" onClick={() => go("import")}>Vokabeln hinzufügen</button></div>
        </section>
      )}

      <MediaCard profile={profile} />
      {reward?.text && <RewardCard text={reward.text} days={reward.days} week={week} />}
    </div>
  );
}

function MediaCard({ profile }: { profile: Profile }) {
  const s = useStore((x) => x);
  const m = mediaSettings(profile);
  if (!m.on) return null;
  const r = mediaStatus(s, profile);
  const label = m.label || "Medienzeit";
  const step = m.mode === "goal" ? (profile.daily_goal || 20) : Math.max(1, m.learn);
  const done = r.nextIn === null ? step : step - r.nextIn;
  return (
    <section className="card grid" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 8 }}>
        <span style={{ color: "var(--ink-purple)" }}><Icon name="play" size={20} /></span>
        <b style={{ flex: 1 }}>{label}-Zeit</b>
        <span style={{ fontWeight: 800, fontSize: "1.3rem" }}>{r.balance} min</span>
      </div>
      {r.nextIn !== null && <span className="goal" aria-hidden="true"><i style={{ width: `${Math.round((done / step) * 100)}%` }} /></span>}
      <span className="small muted">
        {r.maxedToday ? `Für heute hast du das Maximum verdient (${r.earnedToday} min). Super!`
          : r.nextIn === null ? `Tagesziel geschafft, ${r.earnedToday} min verdient!`
          : m.mode === "goal" ? `Noch ${r.nextIn} ${r.nextIn === 1 ? "Abfrage" : "Abfragen"} bis zum Tagesziel, dann gibt es ${r.nextGain} min.`
          : `Noch ${r.nextIn} min lernen, dann gibt es ${r.nextGain} min dazu.`}
        {r.balance > 0 ? " Zum Einlösen den Eltern Bescheid sagen." : ""}
      </span>
    </section>
  );
}

function RewardCard({ text, days, week }: { text: string; days: number; week: number }) {
  const n = Math.max(1, days || 5);
  return (
    <section className="card grid" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 8 }}>
        <span style={{ color: "var(--warn)" }}><Icon name="star" size={20} /></span>
        <b style={{ flex: 1 }}>Ziel: {text}</b>
        <span className="small muted" style={{ fontWeight: 700 }}>{Math.min(week, n)} von {n} Tagen</span>
      </div>
      <div className="dots" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, i) => <i key={i} className={i < week ? "on" : ""} />)}
      </div>
      {week >= n && <span className="small" style={{ color: "var(--good)", fontWeight: 800 }}>Geschafft! Die Belohnung ist verdient.</span>}
    </section>
  );
}

function KidHome({ profile, go }: { profile: Profile; go: Go }) {
  const { s, plan, open, reward, week } = useHomeData(profile);
  const [said, setSaid] = useState(false);
  const pm = progressMap(s, profile.id);
  const times = allKeys("mul");
  const timesStars = Math.round((times.filter((k) => (pm.get(k)?.box ?? 0) >= 3).length / times.length) * 5);
  const langs = profile.subjects.includes("lang") ? langsOfProfile(s, profile.id) : [];
  const vocabDue = langs.length ? cardsOf(s, profile.id).filter((c) => isDue(c.p)).length : 0;
  const earned = stickers(s, profile).filter((x) => x.earned);
  const wis = wisTopicsFor(profile.grade);
  const wisDue = wis.filter((t) => t.groups.some((g) => g.cards.some((c) => pm.has(wisKey(c.id)))))
    .flatMap((t) => t.groups.flatMap((g) => g.cards)).filter((c) => isDue(pm.get(wisKey(c.id)))).length;
  const exams = s.missingTables.includes("exams") ? [] : upcomingExams(s, profile.id).filter((e) => daysUntil(e.date) <= 30).slice(0, 2);
  const hello = open.length
    ? `Hallo ${profile.name}! Tippe auf den großen grünen Knopf, dann geht es los.`
    : `Hallo ${profile.name}! Für heute hast du alles geschafft. Super!`;

  return (
    <div className="grid home kidhome">
      <div className="hello">
        <span className="avatar big">{profile.avatar}</span>
        <h2 className="hello-name" style={{ flex: 1 }}>Hallo {profile.name}!</h2>
        <button className={`speakbig${said ? " on" : ""}`} aria-label="Vorlesen" onClick={() => { setSaid(true); speak(hello, "de-DE", 0.95); }}>
          <Icon name="speaker" size={28} />
        </button>
      </div>
      {said && <div className="bubble">„{hello}“</div>}

      <button className="gobig" onClick={() => (open.length ? go("today") : go("practice"))}>
        <span className="gocircle"><Icon name="play" size={34} /></span>
        <span>
          <span className="gotitle">{open.length ? "Los geht's!" : "Geschafft!"}</span>
          <span className="gosub">{open.length ? `${open.length} kleine ${open.length === 1 ? "Aufgabe" : "Aufgaben"} für heute` : plan.stations.length ? "Du kannst freiwillig weiterüben" : "Heute ist nichts fällig"}</span>
        </span>
      </button>

      {exams.map((exam) => (
        <button key={exam.id} className="infocard" onClick={() => go("today", { examId: exam.id })}>
          <span className="iconbox warm"><Icon name="calendar" /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <b>{exam.title}</b>
            <span className="small muted" style={{ display: "block" }}>{exam.subject} · {countdown(exam.date)} · hier üben</span>
          </span>
        </button>
      ))}

      <div className="tiles">
        {wis.length > 0 && (
          <button className="tile big" onClick={() => go("knowledge")}>
            <span className="tileicon" style={{ background: "var(--tint-teal)", color: "var(--ink-teal)" }}>SU</span>
            <b>{[...new Set(wis.map((t) => t.subject))].join(" & ")}</b>
            <span className="small muted" style={{ fontWeight: 700 }}>{wisDue ? `${wisDue} zum Üben` : wis.map((t) => t.name).join(", ")}</span>
          </button>
        )}
        {profile.subjects.includes("math") && (
          <button className="tile big" onClick={() => go("math")}>
            <span className="tileicon" style={{ background: "var(--tint-orange)", color: "var(--ink-orange)" }}>1×1</span>
            <b>Einmaleins</b>
            <span className="kidstars" aria-label={`${timesStars} von 5 Sternen`}>
              {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < timesStars ? "on" : ""}><Icon name="star" size={18} /></span>)}
            </span>
          </button>
        )}
        {langs.length > 0 && (
          <button className="tile big" onClick={() => go("learn")}>
            <span className="tileicon" style={{ background: "var(--tint-blue)", color: "var(--accent)" }}><Icon name="pencil" size={30} /></span>
            <b>Wörter</b>
            <span className="small muted" style={{ fontWeight: 700 }}>{vocabDue ? `${vocabDue} zum Üben` : "alles geübt"}</span>
          </button>
        )}
        <button className="tile big wide" onClick={() => go("games")}>
          <span className="tileicon" style={{ background: "var(--tint-purple)", color: "var(--ink-purple)" }}><Icon name="grid" size={30} /></span>
          <span><b style={{ display: "block" }}>Spiele</b><span className="small muted" style={{ fontWeight: 700 }}>Memory, Buchstabensalat, 1×1-Rennen</span></span>
        </button>
      </div>

      <section className="card grid" style={{ gap: 10 }}>
        <div className="row"><b style={{ flex: 1, fontSize: "1.1rem" }}>Meine Sticker</b><button className="btn sm ghost" onClick={() => go("progress")}>alle</button></div>
        <div className="row" style={{ gap: 10 }}>
          {earned.slice(-4).map((x) => <StickerBadge key={x.id} sticker={x} size={56} />)}
          <StickerBadge sticker={{ id: "next", label: "", mark: "?", earned: false, color: "gold" }} size={56} />
        </div>
      </section>

      <MediaCard profile={profile} />
      {reward?.text && <RewardCard text={reward.text} days={reward.days} week={week} />}
    </div>
  );
}

