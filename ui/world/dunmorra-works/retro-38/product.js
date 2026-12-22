/* A student's own product: any .glb, with each part as a named mesh and each screw as a node called "screw".
   Units inside are mm. The product stands on the bench with its middle at the origin. */
import * as T from 'three';
import { bvh } from './checks.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = new T.Quaternion(1, 0, 0, 0);
export const isScrew = n => /^(screw|bolt|fastener)/i.test(n || ''), tidy = n => (n || '').replace(/[._]+/g, ' ').replace(/\s+\d{3}$/, '').trim().toLowerCase();
const LOOK = ['shell', 'bracket', 'accent', 'steelDark', 'chrome', 'rubber'];

/* pull the parts and screws out of a loaded scene, still in the file's own units */
export function readProduct(scene, flip) {
  scene.updateMatrixWorld(true); const parts = [], screws = [];
  const screwAbove = o => { for (; o; o = o.parent) if (isScrew(o.name)) return o; return null; };
  scene.traverse(o => { const s = screwAbove(o); if (s) { if (s === o) screws.push({ name: tidy(o.name), m: o.matrixWorld.clone() }); return; } if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) flip(g); if (!g.attributes.normal) g.computeVertexNormals(); parts.push({ name: tidy(o.name) || tidy(o.parent?.name) || 'product', geo: g }); });
  const box = new T.Box3(); let tris = 0; for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); tris += (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3; }
  return { parts, screws, tris, long: Math.max(...box.getSize(V()).toArray()) };
}
export const guessUnit = long => ['1000', '1', '10', '25.4'].find(u => long * u >= 40 && long * u <= 450) || '1000';

export function buildProduct(raw, name, scale, up, clean) {
  const q = new T.Quaternion().setFromUnitVectors(up, UP), m = new T.Matrix4().makeRotationFromQuaternion(q).multiply(new T.Matrix4().makeScale(scale, scale, scale)), box = new T.Box3();
  const geos = raw.parts.map(p => { const g = clean(p.geo.clone().applyMatrix4(m)); g.computeBoundingBox(); box.union(g.boundingBox); return g; }), mid = box.getCenter(V()), size = box.getSize(V()); m.premultiply(new T.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
  const parts = geos.map((g, i) => { g.translate(-mid.x, -mid.y, -mid.z); g.computeBoundingBox(); g.boundsTree = null; return { name: raw.parts[i].name, geo: g, mat: LOOK[i % LOOK.length], solid: true }; }), bottom = -size.y / 2;
  const own = { name, own: true, parts, size, bottom, tris: raw.tris, screws: raw.screws.map(s => { const w = m.clone().multiply(s.m), p = V(), r = new T.Quaternion(), k = V(); w.decompose(p, r, k); return { name: s.name, p, q: new T.Quaternion().setFromUnitVectors(UP, UP.clone().applyQuaternion(r)) }; }), i: 0 };
  own.solids = parts.map(p => ({ name: p.name, geo: p.geo })); own.obstacles = [...own.solids, { name: 'bench', geo: new T.BoxGeometry(1600, 40, 1600).toNonIndexed().translate(0, bottom - 20.5, 0) }];
  if (!own.screws.length) { own.guess = true; const h = hit(own, V(0, size.y, 0), V(0, -1, 0)); own.screws.push(screwAt(h ? h.point : V(0, size.y / 2, 0), h ? h.face.normal : UP, 'screw 1')); }
  return own;
}
export function hit(own, from, dir) { let best = null; for (const o of own.solids) { const h = bvh(o.geo).raycastFirst(new T.Ray(from, dir), T.DoubleSide); if (h && (!best || h.distance < best.distance)) best = h; } return best; }
export function screwAt(p, n, name) { n = n.clone().normalize(); for (const k of 'xyz') if (Math.abs(n[k]) > .999) { const s = Math.sign(n[k]); n.set(0, 0, 0); n[k] = s; break; } return { name, p: p.clone(), q: n.y < -.9999 ? DOWN.clone() : new T.Quaternion().setFromUnitVectors(UP, n) }; }

/* what the supervisor checks before a design goes to the floor: can the bench work with it at all? Tool access is not
   mentioned, because the floor is where you find that out. Each line is [id, label, ok, what is said about it] */
const r1 = n => n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString(), HEAD_R = 5.55, HEAD_H = 5, list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
export function screwFault(own, s) {
  const ax = UP.clone().applyQuaternion(s.q), u = V(1, 0, 0).applyQuaternion(s.q), w = V(0, 0, 1).applyQuaternion(s.q), ray = (o, d) => { let b = null; for (const p of own.solids) { const h = bvh(p.geo).raycastFirst(new T.Ray(o, d), T.DoubleSide); if (h && (!b || h.distance < b.distance)) b = { distance: h.distance, part: p.name, back: h.face.normal.dot(d) > 0 }; } return b; };
  const ring = Array.from({ length: 12 }, (_, i) => u.clone().multiplyScalar(Math.cos(i * Math.PI / 6)).addScaledVector(w, Math.sin(i * Math.PI / 6))), at = (r, h, d) => s.p.clone().addScaledVector(ax, h).addScaledVector(d, r);
  const over = ray(at(0, .3, u), ax); if (over && (over.back || over.distance < HEAD_H)) return { kind: 'buried', part: over.part };
  for (const h of [.4, 2.5, HEAD_H - .3]) for (const d of ring) { const k = ray(at(0, h, d), d); if (k && k.distance < HEAD_R) return { kind: 'room', part: k.part }; }
  if (ring.filter(d => { const k = ray(at(4.6, 1, d), ax.clone().negate()); return k && k.distance < 2.2; }).length < 7) return { kind: 'float' }; return null;
}
const PLAIN = /^(mesh|cube|box|cylinder|object|node|solid|body|part|group|geometry|default|product|component)?\s*\d*$/;
export function review(raw, own, mm) {
  const out = [], add = (id, label, ok, say, soft) => out.push({ id, label, ok, say, soft });
  if (raw.tris > 150000) add('tris', 'Light enough to handle', false, `This has ${r1(raw.tris)} triangles. I’m running a bench, not a film studio. Bring it under 150,000.`);
  else add('tris', 'Light enough to handle', true, `${r1(raw.tris)} triangles`);
  if (mm > 500) add('size', 'Fits on the bench', false, `${mm >= 2000 ? r1(mm / 1000) + ' metres' : r1(mm) + ' mm'} long? I’ve a bench, not a dry dock. Check the units, or keep it under 500 mm.`);
  else if (mm < 10) add('size', 'Fits on the bench', false, `${r1(mm)} mm long. I’d lose that in the carpet. Check the units. It needs to be at least 10 mm.`);
  else add('size', 'Fits on the bench', true, `${own.size.toArray().map(r1).join(' × ')} mm`);
  const bad = raw.parts.filter(p => PLAIN.test(p.name)).length, n = raw.parts.length; if (bad) add('names', 'Parts have proper names', false, n === 1 ? 'It’s one lump with no proper name. If a tool hits it, all I can tell you is “it hit the thing”.' : `${bad === n ? 'None' : 'Not all'} of your parts have proper names. When a tool hits “${raw.parts.find(p => PLAIN.test(p.name)).name}”, who’s going to know what that is?`, true);
  else add('names', 'Parts have proper names', true, list(raw.parts.slice(0, 6).map(p => p.name)) + (n > 6 ? ` and ${n - 6} more` : ''));
  if (!own) return out;
  if (own.guess) { add('screws', 'Screws are marked', false, 'There’s nothing here to fasten, so there’s nothing for my people to do. Add an empty called screw_1 where the head sits, or come and point to it on the bench.'); return out; }
  add('screws', 'Screws are marked', true, `${own.screws.length} found`);
  const f = own.screws.map(s => ({ s, f: screwFault(own, s) })).filter(x => x.f), of = k => f.filter(x => x.f.kind === k), who = l => cap(list(l.map(x => x.s.name)));
  const fl = of('float'), bu = of('buried'), ro = of('room'); if (fl.length) add('seat', 'Screws sit on a face', false, `${who(fl)} ${fl.length > 1 ? 'are' : 'is'} hanging in mid-air. A screw head has to sit flat on something. Move the empty onto the face, with +Y pointing out of it.`); else if (!bu.length) add('seat', 'Screws sit on a face', true, own.screws.length > 1 ? 'All of them' : 'Yes');
  if (bu.length) add('seat', 'Screws sit on a face', false, `${who(bu)} ${bu.length > 1 ? 'are' : 'is'} buried inside the ${bu[0].f.part}. Nobody’s fitting that without a miracle. Put it on the outside face, with +Y pointing out.`);
  if (ro.length) add('room', 'Room for the screw head', false, `The head of ${list(ro.map(x => x.s.name))} is trying to share space with the ${ro[0].f.part}. It needs 11 mm across, to itself.`); else if (!bu.length) add('room', 'Room for the screw head', true, '11 mm across, 5 mm high');
  const pair = own.screws.flatMap((a, i) => own.screws.slice(i + 1).map(b => [a, b])).find(([a, b]) => a.p.distanceTo(b.p) < 2 * HEAD_R); if (pair) add('pair', 'Screws clear of each other', false, `${cap(pair[0].name)} and ${pair[1].name} are standing on each other’s toes. Keep their centres at least 12 mm apart.`);
  return out;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

/* the same pump mount, drawn by someone in a hurry */
export function sampleMistakes() { const s = sampleProduct(), g = n => s.getObjectByName(n); g('side wall').name = 'Cube.001'; g('screw_1').position.y += .02; g('screw_2').position.set(-.084, .06, .01); g('screw_3').position.set(.038, .038, .03); g('screw_3').quaternion.setFromUnitVectors(UP, UP); return s; }

/* a sample grinder. The motor is whatever was cheapest. */
export function sampleGrinder() {
  const s = new T.Scene(), add = (name, g, x, y, z) => { const k = new T.Mesh(g.scale(.001, .001, .001), new T.MeshStandardMaterial()); k.name = name; k.position.set(x / 1000, y / 1000, z / 1000); s.add(k); };
  add('motor body', new T.CylinderGeometry(27, 24, 160, 28).rotateZ(Math.PI / 2), -50, 48, 0); add('gear head', new T.BoxGeometry(56, 46, 56), 58, 48, 0); add('spindle', new T.CylinderGeometry(8, 8, 16, 20), 58, 17, 0); add('spin_disc', new T.CylinderGeometry(62.5, 62.5, 2, 64), 58, 10, 0);
  const a = new T.Shape(); a.absarc(0, 0, 70, Math.PI * .5, Math.PI * 1.5, false); a.absarc(0, 0, 66, Math.PI * 1.5, Math.PI * .5, true); add('guard', new T.ExtrudeGeometry(a, { depth: 16, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2), 58, 5, 0); const t = new T.Shape(); t.absarc(0, 0, 70, Math.PI * .5, Math.PI * 1.5, false); add('guard top', new T.ExtrudeGeometry(t, { depth: 3, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2), 58, 21, 0);
  add('side handle', new T.CylinderGeometry(13, 11, 84, 20).rotateX(Math.PI / 2), 58, 50, 70);
  for (const [n, x, y, z] of [['screw_1', 46, 71, -14], ['screw_2', 72, 71, 14]]) { const o = new T.Object3D(); o.name = n; o.position.set(x / 1000, y / 1000, z / 1000); s.add(o); }
  return s;
}

/* a small pump mount to try: one easy screw, one down a gap, one on the side */
export function sampleProduct() {
  const s = new T.Scene(), add = (name, g, x, y, z) => { const k = new T.Mesh(g.scale(.001, .001, .001), new T.MeshStandardMaterial()); k.name = name; k.position.set(x / 1000, y / 1000, z / 1000); s.add(k); };
  add('base plate', new T.BoxGeometry(180, 14, 110), 0, 7, 0); add('side wall', new T.BoxGeometry(12, 96, 110), -84, 62, 0); add('pump foot', new T.BoxGeometry(50, 24, 80), 18, 26, 0);
  add('pump body', new T.CylinderGeometry(32, 32, 92, 32).rotateX(Math.PI / 2), 18, 68, 0); add('pump inlet', new T.CylinderGeometry(9, 9, 34, 20), 18, 112, 10);
  for (const [n, x, y, z, ax] of [['screw_1', 68, 14, 34, V(0, 1, 0)], ['screw_2', -46, 14, 10, V(0, 1, 0)], ['screw_3', -90, 74, 20, V(-1, 0, 0)]]) { const o = new T.Object3D(); o.name = n; o.position.set(x / 1000, y / 1000, z / 1000); o.quaternion.setFromUnitVectors(UP, ax); s.add(o); }
  return s;
}
