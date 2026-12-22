/* The reading shelf by the fridge: a rack with the company report and an old magazine to read, and room under them for biscuits and games.
   Metres. What each one says is in READS; the words are the point, so they open as text and not as a picture. */
import * as T from 'three';
export const RACK = { x: -.95, w: .9, z0: 7.44, z1: 7.84, h: 1.3 }, rackSolid = [[RACK.x - RACK.w / 2, RACK.x + RACK.w / 2, 0, RACK.h, RACK.z0, RACK.z1]];
const HOVER = '<svg viewBox="0 0 320 120" role="img" aria-label="A drawing of a small hovercraft: a fan at the back, a seat, and a rubber cushion all round the base"><path fill="#a9c4d2" d="M0 98h320v22H0z"/><path fill="#3d4850" d="M38 78q-10 10 4 22h226q14-12 4-22z"/><path fill="#c4442f" d="M40 62h226l12 17H30z"/><path fill="#f4efdf" d="M150 62l14-22h34l18 22z"/><path fill="#22303a" d="M64 62l8-20h24l8 20zM84 12a24 24 0 1 0 .1 0zm0 7a17 17 0 1 1-.1 0z"/><path fill="#f2b51d" d="M81 20h6v32h-6zM68 33h32v6H68z"/><path stroke="#22303a" stroke-width="2" fill="none" d="M160 42l-8-14M20 104h-14M300 104h14"/></svg>';
export const READS = [
  { id: 'report', x: .2, pages: [2, 2, 2], name: 'Annual report', by: 'Dunmorra Works', body: [
    ['The year in one paragraph', 'We made 41,200 things. 38 of them came back. 31 of those 38 were the same drill. It lives in the toolkit on the Ghost Tours bus. Twice it’s come back before we’d sold it, and the mud on it is from 1854.'],
    ['What it cost us', 'Every product we sell has its own favourite screw. Between six products we buy fourteen sizes, and a stopped line costs more than all of them put together. Next year we will get it down to four. We said that last year.'],
    ['Safety', 'Three days lost, all to the porter’s back. We sent him on a lifting course. He had to carry the chairs in.'],
    ['The competition', 'Fordneuk, across the wet loch, have brought out a mount that looks very like the one we were about to bring out. We’re not saying anything. We’re just writing it down.'],
    ['Buildings', 'The roof is sound. The yard is level. The shed out the back is still locked, as it was in my father’s day, and I’d thank people to stop asking what’s in it.'],
    ['', 'I. Kerr, for the family']] },
  { id: 'hover', x: -.2, pages: [1, 1, 2, 1], name: 'Mostly Airborne', by: 'The hovercraft magazine. Spring 1969, 2/6', art: HOVER, body: [
    ['Dunmorra’s flying shed', 'You would not think it to look at him, but the founder of Dunmorra Works spends his evenings on a cushion of air.'],
    ['How it stays up', 'His machine weighs 380 kg with him in it, and sits on 3.8 square metres of trapped air. That needs a pressure of just under one kilopascal, or about a hundredth of what the room you are reading this in already has. “It’s not much of a push,” he says. “There’s just a lot of it.”'],
    ['What it’s made of', 'Marine ply, a lawnmower engine for the lift fan, a bigger engine nobody will discuss for the other one, and a rubberised air cushion sewn by Mrs Kerr, who would like her machine back.'],
    ['The crossing', 'It took him over the wet loch in four minutes. It brought him back in two hours, on foot, by the road. The fan belt had slipped, the skirt had torn on a fence, and he had not packed a spanner.'],
    ['What next?', '“I’ll put it right,” he told us, shutting the shed door. “It only needs three things.”']] }
];
export function shelf({ builder, scene, picture, font }) {
  const b = builder(), { x, w, z0, z1, h } = RACK, d = z1 - z0, z = (z0 + z1) / 2, W = 'wood', D = 'wood2';
  b.pad(w + .1, d, x, z); for (const s of [-1, 1]) b.box(.035, h, d, x + s * (w / 2 - .0175), h / 2, z, D, { c: .006 }); b.box(w, .03, d, x, h - .015, z, W, { c: .006 }).box(w - .07, h - .06, .02, x, h / 2, z1 - .01, W, { c: 0 });
  for (const y of [.1, .48]) b.box(w - .07, .03, d - .03, x, y, z + .01, D, { c: 0 }); b.box(w - .07, .025, .05, x, .815, z0 + .045, W, { c: .004 }).box(w - .07, .05, .015, x, .84, z0 + .02, W, { c: .004 }).box(w - .07, .07, .015, x, .44, z0 + .012, 'cream', { c: .003 });
  const m = b.mesh(); m.castShadow = m.receiveShadow = true; scene.add(m);
  const at = (p, px, py, pz, tilt = 0) => { p.position.set(px, py, pz); p.rotation.set(tilt, Math.PI, 0, 'YXZ'); scene.add(p); return p; };
  at(picture(.6, .05, 900, g => { g.fillStyle = '#f4efdf'; g.fillRect(0, 0, .6, .05); g.fillStyle = '#22303a'; g.textAlign = 'center'; font(g, 800, .036); g.fillText('Games and biscuits', .3, .038); }), x, .44, z0 + .002);
  /* two covers leaning back on the ledge */
  const cover = (px, hue, id, draw) => { READS.find(r => r.id === id).cover = g => draw(g, font); const g = new T.Group(), k = builder(); k.box(.27, .37, .012, 0, .185, .007, hue, { c: 0 }); const c = picture(.262, .362, 1100, draw); c.position.set(0, .185, 0); c.rotation.y = Math.PI; g.add(k.mesh(), c); g.position.set(px, .83, z0 + .05); g.rotation.x = .3; scene.add(g); };
  cover(x + .2, 'navy', 'report', g => { g.fillStyle = '#33476a'; g.fillRect(0, 0, .262, .362); g.fillStyle = '#f0bf4a'; g.fillRect(.02, .2, .222, .006); g.fillStyle = '#fdfcf6'; g.textAlign = 'left'; font(g, 800, .042); g.fillText('Annual', .02, .07); g.fillText('report', .02, .112); font(g, 600, .018); g.fillText('Dunmorra Works', .02, .24); g.fillText('Makers of useful things', .02, .265); [.03, .05, .04, .07].forEach((q, i) => { g.fillStyle = '#f0bf4a'; g.fillRect(.14 + i * .026, .34 - q, .02, q); }); });
  cover(x - .2, 'orange', 'hover', g => { g.fillStyle = '#e8a23c'; g.fillRect(0, 0, .262, .362); g.fillStyle = '#c4442f'; g.fillRect(0, 0, .262, .085); g.fillStyle = '#fdf6dc'; g.textAlign = 'center'; font(g, 800, .03); g.fillText('Mostly Airborne', .131, .056); g.fillStyle = '#a9c4d2'; g.fillRect(0, .24, .262, .06); g.fillStyle = '#3d4850'; g.beginPath(); g.roundRect(.04, .215, .182, .035, .015); g.fill(); g.fillStyle = '#c4442f'; g.fillRect(.045, .195, .172, .022); g.fillStyle = '#22303a'; g.beginPath(); g.arc(.08, .16, .032, 0, 7); g.fill(); g.fillStyle = '#e8a23c'; g.beginPath(); g.arc(.08, .16, .022, 0, 7); g.fill(); g.fillStyle = '#f4efdf'; g.beginPath(); g.moveTo(.125, .195); g.lineTo(.14, .165); g.lineTo(.17, .165); g.lineTo(.185, .195); g.fill(); g.fillStyle = '#22303a'; font(g, 700, .019); g.fillText('Dunmorra’s flying shed', .131, .325); font(g, 600, .014); g.fillText('Spring 1969', .131, .347); });
}
