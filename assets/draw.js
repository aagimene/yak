// SVG string builders shared by the story and the playground.
import { float, rotate } from './hydro.js';

export const INK = '#16181d', RESTORE = '#0072B2', CAPSIZE = '#D55E00';
export const HULLS = { rec: '#7B3FA0', sea: '#B8860B', k1: '#00875F' };

const n1 = v => v.toFixed(1);
const poly = pts => (pts.length ? 'M' + pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'Z' : '');
const line = (a, b, attrs) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" ${attrs}/>`;

function arrow(a, b, color, w = 4) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, h = 14;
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
 *    paddler, legs, vec (B, G and their arrows), arm (righting arm), curl; label (bool).
 */
export function sectionSVG(o) {
  const fl = float(o.poly, o.A, o.kg, o.heel);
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

  const B = X(fl.B), G = X(fl.G), tone = fl.gz >= 0 ? RESTORE : CAPSIZE;
  if (o.arm > 0.01) {
    const foot = [B[0], G[1]];
    s += `<g opacity="${o.arm.toFixed(2)}">` + line(B, foot, `stroke="${tone}" stroke-width="2" stroke-dasharray="5 5"`) +
      line(G, foot, `stroke="${tone}" stroke-width="9" stroke-linecap="round"`);
    if (o.label) s += `<text x="${n1((G[0] + foot[0]) / 2)}" y="${n1(G[1] - 16)}" text-anchor="middle" class="num" fill="${tone}">${(fl.gz * 100).toFixed(1)} cm</text>`;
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

/**
 * Righting-arm chart, viewBox 0 0 520 400.
 * o: curves [{pts:[{deg,gz}], color, width}], xmax, heel (deg|null, marker on the last curve),
 *    reveal (deg|null: draw curves only up to here), capsize (deg|null).
 */
export function chartSVG(o) {
  const L = 62, R = 500, T = 24, Bm = 348, xmax = o.xmax ?? 90;
  let top = 0.01;
  for (const c of o.curves) for (const p of c.pts) if (p.deg <= xmax) top = Math.max(top, p.gz);
  top *= 1.18;
  const bot = -0.45 * top;
  const x = deg => L + ((R - L) * deg) / xmax, y = gz => Bm - ((Bm - T) * (gz - bot)) / (top - bot);
  let s = `<rect x="${L}" y="${n1(y(0))}" width="${R - L}" height="${n1(Bm - y(0))}" fill="${CAPSIZE}" opacity="0.08"/>`;
  const stepCm = [0.5, 1, 2, 5, 10, 20].find(v => (top * 100) / v <= 5) ?? 50;
  for (let cm = 0; cm <= top * 100; cm += stepCm) {
    s += `<line x1="${L}" x2="${R}" y1="${n1(y(cm / 100))}" y2="${n1(y(cm / 100))}" stroke="#d9d6cf" stroke-width="1"/>` +
      `<text x="${L - 10}" y="${n1(y(cm / 100) + 5)}" text-anchor="end" class="tick">${cm}</text>`;
  }
  for (let deg = 0; deg <= xmax; deg += xmax > 90 ? 45 : 30) s += `<text x="${n1(x(deg))}" y="${Bm + 24}" text-anchor="middle" class="tick">${deg}°</text>`;
  s += `<line x1="${L}" x2="${R}" y1="${n1(y(0))}" y2="${n1(y(0))}" stroke="${INK}" stroke-width="2"/>` +
    `<line x1="${L}" x2="${L}" y1="${T}" y2="${Bm}" stroke="${INK}" stroke-width="2"/>`;
  s += `<text x="${L - 46}" y="${(T + Bm) / 2}" text-anchor="middle" class="axis" transform="rotate(-90 ${L - 46} ${(T + Bm) / 2})">righting arm (cm)</text>` +
    `<text x="${(L + R) / 2}" y="${Bm + 46}" text-anchor="middle" class="axis">tilt</text>`;
  s += `<clipPath id="plot"><rect x="${L}" y="${T - 6}" width="${R - L + 4}" height="${Bm - T + 6}"/></clipPath><g clip-path="url(#plot)">`;
  for (const c of o.curves) {
    const pts = c.pts.filter(p => p.deg <= (o.reveal ?? xmax) && p.deg <= xmax);
    if (pts.length > 1) s += `<path d="M${pts.map(p => n1(x(p.deg)) + ' ' + n1(y(p.gz))).join('L')}" fill="none" stroke="${c.color}" stroke-width="${c.width ?? 4}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  s += '</g>';
  if (o.capsize != null && o.capsize > 0 && o.capsize <= xmax) {
    s += `<line x1="${n1(x(o.capsize))}" x2="${n1(x(o.capsize))}" y1="${T}" y2="${Bm}" stroke="${CAPSIZE}" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<text x="${n1(x(o.capsize) + (o.capsize > xmax - 14 ? -8 : 8))}" y="${T + 16}" text-anchor="${o.capsize > xmax - 14 ? 'end' : 'start'}" class="num" fill="${CAPSIZE}">${Math.round(o.capsize)}°</text>`;
  }
  if (o.heel != null && o.curves.length) {
    const c = o.curves[o.curves.length - 1], h = Math.min(o.heel, xmax), i = Math.min(c.pts.length - 2, Math.floor(h / (c.pts[1].deg - c.pts[0].deg)));
    const a = c.pts[i], b = c.pts[i + 1], gz = a.gz + ((b.gz - a.gz) * (h - a.deg)) / (b.deg - a.deg);
    s += `<circle cx="${n1(x(h))}" cy="${n1(Math.min(Bm, y(gz)))}" r="9" fill="#fff" stroke="${c.color}" stroke-width="4"/>`;
  }
  return s;
}
