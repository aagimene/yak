// Scroll-driven story: a pinned stage whose diagram follows the active step.
import { section, gzCurve, capsizeAngle } from './hydro.js';
import { sectionSVG, chartSVG, INK, HULLS } from './draw.js';

// Illustrative prismatic sections (not measured boats). b half-beam, d depth,
// e bottom exponent, top 1 = round log, kg centre of gravity above keel, A submerged area (m^2).
export const SHAPES = {
  log:  { b: 0.20, d: 0.20, e: 1.0,  top: 1, kg: 0.32, A: 0.075 },
  half: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.30, A: 0.032 },
  tall: { b: 0.27, d: 0.27, e: 1.0,  top: 0, kg: 0.46, A: 0.032 },
  flat: { b: 0.34, d: 0.20, e: 0.5,  top: 0, kg: 0.30, A: 0.032 },
  vee:  { b: 0.27, d: 0.34, e: 2.0,  top: 0, kg: 0.30, A: 0.032 },
  rec:  { b: 0.37, d: 0.30, e: 0.55, top: 0, kg: 0.30, A: 0.035 },
  sea:  { b: 0.28, d: 0.28, e: 0.85, top: 0, kg: 0.25, A: 0.032 },
  k1:   { b: 0.22, d: 0.27, e: 1.0,  top: 0, kg: 0.20, A: 0.030 },
};
const XMAX = 90, RAD = Math.PI / 180;
const curveOf = (() => { const m = {}; return k => (m[k] ??= gzCurve(section(SHAPES[k]), SHAPES[k].A, SHAPES[k].kg, XMAX)); })();
const hullCurve = k => ({ pts: curveOf(k), color: HULLS[k] });

// view: which drawing is on stage. Everything else only applies to view 'section'.
const SCENES = {
  title:    { view: 'none' },
  shape:    { view: 'plan' },
  float:    { view: 'profile' },
  solid:    { view: 'wire' },
  life:     { view: 'none', dark: true },
  best:     { view: 'section', cycle: ['half', 'flat', 'vee'] },
  log:      { view: 'log' },
  rolls:    { view: 'section', shape: 'log', paddler: 1, legs: 1, anim: 'capsize' },
  why:      { view: 'section', shape: 'half', paddler: 1, anim: 'wobble' },
  flatter:  { view: 'section', shape: 'flat', paddler: 1 },
  deeper:   { view: 'section', shape: 'vee', paddler: 1 },
  tip:      { view: 'section', shape: 'tall', paddler: 1, heel: 18 },
  vectors:  { view: 'section', shape: 'tall', paddler: 0.25, heel: 18, vec: 1 },
  unstable: { view: 'section', shape: 'tall', paddler: 0.25, heel: 18, vec: 1, arm: 1, curl: 1 },
  stable:   { view: 'section', shape: 'flat', paddler: 0.25, heel: 18, vec: 1, arm: 1, curl: 1 },
  arm:      { view: 'section', shape: 'flat', paddler: 0.25, heel: 18, vec: 0.35, arm: 1, label: true },
  chart:    { view: 'section', shape: 'flat', paddler: 0.25, vec: 1, arm: 1, anim: 'sweep', chart: ['flat'] },
  profiles: { view: 'multi' },
  rec:      { view: 'section', shape: 'rec', paddler: 1, hull: 'rec', chart: ['rec'] },
  sea:      { view: 'section', shape: 'sea', paddler: 1, hull: 'sea', chart: ['rec', 'sea'] },
  k1:       { view: 'section', shape: 'k1', paddler: 1, hull: 'k1', chart: ['rec', 'sea', 'k1'] },
  all:      { view: 'multi', chart: ['rec', 'sea', 'k1'] },
};

const root = document.documentElement;
const scrolly = document.querySelector('.scrolly');
const stage = scrolly.querySelector('.stage');
const steps = [...stage.querySelectorAll('.step')];
const hullSvg = stage.querySelector('#hull'), secG = hullSvg.querySelector('#v-section'), chartSvg = stage.querySelector('#chart');
const bar = document.querySelector('.progress i');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const W = 800, WY = 400, STEP_VH = 85;

root.classList.add('js');
scrolly.style.height = `calc(${steps.length * STEP_VH}vh + 100vh)`;
for (const s of steps) if (s.textContent.trim().length > 90) s.classList.add('long');

drawWire(hullSvg.querySelector('#v-wire'));

const NUM = ['b', 'd', 'e', 'top', 'kg', 'A', 'heel', 'paddler', 'legs', 'vec', 'arm', 'curl'];
const target = scene => ({ heel: 0, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0, ...SHAPES[scene.shape ?? scene.cycle?.[0] ?? 'half'], ...pick(scene) });
const pick = s => Object.fromEntries(NUM.filter(k => typeof s[k] === 'number').map(k => [k, s[k]]));

let active = -1, scene = SCENES.title, cur = target(SCENES.best), tgt = { ...cur }, t0 = 0, last = 0, raf = 0;

function setActive(i) {
  if (i === active) return;
  active = i;
  steps.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; });
  scene = SCENES[steps[i].dataset.scene] ?? SCENES.title;
  stage.dataset.view = scene.view;
  stage.classList.toggle('dark', !!scene.dark);
  stage.classList.toggle('with-chart', !!scene.chart);
  stage.classList.toggle('centered', scene.view === 'none');
  tgt = target(scene);
  t0 = performance.now();
  if (scene.anim === 'capsize' || scene.anim === 'sweep') cur.heel = 0;
  kick();
}

function onScroll() {
  const r = scrolly.getBoundingClientRect(), span = r.height - innerHeight;
  const p = Math.min(0.9999, Math.max(0, -r.top / span));
  bar.style.transform = `scaleX(${p})`;
  setActive(Math.floor(p * steps.length));
}

function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

function frame(now) {
  raf = 0;
  const dt = Math.max(0, Math.min(64, now - last)), t = Math.max(0, (now - t0) / 1000), calm = still.matches;
  last = now;
  let busy = false;

  if (scene.cycle) {
    const k = calm ? 0 : Math.floor(t / 1.7) % scene.cycle.length;
    tgt = { ...tgt, ...SHAPES[scene.cycle[k]] };
    busy = !calm;
  }
  const k = calm ? 1 : 1 - Math.exp(-dt / 130);
  for (const key of NUM) {
    const d = tgt[key] - cur[key];
    if (Math.abs(d) > 1e-4) { cur[key] += d * k; busy = true; } else cur[key] = tgt[key];
  }
  if (scene.anim === 'capsize') {
    const u = Math.min(1, Math.max(0, (t - 0.9) / 2.6));
    cur.heel = calm ? 180 : 180 * u * u * (3 - 2 * u) + 3 * Math.sin(t * 5) * (1 - u);
    busy ||= u < 1;
  } else if (scene.anim === 'wobble') {
    cur.heel = calm ? 0 : 4 * Math.sin(t * 2.2);
    busy ||= !calm;
  } else if (scene.anim === 'sweep') {
    cur.heel = calm ? 24 : Math.min(XMAX, (((t % 9) / 7) * XMAX));
    busy ||= !calm;
  }
  render();
  if (busy && stage.dataset.view !== 'none' && visible) kick();
}

function water() {
  return `<rect x="-2000" y="${WY}" width="4800" height="2000" class="water"/><line x1="-2000" x2="2800" y1="${WY}" y2="${WY}" class="waterline"/>`;
}

function render() {
  if (scene.view === 'section') {
    const seat = cur.d + cur.top * cur.d - 0.04 * (1 - cur.top);
    const out = sectionSVG({
      poly: section(cur), A: cur.A, kg: cur.kg, heel: cur.heel * RAD, S: 400, cx: W / 2, wy: WY, seat,
      color: scene.hull ? HULLS[scene.hull] : INK, paddler: cur.paddler, legs: cur.legs,
      vec: cur.vec, arm: cur.arm, curl: cur.curl, curlAt: [700, 90], label: scene.label,
    });
    secG.innerHTML = water() + out.svg;
  } else if (scene.view === 'multi') {
    secG.innerHTML = water() + ['rec', 'sea', 'k1'].map((k, i) => sectionSVG({
      poly: section(SHAPES[k]), A: SHAPES[k].A, kg: SHAPES[k].kg, heel: 0, S: 320, cx: 140 + i * 260, wy: WY,
      seat: SHAPES[k].d - 0.04, color: HULLS[k], paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0,
    }).svg).join('');
  }
  if (scene.chart) {
    const sweep = scene.anim === 'sweep', calm = still.matches;
    const curves = scene.chart.map(k => (HULLS[k] ? hullCurve(k) : { pts: curveOf(k), color: INK }));
    const lastKey = scene.chart[scene.chart.length - 1];
    chartSvg.innerHTML = chartSVG({
      curves, xmax: XMAX,
      heel: sweep ? cur.heel : null,
      reveal: sweep && !calm ? cur.heel : null,
      capsize: scene.chart.length === 1 && (!sweep || calm || cur.heel >= XMAX - 0.5) ? capsizeAngle(curveOf(lastKey)) : null,
    });
  }
}

/** Simple 3-D wireframe of a hull, drawn once. */
function drawWire(g) {
  const yaw = 0.5, pitch = 0.36, K = 350;
  const proj = ([x, y, z]) => {
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw), y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    return [400 + K * x1, 340 - K * (z * Math.cos(pitch) + y1 * Math.sin(pitch))];
  };
  const half = x => 0.2 * (1 - Math.abs(x) ** 2.2) ** 0.9, depth = x => 0.16 * (1 - Math.abs(x) ** 4), sheer = x => 0.05 * Math.abs(x) ** 2.5;
  const pt = (x, t) => [x, half(x) * Math.cos(t), sheer(x) - depth(x) * Math.sin(t)];
  const d = pts => 'M' + pts.map(p => proj(p).map(v => v.toFixed(1)).join(' ')).join('L');
  const xs = Array.from({ length: 61 }, (_, i) => -1 + i / 30), ts = Array.from({ length: 25 }, (_, i) => (Math.PI * i) / 24);
  const zw = -0.07, c = 1.3, w = 0.55;
  let s = `<path d="${d([[-c, -w, zw], [c, -w, zw], [c, w, zw], [-c, w, zw]])}Z" class="water"/>`;
  for (let i = 1; i < 14; i++) s += `<path d="${d(ts.map(t => pt(-1 + i / 7, t)))}" class="wire thin"/>`;
  for (const t of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire thin"/>`;
  for (const t of [0, Math.PI]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire"/>`;
  g.innerHTML = s;
}

let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(scrolly);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
still.addEventListener('change', kick);
onScroll();
