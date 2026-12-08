// Englisch-Grammatik (Green Line 2, Klasse 6). Aufgaben werden aus Satzbausteinen erzeugt.
// Prüfung: Groß-/Kleinschreibung, Satzzeichen und Kurzformen (didn't = did not) sind egal.
// Karteikasten pro Aufgabentyp: "eng:<typ>".

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Für den Vergleich: klein, ohne Satzzeichen, Kurzformen ausgeschrieben. */
export function normEn(s: string): string {
  return s.toLowerCase().replace(/[’`´]/g, "'")
    .replace(/\bcan't\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not")
    .replace(/\bi'm\b/g, "i am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will")
    .replace(/\b(he|she|it|tom|lena|ruby)'s\b/g, "$1 has") // nur bei has-Formen relevant
    .replace(/^'s\b/, "has")
    .replace(/\bcannot\b/g, "can not")
    .replace(/[.!?,;:"]/g, "").replace(/\s+/g, " ").trim();
}

/* ---------- Bausteine ---------- */
type Subj = { s: string; third: boolean; was: "was" | "were" };
const SUBJECTS: Subj[] = [
  { s: "I", third: false, was: "was" }, { s: "You", third: false, was: "were" }, { s: "He", third: true, was: "was" },
  { s: "She", third: true, was: "was" }, { s: "We", third: false, was: "were" }, { s: "They", third: false, was: "were" },
  { s: "Lena", third: true, was: "was" }, { s: "Tom and Ruby", third: false, was: "were" }, { s: "My brother", third: true, was: "was" },
  { s: "Our class", third: true, was: "was" },
];
const lower = (s: string) => (s === "I" ? "I" : /^(My|Our)\b/.test(s) ? s.toLowerCase() : /^(You|He|She|We|They)$/.test(s) ? s.toLowerCase() : s);

/** Verb mit Ergänzung. past/part/ing nur angeben, wenn nicht regelmäßig gebildet. */
type V = { v: string; obj: string; past?: string; part?: string; ing?: string; irregular?: boolean };
const REG: V[] = [
  { v: "play", obj: "football" }, { v: "watch", obj: "a film" }, { v: "visit", obj: "our grandma" }, { v: "help", obj: "Dad in the garden" },
  { v: "cook", obj: "dinner" }, { v: "clean", obj: "the kitchen" }, { v: "stop", obj: "the car" }, { v: "try", obj: "the new cake" },
  { v: "carry", obj: "the heavy bag" }, { v: "plan", obj: "a party" }, { v: "study", obj: "for the test" }, { v: "wash", obj: "the dishes" },
  { v: "listen", obj: "to music" }, { v: "open", obj: "the window" }, { v: "phone", obj: "a friend" }, { v: "arrive", obj: "at school" },
  { v: "travel", obj: "to London", past: "travelled", ing: "travelling" }, { v: "tidy", obj: "the room" }, { v: "dance", obj: "at the party" },
  { v: "paint", obj: "a picture" }, { v: "explore", obj: "the old castle" }, { v: "celebrate", obj: "my birthday" }, { v: "drop", obj: "a glass" },
];
const IRR: V[] = [
  { v: "go", obj: "to the cinema", past: "went", part: "gone", irregular: true }, { v: "see", obj: "a great film", past: "saw", part: "seen", irregular: true },
  { v: "buy", obj: "a new T-shirt", past: "bought", part: "bought", irregular: true }, { v: "eat", obj: "pizza", past: "ate", part: "eaten", irregular: true },
  { v: "write", obj: "an email", past: "wrote", part: "written", ing: "writing", irregular: true }, { v: "read", obj: "a book", past: "read", part: "read", irregular: true },
  { v: "take", obj: "lots of photos", past: "took", part: "taken", ing: "taking", irregular: true }, { v: "swim", obj: "in the lake", past: "swam", part: "swum", ing: "swimming", irregular: true },
  { v: "meet", obj: "our friends", past: "met", part: "met", irregular: true }, { v: "ride", obj: "a bike", past: "rode", part: "ridden", ing: "riding", irregular: true },
  { v: "sing", obj: "a song", past: "sang", part: "sung", irregular: true }, { v: "drink", obj: "tea", past: "drank", part: "drunk", irregular: true },
  { v: "find", obj: "the key", past: "found", part: "found", irregular: true }, { v: "lose", obj: "the ball", past: "lost", part: "lost", ing: "losing", irregular: true },
  { v: "win", obj: "the game", past: "won", part: "won", ing: "winning", irregular: true }, { v: "make", obj: "a cake", past: "made", part: "made", ing: "making", irregular: true },
  { v: "have", obj: "breakfast", past: "had", part: "had", ing: "having", irregular: true }, { v: "bring", obj: "a present", past: "brought", part: "brought", irregular: true },
  { v: "do", obj: "the homework", past: "did", part: "done", irregular: true }, { v: "forget", obj: "the keys", past: "forgot", part: "forgotten", ing: "forgetting", irregular: true },
  { v: "break", obj: "a window", past: "broke", part: "broken", irregular: true }, { v: "fly", obj: "to Dublin", past: "flew", part: "flown", irregular: true },
  { v: "give", obj: "a talk", past: "gave", part: "given", ing: "giving", irregular: true }, { v: "build", obj: "a tent", past: "built", part: "built", irregular: true },
];

export function pastOf(x: V): string {
  if (x.past) return x.past;
  const v = x.v;
  if (v.endsWith("e")) return v + "d";
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ied";
  if (/^(stop|plan|drop)$/.test(v)) return v + v.slice(-1) + "ed";
  return v + "ed";
}
const partOf = (x: V) => x.part ?? pastOf(x);
export function ingOf(x: V): string {
  if (x.ing) return x.ing;
  const v = x.v;
  if (/^(see|be)$/.test(v)) return v + "ing";
  if (v.endsWith("ie")) return v.slice(0, -2) + "ying";
  if (v.endsWith("e")) return v.slice(0, -1) + "ing";
  if (/^(stop|plan|drop|swim|run|get|sit|put|win|shop)$/.test(v)) return v + v.slice(-1) + "ing";
  return v + "ing";
}

/** Verben, die nur einen Moment dauern – passen nicht ins past progressive. */
const MOMENT = new Set(["break", "drop", "find", "lose", "win", "stop", "arrive", "forget", "open", "bring", "buy", "see"]);
const PAST_TIME = ["Yesterday", "Last weekend", "Last week", "Two days ago", "In the holidays", "Last Saturday"];
const PERFECT_ADV = ["already", "just", "never"];

/* ---------- Adjektive ---------- */
type Adj = { a: string; comp: string; sup: string };
const ADJ: Adj[] = [
  ...["small", "tall", "old", "young", "fast", "long", "short", "cheap", "cold", "clean", "loud"].map((a) => ({ a, comp: a + "er", sup: a + "est" })),
  { a: "big", comp: "bigger", sup: "biggest" }, { a: "hot", comp: "hotter", sup: "hottest" }, { a: "sad", comp: "sadder", sup: "saddest" },
  { a: "nice", comp: "nicer", sup: "nicest" }, { a: "large", comp: "larger", sup: "largest" }, { a: "safe", comp: "safer", sup: "safest" },
  { a: "happy", comp: "happier", sup: "happiest" }, { a: "easy", comp: "easier", sup: "easiest" }, { a: "funny", comp: "funnier", sup: "funniest" },
  { a: "busy", comp: "busier", sup: "busiest" },
  ...["beautiful", "interesting", "expensive", "dangerous", "exciting", "famous", "difficult", "important", "boring"].map((a) => ({ a, comp: `more ${a}`, sup: `most ${a}` })),
  { a: "good", comp: "better", sup: "best" }, { a: "bad", comp: "worse", sup: "worst" }, { a: "many", comp: "more", sup: "most" }, { a: "little", comp: "less", sup: "least" },
];
/** Vergleiche: [A, B, passende Adjektive] → "A is ___ than B." */
const COMP_PAIRS: [string, string, string[]][] = [
  ["An elephant", "a mouse", ["big", "large"]], ["A mouse", "an elephant", ["small"]], ["A car", "a bike", ["fast", "expensive"]],
  ["My grandpa", "my dad", ["old"]], ["My little sister", "me", ["young", "small"]], ["Maths", "English", ["difficult", "easy", "interesting", "boring", "important"]],
  ["Summer", "winter", ["hot", "nice"]], ["Winter", "summer", ["cold"]], ["London", "our town", ["big", "famous", "beautiful", "exciting", "busy", "expensive"]],
  ["This film", "the book", ["funny", "exciting", "interesting", "boring", "good", "bad"]], ["A lion", "a cat", ["dangerous", "big", "loud"]],
  ["The new park", "the old one", ["clean", "safe", "nice"]], ["My T-shirt", "your jacket", ["cheap"]], ["Today", "yesterday", ["happy", "sad", "cold", "hot"]],
];
/** Superlative: [A, Ergänzung, passende Adjektive] → "A is the ___ (adj) Ergänzung." */
const SUP_PAIRS: [string, string, string[]][] = [
  ["Lena", "girl in our class", ["tall", "young", "funny", "happy", "good"]], ["The blue whale", "animal in the world", ["big", "large"]],
  ["This", "film of the year", ["funny", "exciting", "good", "bad", "boring", "interesting"]], ["Maths", "subject at school", ["difficult", "easy", "interesting", "important", "boring"]],
  ["London", "city in England", ["big", "famous", "exciting", "expensive", "beautiful", "busy"]], ["Today", "day of the year", ["hot", "cold", "long", "short"]],
  ["The cheetah", "animal in Africa", ["fast", "beautiful"]], ["This", "game in the shop", ["cheap", "expensive", "exciting", "good"]],
];

/* ---------- Adverbien ---------- */
const ADV: { adj: string; adv: string }[] = [
  ...["careful", "quiet", "slow", "quick", "loud", "nervous", "polite", "beautiful", "sad", "bad", "perfect", "sudden"].map((a) => ({ adj: a, adv: a + "ly" })),
  { adj: "happy", adv: "happily" }, { adj: "easy", adv: "easily" }, { adj: "angry", adv: "angrily" }, { adj: "terrible", adv: "terribly" },
  { adj: "good", adv: "well" }, { adj: "fast", adv: "fast" }, { adj: "hard", adv: "hard" },
];
const ROLES = [["singer", "sings"], ["driver", "drives"], ["dancer", "dances"], ["player", "plays"], ["writer", "writes"], ["swimmer", "swims"], ["runner", "runs"], ["speaker", "speaks"]];

/* ---------- some / any ---------- */
const SOME_ANY: [string, "some" | "any", string][] = [
  ["Have you got ___ brothers or sisters?", "any", "Frage → any"], ["I've got ___ apples in my bag.", "some", "bejahter Satz → some"],
  ["There isn't ___ milk in the fridge.", "any", "verneinter Satz → any"], ["Would you like ___ tea?", "some", "Angebot → some"],
  ["We haven't got ___ homework today.", "any", "verneinter Satz → any"], ["Can I have ___ water, please?", "some", "Bitte → some"],
  ["Are there ___ shops near your house?", "any", "Frage → any"], ["She bought ___ new clothes.", "some", "bejahter Satz → some"],
  ["I didn't see ___ animals in the forest.", "any", "verneinter Satz → any"], ["There are ___ nice cafés in London.", "some", "bejahter Satz → some"],
  ["Did you take ___ photos?", "any", "Frage → any"], ["My mum made ___ sandwiches for the trip.", "some", "bejahter Satz → some"],
];

/* ---------- Aufgaben ---------- */
export type EnTask = { type: string; prompt: string; question: string; accept: string[]; solution: string; options?: string[]; note?: string };
export type EnType = { id: string; name: string; tip: string; make: () => EnTask };
const Q = "Setze die richtige Form ein.";

export const EN_TYPES: EnType[] = [
  { id: "past_reg", name: "simple past: regelmäßig", tip: "Regelmäßige Verben: -ed anhängen. Achtung: e → -d (liked), Konsonant + y → -ied (tried), kurzer Vokal → Konsonant verdoppeln (stopped, planned), travel → travelled.",
    make: () => { const x = pick(REG), sj = pick(SUBJECTS), f = pastOf(x);
      return { type: "past_reg", prompt: `${pick(PAST_TIME)} ${lower(sj.s)} ___ (${x.v}) ${x.obj}.`, question: Q, accept: [f], solution: f }; } },
  { id: "past_irr", name: "simple past: unregelmäßig", tip: "Unregelmäßige Verben haben eine eigene Vergangenheitsform (go → went, see → saw). Die musst du lernen – übe sie auch unter „Unregelmäßige Verben“.",
    make: () => { const x = pick(IRR), sj = pick(SUBJECTS), f = pastOf(x);
      return { type: "past_irr", prompt: `${pick(PAST_TIME)} ${lower(sj.s)} ___ (${x.v}) ${x.obj}.`, question: Q, accept: [f], solution: f }; } },
  { id: "past_neg", name: "simple past: Verneinung", tip: "Verneinung im simple past: didn't + Grundform (He didn't go). Das Verb bleibt in der Grundform!",
    make: () => { const x = pick([...REG, ...IRR]), sj = pick(SUBJECTS);
      return { type: "past_neg", prompt: `${sj.s} ___ (not / ${x.v}) ${x.obj} ${pick(["yesterday", "last week", "on Sunday"])}.`, question: Q,
        accept: [`didn't ${x.v}`, `did not ${x.v}`], solution: `didn't ${x.v}`, note: "didn't + Grundform" }; } },
  { id: "past_q", name: "simple past: Fragen", tip: "Fragen im simple past: Did + Person + Grundform? (Did you see the film?)",
    make: () => { const x = pick([...REG, ...IRR]), sj = pick(SUBJECTS.filter((s) => s.s !== "I")), time = pick(["yesterday", "last weekend", "on Saturday"]);
      const sol = `Did ${lower(sj.s)} ${x.v} ${x.obj} ${time}?`;
      return { type: "past_q", prompt: `(${lower(sj.s)} / ${x.v} ${x.obj} / ${time})`, question: "Bilde eine Frage im simple past.", accept: [sol], solution: sol }; } },
  { id: "past_prog", name: "past progressive", tip: "past progressive: was/were + -ing-Form. I/he/she/it → was, you/we/they → were. Für Handlungen, die gerade im Gange waren.",
    make: () => { const x = pick([...REG, ...IRR].filter((y) => !MOMENT.has(y.v))), sj = pick(SUBJECTS), f = `${sj.was} ${ingOf(x)}`;
      return { type: "past_prog", prompt: `${pick(["At 8 o'clock yesterday", "When the phone rang,", "At that moment", "While it was raining,"])} ${lower(sj.s)} ___ (${x.v}) ${x.obj}.`, question: Q,
        accept: [f], solution: f }; } },
  { id: "pres_perf", name: "present perfect", tip: "present perfect: have/has + 3. Form (past participle). he/she/it → has. Signalwörter: already, just, never, ever, yet.",
    make: () => { const x = pick([...REG, ...IRR]), sj = pick(SUBJECTS), adv = Math.random() < 0.6 ? pick(PERFECT_ADV) : "";
      const aux = sj.third ? "has" : "have", f = `${aux}${adv ? " " + adv : ""} ${partOf(x)}`;
      return { type: "pres_perf", prompt: `${sj.s} ___ (${adv ? adv + " / " : ""}${x.v}) ${x.obj}.`, question: Q, accept: [f], solution: f }; } },
  { id: "tense", name: "simple past oder present perfect?", tip: "simple past bei abgeschlossener Zeit (yesterday, last week, ago, in 2020). present perfect bei already, just, never, ever, yet – wenn der Zeitpunkt nicht wichtig ist.",
    make: () => { const x = pick([...REG, ...IRR]), sj = pick(SUBJECTS); const perf = Math.random() < 0.5;
      const past = pastOf(x), pp = `${sj.third ? "has" : "have"} ${partOf(x)}`;
      const sentence = perf ? `${sj.s} ___ (${x.v}) ${x.obj} ${pick(["many times", "before"])}.` : `${sj.s} ___ (${x.v}) ${x.obj} ${pick(["yesterday", "last week", "two days ago", "in 2023"])}.`;
      return { type: "tense", prompt: sentence, question: "Welche Zeitform passt?", accept: [perf ? pp : past], solution: perf ? pp : past, options: [past, pp],
        note: perf ? "Kein Zeitpunkt in der Vergangenheit genannt → present perfect." : "Abgeschlossener Zeitpunkt in der Vergangenheit → simple past." }; } },
  { id: "compare", name: "Steigerung der Adjektive", tip: "Kurze Adjektive: -er / -est (bigger, biggest; happy → happier). Lange Adjektive: more / most (more beautiful). Unregelmäßig: good – better – best, bad – worse – worst.",
    make: () => {
      const adj = (name: string) => ADJ.find((x) => x.a === name)!;
      if (Math.random() < 0.5) {
        const [a, rest, adjs] = pick(SUP_PAIRS), x = adj(pick(adjs));
        return { type: "compare", prompt: `${a} is the ___ (${x.a}) ${rest}.`, question: Q, accept: [x.sup, `the ${x.sup}`], solution: x.sup };
      }
      const [a, b, adjs] = pick(COMP_PAIRS), x = adj(pick(adjs));
      return { type: "compare", prompt: `${a} is ___ (${x.a}) than ${b}.`, question: Q, accept: [x.comp], solution: x.comp };
    } },
  { id: "adverb", name: "Adverbien", tip: "Adverbien beschreiben, wie jemand etwas tut: Adjektiv + -ly (careful → carefully, happy → happily, terrible → terribly). Ausnahmen: good → well, fast → fast, hard → hard.",
    make: () => { const a = pick(ADV), [role, verb] = pick(ROLES), sj = pick(SUBJECTS.filter((s) => s.third && !/^(My|Our)/.test(s.s)));
      const art = /^[aeiou]/.test(a.adj) ? "an" : "a";
      return { type: "adverb", prompt: `${sj.s} is ${art} ${a.adj} ${role}. ${/^(He|She)$/.test(sj.s) ? sj.s : "She"} ${verb} ___.`, question: "Setze das Adverb ein.", accept: [a.adv], solution: a.adv }; } },
  { id: "some_any", name: "some oder any?", tip: "some in bejahten Sätzen, bei Angeboten und Bitten. any in Fragen und verneinten Sätzen.",
    make: () => { const [s, a, why] = pick(SOME_ANY);
      return { type: "some_any", prompt: s, question: "some oder any?", accept: [a], solution: a, options: ["some", "any"], note: why }; } },
];
export const enTypeKey = (id: string) => `eng:${id}`;
export const enTypeById = (id: string) => EN_TYPES.find((t) => t.id === id);

export function checkEn(given: string, t: { accept: string[] }): boolean {
  const g = normEn(given);
  return !!g && t.accept.some((a) => normEn(a) === g);
}
