let ac,
  bus,
  times = {},
  bar = 0
function unlockAudio() {
  if (!window.AudioContext) return
  if (!ac) {
    ac = new AudioContext()
    bus = ac.createGain()
    bus.connect(ac.destination)
    mute()
  }
  if (ac.state === 'suspended') ac.resume()
}
function mute() {
  if (bus) bus.gain.setTargetAtTime(P.sound ? 0.54 : 0, ac.currentTime, 0.012)
}
function tone(f, to, d, g = 0.1, type = 'sine', delay = 0, channel = bus) {
  if (!ac) return
  let o = ac.createOscillator(),
    a = ac.createGain(),
    t = ac.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(to, t + d)
  a.gain.setValueAtTime(0.00001, t)
  a.gain.exponentialRampToValueAtTime(g, t + 0.009)
  a.gain.exponentialRampToValueAtTime(0.00001, t + d)
  o.connect(a)
  a.connect(channel)
  o.start(t)
  o.stop(t + d + 0.01)
}
const cues = {
  tap: [600, 330, 0.105],
  tab: [265, 700, 0.215],
  hop: [320, 840, 0.23],
  launch: [790, 1380, 0.08, 0.032],
  land: [465, 182, 0.115, 0.082],
  reveal: [770, 1210, 0.165, 0.045],
  spark: [940, 1976, 0.31, 0.055],
  thaw: [2637, 1120, 0.23, 0.062],
  error: [205, 92, 0.26, 0.16, 'triangle'],
  burst: [680, 1800, 0.24],
  coin: [1530, 1610, 0.2],
  start: [460, 780, 0.3],
}

function snd(k) {
  if (!ac || !P.sound) return
  let t = ac.currentTime,
    space = { entry: 0.15, pull: 0.1, launch: 0.067, coin: 0.05 }[k] || 0.026
  if (t - (times[k] ?? -1) < space) return
  if (k === 'launch' && t - (times[k] ?? -1) > 0.6) tone(275, 1090, 0.32, 0.068, 'triangle')
  // Let a few lids ring out over the shorter fastening sounds.
  if (k === 'pull') {
    tone(490 + 40 * Math.random(), 184, 0.085, 0.061, 'triangle')
    if (t - (times.chime ?? -1) > 0.48) {
      const f = [1318.5, 1568, 1760, 1174.7][chimeIndex++ % 4]
      bell(f, 0.026, 0.045)
      tone(f * 0.5, f, 0.165, 0.021, 'sine', 0.025)
      times.chime = t
    }
    times[k] = t
    return
  }
  times[k] = t
  if (k === 'delivered') {
    tone(324, 156, 0.14, 0.12, 'triangle')
    bell(1046.5, 0.094, 0.025)
    bell(1568, 0.068, 0.102)
    return
  }
  if (k === 'entry') {
    const notes = [784, 988, 1175, 988, 880, 784, 659, 784]
    const f = notes[noteIndex++ % notes.length] * (0.996 + 0.008 * Math.random())
    tone(436, 760, 0.115, 0.049)
    bell(f, 0.048, 0.015)
    return
  }
  if (k === 'hop' || k === 'win' || k === 'bonus') bell(k === 'hop' ? 1175 : 1568, 0.043, 0.09)

  if (cues[k]) {
    let [f, g, ...a] = cues[k]
    tone(f * (0.95 + Math.random() * 0.1), g, ...a)
  } else
    (
      ({
        win: [523, 659, 784, 1047, 1319, 1568],
        lose: [440, 370, 293, 196],
        bonus: [520, 780, 1040],
        ok: [659, 880],
      })[k] || []
    ).forEach((n, i) => tone(n, n * 0.99, 0.52, 0.105, 'triangle', i * 0.105 + (k === 'win' ? 0.31 : 0)))
}
function melody() {
  if (ac && P.music && page === 'home' && !modal && !document.hidden) {
    let f = [523, 659, 784, 0, 880, 784, 659, 587, 494, 587, 698, 0, 784, 659, 587, 0][bar++ % 16]
    if (f) {
      bell(f, 0.012, 0, ac.destination)
      tone(f / 2, f / 2, 0.78, 0.015, 'sine', 0, ac.destination)
    }
  }
}
setInterval(melody, 415)
// Soft celesta. The higher partials decay before the body of the note.
function bell(f, volume, delay = 0, channel = bus) {
  tone(f * 1.004, f, 0.46, volume, 'sine', delay, channel)
  tone(f * 2.01, f * 2, 0.23, volume * 0.21, 'sine', delay, channel)
  tone(f * 3.91, f * 3.88, 0.125, volume * 0.095, 'sine', delay, channel)
}
let noteIndex = 0,
  chimeIndex = 0
