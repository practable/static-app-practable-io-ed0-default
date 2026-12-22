/* The kit every scale is built from: one palette, one material, one way of finishing an edge.
   A 1 mm pin and a 100 m bridge tower both come out of this file. */
import * as T from 'three';

/* name: [Victorian, 1960s, sheen]. Sheen 0 is matte, up to .6 for metal; -1 glows. */
export const PAL = {
  iron: ['#3a3a3d', '#56616b', .18], steel: ['#7b7770', '#c4ccd0', .5], brass: ['#b88a38', '#d3a94c', .45], copper: ['#b4623a', '#d97742', .45],
  bridge: ['#8a3a2b', '#c44a38', .05], brick: ['#78493c', '#a85c46', 0], brick2: ['#694033', '#944e3b', 0], stone: ['#8f8371', '#bdb7a8', 0],
  concrete: ['#8b8172', '#ece8de', 0], concrete2: ['#766c5f', '#d3cfc4', 0], roof: ['#55504b', '#a3a9aa', .05], ground: ['#7d7262', '#b4b2aa', 0], ground2: ['#70665a', '#a3a29c', 0], kerb: ['#8d806c', '#d8d5ca', 0],
  grass: ['#777349', '#93b266', 0], leaf: ['#565a37', '#6f9f4e', 0], rock: ['#665a4d', '#94826d', 0], sea: ['#6c7470', '#5792a8', .22], hill: ['#7f7c62', '#a3bd86', 0],
  glass: ['#39403f', '#4d7f89', .4], glassLit: ['#f0b256', '#5e93a0', .2], jar: ['#a9b0a2', '#cfe3e6', .5], teal: ['#46645c', '#2f9b97', .06], orange: ['#9a5630', '#ea7a3c', .04], cream: ['#cdbb98', '#f4efdf', 0], yellow: ['#b58f3f', '#f0bf4a', 0],
  black: ['#2a231e', '#262b30', .1], bakelite: ['#3a2419', '#3a2419', .16], pcb: ['#2b8059', '#2b8a5c', .08], trace: ['#5aa883', '#6cc697', .1], gold: ['#d3a94c', '#dfb95a', .4],
  wood: ['#7f6049', '#c8965f', 0], wood2: ['#74563f', '#bb8850', 0], woodDark: ['#5a3724', '#94663e', 0], mahogany: ['#5c3324', '#7a4028', .1],
  wall: ['#8d7e6b', '#ddd6c8', 0], wall2: ['#5e5a4b', '#c3cbc6', 0], frame: ['#4a453e', '#8f999c', .05], floor: ['#5b4837', '#a9a59b', 0], floor2: ['#524030', '#a09c92', 0],
  shirt: ['#cfc2a6', '#7eb2d4', 0], vest: ['#4a4039', '#4a4039', 0], trouser: ['#3a3531', '#364a63', 0], skin: ['#d9a079', '#dfa67e', 0], skin2: ['#c98f69', '#cf956d', 0], hair: ['#4a3022', '#4a3022', 0], cap: ['#5d5346', '#5d5346', 0], shoe: ['#2b211b', '#2f2a28', .08],
  red: ['#8f3a2c', '#d1493a', .04], blue: ['#44586a', '#3e78b0', .04], paper: ['#c3ae88', '#d9bd92', 0], white: ['#d8ccb2', '#f7f5ee', 0], ember: ['#ffc468', '#fff3cf', -1], smoke: ['#6d665e', '#e9ecec', 0], steam: ['#d6ccba', '#f4f6f5', 0], coal: ['#2a2725', '#33373a', .1], cloud: ['#cbbba1', '#fbfcfb', 0],
  /* added for the test bench */
  hi: ['#8c5a34', '#ee6d2e', 0], lime: ['#7d7a4a', '#c4cf45', 0], navy: ['#33323a', '#33476a', 0], skinB: ['#8f5a3b', '#9a6442', 0], skinB2: ['#7d4c31', '#865437', 0], skinC: ['#6b4430', '#724a34', 0], skinC2: ['#5a3726', '#603c29', 0], hairB: ['#1f1713', '#231a16', 0],
  skinD: ['#c58f66', '#c98f63', 0], skinD2: ['#af7f5a', '#b27f58', 0],
  skinE: ['#efc6a4', '#f2cbac', 0], skinE2: ['#d4b091', '#d7b499', 0],
  skinF: ['#b87a4e', '#b97b50', 0], skinF2: ['#a36c45', '#a46d47', 0],
  skinG: ['#4b2f22', '#4d3023', 0], skinG2: ['#42291e', '#442a1f', 0],
  skinH: ['#e3b08a', '#e6b58f', 0], skinH2: ['#ca9c7a', '#cca17f', 0],
  hairG: ['#8d8a86', '#a9a7a3', 0], hairY: ['#b98f4e', '#d3a95e', 0], hairR: ['#8a4526', '#a9502a', 0], purple: ['#5b4560', '#7b4f91', 0], pink: ['#a3636f', '#d9748c', 0], green: ['#4f5f3f', '#3f8a55', 0],
};
const NAMES = Object.keys(PAL), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/* light and air for each end of the slide */
const AIR = {
  top: ['#b39f85', '#8fc3df'], hor: ['#d9c19a', '#e4eeee'], fog: ['#cdb691', '#dbe8ea'], sun: ['#ffddb0', '#fff4e2'], sky: ['#e6d2b2', '#e2eff6'], gnd: ['#7d6a56', '#b7ab98'],
  dens: [.00125, .0002], sunI: [2.3, 2.75], hemiI: [1.55, 1.75], lamp: [1.1, .22], room: [2.7, 2.5],
};
const lin = h => new T.Color(h), mixC = (a, b, t) => lin(a).lerp(lin(b), t), mixN = (a, b, t) => a + (b - a) * t;
export const U = { uPal: { value: NAMES.map(() => new T.Vector4()) }, uT: { value: 0 }, uSky: { value: new T.Color() }, uGnd: { value: new T.Color() }, uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uNight: { value: new T.Color(1, 1, 1) }, uRoom: { value: [new T.Vector4(-11.12, 11.12, -8.08, 11.08), new T.Vector4(-19.3, -13.1, 64.95, 75.05), new T.Vector4(-19.92, -12.48, 84.48, 96.52)] }, uLamp: { value: Array.from({ length: 10 }, () => new T.Vector4(0, -99, 0, 1)) } };
export const air = {};
export function setPalette(t) {
  NAMES.forEach((n, i) => { const c = mixC(PAL[n][0], PAL[n][1], t); U.uPal.value[i].set(c.r, c.g, c.b, PAL[n][2]); });
  for (const k in AIR) air[k] = typeof AIR[k][0] === 'number' ? mixN(AIR[k][0], AIR[k][1], t) : mixC(AIR[k][0], AIR[k][1], t);
  U.uSky.value.copy(air.sky); U.uGnd.value.copy(air.gnd); U.uTop.value.copy(air.top); U.uHor.value.copy(air.hor);
}

/* ---- the one material ---- */
export const MAT = new T.MeshLambertMaterial({ side: T.FrontSide }); MAT.shadowSide = T.DoubleSide;
MAT.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 tok; uniform vec4 uPal[${NAMES.length}]; uniform float uT; varying vec4 vPal; varying vec3 vWp;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
int ti = int(tok.x + .5); vPal = uPal[ti]; vPal.rgb *= tok.y;
if (ti == ${IDX.sea}) vPal.rgb *= 1. + .045 * sin(uT * .9 + position.x * .11 + position.z * .07) ;
vec4 wp_ = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_;
#endif
vWp = (modelMatrix * wp_).xyz;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vPal; varying vec3 vWp; uniform vec3 uSky, uGnd, uNight; uniform vec4 uRoom[3], uLamp[10];`)
    .replace('#include <color_fragment>', 'diffuseColor.rgb = vPal.rgb;')
    .replace('#include <opaque_fragment>', `if (vPal.a < 0.) outgoingLight = vPal.rgb;
else { vec3 rr = reflect(-normalize(vViewPosition), normal); float up = dot(rr, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
  vec3 env = vPal.rgb * mix(uGnd * .75, uSky * 1.25, smoothstep(-.3, .5, up)) + uSky * .22 * smoothstep(.55, .95, up); outgoingLight = mix(outgoingLight, env, vPal.a);
  if (uNight.b < .995) { bool in_ = false; for (int i = 0; i < 3; i++) { vec4 q = uRoom[i]; if (vWp.x > q.x && vWp.x < q.y && vWp.z > q.z && vWp.z < q.w && vWp.y < 6.) in_ = true; }
    if (!in_) { vec3 k = uNight; for (int i = 0; i < 10; i++) { float f = clamp(1. - distance(vWp, uLamp[i].xyz) / uLamp[i].w, 0., 1.); k += vec3(1., .78, .46) * f * f * (1. - uNight.b) * 1.5; } outgoingLight *= min(k, vec3(1.05)); } } }
#include <opaque_fragment>`);
};
/* tartan paint. The same material with a woven pattern laid over it, on whichever way each face looks. Glass, metal and tyres keep their own colour */
export const TARTAN = new T.MeshLambertMaterial({ side: T.FrontSide }); TARTAN.shadowSide = T.DoubleSide; TARTAN.customProgramCacheKey = () => 'tartan';
TARTAN.onBeforeCompile = s => { MAT.onBeforeCompile(s);
  s.vertexShader = s.vertexShader.replace('varying vec4 vPal;', 'varying vec4 vPal; varying vec3 vAt, vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFace = normal;');
  s.fragmentShader = s.fragmentShader.replace('varying vec4 vPal;', `varying vec4 vPal; varying vec3 vAt, vFace;
vec3 sett(float x) { x = abs(fract(x) * 2. - 1.); vec3 c = vec3(.55, .035, .03); if (x < .36) c = vec3(.02, .12, .06); if (x > .15 && x < .21) c = vec3(.015, .02, .06); if (x > .60 && x < .64) c = vec3(.85, .55, .05); if (x > .82 && x < .85) c = vec3(.8, .78, .7); return c; }`)
    .replace('diffuseColor.rgb = vPal.rgb;', `diffuseColor.rgb = vPal.rgb; if (vPal.a < .15 && dot(vPal.rgb, vec3(.33)) > .035) { vec3 f = abs(vFace); vec2 q = (f.y > f.x && f.y > f.z ? vAt.xz : f.x > f.z ? vAt.zy : vAt.xy) / .3; diffuseColor.rgb = (sett(q.x) + sett(q.y)) * .62; }`).replace('vec3 env = vPal.rgb *', 'vec3 env = diffuseColor.rgb *'); };
const PADMAT = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const sky = new T.Mesh(new T.SphereGeometry(7000, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { uTop: U.uTop, uHor: U.uHor }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform vec3 uTop, uHor; void main(){ gl_FragColor = vec4(mix(uHor, uTop, smoothstep(.02, .55, normalize(d).y)), 1.);\n#include <colorspace_fragment>\n}' }));
sky.renderOrder = -10; sky.frustumCulled = false;

/* ---- the builder ---- */
let seed = 11; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const V = (a) => new T.Vector3(a[0], a[1], a[2]), v0 = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), nn = new T.Vector3();
const EDGE = 1.13; // chamfers are a touch lighter, like a worn edge, at every size
export class B {
  constructor() { this.p = []; this.n = []; this.t = []; this.sp = []; this.sc = []; this.m = new T.Matrix4(); this.st = []; }
  /* place a child model: at(x, y, z, {ry, rx, rz, s}, fn) */
  at(x, y, z, o, fn) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new T.Vector3().setScalar(o.s || 1)); return this.with(m, fn); }
  with(m, fn) { this.st.push(this.m.clone()); this.m.multiply(m); fn(this); this.m = this.st.pop(); return this; }
  /* local y runs from a to b */
  along(a, b, fn) { const A = V(a), y = V(b).sub(A), L = y.length(); y.normalize(); const z = Math.abs(y.z) > .97 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new T.Vector3().crossVectors(y, z); return this.with(new T.Matrix4().makeBasis(x, y, z).setPosition(A), () => fn(this, L)); }
  tri(a, b, c, k, sa, sb = sa, sc = sa) {
    const P = [a, b, c].map(q => V(q).applyMatrix4(this.m)); e1.subVectors(P[1], P[0]); e2.subVectors(P[2], P[0]); nn.crossVectors(e1, e2); if (nn.lengthSq() < 1e-24) return; nn.normalize();
    const s = [sa, sb, sc], i = IDX[k]; if (i === undefined) throw Error('no colour ' + k);
    P.forEach((q, j) => { this.p.push(q.x, q.y, q.z); this.n.push(nn.x, nn.y, nn.z); this.t.push(i, s[j]); });
  }
  quad(a, b, c, d, k, sh) { const f = typeof sh === 'function' ? sh : () => sh; this.tri(a, b, c, k, f(a), f(b), f(c)); this.tri(a, c, d, k, f(a), f(c), f(d)); }
  grad(y0, y1, s = 1) { const j = s * (1 + (rnd() - .5) * .035); return q => j * (.86 + .14 * Math.min(1, Math.max(0, (q[1] - y0) / ((y1 - y0) || 1)))); }
  /* a box standing on y, with its edges taken off */
  box(w, h, d, x, y, z, k, o = {}) {
    if (o.ry || o.rx || o.rz) { const { ry, rx, rz, ...r } = o; return this.at(x, y, z, { ry, rx, rz }, () => this.box(w, h, d, 0, 0, 0, k, r)); }
    const c = o.c ?? Math.min(w, h, d) * .13, W = w / 2, H = h / 2, D = d / 2, g = this.grad(y, y + h, o.s), Y = y + H, C = [x, Y, z], S = [-1, 1];
    const P = (sx, sy, sz, a) => [x + sx * (W - (a === 0 ? 0 : c)), Y + sy * (H - (a === 1 ? 0 : c)), z + sz * (D - (a === 2 ? 0 : c))];
    const put = (q, m) => { e1.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]); e2.set(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]); nn.crossVectors(e1, e2); v0.set(q[0][0] - C[0], q[0][1] - C[1], q[0][2] - C[2]); if (nn.dot(v0) < 0) q.reverse(); const f = r => g(r) * m; if (q.length === 3) this.tri(q[0], q[1], q[2], k, f(q[0]), f(q[1]), f(q[2])); else this.quad(...q, k, f); };
    for (const s of S) { put([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)], 1); put([P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)], 1); put([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)], 1); }
    if (c > 0) for (const a of S) for (const b of S) {
      put([P(a, b, -1, 0), P(a, b, 1, 0), P(a, b, 1, 1), P(a, b, -1, 1)], EDGE); put([P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2)], EDGE); put([P(-1, a, b, 1), P(1, a, b, 1), P(1, a, b, 2), P(-1, a, b, 2)], EDGE);
      for (const s of S) put([P(a, b, s, 0), P(a, b, s, 1), P(a, b, s, 2)], EDGE);
    }
    return this;
  }
  skin(rings, k, o = {}) { // rings of points, each ring running x to z about +y
    const n = rings[0].length; let lo = 1e9, hi = -1e9; for (const r of rings) for (const q of r) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); } const g0 = this.grad(lo, hi, o.s);
    for (let i = 0; i < rings.length - 1; i++) { const kk = (o.ks && o.ks[i]) || k, e = o.es && o.es[i] ? EDGE : 1; for (let j = 0; j < n; j++) { const j2 = (j + 1) % n, f = 1 + (((j * 7 + i * 3) % 5) - 2) * (o.fa ?? .008); this.quad(rings[i][j], rings[i + 1][j], rings[i + 1][j2], rings[i][j2], kk, q => g0(q) * f * e); } }
    const cap = (r, up) => { const c = r.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n], [0, 0, 0]); for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n]; const kk = o.ks && up ? o.ks[rings.length - 2] || k : k; up ? this.tri(c, b, a, kk, g0(c), g0(b), g0(a)) : this.tri(c, a, b, kk, g0(c), g0(a), g0(b)); } };
    if (o.cap !== 0) { cap(rings[0], false); cap(rings.at(-1), true); } return this;
  }
  /* rows: [y, rx, rz, ox, oz] */
  loft(rows, x, y, z, k, o = {}) { const n = o.n || 12, r0 = o.turn ?? Math.PI / n, j = o.jit || 0; return this.skin(rows.map((r, i) => Array.from({ length: n }, (_, a) => { const t = a / n * Math.PI * 2 + r0, q = 1 + (j ? (rnd() - .5) * j : 0), c = Math.cos(t), s = Math.sin(t), pw = o.sq || 1, f = pw === 1 ? 1 : 1 / Math.pow(Math.pow(Math.abs(c), 2 * pw) + Math.pow(Math.abs(s), 2 * pw), 1 / (2 * pw)); return [x + (r[3] || 0) + c * r[1] * q * f, y + r[0], z + (r[4] || 0) + s * (r[2] ?? r[1]) * q * f]; })), k, o); }
  lathe(prof, x, y, z, k, o = {}) { return this.loft(prof.map(r => [r[0], r[1], r[1]]), x, y, z, k, { ...o, ks: o.ks || prof.map(r => r[2]) }); }
  cyl(r, h, x, y, z, k, o = {}) { const r1 = o.r1 ?? r, c = o.c ?? Math.min(r, h) * .13; return this.loft([[0, r - c, (r - c) * (o.e || 1)], [c, r, r * (o.e || 1)], [h - c, r1, r1 * (o.e || 1)], [h, r1 - c, (r1 - c) * (o.e || 1)]], x, y, z, k, { ...o, es: [1, 0, 1] }); }
  rod(a, b, r, k, o = {}) { return this.along(a, b, (q, L) => q.cyl(r, L, 0, 0, 0, k, { n: 8, ...o })); }
  bar(a, b, w, d, k, o = {}) { return this.along(a, b, (q, L) => q.box(w, L, d, 0, 0, 0, k, o)); }
  ring(r, r2, w, x, y, z, k, o = {}) { return this.lathe([[0, r], [w, r], [w, r2], [0, r2], [0, r]], x, y, z, k, { n: 16, ...o, cap: 0 }); }
  tube(pts, r, k, o = {}) { // bent pipe or wire
    let P = pts.map(V); if (o.bend) { const q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i].clone().add(P[i - 1].clone().sub(P[i]).setLength(o.bend)), c = P[i].clone().add(P[i + 1].clone().sub(P[i]).setLength(o.bend)); for (const t of [0, .25, .5, .75, 1]) q.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(c, t * t)); } q.push(P.at(-1)); P = q; }
    else P = new T.CatmullRomCurve3(P).getPoints(o.seg || 14);
    const n = o.n || 8; let N = new T.Vector3(.31, .77, .56); const rings = P.map((p, i) => { const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(); N.addScaledVector(t, -N.dot(t)).normalize(); const M = new T.Vector3().crossVectors(N, t); return Array.from({ length: n }, (_, a) => { const w = a / n * Math.PI * 2; return p.clone().addScaledVector(N, Math.cos(w) * r).addScaledVector(M, Math.sin(w) * r).toArray(); }); });
    return this.skin(rings, k, o);
  }
  /* profile in x and y, pulled along z between z0 and z1 */
  extrude(prof, z0, z1, k, o = {}) {
    let A = 0; prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) prof = [...prof].reverse();
    const n = prof.length, cx = prof.reduce((s, p) => s + p[0] / n, 0), cy = prof.reduce((s, p) => s + p[1] / n, 0), c = o.c ?? 0, ys = prof.map(p => p[1]), g = this.grad(Math.min(...ys), Math.max(...ys), o.s), R = Math.max(...prof.map(p => Math.hypot(p[0] - cx, p[1] - cy))), f = 1 - c / R, inn = prof.map(p => [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f]);
    const rows = c ? [[inn, z0], [prof, z0 + c], [prof, z1 - c], [inn, z1]] : [[prof, z0], [prof, z1]];
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, u] = rows[r], [b, w] = rows[r + 1], e = c && r !== 1 ? EDGE : 1; this.quad([...a[i], u], [...a[j], u], [...b[j], w], [...b[i], w], k, q => g(q) * e); }
    const F = T.ShapeUtils.triangulateShape(prof.map(p => new T.Vector2(p[0], p[1])), []); const [a, u] = rows[0], [b, w] = rows.at(-1);
    for (const [i, j, l] of F) { const t = (q, zz) => [...q, zz]; this.tri(t(b[i], w), t(b[j], w), t(b[l], w), k, g(b[i]), g(b[j]), g(b[l])); this.tri(t(a[l], u), t(a[j], u), t(a[i], u), k, g(a[l]), g(a[j]), g(a[i])); } return this;
  }
  /* faceted lump: tree, cloud, puff, coal */
  lump(r, x, y, z, k, o = {}) { const g = new T.IcosahedronGeometry(1, o.d ?? 1), p = g.attributes.position, j = o.j ?? .22, at = i => { const a = [p.getX(i), p.getY(i), p.getZ(i)], h = Math.sin(a[0] * 12.9 + a[1] * 78.2 + a[2] * 37.7 + (o.seed || 0)) * 43758.5, q = 1 + (h - Math.floor(h) - .5) * j; return [x + a[0] * r * q * (o.sx || 1), y + a[1] * r * q * (o.sy || 1), z + a[2] * r * q * (o.sz || 1)]; }, gr = this.grad(y - r * (o.sy || 1), y + r * (o.sy || 1)); for (let i = 0; i < p.count; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); this.tri(a, b, c, k, gr(a), gr(b), gr(c)); } return this; }
  /* hex bolt head or nut standing on y */
  bolt(r, x, y, z, k = 'steel') { return this.cyl(r, r * .75, x, y, z, k, { n: 6, c: r * .16 }); }
  /* soft contact shade under a thing, spread in proportion to its size */
  pad(w, d, x, y, z, o = {}) {
    const s = (o.sp ?? .22) * Math.min(w, d), a = o.a ?? .34, W = [w / 2 - s * .35, w / 2 + s], D = [d / 2 - s * .35, d / 2 + s], ry = o.ry || 0, C = Math.cos(ry), S = Math.sin(ry);
    const P = (u, v) => { const q = V([x + u * C + v * S, y, z - u * S + v * C]).applyMatrix4(this.m); return [q.x, q.y, q.z]; }, tri = (...q) => q.forEach(([r, t]) => { this.sp.push(...r); this.sc.push(.07, .05, .04, t); });
    const I = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [P(u * W[0], v * D[0]), a]), O = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [P(u * (W[1] - s * .3), v * (D[1] - s * .3)), 0]);
    tri(I[0], I[2], I[1]); tri(I[0], I[3], I[2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(I[i], I[j], O[j]); tri(I[i], O[j], O[i]); } return this;
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('tok', new T.Float32BufferAttribute(this.t, 2)); return g; }
  mesh(o = {}) {
    const m = new T.Mesh(this.geo(), MAT); m.castShadow = o.cast !== false; m.receiveShadow = true;
    if (this.sp.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.sp, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.sc, 4)); const q = new T.Mesh(g, PADMAT); q.material.side = T.DoubleSide; q.renderOrder = 2; m.add(q); } return m;
  }
}
/* spoked wheel or tyred wheel, axle along z, centred on x, y, z */
export function wheel(b, r, w, x, y, z, o = {}) {
  b.at(x, y, z, { rx: Math.PI / 2 }, () => {
    if (o.spokes) { b.ring(r, r * .87, w, 0, -w / 2, 0, o.rim || 'iron', { n: 18 }); b.cyl(r * .17, w * 1.25, 0, -w * .62, 0, o.hub || 'brass', { n: 10 }); for (let i = 0; i < o.spokes; i++) { const a = i / o.spokes * Math.PI * 2; b.bar([Math.cos(a) * r * .14, 0, Math.sin(a) * r * .14], [Math.cos(a) * r * .9, 0, Math.sin(a) * r * .9], w * .3, r * .075, o.k || 'iron', { c: 0 }); } }
    else { b.cyl(r, w, 0, -w / 2, 0, 'black', { n: 18, c: w * .18 }); for (const s of [-1, 1]) { b.cyl(r * .6, w * .1, 0, s * w * .5 - w * .05, 0, o.k || 'cream', { n: 14 }); b.cyl(r * .22, w * .14, 0, s * w * .56 - w * .07, 0, 'steel', { n: 8 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.cyl(r * .055, w * .06, Math.cos(a) * r * .4, s * w * .57 - w * .03, Math.sin(a) * r * .4, 'steel', { n: 6, c: 0 }); } } }
  });
}
/* faceted smoke. The same puff leaves a chimney and a soldering iron. */
export class Puffs {
  constructor(n, k, src, o) { this.n = n; this.src = src; this.o = o; this.im = new T.InstancedMesh(new B().lump(1, 0, 0, 0, k).geo(), MAT, n); this.im.frustumCulled = false; this.im.castShadow = false; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.on = 1; }
  update(t) { const { rise, drift, r, life } = this.o; for (let i = 0; i < this.n; i++) { const a = (t / life + i / this.n) % 1, g = r * (.35 + a * 1.5) * Math.min(1, a * 8) * Math.min(1, (1 - a) * 3.2) * this.on; const w = i * 2.4; this.q.setFromAxisAngle(v0.set(Math.cos(w), Math.sin(w), .3).normalize(), a * 1.4 + w); this.m.compose(new T.Vector3(this.src.x + drift[0] * a * a + Math.sin(w + a * 4) * r * .4, this.src.y + rise * a, this.src.z + drift[1] * a * a + Math.cos(w * 2 + a * 3) * r * .4), this.q, new T.Vector3().setScalar(Math.max(1e-6, g))); this.im.setMatrixAt(i, this.m); } this.im.instanceMatrix.needsUpdate = true; }
}
