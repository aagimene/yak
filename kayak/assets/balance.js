// Balance model for the game: a kayak cross-section in beam waves, with a paddler who
// leans at the hips. No DOM here, so it can be tested on its own.
//
// The wave is long compared with the kayak, so locally the water is a plane tilted by the
// wave slope alpha(t), and apparent gravity is normal to it. In that tilted frame the hull
// floats exactly as in still water at the relative tilt psi = phi - alpha:
//
//     phi'' = -(g / k^2) * GZ(psi, theta) - damp * (phi' - alpha')
//
// phi: kayak tilt, theta: the paddler's lean relative to the kayak, k: roll radius of gyration.
// GZ is the righting arm of the hull's buoyancy about the combined centre of gravity, which
// moves sideways as the upper body (mass mu, centre l above the hips) leans.
import { float } from './hydro.js';

export const RAD = Math.PI / 180;
export const P = {
  M: 95, mu: 50, mb: 45,       // kg: total, upper body, kayak + hips and legs
  l: 0.32,                     // m: hips to the upper body's centre of mass
  k: 0.45, g: 9.81, damp: 2.5,  // roll radius of gyration (m), gravity, roll damping (1/s)
  leanRate: 46 * RAD, leanMax: 45 * RAD,
  period: 4, run: 20,          // s: wave period, length of one go
  wobble: 0.006,               // m: the paddler's own side-to-side sway (strokes, breathing)
};
export const WAVES = { small: 5, medium: 10, large: 18 };   // wave slope amplitude, degrees

export function makeHull(poly, A, kg) {
  let depth = 0;
  for (const p of poly) depth = Math.max(depth, p[1]);
  const zh = 0.2 * depth;                                   // hips: a seat low in the hull
  const zb = (P.M * kg - P.mu * (zh + P.l)) / P.mb;         // so that sitting upright the CG is at kg
  const table = Array.from({ length: 181 }, (_, d) => float(poly, A, kg, d * RAD).B[0]);
  const By = psi => {
    let d = Math.abs(psi) / RAD;
    d = Math.min(180, d);
    const i = Math.min(179, Math.floor(d)), v = table[i] + (table[i + 1] - table[i]) * (d - i);
    return psi < 0 ? -v : v;
  };
  const cg = (theta, dy = 0) => [(P.mu * P.l * Math.sin(theta)) / P.M + dy, (P.mb * zb + P.mu * (zh + P.l * Math.cos(theta))) / P.M];
  const gz = (psi, theta, dy = 0) => { const [y, z] = cg(theta, dy); return By(psi) - (y * Math.cos(psi) + z * Math.sin(psi)); };
  /** The lean that makes the righting arm equal `want` (0: centre of gravity in line with buoyancy). */
  const perfect = (psi, dy = 0, want = 0) => {
    let lo = -P.leanMax, hi = P.leanMax;
    if (gz(psi, lo, dy) <= want) return lo;
    if (gz(psi, hi, dy) >= want) return hi;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (gz(psi, mid, dy) > want) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  return { poly, A, kg, zh, zb, depth, By, cg, gz, perfect };
}

/** Wave slope (rad) and its rate at time t; eases in over the first two seconds. */
export function wave(ampDeg, t) {
  const w = (2 * Math.PI) / P.period, a = ampDeg * RAD, r = Math.min(1, t / 2), rd = t < 2 ? 0.5 : 0;
  return { alpha: a * r * Math.sin(w * t), rate: a * (r * w * Math.cos(w * t) + rd * Math.sin(w * t)) };
}
export const wobble = t => P.wobble * (0.6 * Math.sin(1.3 * t + 1) + 0.4 * Math.sin(2.9 * t));

/** Advance the kayak state s = { phi, rate } by dt with the paddler at lean theta. */
export function step(hull, s, theta, ampDeg, t, dt) {
  const { alpha, rate } = wave(ampDeg, t);
  const acc = -(P.g / (P.k * P.k)) * hull.gz(s.phi - alpha, theta, wobble(t)) - P.damp * (s.rate - rate);
  s.rate += acc * dt;
  s.phi += s.rate * dt;
  return s;
}

/** The perfectly stable paddler: the lean that cancels every tilting moment and eases the kayak back to level. */
export function ideal(hull, s, ampDeg, t) {
  const { alpha, rate } = wave(ampDeg, t);
  const want = ((P.k * P.k) / P.g) * (25 * s.phi + 10 * s.rate - P.damp * (s.rate - rate));
  return hull.perfect(s.phi - alpha, wobble(t), want);
}

/** 0-100: how much of the waves' rocking was cancelled (measured against waves of at least 8 degrees), scaled down if the go ended in a capsize. */
export function score(sumSq, n, ampDeg, survived) {
  const rms = Math.sqrt(sumSq / Math.max(1, n)), ref = (Math.max(ampDeg, 8) * RAD) / Math.SQRT2;
  return Math.round(100 * Math.max(0, 1 - rms / ref) * Math.min(1, survived / P.run));
}
