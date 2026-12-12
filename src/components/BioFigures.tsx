// Schematische Abbildungen zum Beschriften (Biologie, Sachunterricht). Nummern wie in FIGURES (knowledge.ts).
// Eigene helle Fläche, damit die Farben auch im dunklen Modus gut lesbar sind.
import type { FigId } from "../lib/knowledge";
import laengsImg from "../assets/bio/regenwurm_laengs.webp";
import querImg from "../assets/bio/regenwurm_quer.webp";
import bieneImg from "../assets/bio/biene.webp";

type Mark = [n: number, tx: number, ty: number, mx: number, my: number]; // Ziel (tx,ty) ← Nummer bei (mx,my)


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

// Fotos/Zeichnungen statt SVG: Nummer-Position im (zugeschnittenen) Bild, die gefragte wird orange umkreist
const PHOTOS: Partial<Record<FigId, { src: string; w: number; h: number; at: Record<number, [number, number]> }>> = {
  regenwurm_laengs: { src: laengsImg, w: 1005, h: 375, at: {
    1: [33, 300], 2: [72, 80], 3: [203, 30], 4: [326, 30], 5: [465, 30], 6: [353, 330],
    7: [623, 30], 8: [778, 30], 9: [860, 333], 10: [945, 30], 11: [570, 330], 12: [753, 330] } },
  biene: { src: bieneImg, w: 855, h: 640, at: {
    1: [35, 231], 2: [48, 436], 3: [83, 516], 4: [159, 164], 5: [305, 128], 6: [799, 304], 7: [305, 606], 8: [491, 606], 9: [590, 606], 10: [817, 81], 11: [771, 211], 12: [825, 502] } },
  regenwurm_quer: { src: querImg, w: 655, h: 465, at: {
    1: [91, 33], 2: [35, 133], 3: [25, 220], 4: [25, 310], 5: [68, 412], 6: [585, 33], 7: [613, 127], 8: [613, 223], 9: [600, 319], 10: [543, 409] } },
};

function Photo({ id, hi }: { id: FigId; hi?: number }) {
  const f = PHOTOS[id]!;
  const m = hi ? f.at[hi] : undefined;
  return (
    <svg viewBox={`0 0 ${f.w} ${f.h}`} role="img" aria-label={id}>
      <image href={f.src} x={0} y={0} width={f.w} height={f.h} />
      {m && <circle cx={m[0]} cy={m[1]} r={26} fill="none" stroke="#e8590c" strokeWidth={7} />}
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
  if (PHOTOS[id]) return <div className="biofig wide"><Photo id={id} hi={hi} /></div>;
  return <div className="biofig"><Wasserkreislauf hi={hi} /></div>;
}
