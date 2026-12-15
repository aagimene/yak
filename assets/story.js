// Scroll-driven story: a pinned stage whose diagram follows the active step.
// One scroll gesture = one step (CSS scroll snap), and a step's changes play
// one after another rather than all at once.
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
  rec:  { b: 0.37, d: 0.30, e: 0.55, top: 0, kg: 0.28, A: 0.035 },
  sea:  { b: 0.275, d: 0.26, e: 0.8, top: 0, kg: 0.25, A: 0.032 },
  k1:   { b: 0.21, d: 0.19, e: 0.85, top: 0, kg: 0.21, A: 0.030 },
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
  tip:      { view: 'section', shape: 'flat', paddler: 1, heel: 18 },
  vectors:  { view: 'section', shape: 'flat', paddler: 0.25, heel: 18, vec: 1 },
  arm:      { view: 'section', shape: 'flat', paddler: 0.25, heel: 18, vec: 1, arm: 1, label: true },
  posneg:   { view: 'section', cycle: ['flat', 'tall'], every: 3000, paddler: 0.25, heel: 18, vec: 1, arm: 1, curl: 1 },
  stable:   { view: 'section', shape: 'flat', paddler: 0.25, heel: 18, vec: 1, arm: 1, curl: 1 },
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
const W = 800, WY = 400;

root.classList.add('js');
const snaps = scrolly.appendChild(Object.assign(document.createElement('div'), { className: 'snaps' }));
for (const s of steps) {
  if (s.textContent.trim().length > 90) s.classList.add('long');
  snaps.append(Object.assign(document.createElement('div'), { className: 'snap' }));     // one snap stop per step
}
if (hullSvg.querySelector('#v-wire')) drawWire(hullSvg.querySelector('#v-wire'));

// Numeric state of the section diagram, and the order its parts change in.
const NUM = ['b', 'd', 'e', 'top', 'kg', 'A', 'heel', 'paddler', 'legs', 'vec', 'arm', 'curl'];
const OVERLAYS = ['vec', 'arm', 'curl'], FORM = ['b', 'd', 'e', 'top', 'kg', 'A'];
const target = scene => ({ heel: 0, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0, ...SHAPES[scene.shape ?? scene.cycle?.[0] ?? 'half'], ...pick(scene) });
const pick = s => Object.fromEntries(NUM.filter(k => typeof s[k] === 'number').map(k => [k, s[k]]));
const layoutOf = s => `${s.view}|${s.chart ? 1 : 0}`;
const ease = u => u * u * (3 - 2 * u);

let active = -1, scene = SCENES.title, cur = target(SCENES.best), tgt = { ...cur };
let queue = [];          // stages still to play: [{ keys, ms }]
let stageRun = null;     // the stage playing now: { keys, ms, t0, from }
let animT0 = null;       // when the scene's own animation (capsize, sweep ...) started; null = not yet
let cycleAt = 0, cycleI = 0, grow = 1, growT0 = null, token = 0, raf = 0, visible = true;

/** Stages from `cur` to `to`: overlays leave, the hull turns, the shape morphs, the paddler changes, overlays arrive one by one. */
function plan(to) {
  const moved = k => Math.abs(to[k] - cur[k]) > 1e-4, out = [];
  const add = (keys, ms) => { keys = keys.filter(moved); if (keys.length) out.push({ keys, ms }); };
  add(OVERLAYS.filter(k => to[k] < cur[k]), 260);
  add(['heel'], 520);
  add(FORM, 650);
  add(['paddler', 'legs'], 320);
  for (const k of OVERLAYS) if (to[k] > cur[k]) add([k], 340);
  return out;
}

function setActive(i) {
  if (i === active) return;
  const prev = scene, mine = ++token;
  active = i;
  steps.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; });
  scene = SCENES[steps[i].dataset.scene] ?? SCENES.title;
  tgt = target(scene);
  animT0 = null; growT0 = null; cycleI = 0;
  stage.classList.toggle('dark', !!scene.dark);
  stage.classList.toggle('centered', scene.view === 'none');

  const apply = () => {
    stage.dataset.view = scene.view;
    stage.classList.toggle('with-chart', !!scene.chart);
  };
  if (still.matches) {
    apply(); cur = { ...tgt }; queue = []; stageRun = null; grow = 1;
  } else if (layoutOf(scene) !== layoutOf(prev)) {
    // A different drawing or layout: fade out, swap everything while hidden, fade in.
    queue = []; stageRun = null;
    stage.classList.add('swap');
    setTimeout(() => {
      if (mine !== token) return;
      apply(); cur = { ...tgt }; grow = scene.chart ? 0 : 1;
      render();
      stage.classList.remove('swap');
      kick();
    }, 280);
    return;
  } else {
    apply();
    queue = plan(tgt); stageRun = null;
    grow = scene.chart && scene.chart.length !== (prev.chart?.length ?? 0) ? 0 : 1;
  }
  kick();
}

function onScroll() {
  const r = scrolly.getBoundingClientRect(), vh = stage.offsetHeight;
  const pos = Math.max(0, -r.top) / vh;
  bar.style.transform = `scaleX(${Math.min(1, pos / (steps.length - 1))})`;
  root.classList.toggle('past', pos > steps.length - 0.5);
  setActive(Math.min(steps.length - 1, Math.round(pos)));
}

function kick() { if (!raf) raf = requestAnimationFrame(frame); }

function frame(now) {
  raf = 0;
  if (stage.classList.contains('swap')) return;
  const calm = still.matches;
  let busy = false;

  // 1. Play the queued stages, one at a time.
  if (!stageRun && queue.length) { const s = queue.shift(); stageRun = { ...s, t0: now, from: { ...cur } }; }
  if (stageRun) {
    const u = Math.min(1, Math.max(0, (now - stageRun.t0) / stageRun.ms)), e = ease(u);
    for (const k of stageRun.keys) cur[k] = stageRun.from[k] + (tgt[k] - stageRun.from[k]) * e;
    if (u >= 1) stageRun = null;
    busy = true;
  } else if (!calm) {
    // 2. Then let the new chart curve draw itself.
    if (scene.chart && grow < 1 && scene.anim !== 'sweep') {
      growT0 ??= now;
      grow = Math.min(1, (now - growT0) / 900);
      busy = true;
    } else if (scene.cycle) {
      // 3. Then the scene's own motion.
      cycleAt ||= now + (scene.every ?? 2100) * 0.6;
      if (now >= cycleAt) {
        cycleI = (cycleI + 1) % scene.cycle.length;
        tgt = { ...tgt, ...SHAPES[scene.cycle[cycleI]] };
        queue = plan(tgt);
        cycleAt = now + (scene.every ?? 2100);
      }
      busy = true;
    } else if (scene.anim) {
      animT0 ??= now;
      const t = (now - animT0) / 1000;
      if (scene.anim === 'capsize') {
        const u = Math.min(1, Math.max(0, (t - 0.7) / 2.8));
        cur.heel = 180 * ease(u) + 3 * Math.sin(t * 5) * (1 - u);
        busy = u < 1;
      } else if (scene.anim === 'wobble') {
        cur.heel = 4 * Math.sin(t * 2.2);
        busy = true;
      } else if (scene.anim === 'sweep') {
        cur.heel = Math.min(XMAX, ((t % 10) / 8) * XMAX);
        grow = 1;
        busy = true;
      }
    }
  } else if (scene.anim === 'capsize') cur.heel = 180;
  else if (scene.anim === 'sweep') cur.heel = 24;
  if (!scene.cycle) cycleAt = 0;

  render();
  if (busy && visible && scene.view !== 'none') kick();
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
      vec: cur.vec, arm: cur.arm, curl: cur.curl, curlAt: [700, 90], calloutAt: [150, 150], label: scene.label,
    });
    secG.innerHTML = water() + out.svg;
  } else if (scene.view === 'multi') {
    secG.innerHTML = water() + ['rec', 'sea', 'k1'].map((k, i) => sectionSVG({
      poly: section(SHAPES[k]), A: SHAPES[k].A, kg: SHAPES[k].kg, heel: 0, S: 320, cx: 140 + i * 260, wy: WY,
      seat: SHAPES[k].d - 0.04, color: HULLS[k], paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0,
    }).svg).join('');
  }
  if (scene.chart && chartSvg) {
    const sweep = scene.anim === 'sweep', moving = sweep && animT0 != null && !still.matches;
    const curves = scene.chart.map(k => (HULLS[k] ? hullCurve(k) : { pts: curveOf(k), color: INK, signed: true }));
    const lastKey = scene.chart[scene.chart.length - 1];
    chartSvg.innerHTML = chartSVG({
      curves, xmax: XMAX,
      heel: sweep ? cur.heel : null,
      reveal: moving ? cur.heel : grow < 1 ? grow * XMAX : null,
      capsize: scene.chart.length === 1 && grow >= 1 && (!moving || cur.heel >= XMAX - 0.5) ? capsizeAngle(curveOf(lastKey)) : null,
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

// Wheel and keys move exactly one step per gesture. (Touch is handled by CSS scroll snap.)
// A trackpad keeps sending wheel events while it coasts, so stay locked until they stop.
let locked = false, quiet = 0, lockedAt = 0;
function go(dir) {
  const top = scrolly.offsetTop, vh = stage.offsetHeight, end = top + steps.length * vh;
  if (scrollY > end + 2 || (scrollY >= end - 2 && dir > 0)) return false;       // below the story: scroll normally
  const i = Math.round((scrollY - top) / vh) + dir;
  if (i < 0) return false;
  scrollTo({ top: top + Math.min(i, steps.length) * vh, behavior: still.matches ? 'auto' : 'smooth' });
  return true;
}
addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  const end = scrolly.offsetTop + steps.length * stage.offsetHeight;
  if (scrollY > end + 2 || (scrollY >= end - 2 && e.deltaY > 0)) return;
  e.preventDefault();
  clearTimeout(quiet);
  quiet = setTimeout(() => { locked = false; }, 140);
  if (locked && performance.now() - lockedAt < 1800) return;
  if (go(Math.sign(e.deltaY))) { locked = true; lockedAt = performance.now(); }
}, { passive: false });
addEventListener('keydown', e => {
  if (e.target.closest?.('input, button, [tabindex], a, summary') || e.altKey || e.ctrlKey || e.metaKey) return;
  const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (dir && go(dir)) e.preventDefault();
});

new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(scrolly);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
still.addEventListener('change', kick);
onScroll();
