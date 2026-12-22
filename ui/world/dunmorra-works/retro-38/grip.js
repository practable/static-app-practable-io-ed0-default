/* Can this tool really hold the hex? A static force balance, in the plane across the screw. Units are mm, N and N mm.
   The hand can pull across the handle, push a little along it and twist a little. The hex can only be pushed, with some
   friction, and only where the tool is close enough to touch it. We ask for the most torque those forces can balance.
   A ring or two jaws can make a turning pair of forces. One jaw cannot, however hard you pull. */
export const PULL = 150, SIDE = 60, TWIST = 1000, MU = .2, PLAY = .3; // teaching values

/* most c.x with A x <= b, x >= 0 and b >= 0: simplex with Bland's rule, so it cannot cycle */
export function maximise(c, A, b) {
  const m = A.length, n = c.length, T = A.map((r, i) => [...r, ...A.map((_, k) => k === i ? 1 : 0), b[i]]), z = [...c.map(v => -v), ...A.map(() => 0), 0], basis = A.map((_, i) => n + i);
  for (let it = 0; it < 2000; it++) {
    const e = z.findIndex((v, i) => i < n + m && v < -1e-9); if (e < 0) return z[n + m]; let l = -1, best = Infinity;
    for (let i = 0; i < m; i++) if (T[i][e] > 1e-9) { const q = T[i][n + m] / T[i][e]; if (q < best - 1e-12 || (q < best + 1e-12 && (l < 0 || basis[i] < basis[l]))) { best = q; l = i; } }
    if (l < 0) return Infinity; const p = T[l][e]; T[l] = T[l].map(v => v / p); for (let i = 0; i < m; i++) if (i !== l && T[i][e]) { const k = T[i][e]; T[i] = T[i].map((v, j) => v - k * T[l][j]); }
    const k = z[e]; for (let j = 0; j <= n + m; j++) z[j] -= k * T[l][j]; basis[l] = e;
  } return z[n + m];
}
/* gap[a] = distance from the screw axis to the tool at each degree, phase = the angle of a hex corner, grip = [x, z] of the hand */
export function holdTorque(gap, phase, grip, af = 8) {
  const R = af / 2, L = Math.hypot(...grip), u = [grip[0] / L, grip[1] / L], pts = []; let flats = 0;
  for (let f = 0; f < 6; f++) { // the part of each flat that the tool can press on; its two ends are enough, everything between is a mix of them
    let lo = Infinity, hi = -Infinity; for (let d = -29; d <= 29; d++) { const a = ((Math.round(phase + 30 + f * 60 + d) % 360) + 360) % 360; if (gap[a] * Math.cos(d * Math.PI / 180) - R < PLAY) { const s = R * Math.tan(d * Math.PI / 180); lo = Math.min(lo, s); hi = Math.max(hi, s); } }
    if (hi - lo < .3) continue; flats++; const w = (phase + 30 + f * 60) * Math.PI / 180, n = [Math.cos(w), Math.sin(w)], t = [-n[1], n[0]]; for (const s of [lo, hi]) for (const k of [-MU, MU]) pts.push({ r: [n[0] * R + t[0] * s, n[1] * R + t[1] * s], f: [-n[0] + k * t[0], -n[1] + k * t[1]] }); // force on the hex
  }
  if (!pts.length) return { torque: 0, flats }; const X = (r, f) => r[0] * f[1] - r[1] * f[0], v = [-u[1], u[0]];
  // unknowns: contact forces, then the hand's pull, push and twist, each as a + and a - part. Balance on the tool: hand = push on the hex
  const col = [...pts.map(p => [p.f[0], p.f[1], X(p.r, p.f)]), ...[[v, X(grip, v)], [u, 0]].flatMap(([d, m]) => [[-d[0], -d[1], -m], [d[0], d[1], m]]), [0, 0, -1], [0, 0, 1]], n = col.length, k = pts.length;
  const A = [], b = []; for (let r = 0; r < 3; r++) for (const s of [1, -1]) { A.push(col.map(c => s * c[r])); b.push(0); } [PULL, PULL, SIDE, SIDE, TWIST, TWIST].forEach((lim, i) => { A.push(col.map((_, j) => j === k + i ? 1 : 0)); b.push(lim); });
  return { torque: maximise([...pts.map(p => X(p.r, p.f)), ...Array(n - k).fill(0)], A, b) / 1000, flats };
}
