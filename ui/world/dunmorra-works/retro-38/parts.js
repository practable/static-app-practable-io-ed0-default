/* Accurate geometry in millimetres: the cordless drill, its tight-access screw and the tools.
   Drill frame: x forward along the barrel, y up, z sideways, origin where the handle meets the barrel axis. */
import * as T from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATERIALS } from './checks.js';

export const SCREW_X = 44, SEAT_Y = -34;
export const screwPos = new T.Vector3(SCREW_X, SEAT_Y, 0);
const V2 = (x, y) => new T.Vector2(x, y);
const clean = g => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k); h.morphAttributes = {}; h.clearGroups(); return h; };
const smooth = (g, a = .3) => clean(toCreasedNormals(clean(g), a));
export const merge = l => mergeGeometries(l.map(clean));
const box = (w, h, d, x = 0, y = 0, z = 0) => clean(new T.BoxGeometry(w, h, d).translate(x, y, z));
const cylY = (r0, r1, y0, y1, n = 40, x = 0, z = 0) => smooth(new T.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z));
const cylZ = (r, d, x, y, z, n = 18) => smooth(new T.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2).translate(x, y, z));
const cylX = (r, x0, x1, y = 0, z = 0, n = 18) => smooth(new T.CylinderGeometry(r, r, x1 - x0, n).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z));
function extr(shape, depth, b = 0, seg = 4, curve = 14) { // centred on z, with a real fillet of radius b
  const g = new T.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, -depth / 2 + b); return smooth(g);
}
const flat = (g, y) => clean(g.rotateX(Math.PI / 2).translate(0, y, 0)); // extrusion -> lies in XZ, centred on y
function rrect(x0, y0, x1, y1, r) { const s = new T.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s; }
function lathe(pts, n = 28) { // [x, r] along the barrel
  return smooth(new T.LatheGeometry(pts.map(p => V2(Math.max(p[1], .001), p[0])), n).rotateZ(-Math.PI / 2), .2);
}
function poly(n, fn) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, r = fn(a * 180 / Math.PI); p.push(V2(r * Math.cos(a), r * Math.sin(a))); } return p; }
const hexR = (af, off = 0) => d => { const a = (((d + off) % 60) + 60) % 60; return af / 2 / Math.cos((a - 30) * Math.PI / 180); };
const twelve = af => d => Math.max(hexR(af)(d), hexR(af, 30)(d));
const holed = (outer, hole) => { const s = new T.Shape(outer); s.holes.push(new T.Path(hole)); return s; };
const cross = (w, t) => { const a = w / 2, b = t / 2; return [[a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b]].map(p => V2(...p)); };

/* a true V-form helical thread, crest radius r, along +y */
function thread(r, pitch, y0, y1) {
  const seg = 32, depth = pitch * .6, turns = (y1 - y0) / pitch, rows = Math.round(turns * 6), pos = [], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const y = y0 + (y1 - y0) * j / rows, a = i / seg * 2 * Math.PI, ph = (((y / pitch + i / seg) % 1) + 1) % 1;
    const rr = r - depth * Math.min(1, Math.abs(ph - .5) * 2.4); pos.push(rr * Math.cos(a), y, rr * Math.sin(a));
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return clean(g);
}

/* returns parts: { name, geo, mat, solid } ; solid ones are the obstacles for the checks */
export function buildDrill({ gap, shroud }) {
  const P = [], add = (name, geo, mat, o = {}) => P.push({ name, geo, mat, solid: true, ...o });
  const detail = (geo, mat, o = {}) => P.push({ name: 'detail', geo, mat, solid: false, ...o });
  const F = SEAT_Y - gap, B = F - 16, bot = B - 44; // foot top, battery top, bench
  // barrel
  const prof = [[-62, 0], [-62, 17], [-60, 22], [-56, 26], [-50, 28.6], [-42, 30], [-10, 30.5], [14, 30], [26, 28.5], [34, 27], [50, 26], [52, 25], [52, 0]];
  add('barrel', lathe(prof), 'shell');
  add('torque collar', lathe([[52.4, 0], [52.4, 23.6], [54, 25], [69, 24.4], [71, 23], [71, 0]]), 'rubber');
  for (let i = 0, l = []; i < 28; i++) { const a = i / 28 * 2 * Math.PI; l.push(box(13, 1.4, 1.4, 62, 24.7, 0).rotateX(a)); if (i === 27) detail(merge(l), 'rubber'); }
  // chuck: tapered sleeve, flutes, three jaws
  add('chuck', lathe([[71.5, 0], [71.5, 20.5], [73, 21.5], [92, 21.5], [95, 20.6], [97, 20.6], [99, 21.2], [108, 18.5], [114, 13], [115, 11], [115, 7], [104, 7], [104, 0]]), 'steelDark');
  { const l = []; for (let i = 0; i < 24; i++) l.push(cylX(1.1, 74, 91, 21.2, 0, 8).rotateX(i / 24 * 2 * Math.PI)); detail(merge(l), 'steelDark');
    const j = []; for (let i = 0; i < 3; i++) j.push(box(14, 6.2, 4, 111, 4.4, 0).rotateX(i / 3 * 2 * Math.PI + .5)); detail(merge(j), 'steel'); }
  // handle
  const hs = new T.Shape(); hs.moveTo(16, -18); hs.bezierCurveTo(13, -40, 10, -58, 10, -72); hs.bezierCurveTo(10, F + 30, 8, F + 18, 14, F - 2); hs.lineTo(-42, F - 2); hs.bezierCurveTo(-37, F + 22, -31, -84, -30, -60); hs.bezierCurveTo(-29, -44, -32, -32, -38, -18); hs.lineTo(16, -18);
  add('handle', extr(hs, 35, 9, 6, 22), 'shell');
  const rs = new T.Shape(); rs.moveTo(-10, -42); rs.lineTo(-33, -42); rs.bezierCurveTo(-32, -60, -34, F + 34, -40, F + 14); rs.lineTo(-13, F + 14); rs.bezierCurveTo(-9, F + 30, -6, -60, -10, -42);
  add('rubber grip', extr(rs, 38, 4.5, 5, 18), 'rubber');
  { const l = []; const n = Math.max(3, Math.floor((-46 - F - 20) / 6)); for (let i = 0; i < n; i++) { const y = -48 - i * 6; l.push(box(14, 1.5, 39, -20 - i * .25, y, 0)); } detail(merge(l), 'rubberHi'); }
  // trigger and direction switch
  const ts = new T.Shape(); ts.moveTo(8, -33); ts.lineTo(23, -34); ts.bezierCurveTo(26, -38, 18, -46, 19, -52); ts.bezierCurveTo(20, -57, 23, -60, 21, -63); ts.lineTo(7, -64); ts.lineTo(8, -33);
  add('trigger', extr(ts, 17, 3.5, 4), 'accent');
  detail(cylZ(4.5, 39, 6, -27, 0), 'accent');
  // battery foot and pack
  add('battery foot', flat(extr(rrect(-54, -36, 64, 36, 16), 16, 3.5, 5), F - 8), 'shell');
  add('battery pack', merge([flat(extr(rrect(-55, -37, 66, 37, 14), 41, 4, 5), B - 24.5), flat(extr(rrect(-50, -32, 60, 32, 12), 6, 0), B - 2)]), 'rubber');
  detail(merge([-1, 1].flatMap(s => [flat(extr(rrect(38, s * 38 - 1.5, 58, s * 38 + 1.5, 1.4), 14, 1, 2), B - 17), ...[0, 1, 2].map(i => box(16, 1, 1, 48, B - 13 - i * 3.6, s * 39.6))])), 'accent');
  for (let i = 0; i < 4; i++) detail(cylZ(1.7, 1, -14 + i * 7, B - 26, -37.1, 16), i < 3 ? 'led' : 'rubberHi');
  detail(flat(extr(rrect(-20, -38, 14, -36.5, .5), 11, 0), B - 26), 'rubberHi');
  // vents, gear selector, shell screws, parting line
  { const v = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) v.push(box(2.4, 17, 3, -50 + i * 5.4, 2, s * (28.4 + Math.min(i, 2) * .75))); detail(merge(v), 'dark'); }
  add('gear selector', extr(rrect(-14, 29, 10, 35, 2.5), 14, 1.5), 'accent');
  for (const [x, y, z] of [[-44, -14, -26.2], [22, 14, -25.4], [38, 8, -25.6], [-10, -76, -18], [-24, F + 8, -18], [36, F - 8, -36]]) {
    detail(cylZ(4.6, .8, x, y, z), 'dark'); detail(cylZ(3.4, 1.2, x, y, z - .1), 'steel');
    detail(merge([box(4.6, 1.1, 1.4, x, y, z - .2), box(1.1, 4.6, 1.4, x, y, z - .2)]), 'dark');
  }
  { const s = new T.Shape([...prof.map(p => V2(p[0], p[1] + .15)), ...prof.slice().reverse().map(p => V2(p[0], -p[1] - .15))]); detail(extr(s, .5), 'dark'); }
  // lamp bracket held by the tight-access screw
  const bs = new T.Shape(); bs.moveTo(33, -22); bs.lineTo(33, -32); bs.absarc(35, -32, 2, Math.PI, 1.5 * Math.PI); bs.lineTo(51, SEAT_Y); bs.absarc(51, -32, 2, 1.5 * Math.PI, 2 * Math.PI); bs.lineTo(58, -29); bs.lineTo(58, -26.4); bs.lineTo(50, -25.6); bs.lineTo(50, -22); bs.lineTo(33, -22);
  add('lamp bracket', extr(bs, 22, 1.2, 3), 'bracket');
  detail(cylX(3.4, 57, 59.2, -28.2, 0, 24).scale(1, 1, 1), 'lamp');
  if (shroud > 0) add('shroud', flat(extr(holed(poly(48, () => 8.4), poly(48, () => 6.3)), shroud), SEAT_Y - shroud / 2 + .02).translate(SCREW_X, 0, 0), 'bracket');
  // inside, seen in the cutaway
  const inside = (g, m) => P.push({ name: 'inside', geo: g, mat: m, solid: false, inner: true });
  inside(cylX(20, -46, -2), 'steel'); inside(cylX(14, -50, -46), 'copper'); inside(cylX(3, -58, 8), 'steelDark');
  { const l = []; for (let i = 0; i < 10; i++) l.push(cylX(2.6, -44, -4, 17.6, 0, 10).rotateX(i / 10 * 2 * Math.PI)); inside(merge(l), 'copper'); }
  for (const [x, n] of [[8, 3], [20, 4], [32, 5]]) { const l = [cylX(6, x, x + 8, 0, 0, 14)]; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + .4; for (let k = 0; k < 12; k++) l.push(box(8, 1.5, 1.6, x + 4, 5.7, 0).rotateX(k / 12 * 2 * Math.PI).translate(0, 12 * Math.cos(a), 12 * Math.sin(a))); l.push(cylX(5.4, x, x + 8, 12 * Math.cos(a), 12 * Math.sin(a), 14)); } inside(merge(l), 'steel'); }
  inside(cylX(6, 41, 72), 'steelDark'); inside(box(22, 28, 14, -8, -46, 0), 'dark');
  { const l = []; for (let i = 0; i < 5; i++) l.push(cylZ(9, 62, -42 + i * 21.5, B - 25, 0)); inside(merge(l), 'cell'); }
  inside(box(1.6, Math.max(8, gap - 45), 1.6, -8, -62 - Math.max(8, gap - 45) / 2, 3), 'accent');
  inside(flat(extr(holed(poly(36, () => 4.4), poly(36, () => 2.35)), 10), SEAT_Y + 7.2).translate(SCREW_X, 0, 0), 'copper'); P[P.length - 1].cutIt = true; // brass insert, cut open to show the thread
  return { parts: P, obstacles: P.filter(p => p.solid).map(p => ({ name: p.name, geo: p.geo })), footTop: F, bottom: bot };
}

/* screw in the tool frame (+y away from the product). head: hex, cross or both */
export function buildScrew(head = 'both') {
  const hex = poly(72, hexR(8)), rec = cross(5, 1.3), ticks = head === 'pozi' ? [45, 135, 225, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), q = (r, w) => V2(r * c - w * s, r * s + w * c); return new T.Path([q(1.5, -.16), q(3.5, -.16), q(3.5, .16), q(1.5, .16)]); }) : null; if (ticks) head = 'cross'; // a Pozi head has four thin lines between the arms
  const out = head === 'cross' ? poly(48, () => 4.6) : hex, top = head === 'hex' ? new T.Shape(hex) : holed(out, rec); if (ticks) top.holes.push(...ticks);
  return merge([cylY(5.6, 5.2, 0, 1.1, 48), flat(extr(new T.Shape(out), 2.6), 2.3), flat(extr(top, 2.4, head === 'cross' ? .5 : 0), 4.8), thread(2.5, .8, -14, 0), cylY(1.6, 2, -14.6, -14, 24)]);
}

/* the dark inside of the cross, so you can read which sort it is */
export function buildCross(head) {
  if (head === 'hex') return null; const l = [flat(extr(new T.Shape(cross(4.8, 1.15)), .3), 5.9)];
  if (head === 'pozi') for (const a of [45, 135]) l.push(new T.BoxGeometry(6.8, .3, .34).rotateY(a * Math.PI / 180).translate(0, 5.88, 0)); return merge(l);
}
/* ---- tools: display pieces, a merged check mesh, and where the hand goes ---- */
const tool = (o) => { o.geo = merge(o.pieces.map(p => p.geo)); o.mat = MATERIALS.cv; return o; };
function bitTip(y0) { // PH2: four wings on a taper
  const g = flat(extr(new T.Shape(cross(4.6, 1.15)), 3), y0 + 1.5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < y0 + .5) { p.setX(i, p.getX(i) * .45); p.setZ(i, p.getZ(i) * .45); }
  return g;
}
function gripHandle(r, y0, y1, colour) {
  const s = new T.Shape(poly(96, d => r - 1.6 * Math.max(0, Math.cos(d * 6 * Math.PI / 180)) ** 3));
  return [{ geo: flat(extr(s, y1 - y0 - 6, 2.4, 3), (y0 + 6 + y1) / 2), mat: colour }, { geo: cylY(r * .55, r * .82, y0, y0 + 8), mat: 'dark' }];
}
export function buildTools() {
  const L = [];
  L.push(tool({ id: 'spanner', name: '8 mm spanner', note: 'Ring one end, open jaw the other, 125 mm long', ends: ['ring', 'open'], other: 109, kind: 'lever', step: 30, stroke: 'reset', grip: { p: new T.Vector3(92, 3.8, 0), D: 9, len: 80 }, pieces: (() => {
    const ring = flat(extr(holed(poly(72, () => 6.75), poly(144, twelve(8.1))), 5), 3.8);
    const s = new T.Shape(); s.moveTo(5.5, -2.6); s.bezierCurveTo(12, -4.6, 60, -4, 101, -4.2); s.lineTo(101, 4.2); s.bezierCurveTo(60, 4, 12, 4.6, 5.5, 2.6); s.closePath();
    const o = new T.Shape(); o.absarc(0, 0, 9.5, .62, 2 * Math.PI - .62); o.lineTo(4, -4.05); o.lineTo(-2.5, -4.05); o.lineTo(-4.6, 0); o.lineTo(-2.5, 4.05); o.lineTo(4, 4.05); o.closePath();
    return [{ geo: flat(extr(s, 4, 1.1, 3, 10), 3.8), mat: 'tool' }, { geo: merge([ring, flat(extr(o, 4.6, .6, 2, 20), 3.8).rotateY(.26).translate(109, 0, 0)]), mat: 'chrome' }];
  })() }));
  L.push(tool({ id: 'ratchet', name: 'Ratchet and socket', note: '8 mm socket 12 mm across, 47 mm tall with the head', kind: 'lever', step: 10, stroke: 'ratchet', grip: { p: new T.Vector3(98, 36, 0), D: 16, len: 85 }, pieces: (() => {
    const s = new T.Shape(); s.moveTo(8, -5); s.lineTo(58, -4); s.lineTo(58, 4); s.lineTo(8, 5); s.closePath();
    return [{ geo: merge([flat(extr(holed(poly(48, () => 6), poly(144, hexR(8.1))), 12), 7.3), cylY(6, 6, 13.2, 25, 48), cylY(4.5, 4.5, 25, 28), cylY(11.5, 11.5, 28, 44, 48), flat(extr(s, 9, 1.5, 3), 36)]), mat: 'chrome' },
      { geo: cylY(7, 7, 44, 46.5), mat: 'dark' }, { geo: cylX(8, 56, 140, 36), mat: 'grip' }];
  })() }));
  L.push(tool({ id: 'stubby', name: 'Stubby driver', note: 'PH2, 72 mm overall, 30 mm grip', kind: 'twist', step: 360, stroke: 'twist', grip: { p: new T.Vector3(0, 50, 0), D: 30, len: 44 }, jaw: { type: 'bit', width: 4.6, drive: 'PH' }, pieces: [{ geo: merge([bitTip(3.8), cylY(2, 3, 6.6, 9, 24), cylY(3, 3, 9, 30, 24)]), mat: 'chrome' }, ...gripHandle(15, 28, 72, 'grip')] }));
  L.push(tool({ id: 'driver', name: 'Long driver', note: 'PH2, 210 mm overall, 34 mm grip', kind: 'twist', step: 360, stroke: 'twist', grip: { p: new T.Vector3(0, 158, 0), D: 34, len: 105 }, jaw: { type: 'bit', width: 4.6, drive: 'PH' }, pieces: [{ geo: merge([bitTip(3.8), cylY(2, 3, 6.6, 9, 24), cylY(3, 3, 9, 107, 24)]), mat: 'chrome' }, ...gripHandle(17, 105, 210, 'grip')] }));
  L.push(tool({ id: 'blue', name: 'Blue stubby driver', note: 'PZ2, 72 mm overall, 30 mm grip', kind: 'twist', step: 360, stroke: 'twist', grip: { p: new T.Vector3(0, 50, 0), D: 30, len: 44 }, jaw: { type: 'bit', width: 4.6, drive: 'PZ' }, pieces: [{ geo: merge([bitTip(3.8), flat(extr(new T.Shape(cross(2.6, .5)), 2.4), 5.2).rotateY(Math.PI / 4), cylY(2, 3, 6.6, 9, 24), cylY(3, 3, 9, 30, 24)]), mat: 'chrome' }, ...gripHandle(15, 28, 72, 'mine')] }));
  return L;
}
/* a cranked key a student might model: thin deep socket, low arm. Saved as metres, like any .glb */
export function sampleToolGeo() {
  const sock = flat(extr(holed(poly(48, () => 6), poly(144, hexR(8.15))), 13), 7.8), cap = cylY(6, 6, 14.2, 21, 48);
  const s = new T.Shape(); s.moveTo(0, -4.5); s.lineTo(128, -4.5); s.absarc(128, 0, 4.5, -Math.PI / 2, Math.PI / 2); s.lineTo(0, 4.5); s.absarc(0, 0, 4.5, Math.PI / 2, 1.5 * Math.PI);
  return merge([sock, cap, flat(extr(s, 6, 1, 3), 18)]);
}
