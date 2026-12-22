const SFX = (() => {
  const samples = {}
  let ctx,
    bus,
    noise,
    last = 0,
    muted = localStorage.pofMuted === 'yes'
  function unlock() {
    if (!ctx && window.AudioContext) {
      ctx = new AudioContext()
      for (const [name, encoded] of Object.entries(clips)) {
        const a = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
        ctx
          .decodeAudioData(a.buffer)
          .then((sample) => (samples[name] = sample))
          .catch(() => {})
      }
      bus = ctx.createGain()
      bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      bus.gain.value = muted ? 0 : 0.48
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      let a = noise.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    }
    if (ctx?.state === 'suspended') ctx.resume()
  }
  function play(key, pitch = 1) {
    if (!ctx || muted) return
    let now = ctx.currentTime
    if (key === 'coin' && now - last < 0.06) return
    if (key === 'coin') last = now
    const vary = pitch * (0.976 + Math.random() * 0.048)
    let sample =
      samples[
        {
          tap: 'touch',
          roll: 'toss',
          hop: 'steps',
          upgrade: 'chime',
          win: 'finish',
          hit: 'impact',
        }[key]
      ]
    if (sample) {
      let v = ctx.createBufferSource()
      v.buffer = sample
      v.playbackRate.value = vary
      v.connect(bus)
      v.start()
    }
    function voice(start, end, dur, vol = 0.22, delay = 0, wave = 'sine') {
      let g = ctx.createGain(),
        t = now + delay,
        u
      if (wave === 'noise') {
        u = ctx.createBufferSource()
        u.buffer = noise
        let f = ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.frequency.value = start
        f.frequency.exponentialRampToValueAtTime(end, t + dur)
        u.connect(f).connect(g)
      } else {
        u = ctx.createOscillator()
        u.type = wave
        u.frequency.setValueAtTime(start * vary, t)
        u.frequency.exponentialRampToValueAtTime(end * vary, t + dur)
        u.connect(g)
      }
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      g.connect(bus)
      u.start(t)
      u.stop(t + dur)
    }
    const melody = (notes, d = 0.09) =>
      notes.forEach((f, i) => {
        voice(f, f, 0.45, 0.22, d * i)
        voice(f * 2, f * 2, 0.18, 0.065, d * i)
      })
    switch (key) {
      case 'tap':
        voice(540, 245, 0.09)
        break
      case 'jackpot':
        voice(142, 714, 0.36, 0.23, 0, 'triangle')
        melody([392, 523, 659, 784, 1047], 0.083)
        break
      case 'energy':
        voice(250, 1050, 0.3, 0.18, 0, 'triangle')
        melody([523, 784, 1047, 1568], 0.075)
        break
      case 'shield':
        voice(210, 109, 0.27, 0.24, 0.11, 'triangle')
        voice(1740, 1460, 0.35, 0.1, 0.13)
        melody([392, 587], 0.13)
        break
      case 'soft':
        voice(310, 215, 0.18, 0.13)
        break
      case 'coin':
        voice(1480, 1490, 0.23, 0.13)
        voice(2070, 2120, 0.14, 0.06, 0.03)
        break
      case 'roll':
        voice(200, 1000, 0.32, 0.35, 0, 'noise')
        voice(262, 680, 0.22)
        break
      case 'clack':
        voice(1300, 300, 0.095, 0.6, 0, 'noise')
        voice(530, 270, 0.07, 0.15)
        break
      case 'hop':
        voice(245, 540, 0.09, 0.13)
        break
      case 'build':
        voice(760, 130, 0.13, 0.36, 0, 'triangle')
        voice(1800, 670, 0.13, 0.4, 0, 'noise')
        break
      case 'slide':
        voice(300, 1800, 0.5, 0.45, 0, 'noise')
        voice(180, 780, 0.45, 0.12)
        break
      case 'charge':
        voice(96, 1150, 0.97, 0.38, 0.25, 'triangle')
        voice(500, 4000, 0.95, 0.45, 0.3, 'noise')
        break
      case 'hit':
        voice(4700, 112, 0.67, 0.98, 0, 'noise')
        voice(170, 32, 0.67, 0.57)
        break
      case 'lock':
        voice(192, 99, 0.18, 0.3, 0, 'triangle')
        break
      case 'pop':
        voice(420, 990, 0.19, 0.19)
        break
      case 'pack':
        voice(3200, 740, 0.28, 0.48, 0, 'noise')
        melody([660, 988])
        break
      case 'win':
        melody([392, 523, 659, 784, 1047, 1319, 1568], 0.135)
        break
      case 'upgrade':
        melody([523, 659, 784, 1047])
        break
      case 'blocked':
        melody([494, 392, 330])
        break
      default:
        melody([554, 830])
    }
  }
  return {
    unlock,
    play,
    freeze(p) {
      if (ctx) {
        if (p) ctx.suspend()
        else ctx.resume()
      }
    },
    get muted() {
      return muted
    },
    toggle() {
      muted = !muted
      localStorage.pofMuted = muted ? 'yes' : 'no'
      if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.48, ctx.currentTime, 0.014)
      play('tap')
    },
  }
})()
