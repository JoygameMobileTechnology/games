let audio,
  notes,
  foley,
  beat = 0;
const sounds = {
  tap: [640],
  confirm: [523, 784],
  locked: [216, 161],
  slide: [444, 512],
  spawn: [178],
  attack: [376],
  hit: [149],
  death: [340, 230, 122],
  cast: [494, 740],
  glaze: [659, 988, 1318],
  coin: [1046, 1320],
  reveal: [523, 659, 784, 988, 1046],
  victory: [392, 523, 659, 1046],
  rewind: [330, 294, 220, 164],
};
function wake() {
  if (!audio) {
    audio = new AudioContext();
    let limiter = audio.createDynamicsCompressor();
    limiter.connect(audio.destination);
    notes = audio.createGain();
    foley = audio.createGain();
    notes.connect(limiter);
    foley.connect(limiter);
    setInterval(() => {
      if (!s || document.hidden || paused || silent) return;
      let k = beat++ % 32,
        hz = [294, 370, 440, 554, 659, 740, 880][
          [
            0, 2, 4, 2, 3, 1, 2, 1, 0, 1, 2, 4, 5, 3, 4, 2, 1, 3, 5, 6, 4, 2, 1,
            3, 2, 1, 0, 2, 1, 3, 2, 1,
          ][k]
        ];
      if (k % 4 === 0) tone(hz / 4, 0.045, 1.1, 0, notes);
      if (k % 8 !== 7) tone(hz, 0.024, 0.52, 0, notes);
    }, 370);
  }
  audio.resume();
  volume();
}
function volume() {
  if (audio) {
    notes.gain.setTargetAtTime(+s.options[0], audio.currentTime, 0.015);
    foley.gain.setTargetAtTime(+s.options[1], audio.currentTime, 0.015);
  }
}
function tone(freq, vol, len, delay, bus, fall = 1) {
  if (voices >= 24) return;
  let t = audio.currentTime + delay,
    o = audio.createOscillator(),
    g = audio.createGain();
  o.type = fall === 1 ? "sine" : "triangle";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(freq * fall, t + len * 0.85);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(bus);
  voices++;
  o.onended = () => voices--;
  o.start(t);
  o.stop(t + len + 0.02);
}
function snd(k) {
  if (!audio || silent || !s.options[1]) return;
  if (k === "rewind") {
    noise(1980, 0.41, 0.09);
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.16;
      tone(1397 - i * 101, 0.027, 0.145, delay, foley, 0.84);
      tone(2440 - i * 143, 0.013, 0.09, delay + 0.075, foley, 0.72);
    }
  }
  if (k === "air") {
    noise(1550, 0.45, 0.23);
    tone(124, 0.07, 0.31, 0, foley, 0.44);
    return;
  }
  if (k === "foot") {
    noise(520, 0.075, 0.105);
    tone(92, 0.023, 0.07, 0, foley, 0.58);
    return;
  }
  if (k === "attack" || k === "slide")
    noise(2170, k === "attack" ? 0.07 : 0.14, 0.05);
  if (k === "spellHit") {
    noise(980, 0.25, 0.2);
    tone(158, 0.08, 0.35, 0, foley, 0.38);
    tone(1210, 0.026, 0.35, 0.04, foley);
    return;
  }
  if (k === "hit") {
    noise(3800, 0.045, 0.07);
    tone(1190 + Math.random() * 90, 0.02, 0.17, 0, foley);
  }
  let soft = ["hit", "attack", "spawn", "death"].includes(k);
  sounds[k]?.forEach((f, i) => {
    let hz = f * (0.97 + Math.random() * 0.06);
    tone(
      hz,
      soft ? 0.038 : 0.092,
      soft ? 0.13 : k === "tap" ? 0.085 : 0.46,
      i * 0.088,
      foley,
      soft ? (k === "spawn" ? 1.7 : 0.36) : 1,
    );
    tone(hz * 2.01, 0.012, 0.18, i * 0.088, foley);
  });
}
// Filtered air and short grain layers share the effects mute bus.
let grain,
  voices = 0;
function noise(hz, length, level) {
  if (voices >= 22) return;
  if (!grain) {
    grain = audio.createBuffer(1, audio.sampleRate * 0.5, audio.sampleRate);
    const d = grain.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    env = audio.createGain(),
    t = audio.currentTime;
  source.buffer = grain;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(hz * (0.95 + 0.1 * Math.random()), t);
  filter.frequency.exponentialRampToValueAtTime(hz * 0.4, t + length);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(level, t + length * 0.15);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(env).connect(foley);
  voices++;
  source.onended = () => voices--;
  source.start();
  source.stop(t + length);
}
