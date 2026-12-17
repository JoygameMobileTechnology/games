'use strict'
const by = (a, k) => Object.fromEntries(a.map((x) => [x[k], x])),
  clamp = (x, l, h) => Math.max(l, Math.min(h, x)),
  sum = (a) => a.reduce((x, y) => x + y, 0),
  seq = (n) => Array.from({ length: n }, (_, i) => i)
const local = D.local745,
  shopRules = D.config[5],
  awardsConfig = D.rules[19],
  masteryPoints = D.mastery[0],
  deckAI = D.config[2],
  cardAI = D.rules[15],
  provider = local.OpponentProvider,
  tutorial = local.MasteryBoostTutorial,
  resource = by(D.rules.slice(0, 12), 'resource')
function rarityValue(table, index) {
  return table.valueData[table.keyData.indexOf(index)]
}
function between(pair) {
  return pair.x === pair.y ? pair.x : pair.x + rand() * (pair.y - pair.x)
}
const T = D.theme.slice(16),
  C = D.theme.slice(0, 16),
  U = {},
  forms = by(D.stats, 'form'),
  cards = by(D.cards, '_id'),
  cmd = D.rules[14],
  flow = D.rules[12],
  tiers = ['Bronze', 'Silver', 'Gold', 'Diamond'],
  rarities = ['Common', 'Rare', 'Epic', 'Legendary']
const pools = {},
  bodies = by(D.bodyBottom, 'unitType'),
  ticks = by(D.candidates, 'type'),
  actions = by(D.actsBottom, '_src'),
  effects = by(D.effects, '_src'),
  order = by(D.config[3].Entries, 'UnitType')
for (let t of T) {
  const g = D.guilds.find((a) => a.UnitTypes.includes(t.type)),
    key = g.Name + '1',
    m = D.mastery.slice(1).find((x) => x[0][0] == key)
  U[t.type] = Object.assign(t, {
    art: T.indexOf(t),
    g,
    key,
    price: D.prices.find((a) => a._src == key),
    curve: D.units.find((a) => a.column0 == key),
    track: m[0]
      .slice(2)
      .map((gate, i) => ({ gate, kind: m[1][i + 2], value: m[2][i + 2], quote: m[3][i + 2] })),
  })
}
C.forEach((s, i) =>
  Object.assign(s, {
    art: 48 + i,
    type: 120 + i,
    price: D.prices[26 + i],
    raw: D.spells[i],
    cast: D.spellcast.find((x) => x.id == D.spells[i].column0),
  }),
)
for (let s of C) U[s.type] = s
for (let a of D.pools)
  pools[a.type + a.phase] = a.entries.map(([id, w], i) => ({
    ...cards[id],
    ai: D.cardai[D.cards.indexOf(cards[id])],
    w,
    label: a.labels[i],
    base: a.type,
    parent: cards[id].RequiresUnit ? cards[id].UnitRequirements[0]?.UnitType : undefined,
  }))
const curve = (s, x) => {
  if (!s) return 0
  if (s === 'x') return x
  let parts = String(s)
    .match(/[\d.]+/g)
    .map(Number)
  return parts[0] * (parts.length > 2 ? parts[1] ** (x - parts[2]) : 1)
}
let P,
  mode = 'campaign',
  qaKey = '',
  clock = () => Date.now(),
  dirty = false
function key() {
  return 'cc17.3.' + qaKey + mode
}
function rand() {
  P.seed = (Math.imul(1664525, P.seed) + 1013904223) >>> 0
  return P.seed / 4294967296
}
function roll(lo, hi) {
  return lo + Math.floor(rand() * (hi - lo + 1))
}
function weighted(list, f) {
  let w = list.map((x) => Math.max(0, f(x))),
    r = rand() * sum(w)
  return list.find((x, i) => (r -= w[i]) < 0) ?? list.at(-1)
}
const pick = (a) => a[roll(0, a.length - 1)],
  day = () => Math.floor(clock() / 86400000),
  venue = (x = P.best) => D.venues.findLastIndex((v) => x >= v.start),
  level = () => D.command.filter((x) => x.Points <= P.xp).length,
  socketLevels = D.command.flatMap((x, i) => (x['Reward Type'] === 'SpellCardSlot' ? [i + 1] : [])),
  rankedLevel = 1 + D.command.findIndex((x) => x['Reward Type'] === 'RankedModeUnlock'),
  leagueConfig = local.ranking,
  tinCost = (tier) => D.rules.slice(16, 19).find((x) => x.bitPackType === tier)?.m_Cost,
  slots = () => socketLevels.filter((x) => level() >= x).length,
  ladder = (e = P.elo) => D.profiles.slice(0, 9).find((x) => x.maxElo >= e) || D.profiles[8]
function fresh(full = false, seed = 317) {
  let p = {
    full,
    seed,
    deck: [...D.decisions[0].deck],
    cues: full ? [130, 122, 120] : [],
    lv: {},
    bits: {},
    mp: {},
    avatars: [0],
    tags: [],
    name: 'Pip',
    avatar: 0,
    color: 0,
    tickets: resource.ResourceXp.m_InitialValue,
    best: 0,
    arena: 0,
    xp: 0,
    elo: resource.ResourceElo.m_InitialValue,
    high: 0,
    shield: D.config[4].demotionProtectionCount,
    league: 0,
    week: day(),
    scores: D.rivals.map(() => 0),
    weekScore: 0,
    wins: 0,
    played: 0,
    Coin: resource.ResourceCoin.m_InitialValue,
    Gem: resource.ResourceGem.m_InitialValue,
    Chip: resource.ResourceChip.m_InitialValue,
    Dice: 0,
    tins: [],
    queue: [],
    receipts: { UnlockArena1: true },
    created: day(),
    audio: 0.55,
    music: 0.18,
    vibe: true,
    lang: 'English',
    timers: {},
    passHearts: 0,
  }
  for (let t of [...T, ...C]) {
    let id = t.type
    p.lv[id] = full ? Math.max(t.price.start, 14) : t.starter ? 1 : 0
    p.bits[id] = full ? 99999 : 0
    p.mp[id] = full ? 10000 : 0
  }
  if (full)
    Object.assign(p, {
      xp: 350000,
      tickets: 6420,
      best: 6420,
      Coin: 9999999,
      Gem: 999999,
      Chip: 99999,
      avatars: T.map((t) => t.type),
      tins: [0, 1, 2, 3],
      receipts: Object.fromEntries([...D.road, ...D.command].map((x) => [x.ID, true])),
    })
  return p
}
// Only the first two opening tiers are observed. Other slots use a local policy.
const policy = {
  laterTins: [0, 0, 0, 0],
  applyStoreDayFactor: false,
  hiveOffsets: [8, 72, 136],
  phaseAt: null,
  useOffsets: false,
  opponentDifference: true,
  neutralNegative: true,
  enemyCues: true,
  refundEmpty: true,
  hitOffsets: {},
  cueEnergy: 1,
  masteryPerPower: 10,
}
function issueSocket() {
  const slot = P.daily.home.find((s) => !s.ready)
  if (!slot) return
  slot.ready = true
  slot.tier = P.wins === 1 ? 1 : P.wins === 2 ? 0 : policy.laterTins[slot.index]
  slot.opening = P.wins === 1 && !P.full
  slot.serial = P.played
  const keys = (P.tinKeys ??= [])
  keys[P.tins.length] = slot
  P.tins.push(slot.tier)
}
function daily() {
  if (P.day !== day()) {
    P.day = day()
    P.daily = { coins: 0, bonus: 0, opened: 0 }
    P.deals = null
  }
  P.daily.home ??= seq(D.clocks[131]).map((index) => ({ index, ready: false, claimed: false }))
  syncSeason(P.season)
}
function save() {
  try {
    localStorage.setItem(key(), JSON.stringify(P))
    dirty = false
  } catch {
    dirty = true
  }
}
function restore(clean = false) {
  P = (!clean && JSON.parse(localStorage.getItem(key()) || 'null')) || fresh(mode === 'power', 11)
  daily()
  if (P.receipts.UnlockSnail && !P.lv[10] && P.best >= 50) {
    P.roadReady = true
    P.queue = P.queue.filter((x) => x.kind !== 'Unit' || x.id !== 10)
  }
  save()
}
function once(id, fn) {
  if (P.receipts[id]) return false
  P.receipts[id] = true
  fn()
  return true
}
function grant(k, n) {
  k = k.replace(/^Resource/, '')
  if (k.startsWith('BitPack')) {
    for (let i = 0; i < n; i++) P.tins.push(tiers.indexOf(k.slice(7)))
  } else P[k] = (P[k] || 0) + n
}
function own(id, road = false) {
  if (!P.lv[id]) {
    P.lv[id] = U[id].g?.StartingLevelOverride || U[id].price.start
    P.xp += cmd.unlockBonus[U[id].g?.Rarity || 0]
    if (id < 120) P.xp += cmd.unitLevel[0]
    if (!road) P.queue.push({ title: 'New arrival', id, text: U[id].name })
  }
}
function rewardText(x) {
  let v = x['Reward Value'],
    t = x['Reward Type']
  switch (t) {
    case 'Unit':
      const performer = U[D.guilds.find((g) => g.Name == v).UnitTypes[0]]
      return performer.name + (performer.availability === 2 ? ' • Pass' : ' in tins')
    case 'ArenaUnlock':
      return D.venues[venue(x.Points)].name
    case 'Resource':
      return v.replace('BitPack', '').replace('Chip', 'Washers').split(',').reverse().join(' ')
    case 'SpellCardSlot':
      return v == 2 || v == 3 ? 'Cue socket ' + v : 'Hard Lacquer • Socket 1'
    case 'RankedModeUnlock':
      return 'Ranked bouts'
    default:
      return '+' + Math.round(v * 100) + '% ' + t.replace('Bonus', '')
  }
}
function collect(rows, value) {
  for (let x of rows) {
    if (x.Points > value) break
    once(x.ID, () => {
      const t = x['Reward Type'],
        v = x['Reward Value']
      if (t === 'Resource') {
        let [k, n] = v.split(',')
        grant(k.trim(), Number(n))
      }
      if (x.ID === 'UnlockSnail' && !P.lv[10]) {
        P.roadReady = true
        return
      }
      if (t === 'SpellCardSlot' && String(v).startsWith('Spell')) own(130)
      P.queue.push({
        title:
          t === 'ArenaUnlock'
            ? 'Fairground ' + (venue(x.Points) + 1)
            : rows === D.road
              ? 'Midway prize'
              : rows === D.command
                ? 'Commander ' + (rows.indexOf(x) + 1)
                : 'Ranked milestone',
        text: rewardText(x),
        arena: t === 'ArenaUnlock' ? venue(x.Points) : undefined,
        kind: t,
        value: v,
        id: t === 'Unit' ? D.guilds.find((g) => g.Name === v)?.UnitTypes[0] : undefined,
      })
      if (rows === D.road) for (let s of C) if (s.road === x.Points) own(s.type)
    })
  }
}
function claimRoad() {
  if (!P.roadReady || P.best < 50 || P.lv[10]) return false
  P.roadReady = false
  own(10, true)
  P.guide = 10
  progress()
  save()
  return true
}
function progress() {
  collect(D.road, P.best)
  collect(D.command, P.xp)
  collect(D.milestones, P.high)
}
function buffs() {
  let b = { HealthBonus: 0, DamageBonus: 0 }
  for (let x of D.command.slice(0, level()))
    if (x['Reward Type'] in b) b[x['Reward Type']] = +x['Reward Value']
  return b
}
function master(id, add) {
  let t = U[id],
    p = P.mp[id]
  P.mp[id] = Math.min(t.track.at(-1).gate, p + add)
  t.track.forEach(({ gate, kind, value }, i) => {
    if (gate <= p || gate > P.mp[id]) return
    P.xp += cmd.unitMastery[i]
    if (kind === 'UnitBit') P.bits[id] += value
    if (kind === 'Coin') grant('Coin', value)
    if (kind === 'Avatar' && !P.avatars.includes(id)) P.avatars.push(id)
    if (kind === 'PlayerTag') P.tags.push(t.name)
    P.queue.push({ title: 'Mastery ' + (i + 1), id, text: masterLabel(t.track[i]), kind, gate, value })
  })
}
function masterLabel(x) {
  let v = x.value
  return x.kind === 'Card'
    ? (v.includes('Multiplier') ? 'Double troupe' : v.includes('Merge') ? 'Merge' : 'Upgrade') +
        ' • Form ' +
        (Number(v.slice(-1)) || 1)
    : x.kind.startsWith('Unit') && x.kind !== 'UnitBit'
      ? x.kind.slice(4) + ' +' + Math.round(v * 100) + '%'
      : ['Avatar', 'PlayerTag'].includes(x.kind)
        ? x.kind
        : x.kind + ' +' + v
}
function price(id) {
  const t = U[id],
    lv = P.lv[id],
    table = t.curve || t.raw
  if (lv < t.price.start || lv >= table['Max Level']) return {}
  const override = t.g?.OverrideRankUpCosts[lv - (t.g.StartingLevelOverride || 1)]
  return {
    coins:
      override?.Coins ?? Math.round(table['First Upgrade Cost'] * table['Multiplier Per Level'] ** (lv - 1)),
    bits: override?.Bits ?? D.rules[13].bitsRequired[lv - 1],
  }
}
function upgrade(id) {
  if (!P.lv[id]) return false
  let { coins, bits } = price(id)
  if (!coins || P.Coin < coins || P.bits[id] < bits) return false
  P.Coin -= coins
  P.bits[id] -= bits
  P.lv[id]++
  if (id < 120) P.xp += cmd.unitLevel[P.lv[id] - 1]
  progress()
  save()
  return true
}
function equip(id, n) {
  let a = id >= 120 ? P.cues : P.deck
  if (!P.lv[id] || a.includes(id) || n < 0 || n >= (id >= 120 ? slots() : 4)) return false
  a[n] = id
  if (P.guide === id) delete P.guide
  save()
  return true
}
function packData(t) {
  return D.packs.find((x) => x.Arena === P.arena && x['Pack Type'] === tiers[t])
}
function openTin(index) {
  if (P.reveal || P.tins[index] == null) return
  const slot = P.tinKeys?.splice(index, 1)[0]
  if (slot) {
    const current = P.daily.home.find((x) => x.serial === slot.serial)
    if (current) current.claimed = true
    P.receipts['socket' + slot.serial] = true
  }
  const tier = P.tins.splice(index, 1)[0],
    p = packData(tier),
    range = (k) => roll(p['Min ' + k], p['Max ' + k])
  if (slot?.opening) {
    const drops = [
      { id: 3, amount: 3 },
      { id: 0, amount: 5 },
      { id: 1, amount: 5 },
    ]
    for (const d of drops) P.bits[d.id] += d.amount
    P.reveal = { tier, drops, opening: true, total: 13 }
    save()
    return
  }
  let choices = T.filter((t) => t.availability & 1 && t.tickets <= P.best && !(t.type === 10 && P.roadReady)),
    n = Math.min(choices.length, range('Unique Units')),
    total = Math.max(n, range('Total Bits')),
    drops = []
  for (let j = 0; j < n && choices.length; j++) {
    let available = rarities.filter((r, i) => choices.some((t) => t.g.Rarity === i) && p[r + ' Chance'] > 0)
    let r = weighted(available, (r) => p[r + ' Chance']),
      unlock = rand() < p[r + (r === 'Common' ? ' Unlock  Chance' : ' Unlock Chance')]
    let pool = choices.filter((t) => t.g.Rarity === rarities.indexOf(r)),
      valid = pool.filter((t) => !!P.lv[t.type] !== unlock)
    if (!valid.length && !unlock) valid = choices.filter((t) => P.lv[t.type])
    let t = pick(valid.length ? valid : pool),
      id = t.type
    choices = choices.filter((y) => y !== t)
    let amount = Math.max(
      1,
      Math.round((Math.floor(total / n) + (j < total % n ? 1 : 0)) * p[rarities[t.g.Rarity] + ' Multiplier']),
    )
    own(id)
    drops.push({ id, amount })
  }
  // Constrain the integer distribution to both the distinct count and total.
  const weights = drops.map((x) => x.amount)
  for (let d of drops) d.amount = 1
  for (let i = n; i < total; i++) weighted(drops, (d) => weights[drops.indexOf(d)]).amount++
  for (let d of drops) P.bits[d.id] += d.amount
  for (let k of ['Gem', 'Dice', 'Chip'])
    if (rand() < p[k + ' Chance']) {
      let amount = range(k + ' Amount')
      grant(k, amount)
      drops.push({ k, amount })
    }
  progress()
  P.reveal = { tier, drops, total }
  save()
}
function doubleTin() {
  if (!P.reveal || P.reveal.doubled) return
  for (let d of P.reveal.drops)
    if (d.id != null) {
      P.bits[d.id] += d.amount
      d.amount *= 2
    }
  P.reveal.doubled = true
  save()
}
const interpolate = (l, h, d, a, b) => Math.floor(l + (h - l) * clamp((d - a) / (b - a), 0, 1) + 0.5)
function payout(i, win, count, d = 0) {
  let a = D.arenas[i],
    k = 'Trophy Reward For ' + (win ? 'Win' : 'Lose'),
    base = win ? a['Coin Reward For Win'] : 0,
    bonus = win ? a['Coin Bonus For Units'] * count : 0
  return {
    base,
    bonus,
    delta: interpolate(
      a[k + ' Min'],
      a[k + ' Max'],
      d,
      a['Trophy Difference Range Min'],
      a['Trophy Difference Range Max'],
    ),
  }
}
function optional() {
  const r = P.result
  daily()
  if (P.daily.bonus >= awardsConfig.RewardDailyLimit || !r || r.claimed || !r.extra) return false
  r.claimed = true
  P.daily.bonus++
  P.bits[r.extra.id] += r.extra.bits
  grant(r.extra.k, r.extra.amount)
  save()
  return true
}
function settle(m, win, count) {
  daily()
  if (
    !once('bout' + m.serial, () => {
      const i = m.arena,
        rank = m.ranked,
        priorVenue = venue(),
        was = P.tickets,
        wasElo = P.elo,
        wasShield = P.shield,
        previousHigh = P.high,
        a = payout(i, win, count, m.diff),
        old = P.Coin
      P.played++
      if (P.played === tutorial.needsPlayedMatches && !P.full)
        once('washerLesson', () => {
          grant('Chip', tutorial.chipAmount)
          P.washerLesson = true
        })
      if (D.constants[10] && P.played === 3 && !P.full) P.passPrompt = true
      P.wins += +win
      if (win && !rank) issueSocket()
      P.weekScore += +win
      if (
        seasonActive(P.season) &&
        Number.isInteger(P.season.HeartsPerWin) &&
        P.season.HeartsPerWin > 0 &&
        win
      )
        P.passHearts += P.season.HeartsPerWin
      if (rank) {
        let l = ladder(),
          r = win ? l.eloRewardForWin : l.eloRewardForLose,
          j = D.profiles.indexOf(l)
        let next = P.elo + interpolate(r.x, r.y, m.diff, l.eloDifferenceRange.x, l.eloDifferenceRange.y)
        if (j && next <= D.profiles[j - 1].maxElo && (!l.canDemoteFromHere || P.shield > 0)) {
          next = D.profiles[j - 1].maxElo + 1
          if (l.canDemoteFromHere) P.shield--
        }
        P.elo = clamp(next, 0, D.profiles[8].maxElo)
        P.high = Math.max(P.high, P.elo)
        a.delta = P.elo - wasElo
        if (ladder() !== l && win) P.shield = D.config[4].demotionProtectionCount
        for (let x of D.profiles.slice(0, 9))
          if (P.elo >= x.maxElo && x.rewardForCompletion.length)
            once('badge' + x.maxElo, () => {
              grant(x.rewardForCompletion[0].name, 1)
              P.queue.push({ title: 'Rank crest', text: x.rewardForCompletion[0].name.slice(8) })
            })
      } else {
        P.tickets = clamp(
          was + a.delta,
          0,
          resource.ResourceXp.m_HasLimit ? resource.ResourceXp.m_Limit : Infinity,
        )
        a.delta = P.tickets - was
        P.best = Math.max(P.best, P.tickets)
        if (venue() > venue(was) && venue() > i) P.arena = venue()
      }
      if (win && P.daily.coins < awardsConfig.CoinRewardDailyLimit) {
        P.daily.coins++
        P.Coin += a.base + a.bonus
      } else a.base = a.bonus = 0
      let mp = masteryPoints[(i < priorVenue ? 4 : 0) + (win ? 1 : 3)]
      const gains = m.decks[0].map((id) => {
        let start = P.mp[id]
        if (P.lv[id]) master(id, mp)
        return P.mp[id] - start
      })
      let prize = pick(D.profiles[14 + i].ConsolationPrize),
        outcome = win ? 'Victory' : 'Defeat',
        weights = awardsConfig[outcome + 'UnitBitProbability'],
        rare = weighted(weights.keyData, (k) => rarityValue(weights, k))
      let candidates = T.filter((t) => P.lv[t.type] && t.g.Rarity === rare)
      let extra =
        P.daily.bonus >= awardsConfig.RewardDailyLimit
          ? null
          : {
              id: candidates.length ? pick(candidates).type : pick(P.deck),
              bits: Math.round(4 * awardsConfig[outcome + 'UnitBitRewardMultiplier']),
              k: win ? 'Coin' : prize.Resource.name.slice(8),
              amount: win ? D.arenas[i]['Coin Reward For Win'] : prize.Amount,
            }
      if (extra && !rank && win && P.wins === 1 && i === 0) extra.id = 1
      P.result = {
        ...a,
        win,
        rank,
        old,
        mp,
        gains,
        was,
        wasElo,
        wasShield,
        previousHigh,
        serial: m.serial,
        deck: m.decks[0],
        extra,
      }
      progress()
      save()
    })
  )
    return false
  return true
}
function buildDeals() {
  daily()
  if (P.deals) return P.deals
  let pool = [...T, ...C].filter((t) => P.lv[t.type])
  P.deals = seq(level() >= shopRules.m_MinimumCommanderLevelForSixDailyDeals ? 6 : 3).map(() => {
    let t = weighted(pool, (x) => rarityValue(shopRules.m_UnitBitProbability, x.g?.Rarity ?? x.cast.rarity)),
      r = t.g?.Rarity ?? t.cast.rarity
    let n = Math.max(
      1,
      Math.round((P.arena + 1) * 4 * between(rarityValue(shopRules.m_UnitBitRewardMultiplier, r))),
    )
    const step = shopRules.m_UnitBitRewardCoinCostRoundingFactor
    return {
      id: t.type,
      n,
      cost: Math.max(
        step,
        Math.round(n * between(rarityValue(shopRules.m_UnitBitCoinCostMultiplier, r))) * step,
      ),
    }
  })
  save()
  return P.deals
}
function triggers(x) {
  let a = x.Trigger.split(',').map((s) => s.trim())
  for (let j = 0; j < a.length; j += 2) {
    let b = a[j + 1],
      id = D.guilds.find((g) => g.Name === b)?.UnitTypes[0]
    if (
      !{
        ArenaUnlocked: venue() + 1 >= +b,
        MaxMatchesPlayed: P.played <= +b,
        TrophyCount: P.best >= +b,
        OfferChain: P.receipts[b],
        UnitUnlock: P.lv[id],
        UnitBuy: P.lv[id],
      }[a[j]]
    )
      return false
  }
  return true
}
function leagueRows() {
  return [
    ...D.rivals.map(([name], i) => ({ name, score: P.scores[i] })),
    { name: P.name, score: P.weekScore, me: true },
  ].sort((a, b) => b.score - a.score)
}
const leaguePrizes = () =>
  D.config.find((x) => x._src === D.profiles[9 + P.league].rewardSetup.id).leaderboardRewards
function sample(c, x) {
  let a = c.m_Curve,
    i = a.findIndex((k) => k.time >= x)
  if (i < 0) return a.at(-1).value
  if (!i) return a[0].value
  let l = a[i - 1],
    h = a[i],
    d = h.time - l.time,
    t = (x - l.time) / d
  return (
    (1 - t) ** 2 * ((1 + 2 * t) * l.value + t * d * l.outSlope) +
    t * t * ((3 - 2 * t) * h.value + (t - 1) * d * h.inSlope)
  )
}
function leaguePrizeAt(place) {
  return leaguePrizes()
    .filter((x) => x.Place >= place)
    .at(-1)
}
function leagueDay() {
  const today = day()
  if (P.leagueSim >= today) return
  const savedSeed = P.seed
  for (let d = (P.leagueSim ?? P.week - 1) + 1; d <= today; d++) {
    let l = D.profiles[9 + P.league]
    if (d >= P.week + leagueConfig.m_DurationDays) {
      const place = leagueRows().findIndex((x) => x.me) + 1,
        r = leaguePrizeAt(place)
      once('league' + P.week, () => {
        if (r) grant(r.RewardType.name, r.Amount)
        let tag = place <= leagueConfig.m_PromotedPlayerCount && l.playerTagAvatarRewardId
        if (tag && !P.tags.includes(tag)) P.tags.push(tag)
        P.queue.push({
          title: 'League results',
          text:
            'Place ' +
            place +
            (r ? ' • ' + r.Amount + ' ' + r.RewardType.name.slice(8) : '') +
            (tag ? ' • ' + tag : ''),
        })
      })
      P.league = clamp(
        P.league +
          (place <= leagueConfig.m_PromotedPlayerCount
            ? 1
            : place > l.leaderboardSize - leagueConfig.m_DemotedPlayerCount
              ? -1
              : 0),
        0,
        4,
      )
      P.week += leagueConfig.m_DurationDays
      P.weekScore = 0
      P.scores.fill(0)
      l = D.profiles[9 + P.league]
    }
    P.seed = (d * 1103515245 + P.league) >>> 0
    const window = l.maxTrophyDifference
    if (!P.leagueField || d === P.week)
      P.leagueField = D.rivals.map(() => roll(Math.max(0, P.tickets - window), P.tickets + window))
    D.rivals.forEach((r, i) => {
      const strength = (P.leagueField[i] - P.tickets) / Math.max(window, 1)
      if (rand() < sample(l.chanceToWin, clamp((strength + 1) / 2, 0, 1)) + r[2])
        P.scores[i] += Math.round(sample(l.winScoreDistribution, rand()))
    })
    P.leagueSim = d
  }
  P.seed = savedSeed
}
function cycle() {
  let c = D.config[4],
    start = Date.UTC(c.startDateYear, c.startDateMonth - 1, c.startDateDay)
  return Math.max(0, 1 + Math.floor((clock() - start) / (c.cycleInDays * 86400000)))
}
function seasonId(s) {
  return s?.Rows?.length ? String(s.SeasonId ?? s.ID ?? '') + '@' + Date.parse(s.StartUtc) : null
}
function seasonActive(s) {
  if (!seasonId(s) || !(s.DurationDays > 0)) return false
  let start = Date.parse(s.StartUtc),
    end = s.EndUtcOverride ? Date.parse(s.EndUtcOverride) : start + s.DurationDays * 86400000
  return clock() >= start && clock() < end
}
function syncSeason(s) {
  const next = seasonId(s)
  if ((P.seasonKey ?? null) === next) return
  P.seasons ??= {}
  if (P.seasonKey) P.seasons[P.seasonKey] = P.passHearts
  P.seasonKey = next
  P.passHearts = P.seasons[next] || 0
  P.premium = false
}
function seasonRows(s) {
  return s.Rows.slice(0, s.MaxRow ?? s.Rows.length).map((r, i) => ({
    index: r.RowIndex ?? i,
    Hearts: r.HeartThreshold ?? r.Hearts,
    Free: r.FreeRewards ?? r.Free,
    Paid: r.PremiumRewards ?? r.Paid,
    focal: r.IsFocal,
  }))
}
function passClaims(season, paid = false) {
  if (!seasonActive(season) || seasonId(season) !== seasonId(P.season)) return []
  syncSeason(season)
  const start = seasonId(season)
  let a = [],
    rows = seasonRows(season)
  for (let r of rows)
    if (P.passHearts >= r.Hearts)
      for (let k of paid ? ['Free', 'Paid'] : ['Free'])
        if (r[k] && (!Array.isArray(r[k]) || r[k].length)) a.push([start + k + r.index, r[k]])
  let step = season.EndlessRewardEveryHearts
  if (rows.length && step > 0 && season.EndlessReward)
    for (let i = 1; i * step <= P.passHearts - rows.at(-1).Hearts; i++)
      a.push([start + 'loop' + i, season.EndlessReward])
  return a.filter(([id]) => !P.receipts['pass' + id])
}
function giftValue(k) {
  const coin = D.arenas[P.arena]['Coin Reward For Win']
  const base = coin * D.config[12].m_RewardMultiplier
  return {
    FreeCoin: ['Coin', coin * D.rules[31].m_RewardMultiplier],
    StoreGem: ['Gem', D.rules[32].m_Reward],
    StoreCoin: ['Coin', policy.applyStoreDayFactor ? adValue(base) : base],
    StoreChip: ['Chip', D.config[11].m_Reward],
    ChipPackPopup: ['Chip', D.config[10].m_Reward],
    DailyDeal: [
      'Gem',
      Math.round(shopRules.m_DailyDealGemReward.x / shopRules.m_DailyDealGemRewardRoundingFactor) *
        shopRules.m_DailyDealGemRewardRoundingFactor,
    ],
    StoreBitPack: ['BitPackBronze', 1],
  }[k]
}
function dailyLimit(k) {
  if (k === D.config[13].m_AdTag) return D.config[13].m_DailyAdsUseLimit
  const item = D.config.slice(10, 13).find((x) => x.m_AdTag === k)
  return item ? (item.m_HasDailyLimit ? item.m_DailyLimit : Infinity) : 1
}
function dailyGift(k) {
  daily()
  let x = giftValue(k)
  if (!x || (P.daily[k] || 0) >= dailyLimit(k)) return false
  P.daily[k] = (P.daily[k] || 0) + 1
  grant(...x)
  save()
  return true
}
function buyDeal(i) {
  let d = buildDeals()[i]
  if (!d || d.used || P.Coin < d.cost) return false
  P.Coin -= d.cost
  P.bits[d.id] += d.n
  d.used = true
  save()
  return true
}
function wind(id, amount = 1) {
  if (
    !Number.isInteger(amount) ||
    amount < 1 ||
    !U[id]?.track ||
    !P.lv[id] ||
    P.mp[id] >= U[id].track.at(-1).gate ||
    P.Chip < amount
  )
    return false
  P.Chip -= amount
  master(id, masteryPoints[9] * amount)
  progress()
  save()
  return true
}
function buyTin(tier) {
  let cost = tinCost(tier)
  if (!cost || P.Gem < cost) return false
  P.Gem -= cost
  P.tins.push(tier)
  save()
  return true
}
// Optional local season contract. No season or entitlement ships with the offline game.
function claimTracks(season) {
  syncSeason(P.season)
  let count = 0
  for (let [id, entry] of passClaims(season, !!P.premium)) {
    const rewards = (Array.isArray(entry) ? entry : [entry]).map(passAction)
    if (!rewards.length || rewards.some((fn) => !fn)) continue
    once('pass' + id, () => {
      for (const apply of rewards) apply()
      progress()
      count++
    })
  }
  save()
  return count
}
function adValue(base) {
  let q = D.config[5],
    mult = q.m_AdsRewardMultiplierByDay[clamp(day() - P.created, 0, 4)],
    factor = q.m_AdsRewardRoundingFactor
  return Math.round((base * mult) / factor) * factor
}
function rankDraftAI(chosen, ours) {
  let pool = T.filter((t) => t.tickets <= P.best && !chosen.includes(t.type) && t.availability === 1),
    a = []
  while (a.length < D.clocks[130] && pool.length) a.push(pool.splice(roll(0, pool.length - 1), 1)[0])
  return weighted(a, (t) => {
    let g = t.g.Name,
      s = sum(chosen.map((id) => synergy[g][U[id].g.Name])),
      pair = sum(ours.map((id) => tendency[g][U[id].g.Name]))
    return (
      deckAI[rarities[t.g.Rarity] + 'Multiplier'] *
      Math.max(
        1,
        100 +
          deckAI.LevelWeight * (P.lv[t.type] || 1) +
          pair * deckAI.TendencyWeight +
          deckAI.SynergyWeight * s,
      )
    )
  }).type
}

// Accept only resolved amounts. A base amount without the scaling rule is insufficient.
function passAction(x) {
  if (!x) return
  const amount = x.Amount ?? x._amount
  if (Number.isInteger(x.Unit) && U[x.Unit]?.g) {
    if (x.Kind === 0) return () => own(x.Unit)
    if (x.Kind === 1 && Number.isSafeInteger(amount) && amount > 0)
      return () => {
        P.bits[x.Unit] += amount
      }
    return
  }
  const k = x.Resource?.name ?? x.Resource
  if (
    typeof k === 'string' &&
    /^(Resource)?(Coin|Chip|Gem|Dice|BitPack(Bronze|Silver|Gold|Diamond))$/.test(k) &&
    Number.isSafeInteger(amount) &&
    amount > 0
  )
    return () => grant(k, amount)
}
