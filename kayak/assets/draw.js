// SVG string builders shared by the story and the playground.
import { float, rotate, capsizeAngle } from './hydro.js';

export const INK = '#16181d', RESTORE = '#0072B2', CAPSIZE = '#D55E00', GRAV = '#C2255C';
export const HULLS = { rec: '#7B3FA0', sea: '#B8860B', k1: '#00875F', barge: '#A0522D', round: '#5E7D1E', chine: '#C2255C', deepv: '#0E7C86', gentle: '#3D5A80' };

const n1 = v => v.toFixed(1);
const poly = pts => (pts.length ? 'M' + pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'Z' : '');
const line = (a, b, attrs) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" ${attrs}/>`;

export function arrow(a, b, color, w = 4) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, h = Math.max(14, w * 3);
  const base = [b[0] - ux * h, b[1] - uy * h];
  const head = [b, [base[0] - uy * h * 0.5, base[1] + ux * h * 0.5], [base[0] + uy * h * 0.5, base[1] - ux * h * 0.5]];
  return line(a, base, `stroke="${color}" stroke-width="${w}" stroke-linecap="round"`) + `<path d="${poly(head)}" fill="${color}"/>`;
}

/** A little splash: strokes and droplets fanning up from (x, y). k scales it. */
export function splash(x, y, k = 1, color = '#3f8fc4') {
  let s = '';
  for (const [deg, len] of [[-64, 18], [-33, 28], [0, 34], [33, 28], [64, 18]]) {
    const r = (deg * Math.PI) / 180, sx = Math.sin(r), cy = -Math.cos(r), at = d => [x + sx * d * k, y + cy * d * k];
    s += line(at(8), at(8 + len), `stroke="${color}" stroke-width="${n1(Math.max(2, 5 * k))}" stroke-linecap="round"`) +
      `<circle cx="${n1(at(len + 19)[0])}" cy="${n1(at(len + 19)[1])}" r="${n1(Math.max(1.5, 3.4 * k))}" fill="${color}"/>`;
  }
  return s;
}

/** A rubber duck centred near (x, y); u is its size in px. up: with a little up arrow behind it. */
export function duck(x, yy, u, up = false) {
  const w = Math.max(1.2, u * 0.03);
  return `<ellipse cx="${n1(x + u * 0.08)}" cy="${n1(yy + u * 0.16)}" rx="${n1(u * 0.36)}" ry="${n1(u * 0.25)}" fill="#F6C945" stroke="#8a6a00" stroke-width="${n1(w)}"/>` +
    `<circle cx="${n1(x + u * 0.24)}" cy="${n1(yy - u * 0.12)}" r="${n1(u * 0.19)}" fill="#F6C945" stroke="#8a6a00" stroke-width="${n1(w)}"/>` +
    `<path d="M${n1(x + u * 0.41)} ${n1(yy - u * 0.14)}l${n1(u * 0.14)} ${n1(u * 0.05)}l${n1(-u * 0.14)} ${n1(u * 0.07)}Z" fill="#E8722A"/>` +
    `<circle cx="${n1(x + u * 0.27)}" cy="${n1(yy - u * 0.16)}" r="${n1(Math.max(1.4, u * 0.035))}" fill="${INK}"/>` +
    (up ? `<path d="M${n1(x - u * 0.24)} ${n1(yy - u * 0.02)}V${n1(yy - u * 0.42)}m${n1(-u * 0.11)} ${n1(u * 0.12)}l${n1(u * 0.11)} ${n1(-u * 0.13)}l${n1(u * 0.11)} ${n1(u * 0.13)}" fill="none" stroke="${RESTORE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : '');
}

/** A weight: a trapezoid with a handle and "kg" on it, centred on (x, y), s px wide. */
export function weight(x, y, s, color = GRAV) {
  return `<circle cx="${n1(x)}" cy="${n1(y - s * 0.36)}" r="${n1(s * 0.15)}" fill="none" stroke="${color}" stroke-width="${n1(s * 0.09)}"/>` +
    `<path d="M${n1(x - s * 0.5)} ${n1(y + s * 0.45)}H${n1(x + s * 0.5)}L${n1(x + s * 0.34)} ${n1(y - s * 0.25)}H${n1(x - s * 0.34)}Z" fill="${color}" stroke="${color}" stroke-width="${n1(s * 0.06)}" stroke-linejoin="round"/>` +
    `<text x="${n1(x)}" y="${n1(y + s * 0.3)}" text-anchor="middle" font-size="${n1(s * 0.42)}" font-weight="800" fill="#fff">kg</text>`;
}

/** Curved arrow showing which way the hull will turn next. dir > 0: clockwise on screen. */
function curl([cx, cy], dir, color) {
  const r = 30, pts = [];
  for (let i = 0; i <= 20; i++) {
    const a = (-90 + dir * (-70 + 140 * (i / 20))) * (Math.PI / 180);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const d = 'M' + pts.slice(0, -2).map(p => n1(p[0]) + ' ' + n1(p[1])).join('L');
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` + arrow(pts[17], pts[20], color, 5);
}

/**
 * One floating cross-section.
 * o: poly, A, kg, heel (rad), S (px/m), cx, wy (screen y of the water surface),
 *    seat (body z of the paddler's hips), color, and 0..1 opacities:
 *    paddler, legs, vec (B, G and their arrows), arm (righting arm), curl.
 *    lean: the paddler's upper body turned at the hips, radians relative to the hull.
 *    cells: the hull shell and the paddler as squares, each with a down arrow (weight).
 *    ducks: the submerged area as rubber ducks, each with an up arrow (buoyancy). The same ducks
 *    as upright, shifted to fill the submerged area at this tilt, so they slide over as the hull turns.
 *    cell: size of a square or duck in metres (default 0.06).
 *    gcol, bcol: fixed colours for gravity and buoyancy (default: ink, and blue or orange by the arm's sign).
 *    apart: px the two arrows are pushed sideways while one center is above the other, so they don't overlap.
 *    big: radius of the two center dots. vecW, vecLen: arrow width and length.
 *    spin: 0..1, a curved arrow from each center showing which way its force turns the hull.
 *    calloutAt [x, y]: where the "righting arm" caption sits (an arrow runs from it to the arm);
 *    label (bool) appends the arm's length to that caption.
 */
export function sectionSVG(o) {
  const fl = o.solve ? o.solve(o.heel) : float(o.poly, o.A, o.kg, o.heel);     // solve: another floating model (the 3-D loft)
  const X = ([y, z]) => [o.cx + o.S * y, o.wy - o.S * (z - fl.h)];
  const body = q => X(rotate(q, o.heel));
  const inv = ([sx, sy]) => rotate([(sx - o.cx) / o.S, (o.wy - sy) / o.S + fl.h], -o.heel);
  const color = o.color ?? INK;
  let s = '', tiltDeg = Math.abs((((o.heel * 180) / Math.PI) % 360 + 540) % 360 - 180);
  const under = tiltDeg > 90;                              // the paddler's head is under water

  if (o.paddler > 0.01) {
    // pb(y, up): a point of the paddler, y to the side and `up` above the hips, turned at the hips by o.lean.
    const z = o.seat, st = `stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"`, ln = o.lean ?? 0, cl = Math.cos(ln), sl = Math.sin(ln);
    const pb = (y, up) => body([y * cl + up * sl, z - y * sl + up * cl]);
    const head = pb(0, 0.6);
    s += `<g opacity="${o.paddler.toFixed(2)}">`;
    if (o.legs > 0.01) s += `<g opacity="${o.legs.toFixed(2)}">` + line(body([0, z]), body([0.21, z - 0.2]), st) + line(body([0, z]), body([-0.21, z - 0.2]), st) + '</g>';
    s += line(pb(0, 0), pb(0, 0.5), st);
    s += line(pb(0, 0.44), pb(0.2, 0.3), st) + line(pb(0, 0.44), pb(-0.2, 0.3), st);
    s += line(pb(-0.6, 0.3), pb(0.6, 0.3), `stroke="${INK}" stroke-width="3" stroke-linecap="round"`);
    for (const sg of [-1, 1]) s += line(pb(sg * 0.5, 0.3), pb(sg * 0.62, 0.3), `stroke="${INK}" stroke-width="11" stroke-linecap="round"`);
    s += `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="${n1(0.085 * o.S)}" fill="#fff" stroke="${INK}" stroke-width="5"/>`;
    // A face: happy the right way up, sad once the head is under water.
    const eye = y => { const q = pb(y, 0.618); return `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(0.011 * o.S)}" fill="${INK}"/>`; };
    const m = under ? [0.557, 0.592] : [0.578, 0.543], a = pb(-0.036, m[0]), c = pb(0, m[1]), b = pb(0.036, m[0]);
    s += eye(-0.03) + eye(0.03) + `<path d="M${n1(a[0])} ${n1(a[1])}Q${n1(c[0])} ${n1(c[1])} ${n1(b[0])} ${n1(b[1])}" fill="none" stroke="${INK}" stroke-width="${n1(Math.max(2, 0.008 * o.S))}" stroke-linecap="round"/></g>`;
  }

  s += `<path d="${poly(fl.poly.map(X))}" fill="#fff"/>`;
  s += `<path d="${poly(fl.wet.map(X))}" fill="${color}" opacity="0.22"/>`;
  s += `<path d="${poly(fl.poly.map(X))}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/>`;

  if (o.cells > 0.01 || o.ducks > 0.01) {
    const inside = (pts, [y, z]) => {
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[j], b = pts[i];
        if ((a[1] > z) !== (b[1] > z) && y < a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) hit = !hit;
      }
      return hit;
    };
    const grid = (c, y0, y1, z0, z1, keep) => {
      const out = [];
      for (let y = Math.ceil(y0 / c) * c; y < y1; y += c) for (let z = Math.floor(z0 / c) * c; z < z1; z += c) if (keep(y, z)) out.push([y, z]);
      return out;
    };
    const c = o.cell ?? 0.06;
    if (o.cells > 0.01) {
      // Squares sit in the hull's own frame and turn with it; their weight arrows always point down.
      const z = o.seat, px = c * o.S, deg = (o.heel * 180) / Math.PI;
      const man = [[-0.12, 0.12, z, z + 0.48], [-0.36, 0.36, z + 0.3, z + 0.36], [-0.09, 0.09, z + 0.5, z + 0.68]];   // torso, arms, head
      const shell = (y, zz) => { const k = [[y, zz], [y + c, zz], [y, zz + c], [y + c, zz + c]].filter(q => inside(o.poly, q)).length; return k > 0 && k < 4; };
      const isMan = (y, zz) => man.some(([a, b, lo, hi]) => y + c / 2 > a && y + c / 2 < b && zz + c / 2 > lo && zz + c / 2 < hi);
      s += `<g opacity="${o.cells.toFixed(2)}">`;
      for (const [y, zz] of grid(c, -0.6, 0.6, -0.1, z + 0.75, (y, q) => shell(y, q) || isMan(y, q))) {
        const [mx, my] = body([y + c / 2, zz + c / 2]);
        s += `<rect x="${n1(mx - px / 2 + 1.5)}" y="${n1(my - px / 2 + 1.5)}" width="${n1(px - 3)}" height="${n1(px - 3)}" rx="3" fill="#fff" stroke="${INK}" stroke-width="2" transform="rotate(${n1(deg)} ${n1(mx)} ${n1(my)})"/>` +
          `<path d="M${n1(mx)} ${n1(my - px * 0.24)}V${n1(my + px * 0.2)}m${n1(-px * 0.14)} ${n1(-px * 0.14)}l${n1(px * 0.14)} ${n1(px * 0.16)}l${n1(px * 0.14)} ${n1(-px * 0.16)}" fill="none" stroke="${o.gcol ?? INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      s += '</g>';
    }
    if (o.ducks > 0.01) {
      const u = c * o.S, up = o.solve ? o.solve(0) : float(o.poly, o.A, o.kg, 0);
      const chord = (pts, z) => {                          // left and right edge of a polygon at height z
        let lo = Infinity, hi = -Infinity;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[j], b = pts[i];
          if ((a[1] > z) !== (b[1] > z)) { const y = a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
        }
        return [lo, hi];
      };
      const low = pts => pts.reduce((m, q) => Math.min(m, q[1]), Infinity), z0 = low(up.wet), z1 = low(fl.wet);
      s += `<g opacity="${o.ducks.toFixed(2)}">`;
      for (const [y, zz] of grid(c, -0.6, 0.6, -0.3, up.h, (y, q) => inside(up.wet, [y + c / 2, q + c / 2]) && q + c * 0.8 < up.h)) {
        const zc = zz + c / 2, [l0, r0] = chord(up.wet, zc), zn = z1 + ((zc - z0) / (up.h - z0)) * (fl.h - z1), [l1, r1] = chord(fl.wet, zn);
        if (!isFinite(l1) || !isFinite(l0)) continue;
        const [x, yy] = X([l1 + ((y + c / 2 - l0) / (r0 - l0)) * (r1 - l1), zn]);
        s += duck(x, yy, u, true);
      }
      s += '</g>';
    }
  }

  const B = X(fl.B), G = X(fl.G), tone = fl.gz >= -1e-6 ? RESTORE : CAPSIZE;
  if (o.arm > 0.01) {
    const foot = [B[0], G[1]];
    s += `<g opacity="${o.arm.toFixed(2)}">` + line(B, foot, `stroke="${tone}" stroke-width="2" stroke-dasharray="5 5"`) +
      line(G, foot, `stroke="${tone}" stroke-width="9" stroke-linecap="round"`);
    if (o.calloutAt && Math.abs(fl.gz) > 5e-4) {
      const [tx, ty] = o.calloutAt, mid = [(G[0] + foot[0]) / 2, G[1]];
      const from = [tx, ty + 14], dx = mid[0] - from[0], dy = mid[1] - from[1], len = Math.hypot(dx, dy) || 1;
      const tip = [mid[0] - (dx / len) * 12, mid[1] - (dy / len) * 12];
      s += `<text x="${n1(tx)}" y="${n1(ty)}" text-anchor="middle" class="call" fill="${tone}">righting arm${o.label ? ` ${(Math.abs(fl.gz) * 100).toFixed(1)} cm` : ''}</text>` + arrow(from, tip, tone, 2.5) +
        (o.sign ? `<text x="${n1(tx)}" y="${n1(ty - 46)}" text-anchor="middle" class="sign" fill="${tone}">${fl.gz >= 0 ? '+' : '−'}</text>` : '');
    }
    s += '</g>';
  }
  if (o.vec > 0.01) {
    const len = (o.vecLen ?? 84) * Math.min(1, o.vec);    // the arrows grow from their point outwards
    const gc = o.gcol ?? INK, bc = o.bcol ?? tone, r = o.big ?? 8, w = o.vecW ?? 4;
    const off = o.apart ? o.apart * Math.max(0, 1 - Math.abs(B[0] - G[0]) / (2 * o.apart)) : 0;
    s += `<g opacity="${Math.min(1, o.vec * 2.5).toFixed(2)}">` + arrow([G[0] + off, G[1]], [G[0] + off, G[1] + len], gc, w) + arrow([B[0] - off, B[1]], [B[0] - off, B[1] - len], bc, w) +
      `<circle cx="${n1(G[0])}" cy="${n1(G[1])}" r="${r}" fill="${gc}" stroke="#fff" stroke-width="${o.big ? 3 : 0}"/><circle cx="${n1(B[0])}" cy="${n1(B[1])}" r="${r}" fill="${bc}" stroke="#fff" stroke-width="${o.big ? 3 : 0}"/>` +
      (o.big ? '' : `<text x="${n1(G[0] - 16)}" y="${n1(G[1] + 6)}" text-anchor="end" class="sym" fill="${gc}">G</text>` +
      `<text x="${n1(B[0] + 16)}" y="${n1(B[1] + 8)}" class="sym" fill="${bc}">B</text>`) + '</g>';
  }
  if (o.spin > 0.01) {
    // Each force turns the hull about the point midway between them: an arc from each center, the way it pushes.
    const M = [(B[0] + G[0]) / 2, (B[1] + G[1]) / 2], sep = B[0] - G[0], k = Math.min(1, Math.abs(sep) / 8), dir = sep < 0 ? 1 : -1;
    if (k > 0.05) {
      s += `<g opacity="${(o.spin * k).toFixed(2)}">`;
      for (const [P, c] of [[G, o.gcol ?? INK], [B, o.bcol ?? tone]]) {
        const rr = Math.hypot(P[0] - M[0], P[1] - M[1]), a0 = Math.atan2(P[1] - M[1], P[0] - M[0]), pts = [];
        for (let i = 0; i <= 20; i++) { const a = a0 + dir * (0.3 + 1.25 * (i / 20)); pts.push([M[0] + rr * Math.cos(a), M[1] + rr * Math.sin(a)]); }
        s += `<path d="M${pts.slice(0, -2).map(p => n1(p[0]) + ' ' + n1(p[1])).join('L')}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>` + arrow(pts[17], pts[20], c, 6);
      }
      s += '</g>';
    }
  }
  if (o.paddler > 0.01) {                                // the splash as the paddler goes in (or comes out)
    const k = Math.max(0, 1 - Math.abs(tiltDeg - 100) / 50);
    if (k > 0.02) s += `<g opacity="${Math.min(1, k * 1.6).toFixed(2)}">${splash(body([0, o.seat + 0.6])[0], o.wy, (o.S / 400) * (0.7 + 1.1 * k))}</g>`;
  }
  if (o.curl > 0.01 && Math.abs(fl.gz) > 1e-4) {
    s += `<g opacity="${o.curl.toFixed(2)}">${curl(o.curlAt, fl.gz >= 0 ? -1 : 1, tone)}</g>`;
  }
  return { svg: s, fl, X, body, inv };
}

/** Split a curve into runs of one sign, cutting exactly at the zero crossings. */
function runs(pts) {
  const out = [];
  let run = null;
  const start = (p, pos) => { run = { pos, pts: [p] }; out.push(run); };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], pos = p.gz >= 0;
    if (!run) start(p, pos);
    else if (pos === run.pos) run.pts.push(p);
    else {
      const a = pts[i - 1], z = { deg: a.deg + ((p.deg - a.deg) * a.gz) / (a.gz - p.gz), gz: 0 };
      run.pts.push(z);
      start(z, pos);
      run.pts.push(p);
    }
  }
  return out;
}

/**
 * Righting-arm chart, viewBox 0 0 520 H.
 * o: curves [{pts:[{deg,gz}], color, width, signed}], xmax, H (default 400),
 *    heel (deg|null, marker on the last curve), reveal (deg|null: draw the last curve only up to here),
 *    capsize (deg|null). zones: name the positive and negative parts of a signed curve.
 *    marks: 'capsize' | 'peak' | 'peakAngle' labels every curve; 'area' shades and totals the area under its positive part (cm x degrees).
 *    pulse: a pulsing ring on the heel marker (it can be dragged).
 *    bands: [{from, to, label, strong}] shaded ranges of tilt with a name. legend: [{label, color}].
 *    full: fit negative values too. floor: how far below zero the plot reaches, as a share of the peak (default 0.45). ylabel: y-axis title. revealAll: `reveal` applies to every curve.
 *    A signed curve is drawn in the restoring colour where the arm is
 *    positive and the capsizing colour where it is negative, matching the arm in the hull diagram.
 */
export function chartSVG(o) {
  const H = o.H ?? 400, L = 62, R = 500, T = 24, Bm = H - 52, xmax = o.xmax ?? 90;
  let top = 0.001, low = 0;
  for (const c of o.curves) for (const p of c.pts) if (p.deg <= xmax) { top = Math.max(top, p.gz); low = Math.min(low, p.gz); }
  top *= 1.18;
  const bot = o.full ? Math.min(low * 1.1, -0.1 * top) : -(o.floor ?? 0.45) * top;
  const x = deg => L + ((R - L) * deg) / xmax, y = gz => Bm - ((Bm - T) * (gz - bot)) / (top - bot);
  let s = '';
  const stepCm = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find(v => ((o.full ? top - bot : top) * 100) / v <= (o.full ? 9 : 6)) ?? 50;
  for (let i = o.full ? Math.ceil((bot * 100) / stepCm) : 0; i * stepCm <= top * 100; i++) {
    const cm = +(i * stepCm).toFixed(1);
    s += `<line x1="${L}" x2="${R}" y1="${n1(y(cm / 100))}" y2="${n1(y(cm / 100))}" stroke="#d9d6cf" stroke-width="1"/>` +
      `<text x="${L - 10}" y="${n1(y(cm / 100) + 5)}" text-anchor="end" class="tick">${cm}</text>`;
  }
  for (let deg = 0; deg <= xmax; deg += xmax > 90 ? 45 : 30) s += `<text x="${n1(x(deg))}" y="${Bm + 24}" text-anchor="middle" class="tick">${deg}°</text>`;
  s += `<text x="${L - 46}" y="${(T + Bm) / 2}" text-anchor="middle" class="axis" transform="rotate(-90 ${L - 46} ${(T + Bm) / 2})">${o.ylabel ?? 'righting arm (cm)'}</text>` +
    `<text x="${(L + R) / 2}" y="${Bm + 46}" text-anchor="middle" class="axis">tilt</text>`;
  for (const b of o.bands ?? []) {
    s += `<rect x="${n1(x(b.from))}" y="${T}" width="${n1(x(b.to) - x(b.from))}" height="${Bm - T}" fill="${INK}" opacity="${b.strong ? 0.13 : 0.04}"/>` +
      `<text x="${n1(x(b.from) + 8)}" y="${Bm - 12}" class="zone" fill="${INK}" opacity="${b.strong ? 1 : 0.3}">${b.label}</text>`;
  }
  const id = `plot${H}`, path = pts => 'M' + pts.map(p => n1(x(p.deg)) + ' ' + n1(y(p.gz))).join('L');
  s += `<clipPath id="${id}"><rect x="${L}" y="${T - 6}" width="${R - L + 4}" height="${Bm - T + 6}"/></clipPath><g clip-path="url(#${id})">`;
  o.curves.forEach((c, ci) => {
    const lim = (o.revealAll || ci === o.curves.length - 1) && o.reveal != null ? o.reveal : xmax;
    const pts = c.pts.filter(p => p.deg <= lim && p.deg <= xmax);
    if (pts.length < 2) return;
    const st = `fill="none" stroke-width="${c.width ?? 4}" stroke-linejoin="round" stroke-linecap="round"`;
    if (!c.signed) { s += `<path d="${path(pts)}" stroke="${c.color}" ${st}/>`; return; }
    for (const r of runs(pts)) {
      const col = r.pos ? RESTORE : CAPSIZE, a = r.pts[0], b = r.pts[r.pts.length - 1];
      s += `<path d="${path(r.pts)}L${n1(x(b.deg))} ${n1(y(0))}L${n1(x(a.deg))} ${n1(y(0))}Z" fill="${col}" opacity="0.16"/><path d="${path(r.pts)}" stroke="${col}" ${st}/>`;
    }
  });
  if (o.fill) for (const c of o.curves) {                  // the area under each curve across one range of tilt
    const pts = c.pts.filter(p => p.deg >= o.fill.from && p.deg <= Math.min(o.fill.to, xmax)), end = pts.findIndex((p, i) => i > 0 && p.gz <= 0);
    if (end >= 0) pts.length = end;                        // only the righting part, up to the angle of capsize
    if (pts.length > 1) s += `<path d="${path(pts)}L${n1(x(pts[pts.length - 1].deg))} ${n1(y(0))}L${n1(x(pts[0].deg))} ${n1(y(0))}Z" fill="${c.color ?? RESTORE}" opacity="${(0.45 * (o.fill.k ?? 1)).toFixed(2)}"/>`;
  }
  s += '</g>';
  s += `<line x1="${L}" x2="${R}" y1="${n1(y(0))}" y2="${n1(y(0))}" stroke="${INK}" stroke-width="2"/>` +
    `<line x1="${L}" x2="${L}" y1="${T}" y2="${Bm}" stroke="${INK}" stroke-width="2"/>`;
  o.curves.forEach((c, ci) => {
    const pts = c.pts.filter(p => p.deg <= xmax);
    if (o.zones && c.signed) for (const r of runs(pts)) {
      const a = r.pts[0], b = r.pts[r.pts.length - 1], ext = r.pts.reduce((m, p) => (Math.abs(p.gz) > Math.abs(m.gz) ? p : m));
      if (b.deg - a.deg < 12) continue;
      const ty = Math.max(T + 22, Math.min(Bm - 10, y(ext.gz * 0.42) + 8));
      if (r.pos && x(b.deg) - x(a.deg) < 190 && x(b.deg) + 190 < R) {      // too narrow for the words: beside the curve, pointing in
        const ly = y(ext.gz * 0.62), lx = x(b.deg) + 52;
        s += arrow([lx - 8, ly], [x((a.deg + b.deg) / 2), ly], RESTORE, 2.5) + `<text x="${n1(lx)}" y="${n1(ly + 8)}" class="zone" fill="${RESTORE}">+ righting</text>`;
        continue;
      }
      s += `<text x="${n1(x((a.deg + b.deg) / 2))}" y="${n1(ty)}" text-anchor="middle" class="zone" fill="${r.pos ? RESTORE : CAPSIZE}">${r.pos ? '+ righting' : '− capsizing'}</text>`;
    }
    if (o.marks === 'capsize') {
      const ca = capsizeAngle(c.pts);
      if (ca > 0 && ca <= xmax) s += `<circle cx="${n1(x(ca))}" cy="${n1(y(0))}" r="9" fill="${c.color}" stroke="#fff" stroke-width="2"/>` +
        `<text x="${n1(x(ca))}" y="${n1(y(0) + 34 + ci * 25)}" text-anchor="middle" class="num" fill="${c.color}">${Math.round(ca)}°</text>`;
    } else if (o.marks === 'area' || o.marks === 'peakAngle') {
      const m = pts.reduce((q, p) => (p.gz > q.gz ? p : q));
      if (o.marks === 'area') {
        const pos = runs(pts).filter(r => r.pos).flatMap(r => r.pts);
        let area = 0;
        for (let i = 1; i < pos.length; i++) area += ((pos[i].gz + pos[i - 1].gz) / 2) * 100 * (pos[i].deg - pos[i - 1].deg);
        s += `<path d="${path(pos)}L${n1(x(pos[pos.length - 1].deg))} ${n1(y(0))}L${n1(x(pos[0].deg))} ${n1(y(0))}Z" fill="${c.color}" opacity="0.2"/>` +
          `<text x="${n1(x(m.deg) + 10)}" y="${n1(y(m.gz) - 10)}" class="num" fill="${c.color}">${Math.round(area)} cm·°</text>`;
      } else {
        s += `<line x1="${n1(x(m.deg))}" x2="${n1(x(m.deg))}" y1="${n1(y(m.gz))}" y2="${n1(y(0))}" stroke="${c.color}" stroke-width="2.5" stroke-dasharray="6 5"/>` +
          `<circle cx="${n1(x(m.deg))}" cy="${n1(y(m.gz))}" r="9" fill="${c.color}" stroke="#fff" stroke-width="2"/>` +
          `<text x="${n1(x(m.deg))}" y="${n1(y(0) + 34 + ci * 25)}" text-anchor="middle" class="num" fill="${c.color}">${Math.round(m.deg)}°</text>`;
      }
    } else if (o.marks === 'peak') {
      const m = pts.reduce((q, p) => (p.gz > q.gz ? p : q));
      s += `<circle cx="${n1(x(m.deg))}" cy="${n1(y(m.gz))}" r="9" fill="${c.color}" stroke="#fff" stroke-width="2"/>` +
        `<text x="${n1(x(m.deg) + 14)}" y="${n1(y(m.gz) - 10)}" class="num" fill="${c.color}">${(m.gz * 100).toFixed(1)} cm</text>`;
    }
  });
  (o.legend ?? []).forEach((l, i) => { s += `<text x="${R - 2}" y="${T + 14 + i * 23}" text-anchor="end" class="leg" fill="${l.color}">${l.label}</text>`; });
  if (o.capsize != null && o.capsize > 0 && o.capsize <= xmax) {
    s += splash(x(o.capsize), y(0) - 2, 0.5);
    s += `<line x1="${n1(x(o.capsize))}" x2="${n1(x(o.capsize))}" y1="${T}" y2="${Bm}" stroke="${CAPSIZE}" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<text x="${n1(x(o.capsize) + (o.capsize > xmax * 0.84 ? -8 : 8))}" y="${T + 16}" text-anchor="${o.capsize > xmax * 0.84 ? 'end' : 'start'}" class="num" fill="${CAPSIZE}">${Math.round(o.capsize)}°</text>`;
  }
  if (o.heel != null && o.curves.length) {
    const c = o.curves[o.curves.length - 1], h = Math.max(0, Math.min(o.heel, xmax)), i = Math.min(c.pts.length - 2, Math.floor(h / (c.pts[1].deg - c.pts[0].deg)));
    const a = c.pts[i], b = c.pts[i + 1], gz = a.gz + ((b.gz - a.gz) * (h - a.deg)) / (b.deg - a.deg);
    const col = c.signed ? (gz >= 0 ? RESTORE : CAPSIZE) : c.color;
    if (o.pulse) s += `<circle class="pulse" cx="${n1(x(h))}" cy="${n1(Math.min(Bm, y(gz)))}" r="9" stroke="${col}"/>`;
    s += `<circle cx="${n1(x(h))}" cy="${n1(Math.min(Bm, y(gz)))}" r="9" fill="#fff" stroke="${col}" stroke-width="4"/>`;
  }
  return s;
}

/**
 * 3-D picture of the lofted hull (viewBox 0 0 520 300): the midship polygon joined by
 * straight lines to a point at bow and stern, floating as solved by floatLoft().
 * fl: result of floatLoft (earth-frame midship polygon, apex, waterline h). yaw in radians.
 * The length is drawn shorter than a real kayak's so the section stays readable.
 */
export function loftSVG(fl, yaw, color = INK) {
  const LEN = 1.7, K = 135, pitch = 0.5, cx = 260, cy = 165;
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const P = ([x, y, z]) => { const y1 = x * sy_ + y * cy_; return [cx + K * (x * cy_ - y * sy_), cy - K * (z * cp + y1 * sp), y1 * cp - z * sp]; };
  const mid = fl.poly.map(([y, z]) => [0, y, z - fl.h]), ends = [-1, 1].map(sg => [sg * LEN, fl.apex[0], fl.apex[1] - fl.h]);
  const tris = [];
  for (const end of ends) for (let i = 0, j = mid.length - 1; i < mid.length; j = i++) tris.push([mid[j], mid[i], end]);
  const above = t => {                                   // the part of a triangle above the water (z >= 0)
    const out = [];
    for (let i = 0, j = t.length - 1; i < t.length; j = i++) {
      const a = t[j], b = t[i], ain = a[2] >= 0, bin = b[2] >= 0;
      if (ain !== bin) { const u = a[2] / (a[2] - b[2]); out.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), 0]); }
      if (bin) out.push(b);
    }
    return out;
  };
  const shade = t => {
    const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n) || 1;
    return Math.round(214 + 38 * Math.abs((n[0] * 0.3 + n[1] * 0.45 + n[2] * 0.84) / len));
  };
  const face = (pts, g) => {
    const q = pts.map(P), depth = q.reduce((m, p) => m + p[2], 0) / q.length;
    return { depth, svg: `<path d="${poly(q)}" fill="rgb(${g},${g},${g})" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>` };
  };
  const paint = fs => fs.sort((a, b) => b.depth - a.depth).map(f => f.svg).join('');
  const sheet = [[-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, 9, 0]].map(P);
  return paint(tris.map(t => face(t, shade(t)))) +
    `<path d="${poly(sheet)}" class="water" opacity="0.72"/>` +
    paint(tris.map(t => [above(t), shade(t)]).filter(([c]) => c.length > 2).map(([c, g]) => face(c, g)));
}
