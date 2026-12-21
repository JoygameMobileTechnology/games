const Sound = (() => {
  let ctx,
    bus,
    music,
    bank = {},
    loading = {},
    voices = [],
    last = 0
  async function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume()
      return
    }
    if (!window.AudioContext) return
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.connect(ctx.destination)
    for (const [key, data] of Object.entries(clips)) {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
      loading[key] = ctx.decodeAudioData(bytes.buffer).then((buffer) => (bank[key] = buffer))
    }
    await Promise.all(Object.values(loading))
    sync()
  }
  function sync() {
    if (!ctx) return
    bus.gain.value = profile.sfx ? 1 : 0
    if (!profile.sfx) voices.forEach((v) => v.stop())
    if (profile.music && bank.loop && !music) {
      music = ctx.createBufferSource()
      music.buffer = bank.loop
      music.loop = true
      const gain = ctx.createGain()
      gain.gain.value = 0.5
      music.connect(gain).connect(ctx.destination)
      music.start()
    } else if (!profile.music && music) {
      music.stop()
      music = null
    }
  }
  function play(k, pitch = 1, volume = 1, delay = 0) {
    if (!profile.sfx || fast || document.hidden) return
    if (!bank[k]) {
      // A fast first tap can end before Web Audio has decoded its short cue.
      const requested = performance.now()
      loading[k]?.then(() => {
        if (performance.now() - requested < 180) play(k, pitch, volume, delay)
      })
      return
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    src.buffer = bank[k]
    src.playbackRate.value = pitch * (0.97 + Math.random() * 0.06)
    gain.gain.value = volume * (ctx.currentTime - last < 0.07 ? 0.62 : 1)
    last = ctx.currentTime
    src.connect(gain).connect(bus)
    if (voices.length >= 8) voices.shift().stop()
    voices.push(src)
    src.onended = () => (voices = voices.filter((v) => v !== src))
    src.start(ctx.currentTime + delay)
  }
  function buzz(n = 8) {
    if (profile.vibrate && !fast) navigator.vibrate?.(n)
  }
  document.addEventListener('pointerdown', unlock, true)
  document.addEventListener('keydown', unlock, true)
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx?.suspend() : ctx?.resume()))
  return { sync, play, buzz }
})()
