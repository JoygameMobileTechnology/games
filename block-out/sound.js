"use strict";
let audio,
  musicAt = 0,
  beat = 0;
function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
function note(f, len, vol, delay = 0, end = f, wave = "sine") {
  let t = audio.currentTime + delay,
    g = audio.createGain(),
    o = audio.createOscillator();
  o.type = wave;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(audio.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
function sfx(type = "tap", index = 0) {
  if (!audio || fast) return;
  if (save.options[2] && ["exit", "stop", "blast"].includes(type)) navigator.vibrate?.(12);
  if (!save.options[0]) return;
  let f = 0.975 + Math.random() * 0.05;
  if (sample(type, f)) return;
  let melody = {
    win: [523, 659, 784, 1047, 1319],
    lose: [392, 330, 247, 196],
    cash: [880, 1175, 1568],
    start: [330, 494],
    freeze: [988, 1318, 1760],
    spawn: [380, 560, 760],
    unlock: [720, 938, 1250],
    shatter: [1960, 1470, 2480],
    bad: [190, 140],
    alert: [660],
    blast: [165, 110],
    confirm: [523, 784],
  }[type];
  if (melody) return melody.forEach((n, i) => note(n, 0.34, 0.065, i * 0.09, n, "triangle"));
  if (type === "crack") return note(1650 * f, 0.084, 0.05, 0, 710, "triangle");
  if (type === "intake") {
    const pitch = f * 415 * 2 ** (index / 12);
    note(pitch, 0.14, 0.053, 0, pitch * 1.74);
    note(178, 0.08, 0.038, 0, 82, "triangle");
  } else if (type === "exit") {
    note(390, 0.22, 0.07, 0, 950);
    for (let i = 0; i < 8; i++) note(560 + Math.random() * 960, 0.08, 0.044, i * 0.026, 220, "triangle");
  } else if (type === "launch" || type === "slide")
    note(120, type === "slide" ? 0.19 : 0.55, 0.06, 0, type === "slide" ? 460 : 1400, "triangle");
  else note(({ pick: 590, stop: 180, seat: 320 }[type] || 750) * f, 0.105, 0.095, 0, 130, "triangle");
}
function music() {
  if (!audio || !save.options[1] || audio.currentTime < musicAt || document.hidden) return;
  musicAt = audio.currentTime + 0.38;
  const n = [
    0, 7, 12, 16, 14, 7, 4, 7, -3, 4, 12, 9, 7, 4, 0, 4, -5, 2, 7, 11, 9, 2, 7, 11, -7, 0, 5, 9, 7, 5, 2, 7,
  ][beat++ % 32];
  note(220 * 2 ** (n / 12), 0.59, 0.012);
  if (beat % 8 === 1) note(110 * 2 ** (n / 12), 1.25, 0.016);
}
const voices = new Map();
function sample(id, rate) {
  if (!samples[id]) return false;
  const voice = voices.get(id) || new Audio(samples[id]);
  voices.set(id, voice);
  if (!voice.paused && voice.currentTime < 0.08) return true;
  voice.currentTime = 0;
  voice.playbackRate = rate;
  voice.volume =
    { seat: 0.28, pick: 0.2, tap: 0.32, alert: 0.3, win: 0.36, freeze: 0.38, cash: 0.25 }[id] ?? 0.46;
  voice.play().catch(() => {});
  return true;
}
