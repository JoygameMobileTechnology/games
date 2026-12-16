// Short attacks and exponentially decaying partials leave space for overlapping catches.
const sound = (() => {
  let audio,
    bus,
    fx,
    song,
    hiss,
    nextNote = 0,
    n = 0;
  const notes = [
    62, 69, 74, 78, 76, 69, 66, 69, 59, 66, 71, 74, 73, 69, 64, 61, 55, 62, 67, 71, 74, 71, 67, 62, 57,
    64, 69, 73, 76, 69, 64, 61,
  ];
  const tunes = {
    tap: [530, 710],
    confirm: [570, 855, 1140],
    error: [230, 155],
    slide: [380, 540, 750],
    open: [523, 660, 784],
    lift: [490, 740],
    miss: [275],
    drop: [335, 278],
    seal: [790, 990, 1185, 1580],
    warn: [392, 330, 392],
    clear: [523, 784, 1046],
    letters: [987, 1175, 1318],
    win: [523, 659, 784, 1046, 1318, 1568, 2093],
    lost: [494, 440, 370, 294, 247],
    coin: [1250, 1660],
    unlock: [587, 740, 880, 1175],
  };
  function wake() {
    if (!window.AudioContext) return;
    if (!audio) {
      audio = new AudioContext();
      bus = audio.createGain();
      bus.gain.value = 0.45;
      fx = audio.createGain();
      song = audio.createGain();
      fx.connect(bus);
      song.connect(bus);
      let limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      bus.connect(limiter);
      limiter.connect(audio.destination);
      hiss = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.11), audio.sampleRate);
      const wave = hiss.getChannelData(0);
      for (let i = 0; i < wave.length; i++)
        wave[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / wave.length);
      levels();
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }
  function levels() {
    if (!audio) return;
    for (const [node, value] of [
      [bus, profile.muted || document.hidden ? 0 : 0.45],
      [fx, profile.sound ? 1 : 0],
      [song, profile.music ? 1 : 0],
    ]) {
      const t = audio.currentTime;
      node.gain.cancelScheduledValues(t);
      node.gain.setValueAtTime(node.gain.value, t);
      node.gain.linearRampToValueAtTime(value, t + 0.015);
    }
  }
  function mute() {
    profile.muted = !profile.muted;
    levels();
    commit();
  }
  function air() {
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      g = audio.createGain();
    noise.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = 1250;
    g.gain.value = 0.085;
    noise.connect(filter);
    filter.connect(g);
    g.connect(fx);
    noise.start();
  }
  document.addEventListener('visibilitychange', levels);
  function tone(f, d, t, v, w = 'sine', bend = 1, destination = fx) {
    let o = audio.createOscillator(),
      g = audio.createGain();
    o.type = w;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * bend, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(destination);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  function play(k, i = 0) {
    if (!audio || profile.muted || !profile.sound || testing || document.hidden) return;
    if (k === 'slide') {
      air();
      return;
    }
    if (k === 'seal') tone(165, 0.107, audio.currentTime, 0.22, 'sine', 0.6);
    let large = ['lost', 'win', 'seal', 'unlock'].includes(k),
      p = 0.977 + Math.random() * 0.046;
    let seq = k === 'land' ? [622 * 2 ** (i / 12), 932 * 2 ** (i / 12)] : tunes[k] || tunes.tap;
    seq.forEach((f, j) => {
      let t = audio.currentTime + j * (large ? 0.096 : 0.028);
      const len =
        {
          tap: 0.045,
          confirm: 0.105,
          land: 0.078,
          lift: 0.088,
          error: 0.103,
          drop: 0.102,
          coin: 0.09,
        }[k] || 0.165;
      tone(
        p * f,
        large ? 0.42 : len,
        t,
        k === 'coin' ? 0.08 : 0.17 / Math.sqrt(Math.max(1, game?.flights.length || 0)),
        'sine',
        k === 'lift' ? 1.44 : k === 'error' ? 0.7 : 1,
      );
      tone(p * f * 2.004, 0.11, t, 0.028, 'triangle');
    });
  }
  function music() {
    if (
      !audio ||
      profile.muted ||
      !profile.music ||
      document.hidden ||
      testing ||
      audio.currentTime < nextNote
    )
      return;
    let f = 440 * 2 ** ((notes[n] - 69) / 12),
      t = audio.currentTime + 0.01;
    tone(f, 1.1, t, 0.042, 'sine', 1, song);
    tone(f * 2, 0.45, t, 0.012, 'sine', 1, song);
    if (n % 4 === 0) tone(f / 2, 1.45, t, 0.047, 'triangle', 1, song);
    nextNote = t + 0.385;
    n = (n + 1) % notes.length;
  }
  return { wake, play, music, mute, levels };
})();
