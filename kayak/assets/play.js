// Playground: drag the section's points and G, tilt it, watch the righting-arm curve.
import { float, gzCurve, capsizeAngle, loftMeanArea, floatLoft, gzCurveLoft } from './hydro.js';
import { sectionSVG, chartSVG, loftSVG, arrow, INK, HULLS } from './draw.js';
import { SHAPES, LABELS } from './shapes.js';
import { createGame } from './game.js';

const el = document.querySelector('.play');
const svg = el.querySelector('#play-hull'), dyn = svg.querySelector('.dyn'), handlesG = svg.querySelector('.handles');
const chart = el.querySelector('#play-chart'), view3d = el.querySelector('#play-3d'), tilt = el.querySelector('#tilt');
const N = 6, XMAX = 180, RAD = Math.PI / 180, S = 520, CX = 400, WY = 270, TIP_ON = 3;
const NS = 'http://www.w3.org/2000/svg';

// pts[0] is the keel (on the centreline), pts[N] the gunwale; the port side mirrors them.
// mode '3d': the same section is the midship station of a hull lofted in straight lines to a
// point at bow and stern (at gunwale height). It floats at the same upright draft as the slice.
const st = { pts: [], kg: 0.3, A: 0.032, heel: 0, color: INK, mode: '2d', yaw: 0.6 };
const KEYS = ['rec', 'sea', 'k1', 'round', 'chine', 'deepv', 'barge'];
let mine = null;                                             // the reader's own design, kept while they look at the presets

function load(key) {
  if (key === 'custom') { if (mine) Object.assign(st, structuredClone(mine)); markPreset(null); render(); return; }
  const s = SHAPES[key];
  if (s.pts) {                                              // a shape given as points: add midpoints to the longest sides until there are N + 1
    st.pts = s.pts.map(p => [...p]);
    while (st.pts.length < N + 1) {
      let at = 1, far = 0;
      for (let i = 1; i < st.pts.length; i++) { const d = Math.hypot(st.pts[i][0] - st.pts[i - 1][0], st.pts[i][1] - st.pts[i - 1][1]); if (d > far) { far = d; at = i; } }
      st.pts.splice(at, 0, [(st.pts[at][0] + st.pts[at - 1][0]) / 2, (st.pts[at][1] + st.pts[at - 1][1]) / 2]);
    }
  } else {
    st.pts = Array.from({ length: N + 1 }, (_, i) => {
      const t = (Math.PI / 2) * (1 - i / N);
      return [s.b * Math.cos(t) ** s.e, s.d * (1 - Math.sin(t) ** s.e)];
    });
  }
  st.pts[0] = [0, 0];
  Object.assign(st, { kg: s.kg, A: s.A, color: HULLS[key] ?? INK });
  markPreset(key);
  render();
}
function markPreset(key) { for (const b of el.querySelectorAll('[data-shape]')) b.setAttribute('aria-pressed', b.dataset.shape === key); }

const polygon = () => [...st.pts.slice().reverse(), ...st.pts.slice(1).map(([y, z]) => [-y, z])];

// Handles persist across renders so focus and pointer capture survive: N + 1 section points, then G.
const G = N + 1;
const tip = document.createElementNS(NS, 'g');
tip.classList.add('tip');
tip.setAttribute('aria-hidden', 'true');
handlesG.append(tip);
const handles = Array.from({ length: N + 2 }, (_, i) => {
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('r', 14);
  c.setAttribute('tabindex', 0);
  c.setAttribute('role', 'slider');
  c.setAttribute('aria-label', i < G ? String(i + 1) : 'G');
  c.classList.add('handle');
  if (i === G) c.classList.add('g');
  c.dataset.i = i;
  handlesG.append(c);
  return c;
});

// The game below the bench always plays the section as it is drawn now (the 2-D slice, also in 3-D mode).
const game = createGame(el.querySelector('.arena'));
let view, pending = 0, fresh = 0;
const schedule = () => { pending ||= requestAnimationFrame(() => { pending = 0; render(); }); };
function render() {
  const poly = polygon(), is3d = st.mode === '3d', apexZ = st.pts[N][1];
  const Abar = is3d ? loftMeanArea(poly, apexZ, float(poly, st.A, st.kg, 0).h) : 0;
  view = sectionSVG({
    poly, A: st.A, kg: st.kg, heel: st.heel * RAD, S, cx: CX, wy: WY, seat: 0,
    solve: is3d ? phi => floatLoft(poly, apexZ, Abar, st.kg, phi) : null,
    color: st.color, paddler: 0, legs: 0, vec: 1, arm: 1, curl: 1, curlAt: [730, 60], calloutAt: [140, 50], label: true,
  });
  dyn.innerHTML = `<rect x="0" y="${WY}" width="800" height="${480 - WY}" class="water"/><line x1="0" x2="800" y1="${WY}" y2="${WY}" class="waterline"/>` + view.svg;
  const at = handles.map((c, i) => {
    const p = view.body(i < G ? st.pts[i] : [0, st.kg]);
    c.setAttribute('cx', p[0].toFixed(1));
    c.setAttribute('cy', p[1].toFixed(1));
    return p;
  });
  const [hx, hy] = at[TIP_ON];
  tip.innerHTML = `<circle class="pulse" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="14"/>` +
    arrow([400, 418], [hx + (400 - hx) * 0.12, hy + 30], INK, 2.5) +
    `<text x="400" y="450" text-anchor="middle" class="call">drag this to modify the shape</text>`;
  const pts = is3d ? gzCurveLoft(poly, apexZ, Abar, st.kg, XMAX, 3) : gzCurve(poly, st.A, st.kg, XMAX);
  chart.innerHTML = chartSVG({ curves: [{ pts, color: st.color, signed: true }], xmax: XMAX, H: 300, heel: st.heel, capsize: capsizeAngle(pts) });
  if (is3d) view3d.innerHTML = loftSVG(view.fl, st.yaw, st.color);
  clearTimeout(fresh);
  fresh = setTimeout(() => game.refresh(), 200);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function move(i, [y, z]) {
  if (i === G) st.kg = clamp(z, 0.02, 0.5);
  else st.pts[i] = [i === 0 ? 0 : clamp(y, 0.02, 0.5), clamp(z, -0.15, 0.45)];
  st.color = INK;
  el.classList.add('used');
  markPreset(null);
  mine = structuredClone({ pts: st.pts, kg: st.kg, A: st.A, color: INK });
  game.pick('custom');
  game.forget('custom');
  schedule();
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
  const [y, z] = +i < G ? st.pts[+i] : [0, st.kg], step = e.shiftKey ? 0.05 : 0.01;
  move(+i, [y + d[0] * step, z + d[1] * step]);
});

tilt.addEventListener('input', () => { st.heel = +tilt.value; schedule(); });
for (const b of el.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  st.mode = b.dataset.mode;
  el.classList.toggle('is3d', st.mode === '3d');
  for (const o of el.querySelectorAll('[data-mode]')) o.setAttribute('aria-pressed', o === b);
  render();
});
// Drag sideways on the 3-D picture to turn it.
let turn = null;
view3d.addEventListener('pointerdown', e => { turn = { x: e.clientX, yaw: st.yaw }; view3d.setPointerCapture(e.pointerId); });
view3d.addEventListener('pointermove', e => { if (turn) { st.yaw = turn.yaw + (e.clientX - turn.x) * 0.012; schedule(); } });
for (const type of ['pointerup', 'pointercancel']) view3d.addEventListener(type, () => { turn = null; });
for (const b of el.querySelectorAll('[data-shape]')) b.addEventListener('click', () => { load(b.dataset.shape); game.pick(b.dataset.shape); });
load('sea');
// The game plays whatever the editor shows: picking a kayak in its carousel loads it into the editor, and editing picks "your design".
const now = () => ({ poly: polygon(), A: st.A, kg: st.kg, color: st.color });
game.set({
  hulls: [...KEYS.map(k => ({ key: k, label: LABELS[k], color: HULLS[k], make: now })), { key: 'custom', label: 'your design', color: INK, make: now }],
  waters: ['flat', 'small', 'medium', 'large', 'chop', 'swell', 'face', 'surf'], currents: [0, 1, 2, 2.5], select: true,
  onHull: load,
});
game.pick('sea');
