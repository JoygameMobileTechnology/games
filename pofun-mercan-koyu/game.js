'use strict'
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d'),
  field = document.querySelector('input')
const test = new URL(location.href).searchParams.has('sonarQA')
const key = (test ? 'pofQA' : 'pof') + 'v1',
  clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const costs = Array.from({ length: 5 }, (_, i) =>
  Array.from({ length: 4 }, (_, j) => D['cost-' + i + '-' + (j + 1)]),
)
const cards = [38, 109, 180, 251, 322],
  bases = D['bay-layout']
const targets = [
  [
    [116, 292],
    [229, 371],
    [109, 450],
    [230, 472],
    [181, 596],
  ],
  [
    [199, 306],
    [114, 391],
    [238, 464],
    [244, 607],
    [98, 568],
  ],
]
const states = ['attack', 'defended', 'strike', 'success', 'blocked', 'revenge', 'friends']
const names = ['Kabuk Ev', 'Yengeç Usta', 'İnci Sandığı', 'Yelkenli', 'Denizatı']
const total = () => g.levels.reduce((a, b) => a + b, 0)
const refill = D.refill * 60000,
  dt = 1000 / 60
let H = 800,
  gameTime = 0,
  paused = false,
  fast = false,
  stress = false,
  mode = localStorage[key + 'mode'] || 'bay',
  g
let hits = [],
  gesture = null,
  toast = '',
  toastAt = -5000,
  dirty = 0,
  profileDir = 1,
  flipAt = -2000,
  menu = false,
  menuEase = 0,
  swipeLift = 0
const say = (s) => {
  toast = s
  toastAt = gameTime
}
function fresh(full = false) {
  return {
    state: 'home',
    t: 0,
    from: '',
    gold: full ? D.local.sandboxGold : D.start[0],
    shields: full ? D['shield-limit'] : 0,
    energy: full ? 50 : 8,
    next: Date.now() + refill,
    pos: 0,
    rolls: 0,
    route: 0,
    levels: [0, 0, 0, 0, 0],
    name: 'Misafir',
    portrait: 0,
    rival: 0,
    tx: 0,
    grants: 0,
    learned: full,
    done: false,
    pending: null,
    full,
  }
}
function commit() {
  localStorage.setItem(key + mode, JSON.stringify(g))
  dirty = 0
}
function read() {
  g = JSON.parse(localStorage.getItem(key + mode) || 'null') || fresh(mode === 'full')
  // Repair the older stationary roll in place without replaying its cost or award.
  const r = g.pending
  if (r?.jackpot) {
    r.type = 'zone'
    r.end = (r.start + r.a + r.b) % D.track
    delete r.jackpot
    if (r.paid) g.pos = r.end
    commit()
  } else if (g.lastPair?.jackpot && !r) {
    g.lastPair.end = g.pos = (g.pos + g.lastPair.a + g.lastPair.b) % D.track
    delete g.lastPair.jackpot
    commit()
  }
  if (g.state === 'profile') field.value = g.nameInput ?? g.name
  refillCheck()
}
function refillCheck() {
  let now = Date.now()
  if (now < g.next) return
  let n = 1 + Math.floor((now - g.next) / refill)
  if (g.energy < 50) g.energy = Math.min(50, g.energy + n * 5)
  g.next += n * refill
  commit()
}
function freeze(v) {
  paused = v
  SFX.freeze(v)
  if (!v) refillCheck()
  commit()
}
function toggleWorld() {
  commit()
  mode = mode === 'bay' ? 'full' : 'bay'
  localStorage[key + 'mode'] = mode
  menu = false
  read()
  sound('slide')
}
const sound = (k, p) => {
  if (!fast) SFX.play(k, p)
}
function go(s, fx) {
  g.from = g.state
  g.state = s
  g.t = 0
  if (fx) sound(fx)
  if (s === 'profile') {
    field.value = g.name
    g.draft = g.portrait
  }
  commit()
}
function popup(s) {
  g.caller = g.state
  go(s, s === 'locked' ? 'lock' : 'pop')
}
function closeTo(s) {
  g.dest = s
  go('closing', 'tap')
}
function build(i) {
  const lv = g.levels[i],
    cost = costs[i][lv]
  if (!cost) {
    say(names[i] + ' tamamlandı!')
    return sound('lock')
  }
  if (cost > g.gold) return popup('offer')
  g.gold -= cost
  g.levels[i]++
  g.tx++
  g.item = i
  g.cost = cost
  if (total() === 20 && !g.done) {
    g.done = true
    g.grants++
  }
  go('build', 'tap')
}
// Each row is a provisional event, not a probability or a roll-number rule.
const routeRow = (n) => D.opening[n] || D.repeat[(n - D.opening.length) % D.repeat.length]
const isCard = (r) => D.surface[r.end] === D.kinds.WildCard
const stepsFor = (r) => r.a + r.b
const energyOnly = (r) => r.power > 0 && !r.gold && !r.shield
const cheerTime = 344
const landTime = (r) => D.local.start + stepsFor(r) * D.local.step
const targetCount = () => targets[g.rival].length - g.rival
// During an empty FTUE turn retire the destination marker before arrival.
// A passing shield is attached to its actual source, separate from the bag.
function markerAt(i, r = g.pending) {
  if (!r && g.route != null) {
    const next = routeRow(g.route)
    if (i === next[2] && (next[6] === 'move' || (next[4] && !next[3] && !next[5]))) return D.kinds.Empty
  }
  if (!r) return D.surface[i]
  if (i === r.end && (r.type === 'move' || energyOnly(r))) return D.kinds.Empty
  if (i === r.shieldTile)
    return r.paid || g.shields >= D['shield-limit'] ? D.kinds.Empty : D.kinds.Shield
  return D.surface[i]
}
const isAttack = (r) => r.type === 'attack' || r.type === 'blocked'
const returnTime = D.flow.find(([from]) => from === 'blocked')[2]
const rewardClock = (r, t) => (r.wipe ? (t - 887) * 1.69 : t)
const shieldGain = (r) => Math.min(r.shield, Math.max(0, D['shield-limit'] - g.shields))
function roll() {
  if (g.state !== 'hud' || g.pending) return
  if (!g.energy) return popup('empty')
  // Keep an earlier build's save, including a pending transaction. Rejoin
  // the new track at a reachable destination without teleporting the pawn.
  if (g.route == null) {
    g.route = g.rolls
    const reachable = (n) => {
      const steps = (routeRow(n)[2] - g.pos + D.track) % D.track
      return steps >= 2 && steps <= 12
    }
    while (!reachable(g.route)) g.route++
  }
  let [a, b, end, gold, power, shield, type] = routeRow(g.route++)
  const distance = (end - g.pos + D.track) % D.track
  if (a + b !== distance) {
    a = Math.ceil(distance / 2)
    b = distance - a
  }
  g.rolls++
  const lesson = type === 'attack' && g.attackSeen ? null : D.lessons[type]
  const r = (g.pending = {
    a,
    b,
    start: g.pos,
    end,
    gold,
    power,
    shield,
    type,
    id: ++g.tx,
  })
  if (lesson) {
    const [stop, focus, hint] = lesson
    const n = (stop - r.start + D.track) % D.track
    if (n < distance) r.lesson = { stop, focus, hint, at: D.local.start + n * D.local.step }
  }
  if (shield) r.shieldTile = type === 'zoneHint' ? D.lessons.zoneHint[1] : end
  g.energy--
  g.rival = Number(type === 'blocked')
  g.target = -1
  go('countdown', 'roll')
}
function payout(wipe = false) {
  const r = g.pending
  if (!r || r.paid) return
  r.paid = true
  r.addedShield = shieldGain(r)

  g.gold += r.gold
  g.shields += r.addedShield
  g.energy += r.power
  r.wipe = wipe
  go('reward', wipe ? 'slide' : 'pop')
}
function resolve() {
  const r = g.pending
  g.pos = r.end
  if (isAttack(r)) {
    if (!g.attackSeen) {
      g.attackSeen = true
      go('attackHint', 'pop')
    } else {
      // The final two steps already occupy the hold at the start of
      // the measured OK → reticles timeline. Keep the later beats fixed.
      if (r.lesson?.seen) r.introOffset = 110 + g.t - r.lesson.at
      go('intoAttack', 'slide')
    }
  } else payout()
}
function act(id, v) {
  if (paused || (g.state === 'rollHint' && id !== 'hint')) return
  if (id === 'menu') {
    menu = !menu
    sound('tap')
    return
  }
  if (id === 'mute') {
    SFX.toggle()
    return
  }
  if (id === 'mode') return toggleWorld()
  if (menu) return
  switch (id) {
    case 'card':
      build(v)
      break
    case 'okStars':
      go('profile', 'yes')
      break
    case 'portrait':
      g.draft = (g.draft + v + 4) % 4
      profileDir = v
      flipAt = gameTime
      sound('slide')
      commit()
      break
    case 'save':
      g.name = field.value.trim().slice(0, 16) || 'Misafir'
      g.portrait = g.draft
    case 'skip':
      field.blur()
      go('swipe', 'yes')
      break
    case 'down':
      g.learned = true
      go('dive', 'slide')
      break
    case 'up':
      go('rise', 'slide')
      break
    case 'hint':
      closeTo('hud')
      break
    case 'roll':
      roll()
      break
    case 'bet':
      sound('tap')
      say('Bu koyda zar çarpanı ×1')
      break
    case 'attackOK':
    case 'pay':
      if (!['attackHint', 'zoneHint', 'shieldHint'].includes(g.state)) return
      if (g.pending.lesson) closeTo('countdown')
      else if (g.state === 'attackHint') go('intoAttack', 'slide')
      else closeTo('reward')
      break
    case 'target':
      if (
        !['attack', 'defended'].includes(g.state) ||
        !Number.isInteger(v) ||
        v < 0 ||
        v >= targetCount()
      )
        return
      g.target = v
      go('strike', 'charge')
      break
    case 'collect':
      if (!['success', 'blocked'].includes(g.state) || g.pending.paid) return
      g.pending.extra = g.pending.gold
      g.pending.gold += D[g.pending.type === 'blocked' ? 'attack-block' : 'attack-win'][1]
      payout(true)
      break
    case 'random':
      if (g.state !== 'revenge' || g.pending.paid) return
      g.rival = 1 - g.rival
      g.pending.type = D.alternate[g.rival]
      g.target = -1
      closeTo(g.rival ? 'defended' : 'attack')
      break
    case 'close':
      closeTo(g.caller)
      break
    case 'error':
      go('error', 'lock')
      break
    case 'results':
      closeTo('home')
      break
    case 'noop':
      sound('lock')
      break
    default:
      popup(id)
  }
}
function tick() {
  if (paused) return
  menuEase = clamp(menuEase + dt / (menu ? 220 : -118))
  if (menu) return
  const t = (g.t += dt)
  gameTime += dt
  const at = (n) => t >= n && t - dt < n
  const r = g.pending
  if (++dirty >= 60) {
    refillCheck()
    if (['build', 'countdown', 'reward', 'strike', 'dive', 'intoAttack', 'rise'].includes(g.state))
      commit()
    else dirty = 0
  }
  switch (g.state) {
    case 'closing':
      if (t >= (['friends', 'revenge', 'results'].includes(g.from) ? 320 : 110)) {
        if (g.dest === 'reward') payout()
        else if (g.dest === 'countdown') {
          r.lesson.seen = true
          g.from = r.lesson.hint
          g.state = 'countdown'
          g.t = r.lesson.at
          sound('hop')
          commit()
        } else go(g.dest)
      }
      break
    case 'build':
      for (let k of [240, 500, 750, 1000, 1230]) if (at(k)) sound('build', 0.85 + k / 3000)
      if (at(1480)) sound('upgrade')
      if (!g.learned && total() === 1) {
        if (t >= 2640) go('stars', 'pop')
      } else if (t >= 1980) g.done ? go('results', 'win') : go('home')
      break
    case 'dive':
      if (t >= (g.from === 'swipe' ? 2810 : 480)) go(g.from === 'swipe' ? 'rollHint' : 'hud', 'pop')
      break
    case 'rise':
      if (t >= 950) go('home')
      break
    case 'countdown': {
      for (let k of [355, 540, 745]) if (at(k)) sound('clack')
      if (r.lesson && !r.lesson.seen && t >= r.lesson.at) {
        if (r.lesson.hint === 'attackHint') g.attackSeen = true
        go(r.lesson.hint, 'pop')
        break
      }
      for (let i = 0; i < stepsFor(r); i++)
        if (at(D.local.start + i * D.local.step)) sound('hop', 1 + (i % 2) * 0.23)
      const land = landTime(r)
      if (at(land)) sound(energyOnly(r) ? 'jackpot' : 'pop')
      if (isCard(r)) {
        if (at(land + 250)) sound('pack')
        if (t >= land + 1130) resolve()
      } else if (t >= land + (energyOnly(r) ? cheerTime : 120)) resolve()
      break
    }
    case 'intoAttack': {
      const offset = r.introOffset || 0
      if (at(900 - offset)) sound('hit')
      if (at(1700 - offset)) sound('pop')
      if (t + offset >= 2160) go(g.rival ? 'defended' : 'attack')
      break
    }
    case 'strike':
      if (at(1350)) sound('hit')
      if (at(1550)) sound(r.type === 'blocked' ? 'blocked' : 'upgrade')
      if (t >= 1850) go(r.type === 'blocked' ? 'blocked' : 'success')
      break
    case 'offer':
      if (at(215)) sound('pack')
      break
    case 'reward': {
      const crossed = (ms) => rewardClock(r, t - dt) < ms && rewardClock(r, t) >= ms
      if (r.gold) {
        const n = r.wipe ? 4 : 7
        for (let i = 0; i < n; i++)
          if (crossed(140 + i * (r.wipe ? 155 : 82))) sound('coin', 0.96 + i * 0.08)
      }
      if (r.power && crossed(360)) sound('energy')
      if (r.addedShield && crossed(480)) sound('shield')
      if (!r.gold && !r.power && !r.addedShield && crossed(165)) sound('soft')
      if (t + 1e-6 >= (r.wipe ? returnTime : 940)) {
        g.lastPair = r.wipe
          ? null
          : { a: r.a, b: r.b, end: r.end, power: r.power }
        g.pending = null
        go('hud')
      }
    }
  }
}
