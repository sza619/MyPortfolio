import { paint, text, word, type Stretch } from './faces';
import type { Layout } from './layout';
import { Slab, mat, type Faces, type PlateState } from './slab';

/*
 * What happens to a message. The form lifts off the page as a slab, splits into
 * three layers holding what was typed, and light runs through them while it is
 * on its way. When it lands, the layers lock, turn over and say thank you.
 */
export type Lead = { name: string; email: string; message: string };

const W = 360, H = 540, T = 22, GAP = 172, HITS = [0.3, 0.42, 0.56];
const C = { portrait: true, W, H, depth: T, radius: 28, eye: 1500 } as Layout;

const clamp = (v: number) => Math.min(1, Math.max(0, v)), seg = (a: number, b: number, t: number) => clamp((t - a) / (b - a)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x: number) => 1 - Math.pow(1 - x, 3);

export const firstName = (name: string) => { const n = name.trim().split(/\s+/)[0] ?? ''; return n.length > 1 && n.length < 15 && !/[@./\d]/.test(n) ? n[0].toUpperCase() + n.slice(1) : ''; };
const wide = (t: string): Stretch => (t.length < 4 ? 'normal' : t.length < 6 ? 'semi-condensed' : 'ultra-condensed');
const tall = (t: string, h: number) => h * Math.min(1, 9 / t.length);

function faces(lead: () => Lead): Faces {
  return {
    names: ['name', 'email', 'message', 'thanks'],
    draw: (n, _, k) => paint(C, k, (c) => {
      const { name, email, message } = lead(), bone = 'rgb(255,0,0)', hot = 'rgb(0,255,0)', x = 24, w = W - 48;
      if (n === 'thanks') {
        const who = firstName(name);
        if (who) { word(c, 'Thank', 'ultra-condensed', [x, 34, w, 120]); word(c, 'you,', 'semi-condensed', [x, 168, w, 126]); const t = `${who}.`, h = tall(t, 118); word(c, t, wide(t), [x, 312, w, h]); } else { word(c, 'Thank', 'ultra-condensed', [x, 36, w, 180]); word(c, 'you.', 'semi-condensed', [x, 236, w, 190]); }
        text(c, 'Your message is with me.', 20, 600, x, H - 64, w, bone); text(c, 'I’ll reply soon.', 20, 600, x, H - 36, w, hot);
        return;
      }
      text(c, { name: 'Name', email: 'Email', message: 'Message' }[n]!, 22, 600, x, 52, w, hot);
      if (n === 'message') { c.save(); c.beginPath(); c.rect(0, 0, W, H - 30); c.clip(); text(c, message.replace(/\s+/g, ' ').slice(0, 260), 34, 600, x, 108, w, bone, 1.24); c.restore(); return; }
      const parts = n === 'name' ? name.trim().split(/\s+/).slice(0, 3) : email.replace('@', ' @').split(' ');
      const h = Math.min(130, (H - 110) / parts.length - 16); let y = 82; parts.forEach((p) => { if (!p) return; const r = tall(p, h); word(c, p, wide(p), [x, y, p.length < 3 ? w * p.length * 0.36 : w, r]); y += r + 16; });
    }),
  };
}

export class Thanks {
  private slab: Slab | null; private lead: Lead = { name: '', email: '', message: '' };
  private raf = 0; private t0 = 0; private landed = 0; private back = 0; private from = { x: 0, y: 0, s: 1 }; private vw = 0; private vh = 0; private s = 1;
  private lx = 0; private tx = 0; private buzzed = 0; private ready: (() => void) | null = null; private locked: (() => void) | null = null; private home: (() => void) | null = null;
  constructor(private canvas: HTMLCanvasElement) { this.slab = Slab.create(canvas, faces(() => this.lead)); }
  get works() { return !!this.slab; }

  private fit() {
    const w = innerWidth, h = innerHeight; if (w === this.vw && h === this.vh) return;
    const s = Math.min(w / 412, h / 740, 1.5), first = !this.vw; this.vw = w; this.vh = h;
    this.slab!.size(w, h); if (first || Math.abs(s - this.s) > 0.01) this.slab!.layout(C, s); this.s = s; this.slab!.place((w - W * s) / 2, (h - H * s) / 2 - 26 * s);
  }

  /** The form, at `box` on the screen, becomes the slab. */
  start(box: DOMRect, lead: Lead) {
    this.lead = lead; this.vw = 0; this.fit(); while (this.slab!.prepare()); // paint what was typed before anything moves
    this.from = { x: (box.left + box.width / 2 - this.vw / 2) / this.s, y: (box.top + box.height / 2 - this.vh / 2) / this.s + 26, s: Math.min(box.width / W, box.height / H) / this.s };
    this.t0 = performance.now(); this.landed = this.back = this.buzzed = 0; this.stop(); this.raf = requestAnimationFrame(this.tick);
  }
  /** It arrived. Resolves when the words are lit. */
  land(locked: () => void) { return new Promise<void>((r) => { this.ready = r; this.locked = locked; this.landed = Math.max(performance.now(), this.t0 + 1900); }); }
  /** It did not. The slab goes back to being the form. */
  giveBack() { return new Promise<void>((r) => { this.home = r; this.back = Math.max(performance.now(), this.t0 + 1300); }); }
  /** Reduced motion: only the finished picture. */
  still(lead: Lead) { this.lead = lead; this.vw = 0; this.fit(); this.draw(9, 9, 0); }
  point(x: number) { this.tx = (x / innerWidth) * 2 - 1; }
  stop() { cancelAnimationFrame(this.raf); }

  private tick = (now: number) => {
    this.fit(); this.lx += (this.tx - this.lx) * 0.08;
    const t = (now - this.t0) / 1000, u = this.landed ? (now - this.landed) / 1000 : -1, b = this.back ? seg(0, 0.75, (now - this.back) / 1000) : 0;
    this.draw(t, u, b);
    if (u > 0) { const hit = HITS.filter((h) => u > h).length; if (hit > this.buzzed) { this.buzzed = hit; navigator.vibrate?.(hit === 3 ? 28 : 12); } }
    if (u > 0.3 && this.locked) { this.locked(); this.locked = null; }
    if (u > 2.1 && this.ready) { this.ready(); this.ready = null; }
    if (b >= 1) { this.home?.(); this.home = null; return; }
    this.raf = requestAnimationFrame(this.tick);
  };

  private draw(t: number, u: number, b: number) {
    const away = inOut(b), lift = inOut(seg(0.12, 1.05, t)) * (1 - away), split = inOut(seg(0.4, 1.25, t)) * (1 - away), up = inOut(seg(0.52, 1.5, u)), calm = seg(1.4, 2.4, u);
    let knock = 0, flash = 0; HITS.forEach((h, j) => { if (u > h) { const d = u - h; knock += Math.exp(-d * 10) * Math.sin(d * 40) * (1 + j * 0.7); flash = Math.max(flash, Math.exp(-d * 4) * (0.55 + j * 0.22)); } });
    const f = this.from, sway = Math.sin(t * 0.9);
    const x = mix(f.x, 0, lift) + knock * 4, y = mix(f.y, 0, lift) + Math.sin(t * 1.7) * 5 * split * (1 - up), s = mix(mix(f.s, 0.755, lift), 1, up);
    const rx = mix(57 * lift, 3 + Math.cos(t * 0.6) * 1.5 * calm, up), rz = mix((-24 - t * 2.2) * lift, 0, up), ry = up * 180 + up * (-15 + sway * 3 * calm + this.lx * 8) + knock * 2;
    const S = mat.of(); S[0] = S[5] = s;
    const G = mat.chain(mat.move(x, y, -knock * 24), S, mat.turn('x', rx), mat.turn('y', ry), mat.turn('z', rz));
    const facing = (((ry + 90) % 180) + 180) % 180 - 90, slant = W + H * 0.2126, far = 9999, lit = seg(1.3, 2.1, u);
    const reveal = u < 0 ? -far : lit <= 0 ? -far : lit >= 1 ? far : -40 + (slant + 80) * inOut(lit);
    const z = [0, 1, 2].map((j) => { const shut = u > 0 ? Math.pow(seg(HITS[j] - 0.34, HITS[j], u), 1.8) : 0; return (1 - j) * mix(T * 1.06, GAP, split * (1 - shut)); });
    const plates: PlateState[] = z.map((d, j) => {
      const run = Math.pow(Math.max(0, Math.sin((t * 1.15 - j * 0.2) * Math.PI * 2)), 2); // light runs down the layers while it sends
      return {
        m: mat.mul(G, mat.move(0, 0, d)), front: ['name', 'email', 'message'][j], back: j === 2 && u > 0 ? 'thanks' : null, flip: false,
        lit: Math.max(split * (0.28 + 0.72 * run) * (1 - seg(0.2, 0.7, u)), flash), dim: 0, art: 1, shade: Math.max(1 - out(seg(0, 0.4, t)), Math.pow(Math.abs(facing) / 90, 2.2) * 0.6, away * seg(0.6, 1, b)),
        above: j && split > 0.02 && up < 0.5 ? Math.max(1, z[j - 1] - d) : 0, reveal: j === 2 && up > 0.5 ? reveal : far, band: W * 0.5 - (facing / 46) * W * 0.8 - this.lx * W * 0.35 + Math.sin(t * 0.7) * W * 0.3, gate: 0, shift: [0, 0], paper: -far,
      };
    });
    this.slab!.draw({ plates, strip: 0.16 - facing / 90 + this.lx * 0.3, time: t, flash, cover: 0, sweep: 0, scrim: 0, halo: [W * 0.4, H * 0.16, H * 0.62, (0.75 + flash * 0.5) * out(seg(0, 0.9, t)) * (1 - b)], beam: [0, 0] });
  }
}
