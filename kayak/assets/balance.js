// Balance model for the game: a kayak cross-section on moving water, with a paddler who leans
// at the hips. No DOM here, so it can be tested on its own.
//
// One equation of motion for every kind of water:
//
//     phi'' = -(g / k^2) * arm(psi, theta) - damp * (phi' - alpha')
//
// phi: kayak tilt, alpha: slope of the water surface under it, psi = phi - alpha: tilt relative
// to the water, theta: the paddler's lean relative to the kayak, k: roll radius of gyration.
// `arm` is the effective righting arm; GZ(psi, theta) below is the still-water righting arm of
// the hull's buoyancy about the combined centre of gravity, which moves sideways as the upper
// body (mass mu, centre l above the hips) leans. The kinds of water (see WATER):
//
// wave   A Gerstner (trochoidal) wave, an exact deep-water solution: every water particle moves in
//        a circle and crests sharpen as the wave steepens. The kayak is treated as small next to
//        the wavelength and rides one surface particle, where gravity plus the particle's own
//        acceleration is an apparent gravity exactly normal to the surface, of size gs*g. So
//            arm = gs * GZ
//        With steepness e = r*kappa and phase q = kappa*x0 - omega*t (omega^2 = g*kappa):
//            alpha = atan(e sin q / (1 - e cos q)),   gs = sqrt(1 - 2 e cos q + e^2)
// face   A wave face that stays put (the kayak is held on it and is not accelerating), so gravity
//        is truly vertical. Water pressure pushes normal to the surface; what holds the kayak
//        against sliding is taken to act along the surface at the centre of buoyancy. Those two
//        add up to a vertical force at B, so the arm is the true horizontal gap between B and G:
//            arm = GZ cos(alpha) - h sin(alpha)        h: height of G above B, normal to the surface
// flow   Flat water moving sideways past a kayak that holds its place.
// surf   A standing wave with water flowing up its face; the kayak is free to slide along it.
//        For both, the moving water presses on every wetted panel that faces upstream with the
//        pressure Cp * rho/2 * U^2 * cos^2(angle of incidence), Cp = 2 (Newtonian impact model),
//        which gives a force and a moment about G that depend on how the hull is tilted:
//            arm = GZ cos(alpha) + (Cp U|U| / 2) * M_G / (A g)     M_G: moment about G per unit pressure
//        In surf the same force, along the surface, is what holds the kayak up the face:
//            x'' = [ (Cp U|U| / 2) F_s / A - g sin(slope) ] cos(slope)
// Not modelled: the hull's effect on the water, breaking crests, lift changing the draft.
import { float, rotate } from './hydro.js';

export const RAD = Math.PI / 180;
export const P = {
  M: 95, mu: 50, mb: 45,       // kg: total, upper body, kayak + hips and legs
  l: 0.32,                     // m: hips to the upper body's centre of mass
  k: 0.45, g: 9.81, damp: 1.2, // roll radius of gyration (m), gravity, roll damping (1/s)
  leanRate: 46 * RAD, leanMax: 45 * RAD,
  run: 12,                     // s: length of one go
  tilt0: 1 * RAD,              // every go starts a degree off level, so an unstable hull shows itself
  Cp: 2,                       // Newtonian impact: a panel square to the flow feels rho*U^2
};
/** Kinds of water. wave: steepness e, period T (s). face: slope (deg). flow: speed U (m/s). surf: U, wave height H and length L (m). */
export const WATER = {
  flat:    { kind: 'wave', e: 0, T: 2 },
  small:   { kind: 'wave', e: 0.1, T: 2 },        // 6.2 m long, 20 cm high
  medium:  { kind: 'wave', e: 0.3, T: 2 },        // 60 cm high
  large:   { kind: 'wave', e: 0.6, T: 2 },        // 1.2 m high
  chop:    { kind: 'wave', e: 0.22, T: 1.1 },     // wind chop: 1.9 m long, 13 cm high
  swell:   { kind: 'wave', e: 0.2, T: 6, follow: true },   // ocean swell: 56 m long, 5.4 m high
  face:    { kind: 'face', slope: 25 },
  current: { kind: 'flow', U: 3 },
  surf:    { kind: 'surf', U: 2.4, H: 1, L: 4 },
};

export function makeHull(poly, A, kg) {
  let depth = 0;
  for (const p of poly) depth = Math.max(depth, p[1]);
  const zh = 0.2 * depth;                                   // hips: a seat low in the hull
  const zb = (P.M * kg - P.mu * (zh + P.l)) / P.mb;         // so that sitting upright the CG is at kg
  // Per degree of relative tilt: centre of buoyancy, and the moving water's force and moment.
  const B = [], flowP = [], flowN = [];
  const press = wet => {                                    // water coming from -y: sum over upstream-facing panels, per unit pressure
    let area = 0, zTop = -Infinity, Fy = 0, Fz = 0, Mo = 0;
    for (let i = 0, j = wet.length - 1; i < wet.length; j = i++) { area += wet[j][0] * wet[i][1] - wet[i][0] * wet[j][1]; zTop = Math.max(zTop, wet[i][1]); }
    const ccw = area > 0 ? 1 : -1;
    for (let i = 0, j = wet.length - 1; i < wet.length; j = i++) {
      const a = wet[j], b = wet[i], dy = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dy, dz);
      if (len < 1e-9 || (zTop - a[1] < 1e-7 && zTop - b[1] < 1e-7)) continue;      // skip the waterline itself
      const ny = (ccw * dz) / len, nz = (-ccw * dy) / len;                           // outward normal
      if (ny >= 0) continue;                                                         // faces downstream
      const f = ny * ny * len, fy = -ny * f, fz = -nz * f, my = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      Fy += fy; Fz += fz; Mo += my * fz - mz * fy;                                   // moment about the keel origin, anticlockwise
    }
    return [Fy, Fz, Mo];
  };
  for (let d = 0; d <= 180; d++) {
    const fl = float(poly, A, kg, d * RAD);
    B.push(fl.B);
    flowP.push(press(fl.wet));
    flowN.push(press(fl.wet.map(([y, z]) => [-y, z])));     // the mirror image stands in for tilt -d
  }
  const lerp = (t, psi) => { const d = Math.min(180, Math.abs(psi) / RAD), i = Math.min(179, Math.floor(d)), u = d - i; return t[i].map((v, n) => v + (t[i + 1][n] - v) * u); };
  const Bof = psi => { const [y, z] = lerp(B, psi); return [psi < 0 ? -y : y, z]; };
  const cg = theta => [(P.mu * P.l * Math.sin(theta)) / P.M, (P.mb * zb + P.mu * (zh + P.l * Math.cos(theta))) / P.M];
  /** Still-water righting arm. */
  const gz = (psi, theta) => Bof(psi)[0] - rotate(cg(theta), psi)[0];
  /** Height of G above B, measured normal to the water surface. */
  const hgt = (psi, theta) => rotate(cg(theta), psi)[1] - Bof(psi)[1];
  /** Moving water (from -y if dir > 0): [force along the surface, force normal to it, moment about G turning the kayak back against positive tilt], per unit pressure. */
  const flow = (psi, theta, dir = 1) => {
    const [Fy, Fz, Mo] = lerp(dir > 0 ? (psi < 0 ? flowN : flowP) : psi < 0 ? flowP : flowN, psi), G = rotate(cg(theta), psi);
    const fy = dir > 0 ? Fy : -Fy, mo = dir > 0 ? Mo : -Mo;
    return [fy, Fz, mo - (G[0] * Fz - G[1] * fy)];
  };
  return { poly, A, kg, zh, zb, depth, cg, gz, hgt, flow, Bof };
}

/** The water at time t for the kayak whose rest position is x0 (m); s is the kayak's state (surf needs s.x, s.v). Everything builds up over the first two seconds. */
export function water(w, t, x0 = 0, s) {
  const ramp = Math.min(1, t / 2);
  if (w.kind === 'wave') {
    const om = (2 * Math.PI) / w.T, kap = (om * om) / P.g, e = w.e * ramp, q = kap * x0 - om * t, sn = Math.sin(q), c = Math.cos(q), n = 1 - 2 * e * c + e * e;
    return { kind: 'wave', alpha: Math.atan2(e * sn, 1 - e * c), rate: (-om * e * (c - e)) / n, gs: Math.sqrt(n), dx: (-e / kap) * sn, dy: (e / kap) * c, kap, om, e, U: 0 };
  }
  if (w.kind === 'face') return { kind: 'face', alpha: w.slope * RAD * ramp, rate: 0, gs: 1, dx: 0, dy: 0, U: 0 };
  if (w.kind === 'flow') return { kind: 'flow', alpha: 0, rate: 0, gs: 1, dx: 0, dy: 0, U: w.U * ramp };
  // surf: surface height -(H/2) cos(2 pi x / L): trough at x = 0, crest at x = L/2, water flowing towards +x.
  const x = s?.x ?? w.L / 4, v = s?.v ?? 0, kk = (2 * Math.PI) / w.L, amp = (w.H / 2) * ramp, m = amp * kk * Math.sin(kk * x), gamma = Math.atan(m);
  return { kind: 'surf', alpha: -gamma, rate: (-(amp * kk * kk * Math.cos(kk * x)) / (1 + m * m)) * v, gs: 1, dx: 0, dy: -amp * Math.cos(kk * x), U: w.U * ramp - v, gamma, amp, kk };
}

/** Effective righting arm (m) of `hull` on water state E, at relative tilt psi with the paddler leaning theta. */
export function arm(hull, E, psi, theta) {
  if (E.kind === 'wave') return E.gs * hull.gz(psi, theta);
  if (E.kind === 'face') return hull.gz(psi, theta) * Math.cos(E.alpha) - hull.hgt(psi, theta) * Math.sin(E.alpha);
  return hull.gz(psi, theta) * Math.cos(E.alpha) + (0.5 * P.Cp * E.U * Math.abs(E.U) * hull.flow(psi, theta, Math.sign(E.U) || 1)[2]) / (hull.A * P.g);
}

/** Advance the kayak state s = { phi, rate, x, v } by dt with the paddler at lean theta. Returns the water state used. */
export function step(hull, s, theta, w, t, dt, x0 = 0) {
  const E = water(w, t, x0, s), psi = s.phi - E.alpha;
  s.rate += (-(P.g / (P.k * P.k)) * arm(hull, E, psi, theta) - P.damp * (s.rate - E.rate)) * dt;
  s.phi += s.rate * dt;
  if (E.kind === 'surf') {
    const push = (0.5 * P.Cp * E.U * Math.abs(E.U) * hull.flow(psi, theta, Math.sign(E.U) || 1)[0] * (Math.sign(E.U) || 1)) / hull.A;
    s.v += (push - P.g * Math.sin(E.gamma)) * Math.cos(E.gamma) * dt;
    s.x += s.v * dt;
  }
  return E;
}

/** How far the kayak can tilt (relative to the water) to each side before it capsizes, on water state E with the paddler leaning theta. Radians, [to negative, to positive]; pi if there is no limit that side. */
export function limits(hull, E, theta) {
  return [-1, 1].map(sg => {
    let seen = false, prev = 0;
    for (let d = 0; d <= 150; d++) {
      const v = sg * arm(hull, E, sg * d * RAD, theta);
      if (v > 1e-5) seen = true;
      else if (seen) return (d - 1 + prev / (prev - v)) * RAD;
      prev = v;
    }
    return seen ? Math.PI : 0;
  });
}

/** The perfectly stable paddler: the lean that cancels every tilting moment and eases the kayak to the tilt `target`. */
export function ideal(hull, s, w, t, x0 = 0, target = 0) {
  const E = water(w, t, x0, s), psi = s.phi - E.alpha;
  const want = ((P.k * P.k) / P.g) * (25 * (s.phi - target) + 10 * s.rate - P.damp * (s.rate - E.rate));
  let lo = -P.leanMax, hi = P.leanMax;
  if (arm(hull, E, psi, lo) <= want) return lo;
  if (arm(hull, E, psi, hi) >= want) return hi;
  for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (arm(hull, E, psi, mid) > want) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
