'use strict'
function resize() {
  const w = Math.min(innerWidth, innerHeight * (innerWidth > innerHeight ? 360 / 800 : 9 / 16)),
    h = Math.min(innerHeight, w * 2.28)
  if (!w || !h) return
  H = (h * 360) / w
  field.style.fontSize = w / 20 + 'px'
  Object.assign(document.querySelector('main').style, { width: w + 'px', height: h + 'px' })
  canvas.width = Math.round(Math.max(w * devicePixelRatio, 720))
  canvas.height = Math.round((canvas.width * H) / 360)
  if (g) render()
}
function pointAt(e) {
  const b = canvas.getBoundingClientRect()
  return [((e.clientX - b.left) * 360) / b.width, ((e.clientY - b.top) * H) / b.height]
}
function pick(x, y) {
  return hits
    .slice()
    .reverse()
    .find((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2)
}
canvas.onpointerdown = (e) => {
  if (gesture || !g || !e.isPrimary) return
  SFX.unlock()
  let [x, y] = pointAt(e),
    h = pick(x, y)
  gesture = { ...h, x, y, start: g.state, dy: 0, p: e.pointerId }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (gesture?.p === e.pointerId) gesture.dy = pointAt(e)[1] - gesture.y
}
canvas.onpointercancel = () => (gesture = null)
canvas.onpointerup = (e) => {
  if (gesture?.p !== e.pointerId) return
  let [x, y] = pointAt(e),
    a = gesture,
    h = pick(x, y),
    dy = y - a.y
  gesture = null
  if (a.start !== g.state || hold) return
  if (!menu && Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(x - a.x)) {
    swipeLift = a.id || a.start === 'swipe' ? 0 : Math.min(96, Math.abs(dy)) * 0.68
    if (dy > 0 && (g.state === 'swipe' || (g.state === 'home' && g.learned))) act('down')
    if (dy < 0 && g.state === 'hud') act('up')
  } else if (a.id && h?.id === a.id && a.v === h.v && Math.hypot(x - a.x, dy) < 27) {
    swipeLift = 0
    act(a.id, a.v)
  }
  render()
}
field.onkeydown = (e) => {
  if (e.key === 'Enter') act('save')
}
field.oninput = () => {
  g.nameInput = field.value
  commit()
}
addEventListener('resize', resize)
addEventListener('pagehide', () => {
  if (g) commit()
})
document.addEventListener('visibilitychange', () => {
  if (g) freeze(document.hidden)
  gesture = null
  stamp = performance.now()
})
let stamp = 0,
  acc = 0,
  hold = false,
  autoplay = false
function frame(t) {
  if (!paused && !hold) {
    acc += Math.max(0, Math.min(100, t - stamp))
    while (acc >= dt) {
      tick()
      acc -= dt
    }
    if (autoplay && g.t > 390) drive()
    render()
  }
  stamp = t
  requestAnimationFrame(frame)
}
function loadArt(id) {
  return new Promise((ok, no) => {
    const a = (A[id] = new Image())
    a.onload = ok
    a.onerror = () => no(id)
    a.src = window.artFiles?.[id] || 'assets/' + id + (id === 'tide' ? '.png' : '.webp')
  })
}
async function boot() {
  resize()
  await Promise.all(
    [
      ...new Set([
        'lagoon',
        'reef',
        'rival',
        'sunset',
        'atoll',
        ...Object.values(sprites).map((s) => s[0]),
      ]),
    ].map(loadArt),
  )
  await Promise.all([
    document.fonts.load('1000 17px Round', 'Ağüş'),
    document.fonts.load('21px Head', 'Ağüş'),
  ])
  try {
    solid = await makeModels(A, sprites, D.surface, loc)
  } catch (e) {
    console.warn(e)
  }
  if (!solid) await loadArt('backup')
  else {
    // A lost context can still finish pending actions using the local bakes.
    await loadArt('backup')
    solid.output.addEventListener('webglcontextlost', () => {
      solid = null
      render()
    })
  }
  read()
  render()
  if (test) window.sonarQA = { frames: 0, play, show, dense }
  stamp = performance.now()
  requestAnimationFrame(frame)
}
// Test paths share commands, time step, transitions, storage and renderer.
function reset() {
  if (paused) freeze(false)
  hold = paused = menu = autoplay = stress = false
  gesture = null
  acc = 0
  mode = 'bay'
  localStorage[key + 'mode'] = mode
  g = fresh()
  gameTime = 0
  menuEase = swipeLift = 0
  toastAt = -5000
  commit()
}
// Reproduce the observed purchases, then spend on any affordable upgrade.
function nextPurchase() {
  const house = g.levels[0]
  if (!house) return 0
  if (house < 3) return g.gold >= costs[0].slice(house, 3).reduce((a, b) => a + b) ? 0 : -1
  if (house === 3 && !g.levels[1])
    return g.pos === 3 && g.gold >= costs[0][3] + costs[1][0] ? 0 : -1
  return g.levels.findIndex((lv, i) => lv < 4 && costs[i][lv] <= g.gold)
}
function drive() {
  switch (g.state) {
    case 'home': {
      if (total() === 20) return
      const i = nextPurchase()
      if (i >= 0) act('card', i)
      else act('down')
      break
    }
    case 'hud':
      act(!autoplay && nextPurchase() >= 0 ? 'up' : 'roll')
      break
    case 'attack':
    case 'defended':
      act('target', 0)
      break
    case 'shieldHint':
    case 'zoneHint':
      act('pay')
      break
    case 'success':
    case 'blocked':
      act('collect')
      break
    case 'stars':
      act('okStars')
      break
    case 'profile':
      act('save')
      break
    case 'swipe':
      act('down')
      break
    case 'rollHint':
      act('hint')
      break
    case 'attackHint':
      act('attackOK')
      break
  }
}
function simulate(until, n = 30000, auto = true) {
  for (let j = 0; j < n && !until(); j++) {
    if (auto) drive()
    tick()
  }
  if (!until()) throw Error('Simülasyon • ' + g.state + ' ' + g.rolls + ' ' + total())
}
async function play(which) {
  reset()
  fast = true
  let out
  const startedClean = total() === 0 && g.gold === 75000
  try {
    if (which === 'afk') {
      for (let i = 0; i < 3600; i++) tick()
      out = { won: g.done, elapsedMs: Math.round(gameTime) }
    } else if (which === 'sandbox') {
      let before = localStorage.getItem(key + mode)
      toggleWorld()
      const allUnlocked = g.full && g.levels.every((n, i) => n === 4 || costs[i][n] <= g.gold)
      if (g.state === 'home' && !g.done) {
        act(
          'card',
          g.levels.findIndex((v) => v < 4),
        )
        simulate(() => g.state === 'home' || g.state === 'results', 300, false)
      }
      toggleWorld()
      out = { allUnlocked, campaignUnchanged: before === JSON.stringify(g) }
    } else if (which === 'noFire') {
      // There are no enemies or guns in the bay. Check the solid slabs
      // in their local axes, then drive every crossing through final victory.
      const footprints = Array.from({ length: D.track }, (_, i) => loc(i))
      let overlaps = 0,
        first = ''
      for (let i = 0; i < footprints.length; i++) {
        const [x, z] = footprints[i]
        for (let j = 0; j < i; j++) {
          const [u, v] = footprints[j]
          const a = (x - u) * 25,
            b = (z - v) * 25
          const separation = Math.max(Math.abs(a - b), Math.abs(a + b)) / Math.SQRT2
          if (separation < 34.9) {
            overlaps++
            first ||= i + ' / ' + j
          }
        }
      }
      simulate(() => {
        if (g.state === 'countdown') {
          const c = camera(),
            dice = []
          pair(c, g.t, g.pending, dice)
          if (dice.length && !c.focus) {
            const [a, b] = dice
            const clash =
              Math.hypot(a.x - b.x, a.y - a.height - b.y + b.height) < (a.width + b.width) / 4
            if (clash || dice.some((d) => Math.hypot(c.x - d.x, c.y - 19 - d.y + d.height) < 44)) {
              overlaps++
              first ||= 'roll ' + g.rolls + ' at ' + Math.round(g.t)
            }
          }
        }
        return g.state === 'results'
      })
      out = { levels: 1, overlaps, first }
    } else {
      simulate(() => g.state === 'results')
      if (which === 'pause') {
        const balance = g.gold
        freeze(true)
        tick()
        freeze(false)
        act('results')
        simulate(() => g.state === 'home', 60, false)
        read()
        out = {
          grants: g.grants,
          rewardPersisted: g.gold === balance && g.done && total() === 20 && g.state === 'home',
        }
      } else out = { cleared: +(g.done && g.grants === 1), startedClean }
    }
  } finally {
    fast = false
    render()
  }
  return out
}
async function dense() {
  reset()
  fast = true
  simulate(() => g.lastPair?.power && g.state === 'hud')
  fast = false
  autoplay = true
  act('roll')
  render()
}
async function show(screenId, wide = false) {
  reset()
  fast = true
  try {
    const want = screenId === 'pause' ? 'hud' : screenId
    if (want === 'offer') {
      simulate(() => g.state === 'home' && g.levels[0] === 3)
      act('card', 0)
    } else if (want === 'buildRow') {
      simulate(() => g.state === 'home' && g.learned && total() === 1)
    } else if (want === 'reward') {
      simulate(() => g.state === 'reward' && g.pending.type === 'shieldHint')
    } else if (['empty', 'locked', 'error'].includes(want)) {
      simulate(() => g.state === 'hud')
      if (want === 'empty') {
        autoplay = true
        simulate(() => g.state === 'empty', 45000)
        autoplay = false
      } else if (want === 'error') {
        act('locked')
        act('error')
      } else act(want)
    } else if (['friends', 'revenge'].includes(want)) {
      simulate(() => g.state === 'defended')
      act(want)
    } else simulate(() => g.state === want)
    if (wide) {
      stress = true
      g.gold = 9999999999
      g.name = field.value = 'Işıl Çiğdem Özgür Şölen'
    }
    const elapsed = { countdown: 1080, strike: 1410, reward: 365, build: 1200 }[want] || 1030
    for (let i = 0; i < Math.floor(elapsed / dt); i++) tick()
    if (screenId === 'pause') freeze(true)
    hold = ['build', 'strike', 'countdown', 'reward'].includes(want)
    render()
  } finally {
    fast = false
  }
  await document.fonts.ready
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
}
boot().catch(console.error)
