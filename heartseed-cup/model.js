'use strict'
const range = (n) => Array.from({ length: n }, (_, i) => i + 1),
  clone = (o) => JSON.parse(JSON.stringify(o)),
  raw = D.raw,
  rule = D.rules,
  H = (id) => D.combatants[id ? 'champion-' + id : 'shrine-base'],
  E = (id) => D.combatants['challenger-' + id],
  branches = (id) => D.branches['branches-' + id].links
const title = (k) => D.txt.text2[30000 + k] || 'Seed magic',
  desc = (k) =>
    (D.txt.text2[33000 + k] || 'Magnitude unknown')
      .replace(/#c.|#n/g, '')
      .replaceAll('Pyromancer', 'Finch')
      .replaceAll('Druid', 'Hart')
      .replaceAll('Death Beam', 'Moonbeam')
      .replaceAll('Death Pulse', 'Moon Pulse')
const unlocked = [1, 2, 5, 8, 9, 10, 11, 13],
  roster = unlocked.concat(range(18).filter((i) => !unlocked.includes(i)))
function fresh(full = false) {
  let p = {
    full,
    recorded: true,
    name: 'Sprig',
    avatar: 11,
    frame: 1,
    skin: 1,
    notice: false,
    gold: full ? 999999999 : 0,
    gems: full ? 9999999 : 0,
    energy: full ? 999 : 90,
    clock: Date.now(),
    xp: 0,
    wall: 0,
    sap: full ? 99999999 : 0,
    points: full ? 9999 : 1,
    wt: {},
    heroes: {},
    gear: [],
    stones: [1, 2, 3],
    sockets: [],
    best: [0, 0, 0],
    claimed: {},
    daily: {},
    shops: {},
    pity: { 5: 0, 6: 0 },
    history: [],
    serial: 0,
    jewelSerial: 0,
    run: null,
    grants: 0,
    damage: true,
    sound: true,
    music: true,
  }
  for (let i of roster)
    p.heroes[i] = {
      id: i,
      open: full || unlocked.includes(i),
      lv: 0,
      exp: full ? 999999 : 0,
      talents: {},
      points: full ? 999 : 0,
      gear: 0,
      stones: [],
    }
  if (full) p.gear = Object.values(raw.equip).map((x) => x._id_)
  return p
}
let storePrefix = 'heartseed4.',
  mode = 'campaign',
  p,
  r,
  fast = false,
  acting = false,
  fx = [],
  delay = 0
function read(m = mode) {
  try {
    return JSON.parse(localStorage.getItem(storePrefix + m)) || fresh(m == 'full')
  } catch {
    return fresh(m == 'full')
  }
}
function save() {
  try {
    localStorage.setItem(storePrefix + mode, JSON.stringify(p))
  } catch {
    if (typeof toast == 'function') toast('Storage full • keep this window open')
  }
}
function loadMode(m) {
  mode = m
  p = read()
  p.jewelSerial ??= p.serial
  r = p.run
  fx = []
  delay = 0
  acting = false
  regen()
}
function regen() {
  let now = Date.now(),
    n = Math.floor((now - p.clock) / 600000)
  if (p.energy >= 30) return dailyReset()
  else if (n > 0) {
    p.energy = Math.min(30, p.energy + n)
    p.clock = p.energy >= 30 ? now : p.clock + n * 600000
  }
  dailyReset()
}
function dailyReset() {
  let day = new Date().toDateString()
  mealReset(day)
}
function stats(i, hero = p.heroes[i], xp = p.xp) {
  let a = { ...H(i), id: i }
  if (i === 17) a.tags = 'Grove, Assassin'
  if (i === 18) a.tags = 'Grove, Fighter'
  if (!i) {
    let w = raw.wall_upgrade[p.wall]
    return {
      ...a,
      hp: a.hp + (w?.hp_bonus || 0),
      atk: a.atk + (w?.atk_bonus || 0) + 20 * (p.wt[3] || 0),
      def: (w?.def_bonus || 0) + 5 * (p.wt[26] || 0),
      skin: p.skin,
    }
  }
  let { lv, talents, gear, stones } = hero,
    n = talents[1] || 0
  if (i == 5 && lv) {
    let t = rule[lv == 1 ? 'warden-one' : 'warden-two']
    for (let k of ['hp', 'atk', 'def', 'regen5']) a[k] = t[k]
    lv = Math.max(0, lv - 2)
  }
  a.atk += lv * 5 + (gear ? +raw.equip[gear].quality : 0) + n * 5
  a.hp += lv * 50 + n * (i == 5 ? 225 : 100)
  a.def += lv + n * (i == 5 ? 12 : 2)
  a.dr = i == 5 ? 3 * n : 0
  return applyGrowth({ ...a, gear, talents: clone(talents), lv: hero.lv }, hero, xp)
}
function upgrade(i) {
  let a = p.heroes[i],
    t = raw.hero_upgrade[a.lv + 1],
    cost = t?.upgrade_consumption
  if (!t || !a.open || a.exp < cost || p.gold < cost * 20) return false
  a.lv++
  a.points += t.talent_point
  a.exp -= cost
  p.sap += t.reward_exp
  p.gold -= 20 * cost
  p.xp++
  save()
  return true
}
function equip(i, id) {
  if (!p.gear.includes(id) || !p.heroes[i].open) return false
  let a = p.heroes[i]
  if (a.gear) p.gear.push(a.gear)
  p.gear.splice(p.gear.indexOf(id), 1)
  a.gear = id
  save()
  return true
}
const costOf = (t) => Number(t?.upgrade_consumption[0].split(':')[2])
function milestone(stage, i) {
  let key = stage + '-' + i
  if (
    ![1, 2].includes(stage) ||
    ![0, 1, 2].includes(i) ||
    p.claimed[key] ||
    p.best[stage] < [40, 67, 100][i]
  )
    return false
  p.claimed[key] = 1
  // Runtime milestone-grants overrides the provisional 200/200/300 split.
  let gold = [200, 500, 0][i]
  p.gold += gold
  p.gems += 50
  if (i == 2) addEnergy(12)
  save()
  return true
}
// The clip overrides establish presence, not an exact spawn count. Substitute within a group.
function wave(stage, w) {
  let a = clone(D.waves['stage-' + stage + '-wave-' + w])
  let u = stage == 1 ? { 9: 2 }[w] : { 3: 3, 4: 2, 5: 2, 9: 4 }[w]
  if (u) {
    let count = u === 3 ? 5 : 1
    a.members[0].count -= count
    a.members.push({ unit: u, count })
  }
  a.fieldChest = (stage === 1 ? [5, 10, 14, 18, 21] : [5, 9, 13, 18, 23]).includes(w)
  // Authored calibration. Preview anchor 132/19 for S2 rat, C18 and C09 crowd estimates.
  let late = Math.min(1, Math.max(0, (w - 6) / 12))
  a.hpScale = stage === 1 ? a.hpScale * (1 + late * 0.68) : 2.2 + (w - 1) * 0.102
  a.damageScale =
    stage === 1
      ? a.damageScale * (1 + late * 2.6)
      : 19 / 15 +
        Math.min(w - 1, 8) * 0.34 +
        Math.min(Math.max(w - 9, 0), 7) * 0.54 +
        Math.max(0, w - 16) * 0.05
  // Keep the authored headcounts and XP thresholds intact. Fit the late
  // HP curve to the damage logs, and leave longer gaps on recruit waves.
  a.hpScale *= 1 + late * (stage === 1 ? 0.48 : 0.3)
  a.spawnSpanSeconds = w === 1 ? 5 : w > 7 ? 6.5 : stage === 1 ? 5 : 4
  const interval = stage === 1 ? 12 : 15
  const early = stage === 1 ? 11 : 10
  a.capWaitSeconds =
    w === 1 ? 36 : w === 4 && stage === 2 ? 27 : w === 4 || w === 7 ? 18 : w < 8 ? early : interval
  a.nextAfterSeconds = Math.min(stage === 1 ? 11 : 12, a.capWaitSeconds)
  return a
}
function start(stage, opts = {}) {
  if (p.run || stage > 2 || stage < 1 || (!p.full && stage == 2 && p.best[1] < 100) || p.energy < 6)
    return false
  regen()
  if (p.energy >= 30) p.clock = Date.now()
  p.energy -= 6
  let seed = 3127 + stage * 1009 + ++p.serial * 47,
    book = roster.filter((i) => p.heroes[i].open).map((i) => stats(i))

  let setup = {
    stage,
    seed,
    book,
    wall: stats(0),
    sockets: p.sockets.slice(),
    retry: p.history.some((x) => x.setup.stage == stage),
    firstRetry: p.history.filter((x) => x.setup.stage === stage).length === 1,
    ...opts,
  }
  p.run = r = create(setup)
  save()
  return true
}
function unit(a, x, y) {
  return {
    ...a,
    x,
    y,
    ox: x,
    oy: y,
    uid: ++r.uid,
    max: a.hp,
    cd: 0,
    hits: 0,
    born: r.t,
    skills: [],
    cool: {},
    dmg: 0,
    healed: 0,
    taken: 0,
    ward: 0,
    slow: 0,
    stun: 0,
  }
}
function create(setup) {
  fx = []
  delay = 0
  r = {
    setup,
    stage: setup.stage,
    seed: setup.seed,
    uid: 0,
    t: 0,
    w: 0,
    step: 1,
    kills: 0,
    xp: 0,
    party: [],
    allies: [],
    foes: [],
    zones: [],
    bolts: [],
    chests: [],
    bless: [],
    log: [],
    refresh: setup.wall.skin === 3 ? 2 : 1,
    all: 1,
    speed: 1,
    granted: false,
    total: range(30).reduce(
      (n, w) => n + wave(setup.stage, w).members.reduce((v, m) => v + m.count, 0),
      0,
    ),
  }
  r.wall = unit(setup.wall, 180, 580)
  r.wall.born = -25
  deal('recruit')
  return r
}
function rnd() {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0
  return r.seed / 4294967296
}
function pick(a) {
  return a[Math.floor(rnd() * a.length)]
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function options(a) {
  let ids = [],
    edits = Object.entries(a.talents)
      .filter((x) => x[1])
      .flatMap(([id]) => raw['hero_' + a.id + '_talent'][id].upgrade_options_change)
  for (let l of branches(a.id)) {
    let has = (k) => a.skills.includes(k),
      access = (k) => edits.reduce((n, [id, d]) => (id == k ? n + d : n), 0),
      add = (k, tier, base = k) => {
        if (!has(k)) ids.push({ i: a.id, k, tier, base })
      }
    let sub = (k, index, tier) => {
      let n = access(l.plus[index]) > 0 || access(k) < 0 ? l.plus[index] : k
      add(n, tier, k)
    }
    if (!has(l.base) && !has(l.plus[0])) sub(l.base, 0, 0)
    else if (!l.alternatives.every(has)) l.alternatives.forEach((k) => add(k, 1))
    else if (!has(l.follow) && !has(l.plus[1])) sub(l.follow, 1, 2)
    else if (!has(l.unlock) && !has(l.plus[2]) && (access(l.unlock) > 0 || access(l.plus[2]) > 0))
      sub(l.unlock, 2, 3)
  }
  return ids
}
function deal(kind, reroll = false) {
  let count = kind == 'single' ? 1 : 3,
    list,
    pref = []
  if (kind == 'recruit') {
    list = r.setup.book
      .filter((x) => !r.party.some((a) => a.id == x.id))
      .map((x) => ({ i: x.id, k: x.passive, tier: 0 }))
    // First-run tutorial examples. Subsequent ordinary draws are seeded.
    if (!reroll && !r.setup.retry && r.party.length === 0) pref = r.stage === 1 ? [2, 11, 5] : [2, 13, 8]
    if (!reroll && !r.setup.retry && r.party.length === 1) {
      if (r.stage === 1 && r.party[0].id === 11) pref = [10, 2, 13]
      if (r.stage === 2 && r.party[0].id === 2) pref = [11, 13, 5]
    }
    if (!reroll && r.stage === 2 && r.setup.firstRetry) {
      if (!r.party.length) pref = [5, 11, 2]
      if (r.party.length === 1 && r.party[0].id === 5) pref = [2, 13, 1]
    }
  } else if (kind == 'blessing') {
    list = range(42)
      .map((x) => ({ i: 0, k: 845 + x, tier: 1 }))
      .filter((x) => !r.bless.includes(x.k))
    if (!reroll && r.stage == 2 && !r.bless.length) pref = [851, 859, 866]
  } else {
    list = r.party.flatMap(options)
    // L2949–2955 covers this specific tutorial pairing. Still draw from
    // eligible lines and preserve the RNG consumed by the ordinary deal.
    if (
      kind === 'skill' &&
      !reroll &&
      !r.setup.retry &&
      r.stage === 1 &&
      r.step === 3 &&
      r.party[0]?.id === 11 &&
      r.party[1]?.id === 13
    )
      pref = [1077, 1089, 1081]
    if (!list.length) return deal('blessing')
  }
  list = shuffle(list)
  if (pref.length) {
    const rank = (c) => {
      const n = pref.indexOf(kind === 'recruit' ? c.i : c.k)
      return n < 0 ? pref.length : n
    }
    list.sort((a, b) => rank(a) - rank(b))
  }
  if (reroll && kind === 'skill') {
    const luck = Math.max(...r.party.map((a) => a.luck || 0))
    // Prefer a legal next tier, without granting an unlearned prerequisite.
    for (let i = 0; i < count && i < list.length; i++)
      if (luck && rnd() * 100 < luck) {
        let j = list.findIndex((c, n) => n >= count && c.tier === list[i].tier + 1)
        if (j >= 0) [list[i], list[j]] = [list[j], list[i]]
      }
  }
  r.kind = kind
  r.hand = list.slice(0, count)
}
function input(type, v) {
  if (!r || r.done) return false
  if (type === 'offer' && r.replay && r.hand) {
    // Imported decision traces carry the actual hand alongside each pick.
    r.hand = v
    return true
  }
  if (type == 'chest') {
    if (r.hand || !r.chests[v]) return false
    r.chests.splice(v, 1)
    deal('single')
  } else if (type == 'refresh') {
    if (!r.hand || !r.refresh || r.kind == 'single') return false
    r.refresh--
    deal(r.kind, true)
  } else if (type == 'pick' || type == 'all') {
    if (
      !r.hand ||
      (type == 'all' && (!r.all || ['single', 'recruit'].includes(r.kind))) ||
      (type == 'pick' && !r.hand[v])
    )
      return false
    if (type == 'all') r.all--
    for (let c of type == 'all' ? r.hand : [r.hand[v]]) {
      if (r.kind == 'recruit') {
        let pos = [
          [180, 389],
          [180, 459],
          [100, 412],
          [260, 412],
        ][r.party.length]
        let a = unit(
          r.setup.book.find((h) => h.id == c.i),
          ...pos,
        )
        a.joined = r.t
        r.party.push(a)
        spark(a, 'ring', 50, '#74ffbe')
      } else if (!c.i) r.bless.push(c.k)
      else {
        let a = r.party.find((x) => x.id == c.i)
        a.skills.push(c.k)
        if (c.base && c.k != c.base) a.skills.push(c.base)
        attributes(a)
        if ([992, 1012].includes(c.k) && alive(a)) {
          summon(a, a, c.k === 1012 ? 0.4 : 0.3, 20, 'copy')
          a.cool[992] = r.t + 600
        }
        spark(a, 'ring', 60, '#ffed89')
      }
    }
    r.hand = null
    if (!r.w) nextWave()
    let brewer = r.party.find((x) => x.id == 6)
    if (brewer && !brewer.skills.length) {
      r.kind = 'skill'
      r.hand = options(brewer).slice(0, 3)
    }
  } else if (type == 'pass' && r.party.length && r.hand) r.hand = null
  else if (type == 'exit') {
    if (!r.replay) r.log.push([r.t, type, v])
    finish(false)
    return true
  } else return false
  if (!r.replay) r.log.push([r.t, type, v])
  return true
}
function nextWave() {
  let w = (r.wave = wave(r.stage, ++r.w))
  r.start = r.t
  r.q = []
  let ids = shuffle(w.members.flatMap((m) => Array(m.count).fill(m.unit))),
    lanes = shuffle([...w.lanes])
  ids.forEach((id, j) =>
    r.q.push({
      id,
      at: Math.round((j * w.spawnSpanSeconds * 60) / (ids.length - 1)),
      x: 360 * lanes[j % lanes.length],
    }),
  )
  r.banner = ids.some((i) => E(i).boss) ? 'Boss wave' : 'Wave ' + r.w
  sfx(r.banner === 'Boss wave' ? 'boss' : 'wave')
}
// S2 has two recorded progress anchors. Interpolation is an authored
// estimate, independent of the combat schedule and of the reward fixtures.
function progress(run) {
  if (run.stage === 1) return Math.min(99, Math.floor((100 * run.kills) / run.total))
  let anchors = [
    [1, 0],
    [9, 30],
    [17, 54],
    [30, 99],
  ]
  for (let j = 1; j < anchors.length; j++) {
    let [a, x] = anchors[j - 1],
      [b, y] = anchors[j]
    if (run.w <= b) return Math.max(0, Math.floor(x + ((run.w - a) * (y - x)) / (b - a)))
  }
  return 99
}
function finish(won) {
  if (r.done) return
  r.done = true
  r.won = won
  r.percent = won ? 100 : progress(r)
  if (r.replay || r.setup.noFire) return
  r.previous = p.best[r.stage]
  const pc = r.percent,
    s = r.stage
  // Clip vmxsny611cb1a6f shows one voluntary exit, including the wallet
  // delta. Its repeat policy is unknown. Bank each observed bundle once.
  const earlyExit = s === 2 && pc === 30 && r.wall.hp > 0 && !p.exitBundle
  const bundle = earlyExit
    ? { gold: 169, expIcons: [2, 13], expOwners: [8, 10], stones: [3, 4] }
    : r.previous < pc
      ? rule['clear-loot'].fixtures.find((x) => x.stage === s && x.progress === pc)
      : null
  const fallback = rule['clear-loot'].fallback
  r.gold = bundle?.gold ?? Math.floor((fallback.goldByStage[s - 1] * pc) / 100)
  r.exp = bundle
    ? bundle.expIcons.map((n, i) => [bundle.expOwners[i], n])
    : pc
      ? [[pick(r.party)?.id || 5, Math.floor((fallback.heroXpByStage[s - 1] * pc) / 100)]]
      : []
  r.extra = bundle?.stones || []
  r.exitBundle = earlyExit
  settle()
}
function settle() {
  if (!r.done || r.replay || r.setup.noFire || r.granted) return
  r.granted = true
  if (r.exitBundle) p.exitBundle = true
  p.grants++
  p.best[r.stage] = Math.max(p.best[r.stage], r.percent)
  p.gold += r.gold
  for (let [id, n] of r.exp) p.heroes[id].exp += n
  p.stones.push(...r.extra)
  p.history.unshift({
    setup: r.setup,
    log: r.log,
    percent: r.percent,
    party: r.party.map((a) => a.id),
    skills: r.party.map((a) => [a.passive, ...new Set(a.skills)]),
    t: r.t,
    bless: r.bless,
  })
  p.history.length = Math.min(12, p.history.length)
  save()
  sfx(r.won ? 'win' : 'loss')
}

// The pack quote on a cleared course is an authored offline path. No first-clear
// flags, milestone, replay log or record are granted for a repeat.
function blitzQuote(stage) {
  if (stage > 2 || !clear() || (!p.full && p.best[stage] < 100)) return null
  return {
    stage,
    energy: rule['instant-run'].cost,
    gold: rule['clear-loot'].fallback.goldByStage[stage - 1],
    exp: null,
  }
}
function runBlitz(stage) {
  let q = blitzQuote(stage)
  if (!q || p.run || p.energy < q.energy) return null
  let xp = q.exp || [[pickLocal(unlocked), rule['clear-loot'].fallback.heroXpByStage[stage - 1]]]
  regen()
  if (p.energy >= 30) p.clock = Date.now()
  p.energy -= q.energy
  p.gold += q.gold
  for (let [i, n] of xp) p.heroes[i].exp += n
  p.daily.runs = (p.daily.runs || 0) + 1
  save()
  return [['p1', q.gold], ...xp.map(([i, n]) => ['h' + i, n + ' XP'])]
}
