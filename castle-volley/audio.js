'use strict';
const sound = (() => {
  let ctx,
    bus,
    bed,
    loop,
    chain = 0,
    last = {},
    notes = [],
    enabled = true,
    volume = 0,
    score = null;
  // Synthesize lazily with a precomputed sine table so boot never blocks parsing.
  function compose() {
    // A plucked melody over a soft alternating bass.
    const rate = 24000,
      len = 32 * rate,
      buffer = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: rate });
    const tableSize = 4096,
      tableMask = tableSize - 1,
      toTable = tableSize / (Math.PI * 2);
    const sinLut = new Float32Array(tableSize);
    for (let i = 0; i < tableSize; i++) sinLut[i] = Math.sin((i * Math.PI * 2) / tableSize);
    const fastSin = (x) => sinLut[(x * toTable) & tableMask];
    for (let side = 0; side < 2; side++) {
      let p = buffer.getChannelData(side);
      function note(start, hz, time, gain, decay) {
        const count = Math.ceil(rate * time);
        const invCount = 1 / (rate * time);
        const attack = Math.min(count, Math.ceil(rate / 60));
        const invAttack = 60 / rate;
        const dw = (hz * Math.PI * 2) / rate;
        const dw2 = dw * 2.01;
        const dw3 = dw * 1.002;
        const expStep = Math.exp(-decay * invCount);
        let idx = Math.floor(start * rate) % len;
        let w = 0,
          w2 = 0,
          w3 = 0,
          env = gain;
        for (let i = 0; i < count; i++) {
          const att = i < attack ? i * invAttack : 1;
          p[idx] +=
            env *
            att *
            (1 - i * invCount) *
            (fastSin(w + 0.21 * fastSin(w2)) + fastSin(w3) * 0.3);
          env *= expStep;
          w += dw;
          w2 += dw2;
          w3 += dw3;
          if (++idx === len) idx = 0;
        }
      }
      for (let i = 0; i < 8; i++) {
        let f = [146.83, 110, 130.81, 98][i % 4];
        note(4 * i, f + side * 0.4, 6, 0.043, 2);
        note(4 * i + 0.35, f * 1.5, 4, 0.025, 2.5);
        for (let j = 0; j < 4; j++) {
          note(4 * i + j + 0.51, f * (j % 2 ? 3 : 4), 0.38, 0.023, 3);
          note(4 * i + j, f * (j % 2 ? 1.5 : 1), 0.52, 0.047, 2);
        }
      }
      [0, 2, 3, 5, 7, 10, 12, 14, 16, 18, 19, 21, 23, 24, 26, 29].forEach((t, i) =>
        note(
          t + side * 0.06,
          [
            440, 587.33, 659.25, 392, 329.63, 293.66, 392, 440, 440, 587.33, 783.99, 659.25, 587.33, 440, 392,
            293.66,
          ][i],
          3,
          0.056,
          4,
        ),
      );
    }
    return buffer;
  }
  function unlock() {
    if (!window.AudioContext || !window.AudioBuffer) return;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    ctx = new AudioContext();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.connect(ctx.destination);
    bus = ctx.createGain();
    bus.connect(limiter);
    bed = ctx.createGain();
    bed.gain.value = 0;
    bed.connect(limiter);
    sync();
  }
  function sync() {
    if (!ctx) return;
    bed.gain.cancelScheduledValues(ctx.currentTime);
    enabled = book.data.sound;
    volume =
      book.data.music &&
      !document.hidden &&
      !suspended &&
      screenId !== 'pause' &&
      screenId !== 'confirm' &&
      screenId !== 'restock'
        ? 1
        : 0;
    if (volume > 0 && !loop) {
      score ||= compose();
      loop = ctx.createBufferSource();
      loop.buffer = score;
      loop.loop = true;
      loop.connect(bed);
      loop.start();
    }
    bus.gain.setTargetAtTime(enabled && !document.hidden && !suspended ? 1 : 0, ctx.currentTime, 0.012);
    bed.gain.setTargetAtTime(volume, ctx.currentTime, 0.09);
  }
  function stop() {
    if (!ctx) return;
    for (const n of notes) n.o.stop();
    notes = [];
    sync();
  }
  function play(id) {
    if (!ctx || !enabled || document.hidden || fast) return;
    let t = ctx.currentTime;
    if (t - last[id] < 0.032) return;
    if (id === 'crack') chain = t - last[id] < 0.45 ? Math.min(5, chain + 1) : 0;
    last[id] = t;
    function hit(freq, end, duration, amp, delay = 0, timbre = 'sine') {
      notes = notes.filter((n) => n.end > t);
      if (notes.length >= 8) {
        let n = notes.shift();
        n.g.gain.setTargetAtTime(0, t, 0.005);
        n.o.stop(t + 0.019);
      }
      let o = ctx.createOscillator(),
        g = ctx.createGain(),
        s = t + delay;
      o.type = timbre;
      o.frequency.setValueAtTime(freq, s);
      o.frequency.exponentialRampToValueAtTime(end, s + duration * 0.7);
      g.gain.setValueAtTime(0.00001, s);
      g.gain.exponentialRampToValueAtTime(amp, s + 0.006);
      g.gain.exponentialRampToValueAtTime(0.00001, s + duration);
      o.connect(g);
      g.connect(bus);
      o.start(s);
      o.stop(s + duration + 0.02);
      notes.push({ o, g, end: s + duration });
    }
    let f = 1 + Math.random() * 0.045;
    switch (id) {
      case 'crack':
      case 'chip':
        f *= id === 'chip' ? 405 : 640 * 2 ** ([0, 2, 4, 7, 9, 12][chain] / 12);
        hit(f, f * 0.985, 0.31, 0.11);
        hit(f * 2.74, f * 2.66, 0.117, 0.034);
        hit(230, 70, 0.088, 0.077);
        break;
      case 'launch':
        hit(295, 60, 0.26, 0.19, 0, 'triangle');
        hit(820, 340, 0.155, 0.055);
        break;
      case 'pop':
        hit(580 * f, 1220, 0.076, 0.036);
        break;
      case 'bank':
        hit(370 * f, 183, 0.133, 0.082, 0, 'triangle');
        break;
      case 'wood':
        hit(194 * f, 82, 0.188, 0.13, 0, 'triangle');
        break;
      case 'drip':
        hit(761 * f, 221, 0.162, 0.043);
        break;
      case 'ring':
        [1, 2.03, 3.08].forEach((v, j) => hit(880 * v, 881 * v, 0.98, 0.115 / (j + 1)));
        break;
      case 'openChest':
        [523, 659, 784, 1047].forEach((a, i) => hit(a, a * 1.01, 0.38, 0.084, i * 0.052));
        hit(145, 65, 0.2, 0.12, 0, 'triangle');
        break;
      case 'jewel':
        hit(831 * f, 1254, 0.27, 0.072);
        hit(1318 * f, 1490, 0.18, 0.06, 0.052);
        break;
      case 'peel':
        hit(310 * f, 775, 0.23, 0.08, 0, 'triangle');
        hit(710, 1120, 0.21, 0.045, 0.09);
        break;
      case 'windup':
        hit(130, 365, 0.76, 0.1, 0, 'triangle');
        for (let i = 0; i < 4; i++) hit(190 + 38 * i, 110, 0.14, 0.07, 0.17 + 0.14 * i);
        break;
      case 'boom':
        hit(168 * f, 36, 0.46, 0.19, 0, 'triangle');
        hit(103, 40, 0.52, 0.2, 0.03);
        hit(620, 58, 0.25, 0.07, 0, 'sawtooth');
        break;
      case 'punch':
        hit(420 * f, 84, 0.19, 0.13, 0, 'triangle');
        for (let i = 0; i < 5; i++) hit(234 + i * 45, 102 + i * 34, 0.14, 0.08, 0.08 * i);
        break;
      case 'sweep':
        for (let i = 0; i < 6; i++)
          hit(440 * 2 ** (i / 4), 800 * 2 ** (i / 4), 0.22, 0.083, i * 0.082, 'triangle');
        break;
      case 'rush':
        for (let i = 0; i < 7; i++) hit(390 + i * 84, 1230, 0.42, 0.062, i * 0.061);
        break;
      case 'win':
      case 'failed':
        bed.gain.setTargetAtTime(0.15, t, 0.04);
        bed.gain.setTargetAtTime(volume, t + 1.1, 0.4);
        (id === 'win' ? [392, 494, 587, 784, 988, 1175] : [440, 392, 330, 220]).forEach((v, i) =>
          hit(v, v, 0.95, 0.13, i * 0.117, 'triangle'),
        );
        break;
      case 'warning':
        hit(740, 585, 0.25, 0.12);
        hit(585, 435, 0.34, 0.11, 0.18);
        break;
      case 'error':
        hit(244, 150, 0.21, 0.12);
        hit(206, 125, 0.21, 0.11, 0.09);
        break;
      case 'confirm':
        hit(587, 587, 0.25, 0.11);
        hit(880, 880, 0.42, 0.09, 0.07);
        break;
      case 'arrival':
      case 'stocked': {
        const note = id === 'arrival' ? 659 : 988;
        hit(170, 80, 0.13, 0.08, 0, 'triangle');
        hit(note, note, 0.36, 0.095);
        hit(note * 1.5, note * 1.5, 0.32, 0.055, 0.06);
        break;
      }
      case 'reward':
        hit(1190 * f, 1430, 0.36, 0.076);
        break;
      case 'tap':
        hit(496 * f, 360, 0.123, 0.116);
        break;
      case 'slide':
        hit(375 * f, 845, 0.22, 0.064, 0, 'triangle');
        break;
      case 'wipe':
        hit(178, 565, 0.44, 0.07, 0, 'triangle');
    }
  }
  return { play, unlock, sync, stop };
})();
