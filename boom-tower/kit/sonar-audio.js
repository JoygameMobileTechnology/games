// Sonar Recreate Kit · Procedural WebAudio SFX & Sample Mixer
// Offline classic script — exposes window.SonarAudio (zero dependencies, file:// safe).
(function (global) {
  "use strict";

  function createAudio(opts) {
    const o = opts || {};
    const storageKey = o.storageKey || "sonar.audio.muted";
    const maxVoices = o.maxVoices || 14;
    let ctx = null;
    let master = null;
    let noiseBuf = null;
    let activeVoices = 0;
    let muted = false;
    const lastPlayed = Object.create(null);
    const samples = Object.create(null);

    try {
      muted = !!(global.localStorage && global.localStorage.getItem(storageKey) === "1");
    } catch {}

    function ensureCtx() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : (o.volume ?? 0.55);
      master.connect(ctx.destination);
      return ctx;
    }

    function getNoise() {
      const c = ensureCtx();
      if (!c) return null;
      if (noiseBuf) return noiseBuf;
      const len = Math.floor(c.sampleRate * 0.4);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      return noiseBuf;
    }

    function canPlay(name, minGapMs) {
      if (muted || activeVoices >= maxVoices) return false;
      const now = performance.now();
      const gap = minGapMs ?? 28;
      if (lastPlayed[name] && now - lastPlayed[name] < gap) return false;
      lastPlayed[name] = now;
      return true;
    }

    function tone(freq, endFreq, dur, type, gainVal, delay) {
      const c = ensureCtx();
      if (!c || !master) return;
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(Math.max(30, freq), t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal || 0.18, t0 + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      activeVoices++;
      osc.onended = () => {
        activeVoices = Math.max(0, activeVoices - 1);
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, cutoff, gainVal, delay) {
      const c = ensureCtx();
      const buf = getNoise();
      if (!c || !buf || !master) return;
      const t0 = c.currentTime + (delay || 0);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(cutoff || 1200, t0);
      filter.Q.value = 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(gainVal || 0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      activeVoices++;
      src.onended = () => {
        activeVoices = Math.max(0, activeVoices - 1);
      };
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    const jitter = (amount) => 1 + (Math.random() - 0.5) * (amount || 0.08);

    const presets = {
      tap: (p) => tone(520 * p, 680 * p, 0.045, "triangle", 0.14),
      confirm: (p) => {
        tone(520 * p, 660 * p, 0.06, "triangle", 0.16, 0);
        tone(780 * p, 980 * p, 0.09, "triangle", 0.16, 0.05);
      },
      locked: (p) => {
        tone(190 * p, 145 * p, 0.08, "sawtooth", 0.12, 0);
        tone(150 * p, 115 * p, 0.1, "sawtooth", 0.11, 0.075);
      },
      tab: (p) => {
        noise(0.06, 1600 * p, 0.07);
        tone(340 * p, 480 * p, 0.06, "sine", 0.1);
      },
      pop: (p) => tone(360 * p, 720 * p, 0.07, "sine", 0.16),
      spawn: (p) => {
        tone(280 * p, 560 * p, 0.11, "triangle", 0.15);
        noise(0.05, 1900, 0.05, 0.02);
      },
      whoosh: (p) => noise(0.14, 900 * p, 0.13),
      attack: (p) => {
        tone(420 * p, 170 * p, 0.09, "sawtooth", 0.13);
        noise(0.06, 2200 * p, 0.08);
      },
      hit: (p) => {
        tone(220 * p, 95 * p, 0.08, "square", 0.14);
        noise(0.055, 1400 * p, 0.12);
      },
      crit: (p) => {
        tone(310 * p, 120 * p, 0.12, "sawtooth", 0.18);
        tone(880 * p, 1320 * p, 0.11, "triangle", 0.14, 0.02);
        noise(0.09, 2400 * p, 0.14);
      },
      merge: (p) => {
        tone(440 * p, 554 * p, 0.08, "triangle", 0.15, 0);
        tone(659 * p, 880 * p, 0.14, "triangle", 0.17, 0.06);
      },
      coin: (p) => {
        tone(1046 * p, 1318 * p, 0.06, "sine", 0.13, 0);
        tone(1568 * p, 1760 * p, 0.09, "sine", 0.12, 0.045);
      },
      chest: (p) => {
        [523, 659, 784, 1046].forEach((f, i) => tone(f * p, f * 1.03 * p, 0.14, "triangle", 0.16, i * 0.065));
      },
      victory: (p) => {
        [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f * p, f * p, i === 4 ? 0.34 : 0.12, "triangle", 0.17, i * 0.08));
      },
      defeat: (p) => {
        [392, 349, 311, 261].forEach((f, i) => tone(f * p, f * 0.94 * p, i === 3 ? 0.32 : 0.14, "sawtooth", 0.12, i * 0.1));
      },
    };

    async function loadSample(name, dataUriOrBase64) {
      const c = ensureCtx();
      if (!c) return false;
      try {
        const b64 = dataUriOrBase64.includes(",") ? dataUriOrBase64.split(",")[1] : dataUriOrBase64;
        const bin = global.atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        samples[name] = await c.decodeAudioData(bytes.buffer.slice(0));
        return true;
      } catch {
        return false;
      }
    }

    function play(name, opts2) {
      const opt = opts2 || {};
      if (!canPlay(name, opt.minGapMs)) return false;
      const pitch = (opt.pitch || 1) * jitter(opt.jitter ?? 0.08);
      if (samples[name]) {
        const c = ensureCtx();
        if (!c || !master) return false;
        const src = c.createBufferSource();
        src.buffer = samples[name];
        src.playbackRate.value = pitch;
        const g = c.createGain();
        g.gain.value = opt.volume ?? 0.85;
        src.connect(g);
        g.connect(master);
        activeVoices++;
        src.onended = () => {
          activeVoices = Math.max(0, activeVoices - 1);
        };
        src.start();
        return true;
      }
      const fn = presets[name];
      if (!fn) return false;
      fn(pitch);
      return true;
    }

    function unlock() {
      ensureCtx();
    }

    if (global.addEventListener) {
      const once = () => unlock();
      global.addEventListener("pointerdown", once, { once: true, passive: true });
      global.addEventListener("keydown", once, { once: true, passive: true });
    }

    return {
      unlock,
      play,
      tone,
      noise,
      loadSample,
      isMuted: () => muted,
      setMuted(v) {
        muted = !!v;
        if (master && ctx) master.gain.setValueAtTime(muted ? 0 : (o.volume ?? 0.55), ctx.currentTime);
        try {
          if (global.localStorage) global.localStorage.setItem(storageKey, muted ? "1" : "0");
        } catch {}
        return muted;
      },
      toggleMute() {
        return this.setMuted(!muted);
      },
      presets: Object.keys(presets),
    };
  }

  global.SonarAudio = {
    version: "1.0.0",
    createAudio,
  };
})(typeof window !== "undefined" ? window : globalThis);
