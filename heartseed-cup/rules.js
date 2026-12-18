// text2 100507, 44031. M10 shows Vixen 5 aggro. Other capacities inferred.
const role = (a) => a.tags?.split(', ')[1] || (a.id === 17 ? 'Assassin' : 'Fighter')
const aggro = (a) =>
  !a.id
    ? Infinity
    : a.kind === 'bud'
      ? 0
      : a.owner
        ? 2
        : { Guardian: 10, Fighter: 8, Assassin: 5 }[role(a)] || 6
const ordered = (flat, percentages, conversion = 0) =>
  (flat * (100 + percentages.reduce((sum, v) => sum + v, 0))) / 100 + conversion
const skillBonus = {
  hp: [213, 221, 225, 399, 603, 728, 736, 737, 803, 804, 807, 808, 815, 993],
  atk: [217, 222, 317, 318, 319, 337, 406, 407, 604, 608, 615, 616, 674, 682, 732, 811, 812, 997, 1078],
  def: [326, 327, 402, 403, 410, 607],
  atkSpd: [329, 346, 740, 1079],
}
function attributes(a) {
  const old = a.max ?? a.hp
  for (let key of ['hp', 'atk', 'def', 'atkSpd']) {
    const skills = skillBonus[key].filter((i) => a.skills?.includes(i)).length
    const v = ordered(
      a.flat[key],
      [a.percent[key], skills * 10, key === 'hp' ? (a.inspired || 0) * 10 : 0],
      a.conversion?.[key],
    )
    if (key === 'hp') {
      a.max = v
      a.hp = a.hp > 0 ? Math.min(v, a.hp + v - old) : 0
    } else a[key] = v
  }
}
function applyGrowth(a, hero, xp = p.xp) {
  const player = Math.floor(xp / 10),
    job = role(a),
    lv = hero.lv,
    // Captured Warden panels already include the growth for the first two levels.
    levels = hero.id === 5 ? Math.max(0, lv - 2) : lv,
    melee = ['Fighter', 'Guardian', 'Assassin'].includes(job)
  a.flat = { hp: a.hp, atk: a.atk, def: a.def, atkSpd: a.atkSpd }
  a.percent = {
    hp:
      player +
      (job === 'Guardian' ? 2 : melee ? 1 : 0) * levels +
      (p.sockets.includes(1) && a.range > 200 ? 6 : 0),
    atk: player + (job === 'Assassin' ? levels : 0) + (p.skin === 2 ? 5 : 0),
    def: player + (melee && job !== 'Assassin' ? levels : 0),
    atkSpd: 0,
  }
  a.luck = 0
  a.heal = 0
  for (let gem of hero.stones) {
    const k = gem.stat || 'heal'
    if (k in a.flat) a.flat[k] += gem.value
    else a[k] = (a[k] || 0) + gem.value
  }
  // Full Power experiment only. Numeric attributes match text.2001/2004/2010.
  // Slot mapping and the choice of value1 need runtime confirmation.
  if (p.full)
    for (const id of Object.values(hero.runes || {})) {
      const rune = raw.rune[id]
      if (rune) a.flat[runeStat(rune)] += rune.value1
    }
  attributes(a)
  a.motionRate = 1 + 0.1 * Math.floor((a.atkSpd - H(a.id).atkSpd) / 200)
  a.attackIntervalSeconds = 500 / (100 + a.atkSpd)
  a.nominalDps = a.atk / a.attackIntervalSeconds
  return a
}
// Explicit attack tags. Source attributes exist, skill joins inferred.
const elementBoost = {
  dark: 873,
  fire: 875,
  ice: 877,
  light: 879,
  lightning: 881,
  wind: 883,
  nature: 885,
  ground: 887,
}
const primary = {
  1: 'fire',
  2: 'nature',
  3: 'arcane',
  6: 'nature',
  10: 'dark',
  12: 'light',
  14: 'ice',
  15: 'dark',
  17: 'dark',
}
function element(a, kind) {
  return (
    {
      flame: 'fire',
      wind: 'wind',
      rain: 'wind',
      arrow: 'wind',
      roots: 'nature',
      bud: 'nature',
      drain: 'dark',
      ice: 'ice',
      blade: 'light',
      meteor: 'fire',
      stomp: 'ground',
      lightning: 'lightning',
      blood: 'dark',
    }[kind] ||
    primary[a.id] ||
    'physical'
  )
}
function enrage(a) {
  if (!a.boss || a.hits % 8 !== 0) return
  a.enraged = (a.enraged || 0) + 1
  a.hp *= 0.7
  a.atk = ordered(a.baseAtk, [100 * a.enraged])
  a.atkSpd = ordered(E(a.id).atkSpd, [40 * a.enraged])
  a.attackIntervalSeconds = 500 / (100 + a.atkSpd)
  spark(a, 'text', 14, '#ff8866', a, 'Enrage!', 50)
  sfx('rage')
}
function windup(a, b) {
  const frames = Math.round(9 / (a.motionRate || 1))
  a.aim = Math.atan2(b.y - a.y, b.x - a.x)
  a.face = b.x > a.x ? 1 : -1
  if (a.cd > frames) {
    a.preparing = false
    return false
  }
  if (!a.preparing) {
    a.preparing = true
    a.cd = Math.max(a.cd, frames)
    a.chargeAt = r.t
    if (a.id && !a.foe && !a.owner && a.range < 200) sfx('draw')
    if (has(a, 22)) pierce(a, b, a.atk * (1 + 0.05 * (a.talents[8] || 0)), 3, 6, '#ff7c39')
  }
  if (a.cd > 0) return false
  a.preparing = false
  return alive(b)
}
function dodge(a) {
  spark(a, 'text', 12, '#badeff', a, 'Miss')
  sfx('miss')
  return 0
}
function mealReset(day) {
  let old = p.daily
  if (old.day === day) return
  if (old.day) {
    let days = Math.max(1, Math.round((Date.parse(day) - Date.parse(old.day)) / 86400000))
    p.stored = Math.min(30, (p.stored || 0) + 4 * days - old.meals.length)
  }
  p.daily = { day, ad: 0, buy: 0, meals: [] }
}
function addEnergy(n) {
  regen()
  p.energy += n
  if (p.energy >= 30) p.clock = Date.now()
}
function blink(a, b) {
  spark(a, 'spark', 22, '#ffabe9')
  spark(b, 'ring', 43, '#ffafff')
  a.blink = r.t
  sfx('blink')
}
// Probabilities from text2 63005 and 63006. Guarantee box from sold_cardPack.
// Counter reset on the tenth pull is provisional. Grade indexes are pack-local.
function rollChest(id, roll) {
  const pack = raw.sold_cardPack[id]
  const guarantee = pack.guaranteedReward[0].split(':')[1]
  const distribution = id === 6 ? [80, 96, 99, 99.37, 99.47, 99.5, 100] : [93, 98.4, 99.4, 100]
  let grade = distribution.findIndex((t) => roll < t)
  if (++p.pity[id] >= pack.guaranteedNum) {
    const guaranteedRarity = { BX1013: 4, BX1014: 3 }[guarantee]
    grade = guaranteedRarity - (id === 6 ? 2 : 1)
    p.pity[id] = 0
  }
  return { grade, rarity: grade + (id === 6 ? 2 : 1), guarantee }
}
const gemsByStat = {
  heal: 'Heal Boost',
  hp: 'Max HP',
  atk: 'ATK',
  def: 'DEF',
  luck: 'Luck',
  atkSpd: 'Speed',
}
function jewel(id, grade, rarity) {
  const stat = pickLocal(Object.keys(gemsByStat))
  const value = { heal: 3, hp: 45, atk: 3, def: 2, luck: 4, atkSpd: 25 }[stat] * rarity
  return { id: ++p.jewelSerial, owner: pickLocal(unlocked), stat, grade, rarity, value }
}
const jewelArt = (stone) =>
  ({ hp: 'sig16', atk: 'sig37', def: 'sig10', luck: 'sig98', atkSpd: 'sig75' })[stone?.stat] || 's16'

const runeStat = (x) => ({ 1: 'hp', 4: 'atk', 10: 'def' })[x.attribute]
function switchRune(hero, rune) {
  if (!p.full || !hero.open) return false
  const slots = (hero.runes ??= {})
  if (slots[rune.type] === rune._id_) delete slots[rune.type]
  else slots[rune.type] = rune._id_
  save()
  return true
}
