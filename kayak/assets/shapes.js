// Illustrative prismatic sections (not measured boats). b half-beam, d depth,
// e bottom exponent, top 1 = round log, kg centre of gravity above keel, A submerged area (m^2).
// A shape with `pts` is given directly as starboard points from keel to gunwale.
import { section } from './hydro.js';

export const SHAPES = {
  log:  { b: 0.20, d: 0.20, e: 1.0,  top: 1, kg: 0.32, A: 0.075 },
  boat: { b: 0.27, d: 0.30, e: 1.0,  top: 0, kg: 0.30, A: 0.060 },
  half: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.30, A: 0.032 },
  tall: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.46, A: 0.032 },
  flat: { b: 0.34, d: 0.20, e: 0.5,  top: 0, kg: 0.30, A: 0.032 },
  vee:  { b: 0.27, d: 0.34, e: 2.0,  top: 0, kg: 0.30, A: 0.032 },
  rec:  { b: 0.37, d: 0.30, e: 0.55, top: 0, kg: 0.28, A: 0.035 },
  sea:  { b: 0.275, d: 0.26, e: 0.8, top: 0, kg: 0.25, A: 0.032 },
  k1:   { b: 0.21, d: 0.19, e: 0.85, top: 0, kg: 0.21, A: 0.030 },
  // A narrow flat bottom with a wide shelf above it: the righting arm jumps, stalls, then climbs again.
  erratic: { pts: [[0, 0], [0.1, 0], [0.12, 0.1], [0.3, 0.12], [0.32, 0.26]], kg: 0.25, A: 0.032 },
  // A half circle with a low centre of gravity: the righting arm changes as slowly as it can.
  gentle: { b: 0.27, d: 0.27, e: 1.0, top: 0, kg: 0.25, A: 0.032 },
};
export const LABELS = { rec: 'recreational kayak', sea: 'sea kayak', k1: 'K1', erratic: 'erratic', gentle: 'lowest rate of change' };

/** Closed polygon of a shape, starboard gunwale round the keel to port. */
export function hullPoly(key) {
  const s = SHAPES[key];
  return s.pts ? [...s.pts.slice().reverse(), ...s.pts.slice(1).map(([y, z]) => [-y, z])] : section(s);
}
