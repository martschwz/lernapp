// "Üben": alle Lernbereiche als große Kacheln.
import { useStore, type Profile } from "../lib/store";
import { cardsOf, isDictLang, isKid, langsOfProfile, learnsEnglish, learnsLatin, progressMap, showGerman, showKnowledge, showVerbs } from "../lib/selectors";
import { isDue } from "../lib/srs";
import { upcomingExams } from "../lib/exams";
import { countdown } from "./Exams";
import { Icon } from "../components/Icons";
import type { View } from "../App";
import { wisKey, wisTopicsFor } from "../lib/knowledge";

export function Practice({ profile, go }: { profile: Profile; go: (v: View, opts?: { languageId?: string }) => void }) {
  const s = useStore((x) => x);
  const kid = isKid(profile.grade);
  const lang = profile.subjects.includes("lang");
  const due = lang ? cardsOf(s, profile.id).filter((c) => isDue(c.p)).length : 0;
  const grammar = showGerman(profile) || (lang && (learnsEnglish(s, profile.id) || learnsLatin(s, profile.id) || showVerbs(profile)));
  const exam = s.missingTables.includes("exams") ? undefined : upcomingExams(s, profile.id)[0];
  const dictLang = lang ? langsOfProfile(s, profile.id).find((l) => isDictLang(l)) : undefined;
  const dictDue = dictLang ? cardsOf(s, profile.id, { languageId: dictLang.id }).filter((c) => isDue(c.p)).length : 0;
  const pm = progressMap(s, profile.id);
  const wis = wisTopicsFor(profile.grade);
  const wisName = [...new Set(wis.map((t) => t.subject))].join(" & ");
  const bioDue = wis.filter((t) => t.groups.some((g) => g.cards.some((c) => pm.has(wisKey(c.id)))))
    .flatMap((t) => t.groups.flatMap((g) => g.cards)).filter((c) => isDue(pm.get(wisKey(c.id)))).length;
  const items: { v: View; short: React.ReactNode; name: string; info: string; tint: string; ink: string; languageId?: string }[] = [
    ...(dictLang ? [{ v: "learn" as View, languageId: dictLang.id, short: <Icon name="speaker" />, name: "Lernwörter-Diktat", info: dictDue ? `${dictDue} Wörter fällig` : "Wörter anhören und aufschreiben", tint: "var(--tint-orange)", ink: "var(--ink-orange)" }] : []),
    ...(lang ? [{ v: "learn" as View, short: "Vo", name: "Vokabeln lernen", info: due ? `${due} Wörter fällig` : "alles wiederholt", tint: "var(--tint-teal)", ink: "var(--ink-teal)" }] : []),
    ...(grammar && !kid ? [{ v: "grammar" as View, short: "Gr", name: "Grammatik", info: [showGerman(profile) && "Deutsch", learnsEnglish(s, profile.id) && "Englisch", showVerbs(profile) && lang && "Verben", learnsLatin(s, profile.id) && "Latein"].filter(Boolean).join(", "), tint: "var(--tint-purple)", ink: "var(--ink-purple)" }] : []),
    ...(profile.subjects.includes("math") ? [{ v: "math" as View, short: kid ? "1×1" : "½", name: kid ? "Einmaleins & Rechnen" : "Mathe", info: kid ? "1×1, Plus und Minus" : "Brüche, Dezimalzahlen, Kapitel im Buch", tint: "var(--tint-blue)", ink: "var(--accent)" }] : []),
    ...(showKnowledge(profile) ? [{ v: "knowledge" as View, short: wisName === "Biologie" ? "Bio" : "SU", name: wisName, info: bioDue ? `${bioDue} Fragen fällig` : wis.map((t) => t.name).join(", "), tint: "var(--tint-teal)", ink: "var(--ink-teal)" }] : []),
    ...(lang || profile.subjects.includes("math") ? [{ v: "games" as View, short: <Icon name="grid" />, name: "Lernspiele", info: lang ? "Memory, Zuordnen, Buchstabensalat, 1×1-Rennen" : "1×1-Rennen", tint: "var(--tint-purple)", ink: "var(--ink-purple)" }] : []),
    ...(!s.missingTables.includes("exams") ? [{ v: "exams" as View, short: <Icon name="calendar" />, name: "Klassenarbeiten & Tests", info: exam ? `${exam.title}: ${countdown(exam.date)}` : "Termine eintragen", tint: "var(--tint-orange)", ink: "var(--ink-orange)" }] : []),
    ...(lang ? [{ v: "words" as View, short: <Icon name="list" />, name: "Meine Vokabeln", info: "Lektionen ansehen und bearbeiten", tint: "var(--surface-2)", ink: "var(--ink)" }] : []),
    ...(lang ? [{ v: "import" as View, short: <Icon name="plus" />, name: "Neue Vokabeln", info: "per Foto, Datei oder von Hand", tint: "var(--surface-2)", ink: "var(--ink)" }] : []),
  ];
  return (
    <div className="grid narrow">
      <h2>Üben</h2>
      <p className="muted" style={{ margin: 0 }}>Such dir aus, was du üben möchtest.</p>
      {items.map((it) => (
        <button key={it.name} className="listtile" onClick={() => go(it.v, it.languageId ? { languageId: it.languageId } : undefined)}>
          <span className="tileicon" style={{ background: it.tint, color: it.ink }}>{it.short}</span>
          <span style={{ flex: 1, minWidth: 0 }}><b>{it.name}</b><span className="small muted" style={{ display: "block" }}>{it.info}</span></span>
          <span className="muted"><Icon name="chevron" size={20} /></span>
        </button>
      ))}
    </div>
  );
}
