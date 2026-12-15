// Bruch- und Dezimalrechnen (Klasse 6, Reihenfolge nach Lambacher Schweizer 6 BW).
// Aufgaben werden immer neu erzeugt; der Karteikasten merkt sich den Stand pro Aufgabentyp ("frac:<typ>").
// Im Aufgabentext steht ein Bruch als [3/4], eine gemischte Zahl als [2 3/4], negativ als [-3/4].

export type Frac = { n: number; d: number }; // d > 0, Vorzeichen im Zähler

export const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);
export const F = (n: number, d = 1): Frac => (d < 0 ? { n: -n, d: -d } : { n, d });
export const red = (f: Frac): Frac => { const g = gcd(f.n, f.d); return F(f.n / g, f.d / g); };
export const add = (a: Frac, b: Frac) => red(F(a.n * b.d + b.n * a.d, a.d * b.d));
export const sub = (a: Frac, b: Frac) => add(a, F(-b.n, b.d));
export const mul = (a: Frac, b: Frac) => red(F(a.n * b.n, a.d * b.d));
export const div = (a: Frac, b: Frac) => mul(a, F(b.d, b.n));
export const eq = (a: Frac, b: Frac) => a.n * b.d === b.n * a.d;
export const cmp = (a: Frac, b: Frac) => Math.sign(a.n * b.d - b.n * a.d);

/** Bruch als Text-Markup, z. B. [3/4]; ganze Zahlen ohne Klammern. mixed: als gemischte Zahl. */
export function fmt(f: Frac, mixed = false): string {
  const r = red(f);
  if (r.d === 1) return r.n < 0 ? `(${r.n})` : String(r.n);
  const sign = r.n < 0 ? "-" : "";
  const a = Math.abs(r.n);
  if (mixed && a > r.d) return `[${sign}${Math.floor(a / r.d)} ${a % r.d}/${r.d}]`;
  return `[${sign}${a}/${r.d}]`;
}
/** Für Zusammenfassungen ohne Bruchdarstellung. */
export const plain = (s: string) => s.replace(/\[(-?)(?:(\d+) )?(\d+)\/(\d+)\]/g, (_, m, w, n, d) => `${m}${w ? w + " " : ""}${n}/${d}`);

/** Dezimalzahl deutsch formatieren (ohne Rundungsfehler). */
export function dec(x: number): string {
  const r = Math.round(x * 1e6) / 1e6;
  return String(r).replace("-", "−").replace(".", ",");
}

const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** Zufälliger echter, gekürzter Bruch mit Nenner aus der Liste. */
function properFrac(dens: number[]): Frac {
  for (;;) { const d = pick(dens); const n = rnd(1, d - 1); if (gcd(n, d) === 1) return F(n, d); }
}

export type Answer =
  | { kind: "frac"; value: Frac; fixedDen?: number; form?: "mixed" | "improper" }
  | { kind: "num"; value: number }
  | { kind: "cmp"; value: -1 | 0 | 1 };

export type Task = { type: string; prompt: string; question: string; answer: Answer; steps?: string[] };

export type TaskType = { id: string; chapter: string; name: string; tip: string; make: () => Task };

const T = (id: string, chapter: string, name: string, tip: string, make: () => Omit<Task, "type">): TaskType =>
  ({ id, chapter, name, tip, make: () => ({ type: id, ...make() }) });

export const CHAPTERS = [
  { id: "I", title: "I Rationale Zahlen" },
  { id: "II", title: "II Addieren und Subtrahieren" },
  { id: "IV", title: "IV Multiplizieren und Dividieren" },
];

/* ---------- Größen ---------- */
type SizeUnit = { big: string; small: string; f: number };
const SIZES: SizeUnit[] = [
  { big: "km", small: "m", f: 1000 }, { big: "m", small: "cm", f: 100 }, { big: "m", small: "dm", f: 10 }, { big: "cm", small: "mm", f: 10 },
  { big: "kg", small: "g", f: 1000 }, { big: "t", small: "kg", f: 1000 }, { big: "€", small: "ct", f: 100 }, { big: "h", small: "min", f: 60 },
];
/** Wert mit Einheit; Euro immer mit zwei Nachkommastellen. */
const withUnit = (x: number, u: string) => (u === "€" ? `${x.toFixed(2).replace(".", ",")} €` : `${dec(x)} ${u}`);
/** Einheitenpaar und ein Wert in der kleinen Einheit (bei Stunden nur Viertel, damit es glatt aufgeht). */
function pickSize(): [SizeUnit, null, number] {
  const u = pick(SIZES);
  if (u.f === 60) return [u, null, rnd(1, 20) * 15];
  const n = u.f === 10 ? rnd(11, 999) : rnd(1, 99) * pick([1, 10, 10, 100]) + (Math.random() < 0.3 ? rnd(1, 9) : 0);
  return [u, null, n];
}

export const TYPES: TaskType[] = [
  // ---------- Kapitel I ----------
  T("anteil", "I", "Anteile berechnen", "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", () => {
    const f = properFrac([2, 3, 4, 5, 6, 8, 10]);
    const whole = f.d * rnd(2, 12);
    const unit = pick(["€", "kg", "m", "Schüler", "min"]);
    return { prompt: `${fmt(f)} von ${whole} ${unit}`, question: "Berechne den Anteil.", answer: { kind: "num", value: (whole / f.d) * f.n },
      steps: [`${whole} : ${f.d} = ${whole / f.d}`, `${whole / f.d} · ${f.n} = ${(whole / f.d) * f.n} ${unit}`] };
  }),
  T("kuerzen", "I", "Kürzen", "Teile Zähler und Nenner durch den größten gemeinsamen Teiler.", () => {
    const f = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const k = rnd(2, 9);
    return { prompt: `[${f.n * k}/${f.d * k}]`, question: "Kürze vollständig.", answer: { kind: "frac", value: f },
      steps: [`größter gemeinsamer Teiler von ${f.n * k} und ${f.d * k}: ${k}`, `[${f.n * k}/${f.d * k}] = ${fmt(f)}`] };
  }),
  T("erweitern", "I", "Erweitern", "Mit welcher Zahl musst du den Nenner malnehmen? Mit derselben Zahl auch den Zähler.", () => {
    const f = properFrac([2, 3, 4, 5, 6, 8, 10]);
    const k = rnd(2, 10);
    return { prompt: `${fmt(f)}`, question: `Erweitere auf den Nenner ${f.d * k}.`, answer: { kind: "frac", value: f, fixedDen: f.d * k },
      steps: [`${f.d * k} : ${f.d} = ${k}`, `[${f.n}/${f.d}] = [${f.n * k}/${f.d * k}]`] };
  }),
  T("gemischt", "I", "Gemischte Zahlen", "Wie oft passt der Nenner in den Zähler? Der Rest bleibt als Bruch stehen.", () => {
    const d = pick([2, 3, 4, 5, 6, 8]);
    let n = rnd(1, d - 1); while (gcd(n, d) !== 1) n = rnd(1, d - 1);
    const w = rnd(1, 5);
    const f = F(w * d + n, d);
    return Math.random() < 0.5
      ? { prompt: fmt(f), question: "Schreibe als gemischte Zahl.", answer: { kind: "frac", value: f, form: "mixed" }, steps: [`${f.n} : ${d} = ${w} Rest ${n}`, `${fmt(f)} = ${fmt(f, true)}`] }
      : { prompt: fmt(f, true), question: "Schreibe als Bruch (ohne Ganze).", answer: { kind: "frac", value: f, form: "improper" }, steps: [`${w} · ${d} + ${n} = ${f.n}`, `${fmt(f, true)} = ${fmt(f)}`] };
  }),
  T("vergleichen", "I", "Brüche vergleichen", "Mache die Brüche gleichnamig (gleicher Nenner) und vergleiche dann die Zähler.", () => {
    let a = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]), b = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
    if (Math.random() < 0.15) { const k = rnd(2, 4); b = F(a.n * k, a.d * k); }
    while (a.d === b.d && a.n === b.n) b = properFrac([3, 5, 7, 9]);
    const L = lcm(a.d, b.d);
    return { prompt: `${fmt(a)}  ?  [${b.n}/${b.d}]`, question: "Setze <, = oder > ein.",
      answer: { kind: "cmp", value: cmp(a, b) as -1 | 0 | 1 },
      steps: [`gemeinsamer Nenner ${L}: [${a.n * (L / a.d)}/${L}] und [${b.n * (L / b.d)}/${L}]`] };
  }),
  T("bruch_dez", "I", "Bruch → Dezimalzahl", "Erweitere auf 10, 100 oder 1000 – oder teile den Zähler durch den Nenner.", () => {
    const d = pick([2, 4, 5, 8, 10, 20, 25, 50]);
    let n = rnd(1, d - 1); while (gcd(n, d) !== 1) n = rnd(1, d - 1);
    return { prompt: `[${n}/${d}]`, question: "Schreibe als Dezimalzahl.", answer: { kind: "num", value: n / d }, steps: [`${n} : ${d} = ${dec(n / d)}`] };
  }),
  T("dez_bruch", "I", "Dezimalzahl → Bruch", "Schreibe die Ziffern über 10, 100 oder 1000 und kürze dann.", () => {
    const p = pick([10, 100, 100, 1000]);
    let n = rnd(1, p - 1); while (n % 10 === 0) n = rnd(1, p - 1);
    const f = red(F(n, p));
    return { prompt: dec(n / p), question: "Schreibe als vollständig gekürzten Bruch.", answer: { kind: "frac", value: f },
      steps: [`${dec(n / p)} = [${n}/${p}]`, `[${n}/${p}] = ${fmt(f)}`] };
  }),
  T("quotient", "I", "Brüche als Quotienten", "Ein Bruch ist eine Geteilt-Aufgabe: [3/4] = 3 : 4. Der Zähler wird durch den Nenner geteilt.", () => {
    if (Math.random() < 0.5) {
      let a = rnd(1, 15), b = rnd(2, 9); while (gcd(a, b) !== 1 || a % b === 0) { a = rnd(1, 15); b = rnd(2, 9); }
      return { prompt: `${a} : ${b}`, question: "Schreibe als Bruch.", answer: { kind: "frac", value: F(a, b) }, steps: [`${a} : ${b} = [${a}/${b}]`] };
    }
    const b = rnd(2, 9), q = rnd(2, 12);
    return { prompt: `[${b * q}/${b}]`, question: "Schreibe als Quotient (Geteilt-Aufgabe) und berechne.", answer: { kind: "num", value: q }, steps: [`[${b * q}/${b}] = ${b * q} : ${b} = ${q}`] };
  }),
  T("zahlengerade", "I", "Brüche auf der Zahlengerade", "Zähle, in wie viele gleiche Teile eine Einheit geteilt ist (das ist der Nenner) und beim wievielten Strich der Punkt liegt (das ist der Zähler).", () => {
    const d = pick([2, 3, 4, 5, 6, 8, 10]); let k = rnd(1, d - 1); while (gcd(k, d) !== 1 && Math.random() < 0.6) k = rnd(1, d - 1);
    const start = pick([0, 0, 1, 2]);
    const v = F(start * d + k, d);
    return { prompt: `${start} bis ${start + 1} in ${d} gleiche Teile geteilt · Punkt beim ${k}. Teilstrich nach der ${start}`, question: "Welche Zahl gehört zum Punkt? Kürze, wenn möglich.",
      answer: { kind: "frac", value: v }, steps: [`Ein Teil ist [1/${d}] groß.`, `${start} + [${k}/${d}] = ${fmt(v, true)}${start ? ` = ${fmt(v)}` : ""}`] };
  }),
  T("dez_vergleich", "I", "Dezimalzahlen und Größen vergleichen", "Schreibe beide Zahlen mit gleich vielen Nachkommastellen (Nullen anhängen) und vergleiche Stelle für Stelle. Bei Größen erst in dieselbe Einheit umrechnen.", () => {
    if (Math.random() < 0.3) {
      const [big, small, f] = pick([["km", "m", 1000], ["kg", "g", 1000], ["m", "cm", 100], ["€", "ct", 100]] as [string, string, number][]);
      const a = rnd(1, 40) * (f / 10) + pick([0, rnd(1, 9)]); // in kleiner Einheit
      const b = Math.random() < 0.2 ? a : Math.max(1, a + pick([-1, 1]) * rnd(1, Math.max(1, Math.floor(f / 4))));
      return { prompt: `${withUnit(a / f, big)}  ?  ${b} ${small}`, question: "Setze <, = oder > ein.", answer: { kind: "cmp", value: Math.sign(a - b) as -1 | 0 | 1 },
        steps: [`${withUnit(a / f, big)} = ${a} ${small}`] };
    }
    // knifflige Paare: gleiche Ziffern, unterschiedlich viele Stellen
    const w = rnd(0, 9), x = rnd(10, 99) / 100;
    const variants = [x + 0.1 * pick([-1, 1]) * 0.5, Math.round(x * 10) / 10, x - 0.01 * rnd(1, 9), x + 0.001 * rnd(1, 9), x];
    const y = Math.round(pick(variants) * 1000) / 1000;
    const a = Math.round((w + x) * 1000) / 1000, b = Math.round((w + Math.max(0, y)) * 1000) / 1000;
    return { prompt: `${dec(a)}  ?  ${dec(b)}`, question: "Setze <, = oder > ein.", answer: { kind: "cmp", value: Math.sign(a - b) as -1 | 0 | 1 } };
  }),
  T("groessen", "I", "Größen umrechnen", "km → m: · 1000, m → cm: · 100, cm → mm: · 10, kg → g: · 1000, t → kg: · 1000, € → ct: · 100, h → min: · 60. In die andere Richtung teilen.", () => {
    const [unit, , n] = pickSize();
    const toSmall = Math.random() < 0.5;
    const [u1, u2] = toSmall ? [unit.big, unit.small] : [unit.small, unit.big];
    const value = toSmall ? n / unit.f : n; const answer = toSmall ? n : n / unit.f;
    return { prompt: `${withUnit(value, u1)} = ? ${u2}`, question: `Rechne um in ${u2} (nur die Zahl eingeben).`, answer: { kind: "num", value: Math.round(answer * 1e6) / 1e6 },
      steps: [`1 ${unit.big} = ${unit.f} ${unit.small}`, `${dec(value)} ${u1} = ${dec(answer)} ${u2}`] };
  }),
  // ---------- Kapitel II ----------
  T("add_pos", "II", "Brüche addieren und subtrahieren", "Erst gleichnamig machen (Hauptnenner), dann die Zähler rechnen, am Ende kürzen.", () => {
    const a = properFrac([2, 3, 4, 5, 6, 8, 9, 10, 12]); let b = properFrac([2, 3, 4, 5, 6, 8, 9, 10, 12]);
    const plus = Math.random() < 0.55 || cmp(a, b) < 0;
    if (!plus && eq(a, b)) b = F(1, a.d * 2);
    const r = plus ? add(a, b) : sub(a, b);
    const L = lcm(a.d, b.d);
    return { prompt: `${fmt(a)} ${plus ? "+" : "−"} ${fmt(b)}`, question: "Berechne. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
      steps: [`Hauptnenner ${L}`, `[${a.n * (L / a.d)}/${L}] ${plus ? "+" : "−"} [${b.n * (L / b.d)}/${L}] = ${fmt(F(plus ? a.n * (L / a.d) + b.n * (L / b.d) : a.n * (L / a.d) - b.n * (L / b.d), L))}`, `= ${fmt(r)}${Math.abs(r.n) > r.d && r.d > 1 ? ` = ${fmt(r, true)}` : ""}`] };
  }),
  T("add_neg", "II", "Rationale Zahlen addieren und subtrahieren", "Minus mal Minus wird Plus: − (−a) = + a. Dann wie bei positiven Brüchen rechnen.", () => {
    const sgn = () => (Math.random() < 0.5 ? -1 : 1);
    const a0 = properFrac([2, 3, 4, 5, 6, 8, 10, 12]), b0 = properFrac([2, 3, 4, 5, 6, 8, 10, 12]);
    const a = F(a0.n * sgn(), a0.d), b = F(b0.n * sgn(), b0.d);
    const plus = Math.random() < 0.5;
    const r = plus ? add(a, b) : sub(a, b);
    const bs = b.n < 0 ? `(${fmt(b)})` : fmt(b);
    return { prompt: `${fmt(a)} ${plus ? "+" : "−"} ${bs}`, question: "Berechne. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
      steps: [plus ? `${fmt(a)} + ${bs}` : `${fmt(a)} − ${bs} = ${fmt(a)} + ${fmt(F(-b.n, b.d))}`, `= ${fmt(r)}`] };
  }),
  T("dez_add", "II", "Dezimalzahlen addieren und subtrahieren", "Komma unter Komma schreiben und fehlende Stellen mit Nullen auffüllen.", () => {
    const a = rnd(1, 2000) / pick([10, 100]), b = rnd(1, 2000) / pick([10, 100]);
    const plus = Math.random() < 0.5;
    const r = plus ? a + b : a - b;
    return { prompt: `${dec(a)} ${plus ? "+" : "−"} ${dec(b)}`, question: "Berechne.", answer: { kind: "num", value: Math.round(r * 1e6) / 1e6 } };
  }),
  T("runden", "II", "Dezimalzahlen runden", "Schau auf die Ziffer rechts von der Rundungsstelle: 0–4 abrunden, 5–9 aufrunden.", () => {
    const x = rnd(1000, 99999) / 1000;
    const [p, name] = pick([[10, "Zehntel"], [100, "Hundertstel"], [1, "Ganze"]] as [number, string][]);
    return { prompt: dec(x), question: `Runde auf ${name}.`, answer: { kind: "num", value: Math.round(x * p + 1e-9) / p } };
  }),
  T("ueberschlag", "II", "Überschlagen", "Runde jede Zahl zuerst auf Ganze, dann rechne im Kopf. So siehst du schnell, ob ein Ergebnis ungefähr stimmt.", () => {
    const a = rnd(100, 9999) / 100, b = rnd(100, 9999) / 100;
    const plus = Math.random() < 0.6 || a < b;
    const ra = Math.round(a), rb = Math.round(b);
    return { prompt: `${dec(a)} ${plus ? "+" : "−"} ${dec(b)}`, question: "Überschlage: Runde jede Zahl auf Ganze und rechne dann.", answer: { kind: "num", value: plus ? ra + rb : ra - rb },
      steps: [`${dec(a)} ≈ ${ra}, ${dec(b)} ≈ ${rb}`, `${ra} ${plus ? "+" : "−"} ${rb} = ${plus ? ra + rb : ra - rb}`] };
  }),
  T("rechentricks", "II", "Rechenvorteile und Klammern", "Tauschen: Suche Zahlen, die zusammen eine glatte Zahl ergeben. Minusklammer: a − (b + c) = a − b − c und a − (b − c) = a − b + c. Plusklammer darfst du einfach weglassen.", () => {
    const v = rnd(0, 3);
    if (v === 0) { // Tauschen bei Dezimalzahlen
      const t = rnd(1, 9), a = rnd(1, 9) + t / 10, c = rnd(1, 9) + (10 - t) / 10, b = rnd(10, 99) / 10 + pick([0, 0.05]);
      const r = Math.round((a + b + c) * 100) / 100;
      return { prompt: `${dec(a)} + ${dec(b)} + ${dec(c)}`, question: "Berechne geschickt.", answer: { kind: "num", value: r },
        steps: [`Tauschen: ${dec(a)} + ${dec(c)} = ${dec(a + c)}`, `${dec(a + c)} + ${dec(b)} = ${dec(r)}`] };
    }
    if (v === 1) { // Tauschen bei Brüchen
      const d = pick([3, 5, 7, 9]); let n = rnd(1, d - 1); while (gcd(n, d) !== 1) n = rnd(1, d - 1);
      const o = properFrac([2, 4, 6, 8].filter((x) => gcd(x, d) === 1));
      const r = add(F(1), o);
      return { prompt: `[${n}/${d}] + ${fmt(o)} + [${d - n}/${d}]`, question: "Berechne geschickt. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
        steps: [`Tauschen: [${n}/${d}] + [${d - n}/${d}] = 1`, `1 + ${fmt(o)} = ${fmt(r, true)}`] };
    }
    const a = rnd(10, 40), b = rnd(10, 99) / 10, c = rnd(10, 99) / 10;
    if (v === 2) { const r = Math.round((a - b - c) * 100) / 100; if (r < 0) return { prompt: `${a} + (${dec(b)} + ${dec(c)})`, question: "Löse die Klammer auf und berechne.", answer: { kind: "num", value: Math.round((a + b + c) * 100) / 100 }, steps: [`${a} + ${dec(b)} + ${dec(c)} = ${dec(a + b + c)}`] };
      return { prompt: `${a} − (${dec(b)} + ${dec(c)})`, question: "Löse die Klammer auf und berechne.", answer: { kind: "num", value: r },
        steps: [`Minusklammer: ${a} − ${dec(b)} − ${dec(c)}`, `= ${dec(r)}`] }; }
    const hi = Math.max(b, c), lo = Math.min(b, c); const r = Math.round((a - hi + lo) * 100) / 100;
    return { prompt: `${a} − (${dec(hi)} − ${dec(lo)})`, question: "Löse die Klammer auf und berechne.", answer: { kind: "num", value: r },
      steps: [`Minusklammer, Vorzeichen in der Klammer drehen: ${a} − ${dec(hi)} + ${dec(lo)}`, `= ${dec(r)}`] };
  }),
  T("groessen_rechnen", "II", "Mit Größen rechnen", "Rechne zuerst alles in dieselbe Einheit um, dann addieren oder subtrahieren.", () => {
    let [unit, , n1] = pickSize(); while (n1 < 10) [unit, , n1] = pickSize(); let n2 = Math.max(1, Math.round(n1 * (rnd(2, 8) / 10)));
    if (unit.f === 60) n2 = rnd(5, 55);
    const plus = Math.random() < 0.5;
    const inBig = unit.f !== 60 && Math.random() < 0.5;
    const r = plus ? n1 + n2 : n1 - n2;
    const ans = inBig ? r / unit.f : r;
    return { prompt: `${withUnit(n1 / unit.f, unit.big)} ${plus ? "+" : "−"} ${n2} ${unit.small}`, question: `Berechne in ${inBig ? unit.big : unit.small} (nur die Zahl eingeben).`, answer: { kind: "num", value: Math.round(ans * 1e6) / 1e6 },
      steps: [`${dec(n1 / unit.f)} ${unit.big} = ${n1} ${unit.small}`, `${n1} ${unit.small} ${plus ? "+" : "−"} ${n2} ${unit.small} = ${r} ${unit.small}${inBig ? ` = ${dec(r / unit.f)} ${unit.big}` : ""}`] };
  }),
  // ---------- Kapitel IV ----------
  T("mal_ganz", "IV", "Brüche vervielfachen und teilen", "Bei · n den Zähler malnehmen, bei : n den Nenner malnehmen. Dann kürzen.", () => {
    const f = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]); const k = rnd(2, 9);
    const times = Math.random() < 0.5;
    const r = times ? mul(f, F(k)) : div(f, F(k));
    return { prompt: `${fmt(f)} ${times ? "·" : ":"} ${k}`, question: "Berechne. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
      steps: [times ? `[${f.n}·${k}/${f.d}] = [${f.n * k}/${f.d}]` : `[${f.n}/${f.d}·${k}] = [${f.n}/${f.d * k}]`, `= ${fmt(r)}`] };
  }),
  T("mal_gemischt", "IV", "Gemischte Zahl mal ganze Zahl", "Gemischte Zahl erst in einen Bruch umwandeln (Ganze · Nenner + Zähler), dann den Zähler malnehmen, kürzen und wieder als gemischte Zahl schreiben. Oder: Ganze und Bruch einzeln malnehmen und addieren.", () => {
    // wie auf Arbeitsblättern: Bruchteil darf ungekürzt sein, z. B. 9 · [4 6/9]
    const d = pick([3, 4, 5, 6, 7, 8, 9, 10, 12]), n = rnd(1, d - 1), w = rnd(1, 9), k = rnd(2, 10);
    const imp = F(w * d + n, d);
    const r = mul(imp, F(k));
    return { prompt: `${k} · [${w} ${n}/${d}]`, question: "Berechne. Schreibe das Ergebnis gekürzt, am besten als gemischte Zahl.", answer: { kind: "frac", value: r },
      steps: [`[${w} ${n}/${d}] = [${w * d + n}/${d}]`, `${k} · [${w * d + n}/${d}] = [${k * (w * d + n)}/${d}]`, `= ${fmt(r, true)}`] };
  }),
  T("mal", "IV", "Brüche multiplizieren", "Zähler mal Zähler, Nenner mal Nenner. Tipp: vorher über Kreuz kürzen.", () => {
    const a = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]), b = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const r = mul(a, b);
    return { prompt: `${fmt(a)} · ${fmt(b)}`, question: "Berechne. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
      steps: [`[${a.n}·${b.n}/${a.d}·${b.d}] = [${a.n * b.n}/${a.d * b.d}]`, `= ${fmt(r)}`] };
  }),
  T("geteilt", "IV", "Brüche dividieren", "Durch einen Bruch teilen heißt: mit seinem Kehrwert malnehmen.", () => {
    const a = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10]), b = properFrac([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const r = div(a, b);
    return { prompt: `${fmt(a)} : ${fmt(b)}`, question: "Berechne. Kürze das Ergebnis.", answer: { kind: "frac", value: r },
      steps: [`Kehrwert von ${fmt(b)} ist [${b.d}/${b.n}]`, `${fmt(a)} · [${b.d}/${b.n}] = [${a.n * b.d}/${a.d * b.n}]`, `= ${fmt(r)}${Math.abs(r.n) > r.d && r.d > 1 ? ` = ${fmt(r, true)}` : ""}`] };
  }),
  T("zehner", "IV", "Mit 10, 100, 1000 malnehmen und teilen", "Bei · 10 rutscht das Komma eine Stelle nach rechts, bei : 10 nach links.", () => {
    const x = rnd(1, 9999) / pick([10, 100]); const p = pick([10, 100, 1000]);
    const times = Math.random() < 0.5;
    return { prompt: `${dec(x)} ${times ? "·" : ":"} ${p}`, question: "Berechne.", answer: { kind: "num", value: Math.round((times ? x * p : x / p) * 1e6) / 1e6 } };
  }),
  T("dez_mal", "IV", "Dezimalzahlen multiplizieren", "Ohne Komma rechnen, dann so viele Nachkommastellen setzen, wie beide Zahlen zusammen haben.", () => {
    const a = rnd(2, 99) / pick([10, 10, 100]), b = rnd(2, 30) / pick([1, 10]);
    return { prompt: `${dec(a)} · ${dec(b)}`, question: "Berechne.", answer: { kind: "num", value: Math.round(a * b * 1e6) / 1e6 } };
  }),
  T("dez_div", "IV", "Dezimalzahlen dividieren", "Bei Division durch eine Dezimalzahl: beide Zahlen so lange mal 10 nehmen, bis der Teiler eine ganze Zahl ist.", () => {
    const q = rnd(2, 90) / pick([1, 10]); // Ergebnis
    const byWhole = Math.random() < 0.5;
    const b = byWhole ? rnd(2, 9) : rnd(2, 9) / 10;
    const a = Math.round(q * b * 1e6) / 1e6;
    return { prompt: `${dec(a)} : ${dec(b)}`, question: "Berechne.", answer: { kind: "num", value: q },
      steps: byWhole ? undefined : [`${dec(a)} : ${dec(b)} = ${dec(a * 10)} : ${dec(b * 10)}`, `= ${dec(q)}`] };
  }),
];

export const typeKey = (id: string) => `frac:${id}`;
export const typeById = (id: string) => TYPES.find((t) => t.id === id);

/* ---------- Antworten prüfen ---------- */
export type FracInput = { neg: boolean; whole: string; num: string; den: string };
export type Check = "right" | "unreduced" | "form" | "wrong";

const int = (s: string) => (s.trim() === "" ? null : /^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

export function checkFrac(inp: FracInput, ans: Extract<Answer, { kind: "frac" }>): Check {
  const w = int(inp.whole), n = int(inp.num), dRaw = int(inp.den);
  if ([w, n, dRaw].some((x) => Number.isNaN(x))) return "wrong";
  if (w === null && n === null) return "wrong";
  const d = dRaw ?? 1;
  if (d === 0) return "wrong";
  const absVal = F((w ?? 0) * d + (n ?? 0), d);
  const val = inp.neg ? F(-absVal.n, absVal.d) : absVal;
  const target = ans.value;
  if (!eq(val, target)) return "wrong";
  if (ans.fixedDen) return d === ans.fixedDen && w === null ? "right" : "form";
  const t = red(target);
  const hasFracPart = n !== null && n !== 0;
  if (ans.form === "mixed") return w !== null && hasFracPart && n! < d && gcd(n!, d) === 1 ? "right" : "form";
  if (ans.form === "improper") return w === null && gcd(n ?? 0, d) === 1 ? "right" : "form";
  if (t.d === 1) return !hasFracPart || d === 1 ? "right" : "unreduced";
  if (!hasFracPart) return "wrong";
  if (gcd(n!, d) !== 1 || (w !== null && n! >= d)) return "unreduced";
  return "right";
}

export function checkNum(given: string, value: number): Check {
  const s = given.trim().replace(/\s/g, "").replace("−", "-").replace(",", ".");
  if (!/^-?\d*\.?\d+$/.test(s)) return "wrong";
  return Math.abs(Number(s) - value) < 1e-9 ? "right" : "wrong";
}

/** Lösung als lesbarer Text mit Bruch-Markup. */
export function solution(t: Task): string {
  const a = t.answer;
  if (a.kind === "num") return dec(a.value);
  if (a.kind === "cmp") return t.prompt.replace("?", a.value < 0 ? "<" : a.value > 0 ? ">" : "=");
  if (a.fixedDen) return `[${(a.value.n * a.fixedDen) / a.value.d}/${a.fixedDen}]`;
  if (a.form === "mixed") return fmt(a.value, true);
  const r = red(a.value);
  return Math.abs(r.n) > r.d && r.d > 1 && a.form !== "improper" ? `${fmt(r)} = ${fmt(r, true)}` : fmt(r);
}
