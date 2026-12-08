// Einfache Strich-Symbole (statt Emojis), z. B. für die Navigation unten.
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function Icon({ name, size = 24 }: { name: "home" | "book" | "star" | "lock" | "flame" | "calendar" | "play" | "speaker" | "chevron" | "pencil" | "plus" | "list" | "grid"; size?: number }) {
  const s = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  switch (name) {
    case "home": return <svg {...s} {...P}><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" /></svg>;
    case "book": return <svg {...s} {...P}><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" /></svg>;
    case "star": return <svg {...s} {...P}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>;
    case "lock": return <svg {...s} {...P}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
    case "flame": return <svg {...s} {...P}><path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z" /></svg>;
    case "calendar": return <svg {...s} {...P}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
    case "play": return <svg {...s} fill="currentColor"><path d="M8 5v14l11-7z" /></svg>;
    case "speaker": return <svg {...s} {...P}><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>;
    case "chevron": return <svg {...s} {...P}><path d="M9 6l6 6-6 6" /></svg>;
    case "pencil": return <svg {...s} {...P}><path d="M4 20l4-1 11-11-3-3L5 16z" /><path d="M14 6l3 3" /></svg>;
    case "plus": return <svg {...s} {...P}><path d="M12 5v14M5 12h14" /></svg>;
    case "list": return <svg {...s} {...P}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>;
    case "grid": return <svg {...s} {...P}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></svg>;
  }
}

/** Fortschrittsring, z. B. "1/3". */
export function Ring({ done, total, size = 76 }: { done: number; total: number; size?: number }) {
  const r = size / 2 - 7, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${done} von ${total} geschafft`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="9" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ffd84d" strokeWidth="9" strokeLinecap="round"
        strokeDasharray={`${c * f} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dy="0.35em" textAnchor="middle" fill="#ffffff" fontSize={size / 3.8} fontWeight="800">{total ? `${done}/${total}` : "✓"}</text>
    </svg>
  );
}
