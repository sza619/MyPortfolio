import { landscape, portrait, type Layout, type Rect } from './layout';
import { Slab, mat, type PlateState, type Scene } from './slab';
import { END, PACE, clock, hold, holds, real, stops } from './timeline';

/*
 * One loop, one timeline. Scroll sets the time, a light smoothing follows it,
 * and draw() places everything for that moment, forwards and backwards.
 *
 * The slab lives on one canvas (slab.ts). Page elements on top of it only ever
 * change transform and opacity, few of them exist at a time, and each set is
 * warmed up before its scene so the phone never has to paint it mid-scroll.
 */

type El = HTMLElement;
type Seen = { t?: string; o?: number; v?: boolean };
type Wipe = { n: El; k: number[]; i: El; r: El; l: El; sk: El[]; q: number[] | null; b: El[] };
type Piece = { n: El; w: number; h: number; hot: El | null; em: El[]; focus: El[] };

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (a: number, b: number, q: number) => clamp((q - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => x * x * (3 - 2 * x);
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 4);
const back = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const blend = (a: Rect, b: Rect, k: number) => a.map((v, j) => mix(v, b[j], k)) as Rect;

const HITS = [20.72, 20.86, 21.0]; // when each layer locks home
const MATCH = [0, 3, 4]; // photos of the same guest
const SLOTS = [[0, 1, 2, 3, 4, 5], [0, 3, 1, 2, 4, 5], [0, 2, 5, 1, 3, 4], [4, 1, 5, 0, 2, 3]];
const BEATS = [[6.95, 7.4], [7.65, 8.1], [8.2, 8.58]];
const FLIPS = [[8.18], [6.86], [7.56], [8.42], [], []];

const intro0 = (from: number, now: number) => (now - from) / 1000;

export class Stage {
  private slab: Slab | null;
  private C!: Layout;
  private R: Record<string, El> = {};
  private seen = new WeakMap<Element, Seen>();
  private pieces: Piece[][] = [];
  private wipes: Wipe[] = [];
  private units: El[] = []; private bars: El[] = [];
  private links: HTMLAnchorElement[] = []; private here = '';
  private unit = 1; private size = 1; private bleed = 0; private screen = '';
  private cur = 0; private vel = 0; private lx = 0; private ly = 0; private tx = 0; private ty = 0; private glow: number | null = null; private lift = 0; private low = 0; private slow = 0; private top = 0; private side = 0;
  private raf = 0; private last = 0; private t0: number | null = null; private ready = false; private still: number | null = null;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  private tall = matchMedia('(max-aspect-ratio: 1/1)');
  private probe = document.createElement('div');
  private stop = new AbortController();
  private timer: ReturnType<typeof setTimeout>;

  constructor(private root: El) {
    root.querySelectorAll<El>('[data-r]').forEach((n) => { this.R[n.dataset.r!] = n; });
    this.R.track = root;
    this.slab = Slab.create(this.R.canvas as HTMLCanvasElement);
    if (!this.slab) { document.documentElement.classList.add('plain'); this.timer = setTimeout(() => {}, 0); return; }
    this.probe.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(this.probe);
    this.collect();
    this.fit();
    this.jump(location.hash);
    this.cur = this.goal();

    const on = { passive: true, signal: this.stop.signal } as const;
    addEventListener('scroll', this.wake, on);
    addEventListener('resize', () => { this.fit(); this.wake(); }, on);
    addEventListener('pointermove', (e) => this.point(e.clientX, e.clientY), on);
    addEventListener('touchmove', (e) => this.point(e.touches[0].clientX, e.touches[0].clientY), on);
    document.addEventListener('visibilitychange', this.wake, on);
    this.calm.addEventListener('change', () => { this.still = null; this.wake(); }, on);
    this.links = this.all(root, '[data-to]') as HTMLAnchorElement[];
    this.links.forEach((n) => n.addEventListener('click', (e) => { if (this.jump(n.hash)) { e.preventDefault(); history.replaceState(null, '', n.hash); } this.menu(false); }, { signal: this.stop.signal }));
    this.R.mb.addEventListener('click', () => this.menu(this.R.mb.getAttribute('aria-expanded') !== 'true'), { signal: this.stop.signal });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.R.mb.getAttribute('aria-expanded') === 'true') { this.menu(false); this.R.mb.focus(); } }, { signal: this.stop.signal });
    document.addEventListener('pointerdown', (e) => { if (!this.R.menu.contains(e.target as Node)) this.menu(false); }, on);
    this.R.bc.addEventListener('click', () => document.getElementById('contact')?.scrollIntoView(), on);

    const go = () => { if (!this.ready) { this.ready = true; this.wake(); } };
    Promise.all(['ultra-condensed', 'semi-condensed', 'normal', 'semi-expanded'].map((w) => document.fonts.load(`900 ${w} 100px 'Anybody Variable'`)).concat(document.fonts.load("600 16px 'Instrument Sans Variable'"))).then(go, go);
    this.timer = setTimeout(go, 1500);
  }

  destroy() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.stop.abort(); this.probe.remove(); this.ready = false; }

  /** Go straight to a part of the story. */
  private jump(hash: string) {
    const at = stops[hash.slice(1) as keyof typeof stops];
    if (at !== undefined) { scrollTo({ top: at * this.unit, behavior: 'instant' }); return true; }
    if (hash !== '#contact') return false;
    document.getElementById('contact')?.scrollIntoView(); return true;
  }
  private menu(open: boolean) { this.R.mb.setAttribute('aria-expanded', String(open)); this.R.menu.classList.toggle('open', open); }

  private all(n: ParentNode, s: string) { return [...n.querySelectorAll<El>(s)]; }

  private collect() {
    const { R } = this, ks = [...R.bricks.children].filter((n) => n.classList.contains('k')) as El[];
    this.pieces = [0, 1, 2, 3, 4, 5].map((i) => [0, 1, 2, 3, 4].map((s) => {
      const n = ks[s * 6 + i];
      return { n, w: 0, h: 0, hot: n.querySelector<El>('.hot'), em: this.all(n, '.st em'), focus: this.all(n, '.focus') };
    }));
    this.wipes = this.all(this.root, '[data-w]').map((n) => ({
      n, k: n.dataset.w!.split(',').map(Number), i: n.querySelector<El>('.wi')!, r: n.querySelector<El>('.wl.r')!, l: n.querySelector<El>('.wl.l')!,
      sk: this.all(n, '.sk span'), q: n.dataset.q ? n.dataset.q.split(',').map(Number) : null, b: this.all(n, '.q b'),
    }));
    this.units = this.all(R.bricks, '.iu'); this.bars = this.all(R.bricks, '.now');
  }

  /** Pick the phone or landscape design and scale it to the screen. */
  private fit() {
    const vw = this.probe.clientWidth, vh = this.probe.clientHeight, key = `${vw}x${vh}`;
    if (key === this.screen) return;
    const time = this.screen ? scrollY / this.unit : null;
    this.screen = key;
    const tall = this.tall.matches, H = tall ? Math.min(900, Math.max(690, (vh / vw) * 390)) : 900;
    const short = !tall && Math.min(vw / 1440, vh / 900) < 0.55; // a phone held sideways
    const C = this.C = tall ? portrait(H) : landscape(short), s = Math.min(vw / C.W, vh / H), R = this.R;
    R.fit.classList.toggle('short', short);
    this.unit = PACE * vh; this.bleed = Math.max(0, (vw / s - C.W) / 2);
    R.track.style.height = `calc(${(END + 0.35) * PACE * vh}px + 100lvh)`;
    const css = R.fit.style; this.side = (vw - C.W * s) / 2; this.top = (vh - H * s) / 2; this.size = s;
    this.slab!.size(R.stage.clientWidth, R.stage.clientHeight); this.slab!.layout(C, s);
    css.setProperty('--H', `${H}px`); css.setProperty('--bx', `${this.bleed}px`);
    css.setProperty('--qs', String(Math.min(1, H / 800)));
    const nat = [null, C.dash, C.photos, C.steps, C.proof];
    this.pieces.forEach((row, i) => row.forEach((p, j) => { const r = nat[j]?.[i] ?? [0, 0, C.rows.w, C.rows.h]; p.w = r[2]; p.h = r[3]; p.n.style.width = `${p.w}px`; p.n.style.height = `${p.h}px`; }));
    [R.br, R.bc, R.be].forEach((n) => { n.style.width = `${C.button[0]}px`; n.style.height = `${C.button[1]}px`; n.style.fontSize = `${C.button[2] * C.type}px`; });
    this.still = null;
    if (time !== null) scrollTo(0, time * this.unit);
  }

  private goal() { return Math.min(END, Math.max(0, scrollY / this.unit)); }
  private point(x: number, y: number) { this.tx = clamp(x / innerWidth) * 2 - 1; this.ty = clamp(y / innerHeight) * 2 - 1; this.wake(); }
  private wake = () => { if (!this.raf && this.ready) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } };

  private tick = (t: number) => {
    this.raf = 0;
    if (document.hidden || scrollY > (END * this.unit) + innerHeight * 1.1) return; // hidden tab, or the slab has scrolled away
    const frame = this.last ? t - this.last : 16, dt = Math.min(0.05, frame / 1000), goal = this.goal(), ease = (k: number) => 1 - Math.exp(-dt * k);
    this.last = t; this.t0 ??= t;
    if (this.calm.matches) {
      // Reduced motion: no movement between scenes, only their composed stills.
      const stills = [0, 1.6, 2.5, 3.3, 4.1, 4.9, 6.75, 7.5, 8.6, 10.5, 12.8, 14.15, 15.3, 16.4, 18.3, 20, 22].map(real);
      holds.forEach((h) => { if (h.len) stills.push(h.start + h.len * 0.9); });
      const p = stills.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
      if (p !== this.still) { this.still = this.cur = p; this.lx = this.ly = this.vel = 0; this.glow = null; this.draw(p, 1.2, 9); }
      return;
    }
    this.still = null;
    // the browser bar hides while scrolling: ease the scene to the middle of the taller screen
    const spare = (innerHeight - this.probe.clientHeight) / 2; this.lift += (spare - this.lift) * ease(6); if (Math.abs(spare - this.lift) < 0.1) this.lift = spare;
    // a phone that cannot keep up gets a slightly softer canvas, never a stutter
    if (intro0(this.t0, t) > 2.5) { this.slow = this.slow * 0.94 + frame * 0.06; if (this.slow > 21 && ++this.low > 24) { this.low = 0; this.slow = 16; this.slab!.slower(); } }
    const was = this.cur, intro = intro0(this.t0, t);
    this.cur += (goal - this.cur) * ease(11);
    if (Math.abs(goal - this.cur) < 0.0004) this.cur = goal;
    this.vel += (Math.max(-3, Math.min(3, (this.cur - was) / dt)) - this.vel) * ease(8);
    this.lx += (this.tx - this.lx) * ease(5); this.ly += (this.ty - this.ly) * ease(5);
    this.draw(this.cur, t / 1000, intro);
    const alive = this.cur < 1.2 || this.cur > END - 1.2 || intro < 2.2 || this.cur !== goal || this.lift !== spare || Math.abs(this.vel) > 0.004 || Math.abs(this.tx - this.lx) > 0.003 || Math.abs(this.ty - this.ly) > 0.003;
    const more = intro > 1.7 && this.slab!.prepare(); // the other faces are painted one per frame once the opening is over
    if (alive || more) this.raf = requestAnimationFrame(this.tick);
  };

  /* write only what changed */
  private memo(n: Element) { let s = this.seen.get(n); if (!s) this.seen.set(n, (s = {})); return s; }
  private move(n: El, v: string) { const s = this.memo(n); if (s.t !== v) { s.t = v; n.style.transform = v; } }
  private fade(n: El, v: number) { v = v < 0.004 ? 0 : v > 0.996 ? 1 : Math.round(v * 1000) / 1000; const s = this.memo(n); if (s.o !== v) { s.o = v; n.style.opacity = String(v); } }
  private show(n: El, on: boolean) { const s = this.memo(n); if (s.v !== on) { s.v = on; n.style.visibility = on ? 'visible' : 'hidden'; } }
  /** A slanted window: the frame slides, its contents stay still. */
  private slide(frame: El, inner: El, px: number) {
    if (Math.abs(px) < 0.5) { this.move(frame, 'none'); this.move(inner, 'none'); return; }
    this.move(frame, `translate3d(${px.toFixed(1)}px,0,0) skewX(-12deg)`); this.move(inner, `skewX(12deg) translate3d(${(-px).toFixed(1)}px,0,0)`);
  }

  /** `now` is scroll time, `t` is seconds for the idle drift, `intro` is seconds since the page opened. */
  draw(now: number, t: number, intro: number) {
    const { C, R } = this, { W, H, depth: T } = C, { story: p, at } = clock(now);
    const sg = (a: number, b: number) => seg(a, b, p), I = (a: number, b: number) => seg(a, b, intro);

    // where the slab is
    const K = C.pose; let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const A = K[i], Z = K[i + 1], k = smooth(seg(A[0], Z[0], p)), v = A.map((a, j) => mix(a, Z[j], k));
    let [, x, , s, rx, ry] = v; const [, , y, , , , rz, act, open] = v;
    if (p === hold('award').at && at.third + at.award > 0) {
      const edge = Math.abs(A[1]) || Math.abs(Z[1]), a = hold('third').len > 0;
      x = edge * (a ? mix(-1, 1, smooth(seg(0.35, 1.5, at.third))) : -1); if (at.award > 0) x = mix(x, -x, smooth(seg(0.35, 1.3, at.award)));
    }
    const quiet = p > 5.6 && p < 11 ? 0.25 : 1, idle = 1 - sg(0.2, 1.2) + sg(20.9, 21.5), arrive = out(I(0, 1.7));
    // in the words scene the slab points straight at the eye, so only its lit edge shows
    ry += Math.atan(x / C.eye) * 57.3 * sg(16.7, 17.05) * (1 - sg(20.1, 20.4));
    ry += this.lx * C.pointer * quiet + Math.sin(t * 0.5) * 2.2 * idle - (1 - arrive) * 34;
    rx += -this.ly * C.pointer * 0.7 * quiet + Math.cos(t * 0.41) * 1.2 * idle - this.vel * 1.5 * quiet + (1 - arrive) * 10;
    s *= mix(0.9, 1, arrive);

    let knock = 0, flash = 0;
    HITS.forEach((h, j) => { if (p > h) { const d = p - h; knock += Math.exp(-d * 11) * Math.sin(d * 42) * (1 + j * 0.8); flash = Math.max(flash, Math.exp(-d * 5) * (0.5 + j * 0.25)); } });
    const gx = x + knock * W * 0.012, gz = -T / 2 - knock * 26, gy = ry + knock * 3;
    this.move(R.fit, `translate3d(${this.side.toFixed(2)}px,${(this.top + this.lift).toFixed(2)}px,0) scale(${this.size})`);
    this.slab!.place(this.side, this.top + this.lift);
    if (p > 4 && p < 13.75) this.move(R.g, `translate3d(${gx.toFixed(2)}px,${y.toFixed(2)}px,${gz.toFixed(2)}px) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateY(${gy.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`);

    // the four plates
    const full = p > 6.05 && p < 10.61, edgeOn = sg(16.65, 17.05) * (1 - sg(20.15, 20.55)), dawn = I(0.05, 0.5);
    const facing = (((ry + 90) % 180) + 180) % 180 - 90, sweep = (((now * 0.9) % 2.4) - 1.2);
    const band = W * 0.55 + (-facing / 46) * W * 0.8 - this.lx * W * 0.3 + Math.sin(t * 0.37) * W * 0.16 * idle + (open > 0.5 && p < 6 ? (rz + 25) * W * 0.02 : 0);
    const slant = W + H * 0.2126, far = slant + W * 3, line = (k: number) => (k <= 0 ? -far : k >= 1 ? far : -40 + (slant + 80) * inOut(k));
    const reveal = p < 6 ? line(I(0.22, 1.2)) : p > 20.3 ? line(sg(21.02, 21.55)) : far;
    const paper = p < 10.6 || p > 13.6 ? -far : line(sg(10.62, 11));
    const turned = (a: number) => Math.max(-1, Math.min(1, ((((ry - a + 180) % 360) + 360) % 360 - 180) / 80)) * W * 0.1;
    const plates: PlateState[] = [], fly = C.fly * sg(1.75, 2.2);
    if (!full) {
      const s3 = mat.of(); s3[0] = s3[5] = s;
      const G = mat.chain(mat.move(gx, y, gz), s3, mat.turn('x', rx), mat.turn('y', gy), mat.turn('z', rz)), depth = [0, 0, 0, 0];
      for (let j = 0; j < 4; j++) {
        if (j && p > 6.02 && p <= 20.1) break;
        let m = G;
        if (j && p > 19) {
          const f = Math.pow(1 - sg(HITS[j - 1] - 0.62, HITS[j - 1]), 1.7), sx = [0, -1, 1, 0][j], sy = [0, -0.25, 0.35, 1][j]; depth[j] = -j * T * 1.06 - f * 260;
          m = mat.chain(G, mat.move(sx * W * 2.4 * f, sy * H * 1.7 * f, depth[j] - knock * j * 7), mat.turn('z', sx * 70 * f), mat.turn('y', sx * 90 * f), mat.turn('x', sy * 50 * f));
        } else { const d = act - j; depth[j] = mix(-j * T * 1.06, C.gap * d + (d > 0 ? d * d * C.gap * fly : 0), open); m = mat.mul(G, mat.move(0, 0, depth[j])); }
        let l = 0;
        if (p < 6) {
          l = Math.max(0, 1 - Math.abs(act - j) * 1.7) * sg(1.9, 2.25) * (1 - sg(5.05, 5.4));
          l = Math.max(l, smooth(sg(0.7 + j * 0.16, 1 + j * 0.16)) * 0.5 * (1 - sg(1.85, 2.1)));
          if (!j) l = Math.max(l, sg(5.2, 5.6) * (1 - sg(5.8, 6)) * 0.8);
        }
        l = Math.max(l, j ? 0 : edgeOn, p > 20.5 ? flash : 0);
        const dim = p < 5.9 && open > 0.5 ? clamp(Math.abs(act - j) * 0.75) * sg(1.9, 2.2) * 0.55 : 0;
        plates.push({
          m, lit: l, dim, art: j ? 0.42 + 0.58 * Math.min(1, l * 1.4) : 1, shade: Math.max(1 - dawn, Math.pow(Math.abs(facing) / 90, 2.2) * 0.6), above: j && open > 0.02 && p < 6 ? Math.max(1, depth[j - 1] - depth[j]) : 0,
          front: j ? (['logic', 'api', 'data'] as const)[j - 1] : p < 6 ? 'name' : p > 14.2 && p < 16.2 ? 'doctrue' : p > 20.3 ? 'end' : null, back: j ? null : p > 13 && p < 14.8 ? 'percoyo' : p > 15.4 && p < 17.4 ? 'zzeeh' : null, flip: p > 15.4,
          reveal: j ? far : reveal, band, paper: j ? -far : paper, gate: j || p > 6 ? 0 : Math.pow(sg(5.35, 5.92), 2) * 0.75,
          shift: p > 13.2 && p < 14.8 ? [-turned(180), 0] : p > 14.2 && p < 15.6 ? [turned(0), 0] : [0, 0],
        });
      }
    }

    // light in the room
    const aim = p < 1 ? out(I(0.2, 1.4)) * (0.8 + 0.1 * Math.sin(t * 0.6)) : p < 6 ? 0.7 : p < 10.7 ? 0 : p < 13.2 ? 0.7 : p < 16.6 ? 0.9 : p < 20.4 ? 0.35 : 0.9;
    this.glow = this.glow === null ? aim : this.glow + (aim - this.glow) * 0.12;
    const scene: Scene = {
      plates, strip: 0.16 - facing / 90 + this.lx * 0.35 + Math.sin(t * 0.37) * 0.08 * idle, time: t, flash, cover: sg(5.96, 6.05) * (1 - sg(10.61, 10.7)), sweep: sweep * 1.2 + 0.5, scrim: sg(1.95, 2.3) * (1 - sg(5.1, 5.45)),
      halo: [x + W * 0.36 + this.lx * 40, y + H * 0.14, (C.portrait ? H * 0.5 : W * 0.5), this.glow + flash * 0.4], beam: [x * C.eye / (C.eye - gz), edgeOn],
    };
    this.slab!.draw(scene);

    this.assemble(p, at.moments, at.build, at.proof);

    // type opened and closed by the light
    const run = W + 2 * this.bleed + 180;
    this.wipes.forEach((w) => {
      const [a, b, c, d] = w.k, live = now > a && now < d; this.show(w.n, live); if (!live) return;
      const q = -(1 - out(seg(a, b, now))) + Math.pow(seg(c, d, now), 2);
      this.slide(w.n, w.i, q * run); this.fade(w.r, q < -0.002 ? 1 : 0); this.fade(w.l, q > 0.002 ? 1 : 0);
      w.sk.forEach((n, j) => this.move(n, `translate3d(${((1 - out(seg(a + 0.1 + j * 0.05, b + 0.1 + j * 0.07, now))) * W * 0.5).toFixed(1)}px,0,0)`));
      if (w.q) { const e = seg(w.q[0], w.q[1], now) * (w.b.length + 1.5); w.b.forEach((n, j) => this.fade(n, 0.13 + 0.87 * clamp((e - j) / 1.5))); }
    });

    // the menu: always there on wide screens, on phones it arrives once the name has been read
    const nav = C.portrait ? sg(0.6, 0.95) : I(1.2, 1.7); this.show(R.menu, nav > 0); this.fade(R.menu, nav);
    const here = p < 5.6 ? '' : p < 13.4 ? '#work' : p < 16.8 ? '#experience' : '';
    if (here !== this.here) { this.here = here; this.links.forEach((n) => (n.hash === here ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current'))); }

    // Resume never leaves the screen
    const bi = out(I(1.05, 1.65)), dock = inOut(sg(0.35, 0.95)), home = inOut(sg(21.1, 21.6)), [ra, rb, rc] = C.resume, pick = (j: number) => mix(mix(ra[j], rb[j], dock), rc[j], home);
    this.show(R.br, bi > 0); this.move(R.br, `translate3d(${pick(0).toFixed(1)}px,${(pick(1) + (1 - bi) * 130).toFixed(1)}px,0) scale(${pick(2).toFixed(3)})`);
    const gone = inOut(sg(0.3, 0.8)); this.show(R.bc, bi > 0 && gone < 1); this.move(R.bc, `translate3d(${C.contact[0]}px,${(C.contact[1] + (1 - bi) * 170 + gone * 130).toFixed(1)}px,0)`);
    this.show(R.be, p > 21.12); this.move(R.be, `translate3d(${C.email[0]}px,${(C.email[1] + (1 - back(sg(21.12, 21.65))) * 130).toFixed(1)}px,0)`);
  }

  /** Six pieces that are the queue, then the dashboard, the photos, the path of a request and what it adds up to. */
  private assemble(p: number, m: number, b1: number, b2: number) {
    const { C, R } = this, { W, H, depth: T } = C, q = C.rows, sg = (a: number, b: number) => seg(a, b, p), live = p > 4.4 && p < 13.75;
    this.show(R.bricks, live);
    // each set is painted, all but invisible, before its scene needs it
    const warm = [p > 4.4 + 0, p > 7.5, p > 9.3, m > 1.2, p > 10.9];
    this.pieces.forEach((els, i) => {
      if (!live) { els.forEach((e) => this.show(e.n, false)); return; }
      let slot = SLOTS[0][i], lift = 0, sway = 0;
      BEATS.forEach(([a, b], j) => {
        const from = SLOTS[j][i], to = SLOTS[j + 1][i], far = to - from > 1; if (from === to) return;
        slot += (to - from) * (far ? inOut(sg(a, b)) : back(sg(a + 0.1 + from * 0.025, b + 0.02)));
        const u = Math.sin(Math.PI * sg(a, b)); if (far) { lift += u * 190; sway += u; } else lift -= u * 4;
      });
      const row: Rect = [q.x, q.y + slot * (q.h + q.gap), q.w, q.h], mine = MATCH.includes(i);
      const enter = out(sg(5.68 + i * 0.055, 6.36 + i * 0.055)), toDash = inOut(sg(8.68 + i * 0.05, 9.2 + i * 0.05)), toPhoto = inOut(seg(0.04 + i * 0.05, 0.6 + i * 0.05, m)), leave = inOut(sg(10.66 + (5 - i) * 0.02, 11.05 + (5 - i) * 0.02)), drop = out(sg(11.16 + i * 0.07, 11.46 + i * 0.07)), toProof = inOut(sg(11.86 + i * 0.06, 12.32 + i * 0.06));
      const found = smooth(seg(1.0 + i * 0.07, 1.25 + i * 0.07, m)), near = mine ? smooth(seg(1.45, 1.8, m)) : 0;
      let st: number[], r: Rect, z = 6, rx = 0, ry = 0, o = 1, x = 0;
      if (p < 8.68 + i * 0.05) { st = [1, 0, 0, 0, 0]; r = row; z += lift + (1 - enter) * 950; rx = (1 - enter) * -52; ry = sway * -9; x = sway * W * 0.015 + (1 - enter) * (i % 2 ? 1 : -1) * W * 0.18; o = clamp(enter * 3); }
      else if (p < 10.64) {
        r = blend(blend(row, C.dash[i], toDash), C.photos[i], toPhoto);
        const u = Math.sin(Math.PI * (toPhoto > 0 ? toPhoto : toDash)); z += u * (200 + ((i * 97) % 160)) + near * 46; ry = u * (i % 2 ? 26 : -26); rx = u * ((i % 3) - 1) * 22;
        st = toPhoto > 0 ? [0, 1 - seg(0.3, 0.55, toPhoto), seg(0.3, 0.62, toPhoto), 0, 0] : [1 - seg(0.62, 0.72, toDash), seg(0.28, 0.62, toDash), 0, 0, 0];
      } else if (p < 11.12) { r = C.photos[i]; const e = Math.pow(leave, 2); z += e * 1050 + near * 46; rx = e * (i % 2 ? 40 : -34); ry = e * ((i % 3) - 1) * 40; x = e * (r[0] + r[2] / 2 - W / 2) * 1.3; o = 1 - seg(0.55, 0.95, leave); st = [0, 0, 1, 0, 0]; }
      else if (p < 11.86 + i * 0.06) { r = C.steps[i]; z += (1 - drop) * 420; ry = (1 - drop) * 30; o = clamp(drop * 2.5); st = [0, 0, 0, 1, 0]; }
      else { r = blend(C.steps[i], C.proof[i], toProof); const u = Math.sin(Math.PI * toProof); z += u * (90 + i * 26); ry = u * (i % 2 ? 14 : -14); st = [0, 0, 0, 1 - seg(0.25, 0.5, toProof), seg(0.38, 0.62, toProof)]; }
      els.forEach((e, j) => {
        const on = st[j] > 0 && o > 0, soon = !on && warm[j] && st.indexOf(1) < j && (p - [4.4, 7.5, 9.3, 10.6, 10.9][j]) * 12 + (j === 3 ? (m - 1.2) * 12 : 0) > i;
        this.show(e.n, on || soon); if (!on && !soon) return;
        if (soon) { const q0 = [row, C.dash[i], C.photos[i], C.steps[i], C.proof[i]][j]; this.fade(e.n, 0.005); this.move(e.n, `translate3d(${q0[0].toFixed(1)}px,${q0[1].toFixed(1)}px,${T / 2 + 1}px)`); return; }
        const dull = j === 0 ? 1 - 0.55 * (i === 2 ? sg(7.6, 7.8) : i === 0 ? sg(8.2, 8.4) : 0) : j === 2 && !mine ? 1 - found * 0.78 : 1;
        this.fade(e.n, st[j] * o * dull);
        this.move(e.n, `translate3d(${(r[0] + r[2] / 2 - e.w / 2 + x).toFixed(2)}px,${(r[1] + r[3] / 2 - e.h / 2).toFixed(2)}px,${(T / 2 + z + j * 1.5).toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(r[2] / e.w).toFixed(4)},${(r[3] / e.h).toFixed(4)})`);
      });
      const [a, b, c, st3] = els;
      if (p > 11 && p < 12.7) { const d = b1 - 0.1 - i * 0.13; this.fade(st3.hot!, d < -0.06 ? 0 : d < 0 ? 1 + d / 0.06 : i === 5 ? 1 : Math.exp(-d * 5)); }
      if (p < 9.6) {
        a.em.forEach((e, j) => { const f = FLIPS[i], inn = j ? sg(f[j - 1], f[j - 1] + 0.1) : 1, off = f[j] !== undefined ? sg(f[j], f[j] + 0.1) : 0; this.fade(e, inn * (1 - off)); this.move(e, `translate3d(0,${((1 - inn) * 100 - off * 100).toFixed(1)}%,0)`); });
        this.fade(a.hot!, i === 0 ? 1 - sg(8.16, 8.26) : i === 3 ? sg(8.4, 8.52) : 0);
      }
      if (p > 9 && p < 11.2) {
        const d = p - [9, 9.62, 9.84, 10.04, 10.22, 9][i]; this.fade(b.hot!, i && i < 5 && d > -0.08 ? (d < 0 ? 1 + d / 0.08 : Math.exp(-d * 6)) * 0.85 : 0);
        c.focus.forEach((n) => this.fade(n, found));
      }
    });
    if (p > 8.6 && p < 11.2) {
      // one booking lands and runs through the whole system
      const e = Math.pow(sg(9.4, 9.64), 2); this.fade(R.nb, clamp(sg(9.4, 9.64) * 4)); this.move(R.nb, `translate3d(${((1 - e) * W * 0.22).toFixed(1)}px,${((1 - e) * -W * 0.3).toFixed(1)}px,0) scale(${mix(2.1, 1, e).toFixed(3)}) rotate(${((1 - e) * 14).toFixed(1)}deg)`);
      this.units.forEach((u, j) => this.fade(u, sg(9.76 + j * 0.02, 9.8 + j * 0.02)));
      this.move(R.pay, `translate3d(${(smooth(sg(9.98, 10.16)) * 100).toFixed(1)}%,0,0)`);
      this.move(R.feed, `translate3d(0,${((back(sg(10.16, 10.36)) - 1) * 25).toFixed(1)}%,0)`);
    }
    // the bars shrink one after the other, then 500 customers light up behind a passing edge
    if (p > 11.8 && p < 13.75) {
      this.bars.forEach((n, j) => this.move(n, `scaleX(${mix(1, Number(n.dataset.now), inOut(seg(0.05 + j * 0.15, 0.4 + j * 0.15, b2))).toFixed(4)})`));
      const w = C.proof[5][2], x = ((smooth(seg(0.35, 0.85, b2)) - 1) * w).toFixed(1); this.move(R.lit, `translate3d(${x}px,0,0)`); this.move(R.dots, `translate3d(${-x}px,0,0)`);
    }
  }
}
