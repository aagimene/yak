// Balance model for the game: a kayak cross-section riding beam waves, with a paddler who
// leans at the hips. No DOM here, so it can be tested on its own.
//
// The wave is a Gerstner (trochoidal) wave, an exact solution for deep water: every water
// particle moves in a circle, and crests get sharper as the wave gets steeper. The kayak is
// treated as small next to the wavelength and rides one surface particle. For that particle
// gravity and its own acceleration add up to an apparent gravity that is exactly normal to
// the water surface, with size g_eff. So the hull floats as it would in still water, at the
// relative tilt psi = phi - alpha (alpha: the wave slope), in gravity g_eff:
//
//     phi'' = -(g_eff / k^2) * GZ(psi, theta) - damp * (phi' - alpha')
//
// phi: kayak tilt, theta: the paddler's lean relative to the kayak, k: roll radius of gyration.
// GZ is the righting arm of the hull's buoyancy about the combined centre of gravity, which
// moves sideways as the upper body (mass mu, centre l above the hips) leans.
// With steepness e = r*kappa (circle radius times wavenumber) and phase q = kappa*x0 - omega*t:
//     alpha = atan(e sin q / (1 - e cos q)),   g_eff = g sqrt(1 - 2 e cos q + e^2),   omega^2 = g kappa
// Not modelled: the hull's own effect on the wave, breaking crests, sway and heave lag.
import { float } from './hydro.js';

export const RAD = Math.PI / 180;
export const P = {
  M: 95, mu: 50, mb: 45,       // kg: total, upper body, kayak + hips and legs
  l: 0.32,                     // m: hips to the upper body's centre of mass
  k: 0.45, g: 9.81, damp: 1.2, // roll radius of gyration (m), gravity, roll damping (1/s)
  leanRate: 46 * RAD, leanMax: 45 * RAD,
  period: 2, run: 12,          // s: wave period, length of one go
  tilt0: 1 * RAD,              // every go starts a degree off level, so an unstable hull shows itself
};
export const OMEGA = (2 * Math.PI) / P.period, KAPPA = (OMEGA * OMEGA) / P.g;    // rad/s, rad/m (wavelength 6.2 m)
/** Wave steepness e for each size. Crest-to-trough height is 2e/KAPPA: 20 cm, 60 cm, 1.2 m. */
export const WAVES = { flat: 0, small: 0.1, medium: 0.30, large: 0.6 };

export function makeHull(poly, A, kg) {
  let depth = 0;
  for (const p of poly) depth = Math.max(depth, p[1]);
  const zh = 0.2 * depth;                                   // hips: a seat low in the hull
  const zb = (P.M * kg - P.mu * (zh + P.l)) / P.mb;         // so that sitting upright the CG is at kg
  const table = Array.from({ length: 181 }, (_, d) => float(poly, A, kg, d * RAD).B[0]);
  const By = psi => {
    const d = Math.min(180, Math.abs(psi) / RAD), i = Math.min(179, Math.floor(d)), v = table[i] + (table[i + 1] - table[i]) * (d - i);
    return psi < 0 ? -v : v;
  };
  const cg = theta => [(P.mu * P.l * Math.sin(theta)) / P.M, (P.mb * zb + P.mu * (zh + P.l * Math.cos(theta))) / P.M];
  const gz = (psi, theta) => { const [y, z] = cg(theta); return By(psi) - (y * Math.cos(psi) + z * Math.sin(psi)); };
  /** The lean that makes the righting arm equal `want` (0: centre of gravity in line with buoyancy). */
  const perfect = (psi, want = 0) => {
    let lo = -P.leanMax, hi = P.leanMax;
    if (gz(psi, lo) <= want) return lo;
    if (gz(psi, hi) >= want) return hi;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (gz(psi, mid) > want) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  /** How far the kayak can tilt (relative to the water) to each side before it capsizes, with the paddler leaning theta. Radians, [to negative, to positive]. */
  const limits = theta => [-1, 1].map(sg => {
    let seen = false, prev = 0;
    for (let d = 0; d <= 150; d++) {
      const v = sg * gz(sg * d * RAD, theta);
      if (v > 1e-5) seen = true;
      else if (seen) return (d - 1 + prev / (prev - v)) * RAD;
      prev = v;
    }
    return seen ? Math.PI : 0;
  });
  return { poly, A, kg, zh, zb, depth, By, cg, gz, perfect, limits };
}

/** The wave at time t for the particle whose rest position is x0 (m). Builds up over the first two seconds. */
export function wave(e0, t, x0 = 0) {
  const e = e0 * Math.min(1, t / 2), q = KAPPA * x0 - OMEGA * t, s = Math.sin(q), c = Math.cos(q), n = 1 - 2 * e * c + e * e;
  return {
    alpha: Math.atan2(e * s, 1 - e * c),            // slope of the surface, positive = right side down
    rate: (-OMEGA * e * (c - e)) / n,
    geff: P.g * Math.sqrt(n),
    dx: (-e / KAPPA) * s, dy: (e / KAPPA) * c,      // where the particle is, relative to rest (m, y up)
  };
}

/** Advance the kayak state s = { phi, rate } by dt with the paddler at lean theta. */
export function step(hull, s, theta, e0, t, dt, x0 = 0) {
  const w = wave(e0, t, x0);
  s.rate += (-(w.geff / (P.k * P.k)) * hull.gz(s.phi - w.alpha, theta) - P.damp * (s.rate - w.rate)) * dt;
  s.phi += s.rate * dt;
  return s;
}

/** The perfectly stable paddler: the lean that cancels every tilting moment and eases the kayak back to level. */
export function ideal(hull, s, e0, t, x0 = 0) {
  const w = wave(e0, t, x0);
  return hull.perfect(s.phi - w.alpha, ((P.k * P.k) / w.geff) * (25 * s.phi + 10 * s.rate - P.damp * (s.rate - w.rate)));
}
