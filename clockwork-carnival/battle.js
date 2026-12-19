'use strict'
const hz = D.clocks[0],
  dt = 1 / hz,
  dist = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const types = by([...D.bodyBottom, ...D.bodyTop, ...D.components.bee, ...local.extraBodies], '_src'),
  sideBodies = [bodies, by(D.bodyTop, 'unitType')],
  behavior = by([...D.actsBottom, ...D.actsTop, ...D.components.melee, ...local.extraActions], '_src'),
  hooks = by(D.components.captain, '_src'),
  aiCounts = by(D.ai.slice(0, 20), 'column0'),
  tendency = by(D.ai.slice(20, 46), 'Name'),
  synergy = by(D.ai.slice(46), 'Name')
let M,
  instant = false,
  fx = [],
  kick = 0
function effect(kind, a, n = 0, b = null) {
  if (!instant) fx.push({ kind, x: a.x, y: a.y, side: a.side, n, b, age: 0, art: a.art })
}
function tone(k) {
  if (!instant) sound(k)
}
function bandAt(n, rank) {
  return D.bands.find((x) => (rank ? x.ELOMax > 0 && x.ELOMax >= n : x.TrophyMax >= n)) || D.bands.at(-1)
}
function stats(form, lv, mp = 0, b = {}) {
  let f = forms[form],
    t = U[f.base],
    earned = t.track.filter((x) => mp >= x.gate)
  let bonus = (k) => 1 + sum(earned.filter((x) => x.kind === k).map((x) => x.value))
  return {
    hp:
      Number((curve(t.curve.Health, lv) * bodies[form].healthMultiplierToBaseClass).toPrecision(15)) *
      bonus('UnitHealth') *
      (1 + (b.HealthBonus || 0)),
    dmg:
      Number((curve(t.curve['Base Damage'], lv) * bodies[form].damageMultiplierToBaseClass).toPrecision(15)) *
      bonus('UnitDamage') *
      (1 + (b.DamageBonus || 0)),
    display: curve(t.curve['Display Damage'], lv) * bonus('UnitDamage') * (1 + (b.DamageBonus || 0)),
    period:
      f.base === 13 ? D.clocks[127] / hz : f.behaviorSeconds || ticks[form]?.seconds || f.displaySeconds,
  }
}
function eligible(c, n) {
  return (
    !c.RequiresUnit ||
    c.UnitRequirements[c.IsEveryRequirementNecessary ? 'every' : 'some'](
      (r) => (n[r.UnitType] || 0) >= r.MinAmount && (n[r.UnitType] || 0) <= r.MaxAmount,
    )
  )
}
function hand(m, s) {
  let a = []
  for (let id of m.decks[s]) {
    let track = U[id].track,
      mp = s ? m.masteries[id] : P.mp[id],
      locked = track.filter((x) => x.kind === 'Card' && x.gate > mp)
    for (let c of pools[id + m.phase])
      if (eligible(c, m.count[s]) && !locked.some((x) => x.value === c.label)) a.push(c)
  }
  let h = []
  while (h.length < flow.numberOfCardsToChooseFrom && a.length) {
    let c = weighted(a, (c) => Math.max(1, c.w + (m.offsets[s][c.cardEffect] || 0)))
    a.splice(a.indexOf(c), 1)
    h.push(c)
  }
  return h
}
function applyCard(n, c) {
  if (!c) return
  let p = c.parent ?? c.UnitRequirements[0]?.UnitType,
    x = n[p] || 0,
    t = c.UnitType
  if (c.cardEffect === 2) n[p] = x * c.Multiplier
  else if (!c.cardEffect) n[t] = (n[t] || 0) + roll(c.MinAmount, c.MaxAmount)
  else {
    let k = c.cardEffect === 3 ? c.Multiplier : 1
    n[t] = (n[t] || 0) + Math.floor(x / k)
    n[p] = x % k
  }
}
function rivalPick(m) {
  let list = hand(m, 1)
  const scores = list.map((c) => {
    let t = U[c.base],
      cnt = m.count[1][c.parent ?? c.base] || 0,
      row = tendency[c.ai.AiTendencyModifierId],
      mod =
        sum(m.decks[0].map((id) => row?.[U[id].g.Name] || 0)) +
        sum(c.ai.FriendlyUnitAiTendencyModifiers.map((x) => x.Amount * (m.count[1][x.UnitType] || 0)))
    return (
      ((aiCounts[c.ai.AiUnitCountId]?.[Math.min(24, cnt)] || 0) * cardAI.UnitCountWeight +
        mod * cardAI.TendencyWeight +
        m.levels[c.base] * cardAI.LevelWeight) *
      cardAI[rarities[t.g.Rarity] + 'Multiplier']
    )
  })
  let max = Math.max(...scores)
  if (m.smart < 0 && policy.neutralNegative) return pick(list)
  if (!D.constants[8])
    return weighted(list, (c) => Math.max(1, D.constants[1] + scores[list.indexOf(c)] * m.smart))
  return weighted(list, (c) =>
    Math.exp(((scores[list.indexOf(c)] - max) * Math.log(m.smart + D.constants[2])) / D.constants[1]),
  )
}
function opponent(b, rank) {
  let deck = [],
    pool = T.filter(
      (t) =>
        t.starter ||
        (t.tickets + provider['extraTrophyRequirementFor' + rarities[t.g.Rarity]] <= P.best &&
          t.availability === 1),
    )
  while (deck.length < D.constants[0]) {
    let t = weighted(pool, (t) => {
      let n = t.g.Name,
        q = sum(deck.map((id) => synergy[n]?.[U[id].g.Name] || 0)),
        bias = sum(P.deck.map((id) => tendency[n]?.[U[id].g.Name] || 0))
      return (
        b[rarities[t.g.Rarity] + 'Multiplier'] *
        deckAI[rarities[t.g.Rarity] + 'Multiplier'] *
        Math.max(1, 100 + deckAI.TendencyWeight * bias + deckAI.SynergyWeight * q)
      )
    })
    pool.splice(pool.indexOf(t), 1)
    deck.push(t.type)
  }
  return deck
}
function opponentWindow(b, rank) {
  const a = D.arenas[P.arena],
    range = rank
      ? ladder().eloDifferenceRange
      : { x: a['Trophy Difference Range Min'], y: a['Trophy Difference Range Max'] }
  const rating = rank ? P.elo : P.tickets
  const diff = policy.opponentDifference
    ? roll(
        Math.max(-rating, range.x),
        Math.min((rank ? D.profiles[8].maxElo : resource.ResourceXp.m_Limit) - rating, range.y),
      )
    : 0
  const power = roll(b.CollectionPowerMin, b.CollectionPowerMax),
    bits = roll(b.BitMin, b.BitMax)
  return { power, bits, diff, rating: rating + diff }
}
function offsetPick(m, side, chosen) {
  if (!policy.useOffsets || !chosen) return
  const gain = flow.draftWeightOffsetGain,
    loss = flow.draftWeightOffsetLoss
  gain.keyData.forEach((key, i) => {
    m.offsets[side][key] =
      (m.offsets[side][key] || 0) + (chosen.cardEffect === key ? -loss.valueData[i] : gain.valueData[i])
  })
}
function start(rank = false, team = P.deck, rival = null) {
  let arena = P.arena,
    b = bandAt(rank ? P.elo : P.tickets, rank),
    prefix = rank ? 'RankedLevel' : 'NormalLevel',
    enemy = rival || opponent(b, rank)
  const profile = opponentWindow(b, rank)
  kick = 0
  let m = (M = {
    serial: P.played + 1,
    packing: 0,
    ranked: rank,
    arena,
    band: b,
    phase: P.late ? 'Late' : 'Early',
    profile,
    diff: profile.diff,
    offsets: [{}, {}],
    smart: D.constants[8]
      ? roll(b.AISmartnessExpoMin, b.AISmartnessExpoMax)
      : roll(b.AISmartnessMin, b.AISmartnessMax),
    levels: {},
    masteries: {},
    decks: [[...team], enemy],
    count: [{}, {}],
    hp: [flow.maxLives, flow.maxLives],
    round: 1,
    loser: -1,
    charges: {},
    troops: [],
    missiles: [],
    state: 'draft',
    elapsed: 0,
    buff: buffs(),
    survive: [],
    uid: 0,
    rival: pick(['Cora', 'Jules', 'Nix', 'Poppy', 'Otto', 'Vesper', 'Milo', 'Lumi']),
  })
  for (let id of enemy) {
    const t = U[id],
      max = b[prefix + 'Max']
    let lv = roll(b[prefix + 'Min'], max)
    while (lv > t.price.start && sum(t.price.bits.slice(0, lv - t.price.start)) > profile.bits) lv--
    m.levels[id] = Math.max(t.price.start, lv)
    const limit = provider['levelForMaxMastery' + rarities[t.g.Rarity]]
    const cap = Math.min(provider.maximumUnitMastery, t.track.length)
    const gate = t.track[Math.max(0, cap - 1)].gate
    m.masteries[id] =
      lv >= limit.y ? gate : Math.min(gate, profile.bits, profile.power * policy.masteryPerPower)
    if (lv >= limit.x && lv < limit.y)
      m.masteries[id] = Math.max(m.masteries[id], Math.round((gate * (lv - limit.x)) / (limit.y - limit.x)))
  }
  m.enemyCharges = {}
  if (policy.enemyCues) for (let id of P.cues) if (id) m.enemyCharges[id] = U[id].raw.Charge
  for (let id of P.cues) if (id) m.charges[id] = U[id].raw.Charge
  fx = []
  deal(m)
  return m
}
function deal(m) {
  m.phase = (policy.phaseAt != null ? m.round >= policy.phaseAt : P.late) ? 'Late' : 'Early'
  m.energy = [policy.cueEnergy, policy.cueEnergy]
  m.draw = drawCue(m, 0)
  m.enemyCue = drawCue(m, 1)
  m.state = 'draft'
  m.step = m.loser === 0 ? 0 : 1
  m.chosen = null
  m.cue = null
  m.timer = D.config[6].waitForSeconds
  m.hand = hand(m, 0)
  m.shown = false
  if (m.loser === 1) {
    let c = rivalPick(m)
    applyCard(m.count[1], c)
    offsetPick(m, 1, c)
  }
  formRanks(m)
}
function commit(m, i, auto = false) {
  if (m.state !== 'draft' || !m.hand[i]) return false
  m.chosen = i
  m.state = 'pick'
  m.age = 0
  m.auto = auto
  tone('select')
  return true
}
// The renderer needs the old rows until both teams finish moving. formRanks
// consumes the old list and sets the new combat coordinates immediately.
const pickOrigins = new WeakMap()
const revealAt = 1.62
function put(m) {
  if (m.shown) return
  m.shown = true
  applyCard(m.count[0], m.hand[m.chosen])
  offsetPick(m, 0, m.hand[m.chosen])
  m.answer = m.step ? rivalPick(m) : null
  offsetPick(m, 1, m.answer)
  if (m.answer) applyCard(m.count[1], m.answer)
  const before = { troops: m.troops.slice(), scale: crowdScale(m) }
  formRanks(m)
  pickOrigins.set(m.troops, before)
  tone(m.hand[m.chosen].cardEffect ? 'upgrade' : 'spawn')
}
function formArt(t, tier) {
  if (!t) return 27
  if (tier <= 0) return t.art
  if (tier === 2) return t.art < 4 ? 92 + t.art : 96 + t.art - 4
  return t.art < 4 ? 28 + t.art : 64 + t.art
}
function actor(m, s, type, x, y, base = forms[type]?.base ?? type, from = null, component = null) {
  let b = component || sideBodies[s][type] || bodies[type] || bodies[base],
    t = U[base],
    lv = from?.lv || (s ? m.levels[base] : P.lv[base]) || 1
  let f = forms[type],
    a = behavior[b?.unitBehaviour?.id] || {},
    config = hooks[a.config?.id],
    summon = { 98: 1, 99: 0, 103: 2, 105: 3, 107: 4 }[type],
    q = D.summons[summon]
  let z = f
    ? stats(type, lv, s ? m.masteries[base] : P.mp[base], s ? {} : m.buff)
    : {
        hp: q ? curve(q.Health, lv) : b.health * 1.1 ** (lv - 1),
        dmg: q ? curve(q['Base Damage'], lv) : b.damage * 1.1 ** (lv - 1),
        period: ticks[type]?.seconds || 0.8,
      }
  if (!f && !q && forms[base]) {
    const parent = stats(base, lv, s ? m.masteries[base] : P.mp[base], s ? {} : m.buff)
    z.hp = parent.hp * b.healthMultiplierToBaseClass
    z.dmg = parent.dmg * b.damageMultiplierToBaseClass
  }
  let tier = Math.max(0, t?.forms?.indexOf(type) || 0),
    art =
      { 14: b.damageMultiplierToBaseClass > 1 ? 119 : 118, 98: 14, 99: 1, 103: 26, 105: 5, 107: 6 }[type] ??
      formArt(t, tier)
  let u = {
    initialDmg: z.dmg,
    dealt: 1,
    received: 1,
    transforms: timersFor(b._src),
    emitter: local.UnitSpawnerComponent[b._src]?.[0],
    onDamage: local.SpawnUnitOnDamage[b._src]?.[0],
    aura: local.AreaOfEffectComponent[b._src]?.[0],
    auraIn: 0,
    covered: [],
    trail: local.PeriodicPuddleSpawnerComponent[b._src]?.[0],
    trailTime: 0,
    lifetime: Infinity,
    emitIn: Infinity,
    hp: z.hp,
    dmg: z.dmg,
    period: z.period,
    shots: 0,
    ox: 0,
    oy: 0,
    target: null,
    dot: 0,
    burn: 0,
    revive: 0,
    pool: 0,
    last: 0,
    art,
    tier,
    lv,
    type,
    base,
    b,
    a,
    side: s,
    x,
    y,
    uid: ++m.uid,
    top: z.hp,
    range: (f?.range || b.attackRange || 2) * 11,
    speed: Math.min((f?.speed ?? b.maxSpeed) * 11.4, 79),
    vel: 0,
    face: s ? -1 : 1,
    aimX: 0,
    aimY: s ? 1 : -1,
    turnAt: 0,
    stride: 0,
    drawTime: 0,
    age: 0,
    cool: 0,
    flash: 0,
    swipe: 0,
    refresh: 0,
    stun: 0,
    wind: 0,
    moving: false,
    sub: !!from,
    spawn: a.firstSpawnDelay ?? Infinity,
    config,
    hook: config ? config.FirstCastDelay + (rand() * 2 - 1) * config.FirstCastDelayVariance : Infinity,
    hiveTick: 0,
    wait: 0,
    pushX: 0,
    pushY: 0,
    drift: 0,
    warp:
      a.teleportStartDelayMin != null
        ? a.teleportStartDelayMin + rand() * (a.teleportStartDelayMax - a.teleportStartDelayMin)
        : Infinity,
    mitigate: 1,
  }
  const killer = local.DelayedUnitKillerComponent[b._src]?.[0]
  if (killer) u.lifetime = between(killer.killDelayMinMax)
  if (u.emitter) u.emitIn = between(u.emitter.spawnDelay)
  u.initialSpeed = u.speed
  return u
}
// Existing combat and save data use sparse indices for the three forms.
function baseArt(i) {
  if (i >= 118) return i - 90
  if (i >= 92) return i - 92
  if (i >= 64) return i - 64
  if (i >= 28) return i - 28
  return i
}
// Index by the costume, since summons and upgraded forms have separate unit IDs.
// Keep these proportions out of actorSize(), which also sets projectile origins.
const castScale = [
  1.16, 1.01, 0.94, 1.10, 1.18, 0.96, // Beetle through Pin Dancer
  0.94, 1.29, 1.03, 1.14, 1.05, 0.99, // Wax Twins through Long Lens
  1.16, 1.04, 1.1, 1.18, 1, 1.17,     // Shell Waltzer through Velvet Maw
  1.04, 1.12, 1.21, 0.98, 1.1, 1.04, // Mirror Spy through Lace Loom
  1.22, 1.13, 1.17, 1.17, 0.94, 1,    // Drake, Hookmaster, sentries and drones
]
function actorSpan(u) {
  return actorSize(u) * (castScale[baseArt(u.art)] ?? 1)
}
function crowdScale(m) {
  const count = m.troops.length
  // Recover the space reserved for unusually deep formations as units leave.
  return Math.max(0.8, 1.24 + 0.31 * clamp((65 - count) / 45, 0, 1) - m.packing * count)
}
function footRadius(span) {
  return clamp(span * 0.45 + 0.85, 9.005, 15)
}

// Build lines from the front to the back. Keep types together when there is
// space, then pack short lines together in deployment order for large armies.
function rankRows(units, scale, compact = false, gapFor) {
  const rows = []
  const limits = D.config[24].rows
  const width = 284
  let row
  for (const u of units) {
    const span = actorSpan(u) * scale
    // Visual rows can add a different offset for each team and upgrade.
    // Mixed neighbors each contribute half their pitch.
    const gap = gapFor?.(u, scale)
    const pitch = Math.max(18.81, span * 0.9 + 2.5) + (gap?.x ?? 0)
    const halfHeight = Math.max(span * 0.96 + 2.5, 18.5) / 2
    if (
      !row ||
      (!compact && row.type !== u.type) ||
      row.units.length >= row.limit ||
      row.width + (row.last + pitch) / 2 > width
    ) {
      row = { type: u.type, units: [], width: 0, front: 0, rear: 0, limit: limits[rows.length % limits.length] }
      rows.push(row)
    }
    if (row.units.length) row.width += (row.last + pitch) / 2
    row.last = pitch
    // Top and bottom are screen edges. Red deploys toward the bottom.
    const top = gap?.top ?? 0, bottom = gap?.bottom ?? 0
    row.front = Math.max(row.front, halfHeight + (u.side ? bottom : top))
    row.rear = Math.max(row.rear, halfHeight + (u.side ? top : bottom))
    u.x = row.width
    row.units.push(u)
  }
  let depth = 0
  for (let j = 0; j < rows.length; j++) {
    if (j) depth += rows[j - 1].rear + rows[j].front
    rows[j].offset = depth
  }
  if (!compact && depth > 180) return rankRows(units, scale, true, gapFor)
  return { rows, depth }
}
function placeRows({ rows, depth }, side) {
  const fit = depth > 192 ? 192 / depth : 1
  for (const row of rows) {
    const y = (side ? 182 : 598) + (side ? 1 : -1) * (depth - row.offset) * fit
    for (const u of row.units) {
      u.x += 180 - row.width / 2
      u.y = y
    }
  }
}
function formRanks(m) {
  const old = m.troops
  m.troops = []
  for (let side = 0; side < 2; side++) {
    const counts = m.count[side]
    const ids = Object.keys(counts)
      .map(Number)
      .sort((a, b) => order[a].DeploymentOrder - order[b].DeploymentOrder)
    for (const id of ids)
      for (let i = 0; i < counts[id]; i++) m.troops.push(actor(m, side, id, 0, 0))
  }
  const teams = [0, 1].map(side => m.troops.filter(u => u.side === side))
  m.packing = 0
  const normal = crowdScale(m)
  let scale = normal, ranks
  // Fit late waves before the first collision pass, so a packed back row
  // doesn't get pushed through the front line when the countdown ends.
  for (;;) {
    ranks = teams.map(units => rankRows(units, scale))
    if (scale <= 0.8 || ranks.every(r => r.depth <= 192)) break
    scale = Math.max(0.8, scale - 0.04)
  }
  m.packing = (normal - scale) / Math.max(1, m.troops.length)
  ranks.forEach((rank, side) => {
    placeRows(rank, side)
    rank.rows.forEach(row => {
      row.units.forEach((u, i) => {
        u.footRadius = footRadius(actorSpan(u) * scale)
        const idx = m.state === 'pick'
          ? old.findIndex(v => v.type === u.type && v.side === side && v.hp > 0)
          : -1
        if (idx >= 0) {
          const v = old.splice(idx, 1)[0]
          u.age = 1
          u.ox = v.x - u.x
          u.oy = v.y - u.y
        } else {
          u.age = -i * 0.025 - (side && m.state === 'pick' ? 0.49 : 0)
          if (m.state === 'pick') {
            u.arrival = true
            u.ox = side ? (180 - u.x) * 0.16 : 65 + 115 * m.chosen - u.x
            u.oy = side ? -23 : 453 - u.y
          }
        }
      })
    })
  })
}
function flash(u) {
  u.flash = 0.105
  effect('spark', u)
}
function hurt(m, u, d, a, forced = false) {
  if (!u || u.hp <= 0 || m.noFire) return
  if (!forced && u.b.isInvincible) return
  if (!forced) d *= u.mitigate * u.received
  if (d <= 0) return
  if (!forced) m.lastDamage = m.frame
  if (u.onDamage && !forced) {
    summonComponent(m, u, u.onDamage.unitToSpawn)
    u.onDamage = null
  }
  u.hp -= d
  const angle = a ? Math.atan2(u.y - a.y, u.x - a.x) : u.uid * 2.4
  const force = clamp((d / u.top) * 16, 2, 10)
  u.pushX = Math.cos(angle) * force
  u.pushY = Math.sin(angle) * force
  u.flash = 0.092
  if (!instant && (!u.sparkAt || m.frame >= u.sparkAt)) {
    effect('impact', u, angle, force)
    u.sparkAt = m.frame + 3
  }
  tone('hit')
  if (d > u.top * 0.48) effect('number', u, Math.round(d))
  if (a?.base === 68 && a.hp > 0) a.hp = Math.min(a.top, a.hp + d * a.a.lifeStealPercentOfDamage)
  if (u.hp <= 0) {
    if (u.revive) {
      u.hp = u.top * u.revive
      u.revive = 0
      u.age = 0
      return
    }
    effect('fall', u, angle, u.b.unitBehaviour?.selfDestruct && u.swipe > 0 ? { burst: true } : null)
    effect('smoke', u, angle)
    if (u.a.unitToSpawn)
      for (let child of m.troops)
        if (child.owner === u) {
          child.hp = 0
          effect('smoke', child, angle)
        }
    tone('break')
    if (u.last) {
      let v = u.last
      u.last = null
      blast(m, u, v, 42)
    }
    if (u.pool) m.zones.push({ x: u.x, y: u.y, side: u.side, age: 0, damage: u.pool })
    for (let ref of u.b.spawnUnitsOnDeath || []) {
      const component = types[ref.id]
      if (!component) continue
      const id = component.unitType
      let c = actor(
        m,
        u.side,
        id,
        u.x + roll(-8, 8),
        u.y + roll(-6, 6),
        forms[id]?.base ?? u.base,
        u,
        component,
      )
      c.wait = u.b.spawnUnitsOnDeathDelay
      c.age = -c.wait
      m.troops.push(c)
    }
  }
}
function blast(m, u, d, r) {
  effect('boom', u, r)
  if (!instant) kick = 9
  tone('boom')
  for (let v of m.troops) if (v.side !== u.side && v.hp > 0 && dist(u, v) < r * r) hurt(m, v, d, u)
}
function cueWeight(m, id, side = 0) {
  const c = U[id].cast,
    charges = side ? m.enemyCharges : m.charges
  if (!(charges[id] > 0)) return 0
  const matches = c.unitSynergies.filter((t) => m.decks[side].includes(t)).length
  const count = sum(Object.values(m.count[1 - side]))
  return (
    c.drawWeightPerRound[Math.min(6, m.round - 1)] * (1 + matches * 0.1) + count * c.OpponentUnitCountModifier
  )
}
function drawCue(m, side) {
  const ids = Object.keys(side ? m.enemyCharges : m.charges)
    .map(Number)
    .filter((id) => cueWeight(m, id, side) > 0)
  if (ids.length && m.energy[side]) return weighted(ids, (id) => cueWeight(m, id, side))
}
function selectCue(m, id) {
  if (m.draw !== id || !m.energy[0] || !m.charges[id] || m.cue || m.state !== 'draft') return false
  m.cue = id
  m.energy[0]--
  m.charges[id]--
  return true
}
function cast(m, side = 0) {
  for (let v of m.survive) if (v.side === side) m.troops.push(actor(m, side, v.type, v.x, v.y, v.base, v))
  const id = side ? m.enemyCue : m.cue
  if (!id) return
  if (side) {
    m.enemyCharges[id]--
    m.energy[1]--
  }
  tone('upgrade')
  let s = U[id],
    idx = id - 120,
    lv = side ? Math.max(s.price.start, Math.round(sum(Object.values(m.levels)) / 4)) : P.lv[id],
    a = curve(s.raw.Effect1, lv),
    b = curve(s.raw.Effect2, lv),
    friends = m.troops.filter((u) => u.side === side),
    foes = m.troops.filter((u) => u.side !== side),
    c = s.cast
  if (c.unitType != null) {
    for (let j = 0; j < c.amount; j++)
      m.troops.push(actor(m, side, c.unitType, 92 + j * 44, side ? 257 : 523, c.unitType, { lv }))
  } else if (idx === 2)
    foes
      .slice(0, Math.round(a))
      .forEach((u, i) => m.casts.push({ at: i * c.timeBetweenKills, u, d: b, art: 50 }))
  else if (idx === 4 && foes.length)
    for (let j = 0; j < c.projectileCount; j++)
      m.casts.push({ side, at: j * c.delayBetweenBombs, u: pick(foes), d: b, art: 52 })
  else if (idx === 5) for (let u of foes) m.casts.push({ at: 0, u, d: a, art: 53 })
  else if (idx === 6)
    for (let j = 0; j < Math.round(b); j++)
      m.zones.push({
        x: roll(38 + c.margin * 11, 322 - c.margin * 11),
        y: 390 + (j % 2 ? 1 : -1) * 11 * between(c.distanceFromMiddle),
        mine: true,
        damage: a,
        side,
        age: -j * c.delayBetweenMines,
      })
  else {
    const filter = c.targetFilter
    let pool = (c.targetOpponent ? foes : friends).filter((u) => idx !== 12 || (u.tier < 2 && forms[u.type]))
    let count = filter?.limitUnitCount ? Math.round(curve(filter.unitCountLimitFormula, lv)) : pool.length
    if (!pool.length && policy.refundEmpty) {
      m.energy[side]++
      ;(side ? m.enemyCharges : m.charges)[id]++
    }
    for (let i = 0; i < count && pool.length; i++) {
      const u = pool.splice(roll(0, pool.length - 1), 1)[0]
      if (filter?.unitChanceFormula && rand() * 100 >= curve(filter.unitChanceFormula, lv)) continue
      m.casts.push({
        u,
        at: (c.upgradeDelay ?? c.activationTime ?? 0) + i * (c.delayBetweenUnits || 0),
        apply() {
          if (u.hp <= 0) return
          if (idx === 3) u.dmg *= a
          if (idx === 10 || idx === 11) u.mitigate = a
          if (idx === 11) u.speed *= b
          if (idx === 12) Object.assign(u, actor(m, side, U[u.base].forms[u.tier + 1], u.x, u.y))
          if (idx === 13) u.revive = a
          if (idx === 14) u.pool = a
          if (idx === 15) u.last = a
          effect('buff', u, s.art, u)
          tone('charge')
        },
      })
    }
  }
}
function fight(m) {
  m.state = 'fight'
  m.age = 0
  m.frame = 0
  m.lastDamage = 0
  m.nextWatch = Math.ceil(hz * local.UnitManager.watchdogDelay)
  m.casts = []
  m.zones = []
  m.missiles = []
  cast(m)
  cast(m, 1)
  tone('bell')
}
function actorSize(u) {
  return (u.sub ? 15 : 19) + u.tier * 2 + (u.base === 15 ? 2 : 0)
}
function releasePoint(u) {
  let size = actorSize(u)
  return {
    x: u.x + u.aimX * size * 0.55,
    y: u.y + 7 - size * (u.base === 1 ? 0.53 : 0.42) + u.aimY * size * 0.55,
    side: u.side,
  }
}
function attack(m, u, v) {
  let a = u.a,
    b = u.b,
    base = u.base,
    d =
      u.dmg *
      u.dealt *
      (b.criticalDamageChance && rand() < b.criticalDamageChance ? b.criticalDamageMultiplier : 1)
  u.swipe = 0.18
  tone(u.range > 40 ? 'shoot' : 'hit')
  if (a.spawnOnAttack && explosion(m, u, d, a.spawnOnAttack.name)) return
  if (b.unitBehaviour?.selfDestruct) {
    hurt(m, u, u.hp, null, true)
    if (base === 19) m.zones.push({ x: u.x, y: u.y, side: u.side, age: 0, damage: d / 3 })
    const kind = {
      3: 'TNT',
      8: 'TNT',
      27: 'TNT',
      9: 'TNT Baby',
      104: 'Nuke',
      19: 'ToxicBarrel',
      37: 'ToxicBarrel Small',
      41: 'ToxicBarrel3',
    }[u.type]
    const event = 'VFX Explosion Unit ' + kind
    if (!explosion(m, u, d, event + (u.side ? ' Opponent' : ''))) explosion(m, u, d, event)
    return
  }
  if (base === 71 || base === 80) {
    if (!v.sub && v.hp <= d) {
      v.side = u.side
      v.hp = v.top * a.possessedUnitHealthPercent
      v.target = null
      v.sub = true
      effect('spark', v)
      if (base === 71) hurt(m, u, u.hp, null, true)
      return
    }
  }
  if (u.range > 40) {
    let bullet = effects[a.bulletPrefab?.id],
      duration = Math.max(0.09, Math.sqrt(dist(u, v)) / (850 * (bullet?.speed || 0.55)))
    const muzzle = instant ? u : releasePoint(u)
    if (!instant) effect('muzzle', muzzle, Math.atan2(u.aimY, u.aimX))
    m.missiles.push({
      x: muzzle.x,
      y: muzzle.y,
      age: 0,
      duration,
      u,
      v,
      d: d * (bullet?.damageMultiplier ?? 1),
      bullet,
      burn: effects[bullet?.damageOverTimeSetup?.id],
      arc: (bullet?.shootElevation ?? 1) * 3,
    })
    if (a.linePrefab) effect('beam', muzzle, 0, { x: v.x, y: v.y })
    if (base === 74 && ++u.shots >= a.maxBulletCount) {
      u.cool += D.components.recovery[a.unitRecoveringComponent.id]
      u.shots = 0
    }
  } else {
    hurt(m, v, d, u)
    effect('slash', v, Math.atan2(u.aimY, u.aimX))
  }
}
function hookStep(u, targets) {
  const c = u.config
  if (!c) return false
  u.hook -= dt
  if (!u.castHook && u.hook <= 0) {
    const pool = targets.filter((t) => {
      const o = order[t.type]?.DeploymentOrder
      return (
        t.hp > 0 &&
        !t.b.ignoreByUnits &&
        o >= c.TargetDeploymentOrderMin &&
        o <= c.TargetDeploymentOrderMax &&
        dist(t, u) >= Math.max(c.MinHookRangeFlat * 11, c.MinHookRangeAttackRangeMultiplier * u.range) ** 2
      )
    })
    if (!pool.length) {
      u.hook = c.HookTargetScanRefresh
      return false
    }
    const target = pick(pool)
    u.castHook = { target, t: 0, x: target.x, y: target.y }
    u.hook = c.HookCooldown
    tone('roll')
  }
  const h = u.castHook
  if (!h) return false
  const t = h.target,
    elapsed = (h.t += dt) - c.PrefireDuration
  const travel = c.ArenaCrossTravelTime
  if (t.hp <= 0 || t.side === u.side) {
    u.castHook = null
    return false
  }
  if (elapsed < travel) {
    h.extend = sample(c.TravelEase, clamp(elapsed / travel, 0, 1))
    h.x = t.x
    h.y = t.y
  } else {
    const f = clamp((elapsed - travel - c.GrabHoldDuration) / travel, 0, 1)
    h.extend = 1
    t.stun = dt * 2
    let k = sample(c.TravelEase, f)
    t.x = h.x + (u.x - h.x) * k
    t.y = h.y + (u.y + (u.side ? 1 : -1) * 11 * c.LandOffsetFromCaptain - h.y) * k
    if (f >= 1) {
      t.stun = c.StunOnLanding ? c.StunDuration : 0
      u.castHook = null
      flash(t)
      tone('hit')
    }
  }
  return true
}
function move(m, u, targets) {
  u.age += dt
  u.pushX *= 0.76
  u.pushY *= 0.76
  u.drift -= dt
  if ((u.wait -= dt) > 0) return
  u.flash -= dt
  u.swipe -= dt
  u.cool -= dt
  u.stun -= dt
  u.moving = false
  if (u.stun > 0 || u.hp <= 0) return
  if (!m.noFire && stepComponents(m, u, targets)) return
  if ((u.spawn -= dt) <= 0) {
    u.spawn = u.a.spawnDelay + (rand() * 2 - 1) * (u.a.spawnDelayRandom || 0)
    const timing = u.base === 89 ? 122 : 124
    const hit = D.clocks[timing] / D.clocks[119]
    u.drawTime = hit
    u.castAt = m.age + hit
    u.castUntil = m.age + D.clocks[timing + 1] / D.clocks[119]
    m.casts.push({
      at: u.castAt,
      apply() {
        if (u.hp <= 0) return
        const child = summonComponent(m, u, u.a.minionUnitPrefab)
        child.x += roll(-7, 7)
        u.swipe = 0.18
      },
    })
  }
  if (u.castUntil > m.age) return
  let v = u.target
  if (!v || v.hp <= 0 || v.side === u.side || (u.refresh -= dt) <= 0) {
    let best = Infinity
    v = null
    for (let t of targets)
      if (
        t.hp > 0 &&
        t.wait <= 0 &&
        t.side !== u.side &&
        (!t.b.ignoreByUnits || t.b.ignoreByUnitsExclusions.includes(u.type))
      ) {
        let z = dist(u, t)
        if (z < best) {
          best = z
          v = t
        }
      }
    u.target = v
    u.refresh = u.a.forceRefreshTargetDelay ?? 0.4
  }
  if (!v) {
    const check = local.KillIgnoredUnit[u.b._src]?.[0]
    if (check && u.age >= check.checkDelay) hurt(m, u, u.hp, null, true)
    return
  }
  if ((u.warp -= dt) <= 0) {
    u.warp = Infinity
    let z =
      targets.filter((t) => t.hp > 0 && !t.b.ignoreByUnits).sort((a, b) => dist(b, u) - dist(a, u))[0] || v
    u.x = clamp(z.x + 10, 38, 322)
    u.y = z.y
    u.stun = u.a.teleportWaitDelay
    effect('spark', u)
    return
  }
  if (!m.noFire && hookStep(u, targets)) return
  let dx = v.x - u.x,
    dy = v.y - u.y,
    d = Math.sqrt(dx * dx + dy * dy) || 1
  // Keep bilateral poses steady when a distant target crosses the centerline.
  if (!instant) {
    if (u.swipe <= 0) {
      if (dx * u.face < -Math.max(8, d * 0.32) && u.age >= u.turnAt) {
        u.face = -u.face
        u.turnAt = u.age + u.b.flipAnimationCooldownInSeconds
      }
      u.aimX = dx / d
      u.aimY = dy / d
    }
  }
  if (u.wind > 0) {
    u.wind -= dt
    if (u.wind <= 0 && !m.noFire) attack(m, u, v)
    return
  }
  const flee = u.a.fleeDistance && d < u.a.fleeDistance * 11 && u.cool > 0
  const stop = Math.min(u.range, (u.b.stopDistanceFromTarget || u.range / 11) * 11)
  if (d > Math.max(18.2, u.range) || (d > stop && u.cool > 0 && u.swipe <= 0) || flee) {
    u.vel = Math.min(u.speed, u.vel + (u.b.acceleration || 30) * 11 * dt)
    let f = (flee ? -u.vel * dt : Math.min(d - stop + 0.1, u.vel * dt)) / d
    let sway =
      Math.sin(u.uid * 2.4 + m.age * u.b.moveNoiseFrequency) *
      u.b.moveNoisePower *
      0.006 *
      clamp((d - stop) / 45, 0, 1)
    if (!instant) u.stride += d * f * 0.37
    u.x += (dx - dy * sway) * f
    u.y += (dy + dx * sway) * f
    u.moving = true
  } else {
    u.vel = 0
    if (u.a.unitToSpawn) {
      const phase = u.hiveTick++ % D.clocks[127]
      if (!m.noFire && policy.hiveOffsets.includes(phase)) {
        const child = actor(m, u.side, 14, u.x, u.y, 13, u, types[u.a.unitToSpawn.id])
        child.owner = u
        m.troops.push(child)
        u.swipe = 0.18
        effect('spark', u)
        tone('spawn')
      }
      return
    }
    if (u.cool <= 0 && !m.noFire) {
      u.wind = Math.max(dt, (ticks[u.type]?.hitTicks || 0) / hz || Math.min(0.18, u.period * 0.32))
      u.drawTime = u.wind
      u.cool =
        u.a.attackSameUnitCooldown || u.period * (1 + u.b.attackSpeedRandomMultiplier * (2 * rand() - 1))
      for (let offset of policy.hitOffsets[u.type] || [])
        m.casts.push({ repeat: true, u, target: v, at: m.age + offset / hz })
      if (u.shots == null) u.shots = 0
    }
  }
}
// Resolve residual compression against nearby occupied foot circles.
const offsetsX = seq(360).map((i) => Math.cos(i * 2.39996) * (1.5 * i)),
  offsetsY = seq(360).map((i) => Math.sin(i * 2.39996) * (1.5 * i))
const cells = Array.from({ length: 352 }, () => []),
  used = [],
  offsets = [-17, -16, -15, -1, 0, 1, 15, 16, 17]
function settleFeet(m) {
  while (used.length) used.pop().length = 0
  // Allies leave room for each other's bodies. Opponents still need to be
  // able to close to the shortest melee range (18.2). Keep radii < half a cell.
  const scale = crowdScale(m)
  for (const u of m.troops) u.footRadius = footRadius(actorSpan(u) * scale)
  for (let a of m.troops) {
    let x = clamp(a.x, 38, 322),
      y = clamp(a.y, 170, 609),
      k = 0
    for (let tries = 0; tries < 360; tries++) {
      k = (x >> 5) + (y >> 5) * 16
      let near = null, size = 0, min = Infinity
      for (let j = 0; j < 9; j++) {
        let list = cells[k + offsets[j]]
        for (let i = 0; i < list.length; i++) {
          let b = list[i],
            dx = b.x - x,
            dy = b.y - y,
            d = dx * dx + dy * dy
          const gap = a.side === b.side ? a.footRadius + b.footRadius : 18.01
          if (d < gap * gap && d < min) {
            size = gap
            near = b
            min = d
          }
        }
      }
      if (!near) break
      if (tries < 5 && min > 0.001) {
        let r = (size + 0.04) / Math.sqrt(min)
        x = near.x + (x - near.x) * r
        y = near.y + (y - near.y) * r
      } else {
        x = a.x + offsetsX[tries]
        y = a.y + offsetsY[tries]
      }
      x = clamp(x, 38, 322)
      y = clamp(y, 170, 609)
    }
    if (!instant) {
      const moved = Math.hypot(a.x - x, a.y - y)
      if (moved > 0.35) {
        a.drift = 0.09
        a.stride += Math.min(1, moved * 0.32)
      }
    }
    a.x = x
    a.y = y
    if (!cells[k].length) used.push(cells[k])
    cells[k].push(a)
  }
}
function tickFight(m) {
  m.age += dt
  m.frame++
  watchStall(m)
  auraStep(m)
  if (m.casts.length) {
    for (let v of m.casts)
      if (m.age >= v.at) {
        if (v.apply) {
          v.apply()
          continue
        }
        if (v.repeat) {
          if (v.u.hp > 0 && v.target.hp > 0) attack(m, v.u, v.target)
          continue
        }
        effect('cue', v.u, v.art)
        if (v.art === 52) blast(m, { x: v.u.x, y: v.u.y, side: v.side }, v.d, 50)
        else hurt(m, v.u, v.d)
      }
    m.casts = m.casts.filter((v) => m.age < v.at)
  }
  let teams = [[], []]
  for (let u of m.troops) if (u.hp > 0) teams[u.side].push(u)
  for (let u of m.troops.slice())
    if (u.hp > 0) {
      if (u.dot > 0) {
        u.dot -= dt
        hurt(m, u, u.burn * dt)
      }
      move(m, u, teams[1 - u.side])
    }
  for (let p of m.missiles)
    if ((p.age += dt) >= p.duration) {
      if (p.u.base === 1)
        effect('shaft', { x: p.v.x, y: p.v.y, side: p.u.side }, Math.atan2(p.v.y - p.y, p.v.x - p.x))
      let { u, v, d } = p
      if (p.bullet?.hasDirectDamage === 0)
        explosion(m, { x: v.x, y: v.y, side: u.side }, d, p.bullet.impactHitFxPrefab?.name)
      else if (v.hp > 0) {
        hurt(m, v, d, u)
        if (p.burn) {
          v.dot = p.burn.DurationSeconds
          v.burn = (d * p.burn.TotalDamageMultiplier) / v.dot
        }
      }
    }
  m.missiles = m.missiles.filter((p) => p.age < p.duration)
  for (let z of m.zones) {
    z.age += dt
    if (z.age < 0 || z.age < z.next) continue
    if (z.interval) z.next += z.interval
    for (let v of teams[1 - z.side])
      if (dist(z, v) < (z.mine ? 225 : 1450)) {
        if (z.mine) {
          blast(m, z, z.damage, 39)
          z.age = 100
          break
        } else hurt(m, v, z.damage * (z.interval || dt))
      }
  }
  m.zones = m.zones.filter((z) => z.age < (z.mine ? 99 : 3))
  m.troops = m.troops.filter((u) => u.hp > 0)
  settleFeet(m)
  let alive = [false, false]
  for (let a of m.troops) if (!a.b.NotEndgameUnit) alive[a.side] = true
  if (!alive[0] || !alive[1]) {
    m.loser = alive[0] ? 1 : alive[1] ? 0 : -1
    if (m.loser !== -1) m.hp[m.loser]--
    m.state = 'round'
    m.age = 0
    m.survive = []
    for (let u of m.troops)
      if (u.b.respawnIfSurvives) {
        m.survive.push(u)
        if (u.b.multiplyIfSurvives) m.survive.push({ ...u, x: u.x + 10 })
      }
    tone(m.loser === 1 ? 'win' : 'loss')
    if (m.hp.includes(0)) {
      settle(m, !m.hp[1], m.troops.filter((x) => !x.side).length)
      for (let u of m.troops) effect('coin', u)
    }
  }
}
function tick(m) {
  m.elapsed += dt
  switch (m.state) {
    case 'draft':
      if ((m.timer -= dt) <= 0) commit(m, roll(0, m.hand.length - 1), true)
      break
    case 'pick':
      m.age += dt
      if (m.age >= 1.18 && m.age < 1.18 + dt) tone('wind')
      if (m.age >= revealAt) put(m)
      if (m.step === flow.maxDraftRounds && m.age >= 3.74) {
        m.state = 'countdown'
        m.age = 0
        tone('roll')
      } else if (m.step < flow.maxDraftRounds && m.age >= 4.04) {
        m.state = 'draft'
        m.timer = D.config[6].waitForSeconds
        m.hand = hand(m, 0)
        m.chosen = null
        m.step++
        m.shown = false
        tone('deal')
      }
      break
    case 'countdown':
      if ((m.age += dt) >= 1.56) fight(m)
      break
    case 'fight':
      tickFight(m)
      break
    case 'versus':
      if ((m.age += dt) >= 7.05) m.state = 'done'
      break
    case 'round':
      if ((m.age += dt) >= (m.hp.includes(0) ? 2.35 : 1.65)) {
        if (m.hp.includes(0)) {
          m.state = 'versus'
          m.age = 0
          tone('slide')
        } else {
          m.round++
          deal(m)
        }
      }
      break
  }
}

// Serialized 745 fields drive the clocks. The missing method bodies leave
// trigger semantics and simultaneous ordering as hypotheses (assumptions.json).
function watchStall(m) {
  if (m.noFire || m.frame < m.nextWatch) return
  const cfg = local.UnitManager
  m.nextWatch += Math.ceil(cfg.watchdogDelay * hz)
  const elapsed = (m.frame - m.lastDamage) / hz - cfg.stallingDetectionDelay
  if (elapsed < 0) return
  const amount = cfg.instaKillAtStall ? 0 : sample(cfg.stallingDamage, elapsed)
  for (const u of m.troops.slice()) {
    if (u.hp <= 0 || u.wait > 0) continue
    hurt(m, u, cfg.instaKillAtStall ? u.hp : amount * between(cfg.stallingDamageRandomMultiplier), null, true)
  }
}
function summonComponent(m, u, ref) {
  const body = types[ref.id]
  const child = actor(m, u.side, body.unitType, u.x, u.y, u.base, u, body)
  m.troops.push(child)
  effect('spark', child)
  tone('spawn')
  return child
}
function convert(m, u, c) {
  const b = types[c.switchedUnitPrefab.id]
  const next = actor(m, u.side, b.unitType, u.x, u.y, u.base, u, b)
  next.sub = u.sub
  next.uid = u.uid
  next.tier = u.tier
  next.art = u.art
  next.stride = u.stride
  next.face = u.face
  next.age = 0.16
  if (c.copyHealth) {
    next.top = u.top
    next.hp = u.hp
  }
  if (c.copyVelocity) next.vel = u.vel
  if (c.copyModifiers) {
    for (let key of ['mitigate', 'dot', 'burn', 'last', 'pool', 'revive']) next[key] = u[key]
    next.dmg *= u.dmg / (u.initialDmg || 1)
    if (u.initialSpeed) next.speed *= u.speed / u.initialSpeed
  }
  const switched = u.switched || new Set()
  switched.add(u.b._src)
  next.switched = switched
  if (switched.has(b._src)) {
    for (const timer of next.transforms) timer.left = between(timer.rule.cooldown || timer.rule.switchDelay)
  }
  if (c.switchUnitToRecoveryState) next.stun = local.UnitRecoveringComponent[b._src]?.[0].time ?? 0
  Object.assign(u, next)
  effect('spark', u)
  tone('upgrade')
}
function timersFor(id) {
  return [
    ...(local.DelayedUnitSwitcherComponent[id] || []),
    ...(local.UnitSwitcherOnTargetRange[id] || []),
  ].map((rule) => {
    const first = rule.firstSwitchDelay || rule.firstCooldown
    return { rule, left: between(first.y || rule.targetDistance ? first : rule.switchDelay) }
  })
}
function stepComponents(m, u, targets) {
  if ((u.lifetime -= dt) <= 0) {
    hurt(m, u, u.hp, null, true)
    return true
  }
  if ((u.emitIn -= dt) <= 0) {
    summonComponent(m, u, u.emitter.unitToSpawn)
    u.emitIn = u.emitter.isLooping ? between(u.emitter.spawnDelay) : Infinity
  }
  if (u.trail && (u.trailTime -= dt) <= 0 && (u.vel / 11.4) ** 2 >= u.trail.requiredSpeedSqr) {
    u.trailTime = u.trail.spawnCooldown
    const p = local.puddles[u.trail.puddlePrefab.id]
    m.zones.push({
      x: u.x,
      y: u.y,
      side: u.side,
      age: 0,
      interval: p.tickDelay,
      next: p.tickDelay,
      damage: u.dmg * p.healthPerTickMultiplier,
    })
  }
  for (const timer of u.transforms) {
    if ((timer.left -= dt) > 0) continue
    const c = timer.rule
    if (c.targetDistance) {
      const d =
        Math.sqrt(
          targets.reduce((v, t) => (t.hp > 0 && t.wait <= 0 ? Math.min(v, dist(u, t)) : v), Infinity),
        ) / 11
      if (d < c.targetDistance.x || d > c.targetDistance.y) continue
    } else if (c.chance < 1 && rand() >= c.chance) {
      timer.left = between(c.switchDelay)
      continue
    }
    convert(m, u, c)
    return true
  }
  return u.type === 96
}
function auraStep(m) {
  for (const u of m.troops) {
    u.dealt = 1
    u.received = 1
  }
  for (const u of m.troops) {
    const a = u.aura
    if (!a || u.wait > 0 || u.hp <= 0) continue
    if ((u.auraIn -= dt) <= 0) {
      u.auraIn = a.updateDelay
      u.covered = m.troops
        .filter(
          (t) =>
            t.hp > 0 &&
            t.wait <= 0 &&
            t.side === 1 - a.affectedTeam &&
            !a.ignoredUnitTypes.includes(t.type) &&
            dist(u, t) <= (a.radius * 11) ** 2,
        )
        .sort((v, w) => dist(u, v) - dist(u, w))
        .slice(0, a.maxAffectedUnits)
    }
    for (const t of u.covered) {
      if (a.aoeType === 0) t.dealt = Math.max(t.dealt, a.aoeAmount)
      if (a.aoeType === 1) t.received = Math.min(t.received, a.aoeAmount)
    }
  }
}
function explosion(m, u, damage, name) {
  const cfg = local.blast[name]
  if (cfg) blast(m, u, damage * cfg.factor, cfg.radius * 11)
  return !!cfg
}
