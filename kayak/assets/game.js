// The balancing game: a kayak cross-section in beam waves and a paddler who leans at the hips.
// A leans left, D leans right. The physics lives in balance.js.
import { sectionSVG, arrow, INK, RESTORE, CAPSIZE } from './draw.js';
import { makeHull, step, ideal, wave, wobble, score, P, WAVES, RAD } from './balance.js';

/** Best score so far for each hull key, shared by every game on the page. */
export const best = {};

const CX = 400, WY = 300, S = 330, KX = (2 * Math.PI) / 1100, DT = 1 / 120, OMEGA = (2 * Math.PI) / P.period;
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
 * set({ hulls: [{ key, label, color, poly, A, kg } | { ..., make() -> { poly, A, kg } }], select, wave, auto })
 *   auto: no controls; the perfectly stable paddler balances for ever.
 */
export function createGame(el) {
  el.innerHTML = `<svg class="g-scene" viewBox="0 0 800 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <svg class="g-plot" viewBox="0 0 520 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <div class="g-bar">
      <div class="shapes g-hulls"></div>
      <div class="mode g-waves">${Object.keys(WAVES).map(k => `<button type="button" data-wave="${k}">${k}</button>`).join('')}</div>
      <div class="g-keys"><button type="button" data-lean="-1" aria-label="A">A</button><button type="button" class="g-go"></button><button type="button" data-lean="1" aria-label="D">D</button></div>
    </div>`;
  const sceneEl = el.querySelector('.g-scene'), plotEl = el.querySelector('.g-plot'), hullsEl = el.querySelector('.g-hulls'), go = el.querySelector('.g-go');
  let cfg = { hulls: [] }, hi = 0, waveKey = 'medium', hull = null, color = INK;
  let state = 'idle', t = 0, s, sh, theta = 0, sum = 0, n = 0, hist = [], final = null, raf = 0, last = 0, acc = 0, press = 0;

  function set(c) {
    cfg = c;
    hi = Math.max(0, c.hulls.findIndex(h => h.key === c.select));
    waveKey = c.wave ?? waveKey;
    el.classList.toggle('auto', !!c.auto);
    hullsEl.hidden = c.hulls.length < 2;
    hullsEl.innerHTML = c.hulls.map((h, i) => `<button type="button" data-hull="${i}" style="--c:${h.color}">${h.label}</button>`).join('');
    live = c.auto ? null : api;
    reset();
  }
  function reset() {
    const h = cfg.hulls[hi];
    if (!h) return;
    const d = h.make ? h.make() : h;
    hull = makeHull(d.poly, d.A, d.kg);
    color = d.color ?? h.color ?? INK;
    t = 0; s = { phi: 0, rate: 0 }; sh = { phi: 0, rate: 0 }; theta = 0; sum = 0; n = 0; hist = []; final = null; acc = 0;
    state = cfg.auto ? 'running' : 'idle';
    for (const b of el.querySelectorAll('[data-hull]')) b.setAttribute('aria-pressed', +b.dataset.hull === hi);
    for (const b of el.querySelectorAll('[data-wave]')) b.setAttribute('aria-pressed', b.dataset.wave === waveKey);
    sync();
    draw();
    if (state === 'running') run();
  }
  function sync() { go.textContent = state === 'done' ? 'retry' : 'play'; go.disabled = state === 'running'; el.dataset.state = state; }
  function start() { reset(); state = 'running'; sync(); run(); }
  function run() { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (live === api) live = null; if (state === 'running' && !cfg.auto) { state = 'idle'; sync(); } }
  function finish() {
    state = 'done';
    final = score(sum, n, WAVES[waveKey], Math.min(t, P.run));
    const key = cfg.hulls[hi].key;
    best[key] = Math.max(best[key] ?? 0, final);
    sync();
  }

  function frame(now) {
    raf = 0;
    if (state !== 'running') return;
    acc += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const amp = WAVES[waveKey];
    while (acc >= DT && state === 'running') {
      acc -= DT;
      if (cfg.auto) theta = ideal(hull, s, amp, t);
      else {
        const dir = Math.max(-1, Math.min(1, held.d - held.a + press));
        theta = Math.max(-P.leanMax, Math.min(P.leanMax, theta + dir * P.leanRate * DT));
        step(hull, sh, ideal(hull, sh, amp, t), amp, t, DT);       // the perfect paddler, in the same waves
        sum += s.phi ** 2; n++;
      }
      step(hull, s, theta, amp, t, DT);
      t += DT;
      if (Math.abs(s.phi) > 90 * RAD) { s.phi = Math.sign(s.phi) * Math.PI; s.rate = 0; finish(); }
      else if (!cfg.auto && t >= P.run) finish();
    }
    if (!cfg.auto) hist.push([t, wave(amp, t).alpha, sh.phi, s.phi]);
    draw();
    if (state === 'running') raf = requestAnimationFrame(frame);
  }

  function draw() {
    const amp = WAVES[waveKey], { alpha } = wave(amp, t), a = amp * RAD * Math.min(1, t / 2), psi = s.phi - alpha;
    const surf = x => WY + (a / KX) * Math.cos(KX * (x - CX) - OMEGA * t);
    let d = `M-20 ${n1(surf(-20))}`;
    for (let x = 0; x <= 820; x += 20) d += `L${x} ${n1(surf(x))}`;
    const out = sectionSVG({ poly: hull.poly, A: hull.A, kg: hull.kg, heel: psi, S, cx: CX, wy: WY, seat: 0, color, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0 });
    const dy = wobble(t) * (state === 'idle' ? 0 : 1), u = [Math.sin(theta), Math.cos(theta)], v = [Math.cos(theta), -Math.sin(theta)];
    const at = (k, w = 0) => out.body([k * u[0] + w * v[0], hull.zh + k * u[1] + w * v[1]]);
    const ln = (p, q, w) => `<line x1="${n1(p[0])}" y1="${n1(p[1])}" x2="${n1(q[0])}" y2="${n1(q[1])}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
    const hip = at(0), head = at(0.6), G = out.body(hull.cg(theta, dy)), B = out.X(out.fl.B), gz = hull.gz(psi, theta, dy);
    const tone = gz > -0.002 ? RESTORE : CAPSIZE;
    let man = ln(hip, at(0.5), 5) + ln(at(0.44), at(0.3, 0.2), 5) + ln(at(0.44), at(0.3, -0.2), 5) + ln(at(0.3, -0.6), at(0.3, 0.6), 3);
    for (const sg of [-1, 1]) man += ln(at(0.3, sg * 0.5), at(0.3, sg * 0.62), 11);
    man += `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="${n1(0.085 * S)}" fill="#fff" stroke="${INK}" stroke-width="5"/>`;
    const marks = `<line x1="${n1(B[0])}" x2="${n1(B[0])}" y1="${n1(B[1])}" y2="${n1(B[1] - 300)}" stroke="${tone}" stroke-width="2" stroke-dasharray="5 6"/>` +
      arrow(B, [B[0], B[1] - 60], tone, 3) + arrow(G, [G[0], G[1] + 60], INK, 3) +
      `<circle cx="${n1(B[0])}" cy="${n1(B[1])}" r="7" fill="${tone}"/><circle cx="${n1(G[0])}" cy="${n1(G[1])}" r="7" fill="${INK}"/>` +
      `<circle cx="${n1(hip[0])}" cy="${n1(hip[1])}" r="8" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
    sceneEl.innerHTML = `<path d="${d}L820 600L-20 600Z" class="water"/>` +
      `<g transform="translate(0 ${n1(surf(CX) - WY)}) rotate(${n1(alpha / RAD)} ${CX} ${WY})">${out.svg}${man}${marks}</g>` +
      `<path d="${d}" fill="none" class="waterline"/>` +
      (final != null ? `<text x="${CX}" y="120" text-anchor="middle" class="g-score">${final}<tspan class="g-of"> / 100</tspan></text>` : '');
    if (!cfg.auto) plot(amp);
  }

  function plot(amp) {
    const L = 46, R = 512, T = 10, Bm = 150, yr = Math.max(20, amp * 1.7) * RAD;
    const x = tt => L + ((R - L) * tt) / P.run, y = ang => (T + Bm) / 2 - ((Bm - T) / 2) * Math.max(-1, Math.min(1, ang / yr));
    const path = i => (hist.length > 1 ? `M${hist.map(h => n1(x(h[0])) + ' ' + n1(y(h[i]))).join('L')}` : '');
    const tick = deg => `<text x="${L - 8}" y="${n1(y(deg * RAD) + 5)}" text-anchor="end" class="tick">${deg > 0 ? '+' : ''}${deg}°</text>`;
    plotEl.innerHTML = `<line x1="${L}" x2="${R}" y1="${y(0)}" y2="${y(0)}" stroke="#d9d6cf" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${Bm}" stroke="${INK}" stroke-width="2"/>` +
      tick(amp) + tick(0) + tick(-amp) +
      `<path d="${path(1)}" fill="none" stroke="#9fb9c9" stroke-width="2"/><path d="${path(2)}" fill="none" stroke="${RESTORE}" stroke-width="3"/><path d="${path(3)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      `<text x="${L + 8}" y="${Bm + 17}" class="leg" fill="#6f93a8">waves</text><text x="${L + 90}" y="${Bm + 17}" class="leg" fill="${RESTORE}">perfect</text><text x="${L + 178}" y="${Bm + 17}" class="leg" fill="${INK}">you</text>` +
      `<text x="${R}" y="${Bm + 17}" text-anchor="end" class="tick">${P.run} s</text>`;
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hull != null) { hi = +b.dataset.hull; reset(); }
    else if (b.dataset.wave) { waveKey = b.dataset.wave; reset(); }
    else if (b === go) start();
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
