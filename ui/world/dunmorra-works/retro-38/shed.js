/* The founder's shed, out the back past the yard: a padlock nobody has the key to, and what he left inside. Metres. */
import * as T from 'three';
import { run, discInertia } from './driven.js';
import { hit } from './product.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const SHED = { x: -18.5, z: -22, w: 7, d: 7.4, h: 3.1 };
const X0 = SHED.x - SHED.w / 2, X1 = SHED.x + SHED.w / 2, Z0 = SHED.z - SHED.d / 2, Z1 = SHED.z + SHED.d / 2, HALF = 1.35, BAR = 10; // the door faces the yard, and the shackle is 10 mm thick
export const LOCK = V(SHED.x + .02, 1.1, Z1 + .075), CUT_Y = LOCK.y + .032, LEG = .021;
const DOOR = [SHED.x - HALF, SHED.x + HALF, Z1 - .08, Z1 + .02, 2.5];
const LEAF = [-1, 1].map(s => [Math.min(SHED.x + s * HALF, SHED.x + s * 2 * HALF), Math.max(SHED.x + s * HALF, SHED.x + s * 2 * HALF), 1e6, 1e6 + 1, 2.5]); // the doors once they are folded back
export const shedSolid = [[X0, X0 + .12, Z0, Z1, SHED.h], [X1 - .12, X1, Z0, Z1, SHED.h], [X0, X1, Z0, Z0 + .12, SHED.h], [X0, SHED.x - HALF, Z1 - .12, Z1, SHED.h], [SHED.x + HALF, X1, Z1 - .12, Z1, SHED.h], DOOR, LEAF[0], LEAF[1], [SHED.x - 1.05, SHED.x + 1.05, Z0 + 1.1, Z0 + 5, 1.2], [X1 - .75, X1 - .12, Z0 + .6, Z0 + 3, .95]];

/* what you can buy in. free: rpm with nothing to do. stall: the most it can twist, N·m, when it is stopped. Watts are at their best, halfway between */
export const MOTORS = [
  { id: 'fan', name: 'Cooling fan motor', free: 1400, stall: 2.4, kg: 1.1 },
  { id: 'cordless', name: 'Cordless drill motor', free: 19000, stall: .9, kg: .3 },
  { id: 'universal', name: 'Mains power tool motor', free: 33000, stall: 1.1, kg: .9 },
  { id: 'racer', name: 'Model racing motor', free: 48000, stall: .5, kg: .2 } ].map(m => ({ ...m, watts: Math.round(m.stall * m.free * Math.PI * 2 / 60 / 4 / 10) * 10 }));
/* what the moving part is. energy: joules to take a cubic millimetre off a hardened shackle. force: how hard it drags for each newton of push */
export const USES = { disc: { name: 'Abrasive cutting disc', force: .4, energy: 20, rated: 80 }, saw: { name: 'Toothed saw blade', force: .6, energy: 60, rated: 70, teeth: .9 }, sand: { name: 'Sanding disc', force: .5, energy: 420, rated: 60 } };

/* which way round to hold it: turn the tool about its disc and find where the disc sticks out furthest past everything else. mm. out: how much bare disc there is there */
export function bestSide(own) {
  const { axis, centre, d } = own.spin, a = axis.clone().normalize(), u = Math.abs(a.x) < .8 ? V(1, 0, 0) : V(0, 0, 1); u.addScaledVector(a, -u.dot(a)).normalize(); const w = a.clone().cross(u), rest = { solids: own.solids.filter(s => s.name !== own.spin.name) }, R = d / 2; let best = null;
  for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, r = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), s = a.clone().cross(r), past = (h, q) => { const o = centre.clone().addScaledVector(a, h).addScaledVector(s, q).addScaledVector(r, 700), k = hit(rest, o, r.clone().negate()); return k ? 700 - k.distance : -700; };
    let near = -700, far = -700; for (const h of [-12, 0, 12]) for (const q of [-22, 0, 22]) near = Math.max(near, past(h, q)); for (const h of [-45, 0, 45]) for (const q of [-140, -70, 0, 70, 140]) far = Math.max(far, past(h, q));
    const out = Math.min(R - near, R + 38 - far), tail = centre.dot(r) * .02; if (!best || out + tail > best.score) best = { r, a, out, score: out + tail }; }
  return best; }

export function buildShed({ builder, picture, font, scene }) {
  const b = builder(), W = 'wood2', x = SHED.x, G = new T.Group(); scene.add(G);
  b.box(SHED.w, .06, SHED.d, x, -.005, SHED.z, 'concrete', { c: 0 }).box(2.6, .03, 10, x, -.018, Z1 + 5, 'ground', { c: 0 });
  for (const [cx, w, z] of [[(X0 + x - HALF) / 2, x - HALF - X0, Z1 - .06], [(X1 + x + HALF) / 2, X1 - x - HALF, Z1 - .06], [x, SHED.w, Z0 + .06]]) b.box(w, 2.6, .1, cx, 1.3, z, 'green', { c: 0 }); b.box(SHED.w, .5, .1, x, 2.8, Z1 - .06, 'green', { c: 0 }).box(SHED.w, .5, .1, x, 2.8, Z0 + .06, 'green', { c: 0 }); for (const s of [X0 + .06, X1 - .06]) b.box(.1, 3.05, SHED.d, s, 1.52, SHED.z, 'green', { c: 0 });
  const slat = (cx, z, n) => { for (let i = 0; i < n; i++) b.box(.035, 2.5, .03, cx + (i - (n - 1) / 2) * .4, 1.27, z, 'woodDark', { c: 0 }); }; slat((X0 + x - HALF) / 2, Z1 + .005, 5); slat((X1 + x + HALF) / 2, Z1 + .005, 5); for (const [s, k] of [[X0, -1], [X1, 1]]) for (let i = 0; i < 16; i++) b.box(.03, 2.9, .035, s + k * .005, 1.47, Z0 + .3 + i * .45, 'woodDark', { c: 0 });
  for (const s of [-1, 1]) { b.b.at(x + s * SHED.w / 4, 3.42, SHED.z, { rz: -s * .22 }, q => { q.box(SHED.w / 2 + .35, .07, SHED.d + .5, 0, 0, 0, 'roof', { c: 0 }); for (let i = 0; i < 9; i++) q.box(.05, .05, SHED.d + .5, -1.6 + i * .4, .05, 0, 'iron', { c: 0 }); }); b.box(.12, 2.7, .14, x + s * (HALF + .06), 1.35, Z1 - .02, 'cream', { c: .01 }); } b.box(2 * HALF + .36, .16, .16, x, 2.62, Z1 - .02, 'cream', { c: .01 });
  // gables under the roof
  for (const z of [Z1 - .06, Z0 + .06]) for (let i = 0; i < 7; i++) { const w = SHED.w * (1 - i / 7.2); b.box(w, .115, .1, x, 3.1 + i * .105, z, 'green', { c: 0 }); }
  // inside: a bench along one side, and what's on it
  b.box(.62, .06, 2.4, X1 - .43, .92, Z0 + 1.8, 'wood', { c: .01 }); for (const z of [Z0 + .7, Z0 + 2.9]) b.box(.5, .9, .07, X1 - .43, .45, z, W); b.box(.3, .2, .42, X1 - .45, 1.05, Z0 + 1.1, 'red', { c: .02 }).cyl(.07, .07, .2, X1 - .5, 1.05, Z0 + 1.75, 'blue', 10).cyl(.09, .07, .18, X1 - .4, 1.04, Z0 + 2.3, 'cream', 10).box(.05, 1.2, .9, X1 - .15, 1.9, Z0 + 1.8, W, { c: .01 });
  const cob = [[.3, 1.6, 'steel'], [.0, 1.85, 'iron'], [-.28, 1.7, 'steel']]; for (const [z, y, c] of cob) b.box(.02, .34, .05, X1 - .19, y + .2, Z0 + 1.8 + z, c, { c: .003 });
  hovercraft(b, x, Z0 + 3.05); G.add(b.mesh());
  const put = (m, px, py, pz, ry) => { m.position.set(px, py, pz); m.rotation.y = ry; G.add(m); return m; };
  put(picture(.95, .34, 500, g => { g.fillStyle = '#f0bf4a'; g.fillRect(0, 0, .95, .34); g.fillStyle = '#22303a'; g.textAlign = 'center'; font(g, 800, .12); g.fillText('Private', .475, .15); font(g, 600, .062); g.fillText('This means you, Ewan', .475, .26); }), (X1 + x + HALF) / 2, 1.75, Z1 + .03, 0);
  put(picture(.42, .54, 900, g => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, .42, .54); g.fillStyle = '#22303a'; g.textAlign = 'left'; const f = (w, s) => { g.font = `${w} ${s * 1000}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`; }; f(700, .042); g.fillText('Only needs', .04, .085); g.fillText('three things', .04, .135); f(600, .034); ['1. Fan belt', '2. Patch for the', '    cushion', '3. Spanner. Bring', '    it with you', '    this time'].forEach((t, i) => g.fillText(t, .04, .21 + i * .054)); }), x - 1.6, 1.62, Z0 + .13, 0);
  /* two doors that fold right back against the front */
  const doors = [-1, 1].map(s => { const d = new T.Group(), q = builder(); q.box(HALF - .01, 2.5, .06, -s * HALF / 2, 1.27, 0, 'green', { c: .006 }); for (let i = 0; i < 4; i++) q.box(.035, 2.46, .02, -s * (.2 + i * .32), 1.27, .035, 'woodDark', { c: 0 }); for (const y of [.35, 2.15]) q.box(HALF - .1, .12, .03, -s * HALF / 2, y, .045, 'cream', { c: .004 }); if (s > 0) q.box(.16, .05, .012, -HALF + .09, LOCK.y + .055, .05, 'steel', { c: .003 }); else q.box(.12, .05, .012, HALF - .07, LOCK.y + .055, .05, 'steel', { c: .003 }); d.add(q.mesh()); d.position.set(x + s * HALF, 0, Z1 - .03); scene.add(d); return { d, s }; });
  /* the padlock: a brass body and a hardened shackle, in pieces so it can be cut */
  const lock = new T.Group(); { const q = builder(); q.box(.066, .056, .026, 0, -.028, 0, 'gold', { c: .005 }).cyl(.009, .009, .004, 0, -.032, .0135, 'black', 12, 'z').box(.003, .012, .004, 0, -.04, .0137, 'black', { c: 0 }); for (const s of [-1, 1]) q.b.rod([s * LEG, -.004, 0], [s * LEG, .0295, 0], BAR / 2000, 'steel', { n: 10 }); lock.add(q.mesh()); lock.position.copy(LOCK); }
  const bow = new T.Group(); { const q = builder(), n = 10; for (const s of [-1, 1]) q.b.rod([s * LEG, .0345, 0], [s * LEG, .046, 0], BAR / 2000, 'steel', { n: 10 }); for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = (i + 1) / n * Math.PI; q.b.rod([Math.cos(a) * LEG, .046 + Math.sin(a) * LEG, 0], [Math.cos(c) * LEG, .046 + Math.sin(c) * LEG, 0], BAR / 2000, 'steel', { n: 10 }); } bow.add(q.mesh()); bow.position.copy(LOCK); }
  /* what is left of each leg where the disc goes through: it gets thinner from the front */
  const legs = [-1, 1].map(s => { const q = builder(); q.b.rod([0, -.0028, 0], [0, .0028, 0], BAR / 2000, 'steel', { n: 10 }); const m = q.mesh(); m.position.set(LOCK.x + s * LEG, CUT_Y, LOCK.z); scene.add(m); return m; });
  const dent = (() => { const q = builder(); q.cyl(.0036, .0036, .002, 0, 0, 0, 'black', 12, 'z'); const m = q.mesh(); m.visible = false; m.position.set(LOCK.x, LOCK.y - .014, LOCK.z + .0135); scene.add(m); return m; })(); scene.add(lock, bow);
  const bit = (() => { const q = builder(); q.cyl(.0032, .0032, .05, 0, 0, 0, 'steel', 8, 'z').box(.0075, .0012, .044, 0, 0, 0, 'iron', { c: 0 }); const m = q.mesh(); m.visible = false; scene.add(m); return m; })();
  /* sparks */
  const N = 90, sg = new T.BufferGeometry(), sp = new Float32Array(N * 6), sparks = new T.LineSegments(sg, new T.LineBasicMaterial({ color: '#ffd27a' })), S = Array.from({ length: N }, () => ({ p: V(0, -9, 0), v: V(), t: 9 })); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sparks.frustumCulled = false; scene.add(sparks); let sn = 0, st = 0;
  const M = new T.Matrix4(), Q1 = new T.Quaternion();
  const D = { open: false, off: false, on: false, push: 20, dial: 1, rpm: 0, leg: 0, legs, doors, k: 0, fell: 0, load: 0, grind: 0, eye: 0, seen: 0, X0, X1, Z0, Z1,
    near: p => !D.off && Math.abs(p.x - LOCK.x) < .85 && p.z > Z1 + .1 && p.z < Z1 + 1.5, byDoor: p => Math.abs(p.x - x) < 2 && p.z > Z1 - .2 && p.z < Z1 + 1.7, inside: p => p.x > X0 && p.x < X1 && p.z > Z0 && p.z < Z1, byCraft: p => D.inside(p) && p.z < Z0 + 5.9,
    /* put a tool to the lock. Returns where the tool goes, in the hall's space. s: metres per mm */
    pose(spec, depth) { if (spec.drill) { const y = LOCK.y - .014, z = LOCK.z + .013 - depth * .026; M.makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)); Q1.setFromRotationMatrix(M); bit.position.set(LOCK.x, y, z + .025); return { q: Q1, p: V(LOCK.x, y, z + .15) }; }
      const { r, a } = spec.side, s = a.clone().cross(r), R = spec.d / 2000; M.makeBasis(r, a, r.clone().cross(a)); const inv = M.clone().transpose(), W_ = new T.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)); Q1.setFromRotationMatrix(W_.multiply(inv)); const c = spec.centre.clone().multiplyScalar(.001).applyQuaternion(Q1), t = V(legs[D.leg].position.x, CUT_Y, LOCK.z + BAR / 2000 + R - depth * BAR / 1000); return { q: Q1, p: t.sub(c) }; },
    spark(p, v, n) { for (let i = 0; i < n; i++) { const q = S[sn]; sn = (sn + 1) % N; q.t = 0; q.p.copy(p); q.v.set(v * (.7 + Math.random() * .5) + (Math.random() - .5), Math.random() * 1.6 - .5, .5 + Math.random() * 1.8); } },
    /* one step of whatever is being held to it. Returns something that happened, or nothing */
    work(dt, spec) {
      if (spec.drill) { D.rpm += ((D.on ? 1400 * D.dial : 0) - D.rpm) * Math.min(1, dt * 7); D.load = D.on && D.rpm > 200 && !spec.blunt ? 1 : 0; if (!D.load) return null; if ((st -= dt) < 0) { st = .09; D.spark(V(LOCK.x, LOCK.y - .014, LOCK.z + .016), 0, 1); } return { bite: dt / 22 * Math.min(1, D.push / 60) * D.dial }; }
      const u = USES[spec.use], o = { motor: spec.motor, gear: spec.gear, d: spec.d, kerf: Math.max(1, spec.t), inertia: discInertia(spec.d, spec.t) + 4e-5, push: spec.reach && !spec.gone ? D.push : 0, dial: D.dial, on: D.on && !spec.gone, disc: u }; let s = { rpm: D.rpm, deep: 0 }; const n = Math.max(1, Math.ceil(dt / .001)); for (let i = 0; i < n; i++) s = run(s, o, dt / n); D.rpm = s.rpm; D.load = D.on && o.push && s.rpm > 1 ? clamp(s.power / 500, .15, 1) : 0;
      if (s.burst && D.on) return { burst: s.v }; if (!D.on) return null; if (!spec.reach) return { short: true }; if (s.bogged && D.grind > .4) return { bogged: true };
      D.grind += dt; if (u.teeth && D.load && (D.teeth = (D.teeth || 0) + dt) > u.teeth) { D.teeth = 0; return { teeth: true }; }
      if (D.load && spec.use === 'disc') { st -= dt; if (st < 0) { st = .012; const l = legs[D.leg].position; D.spark(V(l.x, CUT_Y, l.z + .004), 3.2 * D.load + 1, 1 + Math.round(D.load * 3)); } }
      return { deep: s.deep }; },
    thin(i, f) { const m = legs[i]; m.visible = f < 1; m.scale.z = Math.max(.02, 1 - f); m.position.z = LOCK.z - f * BAR / 2000; },
    drilled(f) { dent.visible = f > 0 && !D.off; dent.scale.setScalar(.6 + f * .5); }, bit,
    unlock(now) { if (D.off) return; D.off = true; D.fell = now ? 9 : .001; legs.forEach(m => { m.visible = false; }); dent.visible = false; if (now) lock.visible = bow.visible = false; },
    swing(now) { if (D.open || !D.off) return; D.open = true; DOOR.splice(2, 2, 1e6, 1e6 + 1); if (now) D.k = 1; },
    update(dt, me) { if (D.open) { DOOR.col?.setEnabled(false); if (D.k > .9 && me) for (const l of LEAF) if (l[2] > 1e5 && !(me.x > l[0] - .3 && me.x < l[1] + .3 && Math.abs(me.z - Z1 - .15) < .5)) l.splice(2, 2, Z1, Z1 + .34); } D.k = clamp(D.k + (D.open ? dt * .8 : 0), 0, 1); const e = D.k * D.k * (3 - 2 * D.k); for (const { d, s } of doors) d.rotation.y = s * 2.9 * e;
      if (D.fell && D.fell < 9) { D.fell += dt; const t = D.fell; lock.position.set(LOCK.x + t * .12, Math.max(.03, LOCK.y - 4.9 * t * t), LOCK.z + t * .3); lock.rotation.set(t * 5, 0, t * 4); bow.position.set(LOCK.x - t * .1, Math.max(.012, LOCK.y - 4.9 * t * t), LOCK.z + t * .22); bow.rotation.set(-t * 4, 0, t * 6); if (t > .46) { D.fell = 9; lock.rotation.set(-Math.PI / 2, 0, .4); lock.position.y = .014; bow.rotation.set(-Math.PI / 2, 0, 1); return 'fell'; } }
      let k = 0; for (const q of S) { q.t += dt; if (q.t < .45) { q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .01) { q.p.y = .01; q.v.y *= -.3; } sp.set([q.p.x, q.p.y, q.p.z, q.p.x - q.v.x * .018, q.p.y - q.v.y * .018, q.p.z - q.v.z * .018], k); } else sp.fill(-9, k, k + 6); k += 6; } sg.attributes.position.needsUpdate = true; return null; } };
  return D;
}
/* the founder's machine: a ply hull on a rubber cushion, with a fan in a ring at the back. Its front is towards the door */
function hovercraft(b, x, z) {
  for (const s of [-1, 1]) b.box(.3, .3, 3.6, x + s * .85, .17, z, 'black', { c: .1 }); b.box(1.7, .3, .3, x, .17, z + 1.72, 'black', { c: .1 }).box(1.7, .3, .3, x, .17, z - 1.72, 'black', { c: .1 }).box(.34, .02, .5, x + .98, .035, z + .7, 'black', { c: 0 });
  b.box(1.9, .1, 3.7, x, .37, z, 'wood', { c: .03 }).box(1.7, .26, 1.5, x, .54, z + 1.0, 'red', { c: .08 }).box(1.7, .2, .5, x, .51, z - .2, 'red', { c: .04 }).box(.62, .1, .55, x, .63, z - .1, 'woodDark', { c: .03 }).box(.62, .5, .1, x, .88, z - .42, 'woodDark', { c: .03 }).box(1.1, .32, .03, x, .84, z + .52, 'glass', { c: .01 }).box(.05, .3, .05, x, .75, z + .32, 'steel').box(.34, .04, .05, x, .9, z + .32, 'black');
  b.box(.5, .36, .42, x, .62, z - .78, 'iron', { c: .02 }).cyl(.11, .11, .05, x + .29, .66, z - .78, 'steel', 14, 'x'); const cy = 1.22, cz = z - 1.35, n = 20, R = .66; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; for (const dz of [-.12, 0, .12]) b.b.rod([x + Math.cos(a) * R, cy + Math.sin(a) * R, cz + dz], [x + Math.cos(c) * R, cy + Math.sin(c) * R, cz + dz], .045, 'cream', { n: 5 }); }
  for (const s of [-1, 1]) b.box(.05, .5, .05, x + s * .5, .56, cz, 'iron'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; b.b.rod([x, cy, cz], [x + Math.cos(a) * (R - .08), cy + Math.sin(a) * (R - .08), cz], .035, 'yellow', { n: 4 }); } b.cyl(.08, .08, .1, x, cy, cz, 'steel', 12, 'z').box(1.24, .04, .04, x, cy, cz + .1, 'iron'); for (const s of [-1, 1]) b.box(.03, .8, .4, x + s * .25, cy, cz - .4, 'red', { c: .006 });
}
