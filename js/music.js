// Background music: chiptune with a square-wave melody, triangle bass and chords, shaker and
// snare, built with Web Audio and looped without a gap. The tunes live in js/tunes.js.
// parse() and buildEvents() are DOM-free and tested in tests/music.test.js.

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/**
 * ABC-style melody -> [{ m (MIDI) | null, len (eighths) }].
 * A–G from middle C, a–g an octave up, B is B flat, ^ sharp, _ flat, = natural,
 * a number is the length in eighths, "-" ties to the next note of the same pitch, z is a rest.
 */
export function parse(abc) {
  const out = [];
  for (const [, acc, l, d, tie] of abc.matchAll(/([\^=_]?)([A-Ga-gz])(\d*)(-?)/g)) {
    const len = Number(d || 1);
    let m = null;
    if (l !== 'z') {
      m = 60 + NOTE[l.toUpperCase()] + (l === l.toLowerCase() ? 12 : 0);
      if (l.toUpperCase() === 'B' && !acc) m -= 1;
      if (acc === '^') m += 1;
      if (acc === '_') m -= 1;
    }
    const prev = out[out.length - 1];
    if (prev && prev.tie && prev.m === m) {
      prev.len += len;
      prev.tie = Boolean(tie);
    } else out.push({ m, len, tie: Boolean(tie) });
  }
  return out;
}

/** Total length of a melody in eighths. */
export const melodyLength = (abc) => parse(abc).reduce((sum, n) => sum + n.len, 0);

/**
 * Timeline of one round: [{ at (eighths), kind, f?, d?, decay?, v? }], sorted by at, all within the loop.
 * kind is 'mel', 'bass', 'chord', 'shaker' or 'snare'.
 */
export function buildEvents(tune) {
  const e8 = tune.eighth;
  const ev = [];
  let t = 0;
  const line = tune.melody.map((part) => `${tune.pickup} ${part}`).join(' ');
  for (const n of parse(line)) {
    if (n.m != null) ev.push({ at: t, kind: 'mel', f: midiHz(n.m), d: n.len * e8 * 0.95, decay: Math.max(0.09, n.len * e8 * 0.7) });
    t += n.len;
  }
  const pickup = melodyLength(tune.pickup);
  tune.bars.forEach((c, k) => {
    const b0 = pickup + k * 8; // bars start after the pickup
    const [root, tri] = tune.chords[c];
    for (const [p, m] of [[0, root], [3, root + 7], [4, root], [6, root + 7]]) ev.push({ at: b0 + p, kind: 'bass', f: midiHz(m), d: e8 * 1.6 });
    for (const p of [1, 2.5, 5, 6.5]) for (const m of tri) ev.push({ at: b0 + p, kind: 'chord', f: midiHz(m), d: e8 * 0.8 });
    for (let p = 0; p < 8; p++) ev.push({ at: b0 + p, kind: 'shaker', v: p % 2 ? 1 : 0.5 });
    for (const p of [2, 6]) ev.push({ at: b0 + p, kind: 'snare' });
  });
  for (const e of ev) e.at %= tune.loop;
  return ev.sort((a, b) => a.at - b.at);
}

const VOLUME = { mel: 0.05, bass: 0.13, chord: 0.022 };

/**
 * Background music, off until turned on. start() must run after a click or key press the first
 * time (browser autoplay rules). Turning it off only fades it to silence, so it continues
 * where it was when turned on again.
 */
export function createMusic(tune, fanfareTune) {
  const events = buildEvents(tune);
  const e8 = tune.eighth;
  let ctx = null;
  let master = null;
  let noise = null;
  let timer = 0;
  let idx = 0;
  let loopStart = 0;
  let muted = true;

  function voice(e, t0, out = master) {
    if (e.kind === 'shaker' || e.kind === 'snare') {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const g = ctx.createGain();
      g.gain.value = 0;
      const len = e.kind === 'snare' ? 0.12 : 0.04;
      g.gain.setValueAtTime(e.kind === 'snare' ? 0.06 : 0.025 * e.v, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      src.connect(g).connect(out);
      src.start(t0, Math.random() * 0.5, len + 0.02);
      return;
    }
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    const decay = e.decay || (e.kind === 'bass' ? 0.18 : 0.06);
    o.type = e.kind === 'mel' ? 'square' : 'triangle';
    o.frequency.setValueAtTime(e.f, t0);
    g.gain.setValueAtTime(VOLUME[e.kind], t0);
    g.gain.setTargetAtTime(0.0001, t0, decay);
    g.gain.setTargetAtTime(0, t0 + e.d - 0.01, 0.005);
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + e.d + 0.05);
  }

  function pump() {
    const until = ctx.currentTime + 1.0;
    for (;;) {
      const e = events[idx];
      const t0 = loopStart + e.at * e8;
      if (t0 > until) break;
      // Skip notes we are too late for, and play nothing while muted (the loop keeps time).
      if (t0 >= ctx.currentTime - 0.02 && !muted) voice(e, t0);
      if (++idx >= events.length) {
        idx = 0;
        loopStart += tune.loop * e8;
      }
    }
  }

  function ensureContext() {
    if (!ctx) {
      const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  return {
    get muted() {
      return muted;
    },

    /** Starts the loop the first time; later calls only make sure the audio is running. */
    start() {
      if (!ensureContext() || timer) return;
      loopStart = ctx.currentTime + 0.1;
      pump();
      timer = setInterval(pump, 200);
    },

    /** Fades the music in or out smoothly. */
    setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, value ? 0.1 : 0.4);
    },

    /** Short jingle when a winner lands. Only plays when the music is on. */
    fanfare() {
      if (muted || !fanfareTune || !ensureContext()) return;
      let t = ctx.currentTime + 0.03;
      const out = ctx.createGain();
      out.gain.value = 1.4;
      out.connect(ctx.destination);
      for (const n of parse(fanfareTune.melody)) {
        const d = n.len * fanfareTune.eighth;
        if (n.m != null) voice({ kind: 'mel', f: midiHz(n.m), d: d * 0.95, decay: Math.max(0.09, d * 0.7) }, t, out);
        t += d;
      }
      setTimeout(() => out.disconnect(), (t - ctx.currentTime + 1) * 1000);
    },
  };
}
