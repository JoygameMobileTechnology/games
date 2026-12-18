let ac,
  lastSound = {},
  beat = 0
let musicBus,
  effectBus,
  voices = 0
function wake() {
  if (!ac && window.AudioContext) {
    ac = new AudioContext()
    const limiter = ac.createDynamicsCompressor()
    limiter.threshold.value = -13
    limiter.connect(ac.destination)
    musicBus = ac.createGain()
    effectBus = ac.createGain()
    musicBus.connect(limiter)
    effectBus.connect(limiter)
    syncMix()
  }
  ac?.resume()
}
function syncMix() {
  if (!ac) return
  for (let [bus, on, level] of [
    [musicBus, p.music, p.musicVol],
    [effectBus, p.sound, p.soundVol],
  ]) {
    bus.gain.setTargetAtTime(on ? (level ?? 80) / 100 : 0, ac.currentTime, 0.012)
  }
}
function tone(hz, end, vol, dur, at = 0, type = 'sine', bus = effectBus) {
  if (voices >= 32) return
  voices++
  let o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + at
  o.onended = () => voices--
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + dur + 0.01)
}
function sfx(k = 'tap') {
  if (fast || !p?.sound || !ac || ac.currentTime - lastSound[k] < 0.068) return
  lastSound[k] = ac.currentTime
  if (['tap', 'ok', 'deal', 'loot'].includes(k)) rustle(k)
  if (['tab', 'bow', 'draw'].includes(k)) rustle(k)
  if (k == 'error') tone(155, 64, 0.06, 0.15, 0.135, 'triangle')
  let seq = {
    upgrade: [659, 988, 1318],
    rise: [660, 880],
    win: [392, 523, 659, 784, 1046, 784, 1046],
    loss: [392, 369, 294, 220],
    loot: [523, 784, 988, 1318],
    deal: [500, 625, 750],
    ok: [660, 988],
    wave: [330, 494],
  }[k]
  if (seq)
    seq.forEach((n, i) =>
      tone(
        n * 0.98,
        n,
        0.079,
        k == 'win' ? 0.88 : 0.39,
        i * (k == 'win' || k == 'loss' ? 0.17 : 0.082),
        'triangle',
      ),
    )
  else {
    let [a, b, v, d] = {
      fall: [480, 89, 0.028, 0.18],
      blink: [550, 1550, 0.03, 0.16],
      miss: [780, 520, 0.018, 0.1],
      break: [1500, 260, 0.04, 0.21],
      rage: [111, 58, 0.09, 0.45],
      latch: [390, 80, 0.11, 0.12],
      coin: [1080, 1400, 0.036, 0.17],
      spawn: [540, 810, 0.01, 0.12],
      beam: [231, 340, 0.018, 0.22],
      draw: [240, 560, 0.012, 0.115],
      blade: [790, 211, 0.033, 0.105],
      bow: [660, 900, 0.018, 0.115],
      scratch: [120, 43, 0.025, 0.13],
      tap: [800, 410, 0.07, 0.1],
      tab: [420, 710, 0.06, 0.11],
      error: [190, 81, 0.12, 0.32],
      down: [550, 99, 0.06, 0.47],
      cast: [440, 875, 0.016, 0.17],
      hit: [210, 57, 0.046, 0.102],
    }[k] || [620, 280, 0.05, 0.14]
    tone(a + Math.random() * 32, b, v, d, 0, 'triangle')
  }
}
setInterval(() => {
  if (!ac || !p.music || document.hidden || fast) return
  let j = beat++ % 16,
    track =
      tab == 'battle'
        ? [220, 0, 330, 294, 220, 0, 196, 247, 220, 0, 330, 392, 294, 247, 196, 0]
        : tab == 'shop'
          ? [349, 523, 440, 659, 0, 440, 523, 0, 392, 0, 494, 587, 392, 0, 349, 0]
          : [262, 330, 392, 0, 440, 392, 330, 294, 220, 262, 330, 0, 294, 0, 196, 0]
  let f = track[j] * (Math.floor(beat / 16) % 4 == 2 ? 1.125 : 1),
    v = r?.hand ? 0.009 : 0.022
  if (f) tone(f, f, v, 0.63, 0, 'triangle', musicBus)
  if (j % 4 == 0 && f) tone(f / 2, f / 2, 0.024, 1.27, 0, 'sine', musicBus)
  if (r && !r.hand && !r.done) tone(104, 45, 0.021, 0.21, 0, 'sine', musicBus)
}, 327)
function rustle(kind) {
  if (!ac || !p.sound || fast) return
  let duration =
    kind === 'draw'
      ? 0.155
      : kind == 'deal'
        ? 0.25
        : kind == 'loot'
          ? 0.4
          : kind == 'tap'
            ? 0.045
            : 0.13
  let noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate)
  let data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  let o = ac.createBufferSource(),
    g = ac.createGain(),
    filter = ac.createBiquadFilter(),
    t = ac.currentTime
  o.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(kind == 'draw' ? 670 : kind == 'deal' ? 1100 : 3100, t)
  filter.frequency.exponentialRampToValueAtTime(kind == 'draw' ? 3400 : 650, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(
    kind === 'draw' ? 0.115 : 0.045,
    t + (kind === 'draw' ? 0.087 : 0.012),
  )
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(filter).connect(g).connect(effectBus)
  o.start()
}

// One quiet attack accent per cluster. Repeated field ticks use the hit mix.
function spellSound(style) {
  if (!ac || !p.sound || ac.currentTime - lastSound.area < 0.14) return
  lastSound.area = ac.currentTime
  const notes = {
    roots: [186, 74],
    wind: [390, 785],
    ice: [1568, 1244],
    rain: [880, 244],
    drain: [295, 588],
    blood: [166, 298],
    blade: [1260, 475],
    sanctuary: [524, 784],
    stomp: [123, 48],
    smoke: [165, 80],
    disrupt: [696, 234],
  }
  const [from, to] =
    notes[style] ||
    (['fire', 'embers', 'flare', 'meteor', 'chainFire'].includes(style) ? [225, 56] : [391, 182])
  tone(from, to, 0.022, 0.21, 0, 'triangle')
  if (style === 'ice' || style === 'roots' || style === 'rain')
    tone(from * 1.48, to, 0.014, 0.13, 0.047)
}
