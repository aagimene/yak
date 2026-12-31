// The balancing game: kayak cross-sections on moving water, each with a paddler who leans at
// the hips. A leans left, D leans right. The aim is not to capsize. The physics lives in balance.js.
import { sectionSVG, splash, arrow, INK, RESTORE, CAPSIZE, GRAV } from './draw.js';
import { makeHull, step, ideal, water, limits, P, WATER, RAD } from './balance.js';

/** The waters each hull key has stayed upright in so far, shared by every game on the page. */
export const survived = {};
export const WATER_LABELS = { flat: 'flat', small: 'small', medium: 'medium', large: 'large', chop: 'wind chop', swell: 'ocean swell', face: 'wave face', current: 'current', surf: 'standing wave' };

const CX = 400, WY = 290, S = 185, DT = 1 / 240, GAP = 1.35;      // px, px, px per metre (the water is drawn to the same scale), s, metres between kayaks
const COOL = 8;                                                    // seconds on the standing wave before the sunglasses come out
const n1 = v => v.toFixed(1), ease = u => (u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2);
const FLIP = 900;                                                  // ms for a capsized kayak to finish rolling over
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
 *   stages: a guided walk, [{ water, hull }]; hull is a key, or null to let the player choose. The → button steps through
 *           them in order, but any cell of the table can be tried at any time. onStage('small/rec' | 'intro') is called as it moves.
 *   select: a game-style chooser instead (and a third, "Select the current", from currents: m/s, 0 = none): "Select your kayak" and "Select the scenario" (from waters), each cycled with ◀ ▶.
 *           Until play, a preview runs: the chosen kayak on the chosen water, balanced by the perfect paddler. onStage('flat/rec') on each change.
 *   onHull(key): (select) called when the kayak carousel moves. api.pick(key) moves it from outside; api.forget(key) clears that kayak's results.
 *   exit: { label, go() }: a button out of the game (to the next part of the story).
 *   rigid: (auto) the paddler sits still and does not lean.  side: (auto) several hulls ride side by side on waves.
 *   vectors: (auto) gravity and buoyancy arrows.  inset: (auto) 'arm', the righting-arm curve sitting upright and as leaned now;
 *           'lean', each paddler's hip lean over the last few seconds.
 *   waters: otherwise, the WATER keys on offer (a picker if more than one); with several hulls there is a hull picker too.
 *   auto: no controls; the perfectly stable paddler balances for ever (first hull, `water`), holding the tilt `target` (degrees).
 * On waves the hulls ride side by side and one is the player's; on other waters only the player's is shown.
 */
export function createGame(el) {
  el.innerHTML = `<svg class="g-scene" viewBox="0 0 800 530" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <div class="g-bar">
      <div class="g-track"></div>
      <div class="g-keys"><button type="button" data-lean="-1" aria-label="A">A</button><button type="button" class="g-go"></button><button type="button" data-lean="1" aria-label="D">D</button><button type="button" class="g-next" aria-label="next">→</button><button type="button" class="g-exit" hidden></button></div>
    </div>`;
  const exitEl = el.querySelector('.g-exit'), sceneEl = el.querySelector('.g-scene'), track = el.querySelector('.g-track'), go = el.querySelector('.g-go'), next = el.querySelector('.g-next');
  let cfg = { hulls: [] }, boats = [], si = 0, wk = 'flat', ci = 0, me = 0, results = {}, tried = false;
  let state = 'idle', t = 0, raf = 0, last = 0, acc = 0, press = 0, outcome = null, armTop = 0, overAt = null;
  const stage = () => cfg.stages?.[si], guided = () => !!cfg.stages;
  const curNow = () => (cfg.select && /wave|face/.test(WATER[wk].kind) ? cfg.currents?.[ci] ?? 0 : 0);      // a current runs under waves and faces only
  const W = () => (curNow() ? { ...WATER[wk], cur: curNow() } : WATER[wk]);       // the water now, with any current under it
  const combo = (h = cfg.hulls[me].key) => `${wk}/${curNow()}/${h}`;

  function set(c) {
    cfg = c;
    si = 0; ci = 0; results = {};
    wk = guided() ? c.stages[0].water : c.water ?? c.waters?.[0] ?? 'flat';
    me = guided() && stage().hull ? c.hulls.findIndex(h => h.key === stage().hull) : 0;
    el.classList.toggle('auto', !!c.auto);
    el.classList.toggle('guided', guided());
    live = c.auto ? null : api;
    el.classList.toggle('select', !!c.select);
    reset();
    c.onStage?.(c.select ? wk + '/' + c.hulls[me].key : 'intro');
  }
  function reset() {
    if (!cfg.hulls.length) return;
    const w = W(), all = w.kind === 'wave' && cfg.hulls.length > 1 && !cfg.select && (!cfg.auto || cfg.side);
    boats = cfg.hulls.map((h, i) => {
      if (!all && i !== me) return null;
      const d = h.make ? h.make() : h;
      return { key: h.key, hull: makeHull(d.poly, d.A, d.kg), color: d.color ?? h.color ?? INK, x0: all ? (i - (cfg.hulls.length - 1) / 2) * GAP : 0, s: { phi: P.tilt0, rate: 0, x: w.L ? w.L / 4 : 0, v: 0 }, theta: 0, over: false, trace: [] };
    });
    armTop = 0;
    if (cfg.inset === 'arm') for (const b of boats) if (b) for (let d = -60; d <= 60; d += 2) armTop = Math.max(armTop, 2.5 * Math.abs(b.hull.gz(d * RAD, 0)), 0.04);
    t = 0; acc = 0; outcome = null; tried = false; overAt = null;
    state = cfg.auto ? 'running' : cfg.select ? 'preview' : 'idle';
    sync();
    draw();
    if (state === 'running' || state === 'preview') run();
  }
  function sync() {
    go.textContent = state === 'done' && !cfg.select ? 'retry' : 'play';
    const busy = state === 'running';
    go.disabled = busy;
    next.hidden = !guided();
    exitEl.hidden = !cfg.exit;
    if (cfg.exit) exitEl.textContent = cfg.exit.label;
    next.disabled = busy || si >= (cfg.stages?.length ?? 0) - 1;
    el.dataset.state = state;
    if (cfg.select) {                                      // two carousels, as in a game's select screens
      const h = cfg.hulls[me], tick = r => (r === 'ok' ? ' <span class="ok">✓</span>' : r === 'over' ? ' <span class="no">✗</span>' : '');
      const done = Object.values(results).filter(r => r === 'ok').length, all = cfg.hulls.length * cfg.waters.reduce((n, w) => n + (cfg.currents && /wave|face/.test(WATER[w].kind) ? cfg.currents.length : 1), 0);
      const row = (kind, head, label, color, r) => `<div class="g-sel"><span class="g-sel-h">${head}</span><button type="button" data-cyc="${kind}" data-d="-1" aria-label="previous"${busy ? ' disabled' : ''}>◀</button>` +
        `<b class="g-sel-v" style="color:${color}">${label}${tick(r)}</b><button type="button" data-cyc="${kind}" data-d="1" aria-label="next"${busy ? ' disabled' : ''}>▶</button></div>`;
      track.innerHTML = row('hull', 'Select your kayak', h.label, h.color) +
        row('water', 'Select the scenario', WATER_LABELS[wk], INK) +
        (cfg.currents && /wave|face/.test(WATER[wk].kind) ? row('cur', 'Select the current', curNow() ? `${curNow()} m/s` : 'none', '#3f8fc4') : '') +
        `<span class="g-sel-r">${tick(results[combo()])}</span><span class="g-sel-n">✓ ${done} / ${all}</span>`;
      next.hidden = true;
    } else if (guided()) {
      const rows = [...new Set(cfg.stages.map(s => s.water))];
      const cell = (w, i) => {
        const r = results[w + '/' + cfg.hulls[i].key], cur = w === wk && i === me, pick = !busy;
        return `<${pick ? 'button type="button"' : 'span'} class="g-cell${cur ? ' cur' : ''}${r ? ' ' + r : ''}${pick ? ' pick' : ''}" data-hull="${i}" data-row="${w}" style="--c:${cfg.hulls[i].color}">${r === 'ok' ? '✓' : r === 'over' ? '✗' : ''}</${pick ? 'button' : 'span'}>`;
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
    if (guided() || cfg.select) cfg.onStage?.(wk + '/' + cfg.hulls[me].key);
    sync(); run();
  }
  function run() { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (live === api) live = null; if (state === 'running' && !cfg.auto) { state = 'idle'; sync(); } }
  function finish(ok) {
    state = 'done'; outcome = ok ? 'ok' : 'over';
    const key = boats[me].key;
    const rk = cfg.select ? combo(key) : wk + '/' + key;
    if ((guided() || cfg.select) && results[rk] !== 'ok') results[rk] = outcome;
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
    const flipping = boats.some(b => b?.flip && now - b.flip.at < FLIP);
    if (state !== 'running' && state !== 'preview' && !flipping) return;
    acc += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const w = W();
    const demo = cfg.auto || state === 'preview';
    while (acc >= DT && (state === 'running' || state === 'preview')) {
      acc -= DT;
      boats.forEach((b, i) => {
        if (!b || b.over) return;
        if (demo) b.theta = cfg.rigid ? 0 : ideal(b.hull, b.s, w, t, b.x0, (cfg.target ?? 0) * RAD);
        else if (i === me) b.theta = Math.max(-P.leanMax, Math.min(P.leanMax, b.theta + Math.max(-1, Math.min(1, held.d - held.a + press)) * P.leanRate * DT));
        const E = step(b.hull, b.s, b.theta, w, t, DT, b.x0), psi = b.s.phi - E.alpha;
        if (Math.abs(psi) > 100 * RAD) { b.over = Math.sign(psi); b.flip = { from: psi, at: performance.now() }; }
        else if (w.L && Math.abs(b.s.x) > w.L / 2) b.over = 'washed';             // carried over the crest
        if (b.over && i === me && !demo) finish(false);
      });
      t += DT;
      if (cfg.inset === 'lean' && Math.round(t / DT) % 8 === 0) for (const b of boats) if (b) { b.trace.push([t, b.theta]); if (b.trace.length > 300) b.trace.shift(); }
      if (!demo && state === 'running' && t >= P.run) finish(true);
    }
    if (demo && boats.every(b => !b || b.over)) {        // a demo that capsized plays again after a pause
      overAt ??= t;
      if (t - overAt > 2.5) { reset(); return; }
    }
    draw();
    if (state === 'running' || state === 'preview' || boats.some(b => b?.flip && performance.now() - b.flip.at < FLIP)) raf = requestAnimationFrame(frame);
  }

  // Where a point of the water at rest position x (m) is drawn, and the camera for long swells.
  function view() {
    const w = W(), mine = boats[me], Em = mine ? water(w, t, mine.x0, mine.s) : null;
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
    const w = V.w, E = water(w, t, b.x0, b.s), hull = b.hull;
    let psi = b.s.phi - E.alpha;
    if (typeof b.over === 'number' && b.over) {             // capsized: finish rolling over, from where it went past the point of no return
      const u = b.flip ? Math.min(1, (performance.now() - b.flip.at) / FLIP) : 1, from = b.flip?.from ?? b.over * Math.PI;
      psi = from + (b.over * Math.PI - from) * ease(u);
    }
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
      if (cfg.vectors) {                                     // gravity down from G, buoyancy up from B: equal forces
        const L = 92;
        extra += arrow(G, [G[0], G[1] + L], GRAV, 6) + arrow(B, [B[0], B[1] - L], RESTORE, 6);
      }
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
    if (mine && (w.kind === 'flow' || w.kind === 'surf' || w.cur)) {    // streaks carried along by the moving water
      const E = water(w, t, 0, mine.s), r = w.cur ? 0.25 : w.ramp ?? 2, U = w.cur || w.U, span = 7;
      const moved = U * (t < r ? (t * t) / (2 * r) : t - r / 2) - (w.kind === 'flow' || w.cur ? mine.s.x : 0);      // water past the kayak: a drifting kayak stops seeing it move
      for (let i = 0; i < 9; i++) for (const depth of [0.16, 0.42]) {
        const x = ((((i * span) / 9 + (depth > 0.3 ? 0.4 : 0) + moved * (depth > 0.3 ? 0.8 : 1)) % span) + span) % span - span / 2;
        const p = V.surf(w.kind === 'surf' ? x + w.L / 4 : x), q = V.surf(w.kind === 'surf' ? x + w.L / 4 + 0.22 : x + 0.22), o = depth * S;
        marks += `<path d="M${n1(p[0])} ${n1(p[1] + o)}L${n1(q[0])} ${n1(q[1] + o)}m-9 -6l9 6l-9 6" fill="none" stroke="#5aa2cf" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${Math.min(1, t / 1.5).toFixed(2)}"/>`;
      }
    }
    const inset = cfg.inset === 'arm' && mine ? armInset(mine, w) : cfg.inset === 'lean' ? leanInset() : '';
    sceneEl.innerHTML = back + `<path d="${d}L1100 900L-300 900Z" class="water"/>` + marks +
      boats.map((b, i) => (b && i !== me ? boatSVG(b, false, V) : '')).join('') + (mine ? boatSVG(mine, true, V) : '') +
      `<path d="${d}" fill="none" class="waterline"/>` +
      (!cfg.auto && state !== 'idle' && state !== 'preview' ? `<rect x="0" y="0" width="${n1(800 * Math.min(1, t / P.run))}" height="6" fill="${INK}" opacity="0.25"/>` : '') +
      inset + (outcome ? `<text x="${CX}" y="96" text-anchor="middle" class="g-score" fill="${outcome === 'ok' ? RESTORE : CAPSIZE}">${outcome === 'ok' ? '✓' : '✗'}</text>` : '');
  }

  /** The righting-arm curve of the hull with the paddler sitting upright (grey) and leaning as now (colour), and where the kayak is on it. */
  function armInset(b, w) {
    const x0 = 556, x1 = 776, y0 = 24, y1 = 184, ym = (y0 + y1) / 2, X = d => x0 + ((x1 - x0) * (d + 60)) / 120, Y = v => ym - ((y1 - y0) / 2) * (v / (armTop * 1.1));
    const clip = `<clipPath id="armclip"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath>`;
    const curve = th => { let p = ''; for (let d = -60; d <= 60; d += 2) p += `${p ? 'L' : 'M'}${n1(X(d))} ${n1(Y(b.hull.gz(d * RAD, th)))}`; return p; };
    const E = water(w, t, b.x0, b.s), psi = Math.max(-60 * RAD, Math.min(60 * RAD, b.s.phi - E.alpha)), dot = [X(psi / RAD), Y(b.hull.gz(psi, b.theta))];
    return `<g><rect x="${x0 - 14}" y="${y0 - 12}" width="${x1 - x0 + 28}" height="${y1 - y0 + 44}" rx="10" fill="#fff" opacity="0.85"/>` +
      `<line x1="${x0}" x2="${x1}" y1="${ym}" y2="${ym}" stroke="${INK}" stroke-width="1.5"/><line x1="${X(0)}" x2="${X(0)}" y1="${y0}" y2="${y1}" stroke="${INK}" stroke-width="1.5"/>` +
      clip + `<g clip-path="url(#armclip)"><path d="${curve(0)}" fill="none" stroke="${INK}" stroke-width="3" opacity="0.3"/><path d="${curve(b.theta)}" fill="none" stroke="${b.color}" stroke-width="4"/></g>` +
      `<circle cx="${n1(dot[0])}" cy="${n1(dot[1])}" r="7" fill="#fff" stroke="${b.color}" stroke-width="3"/>` +
      `<text x="${x0}" y="${y1 + 24}" class="g-ax">−60°</text><text x="${x1}" y="${y1 + 24}" text-anchor="end" class="g-ax">60°</text><text x="${X(0)}" y="${y1 + 24}" text-anchor="middle" class="g-ax">tilt</text>` +
      `<text x="${X(0) + 8}" y="${y0 + 10}" class="g-ax">righting arm</text></g>`;
  }
  /** Each paddler's hip lean over the last few seconds, in the colour of their hull. */
  function leanInset() {
    const x0 = 70, x1 = 770, y0 = 432, y1 = 512, ym = (y0 + y1) / 2, span = 8, X = tt => x1 - ((x1 - x0) * (t - tt)) / span, Y = th => ym - ((y1 - y0) / 2) * (th / P.leanMax);
    let s = `<rect x="${x0 - 62}" y="${y0 - 14}" width="${x1 - x0 + 76}" height="${y1 - y0 + 28}" rx="10" fill="#fff" opacity="0.88"/>` +
      `<line x1="${x0}" x2="${x1}" y1="${ym}" y2="${ym}" stroke="${INK}" stroke-width="1.5"/><text x="${x0 - 10}" y="${ym + 6}" text-anchor="end" class="g-ax">hip lean</text>`;
    for (const b of boats) if (b && b.trace.length > 1) s += `<path d="M${b.trace.filter(p => t - p[0] <= span).map(p => `${n1(X(p[0]))} ${n1(Y(p[1]))}`).join('L')}" fill="none" stroke="${b.color}" stroke-width="3.5" stroke-linejoin="round"/>`;
    return s;
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cyc) {                                     // ◀ ▶ on a select carousel
      const d = +b.dataset.d;
      if (b.dataset.cyc === 'hull') { me = (me + d + cfg.hulls.length) % cfg.hulls.length; cfg.onHull?.(cfg.hulls[me].key); }
      else if (b.dataset.cyc === 'cur') ci = (ci + d + cfg.currents.length) % cfg.currents.length;
      else { const ws = cfg.waters, i = ws.indexOf(wk); wk = ws[(i + d + ws.length) % ws.length]; }
      reset();
      cfg.onStage?.(wk + '/' + cfg.hulls[me].key);
    }
    else if (b.dataset.water) { wk = b.dataset.water; reset(); }
    else if (b.dataset.hull != null) {
      me = +b.dataset.hull;
      if (b.dataset.row) {                                   // any cell of the guided table: that water and hull
        wk = b.dataset.row;
        const k = cfg.stages.findIndex(s => s.water === wk && (s.hull === cfg.hulls[me].key || s.hull == null));
        if (k >= 0) si = k;
      }
      reset();
      if (guided()) cfg.onStage?.(wk + '/' + cfg.hulls[me].key);
    }
    else if (b === go) start();
    else if (b === next) advance();
    else if (b === exitEl) cfg.exit?.go();
  });
  for (const b of el.querySelectorAll('[data-lean]')) {
    b.addEventListener('pointerdown', e => { press = +b.dataset.lean; b.setPointerCapture(e.pointerId); api.poke(); e.preventDefault(); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => { press = 0; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const api = {
    set, stop,
    poke() { if (state === 'idle' || state === 'preview') start(); },
    /** Select the kayak with this key (select mode), unless a go is under way. */
    pick(key) { const i = cfg.hulls.findIndex(h => h.key === key); if (i >= 0 && i !== me && state !== 'running') { me = i; reset(); cfg.onStage?.(wk + '/' + key); } },
    /** Forget the results of the kayak with this key (its shape changed). */
    forget(key) { for (const k of Object.keys(results)) if (k.endsWith('/' + key)) delete results[k]; sync(); },
    /** The hull's shape changed (playground): show it, unless a go is under way. */
    refresh() { if (state !== 'running') reset(); },
  };
  return api;
}
