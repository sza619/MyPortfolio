// Drawings on the slab's inner layers and inside the project scenes. All SVG, all original.
const BONE = '#f1ece2', HOT = '#ff5a2c', INK = '#161617';

function random(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

function Data({ W, H }: { W: number; H: number }) {
  const r = random(77), m = 30, rows = Math.max(8, Math.round((H - 2 * m) / 62)), rh = (H - 2 * m) / rows;
  const cols = W < 800 ? [0.16, 0.3, 0.2, 0.34] : [0.08, 0.2, 0.14, 0.1, 0.22, 0.12, 0.14];
  return <>{Array.from({ length: rows }, (_, i) => { let x = m; const hot = i === Math.floor(rows / 3); return cols.map((c, j) => { const w = c * (W - 2 * m), at = x; x += w; return <rect key={`${i}-${j}`} x={Math.round(at)} y={Math.round(m + i * rh)} width={Math.round(w - 7)} height={Math.round(rh - 7)} rx="7" fill={hot ? HOT : BONE} opacity={hot ? 1 : [0.14, 0.22, 0.34, 0.5, 0.8][Math.floor(r() * 5)]} />; }); })}</>;
}

function Api({ W, H }: { W: number; H: number }) {
  const n = 13, m = 30, wide = W > H, L = wide ? W : H, S = wide ? H : W;
  const pt = (x: number, y: number) => (wide ? [Math.round(x), Math.round(y)] : [Math.round(y), Math.round(x)]);
  const [w, h] = wide ? [70, 190] : [170, 64];
  return <>
    {Array.from({ length: n }, (_, i) => {
      const a = m + (i * (S - 2 * m)) / (n - 1), b = S / 2 + (i - (n - 1) / 2) * (wide ? 9 : 7), c = m + (((i * 5) % n) * (S - 2 * m)) / (n - 1), hot = i === 3 || i === 8;
      const P = [pt(0, a), pt(L * 0.25, a), pt(L * 0.3, b), pt(L * 0.5, b), pt(L * 0.75, c), pt(L, c)].map((q) => q.join(' '));
      const e = [pt(21, a), pt(L - 21, c)];
      return <g key={i}><path d={`M${P[0]}C${P[1]} ${P[2]} ${P[3]}S${P[4]} ${P[5]}`} fill="none" stroke={hot ? HOT : BONE} strokeWidth={hot ? 7 : 3} opacity={hot ? 1 : 0.75} />{e.map((q, j) => <circle key={j} cx={q[0]} cy={q[1]} r={hot ? 10 : 7} fill={hot ? HOT : BONE} />)}</g>;
    })}
    <rect x={W / 2 - w / 2} y={H / 2 - h / 2} width={w} height={h} rx="16" fill={INK} stroke={BONE} strokeWidth="5" />
  </>;
}

function Logic({ W }: { W: number }) {
  const tall = W < 800;
  const N = tall ? [[195, 70], [195, 220], [85, 375], [305, 375], [85, 560], [305, 505], [305, 640], [195, 775]] : [[120, 450], [360, 450], [620, 220], [620, 680], [900, 220], [840, 680], [1080, 680], [1320, 450]];
  const [w, h] = tall ? [104, 62] : [150, 90];
  const E: [number, number, boolean][] = [[0, 1, true], [1, 2, false], [1, 3, true], [2, 4, false], [3, 5, true], [5, 6, true], [4, 7, false], [6, 7, true]];
  return <>
    {E.map(([i, j, hot]) => { const [a, b] = N[i], [c, d] = N[j], x = (a + c) / 2, y = (b + d) / 2; return <path key={`${i}${j}`} d={tall ? `M${a} ${b}C${a} ${y} ${c} ${y} ${c} ${d}` : `M${a} ${b}C${x} ${b} ${x} ${d} ${c} ${d}`} fill="none" stroke={hot ? HOT : BONE} strokeWidth={hot ? 9 : 4} />; })}
    {N.map(([x, y], i) => (i === 1 ? <path key={i} d={`M${x} ${y - 56}L${x + 72} ${y}L${x} ${y + 56}L${x - 72} ${y}Z`} fill={BONE} /> : <rect key={i} x={x - w / 2} y={y - h / 2} width={w} height={h} rx="14" fill={i === 6 ? HOT : i % 3 ? BONE : INK} stroke={BONE} strokeWidth="4" />))}
  </>;
}

export function LayerArt({ kind }: { kind: 'logic' | 'api' | 'data' }) {
  const Kind = { logic: Logic, api: Api, data: Data }[kind];
  return <>{([[390, 844, 'only-tall'], [1440, 900, 'only-wide']] as const).map(([W, H, c]) => <svg key={c} className={`art ${c}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Kind W={W} H={H} /></svg>)}</>;
}

export function Hills() {
  return <svg viewBox="0 0 680 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ display: 'block' }}><rect width="680" height="480" fill="#ff4a1c" /><circle cx="452" cy="230" r="164" fill="#ffd9c6" /><path d="M0 480V300L170 130L330 320L440 230L680 430V480Z" fill={INK} /><path d="M170 130L234 206L192 238L156 208L112 246L74 226Z" fill="#fff7ec" /></svg>;
}

// The same guest, with the vermilion hair, is in photos 0, 3 and 4.
type Person = { x: number; y: number; s: number; me?: boolean; tone?: number };
const PHOTOS: { bg: string; glow: string; people: Person[] }[] = [
  { bg: '#3a2a22', glow: '#8a5a3c', people: [{ x: 78, y: 254, s: 0.77, tone: 0 }, { x: 160, y: 218, s: 1.07, me: true }] },
  { bg: '#26282b', glow: '#565b61', people: [{ x: 84, y: 234, s: 0.9, tone: 1 }, { x: 170, y: 238, s: 0.86, tone: 2 }] },
  { bg: '#33302a', glow: '#77705f', people: [{ x: 122, y: 218, s: 1.12, tone: 2 }] },
  { bg: '#40281f', glow: '#a5603a', people: [{ x: 92, y: 224, s: 1.03, me: true }, { x: 184, y: 254, s: 0.77, tone: 1 }] },
  { bg: '#352821', glow: '#93644a', people: [{ x: 50, y: 262, s: 0.69, tone: 2 }, { x: 126, y: 218, s: 1.03, me: true }, { x: 204, y: 262, s: 0.69, tone: 0 }] },
  { bg: '#24262a', glow: '#4d535a', people: [{ x: 74, y: 244, s: 0.86, tone: 0 }, { x: 160, y: 232, s: 0.95, tone: 1 }] },
];
const TONES = [['#8f8779', '#4a463f', '#26241f'], ['#a69c8b', '#33312d', '#5b564c'], ['#7d766a', '#57524a', '#2f2d29']];
export const MATCH = [0, 3, 4];

function Guest({ x, y, s, me, tone = 0 }: Person) {
  const [skin, hair, dress] = me ? ['#f3d9c3', '#ff4a1c', '#f1ece2'] : TONES[tone];
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {me ? <circle cx="8" cy="-92" r="16" fill={hair} /> : null}
    <path d="M-66 130C-66 42 -38 16 0 16C38 16 66 42 66 130Z" fill={dress} />
    <path d="M66 130C66 42 38 16 0 16C26 28 36 66 34 130Z" fill="#000" opacity=".22" />
    <path d="M-13 -20H13V14Q0 34 -13 14Z" fill={skin} /><path d="M-13 -6Q4 8 13 -8V6Q0 14 -13 6Z" fill="#000" opacity=".2" />
    <path d="M-29 -50C-29 -84 29 -84 29 -50C29 -22 12 -4 0 -4C-12 -4 -29 -22 -29 -50Z" fill={skin} />
    <path d="M29 -50C29 -22 12 -4 0 -4C16 -20 18 -48 8 -74C20 -72 29 -64 29 -50Z" fill="#000" opacity=".16" />
    <path d="M-32 -42C-40 -92 40 -96 33 -42C30 -58 22 -66 8 -68C-8 -66 -26 -62 -32 -42Z" fill={hair} />
    {me ? <path className="focus" d="M-52 -88V-114H-26M26 -114H52V-88M52 -10V16H26M-26 16H-52V-10" stroke="#fff" strokeWidth="5" fill="none" /> : null}
  </g>;
}

export function Photo({ i }: { i: number }) {
  const p = PHOTOS[i];
  return <svg viewBox="0 0 246 345" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ display: 'block' }}>
    <defs><radialGradient id={`ph${i}`} cx="50%" cy="22%" r="80%"><stop offset="0" stopColor={p.glow} /><stop offset="1" stopColor={p.bg} /></radialGradient></defs>
    <rect width="246" height="345" fill={`url(#ph${i})`} />
    <path d="M-10 60Q60 110 123 66T256 58" fill="none" stroke="#f1ece2" strokeOpacity=".35" strokeWidth="1.500" />
    {[10, 40, 72, 104, 138, 170, 204, 236].map((x, j) => <circle key={x} cx={x} cy={[72, 86, 88, 77, 60, 53, 55, 60][j]} r={j % 3 ? 4 : 6} fill="#ffe9d6" opacity={j % 2 ? 0.9 : 0.6} />)}
    {p.people.map((q, j) => <Guest key={j} {...q} />)}
  </svg>;
}
