// Illustrative prismatic sections (not measured boats). b half-beam, d depth,
// e bottom exponent, top 1 = round log, kg centre of gravity above keel, A submerged area (m^2).
// A shape with `pts` is given directly as starboard points from keel to gunwale.
import { section } from './hydro.js';

export const SHAPES = {
  log:  { b: 0.20, d: 0.20, e: 1.0,  top: 1, kg: 0.50, A: 0.075 },
  boat: { b: 0.27, d: 0.30, e: 1.0,  top: 0, kg: 0.22, A: 0.060 },
  half: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.30, A: 0.032 },
  tall: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.46, A: 0.032 },
  flat: { b: 0.34, d: 0.20, e: 0.5,  top: 0, kg: 0.30, A: 0.032 },
  vee:  { b: 0.27, d: 0.34, e: 2.0,  top: 0, kg: 0.30, A: 0.032 },
  rec:  { b: 0.37, d: 0.30, e: 0.55, top: 0, kg: 0.28, A: 0.035 },
  sea:  { b: 0.275, d: 0.26, e: 0.8, top: 0, kg: 0.25, A: 0.032 },
  k1:   { b: 0.21, d: 0.19, e: 0.85, top: 0, kg: 0.21, A: 0.030 },
  // Primary stability: a flat bottom. Secondary stability: a round bottom, a hard chine, and a deep flared vee.
  // The last two are slightly unstable upright and settle a few degrees to one side.
  barge: { b: 0.34, d: 0.22, e: 0.3, top: 0, kg: 0.27, A: 0.035 },
  round: { b: 0.30, d: 0.26, e: 1.0, top: 0, kg: 0.255, A: 0.032 },
  chine: { pts: [[0, 0], [0.12, 0.013], [0.245, 0.14], [0.355, 0.262]], kg: 0.257, A: 0.032 },
  deepv: { pts: [[0, 0], [0.306, 0.23], [0.356, 0.355]], kg: 0.289, A: 0.032 },
  // A half circle with a low centre of gravity: the righting arm changes as slowly as it can.
  gentle: { b: 0.27, d: 0.27, e: 1.0, top: 0, kg: 0.25, A: 0.032 },
};
export const LABELS = { rec: 'recreational kayak', sea: 'sea kayak', k1: 'K1', gentle: 'lowest rate of change', barge: 'flat bottom', round: 'round bottom', chine: 'chines', deepv: 'deep vee keel' };

/** Closed polygon of a shape, starboard gunwale round the keel to port. */
export function hullPoly(key) {
  const s = SHAPES[key];
  return s.pts ? [...s.pts.slice().reverse(), ...s.pts.slice(1).map(([y, z]) => [-y, z])] : section(s);
}
