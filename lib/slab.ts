import { drawFace, type FaceName } from './faces';
import type { Layout } from './layout';

/*
 * The slab, its light and the room around it, drawn on one canvas.
 * World units are the layout's own pixels with y pointing down, and the
 * projection matches CSS `perspective`, so page elements can sit on the slab.
 */

export type Mat = Float32Array;
export const mat = {
  of: () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a: Mat, b: Mat) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  move(x: number, y: number, z: number, s = 1) { const m = mat.of(); m[0] = m[5] = s; m[12] = x; m[13] = y; m[14] = z; return m; },
  turn(axis: 'x' | 'y' | 'z', deg: number) {
    const m = mat.of(), a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    if (axis === 'x') { m[5] = c; m[6] = s; m[9] = -s; m[10] = c; } else if (axis === 'y') { m[0] = c; m[2] = -s; m[8] = s; m[10] = c; } else { m[0] = c; m[1] = s; m[4] = -s; m[5] = c; }
    return m;
  },
  chain: (...ms: Mat[]) => ms.reduce(mat.mul),
};

export type PlateState = { m: Mat; front: string | null; back: string | null; flip: boolean; lit: number; dim: number; art: number; shade: number; above: number; reveal: number; band: number; gate: number; shift: [number, number]; paper: number };
export type Scene = {
  plates: PlateState[]; strip: number; time: number; flash: number; cover: number; sweep: number; scrim: number;
  halo: [x: number, y: number, r: number, a: number]; beam: [x: number, a: number];
};

const HOT = 'const vec3 HOT=vec3(1.,.085,.014);';
const TAIL = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 finish(vec3 c,float a){c=c/(1.+max(c-.75,0.)*.55);c=pow(max(c,0.),vec3(1./2.2));c+=(hash(gl_FragCoord.xy)-.5)*.022;return vec4(c,a);}`;

const PLATE_VS = `#version 300 es
in vec3 p;in vec3 n;in float f;uniform mat4 M;uniform vec4 V;uniform vec4 S;uniform float D;out vec3 vP;out vec3 vN;out vec3 vW;out float vF;
void main(){vec4 w=M*vec4(p,1.);vP=p;vF=f;vN=mat3(M)*n;vW=w.xyz;float q=(D-w.z)/D;float a=40./D,b=(D+9000.)/D;float B=2./(1./b-1./a),A=1.-B/b;
gl_Position=vec4(V.x*q+S.x*w.x,V.y*q-S.y*w.y,A*q+B,q);}`;

const PLATE_FS = `#version 300 es
precision highp float;precision highp sampler2D;in vec3 vP;in vec3 vN;in vec3 vW;in float vF;out vec4 o;
uniform sampler2D T;uniform vec4 Z;uniform float D;uniform float R,has,flip,lit,dim,art,shade,above,reveal,band,gate,paper,strip,flash,back;uniform vec2 shift;
${HOT}${TAIL}
float rect(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 env(vec3 r){float up=-r.y;vec3 c=vec3(.010,.010,.011);
 c+=vec3(1.,.96,.9)*.62*smoothstep(.25,.95,up);
 c+=vec3(1.,.96,.9)*.34*smoothstep(.15,.95,-r.x);
 float s=(r.x-strip)/.085;c+=vec3(1.,.95,.88)*1.5*exp(-s*s)*smoothstep(-.75,.25,up+.3);
 c+=HOT*1.5*pow(max(dot(r,normalize(vec3(.92,.22,.18))),0.),3.);return c;}
vec2 ink(vec2 u,float bias){return texture(T,u,bias).rg;}
vec2 mask(vec2 p,float bias){ // the name opens like a gate
 vec2 u=p/Z.xy;if(gate<=0.)return ink(u,bias);
 vec2 a=u+vec2(0.,gate),b=u-vec2(0.,gate);return a.y<Z.w?ink(a,bias):b.y>Z.w?ink(b,bias):vec2(0.);}
void main(){vec3 N=normalize(vN),E=normalize(vec3(0.,0.,D)-vW);
 vec2 p=vP.xy+Z.xy*.5;if(back>.5)p.x=Z.x-p.x;float slant=p.x+p.y*.2126;vec3 c;
 float face=step(.5,abs(vF)),fr=max(1.-max(dot(N,E),0.),0.);
 vec3 key=normalize(vec3(-.45,-.62,.64));float kd=max(dot(N,key),0.);
 float sheet=smoothstep(-1.5,1.5,paper-slant);
 if(face>.5){
  vec2 q=p;if(flip>.5)q=Z.xy-q;q-=shift;
  vec2 m=vec2(0.),g=vec2(0.);
  if(has>.5&&q.x>0.&&q.y>0.&&q.x<Z.x&&q.y<Z.y){m=mask(q,-.6);float e=1.6*Z.z;
   g=vec2(mask(q+vec2(e,0.),1.).x-mask(q-vec2(e,0.),1.).x,mask(q+vec2(0.,e),1.).x-mask(q-vec2(0.,e),1.).x);}
  float gy=floor(p.y*2.6),gx=p.x*.035+hash(vec2(gy,3.))*9.,gf=fract(gx);gx=floor(gx);float grain=mix(hash(vec2(gx,gy)),hash(vec2(gx+1.,gy)),gf*gf*(3.-2.*gf))-.5;
  vec3 n=normalize(N+vec3(grain*.012,0.,0.));vec3 r=reflect(-E,n);
  // graphite: dark, faintly brushed, with a soft window of light on it
  float soft=(slant-band)/(Z.x*.17);float win=exp(-soft*soft);
  c=vec3(.0052,.0052,.0056)*(1.+grain*.3)+vec3(.0165,.0160,.0160)*kd*kd*(1.-smoothstep(-.1,1.25,p.y/Z.y));
  c+=env(r)*(.012+.42*pow(fr,4.));c+=vec3(1.,.95,.88)*.034*win*(1.+grain*.45);
  // light creeping in from the glowing edge
  float ed=-rect(vP.xy,Z.xy*.5,R);c+=HOT*lit*(.34*exp(-ed/20.)+.10*exp(-ed/80.)+.13*smoothstep(.15,1.25,(p.x/Z.x)*.5+p.y/Z.y*.75));
  // cut lettering, then lit lettering
  float on=smoothstep(-1.,1.,reveal-slant);float rim=clamp(dot(-g,vec2(-.55,-.83)),-1.,1.);
  vec3 cut=c*mix(1.,.45,m.x)+vec3(1.,.95,.88)*.075*max(-rim,0.)+HOT*.02*max(rim,0.);
  float hx=(slant-band)/(Z.x*.13),hl=exp(-hx*hx);
  vec3 bone=vec3(.80,.765,.685)*(.74+.30*kd)+vec3(.22,.21,.19)*hl;bone*=1.+rim*.55;
  vec3 lt=mix(c,bone,m.x*art);lt+=HOT*m.y*(1.25*art)+vec3(.35,.05,.0)*m.y*art*.2;
  c=mix(mix(c,cut,step(.001,m.x)),lt,on);if(m.y>0.)c=mix(c,lt,on);
  // the blade of light that does the lighting
  float bd=reveal-slant;float near=step(-Z.x*2.,reveal)*step(reveal,Z.x+Z.y*.26);
  c+=near*(HOT*(bd>0.?.85*exp(-bd/70.):.5*exp(bd/16.))+vec3(1.,.9,.82)*2.2*exp(-abs(bd)/1.6));
  // shadow of the plate above
  if(above>0.){float d=rect(vP.xy-vec2(.22,.34)*above,Z.xy*.5,R);float b=8.+above*.42;c*=1.-.80*(1.-smoothstep(-b,b,d))*(1.-smoothstep(60.,900.,above));}
  vec3 pg=vec3(.86,.825,.755)*(.60+.52*kd)*(1.02-.10*p.y/Z.y)+vec3(.05)*win;c=mix(c,pg,sheet);
  float pd=paper-slant;float pn=step(0.,paper+Z.x)*step(paper,Z.x+Z.y*.26);c+=pn*(HOT*(pd>0.?.0:.7*exp(pd/60.))+vec3(1.,.8,.7)*1.6*exp(-abs(pd)/2.));
 }else{
  vec3 r=reflect(-E,N);c=vec3(.006)+vec3(.030,.029,.028)*kd+env(r)*(.16+.8*pow(fr,3.));
  float th=clamp(vP.z/(R*.5)+.5,0.,1.);
  c=mix(c,vec3(.80,.765,.70)*(.42+.62*kd)+env(r)*.12,step(slant,paper));
  c+=lit*(HOT*1.55+vec3(.9,.42,.26)*pow(th,5.)*.9);
 }
 c+=HOT*flash*.10;
 c*=(1.-dim)*(1.-shade);o=finish(c,1.);}`;

const ROOM_VS = `#version 300 es
in vec3 p;void main(){gl_Position=vec4(p.xy,0.,1.);}`;

const ROOM_FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 px;uniform vec4 halo;uniform vec2 beam;uniform float cover,sweep,over,scrim,tall;uniform vec4 box;
${HOT}${TAIL}
void main(){vec2 u=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y);
 if(over>.5){vec2 d=(u-box.xy)/box.z;float a=tall>.5?smoothstep(box.w-430.,box.w-190.,d.y)*.985:.97*(1.-smoothstep(330.,1000.,length((d-vec2(50.,box.w+230.))*vec2(.8,1.))));o=vec4(vec3(.027),a*scrim);return;}
 float d=length((u-halo.xy)/halo.z);
 vec3 c=vec3(.0022)+HOT*halo.w*(.082*exp(-d*d*3.4)+.014*exp(-d*1.6));
 float bx=abs(u.x-beam.x)/box.z;c+=HOT*beam.y*(.105*exp(-bx/70.)+.036*exp(-bx/260.));
 vec2 q=u/px;vec3 g=vec3(.0062)+vec3(.0205,.0200,.0205)*exp(-dot((q-vec2(.1,-.05))*vec2(1.,1.25),(q-vec2(.1,-.05))*vec2(1.,1.25))*3.2);
 float s=(q.x+q.y*.2126*px.y/px.x-sweep)/.13;g+=vec3(1.,.95,.88)*.030*exp(-s*s);c=mix(c,g,cover);
 vec2 v=q-vec2(.5,.45);c*=1.-smoothstep(.22,.78,dot(v,v)*1.9)*.55;o=finish(c,1.);}`;

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };

/** What can be written on a slab, and how to paint it. */
export type Faces = { names: string[]; draw: (name: string, C: Layout, scale: number) => HTMLCanvasElement };
const SITE: Faces = { names: ['name', 'logic', 'api', 'data', 'percoyo', 'doctrue', 'zzeeh', 'end'], draw: (n, C, k) => drawFace(n as FaceName, C, k) };

export class Slab {
  private gl: WebGL2RenderingContext; private plate!: Prog; private room!: Prog;
  private mesh: { vao: WebGLVertexArrayObject; n: number } | null = null; private tri!: WebGLVertexArrayObject; private bufs: WebGLBuffer[] = [];
  private tex = new Map<string, WebGLTexture>(); private todo: string[] = [];
  private C!: Layout; private view = { x: 0, y: 0, s: 1, w: 1, h: 1, dpr: 1 }; private texScale = 1; private quality = 1;
  lost = false;

  static create(canvas: HTMLCanvasElement, faces?: Faces) { try { return new Slab(canvas, faces); } catch (e) { console.warn('Showing the still page:', e); return null; } }

  constructor(private canvas: HTMLCanvasElement, private faces: Faces = SITE) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.tex.clear(); this.mesh = null; this.bufs = []; this.boot(); if (this.C) this.layout(this.C, this.view.s); });
    this.boot();
  }

  private boot() {
    const gl = this.gl;
    const make = (vs: string, fs: string): Prog => {
      const p = gl.createProgram()!;
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
      ['p', 'n', 'f'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)![1]) || 'shader');
      const cache = new Map<string, WebGLUniformLocation | null>();
      return { p, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)!; } };
    };
    this.plate = make(PLATE_VS, PLATE_FS); this.room = make(ROOM_VS, ROOM_FS);
    this.tri = gl.createVertexArray()!; gl.bindVertexArray(this.tri); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  /** Size of the drawing surface. `quality` can drop on slow phones without anyone seeing it. */
  size(w: number, h: number) {
    const dpr = Math.min(devicePixelRatio || 1, 2) * this.quality; this.view.w = w; this.view.h = h; this.view.dpr = dpr;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
  }
  place(x: number, y: number) { this.view.x = x; this.view.y = y; }
  slower() { if (this.quality < 0.6) return false; this.quality *= 0.82; this.size(this.view.w, this.view.h); return true; }

  layout(C: Layout, s: number) {
    this.C = C; this.view.s = s; this.build();
    this.tex.forEach((t) => this.gl.deleteTexture(t)); this.tex.clear();
    this.texScale = Math.min(Math.max(1, s * (devicePixelRatio || 1)), C.portrait ? 2.8 : 1.8, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) / Math.max(C.W, C.H));
    this.todo = [...this.faces.names];
  }

  /** Paint one waiting face. Called between frames so no single frame pays for them all. */
  prepare() { const f = this.todo.shift(); if (f) this.face(f); return this.todo.length > 0; }

  private face(name: string) {
    const has = this.tex.get(name); if (has) return has;
    const gl = this.gl, t = gl.createTexture()!, art = name === 'logic' || name === 'api' || name === 'data';
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, this.faces.draw(name, this.C, art ? Math.min(this.texScale, 1.7) : this.texScale));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.tex.set(name, t); this.todo = this.todo.filter((n) => n !== name); return t;
  }

  /** A rounded slab with bevelled edges. */
  private build() {
    const { W, H, depth, radius: R } = this.C, gl = this.gl, z = depth / 2, b = Math.min(3.2, depth * 0.12), SEG = 12, BEV = 4;
    const ring: [number, number, number, number][] = [];
    [[W / 2 - R, -H / 2 + R, -90], [W / 2 - R, H / 2 - R, 0], [-W / 2 + R, H / 2 - R, 90], [-W / 2 + R, -H / 2 + R, 180]].forEach(([x, y, a]) => { for (let i = 0; i <= SEG; i++) { const t = ((a + (90 * i) / SEG) * Math.PI) / 180; ring.push([x, y, Math.cos(t), Math.sin(t)]); } });
    const v: number[] = [], ix: number[] = [], n = ring.length;
    const loop = (inset: number, zz: number, out: number, nz: number, f: number) => { const at = v.length / 7; ring.forEach(([x, y, cx, cy]) => v.push(x + cx * (R - inset), y + cy * (R - inset), zz, cx * out, cy * out, nz, f)); return at; };
    const join = (a: number, c: number) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(a + i, c + i, a + j, a + j, c + i, c + j); } };
    const cap = (f: number) => { const at = v.length / 7; v.push(0, 0, z * f, 0, 0, f, f); const l = loop(b, z * f, 0, f, f); for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(at, l + (f > 0 ? i : j), l + (f > 0 ? j : i)); } };
    cap(1); cap(-1);
    const steps: number[] = [];
    for (let i = 0; i <= BEV; i++) { const t = (i / BEV) * (Math.PI / 2); steps.push(loop(b * (1 - Math.sin(t)), z - b * (1 - Math.cos(t)), Math.sin(t), Math.cos(t), 0)); }
    for (let i = 0; i <= BEV; i++) { const t = (1 - i / BEV) * (Math.PI / 2); steps.push(loop(b * (1 - Math.sin(t)), -z + b * (1 - Math.cos(t)), Math.sin(t), -Math.cos(t), 0)); }
    for (let i = 1; i < steps.length; i++) join(steps[i - 1], steps[i]);
    this.bufs.forEach((x) => gl.deleteBuffer(x)); if (this.mesh) gl.deleteVertexArray(this.mesh.vao);
    const vao = gl.createVertexArray()!, vb = gl.createBuffer()!, ib = gl.createBuffer()!; this.bufs = [vb, ib];
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); }); gl.bindVertexArray(null);
    this.mesh = { vao, n: ix.length };
  }

  draw(sc: Scene) {
    if (this.lost || !this.mesh) return;
    const { gl, C, view: v } = this, { W, H } = C, cw = this.canvas.width, ch = this.canvas.height, k = v.dpr, s = v.s * k;
    const cx = v.x * k + (W / 2) * s, cy = v.y * k + (H / 2) * s;
    gl.viewport(0, 0, cw, ch); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const r = this.room; gl.useProgram(r.p); gl.bindVertexArray(this.tri);
    gl.uniform2f(r.u('px'), cw, ch); gl.uniform4f(r.u('halo'), cx + sc.halo[0] * s, cy + sc.halo[1] * s, sc.halo[2] * s, sc.halo[3]); gl.uniform2f(r.u('beam'), cx + sc.beam[0] * s, sc.beam[1]);
    gl.uniform1f(r.u('cover'), sc.cover); gl.uniform1f(r.u('sweep'), sc.sweep); gl.uniform1f(r.u('over'), 0); gl.uniform1f(r.u('tall'), C.portrait ? 1 : 0); gl.uniform4f(r.u('box'), v.x * k, v.y * k, s, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (sc.plates.length) {
      const q = this.plate; gl.useProgram(q.p); gl.bindVertexArray(this.mesh.vao); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.cullFace(gl.BACK); gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(q.u('V'), (2 * cx) / cw - 1, 1 - (2 * cy) / ch, 0, 0); gl.uniform4f(q.u('S'), (2 * s) / cw, (2 * s) / ch, 0, 0); gl.uniform1f(q.u('D'), C.eye); gl.uniform4f(q.u('Z'), W, H, C.portrait ? 1 : 1.5, C.portrait ? (116 + (H - 332) / 2) / H : 0.496);
      gl.uniform1f(q.u('R'), C.radius); gl.uniform1f(q.u('strip'), sc.strip); gl.uniform1f(q.u('flash'), sc.flash);
      for (const p of sc.plates) {
        gl.uniformMatrix4fv(q.u('M'), false, p.m); (['lit', 'dim', 'art', 'shade', 'above', 'reveal', 'band', 'gate', 'paper'] as const).forEach((n) => gl.uniform1f(q.u(n), p[n])); gl.uniform2f(q.u('shift'), p.shift[0], p.shift[1]);
        // which side is towards the eye
        const m = p.m, away = m[8] * -m[12] + m[9] * -m[13] + m[10] * (C.eye - m[14]) < 0, name = away ? p.back : p.front;
        gl.uniform1f(q.u('back'), away ? 1 : 0); gl.uniform1f(q.u('flip'), away && p.flip ? 1 : 0); gl.uniform1f(q.u('has'), name ? 1 : 0); if (name) gl.bindTexture(gl.TEXTURE_2D, this.face(name));
        gl.drawElements(gl.TRIANGLES, this.mesh.n, gl.UNSIGNED_SHORT, 0);
      }
    }
    if (sc.scrim > 0.003) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(r.p); gl.bindVertexArray(this.tri); gl.uniform1f(r.u('over'), 1); gl.uniform1f(r.u('scrim'), sc.scrim); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindVertexArray(null);
  }
}
