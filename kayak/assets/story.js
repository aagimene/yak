// Scroll-driven story: a pinned stage whose diagram follows the active step.
// One scroll gesture = one step (CSS scroll snap), and a step's changes play
// one after another rather than all at once.
import { section, float, gzCurve, capsizeAngle } from './hydro.js';
import { sectionSVG, chartSVG, arrow, duck, weight, INK, HULLS, RESTORE, CAPSIZE, GRAV } from './draw.js';
import { SHAPES, LABELS, hullPoly } from './shapes.js';
import { createGame, survived } from './game.js';

const XMAX = 90, RAD = Math.PI / 180;
const curveOf = (() => { const m = {}; return (k, xmax = XMAX) => (m[k + xmax] ??= gzCurve(hullPoly(k), SHAPES[k].A, SHAPES[k].kg, xmax)); })();
const hullCurve = k => ({ pts: curveOf(k), color: HULLS[k] });
// Rate of change of the righting arm, per degree of tilt (central differences).
const slopeOf = (() => { const m = {}; return k => (m[k] ??= curveOf(k).map((p, i, a) => { const u = a[Math.max(0, i - 1)], v = a[Math.min(a.length - 1, i + 1)]; return { deg: p.deg, gz: (v.gz - u.gz) / (v.deg - u.deg) }; })); })();
const gameHull = k => ({ key: k, label: LABELS[k], color: HULLS[k], poly: hullPoly(k), A: SHAPES[k].A, kg: SHAPES[k].kg });
const THREE = ['rec', 'sea', 'k1'], SIZES = ['small', 'medium', 'large'];
const SIM = ['rec', 'sea', 'k1', 'round', 'chine', 'deepv'], SIM_WATERS = ['flat', ...SIZES, 'chop', 'swell', 'face'];      // the simulator
const TRIO = ['rec', 'chine', 'deepv'], GALLERY = ['rec', 'barge', 'round', 'chine', 'deepv'];
const PRIMARY = [0, 15], SECONDARY = [30, 90];                 // the tilt ranges the two words usually mean      // primary and secondary stability

// view: which drawing is on stage. Everything else only applies to view 'section'.
const SCENES = {
  title:    { view: 'none' },
  ask:      { view: 'none' },
  solid:    { view: 'wire' },
  float:    { view: 'wire', wet: true },
  sym:      { view: 'wire', wet: true, anim: 'spin', sym: true },
  shapes:   { view: 'shapes' },
  shapes2:  { view: 'shapes', sp: 1 },
  shapes3:  { view: 'shapes', sp: 1, sq: 1 },
  // From here to `over` the same log (then a flat hull) stays on stage. duo: gravity and buoyancy keep one colour each.
  log:      { view: 'section', shape: 'log', S: 440, paddler: 1, legs: 1 },
  rolls:    { view: 'section', shape: 'log', S: 440, paddler: 1, legs: 1, anim: 'capsize', bubble: true },
  why:      { view: 'section', shape: 'log', S: 440, paddler: 1, legs: 1, heel: 180, bubble: true },
  forces:   { view: 'section', shape: 'log', S: 440, paddler: 1, legs: 1, vec: 1, flabels: 1, duo: true, cutPrev: true },
  gravity:  { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 1, duo: true },
  buoyancy: { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 1, ducks: 1, duo: true },
  cancel:   { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, flabels: 1, duo: true },
  centers:  { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, names: true, duo: true },
  aligned:  { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, plumb: true, duo: true },
  sym1:     { view: 'section', shape: 'boat', S: 540, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, mirror: true },
  sym2:     { view: 'section', shape: 'boat', S: 540, paddler: 1, vec: 1, mirror: true },
  tip:      { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, heel: 20, heelMs: 1900, duo: true },
  vectors:  { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, heel: 20, heelMs: 1900, plumb2: true, duo: true },
  unstable: { view: 'section', shape: 'log', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, spin: 1, heel: 20, heelMs: 900, anim: 'capsize', wait: 2.6, duo: true },
  righting: { view: 'section', shape: 'flat', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, spin: 1, heel: 20, heelMs: 900, anim: 'settle', wait: 2.2, period: 1.1, damp: 1.5, duo: true },
  over:     { view: 'section', shape: 'flat', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, vec: 1, spin: 1, heel: 20, anim: 'tipover', duo: true, apart: 11 },
  // Measuring stability: the two forces as hands on a wrench whose length is the righting arm.
  // zoom: the camera moves to the wrench. hold: the two arrows slide along their own lines to the wrench's ends. icons: name the two hands. plain: the wrench becomes the labelled arm.
  measure:  { view: 'section', shape: 'flat', S: 440, paddler: 1, vec: 1, heel: 20, duo: true },
  wrench:   { view: 'section', shape: 'flat', S: 3000, zoom: 1, paddler: 1, heel: 20, vec: 1, hold: 1, wrench: 1, formMs: 1500, duo: true },
  hands:    { view: 'section', shape: 'flat', S: 3000, zoom: 1, paddler: 1, heel: 20, vec: 1, hold: 1, wrench: 1, icons: 1, formMs: 1500, duo: true },
  longer:   { view: 'section', shape: 'flat', S: 900, zoom: 0.3, paddler: 0.35, heel: 20, vec: 1, hold: 1, wrench: 1, formMs: 1500, anim: 'widen', duo: true },
  constant: { view: 'section', shape: 'flat', S: 440, paddler: 0.15, cells: 0.5, ducks: 1, anim: 'rock', amp: 20, duo: true },
  rightingarm: { view: 'section', shape: 'flat', S: 900, zoom: 0.3, paddler: 0.35, heel: 22, vec: 1, hold: 1, wrench: 1, anim: 'swing', plainAt: 5, duo: true },
  negative: { view: 'section', shape: 'flat', S: 390, paddler: 0.35, heel: 62, heelMs: 3200, vec: 1, hold: 1, wrench: 1, plain: 1, anim: 'capsize', wait: 2.6, duo: true },
  // Earlier versions of the righting-arm slides, kept for reuse.
  armdef:   { view: 'section', shape: 'boat', S: 540, paddler: 0.15, vec: 1, arm: 1, heel: 18 },
  armlen:   { view: 'section', shape: 'boat', S: 540, paddler: 0.15, vec: 1, arm: 1, curl: 1, heel: 18, anim: 'swing' },
  capsizing:{ view: 'section', shape: 'tall', paddler: 0.6, heel: 18, vec: 1, arm: 1, curl: 1, sign: true },
  stable:   { view: 'section', shape: 'flat', paddler: 1, heel: 8, heelMs: 1500, vec: 1, arm: 1, sign: true, anim: 'settle' },
  // The first chart: sweeps once to upside down, then the tilt can be dragged on the chart or the hull.
  chart:    { view: 'section', shape: 'flat', S: 300, paddler: 1, vec: 1, arm: 1, anim: 'sweep', chart: ['flat'], zones: true, xmax: 180, drag: true },
  crossing: { view: 'section', shape: 'flat', S: 300, paddler: 1, vec: 1, arm: 1, chart: ['flat'], zones: true, xmax: 180, track: true, heelMs: 1400, heelAt: 'capsize' },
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
  findout:  { view: 'multi', chart: ['rec', 'sea', 'k1'] },
  still:    { view: 'game', game: { auto: true, rigid: true, hulls: ['sea'], water: 'flat' } },
  waves:    { view: 'game', game: { auto: true, rigid: true, hulls: ['sea'], water: 'medium' } },
  hips:     { view: 'game', game: { auto: true, hulls: ['sea'], water: 'medium' } },
  shift:    { view: 'game', game: { auto: true, hulls: ['sea'], water: 'medium', vectors: true, inset: 'arm' } },
  adapt:    { view: 'game', game: { auto: true, side: true, hulls: THREE, water: 'medium', inset: 'lean' } },
  adapt2:   { view: 'game', game: { auto: true, side: true, hulls: THREE, water: 'medium', inset: 'lean' } },
  turn:     { view: 'game', game: { hulls: SIM, waters: SIM_WATERS, currents: [0, 1, 2, 2.5], select: true, exit: 'review' } },
  quick:    { view: 'plot', chart: THREE },
  slope:    { view: 'plot', chart: THREE, deriv: true },
  steep:    { view: 'plot', chart: THREE, deriv: true },
  did:      { view: 'plot', chart: THREE, deriv: true, scores: true },
  lowest:   { view: 'game', game: { hulls: ['gentle'], waters: SIZES } },
  // Primary and secondary stability.
  terms:    { view: 'section', shape: 'sea', hull: 'sea', paddler: 1, chart: ['sea'], bands: 'both' },
  primary:  { view: 'section', shape: 'sea', hull: 'sea', paddler: 1, chart: ['sea'], bands: 'primary', anim: 'rock', track: true },
  primfill: { view: 'section', shape: 'sea', hull: 'sea', paddler: 1, chart: ['sea'], bands: 'primary', fill: 'primary', anim: 'rock', track: true },
  secondary:{ view: 'section', shape: 'sea', hull: 'sea', paddler: 1, chart: ['sea'], bands: 'secondary', heel: 34, anim: 'edge', track: true },
  secfill:  { view: 'section', shape: 'sea', hull: 'sea', paddler: 1, chart: ['sea'], bands: 'secondary', fill: 'secondary', heel: 34, anim: 'edge', track: true },
  prim:     { view: 'gallery', gp: 1 },
  sec:      { view: 'gallery', gp: 1, gs: 1 },
  compare:  { view: 'gallery', gp: 1, gs: 1, merge: 1 },
  again:    { view: 'game', game: { hulls: TRIO, stages: [...TRIO.map(h => ({ water: 'flat', hull: h })), { water: 'chop', hull: null }, { water: 'swell', hull: null }, { water: 'face', hull: null }] } },
  surfing:  { view: 'none' },
  side:     { view: 'game', game: { auto: true, rigid: true, hulls: ['sea'], water: 'current' } },
  butt:     { view: 'game', game: { auto: true, hulls: ['sea'], water: 'current', target: 14 } },
  tryit:    { view: 'game', game: { hulls: ['sea'], waters: ['current'] } },
  review:   { view: 'none' },
  surf:     { view: 'game', game: { hulls: ['sea'], waters: ['surf'] } },
  rev1:     { view: 'pair' },
  rev2:     { view: 'gallery', gp: 1, gs: 1, merge: 1 },
  rev3:     { view: 'plot', chart: ['rec', 'deepv'], bands: 'both' },
  design:   { view: 'none' },
  tries:    { view: 'none', link: { href: 'demo/', label: 'interactive demo' } },      // the last slide: on to the demo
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
  const len = staged.length ? Math.max(...staged.map(p => p.textContent.trim().length)) : s.querySelector("ol") ? 100 : s.textContent.trim().length;
  if (len > 90) s.classList.add('long');
  if (len > 170) s.classList.add('xlong');
  snaps.append(Object.assign(document.createElement('div'), { className: 'snap' }));
  const link = SCENES[s.dataset.scene]?.link;                 // a card inside the slide, leading on
  if (link) s.insertAdjacentHTML('beforeend', `<a class="card step-link" href="${link.href}"><span>${link.label}</span><b aria-hidden="true">→</b></a>`);     // one snap stop per step
}
root.classList.add('snapping');

const wireG = hullSvg.querySelector('#v-wire');
if (wireG) drawWire(wireG);

// The slide navigator: a drawer on the left, pulled out by its handle (tap, or drag), listing every slide with its
// thumbnail under its part heading. A click jumps straight there (past any animation not yet seen).
const navEl = document.querySelector('.drawer'), navList = navEl?.querySelector('.drawer-list'), navBtn = navEl?.querySelector('.drawer-handle');
const navOpen = () => root.classList.contains('nav-open');
function jumpTo(i) {
  seen = true;
  scrollTo({ top: scrolly.offsetTop + i * stage.offsetHeight, behavior: 'auto' });
  openNav(false);
}
function openNav(on) {
  if (!navEl) return;
  root.classList.toggle('nav-open', on);
  navBtn.setAttribute('aria-expanded', on);
  navList.inert = !on;
  if (on) navList.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
if (navEl) {
  let html = '';
  steps.forEach((s, i) => {
    if (s.dataset.part) html += `${html ? '</ol>' : ''}<h3>${s.dataset.part}</h3><ol>`;
    const p = s.querySelector('h1, p'), t = (p?.textContent ?? '').trim().replace(/\s+/g, ' ');
    html += `<li><button type="button" data-go="${i}">${SCENES[s.dataset.scene] && SCENES[s.dataset.scene].view !== 'none' ? `<img src="script/thumbs/${s.dataset.scene}.jpg" alt="" loading="lazy">` : ''}<span>${t.length > 70 ? t.slice(0, 68) + '…' : t}</span></button></li>`;
  });
  navList.innerHTML = html + '</ol>';
  navList.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) jumpTo(+b.dataset.go); });
  let grab = null;                                       // the handle: a tap toggles, a drag sideways opens or closes
  navBtn.addEventListener('pointerdown', e => { grab = e.clientX; navBtn.setPointerCapture(e.pointerId); });
  navBtn.addEventListener('pointerup', e => { if (grab == null) return; const dx = e.clientX - grab; grab = null; openNav(Math.abs(dx) < 8 ? !navOpen() : dx > 0); });
  navBtn.addEventListener('pointercancel', () => { grab = null; });
  navBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNav(!navOpen()); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && navOpen()) openNav(false); });
  addEventListener('pointerdown', e => { if (navOpen() && !e.target.closest('.drawer')) openNav(false); });      // a tap outside closes it
}
const NUM = ['b', 'd', 'e', 'top', 'kg', 'A', 'S', 'heel', 'paddler', 'legs', 'forces', 'flabels', 'cells', 'ducks', 'vec', 'arm', 'curl', 'spin', 'wrench', 'icons', 'plain', 'zoom', 'hold', 'gp', 'gs', 'merge', 'sp', 'sq'];
const OVERLAYS = ['forces', 'flabels', 'cells', 'ducks', 'vec', 'spin', 'arm', 'curl', 'wrench', 'icons', 'plain'], FORM = ['b', 'd', 'e', 'top', 'kg', 'A', 'S', 'zoom', 'hold'];
const target = scene => ({ gp: 0, gs: 0, merge: 0, sp: 0, sq: 0, spin: 0, wrench: 0, icons: 0, plain: 0, zoom: 0, hold: 0, flabels: 0, heel: 0, S: 400, paddler: 0, legs: 0, forces: 0, cells: 0, ducks: 0, vec: 0, arm: 0, curl: 0, ...SHAPES[scene.shape ?? scene.cycle?.[0] ?? 'half'], ...pick(scene) });
const pick = s => Object.fromEntries(NUM.filter(k => typeof s[k] === 'number').map(k => [k, s[k]]));
const layoutOf = s => `${s.view}|${s.chart ? 1 : 0}|${s.game ? s.name : ''}`;
const ease = u => u * u * (3 - 2 * u);

let active = -1, scene = SCENES.title, cur = target(SCENES.why), tgt = { ...cur };
let queue = [];          // stages still to play: [{ keys, ms }]
let stageRun = null;     // the stage playing now: { keys, ms, t0, from }
// A one-off animation must be seen: until it has played, scrolling cannot move on from its slide (backwards is free).
const MUST_SEE = new Set(['capsize', 'tipover', 'settle']);
let seen = true;
const mayLeave = () => seen || still.matches || !MUST_SEE.has(scene.anim);
let animT0 = null;       // when the scene's own animation (capsize, sweep ...) started; null = not yet
let userHeel = null;     // the tilt the reader dragged to on a `drag` scene
let spinT = 0;           // seconds the 3-D hull has been turning
let cycleAt = 0, cycleI = 0, grow = 1, growT0 = null, token = 0, raf = 0, visible = true;

/** Stages from `cur` to `to`: overlays leave, the hull turns, the shape morphs, the paddler changes, overlays arrive one by one. */
function plan(to) {
  const moved = k => Math.abs(to[k] - cur[k]) > 1e-4, out = [];
  const add = (keys, ms) => { keys = keys.filter(moved); if (keys.length) out.push({ keys, ms }); };
  add(OVERLAYS.filter(k => to[k] < cur[k]), 260);
  add(['heel'], scene.heelMs ?? 520);
  add(FORM, scene.formMs ?? 650);
  add(['gp', 'gs'], 450);
  add(['sp'], 500);
  add(['sq'], 400);
  add(['merge'], 1700);
  add(['paddler', 'legs'], 320);
  for (const k of OVERLAYS) if (to[k] > cur[k]) add([k], k === 'vec' ? scene.vecMs ?? 340 : 340);
  return out;
}

function setActive(i) {
  if (i === active) return;
  const prev = scene, mine = ++token, lo = Math.min(i, active), hi = Math.max(i, active);
  const cut = hi - lo === 1 && lo >= 0 && SCENES[steps[hi].dataset.scene]?.cutPrev;      // a deliberate break between two neighbouring slides
  active = i;
  steps.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; });
  navList?.querySelectorAll('[data-go]').forEach(b => b.toggleAttribute('aria-current', +b.dataset.go === i));
  scene = SCENES[steps[i].dataset.scene] ?? SCENES.title;
  tgt = target(scene);
  animT0 = null; growT0 = null; cycleI = 0; userHeel = null; spinT = 0; seen = !MUST_SEE.has(scene.anim);
  stage.classList.toggle('drag', !!scene.drag);
  stage.classList.toggle('dark', !!scene.dark);
  stage.classList.toggle('centered', scene.view === 'none');
  stage.classList.toggle('wet', !!scene.wet);

  const apply = () => {
    stage.dataset.view = scene.view;
    stage.classList.toggle('with-chart', !!scene.chart);
    if (scene.game) {
      const step = steps[active];                          // a guided game picks which of the step's lines is showing
      const out = scene.game.exit && steps.findIndex(s => s.dataset.scene === scene.game.exit);      // a button out of the game, labelled with that slide's own words
      const exit = out > 0 ? { label: steps[out].textContent.trim(), go: () => scrollTo({ top: scrolly.offsetTop + out * stage.offsetHeight, behavior: still.matches ? 'auto' : 'smooth' }) } : null;
      game?.set({ ...scene.game, exit, hulls: scene.game.hulls.map(gameHull), onStage: key => {
        const ps = [...step.querySelectorAll('[data-stage]')], hit = ps.find(p => p.dataset.stage === key) ?? ps.find(p => p.dataset.stage === key.split('/')[0]) ?? ps.find(p => p.dataset.stage === 'intro');      // no line for this one: the opening line
        for (const p of ps) p.classList.toggle('cur', p === hit);
      } });
    }
    else game?.stop();
  };
  if (still.matches) {
    apply(); cur = { ...tgt }; queue = []; stageRun = null; grow = 1;
  } else if (cut || layoutOf(scene) !== layoutOf(prev)) {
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
  const want = Math.min(steps.length - 1, Math.round(pos));
  if (want > active && active >= 0 && !mayLeave()) {     // a swipe past an animation that has not played yet: back to it
    scrollTo({ top: scrolly.offsetTop + active * vh, behavior: 'auto' });
    return;
  }
  setActive(want);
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
        if (!busy) seen = true;
      } else if (scene.anim === 'widen') {                 // the hull grows wider and back; its weight stays the same
        cur.b = SHAPES[scene.shape].b + 0.05 * (1 - Math.cos(t * 1.1));
        busy = true;
      } else if (scene.anim === 'spin') {                  // the 3-D hull turns slowly
        spinT = t;
        busy = true;
      } else if (scene.anim === 'tipover') {               // tilt further, past the angle of capsize, then go over
        const a = scene.heel, b = capsizeAngle(curveOf(scene.shape, 180)) + 7, c = v => Math.min(1, Math.max(0, v));
        const u1 = c((t - 0.8) / 3.4), u2 = c((t - 5.4) / 2.6);
        cur.heel = a + (b - a) * ease(u1) + (180 - b) * ease(u2);
        busy = u2 < 1;
        if (!busy) seen = true;
      } else if (scene.anim === 'rock' || scene.anim === 'edge') {
        cur.heel = scene.anim === 'rock' ? (scene.amp ?? 7) * Math.sin(t * (scene.amp ? 1.1 : 1.6)) : 34 + 10 * Math.sin(t * 1.3);
        busy = true;
      } else if (scene.anim === 'swing') {                 // the arm grows and shrinks with the tilt
        cur.heel = scene.heel + 14 * Math.sin(t * 1.1);
        if (scene.plainAt) cur.plain = ease(Math.min(1, Math.max(0, t - scene.plainAt)));
        busy = true;
      } else if (scene.anim === 'settle') {                // let go: it swings back upright and comes to rest
        // With a period it overshoots and wobbles a few times first, each swing smaller than the last.
        const u = Math.max(0, t - (scene.wait ?? 1.8)), k = scene.damp ?? 0.8, w = scene.period ? (2 * Math.PI) / scene.period : 0;
        busy = u < 5;
        if (!busy) seen = true;
        cur.heel = busy ? (scene.heel ?? 0) * Math.exp(-k * u) * (w ? Math.cos(w * u) + (k / w) * Math.sin(w * u) : 1) : 0;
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
  } else if (scene.anim === 'capsize' || scene.anim === 'tipover') cur.heel = 180;
  else if (scene.anim === 'sweep') cur.heel = userHeel ?? 24;
  if (!scene.cycle) cycleAt = 0;

  render();
  if (busy && visible && scene.view !== 'none' && scene.view !== 'game') kick();
}

function water(y = WY) {
  return `<rect x="-2000" y="${y.toFixed(1)}" width="4800" height="4000" class="water"/><line x1="-2000" x2="2800" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="waterline"/>`;
}

// Length of the gravity and buoyancy arrows in Parts 2 and 3: with the log upright, one center straight above the
// other, their tips just touch. It stays the same at every tilt and on every hull, because the forces do.
const REACH = (() => { const s = SHAPES.log, f = float(section(s), s.A, s.kg, 0); return ((f.G[1] - f.B[1]) * SCENES.forces.S) / 2; })();

/** Gravity and buoyancy in Parts 2 to 4: a dot at each center and an arrow of fixed length. cur.hold slides the arrows along their lines of action to height y. */
function forcesSVG(G, B, y, { vec, hold, zoom }, apart = 0) {
  const f = v => v.toFixed(1), off = apart ? apart * Math.max(0, 1 - Math.abs(B[0] - G[0]) / (2 * apart)) : 0, len = (REACH + 50 * zoom) * Math.min(1, vec), wide = 7 - 3 * hold + 9 * zoom * zoom;
  let s = `<g opacity="${Math.min(1, vec * 2.5).toFixed(2)}">`;
  if (hold > 0) for (const [p, c] of [[G, GRAV], [B, RESTORE]]) s += `<line x1="${f(p[0])}" x2="${f(p[0])}" y1="${f(y - 230)}" y2="${f(y + 230)}" stroke="${c}" stroke-width="2.5" stroke-dasharray="9 8" opacity="${(0.6 * hold).toFixed(2)}"/>`;
  const at = (p, dx) => [p[0] + dx, p[1] + (y - p[1]) * hold], g = at(G, off), b = at(B, -off);
  s += arrow(g, [g[0], g[1] + len], GRAV, wide) + arrow(b, [b[0], b[1] - len], RESTORE, wide);
  for (const [p, c] of [[G, GRAV], [B, RESTORE]]) s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="11" fill="${c}" stroke="#fff" stroke-width="3" opacity="${(1 - zoom).toFixed(2)}"/>`;
  return s + '</g>';
}

/** The wrench between the two forces, bolt halfway, an open hex jaw at each end. a: end under gravity, b: end under buoyancy (screen px). */
function wrenchSVG(a, b, y, { wrench, icons, plain, S }, deg) {
  const f = v => v.toFixed(1), len = Math.abs(b - a), m = (a + b) / 2, k = S / 3000, sg = b >= a ? 1 : -1;
  const r = 28 * k, w = 22 * k, R = 40 * k, line = Math.max(plain, 1 - Math.min(1, Math.max(0, len / k - 130) / 20)), nut = [0, 1, 2, 3, 4, 5].map(i => { const t = ((60 * i - deg) * Math.PI) / 180; return `${f(m + r * 0.58 * Math.cos(t))} ${f(y + r * 0.58 * Math.sin(t))}`; }).join('L');
  // The heads keep one size whatever the wrench's length (k follows the camera only), so a longer wrench reads as longer.
  // Too short for its heads to fit (only in passing between slides), the wrench fades to a plain line.
  // An open-end jaw: a round head with a hex slot cut into its outer side, two parallel flats and a pointed back.
  // The hex is centred on the wrench's end, where the force acts.
  const jaw = (x, d) => { const h = 0.44 * R, tx = f(x + 0.45 * R * d), cx = f(x - 0.577 * h * d), k = d > 0 ? 0 : 1; return `<path d="M${tx} ${f(y - h)}V${f(y - 0.661 * R)}A${f(R)} ${f(R)} 0 1 ${k} ${tx} ${f(y + 0.661 * R)}V${f(y + h)}L${cx} ${f(y + h)}L${f(x - 1.155 * h * d)} ${f(y)}L${cx} ${f(y - h)}Z" fill="#5B3FA8"/>`; };
  const tone = b - a >= 0 ? RESTORE : CAPSIZE, bar = (c, wd, op) => `<line x1="${f(a)}" x2="${f(b)}" y1="${f(y)}" y2="${f(y)}" stroke="${c}" stroke-width="${f(wd)}" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`;
  let s = `<g opacity="${wrench.toFixed(2)}">`;
  if (line < 1) s += `<g opacity="${(1 - line).toFixed(2)}"><line x1="${f(a + sg * R)}" x2="${f(b - sg * R)}" y1="${f(y)}" y2="${f(y)}" stroke="#5B3FA8" stroke-width="${f(w)}"/>${jaw(a, -sg)}${jaw(b, sg)}<circle cx="${f(m)}" cy="${f(y)}" r="${f(r)}" fill="#5B3FA8"/><path d="M${nut}Z" fill="#fff"/></g>`;
  if (line > 0) s += bar(tone, 10, line);
  if (plain > 0) {
    const ty = y + 200;
    s += `<g opacity="${(plain * Math.min(1, len / 8)).toFixed(2)}"><text x="190" y="${f(ty)}" text-anchor="middle" class="call" fill="${tone}">righting arm ${b - a >= 0 ? '+' : '−'}</text>` + arrow([250, ty - 34], [m - 14, y + 12], tone, 2.5) + '</g>';
  }
  if (icons > 0) {
    s += `<g opacity="${icons.toFixed(2)}">` + weight(a - sg * 92, y + 70, 74) + `<text x="${f(a - sg * 92)}" y="${f(y + 146)}" text-anchor="middle" class="call" fill="${GRAV}">weight</text>` +
      duck(b + sg * 88, y - 100, 92) + `<text x="${f(b + sg * 96)}" y="${f(y - 30)}" text-anchor="middle" class="call" fill="${RESTORE}">buoyancy</text></g>`;
  }
  return s + '</g>';
}

function render() {
  if (scene.view === 'wire' && wireG) drawWire(wireG, 0.5 + spinT * 0.5, scene.sym);
  if (scene.view === 'shapes') secG.innerHTML = shapes3d(cur.sp, cur.sq);
  if (scene.view === 'section') {
    const seat = cur.d + cur.top * cur.d - 0.04 * (1 - cur.top);
    let cx = W / 2, wy = WY;
    if (cur.zoom > 0) {                                     // the camera moves in on the point halfway between the two centers
      const f = float(section(cur), cur.A, cur.kg, cur.heel * RAD), mx = (f.B[0] + f.G[0]) / 2, mz = (f.B[1] + f.G[1]) / 2 - f.h;
      cx += (400 - cur.S * mx - cx) * cur.zoom; wy += (310 + cur.S * mz - wy) * cur.zoom;
    }
    const out = sectionSVG({
      poly: section(cur), A: cur.A, kg: cur.kg, heel: cur.heel * RAD, S: cur.S, cx, wy, seat,
      cells: cur.cells, ducks: cur.ducks, cell: scene.cell,
      color: scene.hull ? HULLS[scene.hull] : INK, paddler: cur.paddler, legs: cur.legs,
      ...(scene.duo ? { gcol: GRAV, bcol: RESTORE, spin: cur.spin } : {}),
      vec: scene.duo ? 0 : cur.vec, arm: cur.arm, curl: cur.curl, curlAt: [700, 90], calloutAt: [150, 150], label: scene.label, sign: scene.sign,
      lean: scene.anim === 'edge' ? -cur.heel * RAD : 0,          // edging: the hull tilts, the spine stays upright
    });
    let extra = '';
    const G = out.X(out.fl.G), B = out.X(out.fl.B);
    if (cur.flabels > 0.01) {
      // Name the two forces (the arrows are forcesSVG's, the same ones the next slides keep): a weight for gravity, a rubber duck for buoyancy.
      extra = `<g opacity="${cur.flabels.toFixed(2)}">` +
        weight(G[0] + 150, G[1] - 6, 66) + `<text x="${(G[0] + 196).toFixed(1)}" y="${(G[1] + 12).toFixed(1)}" class="call" fill="${GRAV}">gravity</text>` +
        duck(B[0] - 150, B[1] + 46, 86) + `<text x="${(B[0] - 196).toFixed(1)}" y="${(B[1] + 62).toFixed(1)}" text-anchor="end" class="call" fill="${RESTORE}">buoyancy</text></g>`;
    }
    if (scene.names) {                                     // name the two centers, with a line to each dot
      const g = [G[0] + 210, G[1] - 44], b = [B[0] - 205, B[1] + 118];
      extra += `<g opacity="${Math.min(1, cur.vec * 1.5).toFixed(2)}"><line x1="${(G[0] + 14).toFixed(1)}" y1="${(G[1] - 6).toFixed(1)}" x2="${g[0] - 108}" y2="${(g[1] + 4).toFixed(1)}" stroke="${GRAV}" stroke-width="2.5"/>` +
        `<text x="${g[0].toFixed(1)}" y="${g[1].toFixed(1)}" text-anchor="middle" class="call" fill="${GRAV}">center of gravity</text>` +
        `<line x1="${(B[0] - 14).toFixed(1)}" y1="${(B[1] + 7).toFixed(1)}" x2="${b[0] + 60}" y2="${(b[1] - 30).toFixed(1)}" stroke="${RESTORE}" stroke-width="2.5"/>` +
        `<text x="${b[0].toFixed(1)}" y="${b[1].toFixed(1)}" text-anchor="middle" class="call" fill="${RESTORE}">center of buoyancy</text></g>`;
    }
    if (scene.plumb2) {                                    // a vertical line through each center: no longer the same line
      for (const [p, c] of [[G, GRAV], [B, RESTORE]]) extra += `<line x1="${p[0].toFixed(1)}" x2="${p[0].toFixed(1)}" y1="${WY - 330}" y2="${WY + 230}" stroke="${c}" stroke-width="3" stroke-dasharray="10 8" opacity="${(cur.vec * Math.min(1, Math.abs(cur.heel) / 12)).toFixed(2)}"/>`;
    }
    if (scene.plumb) {                                     // one center straight above the other
      const g = out.X(out.fl.G);
      extra += `<line x1="${g[0].toFixed(1)}" x2="${g[0].toFixed(1)}" y1="${WY - 330}" y2="${WY + 230}" stroke="${INK}" stroke-width="3" stroke-dasharray="10 8" opacity="${cur.vec.toFixed(2)}"/>`;
    }
    if (scene.mirror) {                                    // the same on both sides: the left half tinted, the centerline drawn
      const P = section(cur).filter(q => q[0] <= 1e-9).map(q => out.body(q).map(v => v.toFixed(1)).join(' ')), top = out.body([0, seat + 0.9]), bot = out.body([0, -0.25]);
      extra += `<path d="M${P.join('L')}Z" fill="${RESTORE}" opacity="0.18"/><line x1="${top[0].toFixed(1)}" y1="${top[1].toFixed(1)}" x2="${bot[0].toFixed(1)}" y2="${bot[1].toFixed(1)}" stroke="${RESTORE}" stroke-width="3" stroke-dasharray="10 8"/>`;
    }
    if (scene.bubble && cur.heel > 176) {                 // what the capsized paddler has to say
      const [hx, hy] = out.body([0, seat + 0.6]), bx = hx + 62, by = hy - 150, lines = ['technically, this frown', 'is upside down and', 'therefore a smile'];
      extra += `<path d="M${bx} ${by}h300a16 16 0 0 1 16 16v82a16 16 0 0 1 -16 16h-262l-28 30l4 -30h-14a16 16 0 0 1 -16 -16v-82a16 16 0 0 1 16 -16z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        lines.map((l, i) => `<text x="${bx + 150}" y="${by + 38 + i * 30}" text-anchor="middle" class="say">${l}</text>`).join('');
    }
    if (scene.duo && cur.vec > 0.01) extra = forcesSVG(G, B, (G[1] + B[1]) / 2, cur, scene.apart) + extra;
    if (cur.wrench > 0.01) extra = wrenchSVG(G[0], B[0], (G[1] + B[1]) / 2, cur, cur.heel) + extra;
    secG.innerHTML = water(wy) + (cur.zoom > 0 ? `<g opacity="${(1 - 0.75 * cur.zoom).toFixed(2)}">${out.svg}</g>` : out.svg) + extra;
  } else if (scene.view === 'pair') {                      // the two outcomes side by side: positive arm, negative arm
    secG.innerHTML = water() + [['flat', 200], ['tall', 600]].map(([k, cx]) => sectionSVG({
      poly: section(SHAPES[k]), A: SHAPES[k].A, kg: SHAPES[k].kg, heel: 18 * RAD, S: 340, cx, wy: WY, seat: SHAPES[k].d + SHAPES[k].top * SHAPES[k].d - 0.04 * (1 - SHAPES[k].top),
      color: INK, paddler: 0.6, legs: 0, vec: 1, arm: 1, curl: 1, curlAt: [cx + 130, 70], calloutAt: [cx - 70, 150], sign: true,
    }).svg).join('');
  } else if (scene.view === 'gallery') {
    secG.innerHTML = gallery();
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
      heel: sweep || scene.track ? Math.abs(cur.heel) : null,
      bands: scene.bands ? [{ from: PRIMARY[0], to: PRIMARY[1], label: 'primary', strong: scene.bands !== 'secondary' }, { from: SECONDARY[0], to: SECONDARY[1], label: 'secondary', strong: scene.bands !== 'primary' }] : null,
      fill: scene.fill ? { from: (scene.fill === 'primary' ? PRIMARY : SECONDARY)[0], to: (scene.fill === 'primary' ? PRIMARY : SECONDARY)[1], k: grow } : null,
      pulse: scene.drag && swept && userHeel == null,
      reveal: moving ? cur.heel : grow < 1 ? grow * XMAX : null, revealAll: plot,
      capsize: scene.chart.length === 1 && grow >= 1 && swept ? capsizeAngle(curveOf(lastKey, xm)) : null,
      zones: scene.zones && swept, marks: grow >= 1 ? scene.marks : null,
      full: !!scene.deriv, floor: xm > 90 ? 1.25 : null, ylabel: scene.deriv ? 'change in righting arm (cm per degree)' : undefined,
      legend: plot ? scene.chart.map(k => ({ color: HULLS[k], label: LABELS[k] + (scene.scores && SIZES.some(w => survived[k]?.has(w)) ? ` · ${SIZES.filter(w => survived[k].has(w)).pop()} ✓` : '') })) : null,
    });
  }
}

/**
 * Five hull sections, each with its own small stability curve, that slide together into one chart
 * (cur.merge 0 -> 1) with the sections as its legend. All the small charts share one scale, so the
 * curves only move and grow. cur.gp / cur.gs: opacity of the primary and secondary pairs.
 */
function gallery() {
  const m = cur.merge, mix = (a, b) => a + (b - a) * m, n1 = v => v.toFixed(1);
  let top = 0;
  for (const k of GALLERY) for (const p of curveOf(k)) top = Math.max(top, p.gz);
  top *= 1.12;
  const bot = -0.3 * top, R = { x0: 290, x1: 770, y0: 70, y1: 520 };
  let s = '';
  GALLERY.forEach((k, i) => {
    const op = i < 2 ? cur.gp : cur.gs, col = HULLS[k], cx0 = 80 + 160 * i;
    if (op < 0.01) return;
    const cx = mix(cx0, 95), wy = mix(135, 92 + 104 * i), S = mix(190, 115);
    const x0 = mix(cx0 - 70, R.x0), x1 = mix(cx0 + 70, R.x1), y0 = mix(240, R.y0), y1 = mix(500, R.y1);
    const X = deg => x0 + ((x1 - x0) * deg) / XMAX, Y = gz => y1 - ((y1 - y0) * (gz - bot)) / (top - bot);
    const band = i < 2 ? PRIMARY : SECONDARY;
    s += `<g opacity="${op.toFixed(2)}"><line x1="${n1(cx - 0.48 * S)}" x2="${n1(cx + 0.48 * S)}" y1="${n1(wy)}" y2="${n1(wy)}" class="waterline"/>` +
      sectionSVG({ poly: hullPoly(k), A: SHAPES[k].A, kg: SHAPES[k].kg, heel: 0, S, cx, wy, seat: 0, color: col, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0 }).svg +
      `<text x="${n1(mix(cx0, 95))}" y="${n1(mix(545, wy + 36))}" text-anchor="middle" class="leg" fill="${col}">${LABELS[k]}</text>` +
      `<rect x="${n1(X(band[0]))}" y="${n1(y0)}" width="${n1(X(band[1]) - X(band[0]))}" height="${n1(y1 - y0)}" fill="${col}" opacity="${(0.14 * (1 - m)).toFixed(3)}"/>` +
      `<line x1="${n1(x0)}" x2="${n1(x1)}" y1="${n1(Y(0))}" y2="${n1(Y(0))}" stroke="${INK}" stroke-width="2"/><line x1="${n1(x0)}" x2="${n1(x0)}" y1="${n1(y0)}" y2="${n1(y1)}" stroke="${INK}" stroke-width="2"/>` +
      `<clipPath id="gal${i}"><rect x="${n1(x0)}" y="${n1(y0 - 4)}" width="${n1(x1 - x0 + 4)}" height="${n1(y1 - y0 + 4)}"/></clipPath>` +
      `<path clip-path="url(#gal${i})" d="M${curveOf(k).map(p => n1(X(p.deg)) + ' ' + n1(Y(p.gz))).join('L')}" fill="none" stroke="${col}" stroke-width="${n1(mix(3, 4))}" stroke-linejoin="round"/></g>`;
  });
  if (m > 0.5) {                                           // the shared chart's scale appears once they have met
    const Y = gz => R.y1 - ((R.y1 - R.y0) * (gz - bot)) / (top - bot), stepCm = [1, 2, 5].find(v => (top * 100) / v <= 6) ?? 10;
    s += `<g opacity="${((m - 0.5) * 2).toFixed(2)}">`;
    for (let cm = 0; cm <= top * 100; cm += stepCm) s += `<text x="${R.x0 - 10}" y="${n1(Y(cm / 100) + 6)}" text-anchor="end" class="tick">${cm}</text>`;
    for (let deg = 0; deg <= XMAX; deg += 30) s += `<text x="${n1(R.x0 + ((R.x1 - R.x0) * deg) / XMAX)}" y="${R.y1 + 26}" text-anchor="middle" class="tick">${deg}°</text>`;
    s += `<text x="${(R.x0 + R.x1) / 2}" y="${R.y1 + 52}" text-anchor="middle" class="axis">tilt</text><text x="${R.x0 - 48}" y="${(R.y0 + R.y1) / 2}" text-anchor="middle" class="axis" transform="rotate(-90 ${R.x0 - 48} ${(R.y0 + R.y1) / 2})">righting arm (cm)</text></g>`;
  }
  return s;
}

/** Four floating, left-right symmetrical shapes: a kayak, a log, a ball and a box. sp: a paddler on each. sq: a question mark over each. */
function shapes3d(sp, sq) {
  const yaw = 0.5, pitch = 0.36, K = 150, f = v => v.toFixed(1);
  const cy3 = Math.cos(yaw), sy3 = Math.sin(yaw), cp = Math.cos(pitch), sn = Math.sin(pitch);
  let s = '';
  const cells = [[200, 190], [600, 190], [200, 500], [600, 500]];
  const kayak = { half: x => 0.2 * (1 - Math.abs(x) ** 2.2) ** 0.9, depth: x => 0.16 * (1 - Math.abs(x) ** 4), sheer: x => 0.05 * Math.abs(x) ** 2.5 + 0.07 };
  cells.forEach(([cx, cy], n) => {
    const P = ([x, y, z]) => [cx + K * (x * cy3 - y * sy3), cy - K * (z * cp + (x * sy3 + y * cy3) * sn)];
    const d = pts => 'M' + pts.map(p => P(p).map(f).join(' ')).join('L');
    const ink = (pts, w = 3, close = false) => `<path d="${d(pts)}${close ? 'Z' : ''}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${w < 2 ? ' opacity="0.5"' : ''}/>`;
    const wl = (pts, close = true) => `<path d="${d(pts)}${close ? 'Z' : ''}" fill="none" stroke="#3f8fc4" stroke-width="3.5" stroke-linejoin="round"/>`;
    const ring = (fn, m = 48) => Array.from({ length: m + 1 }, (_, i) => fn((2 * Math.PI * i) / m));
    s += `<path d="${d([[-1.25, -0.62, 0], [1.25, -0.62, 0], [1.25, 0.62, 0], [-1.25, 0.62, 0]])}Z" class="water"/>`;
    let top = 0;                                           // height of the seat above the water
    if (n === 0) {                                         // the kayak from before
      const pt = (x, t) => [x, kayak.half(x) * Math.cos(t), kayak.sheer(x) - kayak.depth(x) * Math.sin(t)];
      const xs = Array.from({ length: 61 }, (_, i) => -1 + i / 30), ts = Array.from({ length: 25 }, (_, i) => (Math.PI * i) / 24);
      for (let i = 1; i < 10; i++) s += ink(ts.map(t => pt(-1 + i / 5, t)), 1.3);
      s += ink(xs.map(x => pt(x, Math.PI / 2)), 1.3) + ink(xs.map(x => pt(x, 0))) + ink(xs.map(x => pt(x, Math.PI)));
      const side = sg => xs.filter(x => kayak.sheer(x) < kayak.depth(x)).map(x => [x, sg * kayak.half(x) * Math.sqrt(1 - (kayak.sheer(x) / kayak.depth(x)) ** 2), 0]);
      s += wl([...side(1), ...side(-1).reverse()]);
      top = 0.04;
    } else if (n === 1) {                                  // a log
      const r = 0.24, zc = -0.04, h = 0.85, end = x => ring(a => [x, r * Math.cos(a), zc + r * Math.sin(a)]);
      let lo = 0, hi = 0, best = [1e9, -1e9];              // the two outline edges: where the round side turns away from view
      for (let i = 0; i < 72; i++) { const a = (2 * Math.PI * i) / 72, q = P([0, r * Math.cos(a), r * Math.sin(a)]), v = (q[0] - cx) * sy3 * sn + (q[1] - cy) * cy3; if (v < best[0]) { best[0] = v; lo = a; } if (v > best[1]) { best[1] = v; hi = a; } }
      for (const a of [lo, hi]) s += ink([[-h, r * Math.cos(a), zc + r * Math.sin(a)], [h, r * Math.cos(a), zc + r * Math.sin(a)]]);
      s += ink(end(-h), 3, true) + ink(end(h), 3, true);
      const w = Math.sqrt(r * r - zc * zc);
      s += wl([[-h, w, 0], [h, w, 0]], false) + wl([[-h, -w, 0], [h, -w, 0]], false) + wl([[-h, -w, 0], [-h, w, 0]], false) + wl([[h, -w, 0], [h, w, 0]], false);
      top = zc + r;
    } else if (n === 2) {                                  // a ball
      const r = 0.44, zc = -0.1, c = P([0, 0, zc]), w = Math.sqrt(r * r - zc * zc);
      s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(K * r)}" fill="none" stroke="${INK}" stroke-width="3"/>` + ink(ring(a => [0, r * Math.cos(a), zc + r * Math.sin(a)]), 1.3) + wl(ring(a => [w * Math.cos(a), w * Math.sin(a), 0]));
      top = zc + r;
    } else {                                               // a box
      const a = 0.8, b = 0.32, z0 = -0.2, z1 = 0.17, q = z => [[-a, -b, z], [a, -b, z], [a, b, z], [-a, b, z]];
      s += ink(q(z0), 1.3, true) + ink(q(z1), 3, true);
      q(z0).forEach((p, i) => { s += ink([p, q(z1)[i]], i === 3 ? 1.3 : 3); });
      s += ink([q(z0)[0], q(z0)[1], q(z0)[2]]) + wl(q(0));
      top = z1;
    }
    if (sp > 0.01) {                                       // a paddler sitting on top, facing along the shape
      const st = (a, b, w = 4) => `<line x1="${f(P(a)[0])}" y1="${f(P(a)[1])}" x2="${f(P(b)[0])}" y2="${f(P(b)[1])}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`, hd = P([0, 0, top + 0.56]);
      s += `<g opacity="${sp.toFixed(2)}">` + st([0, 0, top], [0, 0, top + 0.46]) + st([0, 0, top + 0.4], [0, 0.2, top + 0.27]) + st([0, 0, top + 0.4], [0, -0.2, top + 0.27]) +
        st([0, -0.55, top + 0.27], [0, 0.55, top + 0.27], 2.5) + st([0, 0.45, top + 0.27], [0, 0.57, top + 0.27], 9) + st([0, -0.45, top + 0.27], [0, -0.57, top + 0.27], 9) +
        `<circle cx="${f(hd[0])}" cy="${f(hd[1])}" r="${f(K * 0.085)}" fill="#fff" stroke="${INK}" stroke-width="4"/></g>`;
      if (sq > 0.01) s += `<text x="${f(hd[0] + 46)}" y="${f(hd[1] + 14)}" class="sign" style="font-size:64px" fill="${INK}" opacity="${sq.toFixed(2)}">?</text>`;
    }
  });
  return s;
}

/** Simple 3-D wireframe of a hull. yaw turns it; sym colours its two sides and draws the plane between them. */
function drawWire(g, yaw = 0.5, sym = false) {
  const pitch = 0.36, K = 350, A = '#7B3FA0', Bc = '#00875F';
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
  const col = t => (!sym || Math.abs(t - Math.PI / 2) < 1e-6 ? '' : ` style="stroke:${t < Math.PI / 2 ? A : Bc};opacity:1"`);
  if (sym) s += `<path d="${d([[-1.12, 0, -0.22], [1.12, 0, -0.22], [1.12, 0, 0.26], [-1.12, 0, 0.26]])}Z" fill="${INK}" fill-opacity="0.07" stroke="${INK}" stroke-width="2" stroke-dasharray="9 7"/>`;
  for (let i = 1; i < 14; i++) for (const half of sym ? [ts.slice(0, 13), ts.slice(12)] : [ts]) s += `<path d="${d(half.map(t => pt(-1 + i / 7, t)))}" class="wire thin"${col(half[6])}/>`;
  for (const t of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire thin"${col(t)}/>`;
  for (const t of [0, Math.PI]) s += `<path d="${d(xs.map(x => pt(x, t)))}" class="wire"${col(t)}/>`;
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
  if (dir > 0 && !mayLeave()) return true;               // the animation on this slide has not played yet: stay
  scrollTo({ top: top + Math.min(i, steps.length) * vh, behavior: still.matches ? 'auto' : 'smooth' });
  return true;
}
addEventListener('wheel', e => {
  if (e.target.closest?.('.drawer')) return;              // scrolling the navigator's own list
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
