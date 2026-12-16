// The balancing game: kayak cross-sections on moving water, each with a paddler who leans at
// the hips. A leans left, D leans right. The aim is not to capsize. The physics lives in balance.js.
import { sectionSVG, splash, INK, RESTORE, CAPSIZE } from './draw.js';
import { makeHull, step, ideal, water, limits, P, WATER, RAD } from './balance.js';

/** The waters each hull key has stayed upright in so far, shared by every game on the page. */
export const survived = {};
export const WATER_LABELS = { flat: 'flat', small: 'small', medium: 'medium', large: 'large', chop: 'wind chop', swell: 'ocean swell', face: 'wave face', current: 'current', surf: 'standing wave' };

const CX = 400, WY = 290, S = 185, DT = 1 / 240, GAP = 1.35;      // px, px, px per metre (the water is drawn to the same scale), s, metres between kayaks
const COOL = 8;                                                    // seconds on the standing wave before the sunglasses come out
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
 * set({ hulls, stages | waters, water, auto, target, onStage })
 *   hulls: [{ key, label, color, poly, A, kg } | { ..., make() -> { poly, A, kg, color } }].
 *   stages: a guided walk, [{ water, hull }] in order; hull is a key, or null to let the player choose.
 *           onStage('small/rec' | 'intro') is called as the walk moves on.
 *   waters: otherwise, the WATER keys on offer (a picker if more than one); with several hulls there is a hull picker too.
 *   auto: no controls; the perfectly stable paddler balances for ever (first hull, `water`), holding the tilt `target` (degrees).
 * On waves the hulls ride side by side and one is the player's; on other waters only the player's is shown.
 */
export function createGame(el) {
  el.innerHTML = `<svg class="g-scene" viewBox="0 0 800 530" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <div class="g-bar">
      <div class="g-track"></div>
      <div class="g-keys"><button type="button" data-lean="-1" aria-label="A">A</button><button type="button" class="g-go"></button><button type="button" data-lean="1" aria-label="D">D</button><button type="button" class="g-next" aria-label="next">→</button></div>
    </div>`;
  const sceneEl = el.querySelector('.g-scene'), track = el.querySelector('.g-track'), go = el.querySelector('.g-go'), next = el.querySelector('.g-next');
  let cfg = { hulls: [] }, boats = [], si = 0, wk = 'flat', me = 0, results = {}, tried = false;
  let state = 'idle', t = 0, raf = 0, last = 0, acc = 0, press = 0, outcome = null;
  const stage = () => cfg.stages?.[si], guided = () => !!cfg.stages;

  function set(c) {
    cfg = c;
    si = 0; results = {};
    wk = guided() ? c.stages[0].water : c.water ?? c.waters?.[0] ?? 'flat';
    me = guided() && stage().hull ? c.hulls.findIndex(h => h.key === stage().hull) : 0;
    el.classList.toggle('auto', !!c.auto);
    el.classList.toggle('guided', guided());
    live = c.auto ? null : api;
    reset();
    c.onStage?.('intro');
  }
  function reset() {
    if (!cfg.hulls.length) return;
    const w = WATER[wk], all = w.kind === 'wave' && cfg.hulls.length > 1 && !cfg.auto;
    boats = cfg.hulls.map((h, i) => {
      if (!all && i !== me) return null;
      const d = h.make ? h.make() : h;
      return { key: h.key, hull: makeHull(d.poly, d.A, d.kg), color: d.color ?? h.color ?? INK, x0: all ? (i - (cfg.hulls.length - 1) / 2) * GAP : 0, s: { phi: P.tilt0, rate: 0, x: w.L ? w.L / 4 : 0, v: 0 }, theta: 0, over: false };
    });
    t = 0; acc = 0; outcome = null; tried = false;
    state = cfg.auto ? 'running' : 'idle';
    sync();
    draw();
    if (state === 'running') run();
  }
  function sync() {
    go.textContent = state === 'done' ? 'retry' : 'play';
    go.disabled = state === 'running';
    next.hidden = !guided();
    next.disabled = !(state === 'done' && si < (cfg.stages?.length ?? 0) - 1);
    el.dataset.state = state;
    const busy = state === 'running';
    if (guided()) {
      const rows = [...new Set(cfg.stages.map(s => s.water))];
      const cell = (w, i) => {
        const r = results[w + '/' + cfg.hulls[i].key], row = stage().water === w, cur = row && i === me, pick = row && !stage().hull && !busy;
        return `<${pick ? 'button type="button"' : 'span'} class="g-cell${cur ? ' cur' : ''}${r ? ' ' + r : ''}${pick ? ' pick' : ''}" data-hull="${i}" style="--c:${cfg.hulls[i].color}">${r === 'ok' ? '✓' : r === 'over' ? '✗' : ''}</${pick ? 'button' : 'span'}>`;
      };
      track.style.setProperty('--n', cfg.hulls.length);
      track.innerHTML = '<span></span>' + cfg.hulls.map(h => `<b style="color:${h.color}">${h.label}</b>`).join('') +
        rows.map(w => `<i>${WATER_LABELS[w]}</i>` + cfg.hulls.map((_, i) => cell(w, i)).join('')).join('');
    } else {
      track.innerHTML = (cfg.hulls.length > 1 ? `<div class="shapes">${cfg.hulls.map((h, i) => `<button type="button" data-hull="${i}" style="--c:${h.color}" aria-pressed="${i === me}"${busy ? ' disabled' : ''}>${h.label}</button>`).join('')}</div>` : '') +
        ((cfg.waters?.length ?? 0) > 1 ? `<div class="shapes g-waters" style="--c:${INK}">${cfg.waters.map(w => `<button type="button" data-water="${w}" aria-pressed="${w === wk}"${busy ? ' disabled' : ''}>${WATER_LABELS[w]}</button>`).join('')}</div>` : '');
    }
  }
  function start() {
    reset();
    state = 'running'; tried = true;
    if (guided()) cfg.onStage?.(wk + '/' + cfg.hulls[me].key);
    sync(); run();
  }
  function run() { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (live === api) live = null; if (state === 'running' && !cfg.auto) { state = 'idle'; sync(); } }
  function finish(ok) {
    state = 'done'; outcome = ok ? 'ok' : 'over';
    const key = boats[me].key;
    if (guided() && results[wk + '/' + key] !== 'ok') results[wk + '/' + key] = outcome;
    if (ok) (survived[key] ??= new Set()).add(wk);
    sync();
  }
  function advance() {
    if (!guided() || si >= cfg.stages.length - 1) return;
    si++; wk = stage().water;
    if (stage().hull) me = cfg.hulls.findIndex(h => h.key === stage().hull);
    reset();
    cfg.onStage?.(wk + (stage().hull ? '/' + stage().hull : ''));
  }

  function frame(now) {
    raf = 0;
    if (state !== 'running') return;
    acc += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const w = WATER[wk];
    while (acc >= DT && state === 'running') {
      acc -= DT;
      boats.forEach((b, i) => {
        if (!b || b.over) return;
        if (cfg.auto) b.theta = ideal(b.hull, b.s, w, t, b.x0, (cfg.target ?? 0) * RAD);
        else if (i === me) b.theta = Math.max(-P.leanMax, Math.min(P.leanMax, b.theta + Math.max(-1, Math.min(1, held.d - held.a + press)) * P.leanRate * DT));
        const E = step(b.hull, b.s, b.theta, w, t, DT, b.x0), psi = b.s.phi - E.alpha;
        if (Math.abs(psi) > 100 * RAD) b.over = Math.sign(psi);
        else if (w.L && Math.abs(b.s.x) > w.L / 2) b.over = 'washed';             // carried over the crest
        if (b.over && i === me && !cfg.auto) finish(false);
      });
      t += DT;
      if (!cfg.auto && state === 'running' && t >= P.run) finish(true);
    }
    draw();
    if (state === 'running') raf = requestAnimationFrame(frame);
  }

  // Where a point of the water at rest position x (m) is drawn, and the camera for long swells.
  function view() {
    const w = WATER[wk], mine = boats[me], Em = mine ? water(w, t, mine.x0, mine.s) : null;
    const cam = w.follow && Em ? [Em.dx, Em.dy] : [0, 0];
    const surf = x => {
      if (w.kind === 'wave') { const E = water(w, t, x); return [CX + S * (x + E.dx - cam[0]), WY - S * (E.dy - cam[1])]; }
      if (w.kind === 'face') { const a = Em.alpha, h = 0.9; return [CX + S * x, WY + S * h * Math.tanh((x * Math.tan(a)) / h)]; }
      if (w.kind === 'surf') return [CX + S * (x - w.L / 4), WY + 40 + S * Em.amp * Math.cos(Em.kk * x)];
      return [CX + S * x, WY];
    };
    return { w, cam, surf };
  }

  function boatSVG(b, mine, V) {
    const w = V.w, E = water(w, t, b.x0, b.s), psi = typeof b.over === 'number' && b.over ? b.over * Math.PI : b.s.phi - E.alpha, hull = b.hull;
    const out = sectionSVG({ poly: hull.poly, A: hull.A, kg: hull.kg, heel: psi, S, cx: CX, wy: WY, seat: 0, color: b.color, paddler: 0, legs: 0, vec: 0, arm: 0, curl: 0 });
    const th = b.over ? 0 : b.theta, u = [Math.sin(th), Math.cos(th)], v = [Math.cos(th), -Math.sin(th)];
    const at = (k, q = 0) => out.body([k * u[0] + q * v[0], hull.zh + k * u[1] + q * v[1]]);
    const ln = (p, q, sw) => `<line x1="${n1(p[0])}" y1="${n1(p[1])}" x2="${n1(q[0])}" y2="${n1(q[1])}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const hip = at(0), head = at(0.6), sad = Math.abs(psi) > 90 * RAD;
    let man = ln(hip, at(0.5), 4) + ln(at(0.44), at(0.3, 0.2), 4) + ln(at(0.44), at(0.3, -0.2), 4) + ln(at(0.3, -0.6), at(0.3, 0.6), 2.5);
    for (const sg of [-1, 1]) man += ln(at(0.3, sg * 0.5), at(0.3, sg * 0.62), 8);
    const m = sad ? [0.557, 0.592] : [0.578, 0.543], ma = at(m[0], -0.036), mc = at(m[1]), mb = at(m[0], 0.036), eye = q => { const p = at(0.618, q); return `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="2" fill="${INK}"/>`; };
    man += `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="${n1(0.085 * S)}" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
    if (mine && w.kind === 'surf' && t > COOL && !b.over) {      // stayed on the wave: sunglasses
      const l = at(0.622, -0.07), r = at(0.622, 0.07);
      man += ln(l, r, 2.5) + [-0.034, 0.034].map(q => { const p = at(0.612, q); return `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(0.027 * S)}" ry="${n1(0.02 * S)}" fill="${INK}" transform="rotate(${n1((psi + th + E.alpha) / RAD)} ${n1(p[0])} ${n1(p[1])})"/>`; }).join('');
    } else man += eye(-0.03) + eye(0.03);
    man += `<path d="M${n1(ma[0])} ${n1(ma[1])}Q${n1(mc[0])} ${n1(mc[1])} ${n1(mb[0])} ${n1(mb[1])}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    let extra = `<circle cx="${n1(hip[0])}" cy="${n1(hip[1])}" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    if (cfg.auto) {                                           // centre of gravity and centre of buoyancy
      const G = out.body(hull.cg(th)), B = out.X(out.fl.B);
      extra += (w.kind === 'wave' ? `<line x1="${n1(B[0])}" x2="${n1(B[0])}" y1="${n1(B[1])}" y2="${n1(B[1] - 190)}" stroke="${RESTORE}" stroke-width="2" stroke-dasharray="5 6"/>` : '') +
        `<circle cx="${n1(B[0])}" cy="${n1(B[1])}" r="6" fill="${RESTORE}"/><circle cx="${n1(G[0])}" cy="${n1(G[1])}" r="6" fill="${INK}"/>`;
    } else if (mine && !b.over) {
      // Gauge under the hull: the tilts at which it capsizes, the tilt now, and the room left to the nearer one.
      const [lo, hi] = limits(hull, E, th), R = 0.52 * S, pt = (a, r = R) => [CX - r * Math.sin(a), WY + r * Math.cos(a)];
      const toHi = hi - psi, toLo = psi + lo, sg = toHi <= toLo ? 1 : -1, lim = sg > 0 ? hi : lo, room = Math.max(0, Math.min(toHi, toLo));
      if (lim < 2.7) {
        const tone = room < 0.35 * Math.max(lim, 0.01) ? CAPSIZE : RESTORE, a = psi, c = sg * lim, p = pt(a), q = pt(c);
        if (room > 0) extra += `<path d="M${CX} ${WY}L${n1(p[0])} ${n1(p[1])}A${R} ${R} 0 0 ${c > a ? 1 : 0} ${n1(q[0])} ${n1(q[1])}Z" fill="${tone}" opacity="0.3"/>`;
        for (const g of [-lo, hi]) {
          if (Math.abs(g) > 2.7) continue;
          const e1 = pt(g, R + 8), e2 = pt(g, R + 34);
          extra += `<line x1="${CX}" y1="${WY}" x2="${n1(e1[0])}" y2="${n1(e1[1])}" stroke="${CAPSIZE}" stroke-width="3" stroke-dasharray="7 5"/><text x="${n1(e2[0])}" y="${n1(e2[1] + 7)}" text-anchor="middle" class="g-lim" fill="${CAPSIZE}">${Math.round(Math.abs(g) / RAD)}°</text>`;
        }
        const tip = pt(psi, R + 6);
        extra += `<line x1="${CX}" y1="${WY}" x2="${n1(tip[0])}" y2="${n1(tip[1])}" stroke="${tone}" stroke-width="5" stroke-linecap="round"/>`;
      }
    }
    const [px, py] = V.surf(w.kind === 'surf' ? b.s.x : b.x0);
    return `<g transform="translate(${n1(px - CX)} ${n1(py - WY)}) rotate(${n1(E.alpha / RAD)} ${CX} ${WY})"${mine || cfg.auto ? '' : ' opacity="0.3"'}>${out.svg}${man}${extra}</g>` +
      (b.over ? `<g opacity="${mine ? 1 : 0.3}">${splash(px, py, 1.3)}</g>` : '');
  }

  function draw() {
    const V = view(), w = V.w, mine = boats[me];
    let d = '', back = '', marks = '';
    for (let x = -8; x <= 8.01; x += 0.1) { const p = V.surf(w.kind === 'surf' ? x + w.L / 4 : x); d += `${d ? 'L' : 'M'}${n1(p[0])} ${n1(p[1])}`; }
    if (w.follow) for (let k = -8; k <= 8; k++) {             // level lines a metre apart, so the rise and fall of a long swell shows
      const y = WY - S * (k - V.cam[1]);
      if (y > -10 && y < 540) back += `<line x1="0" x2="800" y1="${n1(y)}" y2="${n1(y)}" stroke="#d9d6cf" stroke-width="2" stroke-dasharray="14 10"/>`;
    }
    if (mine && (w.kind === 'flow' || w.kind === 'surf')) {    // streaks carried along by the moving water
      const E = water(w, t, 0, mine.s), U = w.U * Math.min(1, t / 2), span = 7;
      for (let i = 0; i < 9; i++) for (const depth of [0.16, 0.42]) {
        const x = ((((i * span) / 9 + (depth > 0.3 ? 0.4 : 0) + U * t * (depth > 0.3 ? 0.8 : 1)) % span) + span) % span - span / 2;
        const p = V.surf(w.kind === 'surf' ? x + w.L / 4 : x), q = V.surf(w.kind === 'surf' ? x + w.L / 4 + 0.22 : x + 0.22), o = depth * S;
        marks += `<path d="M${n1(p[0])} ${n1(p[1] + o)}L${n1(q[0])} ${n1(q[1] + o)}m-9 -6l9 6l-9 6" fill="none" stroke="#5aa2cf" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${Math.min(1, t / 1.5).toFixed(2)}"/>`;
      }
    }
    sceneEl.innerHTML = back + `<path d="${d}L1100 900L-300 900Z" class="water"/>` + marks +
      boats.map((b, i) => (b && i !== me ? boatSVG(b, false, V) : '')).join('') + (mine ? boatSVG(mine, true, V) : '') +
      `<path d="${d}" fill="none" class="waterline"/>` +
      (!cfg.auto && state !== 'idle' ? `<rect x="0" y="0" width="${n1(800 * Math.min(1, t / P.run))}" height="6" fill="${INK}" opacity="0.25"/>` : '') +
      (outcome ? `<text x="${CX}" y="96" text-anchor="middle" class="g-score" fill="${outcome === 'ok' ? RESTORE : CAPSIZE}">${outcome === 'ok' ? '✓' : '✗'}</text>` : '');
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.water) { wk = b.dataset.water; reset(); }
    else if (b.dataset.hull != null) { me = +b.dataset.hull; reset(); if (guided()) cfg.onStage?.(wk + '/' + cfg.hulls[me].key); }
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
