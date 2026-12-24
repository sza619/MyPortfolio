import type { Layout } from './layout';
import { path, site } from './content';

/*
 * Draws what is on the slab's faces into textures.
 * Red holds everything bone coloured, green everything vermilion.
 */
export type FaceName = 'name' | 'logic' | 'api' | 'data' | 'percoyo' | 'doctrue' | 'zzeeh' | 'end';
export type Ctx = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number];
export type Stretch = 'ultra-condensed' | 'semi-condensed' | 'normal' | 'semi-expanded';

const bone = (a = 1) => `rgba(255,0,0,${a})`;
const HOT = 'rgb(0,255,0)', NONE = '#000';

/** One word, stretched to fill its box exactly. */
export function word(c: Ctx, t: string, stretch: Stretch, [x, y, w, h]: Box, turn = false) {
  c.save();
  c.translate(x, turn ? y + h : y);
  if (turn) { c.rotate(-Math.PI / 2); [w, h] = [h, w]; }
  c.font = `900 ${stretch} 200px 'Anybody Variable', Impact, sans-serif`;
  const m = c.measureText(t), l = m.actualBoundingBoxLeft, a = m.actualBoundingBoxAscent;
  c.scale(w / (l + m.actualBoundingBoxRight), h / (a + m.actualBoundingBoxDescent));
  c.fillStyle = bone(); c.fillText(t, l, a);
  c.restore();
}

/** Small text with wrapping. Returns the next baseline. */
export function text(c: Ctx, t: string, size: number, weight: number, x: number, y: number, max: number, fill: string, lead = 1.35, align: CanvasTextAlign = 'left') {
  c.font = `${weight} ${size}px 'Instrument Sans Variable', system-ui, sans-serif`; c.fillStyle = fill; c.textAlign = align;
  let line = '';
  for (const w of t.split(' ')) {
    if (line && c.measureText(`${line} ${w}`).width > max) { c.fillText(line, x, y); y += size * lead; line = w; } else line = line ? `${line} ${w}` : w;
  }
  c.fillText(line, x, y); c.textAlign = 'left';
  return y + size * lead;
}

function stop(c: Ctx, C: Layout, k: keyof typeof path, y: number) {
  const s = path[k], n = C.type;
  if (C.portrait) {
    y = text(c, s.role, 24, 700, 24, y, 350, bone(), 1.3);
    y = text(c, s.dates, 18, 600, 24, y - 3, 350, HOT, 1.7);
    text(c, s.line, 19, 450, 24, y, 342, bone(0.86));
  } else {
    text(c, s.role, 42 * n, 700, 58, y, 1000, bone()); const w = Math.max(430, c.measureText(s.role).width), x = 58 + w + 70;
    text(c, s.dates, 28 * n, 600, 58, y + 46 * n, 700, HOT); text(c, s.line, 32 * n, 450, x, y, Math.min(700, 1390 - x), bone(0.86));
  }
}

const path2 = (c: Ctx, d: string, stroke: string, w: number) => { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(new Path2D(d)); };
const pill = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 4) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };

function data(c: Ctx, { W, H, portrait }: Layout) {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const m = 30, rows = Math.max(8, Math.round((H - 2 * m) / 62)), rh = (H - 2 * m) / rows, cols = portrait ? [0.16, 0.3, 0.2, 0.34] : [0.08, 0.2, 0.14, 0.1, 0.22, 0.12, 0.14];
  for (let i = 0; i < rows; i++) { let x = m; for (const f of cols) { const w = f * (W - 2 * m), a = [0.12, 0.2, 0.32, 0.5, 0.85][Math.floor(rnd() * 5)]; pill(c, x, m + i * rh, w - 7, rh - 7, 7, i === Math.floor(rows / 3) ? HOT : bone(a)); x += w; } }
}

function api(c: Ctx, { W, H, portrait }: Layout) {
  const n = 13, m = 30, L = portrait ? H : W, S = portrait ? W : H, pt = (x: number, y: number) => (portrait ? `${y} ${x}` : `${x} ${y}`);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const hot = i === 3 || i === 8; if (hot !== !!pass) continue;
    const a = m + (i * (S - 2 * m)) / (n - 1), b = S / 2 + (i - 6) * (portrait ? 7 : 9), d = m + (((i * 5) % n) * (S - 2 * m)) / (n - 1), ink = hot ? HOT : bone(0.8);
    path2(c, `M${pt(0, a)}C${pt(L * 0.25, a)} ${pt(L * 0.3, b)} ${pt(L * 0.5, b)}S${pt(L * 0.75, d)} ${pt(L, d)}`, ink, hot ? 7 : 3);
    [[21, a], [L - 21, d]].forEach(([x, y]) => { c.beginPath(); c.arc(portrait ? y : x, portrait ? x : y, hot ? 10 : 7, 0, 7); c.fillStyle = hot ? HOT : bone(); c.fill(); });
  }
  const [w, h] = portrait ? [170, 64] : [70, 190]; pill(c, W / 2 - w / 2, H / 2 - h / 2, w, h, 16, NONE, bone(), 5);
}

function logic(c: Ctx, { H, portrait }: Layout) {
  const k = H / 844, N = portrait ? [[195, 70], [195, 220], [85, 375], [305, 375], [85, 560], [305, 505], [305, 640], [195, 775]].map(([x, y]) => [x, y * k]) : [[120, 450], [360, 450], [620, 220], [620, 680], [900, 220], [840, 680], [1080, 680], [1320, 450]];
  const [w, h] = portrait ? [104, 62 * k] : [150, 90];
  ([[1, 2, 0], [2, 4, 0], [4, 7, 0], [0, 1, 1], [1, 3, 1], [3, 5, 1], [5, 6, 1], [6, 7, 1]] as const).forEach(([i, j, hot]) => {
    const [a, b] = N[i], [d, e] = N[j], x = (a + d) / 2, y = (b + e) / 2;
    path2(c, portrait ? `M${a} ${b}C${a} ${y} ${d} ${y} ${d} ${e}` : `M${a} ${b}C${x} ${b} ${x} ${e} ${d} ${e}`, hot ? HOT : bone(), hot ? 9 : 4);
  });
  N.forEach(([x, y], i) => {
    if (i === 1) { c.fillStyle = bone(); c.fill(new Path2D(`M${x} ${y - 52 * Math.min(1, k)}L${x + 72} ${y}L${x} ${y + 52 * Math.min(1, k)}L${x - 72} ${y}Z`)); } else pill(c, x - w / 2, y - h / 2, w, h, 14, i === 6 ? HOT : i % 3 ? bone() : NONE, i === 6 ? HOT : bone());
  });
}

const FACES: Record<FaceName, (c: Ctx, C: Layout) => void> = {
  logic, api, data,
  name(c, C) {
    const { H } = C;
    if (C.portrait) {
      const h = (H - 108 - 208 - 16) / 2;
      text(c, site.role, 27, 600, 24, 72, 350, bone());
      word(c, 'SYED', 'ultra-condensed', [22, 108, 346, h]); word(c, 'ZAIN', 'ultra-condensed', [22, 124 + h, 346, h]);
      text(c, site.job, 20, 450, 24, H - 160, 350, bone(0.82)); text(c, site.company, 20, 650, 24, H - 132, 350, bone()); text(c, site.seeking, 20, 650, 24, H - 90, 350, HOT);
    } else {
      const n = C.type; text(c, site.role, 38 * n, 600, 56, 74, 700, bone()); text(c, site.seeking, 34 * n, 600, 1384, 74, 800, HOT, 1.35, 'right');
      word(c, 'SYED', 'normal', [54, 118, 1332, 318]); word(c, 'ZAIN', 'semi-expanded', [54, 456, 1332, 318]);
      text(c, site.job, 32 * n, 450, 56, 840, 900, bone(0.82)); const w = c.measureText(site.job).width; text(c, site.company, 32 * n, 650, 56 + w + 24, 840, 700, bone());
    }
  },
  percoyo(c, C) { if (C.portrait) { word(c, 'PERCOYO', 'ultra-condensed', [24, 40, 342, C.H - 250], true); stop(c, C, 'percoyo', C.H - 168); } else { word(c, 'PERCOYO', 'ultra-condensed', [54, 58, 1332, 560]); stop(c, C, 'percoyo', 735); } },
  doctrue(c, C) {
    if (C.portrait) { const h = (C.H - 44 - 262 - 18) / 2; word(c, 'DOC', 'ultra-condensed', [22, 44, 346, h]); word(c, 'TRUE', 'ultra-condensed', [22, 62 + h, 346, h]); stop(c, C, 'doctrue', C.H - 212); } else { stop(c, C, 'doctrue', 105); word(c, 'DOCTRUE', 'ultra-condensed', [54, 290, 1332, 550]); }
  },
  zzeeh(c, C) {
    if (C.portrait) { word(c, 'ZZEEH', 'ultra-condensed', [22, 44, 346, C.H - 44 - 318]); word(c, 'Productions', 'ultra-condensed', [22, C.H - 294, 262, 66]); stop(c, C, 'zzeeh', C.H - 178); } else { word(c, 'ZZEEH', 'normal', [54, 58, 1332, 370]); word(c, 'Productions', 'semi-condensed', [54, 458, 1332, 200]); stop(c, C, 'zzeeh', 760); }
  },
  end(c, C) {
    if (C.portrait) { const h = C.H - 56 - 64 - 44; word(c, 'Let’s', 'ultra-condensed', [22, 56, 346, h * 0.32]); word(c, 'build', 'ultra-condensed', [22, 78 + h * 0.32, 346, h * 0.33]); word(c, 'something.', 'ultra-condensed', [22, 100 + h * 0.65, 346, h * 0.35]); } else { word(c, 'Let’s build', 'ultra-condensed', [54, 76, 1332, 330]); word(c, 'something.', 'ultra-condensed', [54, 440, 1332, 400]); }
  },
};

let pad: HTMLCanvasElement | null = null;

/** Runs a painter on the shared pad, in the layout's own pixels. */
export function paint(C: Layout, scale: number, draw: (c: Ctx) => void) {
  pad ??= document.createElement('canvas');
  pad.width = Math.round(C.W * scale); pad.height = Math.round(C.H * scale);
  const c = pad.getContext('2d', { alpha: false })!;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = NONE; c.fillRect(0, 0, pad.width, pad.height);
  c.setTransform(pad.width / C.W, 0, 0, pad.height / C.H, 0, 0); c.textBaseline = 'alphabetic';
  draw(c);
  return pad;
}

export const drawFace = (name: FaceName, C: Layout, scale: number) => paint(C, scale, (c) => FACES[name](c, C));
