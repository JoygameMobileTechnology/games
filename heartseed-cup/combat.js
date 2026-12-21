'use strict'
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  alive = (a) => a.hp > 0,
  has = (a, k) => a.skills.includes(k),
  B = (k) => r.bless.includes(k)
const near = (a, list, d = 1e5) => {
  let b
  for (let x of list)
    if (alive(x)) {
      let t = (x.x - a.x) ** 2 + (x.y - a.y) ** 2
      if (t < d * d) {
        b = x
        d = Math.sqrt(t)
      }
    }
  return b
}
// Visual footprint only. Contact, steering and spawn separation use radius.
const foeSize = (a) => (a.boss ? a.radius * 2.18 : a.id === 1 ? 30 : a.radius * 2.66)
function spark(a, type, size, color, b = a, label = '', life = 22) {
  if (!fast)
    fx.push({
      type,
      source: a.uid,
      track: type === 'beam' ? b.uid : 0,
      emitter: type == 'beam' && a.id == 10 && !a.foe && !a.owner ? a.uid : 0,
      size,
      color,
      x: a.x,
      y: a.y - 12,
      X: b.x,
      Y: b.y - 12,
      label,
      overhead:
        type === 'text' ? (!a.id ? 76 : a.boss ? 63 : !a.foe && a.range >= 200 ? 59 : 35) : 0,
      life: type === 'text' ? 28 : life,
      t: 0,
      art: a.art,
    })
}
function spawn(z) {
  let w = r.wave,
    s = E(z.id),
    a = unit({ ...s, id: z.id }, z.x, 154)
  a.foe = true
  a.art = 'e' + a.id
  a.hp = a.max = Math.round(a.hp * w.hpScale)
  a.baseAtk = a.atk = Math.round(a.atk * w.damageScale)
  if (!r.replay && !r.setup.noFire) (p.seen ??= {})[a.id] = true
  a.radius = a.boss ? 26 : a.id == 1 ? 8 : 11
  let alt = 0
  while (r.foes.some((b) => dist(a, b) < a.radius + b.radius + 1) && alt++ < 80) {
    a.x = 40 + ((z.x + alt * 49) % 280)
    if (alt % 6 == 0) a.y -= 12
  }
  r.foes.push(a)
  sfx('spawn', a.x)
  spark(a, 'ring', 18, '#ffedc2')
}
function heal(a, b, h, drain = false) {
  if (!b || !alive(b)) return
  h += a.heal || 0
  let gain = Math.min(b.max - b.hp, h),
    extra = h - gain
  a.healed += gain
  b.hp += gain
  if (B(861) && extra) {
    b.ward += extra
    b.wardEnd = r.t + 600
  }
  if (B(854) && !b.owner)
    for (let m of r.allies) if (m.owner == b.uid && alive(m)) m.hp = Math.min(m.max, m.hp + h)
  if (B(856) && extra) {
    let o = r.party.find((m) => alive(m) && m.hp < m.max)
    if (o) o.hp = Math.min(o.max, o.hp + extra * 0.25)
  }
  if (B(860) && extra) {
    b.overflow = extra * 0.5
    b.overflowUntil = r.t + 600
  }
  if (B(855)) a.bonus = (a.bonus || 0) + extra / 2
  if (B(862) && a != b) area(a, b, 47, a.atk, 'bloom')
  if (gain > 20 && !drain) {
    sfx('heal', b.x)
    spark(b, 'beam', 6, '#fdeb82', { x: b.x, y: b.y - 55 }, '', 18)
  }
  if (!fast && drain && gain > 0) spellLabel(b, gain, false, true)
  else if (gain >= 1) spark(b, 'text', 12, '#8cff94', b, '+' + Math.floor(gain))
  return gain
}
function summon(a, b, scale, duration, kind) {
  let m = unit({ ...H(a.id), id: a.id }, b.x + rnd() * 22 - 11, b.y + 10)
  m.owner = a.uid
  m.kind = kind
  m.art = kind == 'bud' ? 's2' : kind == 'oak' ? 's5' : 'h' + a.id
  m.expires = r.t + duration * 60
  m.atk = a.atk * scale
  m.def = a.def * scale
  m.hp = m.max = a.max * scale
  if (kind == 'bud') {
    m.moveSpeed = 0
    m.range = 300
  }
  if (kind == 'guard') {
    m.range = 100
  }
  r.allies.push(m)
  sfx('summon', m.x)
  spark(m, 'ring', 25, '#6ffff0')
  return m
}
function hit(a, b, h, spell = false, tag = element(a), impact = null) {
  if (!b || !alive(b)) return 0
  let owner = a.owner ? r.party.find((o) => o.uid == a.owner) : a,
    crit = rnd() < 0.05 + (B(846) && b.slow > r.t ? 0.2 : 0) + (a.assault > r.t && a.crit ? 0.2 : 0)
  if (b.foe && b.id == 1 && (spell || a.range > 200) && rnd() < 0.05) return dodge(b)
  if (b.foe) {
    h = effectHit(a, b, h, spell, tag)
    if (a.id == 14 && [3, 4].includes(b.id)) h *= b.id == 3 ? 2 : 1.5
    if (b.id == 5 && a.id == 14) h *= 0.6
    if (b.id == 5 && a.id == 1) h *= 1.5
    if (a.fury > r.t) h *= 2
    if (B(elementBoost[tag])) h *= 2
    if (a.id === 13) h *= 1 + (a.focus || 0) * 0.01
    if (a.assault > r.t || (a.ward && B(869))) h *= 1.5
    if (a.phantom > r.t) h *= 2
    h += a.bonus || 0
    a.bonus = 0
  } else {
    h = effectDefense(a, b, h)
    if (b.id == 18 && has(b, branches(18)[1].base)) b.rage = Math.min(20, (b.rage || 0) + 1)
    if (b.id == 4 && has(b, branches(4)[2].base)) {
      hit(b, a, b.def, true)
      b.blocked = (b.blocked || 0) + 1
      if (b.blocked % 10 == 0) b.ward += h * 4
    }
    if (a.smoke > r.t && rnd() < 0.4) return dodge(b)
    if (a.weak > r.t) h *= 0.75
    if ((b.phantom > r.t && rnd() < 0.5) || (has(b, 1002) && rnd() < 0.1)) {
      if (has(b, 1001)) summon(b, a, 0.3, 5, 'copy')
      return dodge(b)
    }
    if (b.guard > r.t) h *= 1 - (b.reduc || 0)
    if (has(b, 1000) && !(b.cool[1000] > r.t)) {
      b.cool[1000] = r.t + 720
      b.phantom = r.t + 300
      heal(b, b, b.max * 0.1)
    }
  }
  let def =
      b.def * (a.foe && (a.id == 3 || a.id == 4) ? 0.5 : 1) +
      (b.flat?.def ?? b.def) *
        (0.1 * (b.stone || 0) +
          (b.guard > r.t ? 0.5 : 0) +
          (b.id === 9 ? 0.02 * (b.stack || 0) : 0)),
    v = Math.max(1, (crit ? 1.5 : 1) * h - def) * (1 - Math.min(0.6, (b.dr || 0) / 100))
  if (b.ward) {
    let absorb = Math.min(v, b.ward)
    v -= absorb
    b.ward -= absorb
    if (!b.ward) {
      spark(b, 'spark', 23, '#83f6ff')
      sfx('break', b.x)
    }
    b.absorbed = (b.absorbed || 0) + absorb
  }
  if (b.id) v = Math.min(b.hp, v)
  b.hp -= v
  b.taken += v
  owner.dmg += v
  b.flash = r.t + 6
  b.impact = Math.atan2(b.y - a.y, b.x - a.x)
  if (!fast && v > 0) {
    sfx(b === r.wall ? 'wall' : crit ? 'crit' : 'hit', b.x)
    if (impact) impact.targets.push({ uid: b.uid, x: b.x, y: b.y, crit })
    else spark(b, 'spark', crit ? 15 : 9, crit ? '#ffe453' : b.foe ? '#fff2cd' : '#ff4387')
    if (p.damage && impact) spellLabel(b, v, crit, false)
    else if (p.damage)
      spark(
        b,
        'text',
        crit ? 15 : 12,
        crit ? '#ffdf43' : b.foe ? 'white' : '#ff95bb',
        b,
        Math.ceil(v),
      )
  }
  if (!alive(b)) {
    spark({ ...b, art: b.art || 'h' + b.id }, 'fall', b.foe ? foeSize(b) : 38, '#fff', b, '', 25)
    if (b.foe) {
      sfx('fall', b.x)
      r.xp += b.boss ? r.wave.bossXp : r.wave.killXp
      r.kills++
      spark(b, 'xp', 5, '#66ffff', { x: 55, y: 88 }, '', 29)
      if (tag === 'fire' && B(874))
        area(
          a,
          b,
          45,
          a.atk,
          'chainFire',
          (e) => {
            e.burn = r.t + 240
            e.burner = a.owner || a.uid
          },
          'blast',
        )
      if (has(a, 906)) {
        area(a, b, 50, a.atk, 'disrupt')
        if (has(a, 909)) {
          a.stack = Math.min(10, (a.stack || 0) + 1)
          a.frenzyEnd = r.t + 300
        }
      }
      if (a.id == 10 && has(a, 918)) summon(a, b, 0.4, 8, 'guard')
    } else if (b.owner) onSummonDeath(b)
    else if (b.id && !b.owner) {
      b.downAt = r.t
      b.deaths = (b.deaths || 0) + 1
      b.inspired = b.inspireUntil = b.ward = b.stacks = b.preparing = 0
      attributes(b)
      b.revive = r.t + b.reviveSeconds * 60
      b.stack = 0
      sfx('down', b.x)
    }
  }
  if (b.foe && b.id == 2 && alive(a) && !a.foe) {
    let target = pick(r.party.filter(alive)) || a
    spark(b, 'beam', 2, '#ff4884', target, '', 10)
    hit(b, target, b.atk * 0.2)
  }
  if (b.foe && alive(b) && (b.id == 5 || b.id == 6) && (!b.charge || (b.id == 6 && rnd() < 0.12)))
    b.charge = r.t + 42
  if (!b.foe && b.thorns > r.t && alive(a)) hit(b, a, b.atk, true)
  if (b.foe && a.id == 8 && has(a, 742)) {
    const restored = heal(a, a, v * 0.04, true)
    if (!fast && restored > 0) siphon(a, b, 'blood')
  }
  return v
}
const areaRadius = (radius) => radius * (B(853) ? 1.3 : 1)
function area(a, b, radius, h, style, fn, tag = element(a), leech) {
  radius = areaRadius(radius)
  const field = b.until !== undefined && b.next !== undefined
  const impact = fast ? null : spellImpact(a, b, radius, style, field)
  let sum = 0
  for (let e of r.foes)
    if (alive(e) && dist(b, e) < radius + e.radius) {
      sum += hit(a, e, h, true, tag, impact)
      const stun = e.stun
      if (fn) fn(e)
      if (impact && style === 'roots' && e.stun > r.t && e.stun !== stun)
        fx.push({ type: 'bind', uid: e.uid, life: e.stun - r.t, t: 0 })
    }
  if (leech !== undefined) {
    const restored = heal(a, a, sum * leech, true)
    if (impact && restored > 0 && sum > 0)
      for (const target of impact.targets) siphon(a, target, 'blood')
  }
  return sum
}
// Keep presentation separate from damage tags, including old untyped zones in saves.
function fieldStyle(z) {
  return z.kind || (z.color === '#ffec73' ? 'sanctuary' : 'embers')
}
function zone(a, b, radius, duration, h, color, kind) {
  r.zones.push({
    born: r.t,
    owner: a.uid,
    x: b.x,
    y: b.y,
    radius,
    until: r.t + duration * 60,
    next: r.t,
    damage: h,
    color,
    kind,
  })
}
function pierce(a, b, h, n, width, color) {
  let len = dist(a, b) || 1,
    dx = (b.x - a.x) / len,
    dy = (b.y - a.y) / len
  const fan = a.id === 11 && !fast ? spellImpact(a, a, width, 'fan', false) : null
  if (fan) fan.aim = Math.atan2(dy, dx)
  else spark(a, 'beam', width, color, { x: a.x + dx * 600, y: a.y + dy * 600 }, '', 13)
  for (let e of r.foes)
    if (
      n > 0 &&
      alive(e) &&
      Math.abs((e.x - a.x) * dy - (e.y - a.y) * dx) < width + e.radius &&
      (e.x - a.x) * dx + (e.y - a.y) * dy >= 0
    ) {
      hit(a, e, h, true, element(a), fan)
      n--
      if (has(a, 904)) e.slow = r.t + 240 * (B(863) ? 1.4 : 1)
      if (has(a, 4)) e.burn = r.t + 120
    }
}
function fire(a, b, h, color = '#9dffea', kind = '', time = 0) {
  let j = r.bolts.filter((o) => o.owner === a.uid && o.born === r.t).length
  r.bolts.push({
    born: r.t,
    angle: a.aim || 0,
    x: a.x + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 7,
    y: a.y + 2 * j,
    owner: a.uid,
    uid: b.uid,
    h,
    color,
    kind,
    time,
  })
}
function ready(a, k, seconds) {
  if (!has(a, k) || r.t < a.cool[k]) return false
  a.cool[k] = r.t + seconds * 60 * (B(867) && (a.guard > r.t || a.assault > r.t) ? 0.8 : 1)
  if (B(851)) a.ward += a.max * 0.01 * seconds
  cooldownEffects(a, k)
  return true
}
const rangedCues = { 1: 'kindle', 2: 'twig', 14: 'frost' }
function attackCue(a) {
  if (a.foe) return 'scratch'
  if (a.id === 10) return 'beam'
  if (a.id === 13) return 'bow'
  if (a.range < 200) return 'blade'
  return rangedCues[a.id] || 'cast'
}
function attack(a, b) {
  let h = a.atk + (a.id === 9 && !a.foe && !a.owner ? a.flat.atk * 0.02 * (a.stack || 0) : 0),
    k = (i) => +has(a, i),
    t = r.t,
    rand = () => pick(r.foes.filter(alive)) || b
  a.hits++
  a.swing = t
  if (a.range < 200) a.contact = { x: b.x, y: b.y, aim: a.aim, face: a.face }
  sfx(attackCue(a), a.x)
  if (a.foe) {
    hit(a, b, h)
    enrage(a)
    if (a.id == 3) b.wilt = t + 180
    if (a.id == 4) {
      b.poisoned = t + 300
      b.stacks = (b.stacks || 0) + 1
      b.toxin = h * 0.15
    }
    return
  }
  if (a.owner) {
    if (a.kind == 'bud') {
      fire(a, b, h, '#8afa5a')
      if (
        has(
          r.party.find((x) => x.uid == a.owner),
          86,
        )
      )
        b.slow = t + 300
    } else hit(a, b, h)
    return
  }
  if (!a.id) {
    fire(a, b, h, '#65f8ff')
    return
  }
  let allies = r.party.filter(alive).sort((u, v) => u.hp / u.max - v.hp / v.max),
    low = allies[0]
  if (B(848)) for (let key in a.cool) a.cool[key] -= 30
  if (B(849) && rnd() < 0.2) area(a, a, 50, a.max * 0.1, 'force')
  if (B(847) && rnd() < 0.15) hit(a, b, h)
  if (a.range < 200) {
    for (let e of r.foes
      .filter((e) => e !== b && alive(e) && dist(a, e) < a.range / 3 + e.radius && dist(b, e) < 38)
      .slice(0, 2))
      hit(a, e, a.id === 5 ? h + a.def / 2 : h)
  }
  switch (a.id) {
    case 1: {
      h *= 1 + Math.floor(a.atkSpd / 10) / 100
      let n = 1 + (a.talents[13] || 0) + k(10) + k(11) + (k(12) && rnd() < 0.3 ? 1 : 0)
      while (n--) fire(a, b, h, '#ff952e', 'flame')
      if (k(2) && rnd() < 0.6)
        for (let i = 0; i <= k(5); i++)
          pierce(
            a,
            i ? rand() : b,
            h * (1 + 0.8 * k(3) + 0.05 * (a.talents[8] || 0)),
            3 + 2 * k(3) + 3 * k(4),
            6,
            '#ff7c39',
          )
      if (ready(a, 14, 15))
        area(a, b, 68, h * (1 + 0.5 * k(15) + 0.05 * (a.talents[41] || 0)), 'flare', (e) => {
          if (k(15)) e.stun = t + 120
          if (k(16)) zone(a, e, 46, 8, h * 0.5, '#ffa533')
        })
      break
    }
    case 2: {
      fire(a, b, h * 0.5, '#9bfd57', 'bud')
      if (ready(a, 77, 6))
        zone(
          a,
          b,
          47 * (1 + 0.8 * k(79)),
          4 + k(78),
          h * (1 + 0.5 * (k(78) + k(79))),
          '#81dd43',
          'roots',
        )
      if (ready(a, 81, 10)) {
        low.thorns = t + 600
        heal(a, low, h)
        if (k(82)) low.ward += low.max * 0.15
        if (k(84)) area(a, low, 55, h, 'roots', (e) => (e.stun = t + 60))
      }
      if (ready(a, 89, 12))
        zone(a, b, 48 * (1 + 0.5 * k(90)), 3 + 3 * k(92), h * (1 + 0.5 * k(90)), '#a0ffff', 'wind')
      break
    }
    case 5:
      hit(a, b, h + a.def / 2)
      if (a.hits % 6 == 0) {
        for (let o of allies.filter((o) => !(o.lock > t)).slice(0, 1 + 2 * k(400))) {
          heal(a, o, (h + a.def) * (1 + 0.8 * k(399)))
          o.lock = t + 300
          if (k(397)) o.inspireUntil = t + 300
          if (k(397) && !(o.inspired >= 10)) {
            o.inspired = (o.inspired || 0) + 1
            attributes(o)
          }
        }
        if (k(398)) heal(a, a, h)
        if (k(401)) {
          low.guard = t + (B(866) ? 840 : 600)
          low.reduc = k(403) * 0.2
          if (k(402)) low.ward += low.max * 0.15
        }
        if (k(405)) {
          let u = allies.sort((x, y) => y.hp - x.hp)[0]
          u.assault = t + (B(866) ? 840 : 600)
          u.haste = k(406)
          u.crit = k(407)
        }
      }
      if (ready(a, 409, 15) && r.allies.filter((x) => x.owner == a.uid).length < 2 + 2 * k(411))
        summon(a, a, 0.2 * (1 + 0.6 * k(411)), 999, 'oak')
      break
    case 8:
      if (k(739)) {
        a.frenzyEnd = t + 300
        a.hp *= 0.98
        a.stack = Math.min(10, (a.stack || 0) + 1)
        h *= 1 + 0.06 * a.stack
      }
      hit(a, b, h)
      if (k(731))
        for (let j = 0; j < 1 + k(734) * 2; j++)
          area(
            a,
            j ? rand() : b,
            27 * (1 + k(733)),
            (h + a.regen5) * (1 + 0.4 * k(732) + 0.5 * k(733)),
            'claw',
            null,
            element(a),
            0.1 * k(732),
          )
      if (a.hits % 5 == 0) {
        let v = (h + a.max * 0.1 + a.regen5) * (1 + 0.5 * k(729)),
          d = 60 * (1 + 0.5 * k(729))
        area(a, a, d, v, 'nova', null, element(a), 0.1)
        if (k(727)) zone(a, a, d, 3 + 2 * k(730), v, '#dc1459', 'blood')
        if (k(735)) summon(a, a, (0.2 + 0.1 * k(737)) * (1 + 0.4 * k(736)), 15 + 6 * k(738), 'bat')
      }
      break
    case 9:
      hit(a, b, h)
      if (a.hits % 5 == 0) {
        let stomp = (o) =>
          area(
            a,
            o,
            55 * (1 + 0.8 * k(804)),
            (h + a.max * 0.1) * (1 + 0.5 * k(803)),
            'stomp',
            (e) => {
              if (rnd() < 0.1) e.stun = t + 120
              if (k(803)) e.slow = t + 300
              if (k(807)) {
                a.stack = Math.min(50, (a.stack || 0) + 1)
                a.buff = t + 300
              }
            },
            'ground',
          )
        stomp(a)
        for (let j = 0; j < k(806) + k(808) + k(805) * 2; j++) stomp(rand())
        if (k(809)) for (let i = 0; i < 3; i++) area(a, rand(), 30, h * 0.6, 'quake')
        if (k(802)) area(a, a, 90, h, 'aftershock')
        if (k(814))
          for (let j = 0; j < 3 + 2 * k(815); j++) {
            let o = rand()
            area(
              a,
              o,
              42 * (1 + 0.6 * k(816)),
              h + a.max * 0.1 + a.def,
              'meteor',
              (e) => {
                if (k(816) && rnd() < 0.25) e.stun = t + 60
              },
              'fire',
            )
            if (k(817)) zone(a, o, 42, 4, h, '#ffa533')
          }
      }
      if (ready(a, 810, 25))
        for (let j = 0; j < 3 + k(812); j++)
          summon(a, a, 0.2 + 0.2 * k(811), 20 + 5 * k(812), 'imp')
      break
    case 10: {
      if (!(a.channel > t)) {
        a.channel = t + 300 * (1 + k(907))
        a.beats = 0
        if (k(908)) {
          b.stun = t + 120
          hit(a, b, h)
        }
      }
      if (ready(a, 910, 8))
        summon(a, b, (0.4 + 0.2 * k(911)) * (1 + 0.6 * k(912)), 20 + 5 * k(911), 'guard')
      let v =
        h *
        0.25 *
        (1 + Math.floor(a.atkSpd / 5) / 100) *
        (1 + 0.8 * k(907)) *
        (1 + 0.05 * k(906) * a.beats + 0.1 * (a.stack || 0))
      spark(a, 'beam', 3, '#d53cff', b, '', 16)
      hit(a, b, v, true)
      if (k(902) && a.beats % 3 == 0)
        for (let j = 0; j <= k(905); j++)
          pierce(
            a,
            j ? rand() : b,
            h * (1 + 0.5 * (k(903) + k(904))),
            999,
            9 + 9 * k(903),
            '#ca32ff',
          )
      if (k(914)) {
        let o = pick(r.foes.filter((e) => alive(e) && e != b && dist(e, b) < 90 * (1 + k(917))))
        if (o) {
          spark(b, 'beam', 3, '#df6fff', o)
          hit(a, o, v * (1 + 0.5 * k(915) + k(917)), true)
          if (k(915) && rnd() < 0.1) o.stun = t + 60
          if (k(916)) heal(a, low, v)
          if (k(917)) hit(a, rand(), v, true)
        }
      }
      a.beats++
      break
    }
    case 11:
      hit(a, b, h)
      if (a.hits % 4 == 0)
        summon(a, pick(r.foes.filter((e) => dist(a, e) < 80)) || b, 0.3, 5, 'copy')
      if (ready(a, 992, 10)) {
        if (k(993)) area(a, a, 50, h, 'mirror')
        for (let j = 0; j <= k(994); j++) {
          let c = summon(a, a, k(1012) ? 0.4 : 0.3, 20, 'copy')
          if (k(995)) area(a, c, 52, h, 'mirror')
        }
      }
      if (ready(a, 996, 10)) {
        if (k(997)) area(a, a, 52, h, 'mirror')
        if (k(998)) summon(a, a, 0.3, 8, 'copy')
        let o = rand()
        spark(a, 'beam', 5, '#ffd1fd', o)
        blink(a, o)
        a.x = o.x
        a.y = Math.max(162, o.y)
        area(a, a, 52, h, 'blinkCut')
        if (k(999))
          for (let j = -1; j <= 1; j++) area(a, { x: a.x + j * 40, y: a.y - 15 }, 47, h, 'blinkCut')
      }
      if (ready(a, 1004, 12)) {
        for (let j = 0; j < 8 + 4 * k(1005); j++) {
          let angle = (j * 6.283) / (8 + 4 * k(1005))
          pierce(
            a,
            { x: a.x + Math.cos(angle), y: a.y + Math.sin(angle) },
            h * (1 + 0.5 * k(1006)),
            3 + 3 * k(1006),
            4,
            '#ec83ff',
          )
        }
      }
      break
    case 13: {
      let targets = r.foes
        .filter((e) => alive(e) && dist(e, a) <= a.range / 3 + 10)
        .sort((u, v) => dist(u, a) - dist(v, a))
      for (let o of targets.slice(0, 3 + k(1077) + k(1078) + k(1079)))
        fire(a, o, h * 0.5, '#efffa3', 'arrow')
      if (k(1080) && rnd() < 0.3)
        for (let j = 0; j < 5; j++) fire(a, rand(), h, '#b0faff', 'volley')
      if (k(1081)) fire(a, b, h, '#7eefff', 'volley')
      if (k(1082)) {
        a.focus = Math.min(50, (a.focus || 0) + 1)
        a.focusUntil = t + 240
      }
      if (k(1084) && rnd() < 0.4) pierce(a, b, h, 999, 4, '#76ffdb')
      if (ready(a, 1089, 12))
        zone(
          a,
          rand(),
          65 * (1 + 0.6 * k(1091)),
          4 + 2 * k(1092),
          h * (1 + 0.5 * (k(1090) + k(1091))),
          '#ffdf65',
          'rain',
        )
      break
    }
    default:
      variantAttack(a, b, h, low, rand)
  }
}
const poses = new WeakMap()
function trackMotion(a) {
  let pose = poses.get(a)
  if (
    !pose ||
    pose.t !== r.t - 1 ||
    a.blink === r.t ||
    a.rise === r.t ||
    Math.hypot(a.x - pose.x, a.y - pose.y) > 12
  ) {
    poses.set(a, {
      x: a.x,
      y: a.y,
      t: r.t,
      stride: a.uid,
      gait: 0,
      face: a.face || 1,
      turn: 0,
      vx: 0,
      vy: 0,
    })
    return
  }
  pose.t = r.t
  const dx = a.x - pose.x,
    dy = a.y - pose.y,
    drift = Math.hypot(dx, dy)
  // At normal speed this trails a moving actor by about one pixel. Keep
  // subpixel steering reversals inside the planted stance.
  const travel = drift > 0.19 ? drift * (drift > 3 ? 0.64 : 0.38) : 0
  if (travel) {
    pose.x += (dx * travel) / drift
    pose.y += (dy * travel) / drift
  }
  // Filter signed velocity before taking its length so alternating pushes
  // at a crowded front cancel rather than adding two imaginary steps.
  const weight = travel ? travel / drift : 0
  pose.vx += (dx * weight - pose.vx) * 0.32
  pose.vy += (dy * weight - pose.vy) * 0.32
  const speed = Math.hypot(pose.vx, pose.vy)
  const moving = travel > 0.095 && speed > 0.085 && a.hp > 0 && !a.preparing && !(a.stun > r.t)
  pose.gait += ((moving ? Math.min(1, speed / 0.28) : 0) - pose.gait) * 0.32
  if (moving) pose.stride += Math.min(speed, travel) * (a.foe && !a.boss ? 0.46 : 0.245)
  const look = a.preparing || a.swing === r.t ? Math.cos(a.aim) : moving ? pose.vx / speed : 0
  if (Math.abs(look) > 0.19 && Math.sign(look) !== pose.face) {
    if (++pose.turn >= 4 || a.swing === r.t) {
      pose.face = Math.sign(look)
      pose.turn = 0
    }
  } else pose.turn = 0
}
function walk(a, b) {
  let d = dist(a, b) || 1,
    m = Math.min(
      d,
      (a.moveSpeed / 180) *
        (1 + (a.inspireUntil > r.t ? 0.5 : 0) + (a.phantom > r.t ? 1 : 0)) *
        (a.slow > r.t ? 0.5 : 1) *
        (a.charge > r.t ? 4 : 1),
    )
  a.aim = Math.atan2(b.y - a.y, b.x - a.x)
  a.face = b.x > a.x ? 1 : -1
  a.preparing = false
  a.x += ((b.x - a.x) * m) / d
  a.y += ((b.y - a.y) * m) / d
}
function tick() {
  if (r.done || r.hand) return
  r.t++
  let w = r.wave,
    dt = r.t - r.start,
    none = r.setup.noFire
  while (r.q.length && dt >= r.q[0].at) spawn(r.q.shift())
  let allies = [...r.party, ...r.allies, r.wall]
  for (let a of allies) {
    if (!alive(a)) {
      if (a.revive) {
        let cost = r.wall.max * 0.006
        if (r.wall.hp <= cost) {
          a.revive++
          a.blockedRevival = true
          continue
        }
        a.blockedRevival = false
        if ((a.revive - r.t) % 60 === 0) r.wall.hp -= cost
        if (a.revive <= r.t) {
          a.revive = 0
          a.hp = a.max
          a.x = a.ox
          a.y = a.oy
          a.rise = r.t
          spark(a, 'beam', 10, '#ffe799', { x: a.x, y: a.y - 75 }, '', 24)
          sfx('rise', a.x)
          a.born = r.t
          spark(a, 'ring', 50, '#ffe458')
        }
      }
      continue
    }
    if (none) continue
    if (a.id && !a.owner) timedEffects(a)
    if (a.poisoned > r.t && r.t % 60 == 0) {
      let d = Math.ceil(a.toxin * a.stacks)
      a.hp = Math.max(a.id ? 1 : 0, a.hp - d)
      a.taken += d
      spark(a, 'text', 11, '#f393ff', a, d)
    } else if (a.poisoned <= r.t) a.stacks = 0
    if (a.buff && a.buff <= r.t) a.stack = 0
    if ((r.t - a.born) % 300 == 0 && a.regen5)
      heal(
        a,
        a,
        a.regen5 * (a.wilt > r.t ? 0.5 : 1) * (1 + 0.1 * (a.growth || 0)) + (a.overflow || 0),
      )
    if (a.thorns > r.t && r.t % 60 == 0 && r.party.some((m) => has(m, 83)))
      hit(a, near(a, r.foes), a.atk)
    if (ready(a, 85, 5) && r.allies.filter((x) => x.owner == a.uid).length < 6 + 2 * has(a, 88))
      summon(a, a, 0.8, 16, 'bud')
    let b = near(a, r.foes)
    a.cd--
    if (!b) {
      a.preparing = false
      if (a.id && !a.owner && dist(a, { x: a.ox, y: a.oy }) > 4) walk(a, { x: a.ox, y: a.oy })
      continue
    }
    a.face = b.x > a.x ? 1 : -1
    if (dist(a, b) > a.range / 3 + b.radius) {
      a.preparing = false
      if (a.moveSpeed) {
        let front = a.owner ? 142 : a.range > 200 ? 393 : role(a) === 'Assassin' ? 230 : 270
        walk(a, { x: b.x, y: Math.max(front, b.y) })
        if (a.y < front && !a.owner) a.y += a.moveSpeed / 180
      }
      continue
    }
    if (windup(a, b)) {
      attack(a, b)
      a.cd =
        a.id == 10 && !a.owner
          ? 15
          : Math.round(
              (30000 /
                (100 +
                  a.atkSpd *
                    (1 + 0.1 * (a.rush || 0) + (has(a, 739) ? 0.04 * (a.stack || 0) : 0)) *
                    (a.assault > r.t && a.haste ? 1.5 : 1))) *
                (has(a, 10) ? 1.5 : 1),
            )
    }
  }
  r.zones = r.zones.filter((z) => z.until > r.t)
  for (let z of r.zones) {
    if (z.kind == 'wind') {
      let o = near(z, r.foes)
      if (o) {
        z.x += (o.x - z.x) * 0.03
        z.y += (o.y - z.y) * 0.03
      }
    }
    if (z.next <= r.t) {
      z.pulseAt = r.t
      z.next += 30
      let a = r.party.find((x) => x.uid == z.owner)
      if (z.kind == 'wind' && has(a, 91) && z.next % 60 < 30) summon(a, z, 0.8, 6, 'bud')
      if (z.kind == 'roots' && has(a, 80))
        z.x = Math.max(45, Math.min(315, z.x + 28 * (z.x > 180 ? -1 : 1)))
      area(
        a,
        z,
        z.radius,
        z.damage * 0.5,
        fieldStyle(z),
        (e) => {
          if (z.kind == 'ice') e.stun = r.t + 31
          if (z.kind == 'drain') {
            const restored = heal(a, a, z.damage * 0.1, true)
            if (!fast && restored > 0) siphon(a, e, 'drain')
          }
          if (has(a, 1090) || has(a, 728)) e.slow = r.t + 45
          if (has(a, 78) && rnd() < 0.1) e.stun = r.t + 60
        },
        element(a, z.kind),
      )
    }
  }
  r.bolts = r.bolts.filter((z) => {
    let b = r.foes.find((e) => e.uid == z.uid),
      a = allies.find((e) => e.uid == z.owner)
    if (!a || !b) return false
    let d = dist(z, b)
    z.angle = Math.atan2(b.y - z.y, b.x - z.x)
    if (d > 6) {
      z.x += (6 * (b.x - z.x)) / d
      z.y += (6 * (b.y - z.y)) / d
      return true
    }
    let k = (i) => +has(a, i)
    if (z.kind == 'flame') {
      let rad = 47 * (1 + 0.6 * k(6) + 0.05 * (a.talents?.[9] || 0)),
        power = z.h * (1 + 0.6 * k(6) + 0.4 * k(7) + 0.05 * (a.id === 1 ? a.talents?.[29] || 0 : 0))
      area(
        a,
        b,
        rad,
        power,
        'fire',
        (e) => {
          if (k(7)) {
            e.burn = r.t + 120
            e.burner = a.uid
          }
          if (k(8) && !alive(e)) area(a, e, rad, power, 'chainFire', null, 'fire')
        },
        'fire',
      )
      if (k(9)) zone(a, b, rad, 3, power, '#ffa533')
    } else hit(a, b, z.h, false, element(a, z.kind === 'volley' ? 'arrow' : z.kind))
    if (z.kind == 'bud') {
      let buds = r.allies.filter((x) => x.owner == a.uid && x.hp > 0)
      if (buds.length >= 4 + 2 * k(85) + 2 * k(88)) buds[0].hp = 0
      summon(a, b, 0.8 + 0.1 * k(86), 12, 'bud')
      if (k(88)) heal(a, a, z.h)
    }
    if (z.kind == 'arrow') {
      if (k(1083) && (b.arrows = (b.arrows || 0) + 1) % 5 == 0) {
        b.stun = r.t + 120
        hit(a, b, z.h * 4)
      }
      let prev = b
      for (let n = 0; n < k(1085) + k(1087) + k(1088); n++) {
        let o = near(
          prev,
          r.foes.filter((x) => x != prev),
          90,
        )
        if (!o) break
        spark(prev, 'beam', 2, '#fafa68', o)
        const power = z.h * (1 + 0.8 * k(1086) + 0.3 * k(1087))
        hit(a, o, power, true, 'wind')
        if (k(1088)) {
          let dx = o.x - prev.x,
            dy = o.y - prev.y,
            len = Math.hypot(dx, dy) || 1
          let next = near(
            o,
            r.foes.filter(
              (e) =>
                e !== o &&
                (e.x - o.x) * dx + (e.y - o.y) * dy > 0 &&
                Math.abs((e.x - o.x) * dy - (e.y - o.y) * dx) < len * (e.radius + 3),
            ),
            150,
          )
          if (next) {
            spark(o, 'beam', 2, '#fff9ba', next)
            hit(a, next, power, true, 'wind')
          }
        }
        prev = o
      }
    }
    return false
  })
  for (let a of r.party) a.radius = 19
  separate(r.party.filter(alive), 3)
  const focus = {}
  for (let a of r.foes) {
    if (!alive(a) || a.stun > r.t) continue
    if (a.poison > r.t && r.t % 60 == 0)
      hit(
        r.party.find((x) => x.uid == a.venom),
        a,
        25,
      )
    if (a.burn > r.t && r.t % 30 == 0)
      hit(
        r.party.find((x) => x.uid === a.burner) || r.party.find((x) => x.id === 1) || r.party[0],
        a,
        30,
      )
    let b = none
      ? null
      : near(
          a,
          allies.filter((o) => (focus[o.uid] || 0) < aggro(o)),
          100,
        )
    if (!b && a.y > 485 && !none) b = r.wall
    if (b && !alive(b)) continue
    a.cd--
    if (b) {
      focus[b.uid] = (focus[b.uid] || 0) + 1
      a.face = b.x > a.x ? 1 : -1
      if (dist(a, b) <= a.range / 3 + 12) {
        if (windup(a, b)) {
          attack(a, b)
          a.cd = Math.round(a.attackIntervalSeconds * 60 * (a.slow > r.t ? 2 : 1))
        }
      } else {
        walk(a, b)
      }
    } else {
      a.preparing = false
      a.aim = Math.PI / 2
      a.y += a.moveSpeed / 180
    }
    if (none && a.y >= 580) a.hp = 0
  }
  // Separate solid footprints, allowing the upper sprite silhouettes to overlap in melee.
  separate(r.foes, none ? 15 : 2)
  // Read only the resolved footprint. Contact corrections and a walk command
  // that ends at the same point must not advance a step or flip the actor.
  if (!fast) for (const a of [...r.party, ...r.allies, ...r.foes]) trackMotion(a)
  r.foes = r.foes.filter(alive)
  r.allies = r.allies.filter((a) => alive(a) && a.expires > r.t)
  if (!alive(r.wall)) return finish(false)
  if (w.fieldChest && dt == 300) {
    r.chests.push({ x: [92, 257, 155][r.chests.length % 3], y: 310 + rnd() * 100, born: r.t })
    spark(r.chests.at(-1), 'spark', 37, '#69ff9c')
    sfx('chest', r.chests.at(-1).x)
  }
  let clear = !r.q.length && !r.foes.length
  if (clear && r.w == 30) return finish(true)
  let level = waveCache[r.stage][r.step]
  if (!none && level && r.xp >= level.xpToDraft && r.step < 30) {
    r.xp -= level.xpToDraft
    r.step++
    deal(level.draft)
    return
  }
  if (r.w < 30 && ((clear && dt >= w.nextAfterSeconds * 60) || dt >= w.capWaitSeconds * 60))
    nextWave()
}
const waveCache = [null, ...[1, 2].map((s) => [null, ...range(30).map((w) => wave(s, w))])]
function separate(arr, loops) {
  for (let n = 0; n < loops; n++) {
    let changed = false
    const orderedSweep = loops === 15
    if (orderedSweep) arr.sort((a, b) => a.y - b.y)
    let earliest = 0
    for (let i = 0; i < arr.length; i++) {
      let a = arr[i]
      if (orderedSweep) while (earliest < i && arr[earliest].y < a.y - 56) earliest++
      for (let j = earliest; j < i; j++) {
        let b = arr[j],
          dy = a.y - b.y,
          rad = a.radius + b.radius + 0.4
        if (Math.abs(dy) >= rad) continue
        let dx = a.x - b.x,
          dd = dx * dx + dy * dy
        if (dd >= rad * rad) continue
        let d = Math.sqrt(dd) || 0.001,
          f = ((rad - d) / d) * 0.5
        a.x += dx * f
        b.x -= dx * f
        a.y += dy * f
        b.y -= dy * f
        changed = true
      }
      a.x = Math.max(34, Math.min(326, a.x))
    }
    if (!changed) break
  }
}
