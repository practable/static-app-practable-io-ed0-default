/* Engineering checks. Pure functions: no drawing, no page, no clock. Units are mm, N, MPa, g.
   Tool frame: origin on the seat face of the screw, +Y points away from the screw, the lever lies in the XZ plane.
   They run on the exact triangles of the tool and product, whatever the hall is drawn like. */
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { holdTorque } from './grip.js';

export const SCREW = { name: 'M5 flange screw', af: 8, y0: 1, y1: 6 };   // hex sits between y0 and y1
export const HEADS = { hex: { name: 'Hex', long: 'plain 8 mm hex head', hex: 1, cross: 0 }, cross: { name: 'Cross', long: 'round head with a PH2 cross', hex: 0, cross: 1 }, pozi: { name: 'Pozi', long: 'round head with a PZ2 cross', hex: 0, cross: 1, pozi: 1 }, both: { name: 'Hex and cross', long: '8 mm hex head with a PH2 cross', hex: 1, cross: 1 } };
export const SNUG = .06; // a tool drawn at exactly 8 mm still counts as an 8 mm tool
export const PULL_N = 150;        // steady one-hand pull at a spanner (teaching value)
export const PINCH_N = 60;        // the same with fingertips only
export const GRIP_N = 200, MU = .5, PALM = 85; // twisting a round handle: friction x grip force x diameter
export const STEP = 5;            // swing is sampled every 5 degrees
export const MATERIALS = {
  cv: { name: 'Chrome vanadium steel', rho: 7.85, yield: 800 },
  mild: { name: 'Mild steel', rho: 7.85, yield: 250 },
  alu: { name: 'Aluminium 6061-T6', rho: 2.7, yield: 276 },
  pla: { name: 'PLA, 3D printed', rho: 1.24, yield: 45 },
  nylon: { name: 'Nylon', rho: 1.14, yield: 60 },
};
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const bvh = g => g.boundsTree || (g.boundsTree = new MeshBVH(g));

/* tool frame -> product frame, with the tool turned by deg and lifted off the screw by lift */
export function toolMatrix(screwPos, deg, lift = 0) {
  return new T.Matrix4().makeTranslation(screwPos.x, screwPos.y, screwPos.z)
    .multiply(screwPos.q ? new T.Matrix4().makeRotationFromQuaternion(screwPos.q) : new T.Matrix4().makeRotationX(Math.PI)) // which way the head faces; down unless told otherwise
    .multiply(new T.Matrix4().makeRotationY(deg * Math.PI / 180))
    .multiply(new T.Matrix4().makeTranslation(0, lift, 0));
}
export function firstHit(obstacles, geo, m) {
  bvh(geo);
  for (const o of obstacles) if (bvh(o.geo).intersectsGeometry(geo, m)) return o.name;
  return null;
}

/* ---- mesh facts ---- */
export function meshFacts(geo) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, at = i => ix ? ix.getX(i) : i;
  const a = V(), b = V(), c = V(), cr = V(), com = V(); let vol = 0; const edges = new Map();
  const key = v => Math.round(v.x * 200) + ',' + Math.round(v.y * 200) + ',' + Math.round(v.z * 200);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)); c.fromBufferAttribute(p, at(i + 2));
    const v = a.dot(cr.crossVectors(b, c)) / 6; vol += v;
    com.addScaledVector(a, v / 4).addScaledVector(b, v / 4).addScaledVector(c, v / 4);
    const k = [key(a), key(b), key(c)]; if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
    for (let e = 0; e < 3; e++) { const s = k[e], t = k[(e + 1) % 3], f = s < t; const id = f ? s + '|' + t : t + '|' + s; edges.set(id, (edges.get(id) || 0) + (f ? 1 : -1)); }
  }
  let open = 0; for (const v of edges.values()) if (v) open++;
  geo.computeBoundingBox();
  return { volume: vol, com: vol ? com.divideScalar(vol) : com, open, tris: n / 3, size: geo.boundingBox.getSize(V()) };
}

/* ---- does it fit the hex? Rays from the screw axis measure the opening ---- */
const hexUnit = a => { a = ((a % 60) + 60) % 60; return 1 / Math.cos((a - 30) * Math.PI / 180); }; // boundary of a hexagon with inradius 1
export function measureJaw(geo) {
  const t = bvh(geo), y = (SCREW.y0 + SCREW.y1) / 2, r = [], ray = new T.Ray(V(0, y, 0), V()); let back = 0, hits = 0;
  for (let a = 0; a < 360; a++) {
    ray.direction.set(Math.cos(a * Math.PI / 180), 0, Math.sin(a * Math.PI / 180));
    const h = t.raycastFirst(ray, T.DoubleSide); r.push(h ? h.distance : Infinity);
    if (h) { hits++; if (h.face.normal.dot(ray.direction) > 0) back++; }
  }
  if (hits && back > hits / 2) return { type: 'bit', width: 2 * Math.max(...r.filter(isFinite)) };
  if (hits < 90) return { type: 'none' };
  let worst = Infinity; const fit = []; for (let phi = 0; phi < 60; phi++) { let m = Infinity; for (let a = 0; a < 360; a++) m = Math.min(m, r[a] / hexUnit(a - phi)); fit.push(m); worst = Math.min(worst, m); }
  const best = Math.max(...fit), top = fit.map((m, i) => m > best - .004 ? i : -1).filter(i => i >= 0), phase = top.length > 40 ? 0 : top.reduce((p, i) => Math.abs(fit[i] - best) < Math.abs(fit[p] - best) ? i : p, top[0]);
  return { type: 'jaw', af: 2 * best, grips: 2 * worst < SCREW.af * .985, gap: r, phase, step: fit[(phase + 30) % 60] > best * .985 ? 30 : 60 };
}

/* how far to slide a tool along the screw so that it rests on the head, wherever its author put the origin.
   A socket or ring stops on the flange, or on the screw top if its hole is shallow. A tip stops at the bottom of the recess. */
export function restOffset(geo) {
  const p = geo.attributes.position, low = r => { let m = Infinity; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < r) m = Math.min(m, p.getY(i)); return m; };
  let y = low(5.6); if (!isFinite(y)) y = low(14); if (!isFinite(y)) return 0; const FLANGE = 1.15;
  const t = bvh(geo), side = [0, 1, 2, 3, 4, 5].map(a => t.raycastFirst(new T.Ray(V(0, y + 1.5, 0), V(Math.cos(a), 0, Math.sin(a))), T.DoubleSide)).filter(Boolean);
  if (side.filter(h => h.face.normal.x * h.point.x + h.face.normal.z * h.point.z > 0).length > side.length / 2) return 3.4 - y; // solid on the axis: a driver tip
  const roof = t.raycastFirst(new T.Ray(V(0, y + .01, 0), V(0, 1, 0)), T.DoubleSide), deep = roof ? roof.point.y - y : Infinity; return Math.max(FLANGE, SCREW.y1 + .05 - deep) - y;
}

/* ---- second moments of the cut face, from the oriented cut edges (Green's theorem) ---- */
export function section(geo, n, u, v, s) {
  const p = geo.attributes.position, ix = geo.index, cnt = ix ? ix.count : p.count, at = i => ix ? ix.getX(i) : i;
  const q = [V(), V(), V()], cr = V(), e1 = V(), e2 = V(); let A = 0, Su = 0, Sv = 0, Iuu = 0, Ivv = 0; const seg = [];
  for (let i = 0; i < cnt; i += 3) {
    let mn = Infinity, mx = -Infinity; const d = [];
    for (let k = 0; k < 3; k++) { q[k].fromBufferAttribute(p, at(i + k)); d[k] = q[k].dot(n) - s; mn = Math.min(mn, d[k]); mx = Math.max(mx, d[k]); }
    if (mn >= 0 || mx < 0) continue;
    const pt = []; for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; if ((d[k] < 0) !== (d[j] < 0)) pt.push(q[k].clone().lerp(q[j], d[k] / (d[k] - d[j]))); }
    if (pt.length < 2) continue;
    cr.crossVectors(e1.subVectors(q[1], q[0]), e2.subVectors(q[2], q[0])); // outward normal: keeps material on the left
    let [a, b] = [[pt[0].dot(u), pt[0].dot(v)], [pt[1].dot(u), pt[1].dot(v)]];
    if ((b[1] - a[1]) * cr.dot(u) - (b[0] - a[0]) * cr.dot(v) < 0) [a, b] = [b, a];
    const c = a[0] * b[1] - b[0] * a[1]; A += c / 2; Su += (a[0] + b[0]) * c / 6; Sv += (a[1] + b[1]) * c / 6;
    Iuu += (a[0] ** 2 + a[0] * b[0] + b[0] ** 2) * c / 12; Ivv += (a[1] ** 2 + a[1] * b[1] + b[1] ** 2) * c / 12; seg.push(a, b);
  }
  if (Math.abs(A) < 1e-6) return null;
  const cu = Su / A, cv = Sv / A; Iuu -= A * cu * cu; Ivv -= A * cv * cv; let mu = 0, mr = 0;
  for (const a of seg) { mu = Math.max(mu, Math.abs(a[0] - cu)); mr = Math.max(mr, Math.hypot(a[0] - cu, a[1] - cv)); }
  return { A, Iuu, Ivv, cu: mu, cr: mr };
}
/* worst simple-beam stress at the target torque, as an equivalent tensile stress in MPa */
export function peakStress(tool, Nm) {
  const Tq = Nm * 1000, g = tool.grip.p; let worst = 0, at = 0;
  if (tool.kind === 'lever') {
    const L = Math.hypot(g.x, g.z), n = V(g.x / L, 0, g.z / L), u = V(-n.z, 0, n.x), v = V(0, 1, 0);
    for (let s = 9; s < L - 10; s += 3) { const c = section(tool.geo, n, u, v, s + .013); if (!c || c.Iuu <= 0) continue; const f = Tq * (1 - s / L) * c.cu / c.Iuu; if (f > worst) { worst = f; at = s; } }
  } else {
    for (let y = 7; y < g.y - tool.grip.len / 2; y += 3) { const c = section(tool.geo, V(0, 1, 0), V(0, 0, 1), V(1, 0, 0), y + .013); if (!c) continue; const f = Math.sqrt(3) * Tq * c.cr / (c.Iuu + c.Ivv); if (f > worst) { worst = f; at = y; } }
  }
  return { mpa: worst, at };
}

export function torqueLimit(tool) { // N m one hand can give through this tool
  const g = tool.grip; if (tool.kind === 'lever') return (tool.pinch ? PINCH_N : PULL_N) * Math.hypot(g.p.x, g.p.z) / 1000;
  return MU * GRIP_N * g.D / 1000 * Math.min(1, g.len / PALM);
}
/* simple hand volumes, in the tool frame */
export function handGeo(tool) {
  const g = tool.grip; let h;
  if (tool.kind === 'lever') { h = new T.CapsuleGeometry(26, 36, 5, 14); h.rotateZ(Math.PI / 2); h.rotateY(-Math.atan2(g.p.z, g.p.x)); h.translate(g.p.x, g.p.y, g.p.z); }
  else if (g.len >= 60) { h = new T.CylinderGeometry(g.D / 2 + 20, g.D / 2 + 20, Math.min(PALM, g.len), 20); h.translate(0, g.p.y, 0); }
  else { const l = Math.min(26, g.len * .6); h = new T.CylinderGeometry(g.D / 2 + 10, g.D / 2 + 10, l, 20); h.translate(0, g.p.y + g.len / 2 - l / 2 - 2, 0); }
  return h;
}
/* longest run of clear directions around the circle */
export function longestRun(ok) {
  const n = ok.length; if (ok.every(Boolean)) return { start: 0, n }; let best = { start: 0, n: 0 };
  for (let i = 0; i < n; i++) if (ok[i] && !ok[(i + n - 1) % n]) { let k = 0; while (ok[(i + k) % n]) k++; if (k > best.n) best = { start: i, n: k }; }
  return best;
}

export function checkTool({ tool, obstacles, screwPos, torque, head = 'both', arm }) {
  const hand = tool.hand || (tool.hand = handGeo(tool)), N = 360 / STEP, sweep = [], lever = tool.kind === 'lever';
  for (let i = 0; i < N; i++) { const m = toolMatrix(screwPos, i * STEP); const t = firstHit(obstacles, tool.geo, m); sweep.push({ tool: t, hand: t ? null : firstHit(obstacles, hand, m) }); }
  /* no room for a fist anywhere, as with a flat spanner on a flat plate: use fingertips, with less pull */
  tool.pinch = false; if (lever) { const T1 = longestRun(sweep.map(s => !s.tool)).n, H1 = longestRun(sweep.map(s => !s.tool && !s.hand)).n, n = tool.step / STEP + 1; if (T1 && H1 < n) { const g = tool.grip, tips = new T.BoxGeometry(44, 28, 40).rotateY(-Math.atan2(g.p.z, g.p.x)).translate(g.p.x, g.p.y + 15, g.p.z); sweep.forEach((s, i) => { if (!s.tool) s.hand = firstHit(obstacles, tips, toolMatrix(screwPos, i * STEP)); }); const F1 = longestRun(sweep.map(s => !s.tool && !s.hand)).n; tool.pinch = F1 >= n || !H1 && F1 > 0; if (!tool.pinch) sweep.forEach((s, i) => { if (!s.tool) s.hand = firstHit(obstacles, hand, toolMatrix(screwPos, i * STEP)); }); } }
  const steady = arm ? arm(sweep) : null, armRun = longestRun(sweep.map(s => !s.tool && !s.hand && !s.arm)), armArc = armRun.n === N ? 360 : Math.max(0, armRun.n - 1) * STEP;
  const run = longestRun(sweep.map(s => !s.tool && !s.hand)), toolRun = longestRun(sweep.map(s => !s.tool)), arc = (run.n === N ? 360 : Math.max(0, run.n - 1) * STEP), toolArc = toolRun.n === N ? 360 : Math.max(0, toolRun.n - 1) * STEP;
  const top = k => { const c = {}; sweep.forEach(s => s[k] && (c[s[k]] = (c[s[k]] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; };
  const rows = [], add = (id, label, ok, detail) => rows.push({ id, label, ok, detail });

  const j = tool.jaw || (tool.jaw = measureJaw(tool.geo)), HD = HEADS[head]; let fits, fd;
  if (j.type === 'jaw' && !HD.hex) { fits = false; fd = 'The head is round, so there is no hex to grip'; }
  else if (j.type === 'bit' && !HD.cross) { fits = false; fd = 'The head is a plain hex, with no cross for the tip'; }
  else if (j.type === 'jaw') { fits = j.af >= SCREW.af - SNUG && j.af <= SCREW.af + .4 && j.grips;
    fd = !j.grips && j.af >= SCREW.af - SNUG ? 'The opening is round or too big, so it spins on the hex' : j.af < SCREW.af - SNUG ? `Opening takes a ${j.af.toFixed(1)} mm hex, the screw is ${SCREW.af} mm` : j.af > SCREW.af + .4 ? `Opening takes ${j.af.toFixed(1)} mm, so it will round off the ${SCREW.af} mm hex` : `Opening measures ${j.af.toFixed(1)} mm for an ${SCREW.af} mm hex`; }
  else if (j.type === 'bit') { fits = j.width <= 6.4; fd = fits ? 'The tip goes into the cross' : `Tip is ${j.width.toFixed(1)} mm wide, too big for the cross`; }
  else { fits = false; fd = 'Nothing found around the screw head'; }
  add('fit', 'Fits the screw', fits, fd);

  const mid = ((toolRun.start + Math.floor(toolRun.n / 2)) % N) * STEP; let lift = null;
  if (toolRun.n) for (const l of [2, 4, 6]) lift = lift || firstHit(obstacles, tool.geo, toolMatrix(screwPos, mid, l));
  add('on', 'Goes on', toolRun.n > 0 && !lift, !toolRun.n ? `Hits the ${top('tool')} in every direction` : lift ? `Can't lift clear: hits the ${lift}` : 'Seats and lifts off cleanly');

  const need = lever ? tool.step : 360;
  add('swing', lever ? 'Room to swing' : 'Room to turn', toolArc >= need, lever ? (toolArc >= need ? `${toolArc}° clear, needs ${need}° per stroke` : (toolArc ? `Only ${toolArc}° clear, needs ${need}°` : 'No clear swing') + (top('tool') ? `: hits the ${top('tool')}` : '')) : toolArc === 360 ? 'Turns freely' : `Hits the ${top('tool')}`);
  add('hand', 'Room for the hand', arc >= need, arc >= need ? (lever ? tool.pinch ? 'Fingertips only, no room for a fist' : `${arc}° clear with a fist on the handle` : 'Fingers clear all round') : !toolRun.n ? 'Not reached: the tool is blocked first' : `The hand hits the ${top('hand') || top('tool')}`);

  if (arm) add('arm', 'Room for your arm', lever ? armArc >= need : armRun.n > 0, armRun.n && (!lever || armArc >= need) ? (lever ? `${armArc}° clear for the arm` : 'Your arm gets in') : !run.n ? 'Not reached: something else is in the way first' : top('arm') === 'reach' ? 'You can’t reach' : `Your arm hits the ${top('arm')}`);

  /* the wrong sort of cross: a PH2 tip has tapered wings, so in a PZ2 recess it rides up and out. The other way round it sits too high to bite */
  const cam = fits && j.type === 'bit' && j.drive && (HD.pozi ? j.drive === 'PH' ? .9 : 0 : j.drive === 'PZ' ? 1.1 : 0);
  if (cam && cam < torque) add('grip', 'Stays in the cross', false, `It’s a ${j.drive}2 tip in a ${HD.pozi ? 'PZ' : 'PH'}2 screw, so it slips out at ${cam.toFixed(1)} N·m`);
  const hold = cam ? { torque: cam } : fits && j.type === 'jaw' && lever ? holdTorque(j.gap, j.phase, [tool.grip.p.x, tool.grip.p.z]) : null;
  if (hold && !cam) add('grip', 'Holds the hex', hold.torque >= torque, hold.torque >= torque ? `Presses on ${hold.flats} of the 6 flats` : `It only presses on ${hold.flats} of the 6 flats, so it slips off${hold.torque > .1 ? ` at ${hold.torque.toFixed(1)} N·m` : ''}`);

  const cap = torqueLimit(tool), L = Math.hypot(tool.grip.p.x, tool.grip.p.z);
  add('torque', 'Enough torque', cap >= torque, lever ? (cap >= torque ? `${Math.round(torque * 1000 / L)} N pull gives ${torque.toFixed(1)} N·m` : `One hand gives ${cap.toFixed(1)} N·m, needs ${torque.toFixed(1)}`) : `One hand gives about ${cap.toFixed(1)} N·m, needs ${torque.toFixed(1)}`);

  const st = peakStress(tool, torque), mat = tool.mat, sf = st.mpa ? mat.yield / st.mpa : Infinity;
  add('strong', 'Strong enough', sf >= 1.5, st.mpa ? `${st.mpa < 10 ? st.mpa.toFixed(1) : Math.round(st.mpa)} MPa against ${mat.yield} MPa yield, ${sf > 20 ? 'over 20' : sf.toFixed(1)}× margin` : 'Could not measure the section');
  const f = tool.facts || (tool.facts = meshFacts(tool.geo)), mass = Math.abs(f.volume) / 1000 * mat.rho;
  add('mass', 'Easy to hold', mass <= 2300, `${mass < 10 ? mass.toFixed(1) : Math.round(mass)} g, balance point ${Math.round(f.com.distanceTo(tool.grip.p))} mm from the hand`);
  return { rows, ok: rows.every(r => r.ok), sweep, run: arm ? armRun : run, steady, arc, need, limit: hold ? Math.min(cap, hold.torque) : cap, slips: !!hold && hold.torque < Math.min(cap, torque), mass, stress: st };
}
