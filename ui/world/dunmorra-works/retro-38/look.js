/* What a person can look like. Heads, hair, headwear and aids are drawn from these options, and the locker lists them.
   Origin at the base of the skull, face towards -z. */
export const LOOKS = [
  { k: 'seat', label: 'Getting about', opts: [['walk', 'On foot'], ['chair', 'Wheelchair']] },
  { k: 'height', label: 'Height', range: [140, 205, 1], unit: ' cm' },
  { k: 'build', label: 'Build', range: [.88, 1.4, .02], unit: '' },
  { k: 'shape', label: 'Body shape', opts: [['straight', 'Straight'], ['curved', 'Curved']] },
  { k: 'skin', label: 'Skin', swatch: ['skinE', 'skinH', 'skin', 'skinD', 'skinF', 'skinB', 'skinC', 'skinG'] },
  { k: 'style', label: 'Hair', opts: [['short', 'Short'], ['none', 'None'], ['long', 'Long'], ['pony', 'Ponytail'], ['bun', 'Bun'], ['afro', 'Afro'], ['locs', 'Locs']] },
  { k: 'hair', label: 'Hair colour', swatch: ['hairB', 'hair', 'hairR', 'hairY', 'hairG', 'pink', 'purple', 'teal'] },
  { k: 'beard', label: 'Facial hair', opts: [['none', 'None'], ['short', 'Short beard'], ['full', 'Full beard']] },
  { k: 'head', label: 'Headwear', opts: [['hat', 'Hard hat'], ['scarf', 'Headscarf and hard hat'], ['turban', 'Turban'], ['bare', 'None']] },
  { k: 'hat', label: 'Hat or turban colour', swatch: ['yellow', 'white', 'red', 'orange', 'blue', 'green', 'purple', 'black'] },
  { k: 'scarf', label: 'Headscarf colour', swatch: ['navy', 'black', 'cream', 'teal', 'pink', 'purple', 'green', 'orange'], when: o => o.head === 'scarf' },
  { k: 'aids', label: 'Glasses and hearing', many: [['glasses', 'Glasses'], ['hearing', 'Hearing aids'], ['implant', 'Cochlear implant']] },
  { k: 'limbs', label: 'Prosthetics', many: [['armR', 'Right arm'], ['armL', 'Left arm'], ['legR', 'Right leg'], ['legL', 'Left leg']] },
  { k: 'top', label: 'Top', swatch: ['red', 'shirt', 'teal', 'navy', 'hi', 'lime', 'purple', 'pink'] },
  { k: 'sleeves', label: 'Sleeves', opts: [['short', 'Short'], ['long', 'Long']] },
  { k: 'legs', label: 'Trousers', swatch: ['navy', 'iron', 'black', 'woodDark', 'green', 'teal', 'purple', 'cream'] },
  { k: 'voice', label: 'Your voice', opts: [['1', 'Scottish, light'], ['2', 'Scottish, bright'], ['3', 'Scottish, low'], ['4', 'Scottish, deep'], ['5', 'Indian, light'], ['6', 'Indian, low'], ['0', 'No voice']] },
  { k: 'gloves', label: 'Gloves', opts: [['none', 'None'], ['black', 'Black'], ['yellow', 'Yellow'], ['blue', 'Blue']] },
  { k: 'chairHue', label: 'Wheelchair colour', swatch: ['red', 'blue', 'teal', 'orange', 'purple', 'black'], when: o => o.seat === 'chair' },
];
export const START = { seat: 'walk', height: 178, build: 1, shape: 'straight', skin: 'skin', style: 'short', hair: 'hairB', beard: 'none', head: 'hat', hat: 'yellow', scarf: 'navy', aids: [], limbs: [], top: 'red', sleeves: 'short', legs: 'navy', gloves: 'none', voice: '1', chairHue: 'red' };
/* only values the lists above allow, whatever was stored */
export function tidyLook(o) { const r = { ...START }; for (const q of LOOKS) { const v = o?.[q.k]; if (v === undefined) continue; if (q.range) { if (+v >= q.range[0] && +v <= q.range[1]) r[q.k] = +v; } else if (q.many) { if (Array.isArray(v)) r[q.k] = q.many.map(x => x[0]).filter(x => v.includes(x)); } else if ((q.swatch || q.opts.map(x => x[0])).includes(v)) r[q.k] = v; } return r; }
export function randomLook(rnd = Math.random) { const pick = l => l[Math.floor(rnd() * l.length)], r = {}; for (const q of LOOKS) r[q.k] = q.range ? Math.round((q.range[0] + (q.range[1] - q.range[0]) * (rnd() + rnd()) / 2) / q.range[2]) * q.range[2] : q.many ? q.many.map(x => x[0]).filter(() => rnd() < .16) : pick(q.swatch || q.opts.map(x => x[0])); if (rnd() < .7) r.seat = 'walk'; return tidyLook(r); }

const P = Math.PI, ring = (R, n, fn) => Array.from({ length: n }, (_, a) => { const t = a / n * P * 2 + .11; return fn(Math.sin(t), Math.cos(t), R); });
export function headShape(b, o) {
  const { skin, hair, hat = 'yellow' } = o, s2 = skin + '2', style = o.style || 'short', head = o.head || 'hat', aids = o.aids || [], covered = head === 'scarf' || head === 'turban';
  b.loft([[-.07, .056, .06, 0, .012], [0, .055, .062, 0, .008]], 0, 0, 0, head === 'scarf' ? o.scarf : s2, { n: 10 }); b.loft([[-.02, .034, .044, 0, -.04], [.012, .056, .074, 0, -.026], [.06, .072, .092, 0, -.012], [.12, .078, .1, 0, -.004], [.17, .076, .098, 0, 0], [.21, .056, .072, 0, .002]], 0, 0, 0, skin, { n: 12, fa: .02 });
  b.at(0, 0, -.1, { ry: P / 2 }, () => b.extrude([[0, .066], [.024, .07], [.006, .12], [0, .12]], -.011, .011, skin, { c: .004 })); // nose
  for (const s of [-1, 1]) { if (head !== 'scarf') b.box(.012, .05, .032, s * .079, .075, .006, s2, { c: .005 }); b.box(.016, .01, .006, s * .032, .11, -.092, 'black', { c: .001 }).box(.03, .007, .008, s * .032, .13, -.092, hair, { c: .002 }); } b.box(.036, .006, .006, 0, .04, -.095, s2, { c: .001 });
  if (style !== 'none' && !covered) {
    b.skin([[.048, .4], [.085, .62], [.13, .72], [.175, 1]].map(([y], i) => ring([[.062, .07], [.083, .1], [.089, .108], [.089, .11]][i], 14, (s, c, R) => { const f = i < 3 && s < -.15 ? .84 : 1; return [c * R[0] * f, y + (i === 0 && s > .3 ? -.022 : 0), s * R[1] * f + .008]; })), hair, { fa: .06 }); b.loft([[.17, .088, .108, 0, .008], [.21, .07, .086, 0, .008], [.232, .03, .04, 0, .008]], 0, 0, 0, hair, { n: 14, fa: .06 });
    if (style === 'long') b.loft([[-.13, .062, .022, 0, .082], [-.06, .088, .034, 0, .08], [.05, .092, .05, 0, .066], [.16, .086, .06, 0, .05]], 0, 0, 0, hair, { n: 12, fa: .07 });
    if (style === 'pony') { b.lump(.034, 0, .1, .128, hair, { j: .1 }); b.loft([[-.12, .012, .012, 0, .15], [-.05, .03, .026, 0, .16], [.05, .034, .03, 0, .155], [.1, .02, .018, 0, .14]], 0, 0, 0, hair, { n: 8, fa: .07 }); }
    if (style === 'bun') b.lump(.052, 0, .095, .138, hair, { j: .12 });
    if (style === 'afro') { b.lump(.122, 0, .115, .06, hair, { j: .1, sy: .95, d: 2 }); if (head === 'bare') b.lump(.136, 0, .2, .036, hair, { j: .1, sy: .62, d: 2 }); }
    if (style === 'locs') for (let i = 0; i < 13; i++) { const t = -.35 + i / 12 * (P + .7), c = Math.cos(t), s = Math.sin(t); b.rod([c * .088, .15, s * .104 + .008], [c * .1, -.1 - .02 * (i % 3), s * .1 + .014], .0115, hair, { n: 6 }); }
  }
  if (o.beard && o.beard !== 'none') { const L = o.beard === 'full' ? 1 : 0; b.loft([[-.03 - L * .05, .03, .03, 0, -.052], [.0 - L * .01, .054 + L * .008, .062, 0, -.04], [.03, .068, .08, 0, -.024]], 0, 0, 0, hair, { n: 12, fa: .06 }); b.box(.05, .012, .01, 0, .048, -.098, hair, { c: .003 }); for (const s of [-1, 1]) b.box(.012, .06, .05, s * .07, .028, -.03, hair, { c: .004 }); }
  if (head === 'scarf') { // close round the face, tucked under the hat, draped at the neck
    const c = o.scarf, wrap = t => { const a = -P / 2 + .62 + t * (2 * P - 1.24); return [Math.cos(a), Math.sin(a)]; }, N = 17, sheet = [[-.035, .064, .07], [.0, .08, .094], [.05, .088, .108], [.1, .091, .114], [.15, .092, .116], [.2, .08, .1]].map(([y, rx, rz], k) => Array.from({ length: N }, (_, i) => { const [q, z] = wrap(i / (N - 1)), edge = i === 0 || i === N - 1; return [q * rx * (edge ? .97 : 1), y, z * rz * (edge ? .97 : 1) + .006]; }));
    for (let k = 0; k < sheet.length - 1; k++) for (let i = 0; i < N - 1; i++) { const [a, d, e, f] = [sheet[k][i], sheet[k][i + 1], sheet[k + 1][i + 1], sheet[k + 1][i]]; const sh = 1 + ((i * 7 + k * 3) % 5 - 2) * .02; b.quad(a, d, e, f, c, sh); b.quad(d, a, f, e, c, sh * .82); } // a hood open at the face
    b.loft([[-.04, .046, .03, 0, -.054], [-.008, .056, .04, 0, -.052]], 0, 0, 0, c, { n: 12, fa: .04 }); // under the chin
    b.loft([[-.13, .115, .092, 0, .012], [-.08, .092, .088, 0, .004], [-.045, .072, .08, 0, -.008], [-.012, .064, .07, 0, -.018]], 0, 0, 0, c, { n: 14, fa: .04 });
  }
  if (head === 'turban') { const c = hat; b.loft([[.115, .088, .11, 0, .006], [.14, .108, .13, 0, .006], [.19, .118, .138, 0, .008], [.235, .1, .118, 0, .012], [.262, .05, .06, 0, .014]], 0, 0, 0, c, { n: 16, fa: .03 }); b.at(0, .172, .004, {}, () => { for (const [t, k] of [[-1, 1], [1, 1.025]]) b.at(0, 0, 0, { rx: .1, rz: t * .2 }, () => b.loft([[-.036, .1 * k, .121 * k], [-.026, .116 * k, .137 * k], [.022, .121 * k, .142 * k], [.034, .108 * k, .129 * k]], 0, 0, 0, c, { n: 18, fa: .03 })); }); b.loft([[.118, .006, .004, 0, -.128], [.15, .02, .01, 0, -.137], [.2, .012, .008, 0, -.132]], 0, 0, 0, c, { n: 6 }); } // two bands crossing at the front, with a tuck
  if ((head === 'hat' || head === 'scarf') && !o.noHat) { b.loft([[.118, .112, .13, 0, .004], [.126, .118, .136, 0, .004], [.14, .108, .126, 0, .004], [.2, .104, .12, 0, .004], [.245, .078, .092, 0, .006], [.262, .03, .036, 0, .006]], 0, 0, 0, hat, { n: 16, fa: .015 }); b.box(.15, .01, .06, 0, .118, -.145, hat, { c: .003 }); b.box(.03, .012, .2, 0, .25, .006, hat, { c: .004 }); }
  if (aids.includes('glasses')) { for (const s of [-1, 1]) { for (const y of [.094, .124]) b.box(.044, .005, .005, s * .033, y, -.106, 'black', { c: 0 }); for (const x of [.012, .054]) b.box(.005, .034, .005, s * x, .094, -.106, 'black', { c: 0 }); b.bar([s * .056, .119, -.104], [s * .086, .117, .01], .005, .006, 'black', { c: 0 }); } b.box(.022, .005, .005, 0, .116, -.108, 'black', { c: 0 }); }
  if (aids.includes('goggles')) { for (const q of [-1, 1]) { b.box(.056, .044, .008, q * .032, .087, -.112, 'glass', { c: .003 }).box(.064, .009, .016, q * .032, .13, -.108, 'yellow', { c: .002 }).box(.064, .007, .014, q * .032, .082, -.108, 'yellow', { c: .002 }).box(.007, .05, .034, q * .066, .084, -.094, 'yellow', { c: .002 }); } // side shields, and a strap you can see from behind
    const band = i => { const t = -P / 2 + .72 + i / 12 * (2 * P - 1.44); return [Math.cos(t) * .103, .108, Math.sin(t) * .121 + .006]; }; for (let i = 0; i < 12; i++) b.bar(band(i), band(i + 1), .006, .024, 'yellow', { c: 0 }); }
  if (aids.includes('ears')) { const w = head === 'hat' || head === 'scarf' ? .124 : .1; for (const q of [-1, 1]) { b.box(.036, .078, .062, q * (.1), .05, .008, 'orange', { c: .012 }); b.bar([q * .108, .1, .008], [q * w, .16, .008], .02, .008, 'black', { c: .002 }); } if (w < .11) for (let i = 0; i < 6; i++) { const at = t => [Math.cos(t) * w, .16 + Math.sin(t) * .1, .008]; b.rod(at(i / 6 * P), at((i + 1) / 6 * P), .008, 'black', { n: 6 }); } }
  if (head !== 'scarf') { if (aids.includes('hearing')) for (const s of [-1, 1]) { b.box(.011, .034, .014, s * .09, .086, .022, 'steel', { c: .003 }); b.rod([s * .09, .118, .02], [s * .085, .09, -.006], .0025, 'white', { n: 5 }); } if (aids.includes('implant')) { b.box(.012, .036, .015, -.091, .084, .024, 'black', { c: .003 }); b.rod([-.095, .1, .034], [-.094, .108, .072], .003, 'black', { n: 5 }); b.along([-.084, .11, .074], [-.1, .11, .08], q => q.cyl(.017, .01, 0, 0, 0, 'steel', { n: 10 })); } }
}
