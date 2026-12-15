// 2-D hydrostatics of one hull cross-section (a prism of unit length). SI units.
//
// Body frame: origin at the keel K, y to starboard, z up.
// A section is a closed polygon [[y, z], ...]. The hull floats with a fixed
// submerged area A = m / (rho * L); heel phi (radians) rotates the top
// towards +y. The righting arm GZ is the horizontal distance from the centre
// of gravity G to the line of buoyancy through B: positive = pushes back upright.

/** Family of sections: half-beam b, depth d, bottom exponent e
 *  (1 = round, <1 = flat/boxy, 2 = straight vee), top = 0 flat deck .. 1 round (a log). */
export function section({ b, d, e, top = 0 }, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) {                       // bottom: starboard gunwale -> keel -> port gunwale
    const t = (Math.PI * i) / n, c = Math.cos(t), s = Math.sin(t);
    pts.push([b * Math.sign(c) * Math.abs(c) ** e, d * (1 - s ** e)]);
  }
  for (let i = 1; i < n; i++) {                        // top: port gunwale -> starboard gunwale
    const t = (Math.PI * i) / n;
    pts.push([-b * Math.cos(t), d + top * d * Math.sin(t)]);
  }
  return pts;
}

export const rotate = ([y, z], phi) => {
  const c = Math.cos(phi), s = Math.sin(phi);
  return [y * c + z * s, -y * s + z * c];
};

function areaCentroid(p) {
  let a = 0, cy = 0, cz = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const w = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += w; cy += (p[j][0] + p[i][0]) * w; cz += (p[j][1] + p[i][1]) * w;
  }
  a /= 2;
  return Math.abs(a) < 1e-12 ? { a: 0, y: 0, z: 0 } : { a: Math.abs(a), y: cy / (6 * a), z: cz / (6 * a) };
}

/** Part of polygon p below the horizontal line z = h. */
export function clipBelow(p, h) {
  const out = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[j], b = p[i], ain = a[1] <= h, bin = b[1] <= h;
    if (ain !== bin) { const t = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), h]); }
    if (bin) out.push(b);
  }
  return out;
}

/** Float the section at heel phi. Returns everything in the earth frame (origin still K). */
export function float(poly, A, kg, phi) {
  const p = poly.map(q => rotate(q, phi));
  let lo = Infinity, hi = -Infinity;
  for (const q of p) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
  const total = areaCentroid(p).a, zLo = lo, zHi = hi;
  const sinks = A >= total;
  if (!sinks) for (let i = 0; i < 40; i++) {            // bisection on the waterline height
    const mid = (lo + hi) / 2;
    if (areaCentroid(clipBelow(p, mid)).a < A) lo = mid; else hi = mid;
  }
  const h = sinks ? zHi : (lo + hi) / 2;
  const wet = clipBelow(p, h), B = areaCentroid(wet), G = rotate([0, kg], phi);
  return { poly: p, wet, h, B: [B.y, B.z], G, gz: B.y - G[0], sinks, zLo, zHi };
}

/** Righting-arm curve: [{deg, gz}] from 0 to maxDeg. */
export function gzCurve(poly, A, kg, maxDeg = 180, step = 2) {
  const out = [];
  for (let deg = 0; deg <= maxDeg; deg += step) out.push({ deg, gz: float(poly, A, kg, (deg * Math.PI) / 180).gz });
  return out;
}

/** First angle where the arm turns negative: the tilt at which the hull capsizes.
 *  0 if it is unstable from upright, null if it never turns negative. */
export function capsizeAngle(curve) {
  if (curve.length > 1 && curve[1].gz < 0) return 0;
  for (let i = 2; i < curve.length; i++) {
    const a = curve[i - 1], b = curve[i];
    if (a.gz >= 0 && b.gz < 0) return a.deg + ((b.deg - a.deg) * a.gz) / (a.gz - b.gz);
  }
  return null;
}
