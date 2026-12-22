// Procedural Web Audio: SFX through the kit synth, plus a small court tune. The reference recordings carry no sound, so all of this is authored.
(function (G) {
  "use strict";
  const A = G.SonarAudio.createAudio({ storageKey: "rb.bounce.kitmute", volume: 0.5, maxVoices: 16 }), S = G.RB_Save, last = {}; let chain = 0, chainAt = 0, quiet = false, awake = false; // awake: browsers allow sound only after the first touch
  const on = (k, gap) => { if (!awake || quiet || !S.set.sound || document.hidden) return false; const t = performance.now(); if (t - (last[k] || -1e9) < gap) return false; last[k] = t; return true; };
  const v = (x) => 1 + (Math.random() - 0.5) * x;
  const F = {
    tap: () => A.tone(660 * v(0.04), 760, 0.05, "sine", 0.16), confirm: () => { A.tone(660, 660, 0.07, "triangle", 0.15); A.tone(990, 990, 0.11, "triangle", 0.15, 0.06); },
    locked: () => { A.tone(180, 150, 0.08, "square", 0.05); A.tone(170, 140, 0.09, "square", 0.05, 0.1); }, tab: () => { A.noise(0.12, 1500, 0.09); A.tone(330, 480, 0.09, "sine", 0.07); },
    open: () => { A.tone(300, 520, 0.12, "sine", 0.12); A.noise(0.06, 2200, 0.03); }, close: () => A.tone(480, 280, 0.1, "sine", 0.1),
    ring: (i) => A.tone(330 * Math.pow(1.122, i || 0), 440 * Math.pow(1.122, i || 0), 0.09, "sine", 0.12), aim: () => A.tone(1300, 1250, 0.018, "sine", 0.035),
    fire: (i) => { const g = i ? 0.10 : 0.2; A.tone(170 * v(0.06), 60, 0.1, "sine", g * 1.5); A.noise(0.08, 700 * v(0.1), g * 0.8); },
    hit: () => { const t = performance.now(); chain = t - chainAt < 500 ? Math.min(14, chain + 1) : 0; chainAt = t; const f = 520 * Math.pow(1.035, chain) * v(0.06); A.tone(f, f * 0.8, 0.045, "triangle", 0.13); },
    wall: () => A.tone(240 * v(0.08), 190, 0.04, "sine", 0.06), break: () => { A.noise(0.12, 1700 * v(0.2), 0.16); A.tone(420 * v(0.1), 820, 0.09, "triangle", 0.13); },
    metal: () => { A.tone(620 * v(0.05), 560, 0.14, "triangle", 0.09); A.tone(1480, 1400, 0.09, "sine", 0.035); }, wood: () => { A.noise(0.1, 620, 0.16); A.tone(190, 120, 0.09, "triangle", 0.16); },
    sink: () => { A.noise(0.16, 460, 0.1); A.tone(200, 90, 0.16, "sine", 0.07); }, chest: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, f, 0.14, "triangle", 0.1, i * 0.045)); A.noise(0.25, 1100, 0.14, 0.12); },
    big: () => { A.tone(130, 45, 0.4, "sine", 0.35); A.noise(0.35, 420, 0.3); A.noise(0.18, 2200, 0.1, 0.03); }, drill: () => { A.tone(120, 330, 0.9, "sawtooth", 0.05); A.noise(0.8, 900, 0.07); }, whoosh: () => A.noise(0.25, 900, 0.12),
    glove: () => { A.tone(160, 70, 0.16, "sine", 0.3); A.noise(0.1, 900, 0.16); }, unlimited: () => [440, 554, 659, 880, 1109].forEach((f, i) => A.tone(f, f * 1.02, 0.16, "sine", 0.09, i * 0.05)), tick: () => A.tone(1050, 1000, 0.05, "square", 0.04),
    unlock: () => [523, 659, 988].forEach((f, i) => A.tone(f, f, 0.2, "triangle", 0.14, i * 0.1)), coin: (i) => A.tone(1180 * Math.pow(1.05, i || 0), 1500, 0.07, "sine", 0.1), letter: (i) => A.tone(520 * Math.pow(1.059, (i || 0) * 2), 640 * Math.pow(1.059, (i || 0) * 2), 0.09, "triangle", 0.11),
    low: () => { A.tone(392, 392, 0.12, "triangle", 0.14); A.tone(330, 330, 0.18, "triangle", 0.14, 0.13); }, firework: () => { A.tone(500, 1400, 0.25, "sine", 0.03); A.noise(0.3, 1400, 0.05, 0.25); },
    victory: () => { [[523, 0], [523, 0.12], [523, 0.24], [698, 0.36], [659, 0.56], [698, 0.7], [1047, 0.84]].forEach(([f, d]) => { A.tone(f, f, 0.24, "triangle", 0.14, d); A.tone(f / 2, f / 2, 0.24, "sine", 0.09, d); }); }, defeat: () => [440, 392, 349, 262].forEach((f, i) => A.tone(f, f * 0.98, 0.3, "triangle", 0.12, i * 0.17)),
  };
  const GAP = { hit: 35, break: 40, wall: 60, fire: 30, sink: 60, metal: 60, coin: 25, aim: 40 };
  const X = { play(k, a) { if (F[k] && on(k, GAP[k] || 20)) F[k](a); }, quiet(b) { quiet = b; }, vibrate(ms) { if (!quiet && S.set.vibrate && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) { const t = performance.now(); if (t - (last.vib || 0) > 45) { last.vib = t; navigator.vibrate(ms || 20); } } } };
  // music: 16-bar pluck tune, scheduled ahead on its own bus
  let ctx = null, bus = null, step = 0, next = 0; const MEL = [72, 0, 76, 79, 0, 76, 74, 0, 77, 0, 81, 79, 77, 0, 76, 74, 72, 0, 76, 79, 0, 84, 83, 0, 81, 79, 77, 0, 76, 74, 72, 0], BASS = [48, 55, 53, 55, 48, 57, 53, 55];
  function note(m, t, d, g, type) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(bus); o.start(t); o.stop(t + d + 0.03); }
  X.unlock = () => { awake = true; if (!ctx) { const C = G.AudioContext || G.webkitAudioContext; if (!C) return; ctx = new C(); bus = ctx.createGain(); bus.gain.value = 0; bus.connect(ctx.destination); next = ctx.currentTime + 0.1; } if (ctx.state === "suspended") ctx.resume(); X.music(); };
  X.music = () => { if (bus) bus.gain.setTargetAtTime(S.set.music && !quiet && !document.hidden ? 0.16 : 0, ctx.currentTime, 0.08); };
  setInterval(() => { if (!ctx || !S.set.music || document.hidden) { if (ctx) next = Math.max(next, ctx.currentTime + 0.05); return; } while (next < ctx.currentTime + 0.35) { const i = step % 32, m = MEL[i]; if (m) note(m, next, 0.42, 0.28, "triangle"); if (i % 4 === 0) { const b = BASS[i / 4]; note(b, next, 0.7, 0.32, "sine"); note(b + 12, next + 0.24, 0.3, 0.1, "triangle"); note(b + 16, next + 0.24, 0.3, 0.08, "triangle"); } next += 0.24; step++; } }, 120);
  document.addEventListener("visibilitychange", X.music);
  G.RB_Audio = X;
})(window);
