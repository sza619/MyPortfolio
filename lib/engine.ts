import { landscape, portrait, type Layout, type Rect } from './layout';
import { END, PACE, clock, hold, holds, real, type HoldKey } from './timeline';

/*
 * One loop, one timeline. Scroll sets the time, a light smoothing follows it,
 * and draw() places everything for that moment. Only transform and opacity
 * change, so it runs forwards, backwards and from any point.
 */

type El = HTMLElement;
type Seen = { t?: string; o?: number; v?: boolean };
type Wipe = { n: El; label: boolean; k: number[]; i: El; r: El; l: El; sk: El[]; q: number[] | null; b: El[] };
type Face = { n: El; gl: El[]; sh: El[]; lit: El[]; u: El[]; b: El[]; art: El[] };
type Piece = { n: El; w: number; h: number; hot: El | null; dk: El | null; em: El[]; focus: El[] };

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

export class Stage {
  private C!: Layout;
  private R: Record<string, El> = {};
  private seen = new WeakMap<Element, Seen>();
  private pieces: Piece[][] = [];
  private faces: Face[] = [];
  private wipes: Wipe[] = [];
  private names: El[][] = [];
  private units: El[] = [];
  private unit = 1; private bleed = 0; private screen = '';
  private cur = 0; private vel = 0; private lx = 0; private ly = 0; private tx = 0; private ty = 0; private glow: number | null = null;
  private raf = 0; private last = 0; private t0: number | null = null; private ready = false; private still: number | null = null;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  private tall = matchMedia('(max-aspect-ratio: 1/1)');
  private probe = document.createElement('div');
  private stop = new AbortController();
  private timer: ReturnType<typeof setTimeout>;

  constructor(private root: El) {
    root.querySelectorAll<El>('[data-r]').forEach((n) => { this.R[n.dataset.r!] = n; });
    this.R.track = root;
    this.probe.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(this.probe);
    this.collect();
    this.fit();
    this.cur = this.goal();

    const on = { passive: true, signal: this.stop.signal } as const;
    addEventListener('scroll', this.wake, on);
    addEventListener('resize', () => { this.fit(); this.wake(); }, on);
    addEventListener('pointermove', (e) => this.point(e.clientX, e.clientY), on);
    addEventListener('touchmove', (e) => this.point(e.touches[0].clientX, e.touches[0].clientY), on);
    document.addEventListener('visibilitychange', this.wake, on);
    this.calm.addEventListener('change', () => { this.still = null; this.wake(); }, on);
    this.R.bc.addEventListener('click', () => scrollTo(0, document.documentElement.scrollHeight), on);

    const go = () => { if (!this.ready) { this.ready = true; this.wake(); } };
    Promise.all([document.fonts.load("900 100px 'Anybody Variable'"), document.fonts.load("600 16px 'Instrument Sans Variable'")]).then(go, go);
    this.timer = setTimeout(go, 700);
  }

  destroy() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.stop.abort(); this.probe.remove(); this.ready = false; }

  private all(n: ParentNode, s: string) { return [...n.querySelectorAll<El>(s)]; }

  private collect() {
    const { R } = this, ks = [...R.bricks.children].filter((n) => n.classList.contains('k')) as El[];
    this.pieces = [0, 1, 2, 3, 4, 5].map((i) => [0, 1, 2, 3, 4].map((s) => {
      const n = ks[s * 6 + i];
      return { n, w: 0, h: 0, hot: n.querySelector<El>('.hot'), dk: n.querySelector<El>('.dk'), em: this.all(n, '.st em'), focus: this.all(n, '.focus') };
    }));
    this.faces = [0, 1, 2, 3].map((i) => {
      const n = R[`p${i}`], own = (s: string) => this.all(n, s).filter((m) => !m.closest('.bricks'));
      return { n, gl: own('.gl'), sh: own('.sh'), lit: own('.lit'), u: own('.e u'), b: own('.e b'), art: own('.art') };
    });
    this.wipes = this.all(this.root, '[data-w]').map((n) => ({
      n, label: n.classList.contains('label'), k: n.dataset.w!.split(',').map(Number), i: n.querySelector<El>('.wi')!, r: n.querySelector<El>('.wl.r')!, l: n.querySelector<El>('.wl.l')!,
      sk: this.all(n, '.sk span'), q: n.dataset.q ? n.dataset.q.split(',').map(Number) : null, b: this.all(n, '.q b'),
    }));
    this.names = ['.n1', '.n2'].map((s) => this.all(R['s-name'], s));
    this.units = this.all(R.bricks, '.iu');
  }

  /** Pick the phone or landscape design and scale it to the screen. */
  private fit() {
    const vw = this.probe.clientWidth, vh = this.probe.clientHeight, key = `${vw}x${vh}`;
    if (key === this.screen) return;
    const time = this.screen ? scrollY / this.unit : null;
    this.screen = key;
    const tall = this.tall.matches, H = tall ? Math.min(900, Math.max(690, (vh / vw) * 390)) : 900;
    const C = this.C = tall ? portrait(H) : landscape(), s = Math.min(vw / C.W, vh / H), R = this.R;
    this.unit = PACE * vh; this.bleed = Math.max(0, (vw / s - C.W) / 2);
    R.track.style.height = `calc(${END * PACE * vh}px + 100lvh)`;
    const css = R.fit.style, room = (top: number, end: number) => String(tall ? (H - end - top) / (844 - end - top) : 1);
    css.transform = `translate(${(vw - C.W * s) / 2}px,${(vh - H * s) / 2}px) scale(${s})`;
    css.setProperty('--H', `${H}px`); css.setProperty('--bx', `${this.bleed}px`);
    css.setProperty('--fn', room(108, 194)); css.setProperty('--fv', room(60, 74)); css.setProperty('--fp', room(44, 204)); css.setProperty('--fd', room(44, 278)); css.setProperty('--fz', room(44, 350));
    css.setProperty('--qs', String(Math.min(1, H / 800)));
    const nat = [null, C.dash, C.photos, C.wire, C.site];
    this.pieces.forEach((row, i) => row.forEach((p, j) => { const r = nat[j]?.[i] ?? [0, 0, C.rows.w, C.rows.h]; p.w = r[2]; p.h = r[3]; p.n.style.width = `${p.w}px`; p.n.style.height = `${p.h}px`; }));
    [R.nw, R.vw].forEach((n) => { n.style.width = `${C.W + H * 0.26}px`; }); R.hw.style.width = `${C.W * 0.34}px`;
    [R.br, R.bc, R.be].forEach((n) => { n.style.width = `${C.button[0]}px`; n.style.height = `${C.button[1]}px`; n.style.fontSize = `${C.button[2]}px`; });
    this.edges();
    this.still = null;
    if (time !== null) scrollTo(0, time * this.unit);
  }

  /** Real thickness: four sides and three facets on every rounded corner, each shaded by its angle to the light. */
  private edges() {
    const { W, H, depth: T, radius: r } = this.C, half = Math.PI / 12;
    const q = [[W / 2, 0, W - 2 * r, 0], [W, H / 2, H - 2 * r, 90], [W / 2, H, W - 2 * r, 180], [0, H / 2, H - 2 * r, 270]];
    [[W - r, r, 0], [W - r, H - r, 90], [r, H - r, 180], [r, r, 270]].forEach((c) => [15, 45, 75].forEach((a) => {
      const t = ((c[2] + a) * Math.PI) / 180, d = r * Math.cos(half);
      q.push([c[0] + Math.sin(t) * d, c[1] - Math.cos(t) * d, 2 * r * Math.sin(half) + 1, c[2] + a]);
    }));
    this.faces.forEach(({ n }) => [...n.children].forEach((c, i) => {
      const e = c as El;
      if (e.classList.contains('f')) e.style.transform = `translateZ(${T / 2}px)`;
      else if (e.classList.contains('bk')) e.style.transform = `rotateY(180deg) translateZ(${T / 2}px)`;
      else if (e.classList.contains('e')) {
        const [x, y, len, a] = q[i], key = Math.max(0, Math.cos(((a + 38) * Math.PI) / 180)), warm = Math.max(0, Math.cos(((a - 100) * Math.PI) / 180));
        const m = (v: number, k: number) => `rgb(${Math.round(20 + 150 * v * k + 120 * warm * k)},${Math.round(20 + 146 * v * k + 46 * warm * k)},${Math.round(21 + 136 * v * k + 22 * warm * k)})`;
        e.style.cssText = `width:${len}px;height:${T}px;margin:${-T / 2}px 0 0 ${-len / 2}px;transform:translate(${x}px,${y}px) rotateZ(${a}deg) rotateX(90deg);background:linear-gradient(${m(key, 0.75)} 0,${m(key, 0.25)} 8%,${m(key, 0.34)} 82%,${m(key + 0.12, 1)} 93%)`;
      }
    }));
  }

  private goal() { return Math.min(END, Math.max(0, scrollY / this.unit)); }
  private point(x: number, y: number) { this.tx = clamp(x / innerWidth) * 2 - 1; this.ty = clamp(y / innerHeight) * 2 - 1; this.wake(); }
  private wake = () => { if (!this.raf && this.ready) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } };

  private tick = (t: number) => {
    this.raf = 0;
    if (document.hidden) return;
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016, goal = this.goal(), ease = (k: number) => 1 - Math.exp(-dt * k);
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
    const was = this.cur, intro = (t - this.t0) / 1000;
    this.cur += (goal - this.cur) * ease(11);
    if (Math.abs(goal - this.cur) < 0.0004) this.cur = goal;
    this.vel += (Math.max(-3, Math.min(3, (this.cur - was) / dt)) - this.vel) * ease(8);
    this.lx += (this.tx - this.lx) * ease(5); this.ly += (this.ty - this.ly) * ease(5);
    this.draw(this.cur, t / 1000, intro);
    const alive = this.cur < 1.2 || this.cur > END - 1.2 || intro < 2.2 || this.cur !== goal || Math.abs(this.vel) > 0.004 || Math.abs(this.tx - this.lx) > 0.003 || Math.abs(this.ty - this.ly) > 0.003;
    if (alive) this.raf = requestAnimationFrame(this.tick);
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
    if (p === hold('award').at && at.award > 0) { const edge = Math.abs(A[1]) || Math.abs(Z[1]); x = mix(-edge, edge, smooth(seg(0.35, 1.3, at.award))); }
    const quiet = p > 5.6 && p < 11 ? 0.25 : 1, idle = 1 - sg(0.2, 1.2) + sg(20.9, 21.5), arrive = out(I(0, 1.7));
    // in the words scene the slab points straight at the eye, so only its lit edge shows
    ry += Math.atan(x / C.eye) * 57.3 * sg(16.7, 17.05) * (1 - sg(20.1, 20.4));
    ry += this.lx * C.pointer * quiet + Math.sin(t * 0.5) * 2.2 * idle - (1 - arrive) * 34;
    rx += -this.ly * C.pointer * 0.7 * quiet + Math.cos(t * 0.41) * 1.2 * idle - this.vel * 1.5 * quiet + (1 - arrive) * 10;
    s *= mix(0.9, 1, arrive);

    let knock = 0, flash = 0;
    HITS.forEach((h, j) => { if (p > h) { const d = p - h; knock += Math.exp(-d * 11) * Math.sin(d * 42) * (1 + j * 0.8); flash = Math.max(flash, Math.exp(-d * 5) * (0.5 + j * 0.25)); } });
    this.move(R.g, `translate3d(${(x + knock * W * 0.012).toFixed(2)}px,${y.toFixed(2)}px,${(-T / 2 - knock * 26).toFixed(2)}px) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateY(${(ry + knock * 3).toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`);

    // the four plates
    const full = p > 6.05 && p < 10.61;
    R.p0.classList.toggle('flat', full);
    const fly = C.fly * sg(1.75, 2.2), dawn = I(0.05, 0.5), edgeOn = sg(16.65, 17.05) * (1 - sg(20.15, 20.55));
    const face = (((ry + 90) % 180) + 180) % 180 - 90, sweep = p > 6 && p < 10.7 ? (((now * 0.9) % 2.4) - 1.2) * W : 0;
    const shine = (-face / 46) * W - this.lx * W * 0.3 + Math.sin(t * 0.37) * W * 0.16 * idle + (open > 0.5 && p < 6 ? (rz + 25) * W * 0.05 : 0);
    this.faces.forEach((P, j) => {
      const on = j === 0 || p < 6.02 || p > 20.1; this.show(P.n, on); if (!on) return;
      if (j) {
        if (p > 19) {
          const f = Math.pow(1 - sg(HITS[j - 1] - 0.62, HITS[j - 1]), 1.7), sx = [0, -1, 1, 0][j], sy = [0, -0.25, 0.35, 1][j];
          this.move(P.n, `translate3d(${(sx * W * 2.4 * f).toFixed(1)}px,${(sy * H * 1.7 * f).toFixed(1)}px,${(-j * T * 1.08 - f * 260 - knock * j * 7).toFixed(1)}px) rotateZ(${(sx * 70 * f).toFixed(1)}deg) rotateY(${(sx * 90 * f).toFixed(1)}deg) rotateX(${(sy * 50 * f).toFixed(1)}deg)`);
        }
      }
      if (!j || p <= 19) { const d = act - j; this.move(P.n, `translate3d(0,0,${mix(-j * T * 1.08, C.gap * d + (d > 0 ? d * d * C.gap * fly : 0), open).toFixed(1)}px)`); }
      let l = 0;
      if (p < 6) {
        l = Math.max(0, 1 - Math.abs(act - j) * 1.7) * sg(1.9, 2.25) * (1 - sg(5.05, 5.4));
        l = Math.max(l, smooth(sg(0.7 + j * 0.16, 1 + j * 0.16)) * 0.5 * (1 - sg(1.85, 2.1)));
        if (!j) l = Math.max(l, sg(5.2, 5.6) * (1 - sg(5.8, 6)) * 0.8);
      }
      l = Math.max(l, j ? 0 : edgeOn, p > 20.5 ? flash : 0);
      const dim = p < 5.9 && open > 0.5 ? clamp(Math.abs(act - j) * 0.75) * sg(1.9, 2.2) * 0.62 : 0, shade = Math.max(dim, Math.pow(Math.abs(face) / 90, 1.6) * 0.75, 1 - dawn);
      P.u.forEach((n) => this.fade(n, l)); P.lit.forEach((n) => this.fade(n, l * 0.9)); P.art.forEach((n) => this.fade(n, 0.26 + l * 0.74));
      P.gl.forEach((n) => this.move(n, `translate3d(${shine.toFixed(1)}px,0,0)`)); P.sh.forEach((n) => this.fade(n, shade));
    });

    // light behind it
    const aim = p < 1 ? out(I(0.2, 1.4)) * (0.62 + 0.1 * Math.sin(t * 0.6)) : p < 6 ? 0.55 : p < 10.7 ? 0 : p < 13.2 ? 0.5 : p < 16.6 ? 0.75 : p < 20.4 ? 0.9 : 0.7;
    this.glow = this.glow === null ? aim : this.glow + (aim - this.glow) * 0.12;
    this.fade(R.halo, this.glow + flash * 0.3);
    this.move(R.halo, `translate3d(${(x * 1.05 + (p > 16.6 && p < 20.4 ? 0 : W * 0.34) + this.lx * 40).toFixed(1)}px,${(y + H * 0.16).toFixed(1)}px,0) scale(${C.halo})`);
    this.fade(R.cover, sg(5.96, 6.05) * (1 - sg(10.61, 10.7))); if (full) this.move(R.cgl, `translate3d(${(sweep / W * 100).toFixed(2)}%,0,0)`);
    this.fade(R.scrim, sg(1.95, 2.3) * (1 - sg(5.1, 5.45)));

    this.write(p, t, ry, rx, I);
    this.assemble(p, at.moments);

    // type opened and closed by the light
    const run = W + 2 * this.bleed + 180;
    const photo = (['queue', 'os', 'momentsShot', 'website'] as HoldKey[]).some((key) => at[key] > 0.1 && at[key] < hold(key).len); // a real screenshot is up
    this.wipes.forEach((w) => {
      const [a, b, c, d] = w.k, live = now > a && now < d && !(photo && w.label); this.show(w.n, live); if (!live) return;
      const q = -(1 - out(seg(a, b, now))) + Math.pow(seg(c, d, now), 2);
      this.slide(w.n, w.i, q * run); this.fade(w.r, q < -0.002 ? 1 : 0); this.fade(w.l, q > 0.002 ? 1 : 0);
      w.sk.forEach((n, j) => this.move(n, `translate3d(${((1 - out(seg(a + 0.1 + j * 0.05, b + 0.1 + j * 0.07, now))) * W * 0.5).toFixed(1)}px,0,0)`));
      if (w.q) { const e = seg(w.q[0], w.q[1], now) * (w.b.length + 1.5); w.b.forEach((n, j) => this.fade(n, 0.13 + 0.87 * clamp((e - j) / 1.5))); }
    });

    // Resume never leaves the screen
    const bi = out(I(1.05, 1.65)), dock = inOut(sg(0.35, 0.95)), home = inOut(sg(21.1, 21.6)), [ra, rb, rc] = C.resume, pick = (j: number) => mix(mix(ra[j], rb[j], dock), rc[j], home);
    this.show(R.br, bi > 0); this.move(R.br, `translate3d(${pick(0).toFixed(1)}px,${(pick(1) + (1 - bi) * 130).toFixed(1)}px,0) scale(${pick(2).toFixed(3)})`);
    const gone = inOut(sg(0.3, 0.8)); this.show(R.bc, bi > 0 && gone < 1); this.move(R.bc, `translate3d(${C.contact[0]}px,${(C.contact[1] + (1 - bi) * 170 + gone * 130).toFixed(1)}px,0)`);
    this.show(R.be, p > 21.12); this.move(R.be, `translate3d(${C.email[0]}px,${(C.email[1] + (1 - back(sg(21.12, 21.65))) * 130).toFixed(1)}px,0)`);
  }

  /** What is written on the two faces of the front plate. */
  private write(p: number, t: number, ry: number, rx: number, I: (a: number, b: number) => number) {
    const { C, R } = this, { W, H } = C, sg = (a: number, b: number) => seg(a, b, p), span = W + H * 0.26 + 20;
    this.show(R['s-name'], p < 6); this.show(R['s-bone'], p > 10.61 && p < 13.6); this.show(R['s-percoyo'], p > 13.2 && p < 14.75); this.show(R['s-doctrue'], p > 14.2 && p < 15.9); this.show(R['s-zzeeh'], p > 15.5 && p < 17.3); this.show(R['s-end'], p > 20.3);
    const blade = (o: number, px: number) => { this.fade(R.blade, o); if (o > 0) this.move(R.blade, `translate3d(${px.toFixed(1)}px,0,0) skewX(-12deg)`); };
    if (p < 6) {
      const px = -span * (1 - inOut(I(0.22, 1.15)));
      this.slide(R.nw, R.nwi, px); blade(I(0.15, 0.25) * (1 - I(1.1, 1.35)), px + W + H * 0.26);
      this.slide(R.hw, R.hwi, (this.lx * 0.42 + Math.sin(t * 0.55) * 0.22) * W); this.fade(R.hw, I(1, 1.5) * 0.9);
      // the name opens like a gate as the camera goes in
      const gate = Math.pow(sg(5.35, 5.92), 2), a = out(I(0.85, 1.45)), b = out(I(1, 1.6));
      this.names.forEach((g, j) => g.forEach((n) => this.move(n, `translate3d(0,${((j ? 1 : -1) * gate * H * 0.75).toFixed(1)}px,0)`)));
      ([[R.role1, a], [R.role2, b]] as const).forEach(([n, o]) => { this.fade(n, o * (1 - gate * 3)); this.move(n, `translate3d(${((1 - o) * 60).toFixed(1)}px,0,0)`); });
    } else if (p > 20.3) {
      const px = -span * (1 - inOut(sg(21.02, 21.55))); this.slide(R.vw, R.vwi, px); blade(sg(21, 21.06) * (1 - sg(21.5, 21.6)), px + W + H * 0.26);
    } else if (p > 10.6 && p < 13.6) {
      const n = inOut(sg(10.62, 11)); this.move(R.bone, `translate3d(${(-112 * (1 - n)).toFixed(1)}%,0,0) skewX(-12deg)`); blade(sg(10.62, 10.66) * (1 - sg(10.92, 11)), W * 1.3 - W * 1.792 * (1 - n) + H * 0.106);
    } else blade(0, 0);
    const paper = sg(10.72, 10.95) * (1 - sg(13.35, 13.5)); this.faces[0].b.forEach((n) => this.fade(n, paper));
    const turn = (a: number) => Math.max(-1, Math.min(1, ((((ry - a + 180) % 360) + 360) % 360 - 180) / 80)) * W * 0.16;
    if (p > 13.2 && p < 14.75) this.move(R['m-percoyo'], `translate3d(${turn(180).toFixed(1)}px,0,0)`);
    if (p > 14.2 && p < 15.9) this.move(R['m-doctrue'], `translate3d(${turn(0).toFixed(1)}px,0,0)`);
    if (p > 15.5 && p < 17.3) this.move(R['m-zzeeh'], `translate3d(0,${(Math.max(-1, Math.min(1, (180 - rx) / 80)) * H * 0.16).toFixed(1)}px,0)`);
  }

  /** Six pieces that are the queue, then the dashboard, the photos, a wireframe and the website. */
  private assemble(p: number, m: number) {
    const { C, R } = this, { W, H, depth: T } = C, q = C.rows, sg = (a: number, b: number) => seg(a, b, p), live = p > 5.6 && p < 13.75;
    this.show(R.bricks, live);
    this.pieces.forEach((els, i) => {
      if (!live) { els.forEach((e) => this.show(e.n, false)); return; }
      let slot = SLOTS[0][i], lift = 0, sway = 0;
      BEATS.forEach(([a, b], j) => {
        const from = SLOTS[j][i], to = SLOTS[j + 1][i], far = to - from > 1; if (from === to) return;
        slot += (to - from) * (far ? inOut(sg(a, b)) : back(sg(a + 0.1 + from * 0.025, b + 0.02)));
        const u = Math.sin(Math.PI * sg(a, b)); if (far) { lift += u * 190; sway += u; } else lift -= u * 4;
      });
      const row: Rect = [q.x, q.y + slot * (q.h + q.gap), q.w, q.h], mine = MATCH.includes(i);
      const enter = out(sg(5.68 + i * 0.055, 6.36 + i * 0.055)), toDash = inOut(sg(8.68 + i * 0.05, 9.2 + i * 0.05)), toPhoto = inOut(seg(0.04 + i * 0.05, 0.6 + i * 0.05, m)), leave = inOut(sg(10.66 + (5 - i) * 0.02, 11.05 + (5 - i) * 0.02)), drop = out(sg(11.16 + i * 0.07, 11.46 + i * 0.07)), toSite = inOut(sg(11.86 + i * 0.06, 12.32 + i * 0.06));
      const found = smooth(seg(1.0 + i * 0.07, 1.25 + i * 0.07, m)), near = mine ? smooth(seg(1.45, 1.8, m)) : 0;
      let st: number[], r: Rect, z = 6, rx = 0, ry = 0, o = 1, x = 0;
      if (p < 8.68 + i * 0.05) { st = [1, 0, 0, 0, 0]; r = row; z += lift + (1 - enter) * 950; rx = (1 - enter) * -52; ry = sway * -9; x = sway * W * 0.015 + (1 - enter) * (i % 2 ? 1 : -1) * W * 0.18; o = clamp(enter * 3); }
      else if (p < 10.64) {
        r = blend(blend(row, C.dash[i], toDash), C.photos[i], toPhoto);
        const u = Math.sin(Math.PI * (toPhoto > 0 ? toPhoto : toDash)); z += u * (200 + ((i * 97) % 160)) + near * 46; ry = u * (i % 2 ? 26 : -26); rx = u * ((i % 3) - 1) * 22;
        st = toPhoto > 0 ? [0, 1 - seg(0.3, 0.55, toPhoto), seg(0.3, 0.62, toPhoto), 0, 0] : [1 - seg(0.62, 0.72, toDash), seg(0.28, 0.62, toDash), 0, 0, 0];
      } else if (p < 11.12) { r = C.photos[i]; const e = Math.pow(leave, 2); z += e * 1050 + near * 46; rx = e * (i % 2 ? 40 : -34); ry = e * ((i % 3) - 1) * 40; x = e * (r[0] + r[2] / 2 - W / 2) * 1.3; o = 1 - seg(0.55, 0.95, leave); st = [0, 0, 1, 0, 0]; }
      else if (p < 11.86 + i * 0.06) { r = C.wire[i]; z += (1 - drop) * 420; ry = (1 - drop) * 30; o = clamp(drop * 2.5); st = [0, 0, 0, 1, 0]; }
      else { r = blend(C.wire[i], C.site[i], toSite); const u = Math.sin(Math.PI * toSite); z += u * (90 + i * 26); ry = u * (i % 2 ? 14 : -14); st = [0, 0, 0, 1 - seg(0.25, 0.5, toSite), seg(0.38, 0.62, toSite)]; }
      els.forEach((e, j) => {
        const on = st[j] > 0 && o > 0; this.show(e.n, on); if (!on) return;
        this.fade(e.n, st[j] * o);
        this.move(e.n, `translate3d(${(r[0] + r[2] / 2 - e.w / 2 + x).toFixed(2)}px,${(r[1] + r[3] / 2 - e.h / 2).toFixed(2)}px,${(T / 2 + z + j * 1.5).toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(r[2] / e.w).toFixed(4)},${(r[3] / e.h).toFixed(4)})`);
      });
      const [a, b, c] = els;
      if (p < 9.6) {
        a.em.forEach((e, j) => { const f = FLIPS[i], inn = j ? sg(f[j - 1], f[j - 1] + 0.1) : 1, off = f[j] !== undefined ? sg(f[j], f[j] + 0.1) : 0; this.fade(e, inn * (1 - off)); this.move(e, `translate3d(0,${((1 - inn) * 100 - off * 100).toFixed(1)}%,0)`); });
        this.fade(a.hot!, i === 0 ? 1 - sg(8.16, 8.26) : i === 3 ? sg(8.4, 8.52) : 0); this.fade(a.dk!, i === 2 ? sg(7.6, 7.8) * 0.5 : i === 0 ? sg(8.2, 8.4) * 0.5 : 0);
      }
      if (p > 9 && p < 11.2) {
        const d = p - [9, 9.62, 9.84, 10.04, 10.22, 9][i]; this.fade(b.hot!, i && i < 5 && d > -0.08 ? (d < 0 ? 1 + d / 0.08 : Math.exp(-d * 6)) * 0.85 : 0);
        this.fade(c.dk!, mine ? 0 : found * 0.72); c.focus.forEach((n) => this.fade(n, found));
      }
    });
    if (p > 8.6 && p < 11.2) {
      // one booking lands and runs through the whole system
      const e = Math.pow(sg(9.4, 9.64), 2); this.fade(R.nb, clamp(sg(9.4, 9.64) * 4)); this.move(R.nb, `translate3d(${((1 - e) * W * 0.22).toFixed(1)}px,${((1 - e) * -W * 0.3).toFixed(1)}px,0) scale(${mix(2.1, 1, e).toFixed(3)}) rotate(${((1 - e) * 14).toFixed(1)}deg)`);
      this.units.forEach((u, j) => this.fade(u, sg(9.76 + j * 0.02, 9.8 + j * 0.02)));
      this.move(R.pay, `translate3d(${(smooth(sg(9.98, 10.16)) * 100).toFixed(1)}%,0,0)`);
      this.move(R.feed, `translate3d(0,${((back(sg(10.16, 10.36)) - 1) * 25).toFixed(1)}%,0)`);
    }
    const e = back(sg(12.45, 12.95)) * (1 - Math.pow(sg(13.02, 13.35), 2)); this.show(R.phone, live && !C.portrait && p > 12.45 && p < 13.35);
    this.move(R.phone, `translate3d(1010px,${(300 + (1 - e) * 900).toFixed(1)}px,${(60 + e * 260).toFixed(1)}px) rotateY(${((1 - e) * -50).toFixed(1)}deg) rotateZ(${((1 - e) * 16).toFixed(1)}deg)`);
  }
}
