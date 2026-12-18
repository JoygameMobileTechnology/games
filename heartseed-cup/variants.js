// Reserve champions use the effect text for passives and their four root skills.
// Magnitudes omitted from the descriptions are authored estimates.
function variantAttack(a, b, h, low, rand) {
  const roots = branches(a.id).map((x) => x.base),
    uses = (i) => has(a, roots[i]),
    cast = (i, s) => ready(a, roots[i], s),
    t = r.t
  switch (a.id) {
    case 3: {
      let total = 2 + uses(0) + Math.floor(rnd() * 3) * (uses(0) ? 2 : 1)
      for (let j = 0; j < total; j++) fire(a, j ? rand() : b, h / (1 + 0.35 * j), '#c693ff')
      if (uses(1)) for (let j = 0; j < 3; j++) fire(a, rand(), h, '#87eeff')
      if (uses(2)) fire(a, b, h, '#ff9340', 'flame')
      if (uses(3)) {
        spark(a, 'beam', 3, '#9effff', b)
        hit(a, b, h, true, 'lightning')
      }
      break
    }
    case 4:
      hit(a, b, h)
      if (a.hits % 4 == 0) {
        for (let e of r.foes.filter((x) => alive(x) && dist(a, x) < 100).slice(0, 2)) {
          spark(a, 'beam', 5, '#edc777', e)
          hit(a, e, (h * 2 + a.def) * (uses(0) ? 1.8 : 1))
        }
        if (uses(1)) zone(a, a, 52, 3, h + a.def, '#c3f8ff', 'blade')
      }
      if (uses(3) && rnd() < 0.4) pierce(a, b, h + a.max * 0.05, 4, 8, '#e4f8ef')
      break
    case 6:
      if (uses(0)) zone(a, b, 45, 3, h, '#ff7813')
      if (uses(1))
        area(a, b, 45, h, 'ice', (e) => {
          e.slow = t + 240
          if (rnd() < 0.05) e.stun = t + 60
        })
      if (cast(2, 8)) heal(a, low, low.max * 0.15)
      if (uses(3) && rnd() < 0.1) summon(a, b, 0.2, 15, 'slime')
      fire(a, b, h, '#98ef7f')
      break
    case 7:
      hit(a, b, h)
      if (a.hits % 5 == 0 && r.allies.filter((o) => o.owner == a.uid).length < 4)
        summon(a, a, 0.1, 999, 'ghoul')
      if (!alive(b) && cast(0, 2)) summon(a, b, 0.1, 10, 'ghoul')
      if (cast(3, 10)) pierce(a, b, h + a.max * 0.08, 99, 8, '#83ff7f')
      break
    case 12:
      b.weak = t + 300
      hit(a, b, h * (1 + 0.5 * uses(3)), true)
      if (!alive(b) || (a.hits % 3 == 0 && uses(3))) heal(a, low, h * (1 + 0.5 * uses(3)))
      if (uses(0) && a.hits % 3 == 0) pierce(a, b, h, 1, 5, '#fff372')
      if (cast(1, 15)) zone(a, b, 54, 8, h, '#ffec73')
      if (low.hp < low.max * 0.9 && cast(2, 8)) {
        a.hp *= 0.9
        heal(a, low, h * 2)
        area(a, low, 50, h, 'radiance')
      }
      break
    case 14:
      fire(a, b, h, '#96f6ff')
      if (rnd() < 0.2) b.slow = t + 120
      if (uses(0)) for (let j = 0; j < 3; j++) fire(a, rand(), h * 0.5, '#96f6ff')
      if (cast(1, 12)) zone(a, b, 57, 10, h, '#96f6ff', 'wind')
      if (cast(2, 15)) zone(a, b, 50, 3, h, '#91c3ff', 'ice')
      if (uses(3) && a.hits % 3 == 0) pierce(a, b, h, 8, 4, '#9dfaff')
      break
    case 15:
      hit(a, b, h * (1 + (a.stack || 0) / 100))
      if (!alive(b)) {
        heal(a, a, a.max * 0.01)
        a.stack = Math.min(100, (a.stack || 0) + 1)
        if (cast(3, 2)) zone(a, b, 35, 8, h, '#d888fe', 'wind')
      }
      if (cast(0, 15)) zone(a, b, 60, 3, h, '#ce73ff', 'drain')
      if (cast(1, 12)) {
        blink(a, b)
        a.x = b.x
        a.y = b.y
        for (let j = 0; j < 3; j++) fire(a, rand(), h, '#de6aff')
      }
      if (a.hp < a.max * 0.2 && cast(2, 20)) {
        a.x = low.x
        a.y = low.y
        heal(a, a, a.max * 0.4)
      }
      break
    case 16:
      a.hp *= 0.99
      hit(a, b, h * (1.5 + 0.3 * uses(1)))
      if (!alive(b)) heal(a, a, a.max * 0.03)
      if (low != a && cast(0, 20)) {
        low.hp *= 0.8
        low.fury = a.fury = t + 600
      }
      if (uses(1) && rnd() < 0.7) fire(a, rand(), h, '#ff7b34')
      if (uses(2) && a.hits % 8 == 0) pierce(a, b, h, 99, 5, '#ff7d38')
      if (uses(3) && a.hp > a.max * 0.5) {
        a.hp *= 0.99
        for (let j = 0; j < 4; j++) fire(a, rand(), h, '#ffd351')
      }
      break
    case 17:
      hit(a, b, h * 1.2)
      if (rnd() < 0.15) {
        b.poison = t + 300
        b.venom = a.uid
      }
      if (cast(0, 12)) area(a, a, 53, h, 'smoke', (e) => (e.smoke = t + 240))
      if (a.flash > t - 60 && cast(1, 16)) {
        summon(a, a, 0.6, 10, 'copy')
        a.y = Math.min(520, a.y + 58)
      }
      if (cast(2, 12)) for (let j = 0; j < 3; j++) area(a, a, 72, h, 'flurry')
      if (cast(3, 12)) {
        let o = rand()
        blink(a, o)
        a.x = o.x
        a.y = o.y
        hit(a, o, h * 2)
      }
      break
    case 18:
      for (let j = 0; j < 2; j++) {
        let v = hit(a, b, h * 0.5 * (1 + 0.1 * (a.rage || 0)))
        heal(a, a, v * Math.floor(5 * (1 - a.hp / a.max)) * 0.01)
      }
      if (!alive(b)) a.rage = 0
      if (cast(0, 3)) zone(a, a, 53, 3, h, '#ff8946')
      if (cast(2, 15)) for (let o of r.party) o.assault = t + 600
      if (a.hp < a.max * 0.6 && cast(3, 20)) {
        a.fury = t + 1200
        a.haste = 1
      }
  }
}

function effectHit(a, b, h, spell, tag) {
  let t = r.t
  if (b.exposed) h *= 1 + 0.02 * b.exposed
  if (a.ward && spell && B(870)) h *= 1.5
  if (b.spellMark && spell) h *= 1 + 0.03 * b.spellMark
  if (tag === 'ice' && B(876)) {
    b.slow = t + 180
    if (rnd() < 0.02) b.stun = t + 60
  }
  if (tag === 'lightning' && B(880)) b.spellMark = Math.min(100, (b.spellMark || 0) + 1)
  if (B(864) && (b.slow > t || b.stun > t || b.burn > t))
    b.exposed = Math.min(100, (b.exposed || 0) + 1)
  if (!a.owner && a.id) {
    let key =
      tag === 'wind' && B(882)
        ? 'rush'
        : tag === 'nature' && B(884)
          ? 'growth'
          : tag === 'ground' && B(886)
            ? 'stone'
            : null
    if (key) {
      let o = pick(r.party.filter(alive))
      if (o) {
        o[key] = Math.min(10, (o[key] || 0) + 1)
        o[key + 'Time'] = t + 600
      }
    }
    if (tag === 'dark' && B(872)) {
      let inc = Math.min(H(a.id).hp * 5 - a.max, 0.01 * h)
      if (inc > 0) {
        a.max += inc
        a.hp += inc
      }
    }
    if (tag === 'light' && B(878)) heal(a, near(a, r.party), h * 0.08)
  }
  return h
}
function onSummonDeath(b) {
  let a = r.party.find((o) => o.uid == b.owner)
  if (B(857)) for (let k in a.cool) a.cool[k] -= 60
  if (B(859)) a.bonus = 4 * a.atk
  if (b.kind == 'imp') heal(a, a, a.max * 0.06)
  if (b.kind == 'bud' && has(a, 87)) heal(a, near(a, r.party), a.atk)
}
function effectDefense(a, b, h) {
  let t = r.t
  if (B(865) && (a.slow > t || a.burn > t || a.stun > t)) h *= 0.8
  if (B(868) && (b.guard > t || b.assault > t || b.phantom > t)) h *= 0.8
  if (B(858) && !b.owner && b.id) {
    let summons = r.allies.filter((x) => x.owner == b.uid && alive(x))
    if (summons.length) {
      for (let u of summons) hit(a, u, (h * 0.25) / summons.length)
      h *= 0.75
    }
  }
  return h
}
function cooldownEffects(a, k) {
  let t = r.t
  if (B(850) && rnd() < 0.2) a.cool[k] = t + 1
  if (B(852)) a.chargedAt = a.cool[k]
  if (B(851)) a.wardEnd = t + 300
}
function timedEffects(a) {
  let t = r.t
  for (let k of ['growth', 'rush', 'stone']) if (a[k] && a[k + 'Time'] <= t) a[k] = 0
  if (a.chargedAt && a.chargedAt <= t) {
    a.bonus = a.atk * 2
    a.chargedAt = 0
  }
  if (a.wardEnd && a.wardEnd <= t) {
    if (B(871) && a.absorbed) area(a, a, 54, a.absorbed * 4, 'ward')
    a.ward = 0
    a.absorbed = 0
    a.wardEnd = 0
  }
  if (a.overflowUntil < t) a.overflow = 0
  if (a.focus && a.focusUntil < t) a.focus = 0
  if (a.stack && a.frenzyEnd < t && a.id == 8) a.stack = 0
  if (a.stack && a.id == 10 && a.frenzyEnd < t) a.stack = 0
  if (a.phantom == t && has(a, 1002)) {
    let b = near(
      a,
      r.party.filter((o) => o != a),
    )
    if (b) {
      a.x = b.x
      a.y = b.y
    }
    heal(a, a, a.max * 0.15)
  }
  if (has(a, 1003) && a.phantom + 300 > t && t % 30 == 0) area(a, a, 46, a.atk * 0.5, 'phantom')
  if (has(a, 13) && a.cd > 0 && t % 30 == 0) {
    let o = near(a, r.foes, a.range / 3)
    if (o) fire(a, o, a.atk * 0.5, '#ff973b')
  }
}
