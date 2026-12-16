// Scroll-driven story: a pinned stage whose diagram follows the active step.
// One scroll gesture = one step (CSS scroll snap), and a step's changes play
// one after another rather than all at once.
import { section, gzCurve, capsizeAngle } from './hydro.js';
import { sectionSVG, chartSVG, arrow, INK, HULLS, RESTORE } from './draw.js';
import { SHAPES, LABELS, hullPoly } from './shapes.js';
import { createGame, survived } from './game.js';

const XMAX = 90, RAD = Math.PI / 180;
const curveOf = (() => { const m = {}; return (k, xmax = XMAX) => (m[k + xmax] ??= gzCurve(hullPoly(k), SHAPES[k].A, SHAPES[k].kg, xmax)); })();
const hullCurve = k => ({ pts: curveOf(k), color: HULLS[k] });
// Rate of change of the righting arm, per degree of tilt (central differences).
const slopeOf = (() => { const m = {}; return k => (m[k] ??= curveOf(k).map((p, i, a) => { const u = a[Math.max(0, i - 1)], v = a[Math.min(a.length - 1, i + 1)]; return { deg: p.deg, gz: (v.gz - u.gz) / (v.deg - u.deg) }; })); })();
const gameHull = k => ({ key: k, label: LABELS[k], color: HULLS[k], poly: hullPoly(k), A: SHAPES[k].A, kg: SHAPES[k].kg });
const THREE = ['rec', 'sea', 'k1'], SIZES = ['small', 'medium', 'large'];

// view: which drawing is on stage. Everything else only applies to view 'section'.
const SCENES = {
  title:    { view: 'none' },
  ask:      { view: 'none' },
  solid:    { view: 'wire' },
  float:    { view: 'wire', wet: true },
  log:      { view: 'log' },
  rolls:    { view: 'section', shape: 'log', paddler: 1, legs: 1, anim: 'capsize', bubble: true },
  why:      { view: 'section', shape: 'log', paddler: 1, legs: 1, anim: 'wobble' },
  forces:   { view: 'section', shape: 'boat', S: 540, paddler: 1, forces: 1 },
  gravity:  { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 1 },
  buoyancy: { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 1, ducks: 1 },
  aligned:  { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, vecMs: 1100 },
  tip:      { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, heel: 18, heelMs: 1900 },
  vectors:  { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, heel: 18, heelMs: 1900 },
  righting: { view: 'section', shape: 'flat', paddler: 0.6, heel: 18, vec: 1, arm: 1, curl: 1 },
  capsizing:{ view: 'section', shape: 'tall', paddler: 0.6, heel: 18, vec: 1, arm: 1, curl: 1, anim: 'capsize', wait: 2.4 },
  // The first chart: sweeps once to upside down, then the tilt can be dragged on the chart or the hull.
  chart:    { view: 'section', shape: 'flat', S: 300, paddler: 1, vec: 1, arm: 1, anim: 'sweep', chart: ['flat'], zones: true, xmax: 180, drag: true },
  profiles: { view: 'multi' },
  rec:      { view: 'section', shape: 'rec', paddler: 1, hull: 'rec', chart: ['rec'] },
  sea:      { view: 'section', shape: 'sea', paddler: 1, hull: 'sea', chart: ['rec', 'sea'] },
  k1:       { view: 'section', shape: 'k1', paddler: 1, hull: 'k1', chart: ['rec', 'sea', 'k1'] },
  all:      { view: 'multi', chart: ['rec', 'sea', 'k1'] },
  ideal:    { view: 'multi', chart: ['rec', 'sea', 'k1'] },
  farthest: { view: 'multi', chart: ['rec', 'sea', 'k1'], marks: 'capsize' },
  peak:     { view: 'multi', chart: ['rec', 'sea', 'k1'], marks: 'peak' },
  highest:  { view: 'multi', chart: ['rec', 'sea', 'k1'], marks: 'area' },
  early:    { view: 'multi', chart: ['rec', 'sea', 'k1'], marks: 'peakAngle' },
  depends:  { view: 'none' },
  waves:    { view: 'game', game: { auto: true, hulls: ['sea'], waves: ['medium'] } },
  turn:     { view: 'game', game: { guided: true, hulls: THREE, waves: SIZES } },
  quick:    { view: 'plot', chart: THREE },
  slope:    { view: 'plot', chart: THREE, deriv: true },
  did:      { view: 'plot', chart: THREE, deriv: true, scores: true },
  lowest:   { view: 'game', game: { hulls: ['gentle'], waves: SIZES } },
  dare:     { view: 'none' },
  hard:     { view: 'none' },
  easy:     { view: 'none' },
  forth:    { view: 'none' },
};

const root = document.documentElement;
const scrolly = document.querySelector('.scrolly');
const stage = scrolly.querySelector('.stage');
const steps = [...stage.querySelectorAll('.step')];
const hullSvg = stage.querySelector('#hull'), secG = hullSvg.querySelector('#v-section'), chartSvg = stage.querySelector('#chart');
const bar = document.querySelector('.progress i');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const W = 800, WY = 400;
const arena = stage.querySelector('.arena'), game = arena ? createGame(arena) : null;

root.classList.add('js');
const snaps = scrolly.appendChild(Object.assign(document.createElement('div'), { className: 'snaps' }));
for (const s of steps) {
  const staged = [...s.querySelectorAll('[data-stage]')];      // a step whose line changes: size it for the longest one
  const len = staged.length ? Math.max(...staged.map(p => p.textContent.trim().length)) : s.textContent.trim().length;
  if (len > 90) s.classList.add('long');
  if (len > 170) s.classList.add('xlong');
  snaps.append(Object.assign(document.createElement('div'), { className: 'snap' }));     // one snap stop per step
}
if (hullSvg.querySelector('#v-wire')) drawWire(hullSvg.querySelector('#v-wire'));

// Numeric state of the section diagram, and the order its parts change in.
const NUM = ['b', 'd', 'e', 'top', 'kg', 'A', 'S', 'heel', 'paddler', 'legs', 'forces', 'cells', 'ducks', 'vec', 'arm', 'curl'];
const OVERLAYS = ['forces', 'cells', 'ducks', 'vec', 'arm', 'curl'], FORM = ['b', 'd', 'e', 'top', 'kg', 'A', 'S'];
const target = scene => ({ heel: 0, S: 400, paddler: 0, legs: 0, forces: 0, cells: 0, ducks: 0, vec: 0, arm: 0, curl: 0, ...SHAPES[scene.shape ?? scene.cycle?.[0] ?? 'half'], ...pick(scene) });
const pick = s => Object.fromEntries(NUM.filter(k => typeof s[k] === 'number').map(k => [k, s[k]]));
const layoutOf = s => `${s.view}|${s.chart ? 1 : 0}|${s.game ? s.game.hulls.join() + !!s.game.auto : ''}`;
const ease = u => u * u * (3 - 2 * u);

let active = -1, scene = SCENES.title, cur = target(SCENES.why), tgt = { ...cur };
let queue = [];          // stages still to play: [{ keys, ms }]
let stageRun = null;     // the stage playing now: { keys, ms, t0, from }
let animT0 = null;       // when the scene's own animation (capsize, sweep ...) started; null = not yet
let userHeel = null;     // the tilt the reader dragged to on a `drag` scene
let cycleAt = 0, cycleI = 0, grow = 1, growT0 = null, token = 0, raf = 0, visible = true;

/** Stages from `cur` to `to`: overlays leave, the hull turns, the shape morphs, the paddler changes, overlays arrive one by one. */
function plan(to) {
  const moved = k => Math.abs(to[k] - cur[k]) > 1e-4, out = [];
  const add = (keys, ms) => { keys = keys.filter(moved); if (keys.length) out.push({ keys, ms }); };
  add(OVERLAYS.filter(k => to[k] < cur[k]), 260);
  add(['heel'], scene.heelMs ?? 520);
  add(FORM, 650);
  add(['paddler', 'legs'], 320);
  for (const k of OVERLAYS) if (to[k] > cur[k]) add([k], k === 'vec' ? scene.vecMs ?? 340 : 340);
  return out;
}

function setActive(i) {
  if (i === active) return;
  const prev = scene, mine = ++token;
  active = i;
  steps.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; });
  scene = SCENES[steps[i].dataset.scene] ?? SCENES.title;
  tgt = target(scene);
  animT0 = null; growT0 = null; cycleI = 0; userHeel = null;
  stage.classList.toggle('drag', !!scene.drag);
  stage.classList.toggle('dark', !!scene.dark);
  stage.classList.toggle('centered', scene.view === 'none');
  stage.classList.toggle('wet', !!scene.wet);

  const apply = () => {
    stage.dataset.view = scene.view;
    stage.classList.toggle('with-chart', !!scene.chart);
    if (scene.game) {
      const step = steps[active];                          // a guided game picks which of the step's lines is showing
      game?.set({ ...scene.game, hulls: scene.game.hulls.map(gameHull), onStage: key => { for (const p of step.querySelectorAll('[data-stage]')) p.classList.toggle('cur', p.dataset.stage === key); } });
    }
    else game?.stop();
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
    grow = scene.chart && (scene.chart.length !== (prev.chart?.length ?? 0) || !!scene.deriv !== !!prev.deriv) ? 0 : 1;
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
        const u = Math.min(1, Math.max(0, (t - (scene.wait ?? 0.7)) / 2.8)), from = scene.heel ?? 0;
        cur.heel = from + (180 - from) * ease(u) + (from ? 0 : 3 * Math.sin(t * 5) * (1 - u));
        busy = u < 1;
      } else if (scene.anim === 'wobble') {
        cur.heel = 4 * Math.sin(t * 2.2);
        busy = true;
      } else if (scene.anim === 'sweep') {
        const xm = scene.xmax ?? XMAX;
        cur.heel = userHeel ?? Math.min(xm, (t / (xm > 90 ? 11 : 8)) * xm);
        grow = 1;
        busy = userHeel == null && cur.heel < xm;
      }
    }
  } else if (scene.anim === 'capsize') cur.heel = 180;
  else if (scene.anim === 'sweep') cur.heel = userHeel ?? 24;
  if (!scene.cycle) cycleAt = 0;

  render();
  if (busy && visible && scene.view !== 'none' && scene.view !== 'game') kick();
}

function water() {
  return `<rect x="-2000" y="${WY}" width="4800" height="2000" class="water"/><line x1="-2000" x2="2800" y1="${WY}" y2="${WY}" class="waterline"/>`;
}

function render() {
  if (scene.view === 'section') {
    const seat = cur.d + cur.top * cur.d - 0.04 * (1 - cur.top);
    const out = sectionSVG({
      poly: section(cur), A: cur.A, kg: cur.kg, heel: cur.heel * RAD, S: cur.S, cx: W / 2, wy: WY, seat,
      cells: cur.cells, ducks: cur.ducks, cell: scene.cell,
      color: scene.hull ? HULLS[scene.hull] : INK, paddler: cur.paddler, legs: cur.legs,
      vec: cur.vec, arm: cur.arm, curl: cur.curl, curlAt: [700, 90], calloutAt: [150, 150], label: scene.label,
    });
    let extra = '';
    if (cur.forces > 0.01) {                              // the two forces, drawn apart so they don't overlap
      const chest = out.body([0.3, seat + 0.62]), deck = out.body([0.3, seat + 0.02]), keel = out.body([0, 0]);
      extra = `<g opacity="${cur.forces.toFixed(2)}">` + arrow(chest, deck, INK, 12) +
        arrow([keel[0], keel[1] + 190], [keel[0], keel[1] + 16], RESTORE, 12) +
        `<text x="${(chest[0] + 26).toFixed(1)}" y="${(out.body([0.3, seat + 0.14])[1] + 10).toFixed(1)}" class="call" fill="${INK}">gravity</text>` +
        `<text x="${(keel[0] + 26).toFixed(1)}" y="${(keel[1] + 120).toFixed(1)}" class="call" fill="${RESTORE}">buoyancy</text></g>`;
    }
    if (scene.bubble && cur.heel > 176) {                 // what the capsized paddler has to say
      const [hx, hy] = out.body([0, seat + 0.6]), bx = hx + 62, by = hy - 150, lines = ['technically, this frown', 'is upside down and', 'therefore a smile'];
      extra += `<path d="M${bx} ${by}h300a16 16 0 0 1 16 16v82a16 16 0 0 1 -16 16h-262l-28 30l4 -30h-14a16 16 0 0 1 -16 -16v-82a16 16 0 0 1 16 -16z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        lines.map((l, i) => `<text x="${bx + 150}" y="${by + 38 + i * 30}" text-anchor="middle" class="say">${l}</text>`).join('');
    }
    secG.innerHTML = water() + out.svg + extra;
  } else if (scene.view === 'multi') {
    secG.innerHTML = water() + ['rec', 'sea', 'k1'].map((k, i) => sectionSVG({
      poly: section(SHAPES[k]), A: SHAPES[k].A, kg: SHAPES[k].kg, heel: 0, S: 320, cx: 140 + i * 260, wy: WY,
      seat: SHAPES[k].d - 0.04, color: HULLS[k], paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0,
    }).svg).join('');
  }
  if (scene.chart && chartSvg) {
    const sweep = scene.anim === 'sweep', xm = scene.xmax ?? XMAX, moving = sweep && animT0 != null && !still.matches && userHeel == null, plot = scene.view === 'plot';
    const curves = scene.chart.map(k => (HULLS[k] ? { pts: scene.deriv ? slopeOf(k) : curveOf(k), color: HULLS[k], width: plot ? 3.5 : 4 } : { pts: curveOf(k, xm), color: INK, signed: true }));
    const lastKey = scene.chart[scene.chart.length - 1], swept = !moving || cur.heel >= xm - 0.5;
    chartSvg.innerHTML = chartSVG({
      curves, xmax: xm,
      heel: sweep ? cur.heel : null, pulse: scene.drag && swept && userHeel == null,
      reveal: moving ? cur.heel : grow < 1 ? grow * XMAX : null, revealAll: plot,
      capsize: scene.chart.length === 1 && grow >= 1 && swept ? capsizeAngle(curveOf(lastKey, xm)) : null,
      zones: scene.zones && swept, marks: grow >= 1 ? scene.marks : null,
      full: !!scene.deriv, floor: xm > 90 ? 1.25 : null, ylabel: scene.deriv ? 'change in righting arm (cm per degree)' : undefined,
      legend: plot ? scene.chart.map(k => ({ color: HULLS[k], label: LABELS[k] + (scene.scores && survived[k] ? ` · ${survived[k]} ✓` : '') })) : null,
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
  let s = `<path d="${d([[-c, -w, zw], [c, -w, zw], [c, w, zw], [-c, w, zw]])}Z" class="water wire-water"/>`;
  for (let i = 1; i < 14; i++) s += `<path d="${d(ts.map(t => pt(-1 + i / 7, t)))}" class="wire thin"/>`;
  for (const t of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire thin"/>`;
  for (const t of [0, Math.PI]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire"/>`;
  g.innerHTML = s;
}

// On a `drag` scene the tilt follows a sideways drag, on the chart (to that angle) or on the hull (relative).
let dragFrom = null;
function dragTo(e, el) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM().inverse()), xm = scene.xmax ?? XMAX;
  if (el === chartSvg) userHeel = Math.max(0, Math.min(xm, ((p.x - 62) / 438) * xm));
  else { dragFrom ??= { x: p.x, heel: cur.heel }; userHeel = Math.max(0, Math.min(xm, dragFrom.heel + (p.x - dragFrom.x) * 0.45)); }
  kick();
}
for (const el of [chartSvg, hullSvg]) {
  if (!el) continue;
  el.addEventListener('pointerdown', e => { if (!scene.drag) return; dragFrom = null; el.setPointerCapture(e.pointerId); el.dataset.held = 1; dragTo(e, el); });
  el.addEventListener('pointermove', e => { if (scene.drag && el.dataset.held) dragTo(e, el); });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { delete el.dataset.held; });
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
