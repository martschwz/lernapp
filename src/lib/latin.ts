// Latein-Grammatik (Roma, 1. Lernjahr): Formen werden aus Wortlisten erzeugt.
// Längenzeichen (ā, ē …) sind beim Eintippen freiwillig. Karteikasten pro Aufgabentyp: "lat:<typ>".

const strip = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").normalize("NFC");
export const normLat = (s: string) => strip(s).toLowerCase().replace(/[!?.,]/g, "").replace(/\s+/g, " ").trim();

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/* ---------- Verben ---------- */
type Conj = "a" | "e" | "i" | "dare";
type VerbEntry = { inf: string; de: string; conj: Conj };
const A = (inf: string, de: string): VerbEntry => ({ inf, de, conj: "a" });
const E = (inf: string, de: string): VerbEntry => ({ inf, de, conj: "e" });
const I = (inf: string, de: string): VerbEntry => ({ inf, de, conj: "i" });

export const LAT_VERBS: VerbEntry[] = [
  A("clāmāre", "rufen"), A("cōgitāre", "denken"), A("dubitāre", "zögern"), A("spectāre", "betrachten"), A("stāre", "stehen"),
  A("ōrāre", "bitten"), A("exspectāre", "erwarten"), A("properāre", "eilen"), A("intrāre", "betreten"), A("servāre", "retten"),
  A("rogāre", "fragen"), A("necāre", "töten"), A("narrāre", "erzählen"), A("parāre", "vorbereiten"), A("vocāre", "rufen"),
  A("superāre", "besiegen"), A("temptāre", "versuchen"), A("amāre", "lieben"), A("mūtāre", "verändern"), A("vītāre", "meiden"),
  A("appellāre", "nennen"), A("negāre", "verneinen"), A("probāre", "prüfen"), A("laborāre", "arbeiten"),
  E("vidēre", "sehen"), E("dēbēre", "müssen"), E("gaudēre", "sich freuen"), E("rīdēre", "lachen"), E("sedēre", "sitzen"),
  E("tenēre", "halten"), E("valēre", "gesund sein"), E("respondēre", "antworten"), E("prohibēre", "abhalten"), E("placēre", "gefallen"),
  E("pārēre", "gehorchen"), E("timēre", "fürchten"), E("movēre", "bewegen"), E("terrēre", "erschrecken"), E("tacēre", "schweigen"),
  I("venīre", "kommen"), I("reperīre", "finden"), I("aperīre", "öffnen"), I("audīre", "hören"), I("scīre", "wissen"), I("sentīre", "fühlen"),
  { inf: "dare", de: "geben", conj: "dare" },
];

export const PERSONS = ["1. Person Singular", "2. Person Singular", "3. Person Singular", "1. Person Plural", "2. Person Plural", "3. Person Plural"];
const PERS_DE = ["ich", "du", "er/sie/es", "wir", "ihr", "sie (mehrere)"];
const IRREG: Record<string, { de: string; forms: string[]; imp?: [string, string] }> = {
  esse: { de: "sein", forms: ["sum", "es", "est", "sumus", "estis", "sunt"], imp: ["es", "este"] },
  adesse: { de: "da sein", forms: ["adsum", "ades", "adest", "adsumus", "adestis", "adsunt"], imp: ["ades", "adeste"] },
  deesse: { de: "fehlen", forms: ["dēsum", "dēes", "deest", "dēsumus", "dēestis", "dēsunt"] },
  velle: { de: "wollen", forms: ["volō", "vīs", "vult", "volumus", "vultis", "volunt"] },
  nōlle: { de: "nicht wollen", forms: ["nōlō", "nōn vīs", "nōn vult", "nōlumus", "nōn vultis", "nōlunt"] },
};

/** Präsensformen (ich … sie) eines regelmäßigen Verbs. */
export function present(v: VerbEntry): string[] {
  const st = v.inf.slice(0, -3); // amāre → am, vidēre → vid, venīre → ven
  if (v.conj === "dare") return ["dō", "dās", "dat", "damus", "datis", "dant"];
  if (v.conj === "a") return [`${st}ō`, `${st}ās`, `${st}at`, `${st}āmus`, `${st}ātis`, `${st}ant`];
  if (v.conj === "e") return [`${st}eō`, `${st}ēs`, `${st}et`, `${st}ēmus`, `${st}ētis`, `${st}ent`];
  return [`${st}iō`, `${st}īs`, `${st}it`, `${st}īmus`, `${st}ītis`, `${st}iunt`];
}
export function imperative(v: VerbEntry): [string, string] {
  if (v.conj === "dare") return ["dā", "date"];
  const st = v.inf.slice(0, -2); // amā, vidē, venī
  return [st, `${st}te`];
}

/* ---------- Perfekt ---------- */
// Perfektstamm (1. Person Singular) der Verben aus der Liste; fehlt = regelmäßig (-āvī / -īvī).
const PERF: Record<string, string> = {
  stāre: "stetī", dare: "dedī",
  vidēre: "vīdī", dēbēre: "dēbuī", rīdēre: "rīsī", sedēre: "sēdī", tenēre: "tenuī", valēre: "valuī", respondēre: "respondī",
  prohibēre: "prohibuī", placēre: "placuī", pārēre: "pāruī", timēre: "timuī", movēre: "mōvī", terrēre: "terruī", tacēre: "tacuī",
  venīre: "vēnī", reperīre: "repperī", aperīre: "aperuī", sentīre: "sēnsī",
};
const PERF_IRREG: Record<string, { de: string; perf: string }> = {
  esse: { de: "sein", perf: "fuī" }, adesse: { de: "da sein", perf: "adfuī" }, deesse: { de: "fehlen", perf: "dēfuī" },
  velle: { de: "wollen", perf: "voluī" }, nōlle: { de: "nicht wollen", perf: "nōluī" },
};
export const PERF_ENDINGS = ["ī", "istī", "it", "imus", "istis", "ērunt"];
/** Verben mit Perfekt (gaudēre hat kein normales Perfekt und fehlt deshalb). */
export const PERF_VERBS: { inf: string; de: string; perf: string; pres?: string[] }[] = [
  ...LAT_VERBS.filter((v) => v.inf !== "gaudēre").map((v) => ({ inf: v.inf, de: v.de, perf: perfectStem(v.inf), pres: present(v) })),
  ...Object.entries(PERF_IRREG).map(([inf, d]) => ({ inf, de: d.de, perf: d.perf, pres: IRREG[inf].forms })),
];
function perfectStem(inf: string): string {
  if (PERF[inf]) return PERF[inf];
  if (inf.endsWith("āre")) return inf.slice(0, -3) + "āvī";
  if (inf.endsWith("īre")) return inf.slice(0, -3) + "īvī";
  return inf.slice(0, -3) + "uī";
}
/** Perfektformen (ich … sie), z. B. vocāvī, vocāvistī … */
export function perfect(perf1: string): string[] {
  const st = perf1.slice(0, -1);
  return PERF_ENDINGS.map((e) => st + e);
}

/* ---------- Nomen (a- und o-Deklination) ---------- */
type Noun = { nom: string; de: string; decl: "a" | "o"; sgOnly?: boolean };
const N = (nom: string, de: string, decl: "a" | "o", sgOnly = false): Noun => ({ nom, de, decl, sgOnly });
export const LAT_NOUNS: Noun[] = [
  N("puella", "das Mädchen", "a"), N("via", "der Weg", "a"), N("turba", "die Menge", "a"), N("taberna", "das Gasthaus", "a"),
  N("porta", "das Tor", "a"), N("fenestra", "das Fenster", "a"), N("pecūnia", "das Geld", "a", true), N("culpa", "die Schuld", "a"),
  N("sententia", "die Meinung", "a"), N("poena", "die Strafe", "a"), N("amīca", "die Freundin", "a"), N("silva", "der Wald", "a"),
  N("villa", "das Landhaus", "a"), N("victōria", "der Sieg", "a"), N("domina", "die Herrin", "a"), N("serva", "die Sklavin", "a"),
  N("īra", "der Zorn", "a", true), N("fuga", "die Flucht", "a", true),
  N("amīcus", "der Freund", "o"), N("dominus", "der Herr", "o"), N("servus", "der Sklave", "o"), N("equus", "das Pferd", "o"),
  N("medicus", "der Arzt", "o"), N("socius", "der Gefährte", "o"), N("gladius", "das Schwert", "o"), N("animus", "der Geist", "o"),
  N("campus", "das Feld", "o"), N("oculus", "das Auge", "o"), N("populus", "das Volk", "o", true),
];
export const CASES = ["Nominativ", "Genitiv", "Dativ", "Akkusativ", "Ablativ"] as const;
export type Case = (typeof CASES)[number];
const ENDINGS: Record<"a" | "o", { sg: string[]; pl: string[] }> = {
  a: { sg: ["a", "ae", "ae", "am", "ā"], pl: ["ae", "ārum", "īs", "ās", "īs"] },
  o: { sg: ["us", "ī", "ō", "um", "ō"], pl: ["ī", "ōrum", "īs", "ōs", "īs"] },
};
export function decline(n: Noun, c: number, pl: boolean): string {
  const stem = n.nom.slice(0, n.decl === "a" ? -1 : -2);
  return stem + ENDINGS[n.decl][pl ? "pl" : "sg"][c];
}

/* ---------- Präpositionen ---------- */
const PREPS: { p: string; de: string; cas: "Akk" | "Abl"; q?: string }[] = [
  { p: "ad", de: "zu, bei, nach, an", cas: "Akk" }, { p: "per", de: "durch", cas: "Akk" }, { p: "post", de: "hinter, nach", cas: "Akk" },
  { p: "ante", de: "vor", cas: "Akk" }, { p: "propter", de: "wegen", cas: "Akk" }, { p: "in", de: "in (… hinein)", cas: "Akk", q: "wohin?" },
  { p: "cum", de: "mit", cas: "Abl" }, { p: "dē", de: "über, von", cas: "Abl" }, { p: "ē/ex", de: "aus", cas: "Abl" }, { p: "in", de: "in, auf, bei", cas: "Abl", q: "wo?" },
];

/* ---------- Aufgaben ---------- */
export type LatOptions = { cases: number[]; persons: "all" | "third" };
export const DEFAULT_LAT: LatOptions = { cases: [0, 3, 4], persons: "all" };

export type LatTask = {
  type: string;
  prompt: string;      // z. B. "vocāre (rufen)"
  question: string;    // z. B. "Bilde: 3. Person Plural"
  accept: string[];    // richtige Antworten (beim Vergleich ohne Längenzeichen)
  solution: string;    // angezeigte Lösung
  options?: string[];  // Auswahl statt Eintippen
  note?: string;       // Erklärung nach der Antwort
};
export type LatType = { id: string; name: string; tip: string; make: (o: LatOptions) => LatTask };

const personIdx = (o: LatOptions) => (o.persons === "third" ? pick([2, 5]) : Math.floor(Math.random() * 6));

export const LAT_TYPES: LatType[] = [
  { id: "konj", name: "Verbformen bilden", tip: "a-Konjugation: -ō, -ās, -at, -āmus, -ātis, -ant · e-Konjugation: -eō, -ēs, -et … · i-Konjugation: -iō, -īs, -it, -īmus, -ītis, -iunt",
    make: (o) => {
      const v = pick(LAT_VERBS), k = personIdx(o), f = present(v)[k];
      return { type: "konj", prompt: `${v.inf} (${v.de})`, question: `Bilde: ${PERSONS[k]}`, accept: [f], solution: f, note: `${f} = ${PERS_DE[k]} …` };
    } },
  { id: "konj_best", name: "Verbformen bestimmen", tip: "Achte auf die Endung: -ō = ich, -s = du, -t = er/sie/es, -mus = wir, -tis = ihr, -nt = sie.",
    make: (o) => {
      const v = pick(LAT_VERBS), k = personIdx(o), f = present(v)[k];
      return { type: "konj_best", prompt: f, question: `Welche Form ist das? (von ${v.inf})`, accept: [PERSONS[k]], solution: PERSONS[k],
        options: o.persons === "third" ? [PERSONS[2], PERSONS[5]] : PERSONS };
    } },
  { id: "esse", name: "esse, velle, nōlle", tip: "Diese Verben sind unregelmäßig und müssen auswendig gelernt werden: sum, es, est, sumus, estis, sunt.",
    make: (o) => {
      const [inf, d] = pick(Object.entries(IRREG)), k = personIdx(o), f = d.forms[k];
      return { type: "esse", prompt: `${inf} (${d.de})`, question: `Bilde: ${PERSONS[k]}`, accept: [f], solution: f };
    } },
  { id: "imp", name: "Imperativ", tip: "Singular = Wortstamm (vocā!, vidē!, venī!), Plural = Stamm + -te (vocāte!).",
    make: () => {
      const pl = Math.random() < 0.5;
      const useEsse = Math.random() < 0.12;
      if (useEsse) { const f = pl ? "este" : "es"; return { type: "imp", prompt: "esse (sein)", question: `Befehl an ${pl ? "mehrere (Plural)" : "eine Person (Singular)"}`, accept: [f], solution: `${f}!` }; }
      const v = pick(LAT_VERBS), f = imperative(v)[pl ? 1 : 0];
      return { type: "imp", prompt: `${v.inf} (${v.de})`, question: `Befehl an ${pl ? "mehrere (Plural)" : "eine Person (Singular)"}`, accept: [f], solution: `${f}!` };
    } },
  { id: "perf_stamm", name: "Perfekt: Stammform", tip: "Perfekt = ich habe … / ich …te. a-Konjugation meist mit v (vocāre → vocāvī), e-Konjugation oft mit u (monēre → monuī). Viele Verben sind unregelmäßig: vidēre → vīdī, venīre → vēnī, dare → dedī, esse → fuī. Lerne sie mit den Stammformen aus der Vokabelliste.",
    make: () => {
      const v = pick(PERF_VERBS);
      return { type: "perf_stamm", prompt: `${v.inf} (${v.de})`, question: "Wie heißt das Perfekt in der 1. Person Singular (ich …)?", accept: [v.perf], solution: v.perf };
    } },
  { id: "perf", name: "Perfekt bilden", tip: "Perfektstamm + Endung: -ī, -istī, -it, -imus, -istis, -ērunt. Beispiel: vocāv-ī, vocāv-istī, vocāv-it, vocāv-imus, vocāv-istis, vocāv-ērunt.",
    make: (o) => {
      const v = pick(PERF_VERBS), k = personIdx(o), f = perfect(v.perf)[k];
      return { type: "perf", prompt: `${v.inf} (${v.de}) · Perfekt: ${v.perf}`, question: `Bilde: ${PERSONS[k]} Perfekt`, accept: [f], solution: f, note: `${f} = ${PERS_DE[k]} …` };
    } },
  { id: "perf_best", name: "Präsens oder Perfekt?", tip: "Perfekt erkennst du an den eigenen Endungen (-ī, -istī, -it, -imus, -istis, -ērunt) und am veränderten Stamm (oft v oder u: vocāv-, monu-).",
    make: (o) => {
      const v = pick(PERF_VERBS), k = personIdx(o), perf = Math.random() < 0.5;
      const f = perf ? perfect(v.perf)[k] : v.pres![k];
      if (Math.random() < 0.5) {
        const accept = [...(normLat(perfect(v.perf)[k]) === normLat(f) ? ["Perfekt"] : []), ...(normLat(v.pres![k]) === normLat(f) ? ["Präsens"] : [])];
        return { type: "perf_best", prompt: f, question: `Präsens oder Perfekt? (von ${v.inf})`, accept, solution: accept.join(" oder "), options: ["Präsens", "Perfekt"] };
      }
      const label = (t: string, i: number) => `${PERSONS[i]} ${t}`;
      const opts = (o.persons === "third" ? [2, 5] : [0, 1, 2, 3, 4, 5]).flatMap((i) => [label("Präsens", i), label("Perfekt", i)]);
      const accept = opts.filter((x) => { const [i, t] = [PERSONS.findIndex((p) => x.startsWith(p)), x.endsWith("Perfekt") ? "Perfekt" : "Präsens"];
        return normLat(t === "Perfekt" ? perfect(v.perf)[i] : v.pres![i]) === normLat(f); });
      return { type: "perf_best", prompt: f, question: `Bestimme die Form. (von ${v.inf})`, accept, solution: accept.join(" oder "), options: opts };
    } },
  { id: "dekl", name: "Nomen deklinieren", tip: "a-Deklination: -a, -ae, -ae, -am, -ā · Plural -ae, -ārum, -īs, -ās, -īs. o-Deklination: -us, -ī, -ō, -um, -ō · Plural -ī, -ōrum, -īs, -ōs, -īs.",
    make: (o) => {
      const n = pick(LAT_NOUNS), c = pick(o.cases), pl = !n.sgOnly && Math.random() < 0.5, f = decline(n, c, pl);
      return { type: "dekl", prompt: `${n.nom} (${n.de})`, question: `Bilde: ${CASES[c]} ${pl ? "Plural" : "Singular"}`, accept: [f], solution: f };
    } },
  { id: "dekl_best", name: "Kasus bestimmen", tip: "Manche Endungen sind mehrdeutig, z. B. puellae (Gen./Dat. Sg. oder Nom. Pl.) oder -īs (Dat./Abl. Pl.).",
    make: (o) => {
      const n = pick(LAT_NOUNS), c = pick(o.cases), pl = !n.sgOnly && Math.random() < 0.5, f = decline(n, c, pl);
      const label = (ci: number, p: boolean) => `${CASES[ci]} ${p ? "Plural" : "Singular"}`;
      const all = o.cases.flatMap((ci) => [label(ci, false), ...(n.sgOnly ? [] : [label(ci, true)])]);
      const accept = o.cases.flatMap((ci) => [false, true].filter((p) => !(p && n.sgOnly) && decline(n, ci, p) === f).map((p) => label(ci, p)));
      return { type: "dekl_best", prompt: f, question: `Welcher Fall ist das? (von ${n.nom})`, accept, solution: accept.join(" oder "), options: all,
        note: accept.length > 1 ? "Diese Form ist mehrdeutig, jede der genannten Möglichkeiten ist richtig." : undefined };
    } },
  { id: "praep", name: "Präpositionen", tip: "Mit Akkusativ: ad, per, post, ante, propter, in (wohin?). Mit Ablativ: cum, dē, ē/ex, in (wo?).",
    make: () => {
      const pr = pick(PREPS), n = pick(LAT_NOUNS.filter((x) => !x.sgOnly)), c = pr.cas === "Akk" ? 3 : 4;
      const pre = pr.p === "ē/ex" ? "ex" : pr.p;
      const f = `${pre} ${decline(n, c, false)}`;
      return { type: "praep", prompt: `${pr.p}${pr.q ? ` (${pr.q})` : ""} + ${n.nom}`, question: "Setze das Nomen in den richtigen Fall (Singular).",
        accept: pr.p === "ē/ex" ? [f, `ē ${decline(n, c, false)}`] : [f], solution: f, note: `${pr.p} steht mit dem ${pr.cas === "Akk" ? "Akkusativ" : "Ablativ"} (${pr.de}).` };
    } },
];
export const latTypeKey = (id: string) => `lat:${id}`;
export const latTypeById = (id: string) => LAT_TYPES.find((t) => t.id === id);

export function checkLat(given: string, t: LatTask): boolean {
  const g = normLat(given);
  return !!g && t.accept.some((a) => normLat(a) === g);
}
