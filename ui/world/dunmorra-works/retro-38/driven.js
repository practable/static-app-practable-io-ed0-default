/* Tools with a motor: the axis of a spinning part, how fast its edge goes, and how quickly it cuts. mm, N, N·m, W, rpm. No picture and no page here, so it can be tested on its own. */
const TAU = Math.PI * 2;
export const edgeSpeed = (d, rpm) => Math.PI * d / 1000 * rpm / 60; // m/s, from the diameter in mm
export const DISC = { rated: 80, force: .4, energy: 20 }; // assumed: a common 80 m/s rating, tangential force over push, and J to remove a mm³ of hardened steel with a thin cutting disc

/* the axis of a disc from its corners alone. A turned part looks the same all round, so two of its principal widths match and the odd one out is the axis. sure: 0 is a ball or a cube, 1 a thin disc or a long rod */
export function spinAxis(p) {
  const n = p.length / 3, c = [0, 0, 0]; for (let i = 0; i < p.length; i++) c[i % 3] += p[i] / n;
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) m[a][b] += (p[i * 3 + a] - c[a]) * (p[i * 3 + b] - c[b]) / n;
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let k = 0; k < 40; k++) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(m[a][b]) < 1e-12) continue; const t = .5 * Math.atan2(2 * m[a][b], m[a][a] - m[b][b]), C = Math.cos(t), S = Math.sin(t); for (let i = 0; i < 3; i++) { const x = m[i][a], y = m[i][b]; m[i][a] = C * x + S * y; m[i][b] = C * y - S * x; } for (let i = 0; i < 3; i++) { const x = m[a][i], y = m[b][i]; m[a][i] = C * x + S * y; m[b][i] = C * y - S * x; } for (let i = 0; i < 3; i++) { const x = v[i][a], y = v[i][b]; v[i][a] = C * x + S * y; v[i][b] = C * y - S * x; } }
  const w = [0, 1, 2].map(i => Math.sqrt(Math.max(0, m[i][i]))), big = Math.max(...w) || 1, k = [0, 1, 2].map(i => { const [a, b] = [0, 1, 2].filter(j => j !== i); return { i, same: Math.abs(w[a] - w[b]) / big, odd: Math.abs(w[i] - (w[a] + w[b]) / 2) / big }; }).sort((a, b) => (a.same - a.odd) - (b.same - b.odd))[0];
  const axis = v.map(r => r[k.i]); let r = 0; for (let i = 0; i < n; i++) { const q = [0, 1, 2].map(a => p[i * 3 + a] - c[a]), h = q[0] * axis[0] + q[1] * axis[1] + q[2] * axis[2]; r = Math.max(r, Math.hypot(...q.map((x, a) => x - h * axis[a]))); }
  return { axis, centre: c, d: r * 2, sure: Math.max(0, Math.min(1, k.odd - k.same)) }; }

/* a motor by its free speed and stall torque. Torque falls in a straight line between them, so most power comes at half speed. gear: motor turns for one of the disc. dial: 0 to 1 */
export const torqueAt = (mo, rpm, dial = 1) => Math.max(0, mo.stall * (dial - rpm / mo.free));
/* one step: the disc's speed after dt with this push on the work, and what came off it */
export function run(s, { motor, gear = 1, eff = .9, d, kerf, inertia, push = 0, dial = 1, on = true, disc = DISC }, dt) {
  const w = s.rpm * TAU / 60, drive = on ? torqueAt(motor, s.rpm * gear, dial) * gear * eff : 0, grip = s.rpm > 1 ? disc.force * push * d / 2000 : 0, rub = s.rpm > 1 ? .02 : 0, n = Math.max(0, w + (drive - grip - rub) / inertia * dt), rpm = n * 60 / TAU, power = grip * (w + n) / 2, off = power * dt / disc.energy;
  return { rpm, v: edgeSpeed(d, rpm), power, cut: (s.cut || 0) + off, deep: (s.deep || 0) + off / kerf, burst: edgeSpeed(d, rpm) > disc.rated, bogged: on && push > 0 && rpm < 200 }; }
/* a disc's inertia, solid, from its size */
export const discInertia = (d, t, rho = 2500) => .5 * rho * Math.PI * (d / 2000) ** 2 * t / 1000 * (d / 2000) ** 2;
/* cut through a round bar: seconds, or null if it never gets there */
export function through(bar, o, most = 120) { let s = { rpm: 0 }, t = 0; for (; t < 2; t += .001) { s = run(s, { ...o, push: 0 }, .001); if (s.burst) return { burst: true, t }; } const free = s.rpm, area = Math.PI * bar * bar / 4; for (t = 0; t < most; t += .001) { s = run(s, o, .001); if (s.bogged) return { bogged: true, t, free }; if (s.deep >= area) return { t, free, rpm: s.rpm, power: s.power }; } return { slow: true, free, rpm: s.rpm }; }
