/* Card maker engine.
   The card is a painted fairground board, the kind with holes to put your face through.
   Each hole says "their face goes here" until a photo goes in.
   Cards.mount(svg, opts) draws a song from songs.js and returns { setSong, setFace, setNames, setJoke, tap, act }.
   opts.clock() gives the beat (Music.pos by default, or a YouTube clock in a real card).
   Scenes are at the end of this file: one function per scene id in songs.js. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const CREAM = '#fff3dc', INK = '#2a1215', WOOD = '#d6b88a', HOLE = '#1d1416';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const ease = p => .5 - .5 * Math.cos(TAU * p);
const hit = p => Math.exp(-5 * p);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const tf = (e, v) => e.setAttribute('transform', v);

// ---------- moves ----------
// A move gets q = { beat, b (whole beat), p (0..1 in the beat), inBar, bar, meter, t (seconds), i, prop }
// Body moves return { x, y, rot, sx, head, kl, kr }. Arm moves return { L: [a1, a2], R: [a1, a2] }:
// a1 swings the upper arm out from hanging straight down, a2 bends the elbow (minus is across the body).
const BODY = {
  idle: q => ({ y: 1.2 * Math.sin(q.t * 2.2), head: 2 * Math.sin(q.t * 1.3 + q.i) }),
  bob: q => ({ y: 3 * Math.cos(TAU * q.p), head: 3 * Math.sin(Math.PI * q.beat) }),
  sway: q => { const s = Math.sin(Math.PI * q.beat); return { x: 5 * s, rot: 4 * s, head: -3 * s, y: 1.5 * Math.cos(TAU * q.p) }; },
  step: q => {
    const s = Math.sin(Math.PI * q.beat), up = Math.sin(Math.PI * q.p);
    return { x: 7 * s, rot: 2 * s, y: 2 * Math.cos(TAU * q.p), kl: q.b % 2 ? 0 : .6 * up, kr: q.b % 2 ? .6 * up : 0 };
  },
  hip: q => { const s = Math.sin(Math.PI * q.beat); return { x: 4 * s, rot: -6 * s, head: 5 * s, y: 1.5 * Math.cos(TAU * q.p) }; },
  jump: q => {
    if (q.inBar >= 1) return BODY.bob(q);
    const u = Math.sin(Math.PI * q.p);
    return { y: -20 * u, kl: .5 * u, kr: .5 * u };
  },
  kick: q => { const u = Math.sin(Math.PI * q.p); return { y: 2 * Math.cos(TAU * q.p), rot: (q.b % 2 ? 3 : -3) * u, kl: q.b % 2 ? 0 : u, kr: q.b % 2 ? u : 0 }; },
  march: q => { const u = Math.sin(Math.PI * q.p); return { y: -2 * u, kl: q.b % 2 ? 0 : .9 * u, kr: q.b % 2 ? .9 * u : 0, rot: 1.5 * Math.sin(Math.PI * q.beat) }; },
  shimmy: q => ({ x: 2.5 * Math.sin(4 * TAU * q.p), rot: 2 * Math.sin(4 * TAU * q.p), y: 1.5 * Math.cos(TAU * q.p) }),
  twirl: q => (q.bar % 2 === 0 && q.inBar < 2) ? { sx: Math.cos(Math.PI * q.inBar), y: -3 * Math.sin(Math.PI * q.inBar / 2) } : BODY.step(q),
  rock: q => { const s = Math.sin(Math.PI * q.beat / q.meter); return { x: 6 * s, rot: 3.5 * s, head: -4 * s }; },
  bounce: q => ({ y: -2.5 * Math.abs(Math.sin(TAU * q.p)), head: 2 * Math.sin(Math.PI * q.beat) }),
  lean: q => { const s = Math.sin(Math.PI * q.beat / 2); return { rot: 6 * s, x: 3 * s, y: -2 * Math.abs(Math.sin(TAU * q.p)), head: -3 * s }; }
};
const REST = {
  guitar: { L: [30, -112], R: [40, 143] },
  keytar: { L: [12, -78], R: [45, 62] },
  mic: { L: [-10, -156], R: [14, -22] },
  stand: { L: [40, -48], R: [14, -22] },
  candle: { L: [14, -118], R: [16, -112] },
  scroll: { L: [12, -104], R: [18, -96] },
  wheel: { L: [16, -70], R: [16, -70] },
  guiro: { L: [18, -104], R: [26, -98] }
};
const rest = q => REST[q.prop] || { L: [12, -18], R: [12, -18] };
const ARMS = {
  hold: q => rest(q),
  sing: q => { const e = ease(q.beat / 4 % 1), r = rest(q); return { L: r.L, R: [26 + 42 * e, -34 + 28 * e] }; },
  snap: q => { const k = q.b % 2 ? hit(q.p) : 0; return { L: [30, 118 + 12 * k], R: [30, 118 + 12 * k] }; },
  clap: q => {
    const c = q.b % 2 ? hit(q.p * 1.4) : (q.p > .6 ? (q.p - .6) / .4 : 0);
    const a = [lerp(42, 22, c), lerp(-55, -112, c)];
    return { L: a, R: a };
  },
  raise: q => { const s = Math.sin(Math.PI * q.beat); return { L: [158 + 8 * s, 12], R: [158 - 8 * s, 12] }; },
  cheer: q => { const s = Math.sin(TAU * q.p); return { L: [150 + 12 * s, 18], R: [150 - 12 * s, 18] }; },
  wave: q => { const r = rest(q); return { L: r.L, R: [140, 18 + 30 * Math.sin(Math.PI * q.beat)] }; },
  point: q => { const r = rest(q), up = [122, -6 + 8 * hit(q.p)]; return q.bar % 2 ? { L: r.L, R: up } : { L: up, R: r.R }; },
  strum: q => ({ L: [30, -112 + 15 * Math.sin(2 * TAU * q.p)], R: [40, 143 + 3 * Math.sin(Math.PI * q.beat)] }),
  keys: q => ({ L: [12, -78 + 6 * Math.sin(2 * TAU * q.p)], R: [45, 62 + 4 * Math.sin(Math.PI * q.beat)] }),
  shake: q => { const s = Math.sin(2 * TAU * q.p); return { L: [34 + 4 * s, 64 + 24 * s], R: [34 - 4 * s, 64 - 24 * s] }; },
  guiro: q => ({ L: REST.guiro.L, R: [26, -98 + 22 * Math.sin(2 * TAU * q.p)] }),
  candle: q => { const s = Math.sin(Math.PI * q.beat / 3); return { L: [14 + 3 * s, -118], R: [16 + 3 * s, -112] }; },
  heart: q => { const e = ease(q.beat / 4 % 1); return { L: [8, -126], R: [30 + 30 * e, -40 + 30 * e] }; },
  list: q => ({ L: REST.scroll.L, R: [18 + 6 * (q.b % 4) / 3, -96 + 6 * Math.sin(TAU * q.p)] }),
  steer: q => { const s = 6 * Math.sin(Math.PI * q.beat / 4); return { L: [16 + s, -70], R: [16 - s, -70] }; },
  drum: q => { const k = 10 * hit(q.p * 2 % 1); return { L: [16, -70 + (q.b % 2 ? k : 0)], R: [16, -70 + (q.b % 2 ? 0 : k)] }; },
  wag: q => { const r = rest(q); return { L: r.L, R: [62, 70 + 16 * Math.sin(2 * TAU * q.p)] }; },
  sleep: q => ({ L: [-8, -160], R: [-4, -166], tilt: 18 }),
  handjive: q => { const u = Math.sin(TAU * q.p * 2); return { L: [18, -100 + 14 * u], R: [18, -100 - 14 * u] }; },
  jive: q => {
    const up = q.bar % 2 === 0 && q.inBar < 2;
    const out = up ? [150, 0] : [78, -12 + 6 * Math.sin(Math.PI * q.beat)];
    return q.i === 1 ? { L: [24, -40], R: out } : { L: out, R: [24, -40] };
  }
};
const ACTS = {
  spin: u => ({ sx: Math.cos(TAU * u), y: -6 * Math.sin(Math.PI * u) }),
  hop: u => ({ y: -22 * Math.sin(Math.PI * u), kl: .6, kr: .6 }),
  fly: u => ({ y: -34 * Math.sin(Math.PI * u), rot: 8 * Math.sin(TAU * u) }),
  tumble: u => ({ rot: -22 * Math.sin(Math.PI * u), y: -8 * Math.sin(Math.PI * u) }),
  kissL: u => ({ rot: 10 * Math.sin(Math.PI * u), x: 8 * Math.sin(Math.PI * u) }),
  kissR: u => ({ rot: -10 * Math.sin(Math.PI * u), x: -8 * Math.sin(Math.PI * u) }),
  look: u => ({ head: 16 * Math.sin(Math.PI * u) })
};

// ---------- drawing the performers ----------
function hatSVG(c) {
  const k = c.hat, col = c.hatc || '#c8243a';
  if (k === 'santa') return '<path d="M-31 -31 Q-18 -84 22 -74 Q44 -66 47 -40 L33 -31 Z" fill="#c8243a"/><circle cx="47" cy="-38" r="8" fill="#fff"/><rect x="-38" y="-40" width="76" height="15" rx="7.5" fill="#fff"/>';
  if (k === 'beanie') return `<path d="M-34 -24 Q-36 -74 0 -75 Q36 -74 34 -24 Z" fill="${col}"/><rect x="-36" y="-33" width="72" height="12" rx="5" fill="${INK}" opacity=".25"/><circle cy="-77" r="7" fill="${col}"/>`;
  if (k === 'akubra') return '<path d="M-27 -33 Q-29 -70 0 -68 Q29 -70 27 -33 Z" fill="#8a6038"/><rect x="-27" y="-42" width="54" height="7" fill="#4a3220"/><ellipse cy="-33" rx="54" ry="8" fill="#7a5532"/>';
  if (k === 'bow') return `<g transform="translate(24 -36) rotate(20)"><path d="M0 0 L-15 -10 L-15 10 Z M0 0 L15 -10 L15 10 Z" fill="${c.hatc || '#e8467c'}"/><circle r="4.5" fill="${c.hatc || '#e8467c'}"/></g>`;
  return '';
}
function torsoSVG(c) {
  let s = '';
  if (c.skirt) s += `<path d="M-19 -6 L-31 26 Q0 32 31 26 L19 -6 Z" fill="${c.bottom}"/>`;
  s += `<path d="M-21 -50 Q0 -58 21 -50 L19 -2 Q0 4 -19 -2 Z" fill="${c.top}"/>`;
  if (c.pyjamas) s += `<circle cy="-36" r="2" fill="${c.trim}"/><circle cy="-24" r="2" fill="${c.trim}"/><circle cy="-12" r="2" fill="${c.trim}"/><path d="M-19 -6 Q0 0 19 -6" stroke="${c.trim}" stroke-width="2" fill="none"/>`;
  else s += `<path d="M-20 -14 Q0 -8 20 -14" stroke="${c.trim}" stroke-width="4" fill="none"/>`;
  s += `<rect x="-17" y="-64" width="34" height="17" rx="8" fill="${c.trim}"/>`;
  if (c.prop === 'guitar') s += '<g transform="translate(-6 -16) rotate(-32)"><rect x="24" y="-3" width="58" height="6" fill="#5a3a24"/><rect x="80" y="-4.5" width="12" height="9" rx="2" fill="#3a261a"/><ellipse cx="-6" rx="21" ry="17" fill="#d28a3c"/><ellipse cx="13" rx="14" ry="12.5" fill="#d28a3c"/><circle cx="6" r="5.5" fill="#3a261a"/><path d="M-20 -1.2 H90 M-20 1.2 H90" stroke="#f3e6c8" stroke-width=".6"/></g>';
  if (c.prop === 'keytar') s += '<g transform="translate(-4 -18) rotate(-14)"><rect x="24" y="-4" width="36" height="8" rx="3" fill="#2a2a33"/><rect x="-36" y="-11" width="62" height="20" rx="5" fill="#e8463f"/><rect x="-31" y="-6" width="50" height="9" fill="#fff"/><path d="M-26 -6v6M-21 -6v6M-16 -6v6M-11 -6v6M-6 -6v6M-1 -6v6M4 -6v6M9 -6v6M14 -6v6" stroke="#2a2a33" stroke-width="1.6"/></g>';
  return s;
}
const HAND = {
  mic: '<rect x="-2.6" y="2" width="5.2" height="14" rx="2" fill="#222"/><circle cy="19" r="5.5" fill="#555"/><path d="M-4 18h8M-4 21h8" stroke="#777" stroke-width=".8"/>',
  maracas: '<line y1="2" y2="11" stroke="#7a4b2a" stroke-width="3"/><ellipse cy="18" rx="7.5" ry="9" fill="#e0457b"/><path d="M-6.5 17h13" stroke="#ffd54a" stroke-width="2.4"/>',
  bells: '<line y1="2" y2="9" stroke="#5a3a24" stroke-width="4"/><path d="M-9 24 Q-9 9 0 8 Q9 9 9 24 Z" fill="#e8b830"/><circle cy="26" r="2.6" fill="#8a6a18"/>',
  guiroStick: '<line y1="0" y2="20" stroke="#5a3a24" stroke-width="2.6" stroke-linecap="round"/>'
};
const UPRIGHT = {
  candle: '<rect x="-3.5" y="-28" width="7" height="25" rx="1" fill="#f6efdc"/><ellipse cy="-2" rx="7" ry="2.6" fill="#c9a24a"/><g class="flame" style="display:none"><path d="M0 -44 Q7 -35 0 -29 Q-7 -35 0 -44 Z" fill="#ffb02e"/><path d="M0 -39 Q3 -34 0 -31 Q-3 -34 0 -39 Z" fill="#fff3a8"/></g>',
  scroll: '<rect x="-13" y="-2" width="26" height="46" fill="#f6efdc"/><path d="M-9 6h18M-9 12h14M-9 18h18M-9 24h12M-9 30h18M-9 36h10" stroke="#9a8a70" stroke-width="1.4"/><path d="M-7 12l2 2 3-4M-7 24l2 2 3-4" stroke="#2f8f5b" stroke-width="1.6" fill="none"/><rect x="-15" y="-7" width="30" height="7" rx="3.5" fill="#e3d3b0"/><rect x="-15" y="42" width="30" height="7" rx="3.5" fill="#e3d3b0"/>',
  guiro: '<g transform="translate(16 2)"><ellipse rx="19" ry="7.5" fill="#c98a3b"/><path d="M-11 -6v12M-6 -7v14M-1 -7.5v15M4 -7v14M9 -6v12" stroke="#8a5a24" stroke-width="1.4"/></g>'
};

// ---------- particles ----------
const SYM = {
  dot: '<circle r="2.2"/>',
  glitter: '<path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z"/>',
  confetti: '<rect x="-2.5" y="-4" width="5" height="8"/>',
  heart: '<path d="M0 6 C-9 0 -8 -7 -3.5 -7 C-1.5 -7 0 -5 0 -4 C0 -5 1.5 -7 3.5 -7 C8 -7 9 0 0 6 Z"/>',
  note: '<path d="M2 -9 L2 3 A3.5 3 0 1 1 0 .5 L0 -9 L7 -7 L7 -4 L2 -5.5 Z"/>',
  lolly: '<circle r="4.5"/><path d="M-3 -1.5 Q0 1.5 3 -1.5" stroke="#fff" stroke-width="1.4" fill="none"/>',
  puff: '<circle r="6"/>',
  ice: '<rect x="-3" y="-3" width="6" height="6" rx="1.2"/>',
  box: '<rect x="-5" y="-4" width="10" height="9"/><rect x="-1" y="-4" width="2" height="9" fill="#fff3dc"/>',
  spark: '<circle r="1.7"/>',
  ha: '<text font-family="Caveat, cursive" font-weight="700" font-size="16" text-anchor="middle">ha</text>'
};

function mount(svg, opts = {}) {
  const clock = opts.clock || (() => (window.Music ? Music.pos() : null));
  svg.setAttribute('viewBox', '0 0 480 360');
  svg.innerHTML = `<defs>
    <clipPath id="cm-inner"><rect x="14" y="14" width="452" height="332" rx="10"/></clipPath>
    <clipPath id="cm-face"><ellipse rx="34" ry="40"/></clipPath>
    ${Object.entries(SYM).map(([k, v]) => `<symbol id="fx-${k}" overflow="visible">${v}</symbol>`).join('')}
  </defs>
  <g clip-path="url(#cm-inner)"><g class="bg"/><g class="rig"><g class="cast"/><g class="fg"/></g><g class="snow"/><g class="fx"/><g class="greet"/></g>
  <g class="frame"/>`;
  const $ = s => svg.querySelector(s);
  const bg = $('.bg'), rig = $('.rig'), castG = $('.cast'), fg = $('.fg'), snowG = $('.snow'), fxG = $('.fx'), greetG = $('.greet'), frameG = $('.frame');

  // Board frame with fairground bulbs that blink on the beat
  frameG.innerHTML = `<path fill-rule="evenodd" fill="#9e2233" d="M16 0H464A16 16 0 0 1 480 16V344A16 16 0 0 1 464 360H16A16 16 0 0 1 0 344V16A16 16 0 0 1 16 0ZM24 14A10 10 0 0 0 14 24V336A10 10 0 0 0 24 346H456A10 10 0 0 0 466 336V24A10 10 0 0 0 456 14Z"/>
    <rect x="13" y="13" width="454" height="334" rx="11" fill="none" stroke="${WOOD}" stroke-width="2"/>`;
  const bulbs = [];
  const ring = [];
  for (let x = 24; x <= 456; x += 24) ring.push([x, 7]);
  for (let y = 31; y <= 329; y += 24) ring.push([473, y]);
  for (let x = 456; x >= 24; x -= 24) ring.push([x, 353]);
  for (let y = 329; y >= 31; y -= 24) ring.push([7, y]);
  ring.forEach(([x, y]) => bulbs.push(el('circle', { cx: x, cy: y, r: 3.4, fill: '#6e1b26' }, frameG)));

  // Greeting
  const g1 = el('text', { x: 28, y: 52, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 36, fill: CREAM, stroke: INK, 'stroke-width': 5, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, greetG);
  const g2 = el('text', { x: 454, y: 338, 'text-anchor': 'end', 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 26, fill: CREAM, stroke: INK, 'stroke-width': 4.5, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, greetG);
  let names = { to: '', from: '' };
  function fitGreeting() {
    g1.setAttribute('font-size', 36);
    try { const w = g1.getComputedTextLength(); if (w > 420) g1.setAttribute('font-size', Math.floor(36 * 420 / w)); } catch (e) { /* not laid out yet */ }
  }
  function setNames(to, from, greeting) {
    names = { to: (to || '').trim(), from: (from || '').trim() };
    g1.textContent = greeting || (names.to ? `Merry Christmas, ${names.to}!` : 'Merry Christmas!');
    g2.textContent = names.from ? `from ${names.from}` : '';
    fitGreeting();
  }
  if (document.fonts) document.fonts.ready.then(fitGreeting);

  // Particles
  const pool = [];
  for (let i = 0; i < (reduced ? 40 : 160); i++) { const u = el('use', { href: '#fx-dot', opacity: 0 }, fxG); pool.push({ u, on: false }); }
  function spawn(type, x, y, o = {}) {
    const p = pool.find(p => !p.on); if (!p) return;
    Object.assign(p, { on: true, type, x, y, vx: o.vx ?? rnd(-40, 40), vy: o.vy ?? rnd(-80, -20), g: o.g ?? 160, life: o.life ?? 1.6, age: 0,
      rot: rnd(0, 360), vr: o.vr ?? rnd(-200, 200), s: o.s ?? 1, grow: o.grow || 0, drag: o.drag ?? 0, fade: o.fade ?? .4 });
    p.u.setAttribute('href', '#fx-' + type);
    p.u.setAttribute('fill', o.color || '#fff');
  }
  function burst(type, x, y, n, o = {}) { for (let i = 0; i < (reduced ? Math.ceil(n / 3) : n); i++) spawn(type, x, y, typeof o === 'function' ? o(i) : { ...o, color: Array.isArray(o.color) ? pick(o.color) : o.color }); }
  function stepFx(dt) {
    for (const p of pool) {
      if (!p.on) continue;
      p.age += dt;
      if (p.age > p.life) { p.on = false; p.u.setAttribute('opacity', 0); continue; }
      p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const s = p.s * (1 + p.grow * p.age), left = p.life - p.age;
      p.u.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(0)}) scale(${s.toFixed(2)})`);
      p.u.setAttribute('opacity', clamp(left / p.fade, 0, 1).toFixed(2));
    }
  }

  // Falling snow, for outdoor scenes
  let flakes = [];
  function setSnow(n, area = [14, 14, 466, 346]) {
    snowG.innerHTML = ''; flakes = [];
    for (let i = 0; i < (reduced ? Math.ceil(n / 3) : n); i++) {
      const f = { x: rnd(area[0], area[2]), y: rnd(area[1], area[3]), v: rnd(14, 34), r: rnd(1.1, 2.6), ph: rnd(0, TAU), area };
      f.e = el('circle', { r: f.r.toFixed(1), fill: '#fff', opacity: .9 }, snowG);
      flakes.push(f);
    }
  }
  function stepSnow(dt, t) {
    for (const f of flakes) {
      f.y += f.v * dt; if (f.y > f.area[3]) { f.y = f.area[1] - 4; f.x = rnd(f.area[0], f.area[2]); }
      f.e.setAttribute('cx', (f.x + 6 * Math.sin(t * .8 + f.ph)).toFixed(1)); f.e.setAttribute('cy', f.y.toFixed(1));
    }
  }

  // ---------- performers ----------
  let song = null, scene = null, perfs = [];
  const faces = [null, null, null];
  function makePerf(c, i, n) {
    const slot = n === 3 ? [1, 0, 2][i] : i;
    const P = { c, i, slot, pose: { x: 0, y: 0, rot: 0, sx: 1, head: 0, L1: 12, L2: -18, R1: 12, R2: -18, kl: 0, kr: 0 }, act: null };
    P.root = el('g', { class: 'perf', transform: `translate(${c.x} ${c.y}) scale(${c.s})` }, castG);
    if (c.prop === 'stand') P.root.innerHTML = '<ellipse cx="-38" rx="16" ry="4" fill="#555"/><line x1="-38" y1="0" x2="-38" y2="-110" stroke="#c9ccd3" stroke-width="3.5"/><line x1="-38" y1="-110" x2="-20" y2="-126" stroke="#c9ccd3" stroke-width="3"/><g transform="translate(-17 -129) rotate(50)"><rect x="-3" y="-4" width="6" height="13" rx="2" fill="#222"/><circle cy="-6" r="5.5" fill="#555"/></g>';
    if (!c.seated) {
      P.legL = el('path', { fill: 'none', stroke: c.bottom, 'stroke-width': 12, 'stroke-linecap': 'round' }, P.root);
      P.legR = el('path', { fill: 'none', stroke: c.bottom, 'stroke-width': 12, 'stroke-linecap': 'round' }, P.root);
      P.shoeL = el('ellipse', { rx: 11, ry: 5.5, fill: '#2a2024' }, P.root);
      P.shoeR = el('ellipse', { rx: 11, ry: 5.5, fill: '#2a2024' }, P.root);
    }
    P.body = el('g', {}, P.root);
    const torso = el('g', { 'data-perf': i }, P.body); torso.innerHTML = torsoSVG(c);
    P.arms = ['L', 'R'].map(side => {
      const A = { side };
      A.g = el('g', {}, P.body);
      el('line', { x1: 0, y1: 0, x2: 0, y2: 26, stroke: c.top, 'stroke-width': 10, 'stroke-linecap': 'round' }, A.g);
      A.fore = el('g', {}, A.g);
      el('line', { x1: 0, y1: 0, x2: 0, y2: 23, stroke: c.top, 'stroke-width': 9, 'stroke-linecap': 'round' }, A.fore);
      A.hand = el('g', { transform: 'translate(0 27)' }, A.fore);
      const hp = c.prop === 'maracas' ? 'maracas' : c.prop === 'bells' ? 'bells' : (c.prop === 'mic' && side === 'L') ? 'mic' : (c.prop === 'guiro' && side === 'R') ? 'guiroStick' : null;
      if (hp) A.hand.innerHTML = HAND[hp];
      const up = (c.prop === 'candle' || c.prop === 'scroll' || c.prop === 'guiro') && side === 'L' ? c.prop : null;
      if (up) { A.up = el('g', {}, A.hand); A.up.innerHTML = UPRIGHT[up]; P.flame = A.up.querySelector('.flame'); }
      el('circle', { r: 6.5, fill: c.trim }, A.hand);
      return A;
    });
    P.head = el('g', {}, P.body);
    P.hole = el('ellipse', { rx: 34, ry: 40, fill: HOLE, stroke: WOOD, 'stroke-width': 3, 'data-hole': slot, tabindex: 0, role: 'button' }, P.head);
    P.photo = el('g', { 'clip-path': 'url(#cm-face)', 'data-face': slot }, P.head);
    P.img = el('image', { preserveAspectRatio: 'xMidYMid slice' }, P.photo);
    P.lbl = el('g', { 'pointer-events': 'none' }, P.head);
    P.lbl.innerHTML = `<ellipse rx="27" ry="33" fill="none" stroke="#bfa98c" stroke-width="1.3" stroke-dasharray="4 4"/>
      <text y="-2" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="14.5" fill="${CREAM}">their face</text>
      <text y="14" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="14.5" fill="${CREAM}">goes here</text>`;
    P.back = el('ellipse', { rx: 34, ry: 40, fill: '#3b2a22', opacity: 0, 'pointer-events': 'none' }, P.head);
    const hat = el('g', { 'pointer-events': 'none' }, P.head); hat.innerHTML = hatSVG(c);
    if (c.prop === 'mic') P.body.appendChild(P.arms[0].g);
    applyFace(P);
    return P;
  }
  function applyFace(P) {
    const f = faces[P.slot], who = P.c.role.toLowerCase();
    if (f && f.src) {
      const base = Math.max(68 / f.w, 80 / f.h) * f.s, w = f.w * base, h = f.h * base;
      P.img.setAttribute('href', f.src);
      P.img.setAttribute('width', w.toFixed(1)); P.img.setAttribute('height', h.toFixed(1));
      P.img.setAttribute('x', (-w / 2 + f.x).toFixed(1)); P.img.setAttribute('y', (-h / 2 + f.y).toFixed(1));
      P.photo.style.display = ''; P.lbl.style.display = 'none';
      P.hole.setAttribute('aria-label', `Face ${P.slot + 1}, the ${who}: a photo is in. Drag it to move it, scroll or pinch to zoom.`);
    } else {
      P.photo.style.display = 'none'; P.lbl.style.display = '';
      P.hole.setAttribute('aria-label', `Face ${P.slot + 1}, the ${who}: add a photo`);
    }
  }
  function placePerf(P, t, dt, q) {
    let pose;
    const mv = (q && song.moves[q.sec] && song.moves[q.sec][P.i]) || 'idle+hold';
    const [bm, am] = mv.split('+');
    const qq = q ? { ...q, i: P.i, t, prop: P.c.prop } : { beat: t * .8, b: 0, p: 0, inBar: 0, bar: 0, meter: 4, t, i: P.i, prop: P.c.prop };
    const body = q ? BODY[bm](qq) : BODY.idle(qq), arms = q ? ARMS[am](qq) : ARMS.hold(qq);
    pose = { x: 0, y: 0, rot: 0, sx: 1, head: 0, kl: 0, kr: 0, ...body };
    if (reduced) { pose.x *= .4; pose.y *= .4; pose.rot *= .4; pose.sx = 1; }
    pose.L1 = arms.L[0]; pose.L2 = arms.L[1]; pose.R1 = arms.R[0]; pose.R2 = arms.R[1];
    if (arms.tilt) pose.head += arms.tilt;
    if (P.act) {
      const u = (t - P.act.t0) / P.act.dur;
      if (u >= 1) P.act = null;
      else {
        const a = ACTS[P.act.name] ? ACTS[P.act.name](u) : {};
        if (reduced) a.sx = 1;
        Object.assign(pose, a);
        if (P.act.arms) { const r = ARMS[P.act.arms](qq); pose.L1 = r.L[0]; pose.L2 = r.L[1]; pose.R1 = r.R[0]; pose.R2 = r.R[1]; }
      }
    }
    const k = 1 - Math.exp(-dt * 22), S = P.pose;
    for (const key in S) S[key] += ((pose[key] ?? 0) - S[key]) * (key === 'sx' ? 1 : k);
    const hy = -62 + S.y;
    tf(P.body, `translate(${S.x.toFixed(2)} ${hy.toFixed(2)}) rotate(${S.rot.toFixed(2)}) scale(${S.sx.toFixed(3)} 1)`);
    const [L, R] = P.arms;
    tf(L.g, `translate(-19 -46) rotate(${S.L1.toFixed(1)})`); tf(L.fore, `translate(0 26) rotate(${S.L2.toFixed(1)})`);
    tf(R.g, `translate(19 -46) rotate(${(-S.R1).toFixed(1)})`); tf(R.fore, `translate(0 26) rotate(${(-S.R2).toFixed(1)})`);
    if (L.up) tf(L.up, `rotate(${(-(S.L1 + S.L2) - S.rot).toFixed(1)})`);
    tf(P.head, `translate(0 -102) rotate(${S.head.toFixed(2)})`);
    const backOn = S.sx < 0;
    P.back.setAttribute('opacity', backOn ? 1 : 0);
    if (P.legL) {
      for (const [side, leg, shoe, lift] of [[-1, P.legL, P.shoeL, S.kl], [1, P.legR, P.shoeR, S.kr]]) {
        const hx = S.x + side * 10, fy = Math.min(0, S.y) - lift * 22, fx = side * 12 + side * lift * 4;
        const kx = (hx + fx) / 2 + side * (3 + Math.max(0, S.y) * 1.5 + lift * 9), ky = (hy + fy) / 2 + lift * 4;
        leg.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)}Q${kx.toFixed(1)} ${ky.toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}`);
        shoe.setAttribute('cx', (fx + side * 3).toFixed(1)); shoe.setAttribute('cy', (fy - 1).toFixed(1));
      }
    }
  }
  function act(i, name, dur, arms) { const P = perfs[i]; if (P) P.act = { name, t0: now, dur, arms }; }

  // ---------- scene switching ----------
  let now = 0;
  const api = { el, spawn, burst, act, sfx: n => window.Music && Music.sfx(n), perfs: () => perfs, get song() { return song; }, rnd, pick, lerp, clamp, TAU, reduced, get t() { return now; }, rig, fg, bg };
  function setSong(s) {
    song = s;
    bg.innerHTML = ''; fg.innerHTML = ''; castG.innerHTML = ''; tf(rig, ''); snowG.innerHTML = ''; flakes = [];
    for (const p of pool) { p.on = false; p.u.setAttribute('opacity', 0); }
    perfs = s.cast.map((c, i) => makePerf(c, i, s.cast.length));
    scene = SCENES[s.scene](api, setSnow);
    svg.setAttribute('aria-label', `${s.title}: ${s.idea}`);
    for (const t of s.taps) for (const e of svg.querySelectorAll(`[data-tap="${t.id}"]`)) {
      e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', `${t.label}: ${t.does}`);
    }
  }
  function setFace(slot, f) { faces[slot] = f; for (const P of perfs) if (P.slot === slot) applyFace(P); }
  function tap(id) { if (id === 'joke') return joke(); if (scene && scene.tap) scene.tap(id); }

  // One extra sign for an inside joke: { x, y, label, say, fx, sound }. Tap it for a speech bubble.
  let sign = null, bubble = null, bubbleT = 0;
  function setJoke(o) {
    if (sign) sign.remove(); if (bubble) bubble.remove(); sign = bubble = null;
    if (!o || !o.label) return;
    sign = el('g', { 'data-tap': 'joke', tabindex: 0, role: 'button', 'aria-label': `${o.label}: tap for a message`, transform: `translate(${o.x ?? 408} ${o.y ?? 100})` });
    greetG.insertBefore(sign, greetG.firstChild);
    const w = Math.max(54, o.label.length * 8.4 + 22);
    sign.innerHTML = `<line y1="0" y2="34" stroke="#7a5a3a" stroke-width="5"/>
      <rect x="${-w / 2}" y="-17" width="${w}" height="30" rx="5" fill="${WOOD}" stroke="${INK}" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="18" fill="${INK}">${esc(o.label)}</text>`;
    sign.o = o;
  }
  function joke() {
    if (!sign) return;
    const o = sign.o, x = o.x ?? 408, y = o.y ?? 100;
    burst(o.fx || 'confetti', x, y - 20, 22, { color: ['#f4c84f', '#e8344f', '#fff3dc', '#3fa66b'], g: 120 });
    api.sfx(o.sound || 'chime');
    if (bubble) bubble.remove();
    const words = String(o.say || o.label).split(/\s+/), lines = [''];
    for (const w of words) { if ((lines[lines.length - 1] + ' ' + w).trim().length > 24 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim(); }
    lines.splice(4);
    const bw = Math.max(...lines.map(l => l.length)) * 8.2 + 26, bh = lines.length * 20 + 16;
    const bx = clamp(x, 22 + bw / 2, 458 - bw / 2), by = Math.max(22 + bh, y - 26);
    bubble = el('g', { 'pointer-events': 'none' }, greetG);
    bubble.innerHTML = `<path d="M${bx - bw / 2} ${by - bh}h${bw}v${bh}H${clamp(x, bx - bw / 2 + 14, bx + bw / 2 - 4)}l-8 10l-2 -10H${bx - bw / 2}Z" fill="${CREAM}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
      lines.map((l, i) => `<text x="${bx}" y="${by - bh + 22 + i * 20}" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="19" fill="${INK}">${esc(l)}</text>`).join('');
    bubbleT = now + 4;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- input ----------
  function svgPt(e) { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * 480 / r.width, y: (e.clientY - r.top) * 360 / r.height, k: 480 / r.width }; }
  const ptrs = new Map(); let drag = null;
  svg.addEventListener('pointerdown', e => {
    const face = e.target.closest('[data-face]');
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
    if (face) {
      const slot = +face.getAttribute('data-face'), f = faces[slot], P = perfs.find(p => p.slot === slot);
      if (f && P) { drag = { slot, f, P, x: f.x, y: f.y, s: f.s, d0: 0 }; svg.setPointerCapture(e.pointerId); e.preventDefault(); }
    }
  });
  svg.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p || !drag) return;
    p.x = e.clientX; p.y = e.clientY;
    const k = svgPt(e).k / drag.P.c.s;
    if (ptrs.size === 1) { drag.f.x = drag.x + (p.x - p.x0) * k; drag.f.y = drag.y + (p.y - p.y0) * k; }
    else { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), d0 = Math.hypot(a.x0 - b.x0, a.y0 - b.y0); drag.f.s = clamp(drag.s * d / (d0 || 1), .6, 4); }
    setFace(drag.slot, drag.f);
  });
  function up(e) {
    const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
    if (!p) return;
    const moved = Math.hypot(e.clientX - p.x0, e.clientY - p.y0), quick = performance.now() - p.t0 < 450;
    if (drag && ptrs.size === 0) { if (opts.onFaceChange) opts.onFaceChange(drag.slot, drag.f); const d = drag; drag = null; if (moved < 6 && quick) act(d.P.i, 'spin', .7); return; }
    if (moved > 8 || !quick) return;
    click(e.target);
  }
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; });
  svg.addEventListener('wheel', e => {
    const face = e.target.closest('[data-face]'); if (!face) return;
    const slot = +face.getAttribute('data-face'), f = faces[slot]; if (!f) return;
    e.preventDefault(); f.s = clamp(f.s * Math.exp(-e.deltaY * .0015), .6, 4); setFace(slot, f);
    if (opts.onFaceChange) opts.onFaceChange(slot, f);
  }, { passive: false });
  function click(t) {
    const hole = t.closest('[data-hole]');
    if (hole) { const slot = +hole.getAttribute('data-hole'); if (!faces[slot] && opts.onHole) return opts.onHole(slot); }
    const tp = t.closest('[data-tap]');
    if (tp) return tap(tp.getAttribute('data-tap'));
    const pf = t.closest('.perf');
    if (pf) { const i = [...castG.children].indexOf(pf); act(i, 'spin', .7); burst('glitter', +perfs[i].c.x, perfs[i].c.y - 120 * perfs[i].c.s, 10, { color: ['#f4c84f', '#fff'], g: 60 }); return; }
  }
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target;
    if (t.closest && (t.closest('[data-tap]') || t.closest('[data-hole]'))) { e.preventDefault(); const hole = t.closest('[data-hole]'); if (hole && opts.onHole) return opts.onHole(+hole.getAttribute('data-hole')); click(t); }
  });

  // ---------- frame loop ----------
  let last = performance.now(), raf = 0, frozen = opts.freeze ?? null;
  function frame(ms) {
    const dt = Math.min(.05, (ms - last) / 1000); last = ms; now += dt;
    let pos = frozen != null ? frozenPos(frozen) : clock();
    let q = null;
    if (pos && song) {
      const meter = song.meter, beat = pos.beat;
      q = { beat, b: Math.floor(beat), p: beat - Math.floor(beat), inBar: pos.inBar ?? beat % meter, bar: pos.bar ?? Math.floor(beat / meter), meter, sec: pos.sec, first: pos.first };
    }
    for (const P of perfs) placePerf(P, now, frozen != null ? 1 : dt, q);
    if (scene && scene.tick) scene.tick(now, dt, q);
    stepSnow(dt, now); stepFx(dt);
    if (bubble && now > bubbleT) { bubble.remove(); bubble = null; }
    // bulbs: alternate on the beat, all flash on the downbeat; a slow chase when paused
    const n = bulbs.length;
    for (let i = 0; i < n; i++) {
      const on = q ? ((i + q.b) % 2 === 0 || q.inBar < .18) : (i + Math.floor(now * 3)) % 4 === 0;
      bulbs[i].setAttribute('fill', on ? '#ffe7a0' : '#6e1b26');
    }
    raf = requestAnimationFrame(frame);
  }
  function frozenPos(beat) {
    if (!song) return null;
    let bars = 0;
    const total = song.form.reduce((a, f) => a + f.bars, 0), bar = Math.floor(beat / song.meter);
    let rem = bar % total, sec = song.form[0].n, secBar = 0;
    for (const f of song.form) { if (rem < f.bars) { sec = f.n; secBar = rem; break; } rem -= f.bars; bars += f.bars; }
    return { beat, bar, inBar: beat - bar * song.meter, sec, secBar };
  }
  raf = requestAnimationFrame(frame);
  return { setSong, setFace, setNames, setJoke, tap, act, faces, freeze: b => { frozen = b; }, stop: () => cancelAnimationFrame(raf) };
}

// ---------- scenes ----------
// Each scene draws into A.bg (behind the cast) and A.fg (in front of the cast, moves with A.rig),
// and returns { tick(t, dt, q), tap(id) }. Tap targets carry data-tap="<id from songs.js>".
const SCENES = {
rink(A, snow) {
  const { el, rnd, bg, fg } = A;
  let h = '<rect width="480" height="360" fill="#1b2a4a"/>';
  for (let i = 0; i < 40; i++) h += `<circle cx="${rnd(14, 466).toFixed(0)}" cy="${rnd(14, 150).toFixed(0)}" r="${rnd(.6, 1.6).toFixed(1)}" fill="#fff8e0"/>`;
  h += '<g data-tap="city">';
  let x = 14; const wins = [];
  while (x < 466) {
    const w = Math.round(rnd(36, 64)), top = Math.round(rnd(104, 190));
    h += `<rect x="${x}" y="${top}" width="${w}" height="${264 - top}" fill="${A.pick(['#24365c', '#2b4069', '#1f3052'])}"/>`;
    for (let wy = top + 10; wy < 248; wy += 15) for (let wx = x + 6; wx < x + w - 8; wx += 11) wins.push([wx, wy]);
    x += w + 3;
  }
  h += wins.map(([a, b], i) => `<rect class="w" data-x="${a}" x="${a}" y="${b}" width="6" height="8" fill="${Math.random() < .4 ? '#f6d37a' : '#33476e'}"/>`).join('') + '</g>';
  h += '<rect y="262" width="480" height="28" fill="#e9eef5"/><rect y="270" width="480" height="5" fill="#c8243a"/><rect y="290" width="480" height="70" fill="#d3e8f3"/>';
  h += '<path d="M40 318q50 -9 100 0M300 336q60 -10 120 0M180 342q30 -6 60 0" stroke="#b9d6e6" stroke-width="2" fill="none"/>';
  // a penguin skater
  h += '<g id="sk"><g class="b"><ellipse cy="-14" rx="9" ry="13" fill="#20232e"/><ellipse cy="-12" rx="6" ry="10" fill="#fff"/><circle cy="-29" r="7" fill="#20232e"/><circle cx="2.5" cy="-30" r="1.4" fill="#fff"/><path d="M5 -28l5 1.5-5 1.5z" fill="#f4a23a"/><path d="M-7 -22h14" stroke="#c8243a" stroke-width="3.5"/><path d="M-6 1h7M2 1h7" stroke="#9aa3b5" stroke-width="2"/></g></g>';
  bg.innerHTML = h;
  bg.querySelector('#sk').setAttribute('data-tap', 'skater');
  // the giant bauble, top right
  const bau = el('g', { 'data-tap': 'bauble', transform: 'translate(412 0)' }, bg);
  bau.innerHTML = '<line x1="0" y1="14" x2="0" y2="58" stroke="#d8c690" stroke-width="1.6"/><g class="ball" transform="translate(0 92)"><circle r="32" fill="#c8243a"/><path d="M-31 -6Q0 8 31 -6M-29 12Q0 26 29 12" stroke="#f4c84f" stroke-width="3" fill="none"/><rect x="-9" y="-41" width="18" height="11" rx="2" fill="#f4c84f"/><ellipse cx="-13" cy="-12" rx="6" ry="11" fill="#e8667a" transform="rotate(30 -13 -12)"/></g>';
  const ball = bau.querySelector('.ball'), sk = bg.querySelector('#sk');
  snow(36);
  let pop = -9, spinT = -9, wave = -9;
  const wl = [...bg.querySelectorAll('.w')];
  return {
    tick(t, dt, q) {
      const g = t - pop, sc = g < 2.2 ? 0 : Math.min(1, (g - 2.2) / .6);
      tf(ball, `translate(0 ${92 + 3 * Math.sin(t * 1.6)}) rotate(${4 * Math.sin(t * 1.1)}) scale(${sc.toFixed(3)})`);
      const s = t - spinT, fast = s < 1.4;
      const sx = fast ? A.lerp(40, 440, s / 1.4) : 240 + 190 * Math.sin(t * .35);
      tf(sk, `translate(${sx.toFixed(1)} 302) scale(${fast ? (Math.cos(s * 18)).toFixed(2) : Math.cos(t * .35) > 0 ? 1 : -1} 1)`);
      if (t - wave < 1.6) for (const w of wl) w.setAttribute('fill', +w.dataset.x < (t - wave) * 330 ? '#f6d37a' : w.getAttribute('fill'));
    },
    tap(id) {
      if (id === 'bauble' && A.t - pop > 2.8) {
        pop = A.t; A.sfx('high'); A.act(1, 'hop', 1.2, 'raise');
        A.burst('glitter', 412, 92, 40, () => ({ color: A.pick(['#f4c84f', '#fff', '#c8243a', '#e8667a']), vx: rnd(-140, 140), vy: rnd(-160, 40), g: 140, life: rnd(1.2, 2.2), s: rnd(.8, 1.6) }));
      }
      if (id === 'skater') { spinT = A.t; A.sfx('whoosh'); }
      if (id === 'city') { wave = A.t; A.sfx('chime'); }
    }
  };
},
chalet(A, snow) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#7b4b30"/>';
  for (let x = 30; x < 480; x += 32) h += `<path d="M${x} 14V300" stroke="#6d4129" stroke-width="2"/>`;
  // window, right
  h += '<rect x="248" y="40" width="204" height="150" fill="#4e2e1c"/><g clip-path="url(#cm-win)"><rect x="256" y="48" width="188" height="134" fill="#3d5a86"/><path d="M256 150L300 96L330 122L372 70L420 128L444 110V182H256Z" fill="#9fb5cf"/><path d="M300 96L311 110L322 104L330 122M372 70L386 88L396 82L408 100" stroke="#eef3f9" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M256 168Q330 150 444 160V182H256Z" fill="#eef3f9"/><g id="skier" transform="translate(-40 0)"><circle cy="-19" r="4" fill="#e8463f"/><path d="M0 -15L-2 -4L3 2" stroke="#20232e" stroke-width="3" fill="none"/><path d="M-10 3L14 1" stroke="#f4c84f" stroke-width="2"/></g><g class="wsnow"/></g><path d="M350 48V182M256 114H444" stroke="#4e2e1c" stroke-width="6"/>';
  h += '<defs><clipPath id="cm-win"><rect x="256" y="48" width="188" height="134"/></clipPath></defs>';
  // floor and rug
  h += '<rect y="300" width="480" height="60" fill="#5a3626"/><ellipse cx="244" cy="336" rx="180" ry="18" fill="#a8323a"/><ellipse cx="244" cy="336" rx="150" ry="12" fill="none" stroke="#f4c84f" stroke-width="2"/>';
  // fireplace, left
  h += '<rect x="14" y="176" width="100" height="170" fill="#8d8a86"/>';
  for (const [a, b] of [[22, 186], [56, 184], [86, 190], [24, 214], [70, 212], [20, 244], [92, 236], [22, 276], [92, 270], [28, 306], [90, 304]]) h += `<rect x="${a}" y="${b}" width="${rnd(18, 26).toFixed(0)}" height="14" rx="5" fill="#7a7774"/>`;
  h += '<rect x="6" y="166" width="116" height="12" fill="#4e2e1c"/><path d="M34 346V266Q64 236 94 266V346Z" fill="#22160f"/><path d="M40 340h48M44 334h40" stroke="#6b4428" stroke-width="6" stroke-linecap="round"/><g data-tap="fire"><rect x="34" y="250" width="60" height="96" fill="none"/><g class="fl" transform="translate(64 334)"><path d="M-20 0Q-24 -30 -6 -52Q-8 -30 4 -24Q2 -44 14 -56Q26 -28 20 0Z" fill="#f05a28"/><path d="M-11 0Q-12 -20 -2 -32Q0 -18 8 -16Q10 -26 14 -30Q18 -14 12 0Z" fill="#f6a623"/></g></g>';
  for (let x = 14; x < 120; x += 9) h += `<circle cx="${x}" cy="166" r="5" fill="#2f6b4f"/>${x % 27 === 5 ? `<circle cx="${x}" cy="168" r="2" fill="#c8243a"/>` : ''}`;
  bg.innerHTML = h;
  bg.querySelector('#skier').setAttribute('data-tap', 'window');
  el('rect', { x: 256, y: 48, width: 188, height: 134, fill: 'transparent', 'data-tap': 'window' }, bg);
  const fl = bg.querySelector('.fl'), skier = bg.querySelector('#skier'), ws = bg.querySelector('.wsnow');
  const wflakes = Array.from({ length: A.reduced ? 6 : 18 }, () => ({ x: rnd(256, 444), y: rnd(48, 182), v: rnd(10, 24), e: el('circle', { r: rnd(1, 2).toFixed(1), fill: '#fff' }, ws) }));
  const heart = el('g', { 'data-tap': 'heart' }, fg);
  heart.innerHTML = '<path d="M0 18C-26 2 -24 -18 -11 -19C-5 -19.5 0 -14 0 -11C0 -14 5 -19.5 11 -19C24 -18 26 2 0 18Z" fill="#e8344f" stroke="#fff3dc" stroke-width="2.5"/>';
  const cast = A.song.cast; let side = 0, moveT = -9, flare = -9, ski = -9;
  return {
    tick(t, dt, q) {
      const u = clamp((t - moveT) / 1.1, 0, 1), x0 = cast[1 - side].x, x1 = cast[side].x;
      const off = s => s === 0 ? 52 : -52, hx = lerp(x0 + off(1 - side), x1 + off(side), u), hy = 132 - 40 * Math.sin(Math.PI * u) + 4 * Math.sin(t * 2), beat = q ? 1 + .1 * hit(q.p) : 1;
      tf(heart, `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) scale(${(beat * .9).toFixed(3)})`);
      if (u > 0 && u < 1 && Math.random() < .3) A.spawn('heart', hx, hy, { color: '#e8344f', vy: -20, g: -10, life: 1, s: .6 });
      const f = 1 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 7) + (t - flare < 1 ? .5 * (1 - (t - flare)) : 0);
      tf(fl, `translate(64 334) scale(${(1 + .04 * Math.sin(t * 9)).toFixed(3)} ${f.toFixed(3)})`);
      if (t - flare < .8 && Math.random() < .6) A.spawn('spark', 64 + rnd(-12, 12), 300, { color: A.pick(['#ffd27a', '#f6a623']), vy: rnd(-120, -60), g: 40, life: 1 });
      const s = (t - ski) / 1.5;
      tf(skier, s < 1 ? `translate(${lerp(250, 450, s).toFixed(1)} ${lerp(130, 176, s).toFixed(1)}) rotate(14)` : 'translate(-40 0)');
      for (const w of wflakes) { w.y += w.v * dt; if (w.y > 182) { w.y = 46; w.x = rnd(256, 444); } w.e.setAttribute('cx', w.x.toFixed(1)); w.e.setAttribute('cy', w.y.toFixed(1)); }
    },
    tap(id) {
      if (id === 'heart' && A.t - moveT > 1.1) { side = 1 - side; moveT = A.t; A.sfx('chime'); A.act(side, 'hop', .6); }
      if (id === 'fire') { flare = A.t; A.sfx('whoosh'); }
      if (id === 'window') { ski = A.t; A.sfx('whoosh'); }
    }
  };
},
hop(A) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#f7c8d4"/><rect y="206" width="480" height="96" fill="#6ccfc6"/><rect y="200" width="480" height="8" fill="#fff"/>';
  h += '<rect y="300" width="480" height="60" fill="#fff"/>';
  for (let r = 0; r < 3; r++) for (let x = (r % 2) * 24; x < 480; x += 48) h += `<rect x="${x}" y="${300 + r * 20}" width="24" height="20" fill="#20232e"/>`;
  // jukebox, left
  h += '<g data-tap="jukebox"><path d="M18 324V214Q18 172 52 172Q86 172 86 214V324Z" fill="#7a2f4a"/><path d="M26 316V216Q26 182 52 182Q78 182 78 216V316Z" class="jb" fill="#ffd166"/><circle cx="52" cy="226" r="16" fill="#20232e"/><circle cx="52" cy="226" r="5" fill="#c8243a" class="rec"/><rect x="34" y="256" width="36" height="40" rx="4" fill="#7a2f4a"/><path d="M38 264h28M38 272h28M38 280h28M38 288h28" stroke="#f7c8d4" stroke-width="2"/></g>';
  // tinsel tree, right
  h += '<g data-tap="tree"><rect x="414" y="286" width="16" height="22" fill="#6b4428"/><path d="M422 82L470 200H446L478 290H366L398 200H374Z" fill="#2f8f5b"/><path d="M404 160Q422 172 444 158M388 214Q422 232 458 212M378 260Q422 282 468 258" stroke="#d9dde6" stroke-width="3" fill="none"/><path d="M422 66l5 10 11 1-8 7 3 11-11-6-11 6 3-11-8-7 11-1z" fill="#f4c84f"/>';
  const tl = [[410, 130], [432, 150], [400, 186], [442, 194], [392, 238], [424, 228], [454, 246], [384, 274], [414, 270], [450, 280]];
  h += tl.map(([a, b], i) => `<circle class="tl" cx="${a}" cy="${b}" r="5" fill="${['#e8344f', '#f4c84f', '#4ea8de', '#fff'][i % 4]}"/>`).join('') + '</g>';
  // mistletoe between the dancers
  h += '<g data-tap="mistletoe"><line x1="307" y1="14" x2="307" y2="62" stroke="#3a2a22" stroke-width="1.5"/><path d="M307 62q-16 -2 -22 10q12 4 22 -10zM307 62q16 -2 22 10q-12 4 -22 -10zM307 62q-8 10 -4 22q8 -8 4 -22z" fill="#3d8c4f"/><circle cx="303" cy="70" r="3" fill="#fff"/><circle cx="310" cy="72" r="3" fill="#fff"/><circle cx="306" cy="76" r="3" fill="#fff"/></g>';
  bg.innerHTML = h;
  const jb = bg.querySelector('.jb'), rec = bg.querySelector('.rec'), tls = [...bg.querySelectorAll('.tl')];
  const JB = ['#ffd166', '#4ecdc4', '#ff6b6b', '#c3a6ff'];
  let jc = 0, chase = -9, kiss = -9;
  return {
    tick(t, dt, q) {
      tf(rec, `rotate(${(t * 200) % 360} 52 226)`);
      const on = q ? q.b : Math.floor(t * 2);
      tls.forEach((c, i) => c.setAttribute('opacity', (t - chase < 2 ? (i + Math.floor(t * 12)) % 3 === 0 : (i + on) % 2 === 0) ? 1 : .35));
    },
    tap(id) {
      if (id === 'jukebox') { jc = (jc + 1) % JB.length; jb.setAttribute('fill', JB[jc]); A.sfx('pop'); A.burst('note', 52, 200, 6, { color: '#20232e', vy: -70, g: -10, life: 1.4 }); }
      if (id === 'tree') { chase = A.t; A.sfx('chime'); A.act(1, 'spin', .8); A.act(2, 'spin', .8); }
      if (id === 'mistletoe' && A.t - kiss > 1.4) {
        kiss = A.t; A.act(1, 'kissL', 1.3); A.act(2, 'kissR', 1.3); A.sfx('chime');
        setTimeout(() => A.burst('heart', 307, 160, 10, { color: ['#e8344f', '#ff7a9a'], vy: -60, vx: rnd(-30, 30), g: -20, life: 1.8, s: 1.2 }), 500);
      }
    }
  };
},
square(A, snow) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#2f3b6b"/>';
  for (let i = 0; i < 26; i++) h += `<circle cx="${rnd(14, 466).toFixed(0)}" cy="${rnd(14, 120).toFixed(0)}" r="${rnd(.6, 1.4).toFixed(1)}" fill="#fff8e0"/>`;
  // shopfronts
  for (const [x, w, top, c] of [[14, 70, 150, '#4a3f5c'], [86, 64, 132, '#56486a'], [334, 70, 140, '#4a3f5c'], [406, 60, 126, '#56486a']]) {
    h += `<rect x="${x}" y="${top}" width="${w}" height="${250 - top}" fill="${c}"/><path d="M${x - 2} ${top}h${w + 4}" stroke="#f3f6fa" stroke-width="5"/>`;
    for (let wy = top + 14; wy < 230; wy += 26) for (let wx = x + 10; wx < x + w - 14; wx += 22) h += `<rect x="${wx}" y="${wy}" width="12" height="14" fill="${Math.random() < .6 ? '#f6c56a' : '#2f2a3d'}"/>`;
  }
  // bandstand
  h += '<g data-tap="bandstand"><rect x="150" y="226" width="180" height="22" fill="#e9e2d0"/><path d="M164 226V150M206 226V150M274 226V150M316 226V150" stroke="#f3eee2" stroke-width="7"/><path d="M144 152L240 104L336 152Z" fill="#c8243a"/><path d="M144 152L240 104L336 152" stroke="#f3f6fa" stroke-width="5" fill="none" stroke-linejoin="round"/><circle cx="240" cy="100" r="5" fill="#f4c84f"/>';
  const bl = []; for (let i = 0; i <= 12; i++) bl.push([144 + i * 16, 152 + (i < 6.5 ? -i * 8 * 0 : 0)]);
  h += bl.map(([a, b], i) => `<circle class="bl" cx="${a}" cy="${b + 4}" r="3.6" fill="${['#f4c84f', '#e8344f', '#4ea8de'][i % 3]}"/>`).join('') + '</g>';
  // lampposts
  for (const lx of [40, 440]) h += `<rect x="${lx - 2.5}" y="168" width="5" height="96" fill="#20232e"/><rect x="${lx - 9}" y="150" width="18" height="20" rx="3" fill="#20232e"/><rect x="${lx - 6}" y="153" width="12" height="13" fill="#ffd98a"/>`;
  h += '<rect y="248" width="480" height="112" fill="#eef2f7"/><path d="M14 292Q240 270 466 292" stroke="#dde5ef" stroke-width="16" fill="none"/>';
  h += '<g id="sleighx" data-tap="horse" transform="translate(-200 0)"><g class="hs"><ellipse cx="40" cy="-30" rx="24" ry="13" fill="#7a4b2a"/><path d="M58 -38L72 -60L80 -56L70 -34Z" fill="#7a4b2a"/><ellipse cx="78" cy="-58" rx="9" ry="6" fill="#7a4b2a"/><path d="M66 -60l4 -8 4 7z" fill="#5a3418"/><path class="lg" d="M26 -20L22 0M34 -20L38 0M48 -20L44 0M56 -20L60 0" stroke="#5a3418" stroke-width="5" stroke-linecap="round"/><path d="M18 -36Q8 -30 10 -16" stroke="#3a2416" stroke-width="5" fill="none"/></g><path d="M-70 -6H10" stroke="#3a2a22" stroke-width="3"/><path d="M-74 -10H-6Q4 -10 2 -24L-8 -30H-60Q-78 -30 -74 -10Z" fill="#c8243a"/><path d="M-80 -4H4Q12 -4 12 -12" stroke="#f4c84f" stroke-width="3" fill="none"/><path d="M-6 -24L22 -30" stroke="#3a2416" stroke-width="2"/></g>';
  bg.innerHTML = h;
  const sl = bg.querySelector('#sleighx'), legs = sl.querySelector('.lg'), bls = [...bg.querySelectorAll('.bl')];
  snow(30);
  for (const P of A.perfs()) if (P.c.prop === 'bells') for (const a of P.arms) a.hand.setAttribute('data-tap', 'bellsall');
  let ride = -9, flash = -9;
  return {
    tick(t, dt, q) {
      const u = (t - ride) / 4;
      if (u >= 0 && u < 1) { tf(sl, `translate(${lerp(-100, 580, u).toFixed(1)} ${(262 - 3 * Math.abs(Math.sin(t * 12))).toFixed(1)}) scale(.7)`); tf(legs, `translate(0 -20) skewX(${(18 * Math.sin(t * 14)).toFixed(1)}) translate(0 20)`); }
      else tf(sl, 'translate(-300 0)');
      const on = q ? q.b : Math.floor(t * 2);
      bls.forEach((b, i) => b.setAttribute('opacity', (t - flash < 1.2 ? Math.floor(t * 10) % 2 : (i + on) % 2) ? 1 : .3));
    },
    tap(id) {
      if (id === 'horse' && A.t - ride > 4) { ride = A.t; A.sfx('bells'); }
      if (id === 'bandstand') { flash = A.t; A.sfx('chime'); }
      if (id === 'bellsall') {
        A.sfx('bells'); for (const i of [0, 2]) A.act(i, 'hop', .5, 'cheer');
        for (const P of A.perfs()) A.burst('note', P.c.x, P.c.y - 150 * P.c.s, 4, { color: '#fff3dc', vy: -90, g: -10, life: 1.6 });
      }
    }
  };
},
plaza(A) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#f08a5d"/><circle cx="240" cy="236" r="70" fill="#ffd27a"/>';
  h += '<path d="M14 150H120V250H14Z" fill="#e9c39b"/><path d="M120 120H200V250H120Z" fill="#d9a77a"/><path d="M280 130H370V250H280Z" fill="#e9c39b"/><path d="M370 156H466V250H370Z" fill="#d9a77a"/>';
  h += '<path d="M10 150H124M116 120H204M276 130H374M366 156H470" stroke="#b5553a" stroke-width="8"/>';
  for (const [x, y] of [[40, 196], [148, 176], [306, 184], [400, 200]]) h += `<path d="M${x} 250V${y + 14}Q${x + 14} ${y} ${x + 28} ${y + 14}V250Z" fill="#7a4b32"/>`;
  h += '<rect y="250" width="480" height="110" fill="#c98a5b"/>';
  for (let x = 0; x < 480; x += 40) h += `<path d="M${x} 250L${x - 30} 360" stroke="#b97a4e" stroke-width="2"/>`;
  h += '<path d="M14 300H466M14 330H466" stroke="#b97a4e" stroke-width="2"/>';
  // poinsettias
  for (const px of [34, 446]) {
    h += `<path d="M${px - 14} 346L${px - 18} 318H${px + 18}L${px + 14} 346Z" fill="#b5553a"/>`;
    for (let k = 0; k < 6; k++) { const a = k * 60; h += `<ellipse cx="${px}" cy="300" rx="6" ry="16" fill="#d42a3a" transform="rotate(${a} ${px} 312) translate(0 -2)"/>`; }
    h += `<circle cx="${px}" cy="312" r="4" fill="#f4c84f"/>`;
  }
  // papel picado
  const cols = ['#e0457b', '#2a9d8f', '#ffd54a', '#6c5ce7', '#ff7a45', '#4ea8de'];
  h += '<g data-tap="flags">';
  for (const [y0, sag] of [[70, 16], [104, 12]]) {
    h += `<path d="M14 ${y0}Q240 ${y0 + sag * 2} 466 ${y0}" stroke="#7a4b32" stroke-width="1.5" fill="none"/>`;
    for (let x = 22; x < 460; x += 26) {
      const yy = y0 + sag * 2 * (1 - ((x - 240) / 226) ** 2) * .5 + 0;
      h += `<g class="fl" data-y="${yy.toFixed(1)}" transform="translate(${x} ${yy.toFixed(1)})"><path d="M-10 0H10V18L5 22L0 18L-5 22L-10 18Z" fill="${cols[(x / 26 | 0) % cols.length]}"/><circle cx="-4" cy="7" r="2" fill="#f08a5d"/><circle cx="4" cy="7" r="2" fill="#f08a5d"/><path d="M-3 13h6" stroke="#f08a5d" stroke-width="2"/></g>`;
    }
  }
  h += '</g>';
  bg.innerHTML = h;
  const pin = el('g', { 'data-tap': 'pinata' }, bg);
  pin.innerHTML = '<line x1="0" y1="-120" x2="0" y2="-30" stroke="#7a4b32" stroke-width="1.5"/><g class="star"><path d="M0 -30L9 -10L31 -8L14 6L20 28L0 16L-20 28L-14 6L-31 -8L-9 -10Z" fill="#ffd54a"/><circle r="12" fill="#e0457b"/><path d="M20 28l2 14M-20 28l-2 14M31 -8l12 2M-31 -8l-12 2" stroke="#2a9d8f" stroke-width="4" stroke-linecap="round"/></g>';
  tf(pin, 'translate(420 140)');
  const star = pin.querySelector('.star'), flags = [...bg.querySelectorAll('.fl')];
  el('rect', { x: 14, y: 14, width: 260, height: 50, fill: 'transparent', 'data-tap': 'sky' }, bg);
  let broke = -9, gust = -9;
  return {
    tick(t, dt, q) {
      const g = t - broke, sc = g < 3 ? 0 : Math.min(1, (g - 3) / .5);
      tf(star, `rotate(${6 * Math.sin(t * 1.4)}) scale(${sc.toFixed(3)})`);
      const amp = t - gust < 1.5 ? 28 * (1 - (t - gust) / 1.5) : 5;
      flags.forEach((f, i) => { const m = /translate\(([-\d.]+) /.exec(f.getAttribute('transform')); tf(f, `translate(${m[1]} ${f.dataset.y}) rotate(${(amp * Math.sin(t * 5 + i * .7)).toFixed(1)})`); });
    },
    tap(id) {
      if (id === 'pinata' && A.t - broke > 3.5) {
        broke = A.t; A.sfx('pop');
        A.burst('lolly', 420, 140, 30, () => ({ color: A.pick(['#e0457b', '#2a9d8f', '#ffd54a', '#6c5ce7', '#ff7a45']), vx: rnd(-120, 120), vy: rnd(-140, 0), g: 260, life: 2.2, s: rnd(.9, 1.4) }));
      }
      if (id === 'flags') { gust = A.t; A.sfx('whoosh'); }
      if (id === 'sky') for (let k = 0; k < 3; k++) setTimeout(() => {
        const x = rnd(60, 280), y = rnd(30, 60), c = A.pick(['#ffd54a', '#fff', '#e0457b', '#4ea8de']);
        A.sfx('boom'); A.burst('spark', x, y, 26, () => { const a = rnd(0, A.TAU), v = rnd(50, 110); return { color: c, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 50, life: 1.2, drag: 1.5 }; });
      }, k * 350);
    }
  };
},
bedroom(A) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#3b3f6b"/>';
  for (let y = 30; y < 300; y += 36) for (let x = 20 + (y / 36 % 2) * 18; x < 480; x += 36) h += `<circle cx="${x}" cy="${y}" r="2.2" fill="#4a4f82"/>`;
  h += '<rect y="300" width="480" height="60" fill="#6b4a3a"/><path d="M14 316H466M14 334H466" stroke="#5e4032" stroke-width="2"/><ellipse cx="240" cy="334" rx="170" ry="16" fill="#8fb4d9"/>';
  // window with the moon, right
  h += '<rect x="298" y="22" width="158" height="140" fill="#f3f0e6"/><rect x="306" y="30" width="142" height="124" fill="#16203f"/>';
  for (let i = 0; i < 14; i++) h += `<circle cx="${rnd(310, 444).toFixed(0)}" cy="${rnd(34, 150).toFixed(0)}" r="${rnd(.6, 1.4).toFixed(1)}" fill="#fff8e0"/>`;
  h += '<g data-tap="moon"><circle cx="378" cy="88" r="36" fill="#f6eecf"/><circle cx="366" cy="78" r="6" fill="#e6dcb4"/><circle cx="390" cy="100" r="4" fill="#e6dcb4"/></g>';
  h += '<g clip-path="url(#cm-moonwin)"><g id="santa" transform="translate(-200 0)"><path d="M-30 0H10Q16 0 16 -8L8 -10H-26Z" fill="#0d1430"/><path d="M16 -6H70" stroke="#0d1430" stroke-width="1.5"/><g fill="#0d1430"><ellipse cx="34" cy="-8" rx="7" ry="3.5"/><ellipse cx="52" cy="-8" rx="7" ry="3.5"/><ellipse cx="70" cy="-10" rx="7" ry="3.5"/><path d="M74 -12l4 -6M56 -10l4 -6M38 -10l4 -6" stroke="#0d1430" stroke-width="1.4"/></g><circle cx="-14" cy="-14" r="4" fill="#0d1430"/></g></g>';
  h += '<defs><clipPath id="cm-moonwin"><rect x="306" y="30" width="142" height="124"/></clipPath></defs>';
  h += '<path d="M377 30V154M306 92H448" stroke="#f3f0e6" stroke-width="5"/><path d="M290 18Q300 90 296 170L310 170Q306 90 316 18Z" fill="#c8243a"/>';
  // naughty or nice meter, right wall
  h += '<g data-tap="meter"><rect x="384" y="176" width="80" height="70" rx="8" fill="#f3f0e6"/><path d="M394 226A30 30 0 0 1 424 196V226Z" fill="#e8463f"/><path d="M424 196A30 30 0 0 1 454 226H424Z" fill="#5bbf6a"/><text x="404" y="240" font-family="Caveat, cursive" font-weight="700" font-size="11" text-anchor="middle" fill="#2a1215">naughty</text><text x="446" y="240" font-family="Caveat, cursive" font-weight="700" font-size="11" text-anchor="middle" fill="#2a1215">nice</text><line class="nd" x1="424" y1="226" x2="424" y2="200" stroke="#2a1215" stroke-width="2.5" stroke-linecap="round"/><circle cx="424" cy="226" r="3.5" fill="#2a1215"/></g>';
  // stockings on a shelf, left
  h += '<rect x="14" y="118" width="96" height="8" fill="#6b4a3a"/><g data-tap="stockings">';
  for (const [x, c] of [[26, '#c8243a'], [56, '#2f8f5b'], [86, '#c8243a']]) h += `<path d="M${x - 8} 126V156Q${x - 8} 166 ${x + 4} 166H${x + 12}Q${x + 14} 158 ${x + 6} 156V126Z" fill="${c}"/><rect x="${x - 10}" y="124" width="18" height="8" rx="3" fill="#fff"/>`;
  h += '</g>';
  bg.innerHTML = h;
  const nd = bg.querySelector('.nd'), santa = bg.querySelector('#santa');
  let needle = 30, target = 30, fly = -9;
  return {
    tick(t, dt, q) {
      needle += (target - needle) * (1 - Math.exp(-dt * 5));
      tf(nd, `rotate(${(needle + 4 * Math.sin(t * 3)).toFixed(1)} 424 226)`);
      const u = (t - fly) / 3;
      tf(santa, u >= 0 && u < 1 ? `translate(${lerp(290, 470, u).toFixed(1)} ${(110 - 50 * u).toFixed(1)})` : 'translate(-200 0)');
    },
    tap(id) {
      if (id === 'meter') { target = target > 0 ? -50 : 55; A.sfx(target > 0 ? 'chime' : 'pop'); }
      if (id === 'moon' && A.t - fly > 3) { fly = A.t; A.sfx('bells'); }
      if (id === 'stockings') { A.sfx('pop'); A.burst('box', 56, 140, 7, () => ({ color: A.pick(['#4ea8de', '#f4c84f', '#e8463f', '#9ad08a']), vx: rnd(-20, 120), vy: rnd(-160, -90), g: 300, life: 1.8, s: 1.5, vr: rnd(-90, 90) })); }
    }
  };
},
car(A, snow) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#141c33"/>';
  for (let i = 0; i < 18; i++) h += `<circle cx="${rnd(14, 466).toFixed(0)}" cy="${rnd(14, 150).toFixed(0)}" r="${rnd(.5, 1.2).toFixed(1)}" fill="#fff8e0"/>`;
  h += '<path d="M14 196L240 168L466 196V346H14Z" fill="#2b2f3c"/><path d="M14 196L240 168L466 196" stroke="#e9eef5" stroke-width="10"/><path d="M240 176V200M240 214V246" stroke="#e8e2c8" stroke-width="4"/>';
  for (const [x, y, s] of [[110, 186, 1], [170, 180, .7], [330, 182, .8], [400, 188, 1.1], [210, 175, .5]]) h += `<circle cx="${x - 6 * s}" cy="${y}" r="${2.6 * s}" fill="#fff1c0"/><circle cx="${x + 6 * s}" cy="${y}" r="${2.6 * s}" fill="#fff1c0"/>`;
  for (const lx of [60, 420]) h += `<path d="M${lx} 200V120Q${lx} 108 ${lx + (lx < 240 ? 14 : -14)} 108" stroke="#3a3f52" stroke-width="4" fill="none"/><ellipse cx="${lx + (lx < 240 ? 18 : -18)}" cy="110" rx="7" ry="3" fill="#ffb14a"/>`;
  // road sign, top right
  h += '<g data-tap="sign"><path d="M360 80V170M430 80V170" stroke="#9aa3b5" stroke-width="4"/><rect x="330" y="24" width="128" height="58" rx="5" fill="#1d6b45" stroke="#fff" stroke-width="2.5"/><text x="344" y="62" font-family="system-ui, sans-serif" font-weight="700" font-size="22" fill="#fff">Home</text><text class="mi" x="444" y="62" text-anchor="end" font-family="system-ui, sans-serif" font-weight="700" font-size="22" fill="#fff">12</text></g>';
  bg.innerHTML = h;
  // the car, front view: drawn in front of the people
  fg.innerHTML = '<path d="M84 236L116 116Q122 100 142 100H338Q358 100 364 116L396 236" fill="none" stroke="#b3262e" stroke-width="13" stroke-linejoin="round"/>' +
    '<path d="M70 230H410Q426 234 426 254V302Q426 320 410 320H70Q54 320 54 302V254Q54 234 70 230Z" fill="#b3262e"/><path d="M84 242H396" stroke="#d14550" stroke-width="5"/>' +
    '<g data-tap="horn"><rect x="178" y="264" width="124" height="36" rx="8" fill="#2a2024"/><path d="M190 272H290M190 282H290M190 292H290" stroke="#555" stroke-width="2"/></g>' +
    '<circle class="hl" cx="114" cy="274" r="21" fill="#fff3c4" stroke="#e8e2c8" stroke-width="4"/><circle class="hl" cx="366" cy="274" r="21" fill="#fff3c4" stroke="#e8e2c8" stroke-width="4"/>' +
    '<rect x="48" y="308" width="384" height="18" rx="6" fill="#9aa3b5"/><rect x="204" y="308" width="72" height="18" rx="3" fill="#f3f0e6"/><text x="240" y="322" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="12" fill="#20232e">HO HO 1</text>' +
    '<rect x="60" y="320" width="46" height="26" rx="6" fill="#16161c"/><rect x="374" y="320" width="46" height="26" rx="6" fill="#16161c"/>' +
    '<g class="wheel" transform="translate(160 240)"><circle r="19" fill="none" stroke="#20232e" stroke-width="5.5"/><path d="M-18 0H18M0 0V18" stroke="#20232e" stroke-width="4.5"/><circle r="4.5" fill="#20232e"/></g>' +
    '<g data-tap="wipers"><line class="wp" x1="0" y1="0" x2="0" y2="-112" stroke="#20232e" stroke-width="4" stroke-linecap="round"/><line class="wp" x1="0" y1="0" x2="0" y2="-112" stroke="#20232e" stroke-width="4" stroke-linecap="round"/></g>';
  const wps = [...fg.querySelectorAll('.wp')], wheel = fg.querySelector('.wheel'), hls = [...fg.querySelectorAll('.hl')], mi = bg.querySelector('.mi');
  snow(40);
  let fast = -9, honk = -9, miles = 12;
  return {
    tick(t, dt, q) {
      const sp = t - fast < 4 ? 2 : 1, ph = q ? (q.beat * sp / 2) % 1 : (t * .4) % 1;
      const ang = -80 + 70 * ease(ph);
      tf(wps[0], `translate(140 230) rotate(${ang.toFixed(1)})`); tf(wps[1], `translate(290 230) rotate(${ang.toFixed(1)})`);
      const s = q ? 10 * Math.sin(Math.PI * q.beat / 4) : 0;
      tf(wheel, `translate(160 240) rotate(${s.toFixed(1)})`);
      tf(A.rig, `translate(0 ${q ? (-1.2 * Math.abs(Math.sin(Math.PI * q.beat))).toFixed(2) : 0})`);
      const on = t - honk < 1 ? Math.floor(t * 8) % 2 : 1;
      hls.forEach(e => e.setAttribute('fill', on ? '#fff3c4' : '#6b6a5a'));
    },
    tap(id) {
      if (id === 'wipers') { fast = A.t; A.sfx('whoosh'); }
      if (id === 'horn') { honk = A.t; A.sfx('horn'); A.act(2, 'look', 1); A.act(0, 'look', 1); }
      if (id === 'sign') {
        miles = miles > 0 ? miles - 1 : 12;
        mi.textContent = miles ? String(miles) : '0!';
        A.sfx(miles ? 'pop' : 'chime');
        if (!miles) { A.burst('confetti', 402, 60, 30, () => ({ color: A.pick(['#f4c84f', '#e8344f', '#4ea8de', '#fff']), vx: rnd(-120, 60), vy: rnd(-120, -20), g: 160, life: 2 })); for (let i = 0; i < 3; i++) A.act(i, 'hop', .6, 'cheer'); }
      }
    }
  };
},
sleigh(A, snow) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#8fc1e3"/><circle cx="420" cy="66" r="22" fill="#fff6d8"/>';
  h += '<g class="far"><path d="M-40 200Q60 150 160 190Q260 140 360 186Q440 150 560 190V360H-40Z" fill="#dfe9f2"/></g>';
  h += '<g class="mid">';
  for (let x = -40; x < 1000; x += 70) h += `<g transform="translate(${x + rnd(-10, 10)} ${218 + rnd(-6, 6)})"><rect x="-2" y="0" width="4" height="10" fill="#5a3a24"/><path d="M0 -34L14 2H-14Z" fill="#2f5d50"/><path d="M0 -40L10 -14H-10Z" fill="#3a7064"/></g>`;
  h += '</g><rect y="232" width="480" height="128" fill="#f4f8fb"/><path data-tap="bank" d="M-10 360Q20 300 90 304Q140 306 150 360Z" fill="#e3edf5"/>';
  bg.innerHTML = h;
  const far = bg.querySelector('.far'), mid = bg.querySelector('.mid');
  // sleigh and horse, in front of the riders
  fg.innerHTML = '<g transform="translate(-34 0)"><g data-tap="horse" class="horse"><path d="M370 286L400 276" stroke="#3a2416" stroke-width="2.5"/><ellipse cx="420" cy="266" rx="32" ry="16" fill="#7a4b2a"/><path d="M442 256L458 226L470 232L456 262Z" fill="#7a4b2a"/><ellipse cx="466" cy="226" rx="11" ry="7" fill="#7a4b2a"/><path d="M455 222l3 -9 5 8z" fill="#5a3418"/><path d="M448 232q-8 6 -8 20" stroke="#3a2416" stroke-width="5" fill="none"/><path class="lg" d="M402 278L396 304M412 278L418 304M430 278L424 304M440 278L446 304" stroke="#5a3418" stroke-width="6" stroke-linecap="round"/><path d="M390 260Q378 266 384 282" stroke="#3a2416" stroke-width="5" fill="none"/></g>' +
    '<g data-tap="bump"><path d="M128 258H350Q372 258 370 234L382 226Q392 268 352 290H140Q118 290 120 268Z" fill="#c8243a"/><path d="M134 270H352" stroke="#f4c84f" stroke-width="4"/><path d="M120 302H356Q382 302 386 284" stroke="#3a2a22" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M150 290V302M330 290V302" stroke="#3a2a22" stroke-width="4"/><circle cx="380" cy="240" r="4" fill="#f4c84f"/></g></g>';
  const horse = fg.querySelector('.horse'), legs = fg.querySelector('.lg');
  snow(24);
  let bump = -9, tip = -9, rear = -9;
  return {
    tick(t, dt, q) {
      tf(far, `translate(${(-(t * 8) % 120).toFixed(1)} 0)`);
      tf(mid, `translate(${(-(t * 40) % 70).toFixed(1)} 0)`);
      tf(legs, `translate(0 278) skewX(${(20 * Math.sin(t * 13)).toFixed(1)}) translate(0 -278)`);
      const b = t - bump < .7 ? -26 * Math.sin(Math.PI * (t - bump) / .7) : (q ? -2 * Math.abs(Math.sin(TAU * q.p)) : -1.5 * Math.abs(Math.sin(t * 6)));
      const r = t - tip < 1.6 ? -24 * Math.sin(Math.PI * Math.min(1, (t - tip) / 1.6)) : 0;
      tf(A.rig, `translate(0 ${b.toFixed(2)}) rotate(${r.toFixed(2)} 326 300)`);
      const rr = t - rear < 1 ? -24 * Math.sin(Math.PI * (t - rear)) : 0;
      tf(horse, `rotate(${rr.toFixed(1)} 400 282)`);
      if (!A.reduced && Math.random() < .25) A.spawn('puff', rnd(86, 116), 300, { color: '#fff', vx: rnd(-60, -20), vy: rnd(-30, -5), g: 20, life: .8, grow: 1, s: .5 });
    },
    tap(id) {
      if (id === 'bump' && A.t - bump > .7) { bump = A.t; A.sfx('bells'); A.perfs().forEach((P, i) => A.act(i, 'fly', .7, 'cheer')); }
      if (id === 'bank' && A.t - tip > 1.6) {
        tip = A.t; A.sfx('whoosh'); A.perfs().forEach((P, i) => A.act(i, 'tumble', 1.6, 'cheer'));
        setTimeout(() => A.burst('puff', 200, 290, 16, () => ({ color: '#fff', vx: rnd(-90, 90), vy: rnd(-90, -20), g: 60, life: 1.2, grow: 1.2, s: .8 })), 500);
      }
      if (id === 'horse' && A.t - rear > 1) { rear = A.t; A.sfx('neigh'); }
    }
  };
},
church(A, snow) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#0f1a33"/>';
  for (let i = 0; i < 50; i++) h += `<circle cx="${rnd(14, 466).toFixed(0)}" cy="${rnd(14, 200).toFixed(0)}" r="${rnd(.5, 1.4).toFixed(1)}" fill="#fff8e0"/>`;
  h += '<g data-tap="star"><circle cx="420" cy="54" r="22" fill="transparent"/><path d="M420 32L424 50L442 54L424 58L420 76L416 58L398 54L416 50Z" fill="#fff6d0"/></g>';
  h += '<path d="M14 262Q120 236 240 252Q360 236 466 262V346H14Z" fill="#e9eef6"/>';
  // houses
  for (const [x, w] of [[24, 70], [388, 70]]) h += `<rect x="${x}" y="206" width="${w}" height="56" fill="#3c3552"/><path d="M${x - 6} 208L${x + w / 2} 176L${x + w + 6} 208Z" fill="#2a2440"/><path d="M${x - 6} 208L${x + w / 2} 176L${x + w + 6} 208" stroke="#fff" stroke-width="4" fill="none"/><rect x="${x + 12}" y="222" width="14" height="16" fill="#f6c56a"/><rect x="${x + w - 26}" y="222" width="14" height="16" fill="#f6c56a"/>`;
  // church
  h += '<g data-tap="church"><rect x="172" y="150" width="136" height="112" fill="#4f4866"/><path d="M164 154L240 108L316 154Z" fill="#2a2440"/><path d="M164 154L240 108L316 154" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>' +
    '<rect x="222" y="84" width="36" height="70" fill="#4f4866"/><path d="M216 86L240 70L264 86Z" fill="#2a2440"/><path d="M216 86L240 70L264 86" stroke="#fff" stroke-width="4" fill="none"/><path d="M240 70V58M234 63H246" stroke="#e8e0c8" stroke-width="2.5"/>' +
    '<path d="M230 112Q240 98 250 112V128H230Z" fill="#2a2440"/><g class="bell" transform="translate(240 112)"><path d="M-6 14Q-6 2 0 2Q6 2 6 14Z" fill="#e8b830"/></g>' +
    '<path class="cw" d="M186 210V184Q196 170 206 184V210Z" fill="#2a2440"/><path class="cw" d="M274 210V184Q284 170 294 184V210Z" fill="#2a2440"/><path d="M226 262V226Q240 210 254 226V262Z" fill="#2a2440"/></g>';
  bg.innerHTML = h;
  const cws = [...bg.querySelectorAll('.cw')], bell = bg.querySelector('.bell');
  snow(18);
  let lit = 0, glow = -9, swing = -9, lastBar = -1;
  const perfs = A.perfs();
  perfs.forEach(P => { const c = P.root.querySelector('rect[fill="#f6efdc"]'); if (c) { c.parentNode.setAttribute('data-tap', 'candles'); } });
  return {
    tick(t, dt, q) {
      perfs.forEach((P, i) => { if (P.flame) { P.flame.style.display = i < lit ? '' : 'none'; tf(P.flame, `scale(${(1 + .08 * Math.sin(t * 17 + i)).toFixed(3)} ${(1 + .12 * Math.sin(t * 11 + i * 2)).toFixed(3)})`); } });
      const on = t - glow < 4;
      cws.forEach(c => c.setAttribute('fill', on ? '#f6c56a' : '#2a2440'));
      tf(bell, `translate(240 112) rotate(${t - swing < 2 ? (30 * Math.sin((t - swing) * 9) * (1 - (t - swing) / 2)).toFixed(1) : 0})`);
      if (q && q.bar !== lastBar) { lastBar = q.bar; if (!A.reduced) for (const P of perfs) A.spawn('puff', P.c.x + 8 * P.c.s, P.c.y - 134 * P.c.s, { color: '#dfe7f3', vx: 14, vy: -10, g: -6, life: 1.4, grow: 1.4, s: .35, fade: 1 }); }
    },
    tap(id) {
      if (id === 'candles') { lit = lit >= perfs.length ? 0 : lit + 1; A.sfx(lit ? 'chime' : 'pop'); }
      if (id === 'star') { A.sfx('chime'); A.burst('glitter', 420, 54, 1, { color: '#fff6d0', vx: -260, vy: 90, g: 0, life: 1.4, s: 1.6, vr: 0 }); A.burst('spark', 420, 54, 12, () => ({ color: '#fff6d0', vx: rnd(-240, -160), vy: rnd(60, 110), g: 0, life: 1, s: .8 })); }
      if (id === 'church') { glow = A.t; swing = A.t; A.sfx('bells'); }
    }
  };
},
ute(A) {
  const { el, bg, fg, rnd } = A;
  let h = '<rect width="480" height="360" fill="#4fb3e8"/><circle cx="420" cy="58" r="26" fill="#ffe27a"/>';
  h += '<g class="far"><path d="M-40 230Q40 196 140 220Q240 190 340 218Q440 196 560 222V300H-40Z" fill="#8fa86b"/></g>';
  h += '<g class="gums">';
  for (let x = -60; x < 1100; x += 130) h += `<g transform="translate(${x} 0)"><path d="M0 250Q4 200 -4 160M-2 196Q-20 180 -30 168M0 180Q16 168 26 150" stroke="#e9e2d0" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="-30" cy="160" rx="26" ry="16" fill="#7f9c7a"/><ellipse cx="22" cy="144" rx="30" ry="18" fill="#6f8f6a"/><ellipse cx="-4" cy="150" rx="22" ry="14" fill="#8fae88"/></g>`;
  h += '</g><rect y="246" width="480" height="114" fill="#d9b65f"/><path d="M-10 300Q240 284 490 300V346H-10Z" fill="#c4643b"/><path d="M14 316Q240 304 466 316M14 334Q240 324 466 334" stroke="#b2552f" stroke-width="2" fill="none"/>';
  h += '<g data-tap="kooka"><path d="M370 118Q420 112 466 124" stroke="#e9e2d0" stroke-width="6" fill="none" stroke-linecap="round"/><g class="kb" transform="translate(410 104)"><ellipse rx="11" ry="13" fill="#f3ead6"/><path d="M-11 -4Q-14 10 -4 14L6 10Q-6 6 -6 -6Z" fill="#7a5a3a"/><circle cy="-12" r="8" fill="#f3ead6"/><path d="M-8 -14H8" stroke="#5a4030" stroke-width="2.5"/><circle cx="3" cy="-13" r="1.5" fill="#20232e"/><path class="bk" d="M6 -12L20 -10L6 -8Z" fill="#3a3a3a"/><path d="M-6 12L-10 22M4 12L2 22" stroke="#7a5a3a" stroke-width="2"/></g></g>';
  h += '<g data-tap="roo" class="roo"><path d="M0 0Q-26 4 -40 -2" stroke="#b5764a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cy="-16" rx="14" ry="20" fill="#b5764a"/><ellipse cx="4" cy="-38" rx="7" ry="9" fill="#b5764a"/><path d="M2 -46l-1 -10 5 8zM7 -45l3 -10 2 9z" fill="#9a6038"/><circle cx="7" cy="-40" r="1.3" fill="#20232e"/><path d="M-4 0H14" stroke="#9a6038" stroke-width="5" stroke-linecap="round"/><path d="M8 -22l8 6" stroke="#9a6038" stroke-width="3"/></g>';
  bg.innerHTML = h;
  const far = bg.querySelector('.far'), gums = bg.querySelector('.gums'), roo = bg.querySelector('.roo'), kb = bg.querySelector('.kb'), bk = bg.querySelector('.bk');
  // the ute, facing left
  fg.innerHTML = '<path d="M40 256Q40 236 60 236H106V276H40Z" fill="#5a9a94"/>' +
    '<path fill-rule="evenodd" d="M106 276V130Q106 112 124 112H206V276ZM114 214V132Q114 122 124 122H198V214Z" fill="#5a9a94"/>' +
    '<path d="M206 214H374V276H206Z" fill="#4e8a84"/><path d="M206 214H374" stroke="#3f7570" stroke-width="5"/><path d="M228 232h26M300 238h30M150 250h20" stroke="#8a4b2a" stroke-width="6" stroke-linecap="round"/><circle cx="70" cy="252" r="4" fill="#8a4b2a"/>' +
    '<rect x="34" y="244" width="14" height="10" rx="3" fill="#fff3c4"/><rect x="30" y="270" width="348" height="10" rx="4" fill="#9aa3b5"/>' +
    '<circle cx="96" cy="282" r="22" fill="#20232e"/><circle cx="96" cy="282" r="9" fill="#9aa3b5"/><circle cx="322" cy="282" r="22" fill="#20232e"/><circle cx="322" cy="282" r="9" fill="#9aa3b5"/>' +
    '<path d="M124 214A13 13 0 0 1 150 214" fill="none" stroke="#20232e" stroke-width="4"/>' +
    '<g data-tap="esky"><rect x="284" y="190" width="38" height="26" rx="3" fill="#2f7fd1"/><rect class="lid" x="282" y="184" width="42" height="8" rx="3" fill="#f3f0e6"/></g>';
  const lid = fg.querySelector('.lid');
  let hop = -9, esky = -9, laugh = -9;
  return {
    tick(t, dt, q) {
      tf(far, `translate(${((t * 6) % 120 - 60).toFixed(1)} 0)`);
      tf(gums, `translate(${((t * 50) % 130 - 130).toFixed(1)} 0)`);
      const bb = q ? -2.2 * Math.abs(Math.sin(TAU * q.p)) : -1.4 * Math.abs(Math.sin(t * 9));
      tf(A.rig, `translate(0 ${bb.toFixed(2)})`);
      const u = (t - hop) / 3.2;
      if (u >= 0 && u < 1) tf(roo, `translate(${lerp(470, 20, u).toFixed(1)} ${(250 - 34 * Math.abs(Math.sin(u * Math.PI * 7))).toFixed(1)})`);
      else tf(roo, `translate(444 ${(252 - 3 * Math.abs(Math.sin(t * 2))).toFixed(1)}) scale(.9)`);
      const e = t - esky < 1 ? -60 * Math.sin(Math.PI * (t - esky)) : 0;
      tf(lid, `rotate(${e.toFixed(1)} 324 188)`);
      const l = t - laugh < 1.6;
      bk.setAttribute('d', l && Math.floor(t * 10) % 2 ? 'M6 -12L20 -16L8 -10L20 -4L6 -8Z' : 'M6 -12L20 -10L6 -8Z');
      tf(kb, `translate(410 104) rotate(${l ? (-12 + 6 * Math.sin(t * 20)).toFixed(1) : 0})`);
      if (!A.reduced && Math.random() < .3) A.spawn('puff', rnd(360, 380), 290, { color: '#d79a6a', vx: rnd(30, 70), vy: rnd(-25, -5), g: 10, life: 1, grow: 1.2, s: .6 });
    },
    tap(id) {
      if (id === 'roo' && A.t - hop > 3.2) { hop = A.t; A.sfx('pop'); }
      if (id === 'esky' && A.t - esky > 1) { esky = A.t; A.sfx('pop'); A.burst('ice', 300, 186, 14, () => ({ color: A.pick(['#dff3ff', '#bfe6fb', '#fff']), vx: rnd(-80, 80), vy: rnd(-170, -90), g: 320, life: 1.4 })); }
      if (id === 'kooka') { laugh = A.t; A.sfx('laugh'); A.burst('ha', 430, 92, 4, () => ({ color: '#20232e', vx: rnd(-10, 30), vy: rnd(-50, -30), g: -5, life: 1.4, vr: 0 })); }
    }
  };
}
};
window.Cards = { mount, SCENES };
})();
