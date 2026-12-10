import { useEffect, useState } from "react";
import { useStore } from "./lib/store";
import { isKid } from "./lib/selectors";
import { Login } from "./views/Login";
import { ProfilePicker } from "./views/Profiles";
import { Home } from "./views/Home";
import { Learn, Words } from "./views/Vocab";
import { Import } from "./views/Import";
import { MathTrainer } from "./views/Math";
import { Knowledge } from "./views/Knowledge";
import { Today } from "./views/Today";
import { Exams } from "./views/Exams";
import { GrammarHub, type GrammarSection } from "./views/EnglishGrammar";
import { Settings } from "./views/Settings";
import { Practice } from "./views/Practice";
import { Progress } from "./views/Progress";
import { Games } from "./views/Games";
import { Icon } from "./components/Icons";
import { Toaster } from "./components/ui";
import { PinModal } from "./components/PinModal";
import { lockParent } from "./lib/pin";

export type View = "home" | "practice" | "progress" | "games" | "today" | "exams" | "learn" | "words" | "verbs" | "grammar" | "math" | "import" | "settings" | "pick" | "knowledge";

export default function App() {
  const authReady = useStore((s) => s.authReady);
  const session = useStore((s) => s.session);
  const loaded = useStore((s) => s.loaded);
  const loadError = useStore((s) => s.loadError);
  const profiles = useStore((s) => s.data.profiles);
  const activeId = useStore((s) => s.activeProfileId);
  const pending = useStore((s) => s.pending);
  const online = useStore((s) => s.online);
  const [view, setView] = useState<View>("home");
  const [langId, setLangId] = useState<string | undefined>();
  const [section, setSection] = useState<GrammarSection | undefined>();
  const [examId, setExamId] = useState<string | undefined>();
  const [stationId, setStationId] = useState<string | undefined>();
  const [nonce, setNonce] = useState(0); // erzwingt Neustart einer Ansicht beim erneuten Antippen

  const profile = profiles.find((p) => p.id === activeId);
  useEffect(() => { document.body.classList.toggle("kid", !!profile && isKid(profile.grade)); }, [profile]);

  if (!authReady) return null;
  if (!session) return <><Login /><Toaster /></>;
  if (!loaded) return <main className="wrap"><div className="card narrow">Wird geladen …</div></main>;

  const go = (v: View, opts?: { languageId?: string; section?: GrammarSection; examId?: string; stationId?: string }) => { if (v !== "settings") lockParent(); setStationId(opts?.stationId); setLangId(opts?.languageId); setSection(opts?.section); setExamId(opts?.examId); setView(v); setNonce((n) => n + 1); window.scrollTo(0, 0); };
  const showPicker = !profile || view === "pick";
  // Navigation unten: Heute · Üben · Fortschritt · Eltern
  const kid = !!profile && isKid(profile.grade);
  const area = view === "home" || view === "today" ? "home" : view === "progress" ? "progress" : view === "settings" ? "settings" : "practice";
  const nav: [View, string, "home" | "book" | "star" | "lock"][] = [
    ["home", "Heute", "home"], ["practice", "Üben", "book"], ["progress", kid ? "Sticker" : "Fortschritt", "star"], ["settings", "Eltern", "lock"],
  ];

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="topbar">
            <div className="brand"><img src={import.meta.env.BASE_URL + "icon.svg"} alt="" /><h1>Lernapp</h1></div>
            <span className={`chip ${!online ? "warn" : pending ? "" : "ok"}`} title="Synchronisation">
              {!online ? "Offline" : pending ? "Speichert …" : "Gespeichert"}
            </span>
            {profile && <button className="who" onClick={() => go("pick")} aria-label="Profil wechseln"><span className="avatar">{profile.avatar}</span>{profile.name}</button>}
          </div>
        </div>
      </header>
      <main className={`wrap${showPicker ? "" : " withnav"}`}>
        {loadError && <div className="notice err" style={{ marginBottom: 12 }}>{loadError}</div>}
        {showPicker ? <ProfilePicker onPicked={() => go("home")} /> : (
          <div key={`${view}-${nonce}-${profile.id}`}>
            {view === "home" && <Home profile={profile} go={go} />}
            {view === "practice" && <Practice profile={profile} go={go} />}
            {view === "progress" && <Progress profile={profile} />}
            {view === "games" && <Games profile={profile} />}
            {view === "learn" && <Learn profile={profile} initialLanguageId={langId} onHome={() => go("home")} />}
            {view === "words" && <Words profile={profile} onLearnUnit={(u) => go("learn", { languageId: u.language_id })} />}
            {(view === "grammar" || view === "verbs") && <GrammarHub profile={profile} onHome={() => go("home")} initial={view === "verbs" ? "verbs" : section} />}
            {view === "exams" && <Exams profile={profile} onPractice={(id) => go("today", { examId: id })} />}
            {view === "today" && <Today profile={profile} examId={examId} startId={stationId} onHome={() => examId ? go("exams") : go("home")} />}
            {view === "knowledge" && <Knowledge profile={profile} />}
            {view === "math" && <MathTrainer profile={profile} onHome={() => go("home")} />}
            {view === "import" && <Import profile={profile} onSaved={() => go("words")} />}
            {view === "settings" && <Settings />}
          </div>
        )}
      </main>
      {!showPicker && (
        <nav className="bottomnav" aria-label="Bereiche">
          {nav.map(([v, label, icon]) => (
            <button key={v} aria-current={area === v ? "page" : undefined} onClick={() => go(v)}>
              <span className="navpill"><Icon name={icon} size={kid ? 26 : 22} /></span>
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}
      <PinModal />
      <Toaster />
    </>
  );
}
