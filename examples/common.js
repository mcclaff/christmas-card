// Shared parts for both cards: head cut-outs, music clock, small maths helpers.
const HEADS = {
  left:   { src: '__HEAD_LEFT__',   ar: 0.967, chin: 0.798, cx: 0.565, face: 0.588 },
  middle: { src: '__HEAD_MIDDLE__', ar: 0.719, chin: 0.983, cx: 0.559, face: 0.725 },
  right:  { src: '__HEAD_RIGHT__',  ar: 0.873, chin: 0.973, cx: 0.410, face: 0.706 }
};

// Size a head so its face is `face` px tall, with the chin at (0,0).
function headBox(key, face) {
  const h = HEADS[key], H = face / h.face, W = H * h.ar;
  return { x: -h.cx * W, y: -h.chin * H, w: W, h: H, faceTop: -face, top: -h.chin * H };
}
function headImg(key, face) {
  const b = headBox(key, face);
  return `<image href="${HEADS[key].src}" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}"/>`;
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const rnd = (a, b) => a + Math.random() * (b - a);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A damped spring, used for the bobbling heads.
function spring(k = 140, d = 9) {
  let x = 0, v = 0;
  return (target, dt) => { v += (k * (target - x) - d * v) * dt; x += v * dt; return x; };
}

// Music clock. It follows the YouTube player, which plays the whole song for
// everyone. It runs on its own when the player cannot load (or with ?demo=N).
// The player reports its time in steps, and a report can be a little late but
// never early. So the clock keeps the newest reading of the last 1.5 s and
// glides to it: the moves stay on the beat without jumps.
function musicClock({ videoId, embedEl, onChange }) {
  const st = { playing: false, pos: 0, at: performance.now(), rate: 1, dur: 0, ctrl: null, ready: false, local: false,
    waiting: null, stalled: false, frozen: null, reads: [], off: null, lastRead: 0, lastNow: 0 };
  const params = new URLSearchParams(location.search);
  const now = () => {
    const n = performance.now();
    if (st.frozen != null) return st.frozen;
    if (!st.playing || st.stalled) return st.pos;
    if (!st.ready) return st.pos + (n - st.at) * st.rate;
    if (n > st.lastRead) {
      st.lastRead = n;
      const t = st.ctrl.getCurrentTime && st.ctrl.getCurrentTime();
      if (typeof t === 'number') st.reads.push([n, t * 1000 - n * st.rate]);
      while (st.reads.length > 1 && n - st.reads[0][0] > 1500) st.reads.shift();
    }
    if (st.reads.length) {
      const target = Math.max(...st.reads.map(r => r[1]));
      if (st.off == null || Math.abs(target - st.off) > 250) st.off = target;
      else st.off += (target - st.off) * (1 - Math.exp(-(n - st.lastNow) / 250));
    } else if (st.off == null) st.off = st.pos - st.at * st.rate;
    st.lastNow = n;
    return n * st.rate + st.off;
  };
  const set = (playing, pos) => {
    const was = st.playing;
    st.playing = playing; st.pos = pos; st.at = performance.now();
    st.reads = []; st.off = pos - st.at * st.rate; st.stalled = false;
    if (was !== playing) onChange(playing);
  };
  const goLocal = () => {
    if (st.ready) return;
    st.local = true;
    onChange(st.playing, 'local');
  };
  if (params.has('demo') || params.has('at')) {
    goLocal();
    const from = +(params.get('demo') || params.get('at') || 0) * 1000;
    setTimeout(() => { set(true, from); if (params.has('at')) st.frozen = from; }, 50);
  } else {
    window.onYouTubeIframeAPIReady = () => {
      st.ctrl = new YT.Player(embedEl, {
        videoId, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: () => { st.ready = true; st.local = false; st.dur = st.ctrl.getDuration() * 1000; onChange(st.playing, 'ready'); },
          onStateChange: e => {
            const s = e.data, t = st.ctrl.getCurrentTime() * 1000;
            st.dur = st.ctrl.getDuration() * 1000 || st.dur;
            if (s === 1) clearTimeout(st.waiting);
            if (s === 3 && st.playing) { st.pos = t; st.stalled = true; }   // buffering: hold still
            if (s === 0 || s === 1 || s === 2) set(s === 1, t);
          },
          onPlaybackRateChange: e => { st.rate = e.data || 1; set(st.playing, st.ctrl.getCurrentTime() * 1000); },
          onError: () => { st.ready = false; goLocal(); }
        }
      });
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = goLocal;
    document.body.appendChild(s);
    setTimeout(goLocal, 8000);
  }
  return {
    st, now,
    toggle() {
      if (st.ready) {
        if (st.playing) { st.ctrl.pauseVideo(); return; }
        st.ctrl.playVideo();
        clearTimeout(st.waiting);
        // Some phones block play from outside the player. Point at it.
        st.waiting = setTimeout(() => { if (!st.playing) onChange(false, 'blocked'); }, 2500);
      } else {
        st.local = true;
        st.frozen = null;
        set(!st.playing, now());
      }
    }
  };
}

// Greeting and sign-off from the address: ?to=Sam&from=Jo
function personalise() {
  const p = new URLSearchParams(location.search);
  const to = (p.get('to') || '').trim().slice(0, 40);
  const from = (p.get('from') || '').trim().slice(0, 60);
  if (to) document.getElementById('to').textContent = ', ' + to;
  if (from) {
    const f = document.getElementById('from');
    f.textContent = 'Love from ' + from;
    f.hidden = false;
  }
}

// Full-screen stage. The scene's safe area (the part that must always show) fits the
// screen, and the svg's viewBox grows to fill the rest, so the scene runs to every edge.
// On a wide screen the title and hint sit in the band beside the safe area; otherwise
// they get their own space above and below it. onFit gets the view, in scene units.
function fullStage({ stage, svg, safe = [0, 0, 400, 470], onFit }) {
  const top = stage.querySelector('.top'), bottom = stage.querySelector('.bottom');
  const fit = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    const [sx, sy, sw, sh] = typeof safe === 'function' ? safe(W, H) : safe;
    const band = (W - H * sw / sh) / 2;                   // px beside the safe area at full height
    const wide = band >= Math.max(220, Math.min(340, W * .22));
    stage.classList.toggle('wide', wide);
    stage.style.setProperty('--band', Math.max(0, band) + 'px');
    const tH = wide ? 0 : top.offsetHeight, bH = wide ? 0 : bottom.offsetHeight;
    const k = Math.min(W / sw, (H - tH - bH) / sh);       // px per scene unit
    const vw = W / k, vh = H / k;
    const vx = sx - (W - sw * k) / 2 / k;
    const vy = sy - (tH + (H - tH - bH - sh * k) / 2) / k;
    svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
    if (onFit) onFit({ x: vx, y: vy, w: vw, h: vh, k });
  };
  new ResizeObserver(fit).observe(stage);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
  return fit;
}
// Put an HTML element's centre on a scene point, sized in scene units (or px if size < 0)
function pin(el, svg, x, y, size) {
  const m = svg.getScreenCTM();
  if (!m || !el.offsetParent) return;
  const r = el.offsetParent.getBoundingClientRect();
  el.style.left = (m.a * x + m.e - r.left) + 'px';
  el.style.top = (m.d * y + m.f - r.top) + 'px';
  if (size) el.style.width = el.style.height = (size > 0 ? size * m.a : -size) + 'px';
}
