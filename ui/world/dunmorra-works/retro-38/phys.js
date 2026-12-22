/* Loose things in the hall, and the belts that carry them. Rapier does the physics; this file only sets it up.
   Metres, kilograms, seconds. If it can't load, the hall still runs, with the line moving in its old tidy way. */
import * as T from 'three';
const URL_ = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.3/rapier.mjs', STEP = 1 / 60, MU = .9;

export async function physics() {
  const R = await import(URL_), log = console.warn; console.warn = () => {}; try { await R.init(); } finally { console.warn = log; } // it warns about its own start-up call
  const W = new R.World({ x: 0, y: -9.81, z: 0 }), items = new Set(), movers = [], belts = [], v3 = new T.Vector3(), q4 = new T.Quaternion(); W.timestep = STEP; let left = 0;
  const box = (x0, x1, y0, y1, z0, z1, mu = .6) => W.createCollider(R.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(mu));
  /* a belt is a solid slab that drags along whatever rests on it. Speed is in m/s along x */
  function belt(x0, x1, top, z0, z1) { const b = { x0, x1, top, z0, z1, v: 0, col: box(x0, x1, top - .14, top, z0, z1, .2) }; belts.push(b); return b; }
  /* shape: { box: [w, h, d] } | { ball: r } | { hull: Float32Array of points }. The mesh follows the body */
  function loose(g, shape, { mass = 1, kind = 'thing', v, spin } = {}) {
    const p = g.position, q = g.quaternion, b = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinearDamping(.05).setAngularDamping(shape.ball ? .5 : .25).setCcdEnabled(mass < 4));
    const d = (shape.hull && R.ColliderDesc.convexHull(shape.hull)) || (shape.ball ? R.ColliderDesc.ball(shape.ball) : R.ColliderDesc.cuboid(...(shape.box || [.1, .1, .1]).map(k => k / 2))); W.createCollider(d.setMass(mass).setFriction(.55).setRestitution(shape.ball ? .65 : .12), b);
    if (v) b.setLinvel(v, true); if (spin) b.setAngvel(spin, true); const it = { g, b, kind, mass, shape, size: sizeOf(shape), born: performance.now() }; items.add(it); return it; }
  /* the box round a shape, in metres */
  const sizeOf = s => { if (s.box) return s.box; if (s.ball) return [s.ball * 2, s.ball * 2, s.ball * 2]; const m = [0, 0, 0]; if (s.hull) for (let i = 0; i < s.hull.length; i++) m[i % 3] = Math.max(m[i % 3], Math.abs(s.hull[i]) * 2); return m; };
  /* the height of whatever is under a point, looking down from y */
  const topAt = (x, y, z, m) => { const h = W.castRay(new R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), y + .5, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, m.b); return h ? y - h.timeOfImpact : 0; };
  /* would a box here be inside something? For what you carry */
  const hits = (p, r, s, m) => !!W.intersectionWithShape(p, r, new R.Cuboid(s[0] * .45, s[1] * .45, s[2] * .45), R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, m.b);
  /* hold something still while someone sits on it */
  const pin = (it, on) => it.b.setBodyType(on ? R.RigidBodyType.Fixed : R.RigidBodyType.Dynamic, true);
  function remove(it) { if (items.delete(it)) W.removeRigidBody(it.b); return it.g; }
  /* something for two people doesn't shift because somebody walked into it. Once it has come to rest it stays, and leaning on it gets you a centimetre */
  const HEAVY = 25, settled = it => { if (it.mass < HEAVY || !it.shape.box || it.set) return; const p = it.b.translation(), v = it.b.linvel(), r = it.b.rotation(); if (Math.hypot(v.x, v.y, v.z) > .05 || Math.min(Math.abs(p.y - it.size[1] / 2), Math.abs(p.y - it.size[1] / 2 - (it.g.userData.up || 0))) > .04 || 1 - 2 * (r.x * r.x + r.z * r.z) < .995) return void (it.rest = 0); if ((it.rest = (it.rest || 0) + STEP) < .3) return; it.set = true; it.crept = 0; it.b.setBodyType(R.RigidBodyType.Fixed, true); };
  const creep = (it, x, z, far = .012) => { const L = Math.hypot(x, z) || 1, p = it.b.translation(); if (it.crept > .05) return false; it.crept += far; it.b.setTranslation({ x: p.x + x / L * far, y: p.y, z: p.z + z / L * far }, true); it.g.position.set(p.x + x / L * far, p.y, p.z + z / L * far); return true; };
  let idle = 0, lean = null, leant = 0; const leaning = d => { leant = 0; if (Math.hypot(d.x, d.z) < 1e-4) return; for (let i = 0; i < feet.numComputedCollisions(); i++) { const c = feet.computedCollision(i), b = c.collider?.parent(); if (!b) continue; for (const it of items) if (it.set && it.b.handle === b.handle && Math.abs(c.normal1.y) < .5) { if (lean !== it) { lean = it; if (creep(it, d.x, d.z)) out.onLean?.(it); } leant = 1; return; } } };
  /* people push things but are never pushed */
  function mover(at, r = .25) { const b = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, .85, at.z)); const col = W.createCollider(R.ColliderDesc.capsule(.56, r).setFriction(.3), b), m = { at, b, col }; movers.push(m); return m; }
  /* you, one step at a time: how far you really get, and whether there is something under your feet. You slide along what is solid and shove what is loose */
  const feet = W.createCharacterController(.02); feet.enableAutostep(.2, .15, false); feet.setApplyImpulsesToDynamicBodies(true); feet.setCharacterMass(75); feet.setMaxSlopeClimbAngle(.8);
  function move(m, d) { m.b.setTranslation({ x: m.at.x, y: m.at.y + .83, z: m.at.z }, true); W.propagateModifiedBodyPositionsToColliders(); feet.computeColliderMovement(m.col, d, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, c => c.parent()?.handle !== m.b.handle); const o = feet.computedMovement(); leaning(d); return { x: o.x, y: o.y, z: o.z, down: feet.computedGrounded() }; }
  /* is there really something under your soles, not just an edge against your shins? */
  const under = (m, r = .1) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([x, z]) => W.castRay(new R.Ray({ x: m.at.x + x, y: m.at.y + .2, z: m.at.z + z }, { x: 0, y: -1, z: 0 }), .3, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, m.b));
  /* how far above your feet the top of whatever is in front of you is, if you could climb it */
  const ledge = (m, d) => { const h = W.castRay(new R.Ray({ x: m.at.x + d.x * .42, y: m.at.y + .62, z: m.at.z + d.z * .42 }, { x: 0, y: -1, z: 0 }), .62, false, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, m.b); return h && h.timeOfImpact > .001 ? .62 - h.timeOfImpact : null; };
  /* which way an edge pushes you off */
  const off = () => { let x = 0, z = 0; for (let i = 0; i < feet.numComputedCollisions(); i++) { const n = feet.computedCollision(i).normal1; x += n.x; z += n.z; } const L = Math.hypot(x, z); return L > .05 ? { x: x / L, z: z / L } : null; };
  /* a moving part of a machine */
  function part(w, h, d) { const b = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -5, 0)); W.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2), b); return o => { b.setNextKinematicTranslation(o.position); b.setNextKinematicRotation(o.quaternion); }; }
  /* a slab that can be switched in and out, such as the stop at the robot */
  function gate(...a) { const c = box(...a); c.setEnabled(false); return { set on(v) { if (c.isEnabled() !== v) { c.setEnabled(v); wake(); } }, move(x, y, z) { c.setTranslation({ x, y, z }); } }; }
  const wake = () => { for (const it of items) it.b.wakeUp(); };
  /* everything within reach in front of the foot goes. Light things fly, heavy ones tip */
  function kick(at, dir, y0 = 0) { let n = 0; for (const it of items) { const p = it.b.translation(), x = p.x - at.x, z = p.z - at.z, L = Math.hypot(x, z); if (L > 1.05 || p.y - y0 > 1.1 || (L > .3 && (x * dir.x + z * dir.z) / L < .45)) continue; if (it.set) { creep(it, dir.x, dir.z); out.onToe?.(it); n++; continue; } const v = Math.min(9.5, 62 / (5 + it.mass + it.mass * it.mass * .16)), J = it.mass * v; it.b.applyImpulseAtPoint({ x: dir.x * J, y: J * (it.mass < 6 ? .55 : .12), z: dir.z * J }, { x: p.x - dir.x * .1, y: p.y + (it.mass < 6 ? -.03 : .12), z: p.z - dir.z * .1 }, true); it.kicked = 1; it.flown = 1.5; n++; } return n; }
  /* how far along the way from a to b something solid is, from 0 to 1. Null if nothing is */
  const blocked = (a, b, m) => { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, h = W.castRay(new R.Ray(a, d), 1, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, m?.b); return h ? h.timeOfImpact : null; };
  const near = (at, r, y0 = 0) => { for (const it of items) { const p = it.b.translation(); if (Math.hypot(p.x - at.x, p.z - at.z) < r && p.y - y0 < 1.1 && p.y - y0 > -.2) return it; } return null; };
  function step(dt) {
    left = Math.min(left + dt, STEP * 4); while (left >= STEP) { left -= STEP;
      for (const m of movers) { const t = { x: m.at.x, y: (m.at.y || 0) + .83, z: m.at.z }, p = m.b.translation(); if (Math.hypot(t.x - p.x, t.z - p.z, t.y - p.y) > .4) { m.b.setTranslation(t, true); m.b.setNextKinematicTranslation(t); } else m.b.setNextKinematicTranslation(t); }
      for (const b of belts) if (b.v || b.was) { W.contactPairsWith(b.col, c => { const k = c.parent(); if (!k?.isDynamic()) return; const v = k.linvel(), d = b.v - v.x, a = MU * 9.81 * STEP; k.setLinvel({ x: v.x + Math.max(-a, Math.min(a, d)), y: v.y, z: v.z * .9 }, true); }); }
      if (lean && (idle = leant ? 0 : idle + STEP) > .5) lean = null; leant = 0; for (const it of items) if (it.mass >= HEAVY) settled(it); W.step(); }
    for (const it of items) { if (it.b.isSleeping() && it.still) continue; it.still = it.b.isSleeping(); const p = it.b.translation(), r = it.b.rotation(); it.g.position.copy(v3.set(p.x, p.y, p.z)); it.g.quaternion.copy(q4.set(r.x, r.y, r.z, r.w)); }
  }
  const out = { hits, blocked, topAt, pin, move, under, ledge, off, part, box, belt, loose, remove, mover, gate, kick, near, step, wake, items, belts, world: W }; return out;
}
/* the outside points of a shape, enough for a snug convex wrap. g is the group, its own scale included */
export function hullOf(g, n = 90) {
  g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), m = new T.Matrix4(), s = g.getWorldScale(new T.Vector3()).x, p = new T.Vector3(), dirs = [], best = [], pts = [];
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); best.push([-1e9]); }
  g.traverse(o => { if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position, by = Math.max(1, Math.floor(a.count / 6000)); for (let i = 0; i < a.count; i += by) { p.fromBufferAttribute(a, i).applyMatrix4(m); for (let k = 0; k < n; k++) { const d = dirs[k], q = p.x * d[0] + p.y * d[1] + p.z * d[2]; if (q > best[k][0]) best[k] = [q, p.x * s, p.y * s, p.z * s]; } } });
  for (const b of best) if (b.length > 1) pts.push(b[1], b[2], b[3]); return new Float32Array(pts);
}
