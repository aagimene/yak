// Playground: drag the section's points and G, tilt it, watch the righting-arm curve.
import { gzCurve, capsizeAngle } from './hydro.js';
import { sectionSVG, chartSVG, INK, HULLS } from './draw.js';
import { SHAPES } from './story.js';

const el = document.querySelector('.play');
const svg = el.querySelector('#play-hull'), dyn = svg.querySelector('.dyn'), handlesG = svg.querySelector('.handles');
const chart = el.querySelector('#play-chart'), tilt = el.querySelector('#tilt'), out = el.querySelector('.capsize output');
const N = 6, XMAX = 180, RAD = Math.PI / 180, S = 600, CX = 400, WY = 380;

const st = { pts: [], kg: 0.3, A: 0.032, heel: 0, color: INK };

function load(key) {
  const s = SHAPES[key];
  st.pts = Array.from({ length: N + 1 }, (_, i) => {
    const t = (Math.PI / 2) * (1 - i / N);
    return [s.b * Math.cos(t) ** s.e, s.d * (1 - Math.sin(t) ** s.e)];
  });
  st.pts[0] = [0, 0];
  Object.assign(st, { kg: s.kg, A: s.A, color: HULLS[key] ?? INK });
  for (const b of el.querySelectorAll('[data-shape]')) b.setAttribute('aria-pressed', b.dataset.shape === key);
  render();
}

const polygon = () => [...st.pts.slice().reverse(), ...st.pts.slice(1).map(([y, z]) => [-y, z])];

// Handles persist across renders so focus and pointer capture survive: N section points + G.
const handles = Array.from({ length: N + 1 }, (_, i) => {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('r', 13);
  c.setAttribute('tabindex', 0);
  c.setAttribute('role', 'slider');
  c.setAttribute('aria-label', i < N ? String(i + 1) : 'G');
  c.classList.add('handle');
  if (i === N) c.classList.add('g');
  c.dataset.i = i;
  handlesG.append(c);
  return c;
});

let view;
function render() {
  const poly = polygon();
  view = sectionSVG({
    poly, A: st.A, kg: st.kg, heel: st.heel * RAD, S, cx: CX, wy: WY, seat: st.pts[N][1] - 0.04,
    color: st.color, paddler: 0, legs: 0, vec: 1, arm: 1, curl: 1, curlAt: [720, 70], label: false,
  });
  dyn.innerHTML = `<rect x="0" y="${WY}" width="800" height="${640 - WY}" class="water"/><line x1="0" x2="800" y1="${WY}" y2="${WY}" class="waterline"/>` + view.svg;
  handles.forEach((c, i) => {
    const [x, y] = view.body(i < N ? st.pts[i + 1] : [0, st.kg]);
    c.setAttribute('cx', x.toFixed(1));
    c.setAttribute('cy', y.toFixed(1));
  });
  const pts = gzCurve(poly, st.A, st.kg, XMAX), cap = capsizeAngle(pts);
  chart.innerHTML = chartSVG({ curves: [{ pts, color: st.color }], xmax: XMAX, heel: st.heel, capsize: cap });
  out.textContent = `${Math.round(cap ?? XMAX)}°`;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function move(i, [y, z]) {
  if (i < N) st.pts[i + 1] = [clamp(y, 0.02, 0.6), clamp(z, -0.1, 0.6)];
  else st.kg = clamp(z, 0.05, 0.7);
  st.color = INK;
  for (const b of el.querySelectorAll('[data-shape]')) b.setAttribute('aria-pressed', false);
  render();
}

function toBody(e) {
  const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  return view.inv([p.x, p.y]);
}
let drag = -1;
handlesG.addEventListener('pointerdown', e => {
  const i = e.target.dataset?.i;
  if (i == null) return;
  drag = +i;
  e.target.setPointerCapture(e.pointerId);
  e.preventDefault();
  e.target.focus({ preventScroll: true });
});
handlesG.addEventListener('pointermove', e => { if (drag >= 0) move(drag, toBody(e)); });
for (const type of ['pointerup', 'pointercancel']) handlesG.addEventListener(type, () => { drag = -1; });
handlesG.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], i = e.target.dataset?.i;
  if (!d || i == null) return;
  e.preventDefault();
  const [y, z] = +i < N ? st.pts[+i + 1] : [0, st.kg], step = e.shiftKey ? 0.05 : 0.01;
  move(+i, [y + d[0] * step, z + d[1] * step]);
});

tilt.addEventListener('input', () => { st.heel = +tilt.value; render(); });
for (const b of el.querySelectorAll('[data-shape]')) b.addEventListener('click', () => load(b.dataset.shape));
load('sea');
