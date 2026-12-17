const $ = (s) => document.querySelector(s),
  root = $('#app'),
  page = $('#page'),
  modal = $('#modal'),
  rails = $('#rails'),
  board = $('#board'),
  ctx = $('canvas').getContext('2d'),
  atlas = new Image(),
  rivalAtlas = new Image(),
  friendAtlas = new Image()
atlas.src = 'art/toys.webp'
rivalAtlas.src = 'art/rivals.webp'
friendAtlas.src = 'art/friends.webp'
let H = 740,
  scl = 1
function resize() {
  H = clamp((innerHeight * 360) / innerWidth, 650, 830)
  scl = Math.min(innerWidth / 360, innerHeight / H)
  root.style.height = H + 'px'
  root.style.transform = 'translate(-50%,-50%) scale(' + scl + ')'
  root.style.setProperty('--u', H / 740 + 'px')
}
onresize = resize
resize()
let audio,
  bus,
  tune,
  beat = 0,
  noise,
  lastSound = {}
function wake() {
  if (!audio) {
    audio = new AudioContext()
    bus = audio.createGain()
    let limiter = audio.createDynamicsCompressor()
    limiter.threshold.value = -11
    limiter.ratio.value = 6
    limiter.connect(audio.destination)
    bus.connect(limiter)
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.55), audio.sampleRate)
    let data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    tune = audio.createGain()
    tune.connect(limiter)
    setInterval(melody, 262)
  }
  if (audio.state === 'suspended') audio.resume()
  for (let [channel, value] of [
    [bus, P.audio],
    [tune, P.audio ? P.music : 0],
  ]) {
    let at = audio.currentTime
    channel.gain.cancelScheduledValues(at)
    channel.gain.setValueAtTime(channel.gain.value, at)
    channel.gain.linearRampToValueAtTime(value, at + 0.018)
  }
}
function note(freq, end, ms, vol, type = 'sine', delay = 0, out = bus) {
  let o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(end, t + ms)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.009)
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms)
  o.connect(g)
  g.connect(out)
  o.start(t)
  o.stop(t + ms + 0.02)
}
function melody() {
  if (document.hidden || !P?.music || !P.audio) return
  let b = beat++ % 32,
    k = [
      0, 4, 7, 12, 9, 7, 4, 2, 5, 9, 12, 14, 12, 9, 7, 4, 0, 4, 7, 12, 16, 14, 12, 9, 7, 5, 4, 2, 0, 7, 0, -5,
    ][b]
  let f = 261.63 * 2 ** (k / 12)
  if (b % 8 !== 7) note(f, f, 0.27, 0.065, 'triangle', 0, tune)
  if (!(b % 2)) {
    let g = [130.8, 174.61, 130.8, 98][b >> 3] * (b % 4 ? 1.5 : 1)
    note(g, g, 0.33, 0.09, 'sine', 0, tune)
  }
}
function rustle(freq, ms, vol, delay = 0) {
  let src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    g = audio.createGain(),
    at = audio.currentTime + delay
  src.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq, at)
  filter.frequency.exponentialRampToValueAtTime(freq * 0.37, at + ms)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, at + ms)
  src.connect(filter).connect(g).connect(bus)
  src.start(at)
  src.stop(at + ms)
}
function sound(k) {
  if (!audio || !P.audio || document.hidden || instant) return
  let now = audio.currentTime
  if (now - (lastSound[k] ?? -1) < 0.055) return
  lastSound[k] = now
  if (k === 'rip') {
    for (let i = 0; i < 9; i++) rustle(2100 + Math.random() * 2400, 0.113, 0.16, i * 0.04)
    return
  }
  if (k === 'slide') return rustle(1700, 0.29, 0.14)
  if (k === 'hit') rustle(3300, 0.055, 0.08)
  if (k === 'boom') rustle(280, 0.45, 0.32)
  if (k === 'shoot') rustle(1700, 0.15, 0.066)
  if (k === 'score') return note(920 + Math.random() * 240, 1290, 0.28, 0.126)
  if (k === 'tap') return note(810, 485, 0.09, 0.13)
  let chord = {
    confirm: [587, 880],
    win: [392, 523, 659, 784, 1046],
    loss: [392, 370, 294, 196],
    upgrade: [440, 554, 659, 880],
    spawn: [440, 660, 880],
    bell: [784, 1175],
    select: [659, 988],
    open: [392, 494, 587, 784, 988, 1175],
    roll: [132, 144, 158, 172, 185, 196],
  }[k]
  if (chord) return chord.forEach((f, i) => note(f, f, 0.38, 0.128, 'triangle', i * 0.084))
  let [f, e, d, v] = {
    hit: [245, 74, 0.08, 0.09],
    break: [340, 80, 0.17, 0.05],
    boom: [130, 30, 0.45, 0.32],
    shoot: [950, 223, 0.1, 0.04],
    error: [152, 83, 0.18, 0.2],
    slide: [260, 560, 0.13, 0.11],
    deal: [390, 740, 0.16, 0.12],
    tap: [780, 420, 0.083, 0.15],
  }[k] || [659, 880, 0.14, 0.11]
  note(f * (0.93 + 0.14 * Math.random()), e, d, v, 'triangle')
}
const railArt = new Image(),
  finale = [new Image(), new Image()]
railArt.src = 'art/rails.webp'
finale[0].src = 'art/finale.webp'
finale[1].src = 'art/finaleR.webp'
function perimeter(m, t) {
  const a = m.arena - 1
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      let y = 193 + i * 121 + (side === 1 ? 32 : 0),
        x = 180 + side * 166
      let bob = Math.sin(t * 3.1 + i * 5 + side)
      ctx.save()
      ctx.translate(x, y + bob * 1.7)
      ctx.rotate(0.08 * bob)
      if (a >= 0 && railArt.naturalWidth) {
        let l = railArt.width / 4
        ctx.drawImage(railArt, (a % 4) * l, (a >> 2) * l, l, l, -15, -18, 30, 30)
      } else sprite([0, 7, 2, 4][i], 0, 0, 24, 24, +(side === 1))
      ctx.restore()
      ctx.globalAlpha = 0.3 + 0.3 * bob
      sprite(63, x - side * 4, y - 15, 7)
      ctx.globalAlpha = 1
    }
  }
}
ctx.scale(2, 2)
function sprite(i, x, y, w, h = w, s = -1) {
  if (i >= 96) {
    const sheet = finale[+(s === 1)],
      j = i - 96
    if (sheet.naturalWidth)
      ctx.drawImage(sheet, (j % 5) * 200, Math.floor(j / 5) * 200, 200, 200, x - w / 2, y - h / 2, w, h)
    return
  }
  let img = s < 0 ? atlas : s ? rivalAtlas : friendAtlas,
    l = s < 0 ? 256 : 64
  if (i >= 64) i -= 32
  if (img.naturalWidth) ctx.drawImage(img, (i % 8) * l, (i >> 3) * l, l, l, x - w / 2, y - h / 2, w, h)
}
// Rig the painted atlas in native 64px cell coordinates. The axle and trunnion
// stay on the chassis while the barrel tracks targets independently of facing.
function toyLayer(u, x, y, w, h, dx = x, dy = y) {
  let i = u.art >= 64 ? u.art - 32 : u.art
  if (u.art >= 96) {
    const i = u.art - 96,
      k = 200 / 64
    ctx.drawImage(
      finale[u.side],
      (i % 5) * 200 + x * k,
      ((i / 5) | 0) * 200 + y * k,
      w * k,
      h * k,
      dx,
      dy,
      w,
      h,
    )
    return
  }
  ctx.drawImage(u.side ? rivalAtlas : friendAtlas, (i % 8) * 64 + x, (i >> 3) * 64 + y, w, h, dx, dy, w, h)
}
function cannon(u, walk, wind, attack) {
  const c = ctx
  if (u.aimY > 0) {
    toyLayer(u, 0, 30, 48, 34)
    toyLayer(u, 0, 12, 19, 20)
  }
  c.save()
  c.translate(32, 25)
  c.rotate(Math.atan2(u.aimY, u.aimX * u.face) + 0.47 - wind * 0.08)
  c.translate(-23 - attack * 12 + wind * 3, -28)
  toyLayer(u, 21, 0, 43, 31)
  c.restore()
  if (u.aimY <= 0) {
    toyLayer(u, 0, 30, 48, 34)
    toyLayer(u, 0, 12, 19, 20)
  }
  c.save()
  c.translate(15, 49)
  c.rotate(u.stride * 0.66)
  c.beginPath()
  c.arc(0, 0, 12, 0, Math.PI * 2)
  c.clip()
  toyLayer(u, 3, 37, 24, 24, -12, -12)
  c.restore()
}
function stridePose(u, walk, wind, attack) {
  let c = ctx,
    step = u.moving || u.drift > 0 ? walk : 0
  // Offset each foot while keeping the boots attached below the coat.
  for (let leg of [-1, 1]) {
    c.save()
    c.translate(32 + leg * 15, 44)
    c.rotate(0.36 * step * leg)
    c.translate(-32 - leg * 15, -44 - Math.max(0, step * leg) * 5)
    toyLayer(u, leg === 1 ? 32 : 0, 43, 32, 21)
    c.restore()
  }
  c.save()
  c.translate(30, 45)
  c.rotate(-0.36 * wind + attack * 0.54 + step * 0.085)
  c.translate(-30, -45)
  toyLayer(u, 0, 0, 64, 48)
  if (u.base === 0) {
    c.translate(46 + attack * 9 - 4 * wind, 44)
    c.rotate(attack * 0.4 - wind * 0.32)
    c.beginPath()
    c.ellipse(0, 0, 15, 18, 0.3, 0, Math.PI * 2)
    c.clip()
    toyLayer(u, 30, 25, 34, 39, -16, -19)
  }
  c.restore()
}
function actorPaint(u, t) {
  let c = ctx,
    age = Math.max(0, u.age),
    scale = Math.min(1, age * 4.6),
    enter = 1 - scale,
    x = u.x + (u.ox || 0) * (u.arrival ? Math.max(0, 1 - age * 3) : Math.max(0, 3 - age * 2)),
    y = u.y + (u.oy || 0) * (u.arrival ? Math.max(0, 1 - age * 3) : Math.max(0, 3 - age * 2)),
    walk = Math.sin((u.moving || u.drift > 0 ? u.stride : t * 5) + u.uid * 7),
    wind = u.wind > 0 ? 1 - (0.68 * u.wind) / u.drawTime : 0,
    attack = Math.max(0, u.swipe / 0.18)
  if (!scale) return
  let size = actorSize(u)
  c.save()
  c.translate(x, y + 7)
  if (age < 0.32) {
    c.strokeStyle = 'rgba(255,248,215,' + (1 - age * 3) + ')'
    c.lineWidth = 1.8
    c.beginPath()
    c.ellipse(0, 0, 4 + 43 * age, 2 + 14 * age, 0, 0, 7)
    c.stroke()
  }
  c.fillStyle = '#3d291966'
  c.beginPath()
  c.ellipse(1, 1, size * 0.47, 3.1, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = u.side ? '#f44635' : '#0be4ff'
  c.beginPath()
  c.ellipse(0, 0, size * 0.41, 2, 0, 0, Math.PI * 2)
  c.fill()
  if (u.received < 1 || u.dealt > 1 || u.b.isInvincible || u.castUntil > M?.age) {
    c.save()
    c.strokeStyle = u.b.isInvincible ? '#fff4bc' : u.dealt > 1 ? '#ffa646' : '#93faff'
    c.globalAlpha *= 0.7
    c.lineWidth = 1.3
    const phase = t * 3 + u.uid
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      c.ellipse(0, -1, size * 0.62, 4, 0, phase + j * 2.094, phase + j * 2.094 + 1.6)
      c.stroke()
    }
    c.restore()
  }
  let gun = u.base === 1,
    ranged = u.range > 40
  let impulse = (ranged ? -2.3 : 4.6) * attack - 2 * wind - Math.max(0, u.flash) * 24
  c.translate(
    u.aimX * impulse + u.pushX,
    -size * 0.42 +
      u.pushY +
      (u.type === 14 ? -6 + 2 * Math.sin(t * 24 + u.uid) : 0) +
      u.aimY * impulse -
      (u.moving || u.drift > 0 ? Math.abs(walk) * (gun ? 0.75 : 2.5) : walk * 0.52) -
      enter * 12,
  )
  c.scale(u.face * scale * (1 + enter * 0.5), scale * (1 + walk * 0.036 - wind * 0.13 + attack * 0.09))
  if (u.a.attackSameUnitCooldown) c.rotate(u.stride * 0.5)
  if (u.a.unitSwitcherComponent) {
    c.globalAlpha *= 0.48
    c.translate(0, 5)
  }
  if (u.b.isInvincible) c.filter = 'brightness(1.32) saturate(.8)'
  if (u.flash > 0) c.filter = 'brightness(3) saturate(.35)'
  c.save()
  if (u.type === 14) {
    c.rotate(0.23 * Math.sin(t * 28 + u.uid))
    sprite(u.art, 0, 0, size + 1, size + 3 * Math.sin(t * 39 + u.uid), u.side)
  } else if (gun || (!ranged && u.base !== 3 && u.base !== 19)) {
    c.scale(size / 64, size / 64)
    c.translate(-32, -32)
    if (gun) cannon(u, walk, wind, attack)
    else stridePose(u, walk, wind, attack)
  } else {
    c.rotate(
      (ranged ? u.aimY * 0.58 : 0) +
        walk * (u.moving || u.drift > 0 ? 0.17 : 0.048) -
        wind * 0.24 +
        attack * 0.33,
    )
    c.scale(size / 64, size / 64)
    c.translate(-32, -32)
    toyLayer(u, 0, 33, 64, 31)
    c.translate(25, 35)
    c.rotate(-wind * 0.21 + attack * 0.23 + walk * 0.05)
    c.translate(-25 - attack * 5, -35)
    toyLayer(u, 0, 0, 64, 40)
  }
  c.restore()
  c.filter = 'none'
  if (u.tier > 0) sprite(u.tier === 2 ? 39 : 60, -6, -10, 9)
  if (u.base === 3 && u.moving) sprite(63, 4, -11, 6 + walk * 2)
  c.restore()
  if (wind && ranged) {
    let point = releasePoint(u)
    sprite(63, point.x, point.y, 5 + wind * 6)
  }
  if (u.castHook) {
    const h = u.castHook
    c.beginPath()
    c.moveTo(x, y)
    const hx = x + (h.target.x - x) * h.extend,
      hy = y + (h.target.y - y) * h.extend
    c.lineTo(hx, hy)
    c.strokeStyle = '#563221'
    c.lineWidth = 3
    c.stroke()
    c.strokeStyle = '#ffcd6e'
    c.lineWidth = 1
    c.stroke()
    sprite(60, hx, hy, 15)
  }
  if (u.hp < u.top) {
    c.fillStyle = '#2b2026'
    c.fillRect(x - 8, y - 15, 16, 3)
    c.fillStyle = u.side ? '#ff6053' : '#22eeff'
    c.fillRect(x - 7.5, y - 14.5, (15 * u.hp) / u.top, 2)
  }
}
function paint(m, t, delta) {
  let c = ctx
  c.clearRect(0, 0, 360, 740)
  if (!m) return
  perimeter(m, t)
  for (let e of fx)
    if (e.kind === 'shaft') {
      c.save()
      c.translate(e.x, e.y)
      c.rotate(e.n + 0.21)
      c.globalAlpha = 0.8 * clamp(6 - e.age, 0, 1)
      c.strokeStyle = e.side ? '#b43226' : '#127b96'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(-10, 0)
      c.lineTo(2, 0)
      c.stroke()
      sprite(e.side ? 37 : 38, -9, 0, 6)
      c.restore()
    }
  kick *= Math.exp(-delta * 19)
  board.style.transform = 'translateY(' + kick + 'px)'
  for (let z of m.state === 'fight' ? m.zones : []) {
    if (z.age < 0) continue
    if (z.mine) sprite(54, z.x, z.y, 16)
    else {
      c.fillStyle = '#8724ac85'
      c.beginPath()
      c.ellipse(z.x, z.y, 38, 27, 0, 0, 7)
      c.fill()
    }
  }
  let fade =
    m.state === 'versus' ? 1 : m.state === 'round' && m.hp.includes(0) ? clamp((m.age - 0.55) * 3, 0, 1) : 0
  c.globalAlpha = 1 - fade
  for (let u of m.troops.slice().sort((a, b) => a.y - b.y)) {
    c.globalAlpha = fade ? 1 - clamp((m.age - 0.45 - (u.uid % 10) * 0.058) * 3, 0, 1) : 1
    actorPaint(u, t)
  }
  c.globalAlpha = 1
  if (m.state === 'fight')
    for (let p of m.missiles) {
      let k = clamp((p.age - dt) / Math.max(dt, p.duration - dt), 0, 1),
        x = p.x + (p.v.x - p.x) * k,
        y = p.y + (p.v.y - p.y) * k - 4 * p.arc * k * (1 - k)
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(p.v.y - p.y - 4 * p.arc * (1 - 2 * k), p.v.x - p.x))
      c.strokeStyle = p.u.side ? '#c63424' : '#087ca4'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(-9, 0)
      c.lineTo(2, 0)
      c.stroke()
      c.strokeStyle = '#fff6dc'
      c.lineWidth = 1.8
      c.stroke()
      if (p.u.base === 1) sprite(p.u.side ? 37 : 38, 1, 0, 7)
      if (p.u.base === 50) sprite(50, 0, 0, 15)
      if (p.u.base === 86) sprite(62, 0, 0, 11)
      if ([10, 100, 83].includes(p.u.base)) sprite(p.u.base === 100 ? 52 : 63, 0, 0, 14)
      c.restore()
    }
  for (let e of fx) {
    let age = (e.age += delta),
      k =
        age /
        ({ shaft: 6, smoke: 0.82, boom: 0.9, fall: 0.64, coin: 2.5, number: 0.6, hook: 0.4 }[e.kind] || 0.24)
    e.ended = k >= 1
    if (e.ended || e.kind === 'shaft') continue
    c.save()
    c.translate(e.x, e.y)
    c.globalAlpha = 1 - k * k
    if (e.kind === 'coin') {
      if (age > 0.45 + Math.abs(e.x % 10) * 0.058) sprite(32, 0, -k * 85, 16 * Math.abs(Math.cos(k * 18)), 16)
    } else if (e.kind === 'fall') {
      c.translate(Math.cos(e.n) * k * 27, Math.sin(e.n) * k * 27 - 13 * Math.sin(k * Math.PI))
      c.rotate(k * 4)
      sprite(e.art, 0, -Math.sin(k * Math.PI) * 12, 19 * (1 - k), 19 * (1 - k), e.side)
    } else if (e.kind === 'smoke') {
      const f = clamp((k - 0.13) * 1.4, 0, 1)
      for (let j = 0; j < 5; j++) {
        const a = e.n + j * 2.4
        c.fillStyle = j === 0 ? '#fff4d8bb' : e.side ? '#e8584988' : '#24c8d888'
        c.beginPath()
        c.arc(Math.cos(a) * f * 12, Math.sin(a) * f * 11 - f * 17, 8 * Math.sin(f * Math.PI), 0, 7)
        c.fill()
      }
      c.translate(27 * k * Math.cos(e.n + 1), -32 * Math.sin(k * 3.14))
      c.rotate(10 * k)
      sprite(60, 0, 0, 10)
    } else if (e.kind === 'number') {
      c.font = '12px Carnival'
      c.fillStyle = '#fff5d2'
      c.strokeStyle = '#622'
      c.lineWidth = 2
      c.strokeText('−' + e.n, -8, -12 - k * 18)
      c.fillText('−' + e.n, -8, -12 - k * 18)
    } else if (e.kind === 'cue') {
      sprite(e.n, 0, -32 * (1 - k), 36)
    } else if (e.kind === 'beam') {
      c.strokeStyle = e.side ? '#ff442b' : '#15e8ff'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(e.b.x - e.x, e.b.y - e.y)
      c.stroke()
      c.strokeStyle = '#fff'
      c.lineWidth = 1.5
      c.stroke()
    } else if (e.kind === 'hook') {
      c.strokeStyle = '#6d4028'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo((e.b.x - e.x) * (1 - k), (e.b.y - e.y) * (1 - k))
      c.stroke()
    } else if (e.kind === 'muzzle') {
      sprite(63, 0, 0, 17 * (1 - k))
    } else if (e.kind === 'slash') {
      c.rotate(e.n + Math.PI - 2.65 + k * 3)
      c.strokeStyle = 'white'
      c.lineWidth = 3 * (1 - k)
      c.beginPath()
      c.arc(0, 0, 12, 0, 2.4)
      c.stroke()
    } else {
      let boom = e.kind === 'boom'
      if (boom) {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i % 2 ? '#574745a8' : '#85655280'
          c.beginPath()
          c.arc(
            Math.cos(i * 2.4) * k * 37,
            -26 * k + Math.sin(i * 2.4) * 12,
            16 * Math.sin(Math.PI * k),
            0,
            7,
          )
          c.fill()
        }
        sprite(63, 0, -k * 12, e.n * 1.6 * Math.sin(Math.sqrt(k) * 3))
      }
      for (let j = 0; j < (boom ? 13 : 6); j++) {
        c.rotate(2.4)
        c.fillStyle = ['#fff6cc', e.side ? '#ef4b38' : '#14c9ff', '#ffbc39'][j % 3]
        c.fillRect(k * (boom ? 54 : 13), 0, 5 * (1 - k), 2.6)
      }
    }
    c.restore()
  }
  fx = fx.filter((e) => !e.ended)
}
