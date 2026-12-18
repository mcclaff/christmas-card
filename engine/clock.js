/* Music clock for a real card. It follows the YouTube player, which plays the real song.
   It runs on its own (silent, for tests) with ?demo=SECONDS, or freezes with ?at=SECONDS.
   When the player cannot load in 8 s, onChange(playing, 'local') fires: the card then plays
   the stand-in beat from music.js. now() is in ms of the recording.
   The player reports its time in steps, and a report can be a little late but never early,
   so the clock keeps the newest reading of the last 1.5 s and glides to it. */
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
