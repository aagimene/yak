// The balancing game: kayak cross-sections riding beam waves, each with a paddler who leans at
// the hips. A leans left, D leans right. The aim is not to capsize. The physics lives in balance.js.
import { sectionSVG, splash, INK, RESTORE, CAPSIZE } from './draw.js';
import { makeHull, step, ideal, wave, P, WAVES, KAPPA, RAD } from './balance.js';

/** The largest waves each hull key has stayed upright in so far (a WAVES key), shared by every game on the page. */
export const survived = {};

const CX = 400, WY = 290, S = 185, DT = 1 / 240, GAP = 1.35;      // px, px, px per metre (the wave is drawn to the same scale), s, metres between kayaks
const n1 = v => v.toFixed(1);
const held = { a: 0, d: 0 };
let live = null;                       // the game the A and D keys belong to
for (const [type, on] of [['keydown', 1], ['keyup', 0]]) addEventListener(type, e => {
  const k = e.key.toLowerCase();
  if ((k !== 'a' && k !== 'd') || e.metaKey || e.ctrlKey || e.altKey) return;
  held[k] = on;
  if (on && live) { live.poke(); e.preventDefault(); }
});
addEventListener('blur', () => { held.a = held.d = 0; });

/**
 * createGame(el) fills el and returns { set, stop, refresh }.
 * set({ hulls, waves, guided, auto, wave, onStage })
 *   hulls: [{ key, label, color, poly, A, kg } | { ..., make() -> { poly, A, kg, color } }], drawn side by side.
 *   waves: WAVES keys on offer.
 *   guided: a walk through every wave size and hull in order; one kayak is yours, the others just ride.
 *           onStage('small/rec' | 'intro') is called as the walk moves on.
 *   otherwise the wave size is free to pick and the first hull is yours.
 *   auto: no controls; the perfectly stable paddler balances for ever (first hull, `wave`).
 */
export function createGame(el) {
  el.innerHTML = `<svg class="g-scene" viewBox="0 0 800 530" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <div class="g-bar">
      <div class="g-track"></div>
      <div class="g-keys"><button type="button" data-lean="-1" aria-label="A">A</button><button type="button" class="g-go"></button><button type="button" data-lean="1" aria-label="D">D</button><button type="button" class="g-next" aria-label="next">→</button></div>
    </div>`;
  const sceneEl = el.querySelector('.g-scene'), track = el.querySelector('.g-track'), go = el.querySelector('.g-go'), next = el.querySelector('.g-next');
  let cfg = { hulls: [], waves: [] }, boats = [], stages = [], si = 0, waveKey = 'small', me = 0, results = {}, begun = false;
  let state = 'idle', t = 0, raf = 0, last = 0, acc = 0, press = 0, outcome = null;

  function set(c) {
    cfg = c;
    stages = c.guided ? c.waves.flatMap(w => c.hulls.map((h, i) => ({ wave: w, hull: i }))) : [];
    si = 0; results = {}; begun = false;
    waveKey = c.guided ? stages[0].wave : c.wave ?? c.waves[0];
    me = 0;
    el.classList.toggle('auto', !!c.auto);
    el.classList.toggle('guided', !!c.guided);
    live = c.auto ? null : api;
    reset();
    c.onStage?.('intro');
  }
  function reset() {
    if (!cfg.hulls.length) return;
    boats = cfg.hulls.map((h, i) => {
      const d = h.make ? h.make() : h;
      return { key: h.key, hull: makeHull(d.poly, d.A, d.kg), color: d.color ?? h.color ?? INK, x0: (i - (cfg.hulls.length - 1) / 2) * GAP, s: { phi: P.tilt0, rate: 0 }, theta: 0, over: false };
    });
    t = 0; acc = 0; outcome = null;
    state = cfg.auto ? 'running' : 'idle';
    sync();
    draw();
    if (state === 'running') run();
  }
  function sync() {
    go.textContent = state === 'done' ? 'retry' : 'play';
    go.disabled = state === 'running';
    next.hidden = !cfg.guided;
    next.disabled = !(state === 'done' && si < stages.length - 1);
    el.dataset.state = state;
    if (cfg.guided) {
      const cell = (w, i) => { const r = results[w + '/' + cfg.hulls[i].key], cur = stages[si].wave === w && stages[si].hull === i; return `<span class="g-cell${cur ? ' cur' : ''}${r ? ' ' + r : ''}" style="--c:${cfg.hulls[i].color}">${r === 'ok' ? '✓' : r === 'over' ? '✗' : ''}</span>`; };
      track.style.setProperty('--n', cfg.hulls.length);
      track.innerHTML = '<span></span>' + cfg.hulls.map(h => `<b style="color:${h.color}">${h.label}</b>`).join('') +
        cfg.waves.map(w => `<i>${w}</i>` + cfg.hulls.map((_, i) => cell(w, i)).join('')).join('');
    } else {
      track.innerHTML = cfg.waves.length > 1 ? `<div class="mode g-waves">${cfg.waves.map(w => `<button type="button" data-wave="${w}" aria-pressed="${w === waveKey}">${w}</button>`).join('')}</div>` : '';
    }
  }
  function start() {
    reset();
    state = 'running';
    if (cfg.guided) { begun = true; cfg.onStage?.(stages[si].wave + '/' + cfg.hulls[me].key); }
    sync(); run();
  }
  function run() { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (live === api) live = null; if (state === 'running' && !cfg.auto) { state = 'idle'; sync(); } }
  function finish(ok) {
    state = 'done'; outcome = ok ? 'ok' : 'over';
    const key = boats[me].key, order = Object.keys(WAVES);
    if (cfg.guided && results[waveKey + '/' + key] !== 'ok') results[waveKey + '/' + key] = outcome;
    if (ok && order.indexOf(waveKey) > order.indexOf(survived[key] ?? 'flat')) survived[key] = waveKey;
    sync();
  }
  function advance() {
    if (si >= stages.length - 1) return;
    si++; waveKey = stages[si].wave; me = stages[si].hull;
    reset();
    cfg.onStage?.(waveKey + '/' + cfg.hulls[me].key);
  }

  function frame(now) {
    raf = 0;
    if (state !== 'running') return;
    acc += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const e0 = WAVES[waveKey];
    while (acc >= DT && state === 'running') {
      acc -= DT;
      boats.forEach((b, i) => {
        if (b.over) return;
        if (cfg.auto) b.theta = ideal(b.hull, b.s, e0, t, b.x0);
        else if (i === me) b.theta = Math.max(-P.leanMax, Math.min(P.leanMax, b.theta + Math.max(-1, Math.min(1, held.d - held.a + press)) * P.leanRate * DT));
        step(b.hull, b.s, b.theta, e0, t, DT, b.x0);
        const psi = b.s.phi - wave(e0, t, b.x0).alpha;
        if (Math.abs(psi) > 100 * RAD) { b.over = Math.sign(psi); if (i === me && !cfg.auto) finish(false); }
      });
      t += DT;
      if (!cfg.auto && state === 'running' && t >= P.run) finish(true);
    }
    draw();
    if (state === 'running') raf = requestAnimationFrame(frame);
  }

  function boatSVG(b, mine) {
    const w = wave(WAVES[waveKey], t, b.x0), psi = b.over ? b.over * Math.PI : b.s.phi - w.alpha, hull = b.hull;
    const out = sectionSVG({ poly: hull.poly, A: hull.A, kg: hull.kg, heel: psi, S, cx: CX, wy: WY, seat: 0, color: b.color, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0 });
    const th = b.over ? 0 : b.theta, u = [Math.sin(th), Math.cos(th)], v = [Math.cos(th), -Math.sin(th)];
    const at = (k, q = 0) => out.body([k * u[0] + q * v[0], hull.zh + k * u[1] + q * v[1]]);
    const ln = (p, q, sw) => `<line x1="${n1(p[0])}" y1="${n1(p[1])}" x2="${n1(q[0])}" y2="${n1(q[1])}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const hip = at(0), head = at(0.6), sad = Math.abs(psi) > 90 * RAD;
    let man = ln(hip, at(0.5), 4) + ln(at(0.44), at(0.3, 0.2), 4) + ln(at(0.44), at(0.3, -0.2), 4) + ln(at(0.3, -0.6), at(0.3, 0.6), 2.5);
    for (const sg of [-1, 1]) man += ln(at(0.3, sg * 0.5), at(0.3, sg * 0.62), 8);
    const m = sad ? [0.557, 0.592] : [0.578, 0.543], ma = at(m[0], -0.036), mc = at(m[1]), mb = at(m[0], 0.036), eye = q => { const p = at(0.618, q); return `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="2" fill="${INK}"/>`; };
    man += `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="${n1(0.085 * S)}" fill="#fff" stroke="${INK}" stroke-width="4"/>` + eye(-0.03) + eye(0.03) +
      `<path d="M${n1(ma[0])} ${n1(ma[1])}Q${n1(mc[0])} ${n1(mc[1])} ${n1(mb[0])} ${n1(mb[1])}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    let extra = `<circle cx="${n1(hip[0])}" cy="${n1(hip[1])}" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    if (cfg.auto) {                                           // centre of gravity and centre of buoyancy, kept in line
      const G = out.body(hull.cg(th)), B = out.X(out.fl.B);
      extra += `<line x1="${n1(B[0])}" x2="${n1(B[0])}" y1="${n1(B[1])}" y2="${n1(B[1] - 190)}" stroke="${RESTORE}" stroke-width="2" stroke-dasharray="5 6"/>` +
        `<circle cx="${n1(B[0])}" cy="${n1(B[1])}" r="6" fill="${RESTORE}"/><circle cx="${n1(G[0])}" cy="${n1(G[1])}" r="6" fill="${INK}"/>`;
    } else if (mine && !b.over) {
      // Gauge under the hull: the two tilts at which it capsizes, the tilt now, and the room left to the nearer one.
      const [lo, hi] = hull.limits(th), R = 0.52 * S, pt = (a, r = R) => [CX - r * Math.sin(a), WY + r * Math.cos(a)];
      const lim = psi >= 0 ? hi : -lo, room = Math.max(0, lim - Math.abs(psi)), tone = room < 0.35 * Math.max(lim, 0.01) ? CAPSIZE : RESTORE, sg = psi >= 0 ? 1 : -1;
      const arc = (a, b) => { const p = pt(a), q = pt(b); return `M${CX} ${WY}L${n1(p[0])} ${n1(p[1])}A${R} ${R} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 1 : 0} ${n1(q[0])} ${n1(q[1])}Z`; };
      extra += `<path d="${arc(psi, sg * lim)}" fill="${tone}" opacity="0.3"/>`;
      for (const a of [-lo, hi]) { const p = pt(a, R + 8), q = pt(a, R + 34); extra += `<line x1="${CX}" y1="${WY}" x2="${n1(p[0])}" y2="${n1(p[1])}" stroke="${CAPSIZE}" stroke-width="3" stroke-dasharray="7 5"/><text x="${n1(q[0])}" y="${n1(q[1] + 7)}" text-anchor="middle" class="g-lim" fill="${CAPSIZE}">${Math.round(a / RAD * (a < 0 ? -1 : 1))}°</text>`; }
      const tip = pt(psi, R + 6);
      extra += `<line x1="${CX}" y1="${WY}" x2="${n1(tip[0])}" y2="${n1(tip[1])}" stroke="${tone}" stroke-width="5" stroke-linecap="round"/>`;
    }
    const px = CX + S * (b.x0 + w.dx), py = WY - S * w.dy;
    return `<g transform="translate(${n1(px - CX)} ${n1(py - WY)}) rotate(${n1(w.alpha / RAD)} ${CX} ${WY})"${mine || cfg.auto ? '' : ' opacity="0.3"'}>${out.svg}${man}${extra}</g>` +
      (b.over ? `<g opacity="${mine ? 1 : 0.3}">${splash(px, py, 1.3)}</g>` : '');
  }

  function draw() {
    const e0 = WAVES[waveKey];
    let d = '';
    for (let x = -3.2; x <= 3.21; x += 0.1) { const w = wave(e0, t, x); d += `${d ? 'L' : 'M'}${n1(CX + S * (x + w.dx))} ${n1(WY - S * w.dy)}`; }
    sceneEl.innerHTML = `<path d="${d}L1000 800L-200 800Z" class="water"/>` +
      boats.map((b, i) => (i === me ? '' : boatSVG(b, false))).join('') + (boats[me] ? boatSVG(boats[me], true) : '') +
      `<path d="${d}" fill="none" class="waterline"/>` +
      (!cfg.auto && state !== 'idle' ? `<rect x="0" y="0" width="${n1(800 * Math.min(1, t / P.run))}" height="6" fill="${INK}" opacity="0.25"/>` : '') +
      (outcome ? `<text x="${CX}" y="96" text-anchor="middle" class="g-score" fill="${outcome === 'ok' ? RESTORE : CAPSIZE}">${outcome === 'ok' ? '✓' : '✗'}</text>` : '');
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.wave) { waveKey = b.dataset.wave; reset(); }
    else if (b === go) start();
    else if (b === next) advance();
  });
  for (const b of el.querySelectorAll('[data-lean]')) {
    b.addEventListener('pointerdown', e => { press = +b.dataset.lean; b.setPointerCapture(e.pointerId); api.poke(); e.preventDefault(); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => { press = 0; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const api = {
    set, stop,
    poke() { if (state === 'idle') start(); },
    /** The hull's shape changed (playground): show it, unless a go is under way. */
    refresh() { if (state !== 'running') reset(); },
  };
  return api;
}
