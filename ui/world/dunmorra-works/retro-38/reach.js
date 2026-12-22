/* Can the worker's arm get there? The body stands at the bench, leans, and bends each arm as two rigid links.
   World frame in metres. The hall draws the worker with the same numbers, so what is tested is what you see. */
import * as T from 'three';
import { bvh, toolMatrix, STEP } from './checks.js';
/* every body is different: standing height scales the limbs, and a wheelchair user works from a seat 0.5 m up, closer in */
export function bodyOf({ height = 178, seat = 'walk' } = {}) { const k = height / 178, sit = seat === 'chair'; return { k, sit, hip: sit ? .56 : DIM.hip * k, spine: DIM.spine * k, sh: DIM.sh * k, ua: DIM.ua * k, fa: DIM.fa * k, th: DIM.th * k, shn: DIM.shn * k, z: sit ? -.6 : -.68, near: .36 * k, low: sit ? .62 : k + Math.max(0, k - 1) * 4.5 }; } // the taller you are, the further you bend to a fixed bench
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const DIM = { hip: .93, spine: .48, sh: .2, ua: .29, fa: .26, th: .42, shn: .4 }, BENCH = .92, FACE = V(0, 0, 1), RIGHT = V(-1, 0, 0); let B = null; // the body being tested

export function ik(a, t, l1, l2, pole) { // two rigid links; returns the middle joint and moves t inside reach
  const d = V().subVectors(t, a), L = clamp(d.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .002); d.normalize(); t.copy(a).addScaledVector(d, L);
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return a.clone().addScaledVector(d, c).addScaledVector(p, h);
}
/* the drill on the bench: turn is in degrees clockwise, seen from above */
export const drillSpot = (bottom, turn) => ({ p: V(0, BENCH - bottom / 1000, -.14), q: new T.Quaternion().setFromAxisAngle(UP, Math.PI - turn * Math.PI / 180) });
export const spotMatrix = (bottom, turn) => { const s = drillSpot(bottom, turn); return new T.Matrix4().compose(s.p, s.q, V(.001, .001, .001)); };
export function gripOf(tool, m) { // where the hand goes, for a tool with world matrix m
  const g = tool.grip, lever = tool.kind === 'lever'; if (tool.pinch) return { p: g.p.clone().add(V(0, 17, 0)).applyMatrix4(m), axis: V(g.p.x, 0, g.p.z).transformDirection(m), palm: V(0, -1, 0).transformDirection(m) }; // fingertips, from the free side
  return { p: g.p.clone().applyMatrix4(m), axis: (lever ? V(g.p.x, 0, g.p.z) : V(0, 1, 0)).transformDirection(m), palm: lever ? V(0, -1, .2) : V(.5, 0, -1) };
}
export const leanFor = l => clamp(1.5 * Math.max(0, ...l.map(p => Math.max(p.z - B.z - B.near, (B.low - p.y) * .5))), 0, .6);
export function shoulder(sx, lean) { const up = V(0, Math.cos(lean), Math.sin(lean)); return V(0, B.hip - lean * .05, B.z - lean * .12).addScaledVector(up, B.spine).addScaledVector(RIGHT, -sx * B.sh); }
export function wristAt(sh, g) { // the hand points away from the shoulder and closes round the grip axis
  const d = V().subVectors(g.p, sh).normalize(), ax = g.axis.clone().addScaledVector(d, -g.axis.dot(d)); if (ax.lengthSq() < .05) ax.copy(RIGHT).addScaledVector(d, -RIGHT.dot(d)); ax.normalize();
  if (V().crossVectors(ax, d).dot(g.palm) < 0) ax.negate(); return g.p.clone().addScaledVector(d, -.068).addScaledVector(V().crossVectors(ax, d), -.022);
}
export const natural = sx => V(0, -1, 0).addScaledVector(RIGHT, -sx * .45).addScaledVector(FACE, -.35);
const segDist = (a, b, c, d) => { const s = new T.Line3(a, b), t = new T.Line3(c, d); let m = 1e9; const p = V(), q = V(); for (let i = 0; i <= 8; i++) { s.at(i / 8, p); t.closestPointToPoint(p, true, q); m = Math.min(m, p.distanceTo(q)); } return m; };
const SWIVEL = [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 120];

/* limb radii in mm, a little under the drawn size so that a light brush is allowed */
function limbHit(a, b, r0, r1, n, inv, obstacles, skip) {
  const p = V(), q = V(), box = V(); for (let i = 0; i <= n; i++) {
    const k = i / n, r = r0 + (r1 - r0) * k; p.lerpVectors(a, b, k); if (p.y - r / 1000 < BENCH && p.z > -.4 && Math.abs(p.x) < .95) return 'bench'; q.copy(p).applyMatrix4(inv);
    for (const o of obstacles) { if (!o.geo.boundingBox) o.geo.computeBoundingBox(); if (o.geo.boundingBox.clampPoint(q, box).distanceTo(q) < r && bvh(o.geo).closestPointToPoint(q, {}, 0, r)) return o.name; }
    if (skip && p.distanceTo(skip.p) > .085) { const z = p.clone().applyMatrix4(skip.inv); if (bvh(skip.geo).closestPointToPoint(z, {}, 0, r - 4)) return 'tool'; }
  } return null;
}
/* bend the arm so nothing is hit, trying the easiest elbow position first */
function bend(sx, g, lean, inv, obstacles, prev, tool) {
  const sh = shoulder(sx, lean), wr = wristAt(sh, g), L = wr.distanceTo(sh); if (L > B.ua + B.fa) return { hit: 'reach' };
  const ax = V().subVectors(wr, sh).normalize(), chest = V(0, 0, B.z + lean * .2); let first = null;
  for (const s of prev === undefined ? SWIVEL : [...SWIVEL].sort((a, b) => Math.abs(a - prev) + Math.abs(a) * .5 - Math.abs(b - prev) - Math.abs(b) * .5)) {
    const pole = natural(sx).applyAxisAngle(ax, s * Math.PI / 180), el = ik(sh, wr.clone(), B.ua, B.fa, pole);
    let hit = Math.hypot(el.x - chest.x, el.z - chest.z) < .15 ? 'body' : null; hit = hit || limbHit(el, wr, 42, sx > 0 ? 20 : 27, 7, inv, obstacles, tool) || limbHit(sh, el, 46, 44, 3, inv, obstacles);
    if (!hit) return { hit: null, pole, s, el, wr }; if (!first || s === 0) first = hit;
  } return { hit: first === 'body' ? 'reach' : first };
}
/* fills sweep[i].arm (what the arm hits, or 'reach'), .pole (how to hold the elbow) and .left (can the other hand stay on) */
export function armSweep({ tool, obstacles, screwPos, bottom, turn, sweep, surface, height = 0, body }) {
  B = body || bodyOf();
  obstacles = obstacles.filter(o => o.name !== 'bench'); // limbs have their own bench test
  const M = spotMatrix(bottom, turn), inv = M.clone().invert(), grab = Math.min(50, height * .6), y = BENCH + (surface ? Math.max(.045, grab / 1000) : .05), mid = V(surface ? 0 : 5, surface ? bottom + grab : 0, 0).applyMatrix4(M);
  // places the other hand could steady the battery pack, going round from the worker's side to their left
  const cand = [35, 60, 85, 10, 110].map(a => { const u = V(Math.sin(a * Math.PI / 180), 0, -Math.cos(a * Math.PI / 180)), l = u.clone().transformDirection(inv), edge = surface ? surface(V(0, bottom + grab, 0), l) : 0, r = surface ? (edge ?? 1e6) / 1000 + .018 : Math.min(61 / Math.max(1e-6, Math.abs(l.x)), 37 / Math.max(1e-6, Math.abs(l.z))) / 1000 + .018, g = { p: mid.clone().addScaledVector(u, r).setY(y), axis: V(-u.z, 0, u.x), palm: u.clone().negate() }; return { g, b: bend(1, g, leanFor([g.p]), inv, obstacles), n: 0, bad: [] }; }).filter(c => !c.b.hit);
  let prev; sweep.forEach((s, i) => {
    s.arm = null; s.left = false; s.pole = null; if (s.tool) return; const m = M.clone().multiply(toolMatrix(screwPos, i * STEP)), g = gripOf(tool, m), t = { p: g.p, geo: tool.geo, inv: m.clone().invert() };
    const lean = leanFor([g.p, ...(cand[0] ? [cand[0].g.p] : [])]), r = bend(-1, g, lean, inv, obstacles, prev, t); s.arm = r.hit; if (r.hit) return; s.pole = r.pole; prev = r.s; s.left = true;
    const root = V().applyMatrix4(m), tip = g.p.clone().addScaledVector(g.axis, tool.kind === 'lever' ? .04 : tool.grip.len / 2000);
    for (const c of cand) { c.bad[i] = segDist(r.el, r.wr, c.b.el, c.g.p) < .08 || segDist(r.wr, g.p, c.b.el, c.g.p) < .085 || segDist(root, tip, c.b.el, c.g.p) < .05; if (c.bad[i]) c.n++; }
  });
  cand.sort((a, b) => a.n - b.n); const c = cand[0]; sweep.forEach((s, i) => { if (s.left) s.left = !!c && !c.bad[i]; });
  return c ? { ...c.g, pole: c.b.pole } : null;
}
