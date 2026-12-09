// Deutsch-Grammatik (Klasse 6, Baden-Württemberg): Wortarten und Wortgruppen untersuchen.
// Sätze stammen aus einer festen, geprüften Sammlung; Formen werden aus Tabellen gebildet.
// "**Wort**" im Aufgabentext wird in der Abfrage hervorgehoben. Karteikasten: "deu:<typ>".

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export const normDe = (s: string) => s.toLowerCase().replace(/[.!?,;:"„“]/g, "").replace(/\s+/g, " ").trim();

/* ---------- Satzsammlung mit Wortarten (und bei Nomen: Genus, Numerus, Kasus) ---------- */
// Format je Wort: "Wort|Wortart" oder bei Nomen "Wort|N|Genus|Numerus|Kasus". "-" = wird nicht abgefragt.
const S = (...w: string[]) => w;
const SENTENCES: string[][] = [
  S("Der|Art", "kleine|Adj", "Hund|N|m|Sg|Nom", "läuft|V", "schnell|Adj", "über|Präp", "die|Art", "Wiese|N|f|Sg|Akk"),
  S("Meine|Art", "Schwester|N|f|Sg|Nom", "schenkt|V", "mir|Pron", "ein|Art", "spannendes|Adj", "Buch|N|n|Sg|Akk"),
  S("Wir|Pron", "spielen|V", "nach|Präp", "der|Art", "Schule|N|f|Sg|Dat", "im|-", "Garten|N|m|Sg|Dat"),
  S("Die|Art", "Kinder|N|n|Pl|Nom", "bauen|V", "eine|Art", "hohe|Adj", "Burg|N|f|Sg|Akk", "aus|Präp", "Sand|N|m|Sg|Dat"),
  S("Er|Pron", "gibt|V", "dem|Art", "Lehrer|N|m|Sg|Dat", "das|Art", "alte|Adj", "Heft|N|n|Sg|Akk"),
  S("Wegen|Präp", "des|Art", "Regens|N|m|Sg|Gen", "bleiben|V", "wir|Pron", "heute|-", "zu|-", "Hause|-"),
  S("Das|Art", "Auto|N|n|Sg|Nom", "des|Art", "Nachbarn|N|m|Sg|Gen", "ist|V", "rot|Adj"),
  S("Ich|Pron", "helfe|V", "meinen|Art", "Eltern|N|-|Pl|Dat", "beim|-", "Kochen|N|n|Sg|Dat"),
  S("Unsere|Art", "Katze|N|f|Sg|Nom", "schläft|V", "gern|-", "auf|Präp", "dem|Art", "warmen|Adj", "Sofa|N|n|Sg|Dat"),
  S("Lena|N|f|Sg|Nom", "schreibt|V", "ihrer|Art", "Freundin|N|f|Sg|Dat", "einen|Art", "langen|Adj", "Brief|N|m|Sg|Akk"),
  S("Seit|Präp", "gestern|-", "hat|V", "er|Pron", "einen|Art", "neuen|Adj", "Ball|N|m|Sg|Akk"),
  S("Sie|Pron", "wartet|V", "vor|Präp", "dem|Art", "Kino|N|n|Sg|Dat", "auf|Präp", "ihre|Art", "Freunde|N|m|Pl|Akk"),
  S("Der|Art", "Ausflug|N|m|Sg|Nom", "der|Art", "Klasse|N|f|Sg|Gen", "war|V", "sehr|-", "lustig|Adj"),
  S("Trotz|Präp", "der|Art", "Kälte|N|f|Sg|Gen", "gehen|V", "die|Art", "Jungen|N|m|Pl|Nom", "ins|-", "Schwimmbad|N|n|Sg|Akk"),
  S("Opa|N|m|Sg|Nom", "erzählt|V", "uns|Pron", "eine|Art", "lustige|Adj", "Geschichte|N|f|Sg|Akk"),
  S("Diese|Art", "Blumen|N|f|Pl|Nom", "duften|V", "herrlich|Adj"),
  S("Mit|Präp", "dem|Art", "Fahrrad|N|n|Sg|Dat", "fahre|V", "ich|Pron", "zur|-", "Schule|N|f|Sg|Dat"),
  S("Die|Art", "Lehrerin|N|f|Sg|Nom", "lobt|V", "die|Art", "fleißigen|Adj", "Schülerinnen|N|f|Pl|Akk"),
];
type Tok = { w: string; tag: string; g?: string; n?: string; k?: string };
const parsed: Tok[][] = SENTENCES.map((s) => s.map((x) => { const [w, tag, g, n, k] = x.split("|"); return { w, tag, g, n, k }; }));
const sentenceWith = (toks: Tok[], i: number) => toks.map((t, j) => (j === i ? `**${t.w}**` : t.w)).join(" ") + ".";

export const WORTARTEN: Record<string, string> = { N: "Nomen", V: "Verb", Adj: "Adjektiv", Art: "Artikelwort", Pron: "Pronomen", Präp: "Präposition" };
const GENUS: Record<string, string> = { m: "maskulin", f: "feminin", n: "neutrum" };
const NUMERUS: Record<string, string> = { Sg: "Singular", Pl: "Plural" };
const KASUS: Record<string, string> = { Nom: "Nominativ", Gen: "Genitiv", Dat: "Dativ", Akk: "Akkusativ" };

/* ---------- Adjektive steigern ---------- */
const ADJ: [string, string, string][] = [
  ["groß", "größer", "größten"], ["klein", "kleiner", "kleinsten"], ["alt", "älter", "ältesten"], ["jung", "jünger", "jüngsten"],
  ["lang", "länger", "längsten"], ["kurz", "kürzer", "kürzesten"], ["warm", "wärmer", "wärmsten"], ["kalt", "kälter", "kältesten"],
  ["stark", "stärker", "stärksten"], ["schnell", "schneller", "schnellsten"], ["laut", "lauter", "lautesten"], ["leise", "leiser", "leisesten"],
  ["schön", "schöner", "schönsten"], ["klug", "klüger", "klügsten"], ["hoch", "höher", "höchsten"], ["nah", "näher", "nächsten"],
  ["gut", "besser", "besten"], ["viel", "mehr", "meisten"], ["dunkel", "dunkler", "dunkelsten"], ["teuer", "teurer", "teuersten"],
  ["spannend", "spannender", "spannendsten"], ["heiß", "heißer", "heißesten"], ["arm", "ärmer", "ärmsten"], ["hübsch", "hübscher", "hübschesten"],
];

/* ---------- Verben und Tempus ---------- */
type Verb = { inf: string; pres: string[]; past: string[]; part: string; aux: "haben" | "sein" };
const weak = (inf: string, aux: "haben" | "sein" = "haben"): Verb => {
  const st = inf.slice(0, -2);
  return { inf, aux, part: `ge${st}t`, pres: [`${st}e`, `${st}st`, `${st}t`, `${st}en`, `${st}t`, `${st}en`],
    past: [`${st}te`, `${st}test`, `${st}te`, `${st}ten`, `${st}tet`, `${st}ten`] };
};
const V = (inf: string, pres: string, past: string, part: string, aux: "haben" | "sein"): Verb => ({ inf, pres: pres.split(" "), past: past.split(" "), part, aux });
export const DE_VERBS: Verb[] = [
  weak("spielen"), weak("lachen"), weak("malen"), weak("kaufen"), weak("machen"), weak("lernen"), weak("wohnen"), weak("fragen"), weak("holen"), weak("hören"),
  V("gehen", "gehe gehst geht gehen geht gehen", "ging gingst ging gingen gingt gingen", "gegangen", "sein"),
  V("laufen", "laufe läufst läuft laufen lauft laufen", "lief liefst lief liefen lieft liefen", "gelaufen", "sein"),
  V("fahren", "fahre fährst fährt fahren fahrt fahren", "fuhr fuhrst fuhr fuhren fuhrt fuhren", "gefahren", "sein"),
  V("sehen", "sehe siehst sieht sehen seht sehen", "sah sahst sah sahen saht sahen", "gesehen", "haben"),
  V("lesen", "lese liest liest lesen lest lesen", "las last las lasen last lasen", "gelesen", "haben"),
  V("schreiben", "schreibe schreibst schreibt schreiben schreibt schreiben", "schrieb schriebst schrieb schrieben schriebt schrieben", "geschrieben", "haben"),
  V("kommen", "komme kommst kommt kommen kommt kommen", "kam kamst kam kamen kamt kamen", "gekommen", "sein"),
  V("finden", "finde findest findet finden findet finden", "fand fandest fand fanden fandet fanden", "gefunden", "haben"),
  V("singen", "singe singst singt singen singt singen", "sang sangst sang sangen sangt sangen", "gesungen", "haben"),
  V("nehmen", "nehme nimmst nimmt nehmen nehmt nehmen", "nahm nahmst nahm nahmen nahmt nahmen", "genommen", "haben"),
  V("essen", "esse isst isst essen esst essen", "aß aßest aß aßen aßt aßen", "gegessen", "haben"),
  V("schwimmen", "schwimme schwimmst schwimmt schwimmen schwimmt schwimmen", "schwamm schwammst schwamm schwammen schwammt schwammen", "geschwommen", "sein"),
  V("bleiben", "bleibe bleibst bleibt bleiben bleibt bleiben", "blieb bliebst blieb blieben bliebt blieben", "geblieben", "sein"),
  V("springen", "springe springst springt springen springt springen", "sprang sprangst sprang sprangen sprangt sprangen", "gesprungen", "sein"),
  V("sein", "bin bist ist sind seid sind", "war warst war waren wart waren", "gewesen", "sein"),
  V("haben", "habe hast hat haben habt haben", "hatte hattest hatte hatten hattet hatten", "gehabt", "haben"),
];
const AUX = {
  haben: { pres: "habe hast hat haben habt haben".split(" "), past: "hatte hattest hatte hatten hattet hatten".split(" ") },
  sein: { pres: "bin bist ist sind seid sind".split(" "), past: "war warst war waren wart waren".split(" ") },
};
const WERDEN = "werde wirst wird werden werdet werden".split(" ");
export const TEMPORA = ["Präsens", "Präteritum", "Perfekt", "Plusquamperfekt", "Futur I", "Futur II"] as const;
export const PERS = ["1. Person Singular", "2. Person Singular", "3. Person Singular", "1. Person Plural", "2. Person Plural", "3. Person Plural"];
const PRON = ["ich", "du", "er", "wir", "ihr", "sie"];

/** Verbform ohne Pronomen, z. B. tempusForm(gehen, 3, 2) = "ist gegangen". */
export function tempusForm(v: Verb, tempus: number, person: number): string {
  switch (tempus) {
    case 0: return v.pres[person];
    case 1: return v.past[person];
    case 2: return `${AUX[v.aux].pres[person]} ${v.part}`;
    case 3: return `${AUX[v.aux].past[person]} ${v.part}`;
    case 4: return `${WERDEN[person]} ${v.inf}`;
    default: return `${WERDEN[person]} ${v.part} ${v.aux}`;
  }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ---------- Kleine Satzsammlungen ---------- */
const GRUPPEN: [string, string][] = [
  ["**Der alte Mann** füttert die Tauben.", "Nominalgruppe"], ["Wir sehen **einen sehr großen Hund**.", "Nominalgruppe"],
  ["Ich lese **das Buch meines Bruders**.", "Nominalgruppe"], ["**Die neue Schülerin aus Hamburg** sitzt neben mir.", "Nominalgruppe"],
  ["Der Kuchen ist **sehr lecker**.", "Adjektivgruppe"], ["Lena ist **stolz auf ihre Note**.", "Adjektivgruppe"],
  ["Das Wasser war **ziemlich kalt**.", "Adjektivgruppe"], ["Tom ist **ganz müde vom Training**.", "Adjektivgruppe"],
  ["Die Katze liegt **auf dem Sofa**.", "Präpositionalgruppe"], ["**Nach der Schule** spielen wir Fußball.", "Präpositionalgruppe"],
  ["Wir fahren **mit dem Bus** in die Stadt.", "Präpositionalgruppe"], ["Sie wartet **wegen des Regens** im Haus.", "Präpositionalgruppe"],
  ["Er möchte **einen Brief schreiben**.", "Verbgruppe"], ["Wir wollen **morgen ins Kino gehen**.", "Verbgruppe"],
  ["Lena kann **sehr schnell laufen**.", "Verbgruppe"], ["Ich will **das Fenster öffnen**.", "Verbgruppe"],
];
const PRAEP: [string, string][] = [
  ["Das Buch liegt **auf** dem Tisch.", "lokal (Ort)"], ["**Nach** dem Essen putzen wir die Zähne.", "temporal (Zeit)"],
  ["**Wegen** des Sturms fällt die Schule aus.", "kausal (Grund)"], ["Sie singt **mit** großer Freude.", "modal (Art und Weise)"],
  ["Wir treffen uns **vor** dem Kino.", "lokal (Ort)"], ["**Vor** dem Frühstück joggt Papa.", "temporal (Zeit)"],
  ["**Aus** Angst blieb er stehen.", "kausal (Grund)"], ["**Ohne** Hilfe schaffte sie es.", "modal (Art und Weise)"],
  ["Der Ball rollt **unter** das Auto.", "lokal (Ort)"], ["**Seit** Montag ist er krank.", "temporal (Zeit)"],
  ["**Dank** deiner Hilfe hat es geklappt.", "kausal (Grund)"], ["Er schreibt **mit** einem Füller.", "modal (Art und Weise)"],
  ["**Während** der Pause essen wir.", "temporal (Zeit)"], ["Der Hund schläft **neben** dem Ofen.", "lokal (Ort)"],
];
const DEMO: [string, string][] = [
  ["**Dieses** Buch gefällt mir.", "Demonstrativartikel"], ["**Diese** Jacke ist neu.", "Demonstrativartikel"],
  ["**Jener** Tag war besonders schön.", "Demonstrativartikel"], ["Welches Eis willst du? – **Dieses** hier.", "Demonstrativpronomen"],
  ["**Den** kenne ich nicht.", "Demonstrativpronomen"], ["Kennst du Lena? – Ja, **die** ist in meiner Klasse.", "Demonstrativpronomen"],
  ["**Das** habe ich nicht gewusst.", "Demonstrativpronomen"], ["Das ist der Junge, **der** neben mir wohnt.", "Relativpronomen"],
  ["Ich mag das Buch, **das** du mir geschenkt hast.", "Relativpronomen"], ["Die Frau, **die** dort steht, ist meine Lehrerin.", "Relativpronomen"],
  ["Das ist der Ball, mit **dem** wir spielen.", "Relativpronomen"], ["**Der** Hund bellt laut.", "bestimmter Artikel"],
  ["Siehst du **die** Katze?", "bestimmter Artikel"],
];
const JUNKT: [string, string][] = [
  ["Ich lese ein Buch **und** mein Bruder spielt.", "Konjunktion"], ["Wir gehen ins Kino **oder** wir bleiben zu Hause.", "Konjunktion"],
  ["Sie ist müde, **aber** sie lernt weiter.", "Konjunktion"], ["Er bleibt zu Hause, **denn** er ist krank.", "Konjunktion"],
  ["Nicht ich, **sondern** du bist dran.", "Konjunktion"], ["Er bleibt zu Hause, **weil** er krank ist.", "Subjunktion"],
  ["Ich weiß, **dass** du recht hast.", "Subjunktion"], ["**Wenn** es regnet, nehmen wir den Bus.", "Subjunktion"],
  ["Sie lernt, **obwohl** sie müde ist.", "Subjunktion"], ["**Als** es dunkel wurde, gingen wir heim.", "Subjunktion"],
  ["Sie fragt, **ob** wir mitkommen.", "Subjunktion"], ["Tom ist größer **als** sein Bruder.", "Adjunktion"],
  ["Lena rennt so schnell **wie** ein Reh.", "Adjunktion"], ["Er kämpft **wie** ein Löwe.", "Adjunktion"],
  ["Mia ist älter **als** ich.", "Adjunktion"],
];
const FILL: [string, string][] = [
  ["Ich gehe nicht raus, ___ es regnet.", "weil"], ["Wir essen Pizza ___ trinken Saft.", "und"], ["Mia ist kleiner ___ Lena.", "als"],
  ["Tom ist so alt ___ Paul.", "wie"], ["Ich hoffe, ___ du kommst.", "dass"], ["Sie mag kein Eis, ___ lieber Kuchen.", "sondern"],
  ["___ ich nach Hause komme, mache ich Hausaufgaben.", "Wenn"], ["Er geht zur Schule, ___ er Fieber hat.", "obwohl"],
  ["Weißt du, ___ morgen Sport ist?", "ob"], ["Ich bin müde, ___ ich gehe noch nicht ins Bett.", "aber"],
];
const JUNKTOREN = ["und", "oder", "aber", "denn", "sondern", "weil", "dass", "wenn", "obwohl", "als", "wie", "ob"];
const VERGL_THINGS: [string, string][] = [["Mein Fahrrad", "dein Fahrrad"], ["Unser Hund", "eure Katze"], ["Der Film", "das Buch"], ["Tom", "sein Bruder"], ["Die Wiese", "der Garten"], ["Heute", "gestern"]];

/* ---------- Aufgabentypen ---------- */
export type DeTask = { type: string; prompt: string; question: string; accept: string[]; solution: string; options?: string[]; note?: string };
export type DeType = { id: string; name: string; tip: string; make: () => DeTask };

export const DE_TYPES: DeType[] = [
  { id: "wortart", name: "Wortarten bestimmen", tip: "Nomen: großgeschrieben, Begleiter möglich. Verb: wird konjugiert. Adjektiv: beschreibt, wie etwas ist, lässt sich steigern. Artikelwort: begleitet ein Nomen (der, ein, mein, dieser). Pronomen: steht für ein Nomen (er, mir, uns). Präposition: zeigt Verhältnisse an (auf, mit, wegen).",
    make: () => { const toks = pick(parsed); const idx = toks.map((t, i) => (WORTARTEN[t.tag] ? i : -1)).filter((i) => i >= 0); const i = pick(idx);
      const a = WORTARTEN[toks[i].tag];
      return { type: "wortart", prompt: sentenceWith(toks, i), question: "Welche Wortart hat das markierte Wort?", accept: [a], solution: a, options: Object.values(WORTARTEN) }; } },
  { id: "nomen", name: "Genus, Numerus, Kasus", tip: "Genus: maskulin (der), feminin (die), neutrum (das). Numerus: Singular oder Plural. Kasus erfragen: Wer/Was? = Nominativ, Wessen? = Genitiv, Wem? = Dativ, Wen/Was? = Akkusativ.",
    make: () => { const all = parsed.flatMap((toks) => toks.map((t, i) => ({ toks, i, t })).filter((x) => x.t.tag === "N")); const { toks, i, t } = pick(all);
      const what = pick(t.g && t.g !== "-" ? ["g", "n", "k", "k"] : ["n", "k", "k"]);
      if (what === "g") return { type: "nomen", prompt: sentenceWith(toks, i), question: "Welches Genus hat das markierte Nomen?", accept: [GENUS[t.g!]], solution: GENUS[t.g!], options: Object.values(GENUS) };
      if (what === "n") return { type: "nomen", prompt: sentenceWith(toks, i), question: "Welcher Numerus?", accept: [NUMERUS[t.n!]], solution: NUMERUS[t.n!], options: Object.values(NUMERUS) };
      return { type: "nomen", prompt: sentenceWith(toks, i), question: "In welchem Kasus steht das markierte Nomen?", accept: [KASUS[t.k!]], solution: KASUS[t.k!], options: Object.values(KASUS) }; } },
  { id: "steigern", name: "Adjektive steigern", tip: "Positiv (groß), Komparativ (größer), Superlativ (am größten). Achtung, unregelmäßig: gut – besser – am besten, viel – mehr – am meisten, hoch – höher – am höchsten.",
    make: () => { const [p, k, s] = pick(ADJ); const sup = Math.random() < 0.5;
      return sup ? { type: "steigern", prompt: p, question: "Bilde den Superlativ.", accept: [`am ${s}`, s], solution: `am ${s}` }
        : { type: "steigern", prompt: p, question: "Bilde den Komparativ.", accept: [k], solution: k }; } },
  { id: "tempus_bilden", name: "Tempusformen bilden", tip: "Perfekt: haben/sein (Präsens) + Partizip II. Plusquamperfekt: hatte/war + Partizip II. Futur I: werden + Infinitiv. Futur II: werden + Partizip II + haben/sein.",
    make: () => { const v = pick(DE_VERBS), t = Math.floor(Math.random() * 6), p = Math.floor(Math.random() * 6); const f = tempusForm(v, t, p);
      const pron = p === 2 ? ["er", "sie", "es"] : [PRON[p]];
      return { type: "tempus_bilden", prompt: `${v.inf} – ${PRON[p] === "er" ? "er/sie/es" : PRON[p]}`, question: `Bilde das ${TEMPORA[t]}.`, accept: [f, ...pron.map((x) => `${x} ${f}`)], solution: `${pron[0]} ${f}` }; } },
  { id: "verb_best", name: "Tempus und Person bestimmen", tip: "Tempus: Schau auf das Hilfsverb (hat/ist = Perfekt, hatte/war = Plusquamperfekt, wird = Futur). Person und Numerus erkennst du am Pronomen und an der Endung.",
    make: () => { const v = pick(DE_VERBS), t = Math.floor(Math.random() * 6), p = Math.floor(Math.random() * 6);
      const sentence = `${cap(PRON[p])} ${tempusForm(v, t, p)}.`;
      return Math.random() < 0.6
        ? { type: "verb_best", prompt: sentence, question: "Welches Tempus ist das?", accept: [TEMPORA[t]], solution: TEMPORA[t], options: [...TEMPORA] }
        : { type: "verb_best", prompt: sentence, question: "Welche Person und welcher Numerus?", accept: [PERS[p]], solution: PERS[p], options: PERS }; } },
  { id: "wortgruppe", name: "Wortgruppen bestimmen", tip: "Der Kern bestimmt die Wortgruppe: Nomen → Nominalgruppe, Adjektiv → Adjektivgruppe, Präposition am Anfang → Präpositionalgruppe, Verb (mit Ergänzungen) → Verbgruppe.",
    make: () => { const [s, a] = pick(GRUPPEN);
      return { type: "wortgruppe", prompt: s, question: "Welche Wortgruppe ist markiert?", accept: [a], solution: a, options: ["Nominalgruppe", "Adjektivgruppe", "Präpositionalgruppe", "Verbgruppe"] }; } },
  { id: "praep", name: "Präpositionen: Funktion", tip: "lokal = Ort (Wo? Wohin?), temporal = Zeit (Wann? Seit wann?), kausal = Grund (Warum?), modal = Art und Weise (Wie? Womit?).",
    make: () => { const [s, a] = pick(PRAEP);
      return { type: "praep", prompt: s, question: "Welche Funktion hat die markierte Präposition?", accept: [a], solution: a, options: ["lokal (Ort)", "temporal (Zeit)", "kausal (Grund)", "modal (Art und Weise)"] }; } },
  { id: "demo", name: "Demonstrativ- und Relativpronomen", tip: "Demonstrativartikel steht vor einem Nomen (dieses Buch). Demonstrativpronomen steht allein für ein Nomen (Dieses hier. Den kenne ich.). Relativpronomen leitet einen Relativsatz ein und bezieht sich auf ein Nomen davor (der Junge, der …).",
    make: () => { const [s, a] = pick(DEMO);
      return { type: "demo", prompt: s, question: "Was ist das markierte Wort?", accept: [a], solution: a, options: ["Demonstrativartikel", "Demonstrativpronomen", "Relativpronomen", "bestimmter Artikel"] }; } },
  { id: "junktion", name: "Konjunktion, Subjunktion, Adjunktion", tip: "Konjunktion (und, oder, aber, denn, sondern) verbindet Gleichrangiges. Subjunktion (weil, dass, wenn, obwohl, als, ob) leitet einen Nebensatz ein, das Verb steht am Ende. Adjunktion (wie, als) bildet mit einem Wort eine Adjunktorgruppe, z. B. beim Vergleich.",
    make: () => { const [s, a] = pick(JUNKT);
      return { type: "junktion", prompt: s, question: "Welche Junktion ist markiert?", accept: [a], solution: a, options: ["Konjunktion", "Subjunktion", "Adjunktion"] }; } },
  { id: "junktion_fill", name: "Mit Junktionen verknüpfen", tip: "Überlege, was der Satz ausdrücken soll: Grund (weil), Gegensatz (aber, obwohl), Bedingung (wenn), Vergleich (als, wie).",
    make: () => { const [s, a] = pick(FILL); const others = shuffle(JUNKTOREN.filter((j) => j.toLowerCase() !== a.toLowerCase())).slice(0, 3);
      const opts = shuffle([a, ...others.map((o) => (a[0] === a[0].toUpperCase() ? cap(o) : o))]);
      return { type: "junktion_fill", prompt: s, question: "Welches Wort passt in die Lücke?", accept: [a], solution: a, options: opts }; } },
  { id: "vergleich", name: "Vergleiche mit als und wie", tip: "Gleichheit: so + Positiv + wie (so groß wie). Ungleichheit: Komparativ + als (größer als). Falsch ist: größer wie.",
    make: () => { const [p, k] = pick(ADJ.filter(([x]) => x !== "viel")); const [a, b] = pick(VERGL_THINGS); const same = Math.random() < 0.5;
      const sol = same ? `so ${p} wie` : `${k} als`;
      return { type: "vergleich", prompt: `${a} ist ___ ${b}. (${p}, ${same ? "gleich" : "ungleich"})`, question: "Wie heißt der Vergleich richtig?", accept: [sol], solution: sol,
        options: shuffle([`so ${p} wie`, `${k} als`, `${k} wie`, `so ${p} als`]) }; } },
];
export const deTypeKey = (id: string) => `deu:${id}`;
export const deTypeById = (id: string) => DE_TYPES.find((t) => t.id === id);
export const checkDe = (given: string, t: { accept: string[] }) => { const g = normDe(given); return !!g && t.accept.some((a) => normDe(a) === g); };
