// Schematische Abbildungen zum Beschriften (Biologie, Sachunterricht). Nummern wie in FIGURES (knowledge.ts).
// Eigene helle Fläche, damit die Farben auch im dunklen Modus gut lesbar sind.
import type { FigId } from "../lib/knowledge";

type Mark = [n: number, tx: number, ty: number, mx: number, my: number]; // Ziel (tx,ty) ← Nummer bei (mx,my)

const SKIN = "#f6d2cc", SKIN_LINE = "#b46a63", RING = "#e3a19a", LONG = "#c97b74", CAVITY = "#e4f1fb";
const GUT = "#d8b48c", GUT_LINE = "#a07a52", BLOOD = "#d63c3c", NERVE = "#f2cf4a", NERVE_LINE = "#b8941c";

function Marks({ marks, hi }: { marks: Mark[]; hi?: number }) {
  return (
    <g>
      {marks.map(([n, tx, ty, mx, my]) => (
        <g key={n}>
          <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#333" strokeWidth={1.2} />
          <circle cx={tx} cy={ty} r={2.2} fill="#333" />
          <circle cx={mx} cy={my} r={10} fill={n === hi ? "#e8590c" : "#fff"} stroke={n === hi ? "#e8590c" : "#333"} strokeWidth={1.5} />
          <text x={mx} y={my + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={n === hi ? "#fff" : "#333"} fontFamily="system-ui, sans-serif">{n}</text>
        </g>
      ))}
    </g>
  );
}

function Quer({ hi }: { hi?: number }) {
  const cx = 130, cy = 125;
  const pt = (deg: number, r: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;
  const bristles = [115, 65, 160, 20].map((d) => [pt(d, 99), pt(d, 114)]);
  const marks: Mark[] = [
    [1, ...pt(-45, 100), 240, 20], [2, ...pt(-135, 93), 22, 22], [3, ...pt(180, 80), 12, 110],
    [4, 172, 108, 248, 100], [5, 110, 118, 12, 160], [6, 130, 72, 130, 10],
    [7, 136, 160, 248, 190], [8, 125, 184, 40, 240], [9, ...bristles[1][1], 225, 243],
  ];
  return (
    <svg viewBox="0 0 260 256" role="img" aria-label="Querschnitt durch einen Regenwurm">
      {bristles.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#6b4a3a" strokeWidth={2.5} strokeLinecap="round" />)}
      <circle cx={cx} cy={cy} r={100} fill={SKIN} stroke={SKIN_LINE} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={93} fill="none" stroke={RING} strokeWidth={10} />
      <circle cx={cx} cy={cy} r={80} fill="none" stroke={LONG} strokeWidth={14} strokeDasharray="10 4" />
      <circle cx={cx} cy={cy} r={72} fill={CAVITY} />
      <circle cx={130} cy={120} r={30} fill={GUT} stroke={GUT_LINE} strokeWidth={1.5} />
      <circle cx={130} cy={72} r={8} fill={BLOOD} />
      <circle cx={130} cy={160} r={6} fill={BLOOD} />
      <ellipse cx={130} cy={182} rx={13} ry={7} fill={NERVE} stroke={NERVE_LINE} />
      <Marks marks={marks} hi={hi} />
    </svg>
  );
}

function Laengs({ hi }: { hi?: number }) {
  const walls = Array.from({ length: 12 }, (_, k) => 60 + 22 * k);
  const knots = walls.slice(0, -1).map((x) => x + 11);
  const marks: Mark[] = [
    [1, 13, 85, 12, 158], [2, 30, 62, 25, 15], [3, 42, 85, 60, 15], [4, 94, 62, 100, 15], [5, 130, 85, 140, 15],
    [6, 172, 85, 180, 158], [7, 260, 85, 260, 15], [8, 220, 55, 220, 15], [9, 240, 110, 240, 158],
    [10, 291, 122, 300, 158], [11, 302, 46, 322, 15],
  ];
  return (
    <svg viewBox="0 0 340 172" role="img" aria-label="Längsschnitt durch das Vorderende eines Regenwurms">
      <path d="M10,85 Q14,42 50,40 L320,40 Q332,40 332,52 L332,118 Q332,130 320,130 L50,130 Q14,128 10,85 Z" fill={SKIN} stroke={SKIN_LINE} strokeWidth={2} />
      {walls.map((x) => <line key={x} x1={x} y1={42} x2={x} y2={128} stroke={LONG} strokeWidth={1.2} />)}
      <line x1={30} y1={55} x2={331} y2={55} stroke={BLOOD} strokeWidth={4} />
      <line x1={30} y1={110} x2={331} y2={110} stroke={BLOOD} strokeWidth={3} />
      {[72, 83, 94, 105, 116].map((x) => <ellipse key={x} cx={x} cy={83} rx={4} ry={27} fill="none" stroke={BLOOD} strokeWidth={2} />)}
      <rect x={20} y={72} width={40} height={26} rx={8} fill="#c98f6b" stroke={GUT_LINE} />
      <rect x={58} y={80} width={55} height={10} fill={GUT} stroke={GUT_LINE} />
      <ellipse cx={130} cy={85} rx={20} ry={14} fill={GUT} stroke={GUT_LINE} />
      <ellipse cx={172} cy={85} rx={22} ry={17} fill="#8a5a3b" stroke="#5e3b24" />
      <rect x={193} y={74} width={138} height={22} fill={GUT} stroke={GUT_LINE} />
      <path d="M10,85 L20,85" stroke={GUT_LINE} strokeWidth={2} />
      <line x1={30} y1={62} x2={36} y2={122} stroke={NERVE_LINE} strokeWidth={2} />
      <ellipse cx={30} cy={62} rx={8} ry={5} fill={NERVE} stroke={NERVE_LINE} />
      <line x1={36} y1={122} x2={331} y2={122} stroke={NERVE} strokeWidth={4} />
      {knots.map((x) => <circle key={x} cx={x} cy={122} r={3.5} fill={NERVE} stroke={NERVE_LINE} />)}
      <Marks marks={marks} hi={hi} />
    </svg>
  );
}

function Insekt({ hi }: { hi?: number }) {
  const W = 260;
  const legs = [[[110, 98], [88, 85], [70, 60]], [[108, 112], [80, 115], [58, 132]], [[110, 128], [88, 150], [75, 188]]];
  const mirror = (l: number[][]) => l.map(([x, y]) => [W - x, y]);
  const poly = (l: number[][]) => l.map((p) => p.join(",")).join(" ");
  const wing = { fill: "rgba(150,200,240,0.5)", stroke: "#6b8fb3", strokeWidth: 1.5 };
  const marks: Mark[] = [
    [1, 100, 16, 40, 20], [2, 114, 55, 40, 60], [3, 130, 47, 220, 30], [4, 130, 112, 20, 112], [5, 130, 205, 30, 230],
    [6, 205, 82, 244, 62], [7, 200, 152, 244, 180], [8, 80, 115, 22, 160], [9, 130, 80, 222, 108],
  ];
  return (
    <svg viewBox="0 0 260 270" role="img" aria-label="Äußerer Körperbau eines Insekts">
      {[...legs, ...legs.map(mirror)].map((l, i) => <polyline key={i} points={poly(l)} fill="none" stroke="#4a3b2a" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />)}
      <ellipse cx={190} cy={92} rx={48} ry={16} transform="rotate(-20 190 92)" {...wing} />
      <ellipse cx={70} cy={92} rx={48} ry={16} transform="rotate(20 70 92)" {...wing} />
      <ellipse cx={186} cy={142} rx={42} ry={15} transform="rotate(25 186 142)" {...wing} />
      <ellipse cx={74} cy={142} rx={42} ry={15} transform="rotate(-25 74 142)" {...wing} />
      <path d="M122,44 Q105,25 95,8 M138,44 Q155,25 165,8" fill="none" stroke="#4a3b2a" strokeWidth={2.5} strokeLinecap="round" />
      <ellipse cx={130} cy={196} rx={30} ry={58} fill="#b9894f" stroke="#6e4f2a" strokeWidth={1.5} />
      {[160, 180, 200, 220, 238].map((y) => <path key={y} d={`M${130 - Math.sqrt(Math.max(0, 1 - ((y - 196) / 58) ** 2)) * 30},${y} Q130,${y + 6} ${130 + Math.sqrt(Math.max(0, 1 - ((y - 196) / 58) ** 2)) * 30},${y}`} fill="none" stroke="#6e4f2a" strokeWidth={1.2} />)}
      <ellipse cx={130} cy={112} rx={22} ry={27} fill="#a87a45" stroke="#6e4f2a" strokeWidth={1.5} />
      <circle cx={130} cy={60} r={18} fill="#a87a45" stroke="#6e4f2a" strokeWidth={1.5} />
      <ellipse cx={116} cy={55} rx={6} ry={8} fill="#3a3a3a" />
      <ellipse cx={144} cy={55} rx={6} ry={8} fill="#3a3a3a" />
      <path d="M124,76 L120,84 M136,76 L140,84" stroke="#4a3b2a" strokeWidth={2.5} strokeLinecap="round" />
      <Marks marks={marks} hi={hi} />
    </svg>
  );
}

function Wasserkreislauf({ hi }: { hi?: number }) {
  const marks: Mark[] = [
    [1, 40, 40, 92, 18], [2, 112, 104, 58, 112], [3, 228, 42, 292, 18], [4, 226, 84, 300, 78], [5, 190, 158, 228, 190], [6, 50, 182, 22, 150],
  ];
  return (
    <svg viewBox="0 0 320 204" role="img" aria-label="Der Wasserkreislauf">
      <defs><marker id="wkpfeil" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="#3b6fb6" /></marker></defs>
      <rect x={0} y={0} width={320} height={204} fill="#e6f3fc" />
      <circle cx={40} cy={40} r={18} fill="#ffd43b" stroke="#f0a500" strokeWidth={2} />
      {Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return <line key={k} x1={40 + 23 * Math.cos(a)} y1={40 + 23 * Math.sin(a)} x2={40 + 31 * Math.cos(a)} y2={40 + 31 * Math.sin(a)} stroke="#f0a500" strokeWidth={2.5} strokeLinecap="round" />; })}
      <path d="M110,204 L120,150 Q170,140 230,95 L262,70 L295,110 Q310,125 320,128 L320,204 Z" fill="#8cc63f" stroke="#5c8a25" strokeWidth={1.5} />
      <path d="M248,98 L262,70 L276,94 Z" fill="#fff" />
      <path d="M0,168 Q20,162 40,168 T80,168 T120,168 L125,204 L0,204 Z" fill="#4a90d9" />
      <path d="M256,112 Q235,130 220,135 Q200,142 195,155 Q188,172 150,175 Q130,177 118,172" fill="none" stroke="#4a90d9" strokeWidth={5} strokeLinecap="round" />
      <path d="M70,160 Q100,100 180,58" fill="none" stroke="#3b6fb6" strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#wkpfeil)" />
      <path d="M100,160 Q125,115 190,72" fill="none" stroke="#3b6fb6" strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#wkpfeil)" />
      <g fill="#fff" stroke="#9aa9b8" strokeWidth={1.5}>
        <circle cx={205} cy={50} r={14} /><circle cx={225} cy={38} r={18} /><circle cx={248} cy={48} r={15} /><rect x={200} y={48} width={52} height={16} rx={8} stroke="none" />
      </g>
      {[205, 218, 231, 244].map((x, k) => <line key={x} x1={x} y1={70 + (k % 2) * 6} x2={x - 6} y2={88 + (k % 2) * 6} stroke="#3b6fb6" strokeWidth={2.5} strokeLinecap="round" />)}
      <Marks marks={marks} hi={hi} />
    </svg>
  );
}

/** Abbildung mit hervorgehobener Nummer `hi` (z. B. die gefragte). */
export function BioFigure({ id, hi }: { id: FigId; hi?: number }) {
  const Fig = id === "wurm_quer" ? Quer : id === "wurm_laengs" ? Laengs : id === "wasserkreislauf" ? Wasserkreislauf : Insekt;
  return <div className="biofig"><Fig hi={hi} /></div>;
}
