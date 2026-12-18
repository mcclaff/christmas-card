/* Card maker music: original backing grooves, made live with Web Audio.
   There are no recordings here. A song that is still in copyright gets an
   original groove at its tempo and in its key. The two public-domain carols
   (Jingle Bells, 1857, and Silent Night, 1818) also play their tunes.
   Music.play(song) starts a song from songs.js. Music.pos() tells the
   dancers where the beat is. */
(() => {
'use strict';
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  return 12 * (+m[3] + 1) + NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9] };
function chord(sym) {
  const m = /^([A-G][#b]?)(.*)$/.exec(sym);
  let r = midi(m[1] + '3');
  if (r > 55) r -= 12; // roots from G#2 to G3
  return { root: r, tones: QUAL[m[2]].map(i => r + i) };
}
// Chord tones moved up an octave and folded into one hand's reach
const voice = c => c.tones.map(t => { t += 12; while (t > 71) t -= 12; return t; }).sort((a, b) => a - b);

// Drum and comp patterns, one character per sixteenth note.
// x = hit, o = soft hit, l = long chord, . = rest. Bass: 1 root, 3 third, 5 fifth, 6 sixth, 8 octave.
const STYLES = {
  pad:      { keys: 'pad', comp: 'l...............' },
  pop:      { kick: 'x.......x.......', snare: '....x.......x...', clap: '....x.......x...', bells: 'x.x.x.x.x.x.x.x.',
              bass: '1.......5...8...', comp: 'x.x.x.x.x.x.x.x.', keys: 'piano', arp: 'x...x...x...x...', arpInst: 'glock' },
  synth:    { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bells: 'xxxxxxxxxxxxxxxx',
              bass: '1.1.1.1.1.1.1.1.', bassType: 'sawtooth', comp: 'l...............', keys: 'pad', arp: 'x.x.x.x.x.x.x.x.', arpInst: 'glock' },
  shuffle:  { swing: .16, kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
              bass: '1...3...5...6...', comp: '..x...x...x...x.', keys: 'piano', arp: '......x.......x.', arpInst: 'sax' },
  rockabilly: { swing: .12, kick: 'x.......x.......', brush: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bells: 'x.x.x.x.x.x.x.x.',
              bass: '1...5...1...5...', comp: '....x.......x...', keys: 'guitar', arp: 'x..x..x.x..x..x.', arpInst: 'pluck' },
  latin:    { kick: 'x.......x.......', conga: '...x..x....x.x..', shaker: 'x.x.x.x.x.x.x.x.', guiro: 'x...x.x.x...x.x.',
              bass: '1.....5.1.....5.', comp: 'x..x..x.x..x..x.', keys: 'guitar' },
  motown:   { kick: 'x.......x.......', snare: '....x.......x...', tamb: '..x...x...x...x.', bells: 'x.x.x.x.x.x.x.x.',
              bass: '1..1..5.1..1..5.', comp: 'x.x.x.x.x.x.x.x.', keys: 'piano', arp: 'x.......x.......', arpInst: 'glock' },
  drive:    { swing: .15, kick: 'x.......x..x....', brush: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
              bass: '1.....5.1.....5.', comp: 'l.....x.......x.', keys: 'ep' },
  polka:    { kick: 'x.......x.......', snare: '....x.......x...', bells: 'x.x.x.x.x.x.x.x.',
              bass: '1.......5.......', comp: '....x.......x...', keys: 'piano', lead: 'glock' },
  waltz:    { bass: '1...........', comp: 'l...........', keys: 'pad', arp: 'x.x.x.x.x.x.', arpInst: 'harp', lead: 'flute' },
  country:  { kick: 'x.......x.......', brush: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.', bells: 'x...x...x...x...',
              bass: '1...5...1...5...', comp: '....x.......x...', keys: 'guitar', arp: 'x.x.x.x.x.x.x.x.', arpInst: 'pluck', lead: 'harp2' }
};

let ctx = null, out = null, noise = null, timer = 0, song = null, st = null;
function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  bus();
}
function bus() {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3;
  out = ctx.createGain(); out.gain.value = .62;
  out.connect(comp); comp.connect(ctx.destination);
}
function env(t, a, d, peak, node) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  g.connect(node || out);
  return g;
}
function osc(type, f, t, dur, node) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t);
  o.connect(node); o.start(t); o.stop(t + dur + .05);
  return o;
}
function nz(t, dur, node, type, f, q = 1) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
  s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q;
  s.connect(b); b.connect(node); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
function lp(f, node) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(node); return b; }

const I = {
  kick(t, v) { const o = osc('sine', 140, t, .3, env(t, .002, .28, .9 * v)); o.frequency.exponentialRampToValueAtTime(42, t + .13); },
  snare(t, v) { nz(t, .16, env(t, .001, .15, .4 * v), 'bandpass', 1900, .7); osc('triangle', 185, t, .1, env(t, .001, .08, .25 * v)); },
  brush(t, v) { nz(t, .2, env(t, .012, .18, .2 * v), 'bandpass', 3000, .5); },
  hat(t, v) { nz(t, .05, env(t, .001, .04, .14 * v), 'highpass', 7500); },
  clap(t, v) { for (let i = 0; i < 3; i++) nz(t + i * .011, .05, env(t + i * .011, .001, i === 2 ? .12 : .02, .3 * v), 'bandpass', 1300, 1.2); },
  shaker(t, v) { nz(t, .08, env(t, .02, .05, .11 * v), 'highpass', 5200); },
  tamb(t, v) { nz(t, .14, env(t, .001, .13, .14 * v), 'highpass', 8000); },
  guiro(t, v) { for (let i = 0; i < 6; i++) nz(t + i * .022, .02, env(t + i * .022, .002, .016, .13 * v), 'bandpass', 3200, 2); },
  conga(t, v) { const o = osc('sine', 260, t, .2, env(t, .002, .18, .32 * v)); o.frequency.exponentialRampToValueAtTime(190, t + .08); },
  bells(t, v) {
    for (let i = 0; i < 4; i++) {
      const tt = t + Math.random() * .03;
      nz(tt, .03, env(tt, .001, .03, .07 * v), 'bandpass', 6000 + Math.random() * 3000, 4);
    }
  },
  bass(t, m, dur, v, type = 'triangle') { osc(type, hz(m), t, dur, lp(type === 'sawtooth' ? 500 : 800, env(t, .005, dur, .5 * v))); },
  piano(t, ns, dur, v) {
    for (const m of ns) {
      const g = env(t, .003, Math.min(dur * 1.6, 1.4), .09 * v);
      osc('triangle', hz(m), t, dur * 1.6, g); osc('sine', hz(m) * 2, t, dur, env(t, .003, .25, .03 * v));
    }
  },
  ep(t, ns, dur, v) { for (const m of ns) { osc('sine', hz(m), t, dur, env(t, .004, Math.min(dur, 1.8), .1 * v)); osc('sine', hz(m) * 4, t, .3, env(t, .002, .2, .015 * v)); } },
  pad(t, ns, dur, v) {
    for (const m of ns) {
      const g = ctx.createGain(); g.connect(out);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * v, t + .12);
      g.gain.setValueAtTime(.05 * v, t + dur * .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .3);
      const f = lp(1500, g);
      for (const c of [-7, 7]) { const o = osc('sawtooth', hz(m), t, dur + .3, f); o.detune.value = c; }
    }
  },
  guitar(t, ns, dur, v) {
    ns.forEach((m, i) => {
      const tt = t + i * .012, f = lp(2400, env(tt, .002, Math.min(dur * 1.5, .7), .07 * v));
      f.frequency.setValueAtTime(2400, tt); f.frequency.exponentialRampToValueAtTime(700, tt + .3);
      osc('sawtooth', hz(m), tt, dur * 1.5, f);
    });
  },
  pluck(t, m, dur, v) { const f = lp(3500, env(t, .002, .3, .08 * v)); f.frequency.exponentialRampToValueAtTime(900, t + .2); osc('sawtooth', hz(m), t, .35, f); },
  glock(t, m, dur, v) { osc('sine', hz(m + 12), t, .7, env(t, .001, .6, .09 * v)); osc('sine', hz(m + 12) * 2.76, t, .2, env(t, .001, .12, .03 * v)); },
  harp(t, m, dur, v) { osc('triangle', hz(m), t, 1.2, env(t, .002, 1.1, .07 * v)); },
  harp2(t, m, dur, v) { const f = lp(1800, env(t, .03, Math.max(.1, dur * .9), .1 * v)); osc('square', hz(m), t, dur, f); },
  flute(t, m, dur, v) { const g = env(t, .06, Math.max(.2, dur), .12 * v); const o = osc('sine', hz(m), t, dur + .1, g); osc('triangle', hz(m), t, dur, env(t, .06, Math.max(.2, dur), .03 * v)); return o; },
  sax(t, m, dur, v) { const f = lp(1600, env(t, .02, Math.max(.12, dur * .8), .07 * v)); osc('sawtooth', hz(m), t, dur, f); }
};
const DRUMS = ['kick', 'snare', 'brush', 'hat', 'clap', 'shaker', 'tamb', 'guiro', 'conga'];
const BASSNOTE = { 1: 0, 5: 7, 6: 9, 8: 12 };

// Song form to a list of bars
function plan(s) {
  const bars = [];
  for (const f of s.form) for (let i = 0; i < f.bars; i++) {
    const p = s.prog[f.p];
    bars.push({ sec: f.n, ch: p[i % p.length], l: f.l, sty: f.s || s.style, mel: f.m, mi: i, first: i === 0 });
  }
  return bars;
}
// A melody is [note, beats] pairs; null is a rest. Map: sixteenth in section -> [midi, beats]
function melMap(list) {
  const m = new Map(); let b = 0;
  for (const [n, d] of list) { if (n) m.set(Math.round(b * 4), [midi(n), d]); b += d; }
  return m;
}
function frac(swing) { const s = swing || 0; return [0, .25, .5 + s, .75 + s / 2]; }
function stepTime(k) { const spb = 60 / song.bpm, F = frac(STYLES[song.style].swing); return (Math.floor(k / 4) + F[k % 4]) * spb; }

function schedule(k, t) {
  const spbar = song.meter * 4, s = k % spbar, bar = st.bars[Math.floor(k / spbar) % st.bars.length];
  const sty = STYLES[bar.sty], L = bar.l, spb = 60 / song.bpm, c = chord(bar.ch);
  const at = p => (p && p[s] === 'x') ? 1 : (p && p[s] === 'o') ? .55 : 0;
  if (L.includes('d')) for (const d of DRUMS) { const a = at(sty[d]); if (a) I[d](t, a); }
  if (L.includes('e')) { const a = at(sty.bells); if (a) I.bells(t, a); }
  if (L.includes('b') && sty.bass) {
    const ch = sty.bass[s];
    if (ch && ch !== '.') I.bass(t, c.root + (ch === '3' ? c.tones[1] - c.root : BASSNOTE[ch]), spb * .9, 1, sty.bassType);
  }
  if (L.includes('c') && sty.comp) {
    const ch = sty.comp[s];
    if (ch === 'l') I[sty.keys](t, voice(c), spb * song.meter * (bar.sty === 'pad' ? 1 : .9), 1);
    else if (ch === 'x' || ch === 'o') I[sty.keys](t, voice(c), spb * .45, ch === 'x' ? 1 : .6);
  }
  if (L.includes('a') && sty.arp) {
    const a = at(sty.arp);
    if (a) { const v = voice(c); I[sty.arpInst](t, v[st.arp++ % v.length], spb * .5, a); }
  }
  if (L.includes('m') && bar.mel) {
    const n = st.mel[bar.mel].get(bar.mi * spbar + s);
    if (n) I[STYLES[song.style].lead](t, n[0], n[1] * spb, 1);
  }
}
function tick() {
  const ahead = ctx.currentTime + .15;
  while (st.next < ahead) {
    if (st.next > ctx.currentTime - .05) schedule(st.step, st.next);
    st.step++;
    st.next = st.t0 + stepTime(st.step);
  }
}

function stop() {
  clearInterval(timer); timer = 0;
  if (ctx && out) {
    const old = out;
    old.gain.setTargetAtTime(.0001, ctx.currentTime, .04);
    setTimeout(() => old.disconnect(), 400);
    bus();
  }
  st = null;
}
function play(s) {
  ensure(); stop(); song = s;
  if (ctx.state !== 'running') ctx.resume();
  const t0 = ctx.currentTime + .12, mel = {};
  for (const k in (s.mel || {})) mel[k] = melMap(s.mel[k]);
  st = { t0, step: 0, next: t0, bars: plan(s), mel, arp: 0 };
  tick(); timer = setInterval(tick, 25);
}
// Where the song is now, as the listener hears it
function pos() {
  if (!st) return null;
  const lat = ctx.outputLatency || ctx.baseLatency || 0;
  const beat = (ctx.currentTime - lat - st.t0) * song.bpm / 60;
  if (beat < 0) return { beat: 0, bar: 0, inBar: 0, sec: st.bars[0].sec, secBar: 0, first: true, playing: true };
  const barN = Math.floor(beat / song.meter), b = st.bars[barN % st.bars.length];
  return { beat, bar: barN, inBar: beat - barN * song.meter, sec: b.sec, secBar: b.mi, first: b.first, playing: true };
}
// A one-off sound for a tap
function sfx(name) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + .01;
  if (name === 'pop') { const o = osc('sine', 900, t, .15, env(t, .002, .12, .2)); o.frequency.exponentialRampToValueAtTime(300, t + .1); }
  else if (name === 'chime') [0, 4, 7, 12].forEach((d, i) => I.glock(t + i * .07, 76 + d, .3, 1));
  else if (name === 'high') { const o = osc('sine', hz(91), t, 1.3, env(t, .05, 1.2, .08)); o.frequency.linearRampToValueAtTime(hz(96), t + .6); }
  else if (name === 'horn') { for (const f of [392, 494]) osc('square', f, t, .35, lp(1400, env(t, .01, .32, .05))); }
  else if (name === 'boom') { I.kick(t, 1); nz(t, .6, env(t, .005, .55, .25), 'lowpass', 900); }
  else if (name === 'bells') { for (let i = 0; i < 6; i++) I.bells(t + i * .06, 1); }
  else if (name === 'laugh') for (let i = 0; i < 7; i++) { const o = osc('square', 900 + (i % 2) * 300, t + i * .09, .07, lp(2500, env(t + i * .09, .005, .06, .04))); o.frequency.linearRampToValueAtTime(600, t + i * .09 + .07); }
  else if (name === 'whoosh') nz(t, .5, env(t, .2, .3, .12), 'bandpass', 1200, .6);
  else if (name === 'neigh') { const o = osc('sawtooth', 700, t, .6, lp(1800, env(t, .02, .55, .05))); for (let i = 0; i < 8; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 900 : 600, t + i * .07); }
}
// Start the audio on a first tap, so tap sounds work while a real recording plays
function unlock() { ensure(); if (ctx.state !== 'running') ctx.resume(); }
window.Music = { play, stop, pos, sfx, unlock, get playing() { return !!st; } };
})();
