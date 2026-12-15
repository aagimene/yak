// SVG string builders shared by the story and the playground.
import { float, rotate } from './hydro.js';

export const INK = '#16181d', RESTORE = '#0072B2', CAPSIZE = '#D55E00';
export const HULLS = { rec: '#7B3FA0', sea: '#B8860B', k1: '#00875F' };

const n1 = v => v.toFixed(1);
const poly = pts => (pts.length ? 'M' + pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'Z' : '');
const line = (a, b, attrs) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" ${attrs}/>`;

export function arrow(a, b, color, w = 4) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, h = Math.max(14, w * 3);
  const base = [b[0] - ux * h, b[1] - uy * h];
  const head = [b, [base[0] - uy * h * 0.5, base[1] + ux * h * 0.5], [base[0] + uy * h * 0.5, base[1] - ux * h * 0.5]];
  return line(a, base, `stroke="${color}" stroke-width="${w}" stroke-linecap="round"`) + `<path d="${poly(head)}" fill="${color}"/>`;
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
 *    cells: the hull shell and the paddler as squares, each with a down arrow (weight).
 *    ducks: the submerged area as rubber ducks, each with an up arrow (buoyancy). Both upright only.
 *    calloutAt [x, y]: where the "righting arm" caption sits (an arrow runs from it to the arm);
 *    label (bool) appends the arm's length to that caption.
 */
export function sectionSVG(o) {
  const fl = o.solve ? o.solve(o.heel) : float(o.poly, o.A, o.kg, o.heel);     // solve: another floating model (the 3-D loft)
  const X = ([y, z]) => [o.cx + o.S * y, o.wy - o.S * (z - fl.h)];
  const body = q => X(rotate(q, o.heel));
  const inv = ([sx, sy]) => rotate([(sx - o.cx) / o.S, (o.wy - sy) / o.S + fl.h], -o.heel);
  const color = o.color ?? INK;
  let s = '';

  if (o.paddler > 0.01) {
    const z = o.seat, st = `stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"`;
    const head = body([0, z + 0.6]);
    s += `<g opacity="${o.paddler.toFixed(2)}">`;
    if (o.legs > 0.01) s += `<g opacity="${o.legs.toFixed(2)}">` + line(body([0, z]), body([0.21, z - 0.2]), st) + line(body([0, z]), body([-0.21, z - 0.2]), st) + '</g>';
    s += line(body([0, z]), body([0, z + 0.5]), st);
    s += line(body([0, z + 0.44]), body([0.2, z + 0.3]), st) + line(body([0, z + 0.44]), body([-0.2, z + 0.3]), st);
    s += line(body([-0.6, z + 0.3]), body([0.6, z + 0.3]), `stroke="${INK}" stroke-width="3" stroke-linecap="round"`);
    for (const sg of [-1, 1]) s += line(body([sg * 0.5, z + 0.3]), body([sg * 0.62, z + 0.3]), `stroke="${INK}" stroke-width="11" stroke-linecap="round"`);
    s += `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="${n1(0.085 * o.S)}" fill="#fff" stroke="${INK}" stroke-width="5"/></g>`;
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
    if (o.cells > 0.01) {
      const c = 0.06, z = o.seat, px = c * o.S;
      // The paddler as blocks: torso, arms, head.
      const body = [[-0.12, 0.12, z, z + 0.48], [-0.36, 0.36, z + 0.3, z + 0.36], [-0.09, 0.09, z + 0.5, z + 0.68]];
      const shell = (y, zz) => { const k = [[y, zz], [y + c, zz], [y, zz + c], [y + c, zz + c]].filter(q => inside(fl.poly, q)).length; return k > 0 && k < 4; };
      const man = (y, zz) => body.some(([a, b, lo, hi]) => y + c / 2 > a && y + c / 2 < b && zz + c / 2 > lo && zz + c / 2 < hi);
      s += `<g opacity="${o.cells.toFixed(2)}">`;
      for (const [y, zz] of grid(c, -0.6, 0.6, -0.1, z + 0.75, (y, q) => shell(y, q) || man(y, q))) {
        const [x0, y0] = X([y, zz + c]), mx = x0 + px / 2, my = y0 + px / 2;
        s += `<rect x="${n1(x0 + 1.5)}" y="${n1(y0 + 1.5)}" width="${n1(px - 3)}" height="${n1(px - 3)}" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
          `<path d="M${n1(mx)} ${n1(my - px * 0.24)}V${n1(my + px * 0.2)}m${n1(-px * 0.14)} ${n1(-px * 0.14)}l${n1(px * 0.14)} ${n1(px * 0.16)}l${n1(px * 0.14)} ${n1(-px * 0.16)}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      s += '</g>';
    }
    if (o.ducks > 0.01) {
      const c = 0.06, u = c * o.S;
      s += `<g opacity="${o.ducks.toFixed(2)}">`;
      for (const [y, zz] of grid(c, -0.6, 0.6, -0.1, fl.h, (y, q) => inside(fl.wet, [y + c / 2, q + c / 2]) && q + c * 0.8 < fl.h)) {
        const [x, yy] = X([y + c / 2, zz + c / 2]);
        s += `<ellipse cx="${n1(x + u * 0.08)}" cy="${n1(yy + u * 0.16)}" rx="${n1(u * 0.36)}" ry="${n1(u * 0.25)}" fill="#F6C945" stroke="#8a6a00" stroke-width="1.2"/>` +
          `<circle cx="${n1(x + u * 0.24)}" cy="${n1(yy - u * 0.12)}" r="${n1(u * 0.19)}" fill="#F6C945" stroke="#8a6a00" stroke-width="1.2"/>` +
          `<path d="M${n1(x + u * 0.41)} ${n1(yy - u * 0.14)}l${n1(u * 0.14)} ${n1(u * 0.05)}l${n1(-u * 0.14)} ${n1(u * 0.07)}Z" fill="#E8722A"/>` +
          `<circle cx="${n1(x + u * 0.27)}" cy="${n1(yy - u * 0.16)}" r="1.4" fill="${INK}"/>` +
          `<path d="M${n1(x - u * 0.24)} ${n1(yy - u * 0.02)}V${n1(yy - u * 0.42)}m${n1(-u * 0.11)} ${n1(u * 0.12)}l${n1(u * 0.11)} ${n1(-u * 0.13)}l${n1(u * 0.11)} ${n1(u * 0.13)}" fill="none" stroke="${RESTORE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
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
      s += `<text x="${n1(tx)}" y="${n1(ty)}" text-anchor="middle" class="call" fill="${tone}">righting arm${o.label ? ` ${(Math.abs(fl.gz) * 100).toFixed(1)} cm` : ''}</text>` + arrow(from, tip, tone, 2.5);
    }
    s += '</g>';
  }
  if (o.vec > 0.01) {
    s += `<g opacity="${o.vec.toFixed(2)}">` + arrow(G, [G[0], G[1] + 84], INK) + arrow(B, [B[0], B[1] - 84], tone) +
      `<circle cx="${n1(G[0])}" cy="${n1(G[1])}" r="8" fill="${INK}"/><circle cx="${n1(B[0])}" cy="${n1(B[1])}" r="8" fill="${tone}"/>` +
      `<text x="${n1(G[0] - 16)}" y="${n1(G[1] + 6)}" text-anchor="end" class="sym" fill="${INK}">G</text>` +
      `<text x="${n1(B[0] + 16)}" y="${n1(B[1] + 8)}" class="sym" fill="${tone}">B</text></g>`;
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
 *    capsize (deg|null). A signed curve is drawn in the restoring colour where the arm is
 *    positive and the capsizing colour where it is negative, matching the arm in the hull diagram.
 */
export function chartSVG(o) {
  const H = o.H ?? 400, L = 62, R = 500, T = 24, Bm = H - 52, xmax = o.xmax ?? 90;
  let top = 0.01;
  for (const c of o.curves) for (const p of c.pts) if (p.deg <= xmax) top = Math.max(top, p.gz);
  top *= 1.18;
  const bot = -0.45 * top;
  const x = deg => L + ((R - L) * deg) / xmax, y = gz => Bm - ((Bm - T) * (gz - bot)) / (top - bot);
  let s = '';
  const stepCm = [0.5, 1, 2, 5, 10, 20].find(v => (top * 100) / v <= 5) ?? 50;
  for (let cm = 0; cm <= top * 100; cm += stepCm) {
    s += `<line x1="${L}" x2="${R}" y1="${n1(y(cm / 100))}" y2="${n1(y(cm / 100))}" stroke="#d9d6cf" stroke-width="1"/>` +
      `<text x="${L - 10}" y="${n1(y(cm / 100) + 5)}" text-anchor="end" class="tick">${cm}</text>`;
  }
  for (let deg = 0; deg <= xmax; deg += xmax > 90 ? 45 : 30) s += `<text x="${n1(x(deg))}" y="${Bm + 24}" text-anchor="middle" class="tick">${deg}°</text>`;
  s += `<text x="${L - 46}" y="${(T + Bm) / 2}" text-anchor="middle" class="axis" transform="rotate(-90 ${L - 46} ${(T + Bm) / 2})">righting arm (cm)</text>` +
    `<text x="${(L + R) / 2}" y="${Bm + 46}" text-anchor="middle" class="axis">tilt</text>`;
  const id = `plot${H}`, path = pts => 'M' + pts.map(p => n1(x(p.deg)) + ' ' + n1(y(p.gz))).join('L');
  s += `<clipPath id="${id}"><rect x="${L}" y="${T - 6}" width="${R - L + 4}" height="${Bm - T + 6}"/></clipPath><g clip-path="url(#${id})">`;
  o.curves.forEach((c, ci) => {
    const lim = ci === o.curves.length - 1 && o.reveal != null ? o.reveal : xmax;
    const pts = c.pts.filter(p => p.deg <= lim && p.deg <= xmax);
    if (pts.length < 2) return;
    const st = `fill="none" stroke-width="${c.width ?? 4}" stroke-linejoin="round" stroke-linecap="round"`;
    if (!c.signed) { s += `<path d="${path(pts)}" stroke="${c.color}" ${st}/>`; return; }
    for (const r of runs(pts)) {
      const col = r.pos ? RESTORE : CAPSIZE, a = r.pts[0], b = r.pts[r.pts.length - 1];
      s += `<path d="${path(r.pts)}L${n1(x(b.deg))} ${n1(y(0))}L${n1(x(a.deg))} ${n1(y(0))}Z" fill="${col}" opacity="0.16"/><path d="${path(r.pts)}" stroke="${col}" ${st}/>`;
    }
  });
  s += '</g>';
  s += `<line x1="${L}" x2="${R}" y1="${n1(y(0))}" y2="${n1(y(0))}" stroke="${INK}" stroke-width="2"/>` +
    `<line x1="${L}" x2="${L}" y1="${T}" y2="${Bm}" stroke="${INK}" stroke-width="2"/>`;
  if (o.capsize != null && o.capsize > 0 && o.capsize <= xmax) {
    s += `<line x1="${n1(x(o.capsize))}" x2="${n1(x(o.capsize))}" y1="${T}" y2="${Bm}" stroke="${CAPSIZE}" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<text x="${n1(x(o.capsize) + (o.capsize > xmax * 0.84 ? -8 : 8))}" y="${T + 16}" text-anchor="${o.capsize > xmax * 0.84 ? 'end' : 'start'}" class="num" fill="${CAPSIZE}">${Math.round(o.capsize)}°</text>`;
  }
  if (o.heel != null && o.curves.length) {
    const c = o.curves[o.curves.length - 1], h = Math.max(0, Math.min(o.heel, xmax)), i = Math.min(c.pts.length - 2, Math.floor(h / (c.pts[1].deg - c.pts[0].deg)));
    const a = c.pts[i], b = c.pts[i + 1], gz = a.gz + ((b.gz - a.gz) * (h - a.deg)) / (b.deg - a.deg);
    const col = c.signed ? (gz >= 0 ? RESTORE : CAPSIZE) : c.color;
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
