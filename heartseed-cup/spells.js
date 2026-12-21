'use strict'
// All dimensions and timestamps are simulation units. No rolls, timers or
// independent hit tests. Only the short-lived events live in the FX queue.
const spellInk = {
  fan: '#ea87ff',
  fire: '#ff6b18',
  flare: '#ff421d',
  chainFire: '#ff9223',
  embers: '#fa6326',
  meteor: '#ff8125',
  roots: '#97ed41',
  bloom: '#5bfaa6',
  wind: '#8effef',
  ice: '#69dfff',
  rain: '#ffce42',
  blade: '#bcf7ff',
  drain: '#c76aff',
  nova: '#ff1854',
  claw: '#f3266b',
  blood: '#c11257',
  quake: '#ffaf39',
  aftershock: '#ff7324',
  stomp: '#ffbf48',
  force: '#ffed96',
  disrupt: '#bf57ff',
  mirror: '#ffa4eb',
  blinkCut: '#e574ff',
  phantom: '#bc97ff',
  sanctuary: '#ffdd72',
  radiance: '#ffe1a0',
  smoke: '#5e4a82',
  flurry: '#9aff7c',
  ward: '#6cfef2',
}
function spellImpact(a, b, radius, style, field) {
  const cast = !field || b.born >= r.t - 1
  const e = {
    type: 'spell',
    style,
    field,
    cast,
    radius,
    x: b.x,
    y: b.y,
    owner: a.uid,
    fromX: a.x,
    fromY: a.y,
    aim: a.aim || 0,
    color: field ? b.color : spellInk[style],
    targets: [],
    t: 0,
    life: field ? Math.min(12, b.until - r.t) : 24,
  }
  fx.push(e)
  if (cast) spellSound(style, b.x)
  return e
}
// Sum only the simultaneous area receipts on the same actor. Separate
// attacks, ordinary damage labels, and the combat ledger stay independent.
function spellLabel(b, amount, crit, restore) {
  let text = fx.findLast((e) => e.areaText === restore && e.source === b.uid && r.t - e.stamp <= 1)
  if (!text) {
    spark(b, 'text', 12, restore ? '#8cff94' : 'white', b)
    text = fx.at(-1)
    text.areaText = restore
    text.stamp = r.t
    text.sum = 0
  }
  text.sum += amount
  if (crit) {
    text.color = '#ffdf43'
    text.size = 14
  }
  text.label = restore ? '+' + Math.ceil(text.sum) : Math.ceil(text.sum)
}
function siphon(a, b, style) {
  fx.push({ type: 'siphon', owner: a.uid, x: b.x, y: b.y, style, t: 0, life: 20 })
}
const spellGround = (() => {
  const tau = Math.PI * 2,
    cos = Math.cos,
    sin = Math.sin
  function stroke(c, w) {
    ctx.lineWidth = w
    ctx.strokeStyle = c
    ctx.stroke()
  }
  // A pointed crescent. The narrow bright edge leads the sweep.
  function sweep(angle, span, length, width, ink, bend = 0.54) {
    ctx.save()
    ctx.rotate(angle)
    if (span < 0) ctx.scale(1, -1)
    span = Math.abs(span)
    const end = length * bend
    ctx.beginPath()
    ctx.moveTo(length, 0)
    ctx.bezierCurveTo(
      length,
      -length * span * 0.44,
      end * cos(span) + length * 0.45,
      -length,
      end * cos(span),
      -end * sin(span),
    )
    ctx.bezierCurveTo(
      end * cos(span) + length * 0.36,
      -length + width * 1.35,
      length - width * 1.4,
      -length * span * 0.37,
      length,
      0,
    )
    ctx.fillStyle = ink
    ctx.fill()
    ctx.restore()
  }
  function coals(R, age, beat, burst, style, phase, count) {
    const progress = Math.min(1, age / 20)
    if (burst) {
      ctx.save()
      ctx.globalAlpha *= 1 - progress
      for (let j = 0; j < 6; j++) {
        const a = phase + (j * tau) / 6
        const flare = R * (0.33 + 0.65 * Math.sin(progress * 1.9))
        ctx.save()
        ctx.rotate(a)
        ctx.scale(flare, flare)
        ctx.beginPath()
        ctx.moveTo(0.07, -0.06)
        ctx.bezierCurveTo(0.28, -0.36, 0.48, -0.07, 0.68, -0.24)
        ctx.lineTo(0.58, -0.1)
        ctx.quadraticCurveTo(0.77, -0.01, 1, -0.09)
        ctx.bezierCurveTo(0.69, 0.19, 0.32, 0.27, 0.07, -0.06)
        ctx.fillStyle = '#ff5614'
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0.05, -0.03)
        ctx.quadraticCurveTo(0.34, -0.14, 0.51, -0.09)
        ctx.lineTo(0.43, -0.04)
        ctx.lineTo(0.81, 0.02)
        ctx.quadraticCurveTo(0.35, 0.21, 0.05, -0.03)
        ctx.fillStyle = '#ffdc57'
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }
    const spread = 1 - (1 - progress) ** 3
    for (let j = 0; j < count; j++) {
      const a = j * 2.4 + phase,
        k = (j + 0.55) / count
      const d = R * Math.sqrt(k) * (burst ? spread : 1)
      const t = burst ? progress : ((age + j * 17) % 36) / 36
      const size = (burst ? 6 * (1 - t) : 1.8 + beat * 2) * (1 + 0.28 * sin(j * 9))
      const x = d * cos(a) + 3 * sin(t * 5 + a)
      const y = d * sin(a) - t * (burst ? 15 : 9)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(burst && t < 0.5 ? a + 1.57 : 0.4 * sin(j + t * 6))
      const w = size + (burst ? 1.3 : 0.9)
      ctx.fillStyle = style === 'flare' ? '#e53311' : '#f84b12'
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(-w, -w, w * 0.5, -w * 3)
      ctx.quadraticCurveTo(w * 1.8, w * 1.4, -w, 0)
      ctx.fill()
      beam(0, 0, w * 0.2, -w * 1.4, t > 0.72 ? '#ffb42c' : '#ffe16d', w * 0.85)
      ctx.restore()
    }
  }
  function tendrils(R, age, beat, phase) {
    const reach = R * Math.min(1, 0.16 + age / 13)
    for (let j = 0; j < 7; j++) {
      ctx.save()
      ctx.rotate(phase + (tau * j) / 7)
      const w = reach * (0.91 + 0.08 * sin(j * 8))
      const kink = w * (0.26 + 0.06 * cos(j + age * 0.07))
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(w * 0.37, kink, w * 0.69, -kink, w, 0)
      ctx.moveTo(w * 0.46, 0)
      ctx.quadraticCurveTo(w * 0.63, kink, w * 0.8, kink * 0.67)
      stroke('#443526', 4.3)
      stroke('#569122', 2.9)
      stroke(beat > 0.32 ? '#ebff85' : '#ade94d', 1.1 + beat)
      beam(w * 0.77, kink * 0.72, w * 0.86, kink * 0.49, '#b4e746', 3)
      beam(w * 0.88, -kink * 0.23, w * 0.92, -kink * 0.49, '#96dc3e', 2.6)
      ctx.restore()
    }
  }
  function fissures(R, age, beat, phase, ice, count) {
    const reach = R * Math.min(1, 0.25 + age / 7)
    for (let j = 0; j < count; j++) {
      ctx.save()
      ctx.rotate(phase + (tau * j) / count)
      const w = reach * (0.9 + 0.09 * sin(j * 6.9)),
        h = w * 0.14
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(w * 0.36, h * 0.23)
      ctx.lineTo(w * 0.55, -h)
      ctx.lineTo(w * 0.7, h * 0.3)
      ctx.lineTo(w, -h * 0.5)
      ctx.moveTo(w * 0.7, h * 0.3)
      ctx.lineTo(w * 0.67, 2 * h)
      stroke(ice ? '#327fbc' : '#673428', ice ? 3 : 4.6)
      stroke(ice ? '#d1ffff' : '#ffb641', 1 + beat * 1.6)
      ctx.translate(w * 0.67, h * 1.6)
      ctx.rotate(-age * 0.024)
      const s = 2 + beat * 4
      ctx.fillStyle = ice ? '#9dffff' : '#bd6a36'
      ctx.beginPath()
      ctx.moveTo(0, -s * 1.9)
      ctx.lineTo(s * 0.83, 0)
      ctx.lineTo(0, s * 0.81)
      ctx.lineTo(-s * 0.7, -s * 0.16)
      ctx.fill()
      beam(-s / 2, -s, 0, s * 0.4, ice ? '#fff' : '#ffd277', 1.3)
      ctx.restore()
    }
  }
  // The outermost arrows use nearly the full radius. A planted shaft
  // replaces the flight streak at the damage tick, then decays into chaff.
  function shower(R, elapsed, cycle, phase, remaining) {
    const n = Math.ceil(R / 6) + 5
    for (let j = 0; j < n; j++) {
      const lead = j % 6
      const next = elapsed >= 18 + lead
      if (next && remaining <= 30 - elapsed) continue
      const age = elapsed - lead - (next ? 30 : 0)
      if (age > 15) continue
      const angle = j * 2.4 + phase + (cycle + +next) * 0.88
      const d = R * Math.sqrt((j + 0.55) / n)
      const x = cos(angle) * d,
        y = sin(angle) * d
      const h = Math.max(0, -age) * 7
      ctx.save()
      ctx.globalAlpha *= Math.min(1, (16 - age) / 7)
      if (age >= 0) {
        oval(x, y, 4, 1.8, '#53252699')
        if (age < 5) beam(x - age, y - 2, x + age, y - 2, '#fffbac', 2)
      }
      ctx.translate(x - h * 0.24, y - h)
      ctx.rotate(-0.235)
      beam(0, 0, 0, h ? -27 : -14, '#673724', 2.7)
      beam(0.4, -2, 0.4, h ? -27 : -14, h ? '#fffcc3' : '#ffd661', 1.4)
      beam(-2.4, -17, 0, -13, '#ff9525', 2.2)
      beam(2.4, -17, 0, -13, '#fff08d', 2.2)
      ctx.restore()
    }
  }
  function draw(e, field, density) {
    const style = field ? fieldStyle(e) : e.style
    const R = field ? areaRadius(e.radius) : e.radius
    const age = field ? r.t - (e.born ?? e.next - 30) : e.t
    const elapsed = field ? r.t - (e.pulseAt ?? e.next - 30) : age
    const remaining = field ? e.until - r.t : e.life - age
    if (remaining <= 0) return
    const pulse = Math.max(0, 1 - elapsed / 13) ** 2
    const phase = (e.owner * 1.73 + (field ? e.born || 0 : e.x * 0.06)) % tau
    const c = e.color
    const light = field ? Math.min(1, remaining / 7) : Math.min(1, remaining / 14)
    const alpha = light * density
    const x = e.y < 275 ? approach(e.x, e.y) : e.x,
      y = e.y
    ctx.save()
    ctx.globalAlpha = alpha
    // Follow the same projection as actor feet. Sample the entire footprint
    // through the narrow top entrance instead of flattening it into an oval.
    const wash = ctx.createRadialGradient(x, y, 0, x, y, R)
    const alphaByte = (value) => Math.round(value).toString(16).padStart(2, '0')
    wash.addColorStop(0, c + alphaByte(74 + pulse * 108))
    wash.addColorStop(0.58, c + alphaByte(34 + pulse * 42))
    wash.addColorStop(0.93, c + alphaByte((field ? 51 : 31) + pulse * 34))
    wash.addColorStop(1, c + '00')
    ctx.beginPath()
    if (y - R >= 275) ctx.arc(x, y, R, 0, tau)
    else
      for (let j = 0; j < 48; j++) {
        const a = (tau * j) / 48,
          u = e.x + R * cos(a),
          v = y + R * sin(a)
        const scale = (approach(326, v) - approach(34, v)) / 292
        ctx.lineTo(326 + (u - 326) * scale, v)
      }
    ctx.closePath()
    ctx.fillStyle = wash
    ctx.fill()
    if (field) {
      // Broken edge glints give a scale cue without a solid target circle.
      ctx.save()
      ctx.setLineDash([R * 0.13, R * 0.43, 2, R * 0.2])
      ctx.lineDashOffset = -age * 0.3
      stroke(c + 'bb', 1.5)
      ctx.restore()
    }
    ctx.translate(x, y)
    ctx.scale((approach(326, y) - approach(34, y)) / 292, 1)
    const spin = phase + age * 0.067
    const reach = R * Math.min(1, 0.38 + age / 9)
    switch (style) {
      case 'fire':
      case 'flare':
      case 'meteor':
      case 'chainFire':
      case 'embers':
        coals(
          R,
          age,
          pulse,
          !field,
          style,
          phase,
          Math.ceil((style === 'flare' ? 20 : 13) * density),
        )
        break
      case 'roots':
        tendrils(R, age, pulse, phase)
        break
      case 'wind':
        const caster = r.party.find((a) => a.uid === e.owner)
        const curls = caster?.id === 15 ? 2 : 3
        for (let j = 0; j < curls; j++) {
          const a = spin * 1.43 + (tau * j) / curls
          sweep(a, 1.78, reach, 8 + pulse * 6, c, 0.29)
          sweep(a, 1.78, reach, 2.3 + pulse * 2, '#f6ffff', 0.29)
          sweep(a - 1, 1.72, reach * 0.51, 4, '#ffffffca', 0.2)
          if (caster?.id === 14) {
            ctx.save()
            ctx.rotate(a + 0.3)
            beam(reach * 0.73, -6, reach * 0.81, 5, '#fff', 2)
            beam(reach * 0.77, -2, reach * 0.85, -5, c, 2)
            ctx.restore()
          } else if (caster?.id === 15) {
            sweep(-a, -1.58, reach * 0.74, 6, '#7730b6')
          } else
            beam(
              cos(a) * reach * 0.82,
              sin(a) * reach * 0.82,
              cos(a + 0.12) * reach * 0.81,
              sin(a + 0.12) * reach * 0.81,
              '#fffac1',
              2.2,
            )
        }
        break
      case 'ice':
      case 'quake':
      case 'stomp':
      case 'aftershock':
        fissures(R, age, pulse, phase, style === 'ice', style === 'quake' ? 4 : 7)
        break
      case 'rain':
        shower(R, elapsed, Math.floor(age / 30), phase, remaining)
        break
      case 'blood':
      case 'drain':
      case 'nova':
        for (let j = 0; j < 6; j++) {
          const a = (j * tau) / 6 + spin * 0.6
          const d = R * (style === 'nova' ? Math.min(1, age / 10) : 1 - ((age + j * 11) % 30) / 32)
          sweep(a, -0.94, reach * 0.96, 6 + 7 * pulse, c, 0.38)
          oval(d * cos(a), d * sin(a), 2.5, 3.5, '#ffabc9')
        }
        break
      case 'smoke':
        for (let j = 0; j < 9; j++) {
          const u = reach * 0.68 * cos(spin + j * 0.7),
            v = reach * 0.68 * sin(spin + j * 0.7)
          oval(u, v, R * 0.33, R * 0.28, '#34254e77')
          sweep(j * 0.7 + spin, 0.96, reach, 7, '#b9a4d5ad')
        }
        break
      case 'blade':
      case 'blinkCut':
      case 'mirror':
      case 'flurry':
      case 'phantom':
      case 'claw': {
        const n = style === 'flurry' || style === 'claw' ? 3 : 2
        const a = field ? phase + age * 0.084 + (1 - pulse) * 1.4 : e.aim + age * 0.16
        for (let j = 0; j < n; j++) {
          const angle = a + (j * tau) / n
          const dir = style === 'mirror' ? -1 : 1
          sweep(angle, dir * 1.75, reach, 10 + 6 * pulse, c, 0.77)
          sweep(angle, dir * 1.75, reach, 2.6 + 3 * pulse, '#fffde8', 0.77)
        }
        break
      }
      case 'disrupt':
      case 'ward':
      case 'force':
      case 'sanctuary':
      case 'radiance':
      case 'bloom':
        for (let j = 0; j < 8; j++) {
          ctx.rotate(tau / 8)
          const d = reach * (j % 2 ? 0.7 : 1)
          const w = (style === 'bloom' ? 0.19 : 0.09) * d
          ctx.beginPath()
          ctx.moveTo(d, 0)
          ctx.lineTo(d * 0.65, w)
          ctx.lineTo(d * 0.13, 0)
          ctx.lineTo(d * 0.65, -w)
          ctx.fillStyle = c
          ctx.fill()
          beam(d * 0.5, 0, d * 0.96, 0, '#fffbd6', 1 + pulse * 1.6)
        }
        break
    }
    ctx.restore()
  }
  function bladeFan(e) {
    if (e.t > 14) return
    const x = approach(e.x, e.y)
    ctx.save()
    ctx.translate(x, e.y - 10)
    ctx.rotate(e.aim)
    const reach = Math.max(64, ...e.targets.map((t) => dist(e, t) + 10))
    const d = reach * (1 - (1 - e.t / 15) ** 3)
    ctx.globalAlpha = 1 - e.t / 15
    const trail = ctx.createLinearGradient(0, 0, reach, 0)
    trail.addColorStop(0, '#e975ff00')
    trail.addColorStop(0.7, '#f393ffa0')
    trail.addColorStop(1, '#fff4ff00')
    beam(0, 0, reach, 0, trail, e.radius)
    ctx.beginPath()
    ctx.moveTo(d - 12, -10)
    ctx.quadraticCurveTo(d + 16, 0, d - 12, 10)
    ctx.quadraticCurveTo(d + 2, 0, d - 12, -10)
    ctx.fillStyle = e.color
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(d - 12, -10)
    ctx.quadraticCurveTo(d + 16, 0, d - 12, 10)
    stroke('#fffada', 1.6)
    ctx.restore()
  }
  return function spellGround() {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, (82 * 800) / height, 360, 800 - (230 * 800) / height)
    ctx.clip()
    const areas = []
    function add(e, field) {
      const radius = field ? areaRadius(e.radius) : e.radius
      let weight = 1
      for (const other of areas) {
        const d = dist(e, other.e)
        if (
          d < 2 &&
          radius === other.radius &&
          field === other.field &&
          e.style === other.e.style &&
          e.color === other.e.color &&
          (field ? e.next === other.e.next : e.t === other.e.t)
        )
          return
        if (d < (radius + other.radius) * 0.56) weight += 0.64
      }
      areas.push({ e, radius, field })
      draw(e, field, Math.max(0.28, 1 / Math.sqrt(weight)))
    }
    for (const z of r.zones) if (z.pulseAt !== undefined || z.born === undefined) add(z, true)
    for (const e of fx)
      if (e.type === 'spell' && !e.field) {
        if (e.style === 'fan') bladeFan(e)
        else add(e, false)
      }
    ctx.restore()
  }
})()

// The spell has already connected on frame zero. Retract the tail from the
// launch point rather than delaying damage to wait for a second projectile.
function spellTrace(e) {
  if (!e.cast || e.t > 10 || ['fire', 'chainFire', 'disrupt', 'fan'].includes(e.style)) return
  const x = e.y < 275 ? approach(e.x, e.y) : e.x,
    y = e.y - 6
  const owner = staged.get(e.owner)
  let pos =
    owner && dist(owner, { x: e.fromX, y: e.fromY }) < 40
      ? muzzles.get(e.owner) || { x: owner.x, y: owner.y - 17 }
      : { x: approach(e.fromX, e.fromY), y: e.fromY - 17 }
  if (e.style === 'meteor') {
    pos = { x: x - 32, y: y - 117 }
  } else if (Math.hypot(pos.x - x, pos.y - y) < 29) return
  const lift = e.style === 'rain' ? 106 : e.style === 'roots' ? -13 : 22
  const f = e.t / 11
  const u = pos.x + f * (x - pos.x),
    v = pos.y + f * (y - pos.y) - 4 * f * (1 - f) * lift
  ctx.globalAlpha = 0.83 * (1 - f)
  ctx.beginPath()
  ctx.moveTo(u, v)
  ctx.quadraticCurveTo((u + x) / 2, (v + y) / 2 - 2 * lift * (1 - f) ** 2, x, y)
  ctx.strokeStyle = e.color
  ctx.lineWidth = e.style === 'meteor' ? 7 : 3.2
  ctx.stroke()
  ctx.strokeStyle = '#fffdf3'
  ctx.lineWidth = 1.15
  ctx.stroke()
}
function spellAccents() {
  const marked = new Set(),
    bound = new Set()
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, (82 * 800) / height, 360, 800 - (230 * 800) / height)
  ctx.clip()
  for (let i = fx.length - 1; i >= 0; i--) {
    const e = fx[i]
    if (e.type === 'spell') {
      spellTrace(e)
      if (e.t > 10) continue
      const f = e.t / 11
      ctx.globalAlpha = 1 - f * f
      for (const b of e.targets) {
        if (marked.has(b.uid)) continue
        marked.add(b.uid)
        const foot = staged.get(b.uid)
        const x = foot?.x ?? approach(b.x, b.y),
          y = (foot?.y ?? b.y) - 12
        const angle = Math.atan2(b.y - e.y, b.x - e.x)
        if (e.style === 'rain' && f < 0.7) {
          beam(x - 3, y - 14, x, y, '#fff9b9', 2)
          beam(x - 6, y - 17, x - 3, y - 12, '#ffc249', 2.5)
        }
        for (let j = -1; j <= 1; j++) {
          const a = angle + j * 1.48,
            d = 3 + f * 10
          const l = d + (b.crit ? 8 : 5) * (1 - f)
          const u = Math.cos(a),
            v = Math.sin(a)
          beam(x + u * d, y + v * d, x + u * l, y + v * l, e.color, 3.4)
          beam(x + u * d, y + v * d, x + u * l, y + v * l, '#fff8c3', 1.35)
        }
      }
    } else if (e.type === 'bind') {
      const foot = staged.get(e.uid)
      if (!foot || bound.has(e.uid)) continue
      const target = r.foes.find((b) => b.uid === e.uid)
      if (!target || target.stun <= r.t) continue
      bound.add(e.uid)
      const s = target.radius + 2
      ctx.globalAlpha = Math.min(1, (e.life - e.t) / 6)
      const width = s * Math.min(1, e.t / 5)
      for (let sign of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(foot.x - sign * s, foot.y + 1)
        ctx.quadraticCurveTo(foot.x, foot.y - 2, foot.x + sign * width, foot.y - 10)
        ctx.strokeStyle = '#403721'
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.strokeStyle = '#b9fa51'
        ctx.lineWidth = 2
        ctx.stroke()
      }
    } else if (e.type === 'siphon') {
      const owner = staged.get(e.owner)
      if (!owner) continue
      const f = Math.min(1, e.t / 17),
        x = approach(e.x, e.y)
      const u = x + (owner.x - x) * f,
        v = e.y - 9 + (owner.y - e.y - 10) * f - 102 * f * (1 - f)
      const tail = Math.max(0, f - 0.17)
      ctx.globalAlpha = Math.min(1, (e.life - e.t) / 5)
      beam(
        x + (owner.x - x) * tail,
        e.y - 9 + (owner.y - e.y - 10) * tail - 102 * tail * (1 - tail),
        u,
        v,
        spellInk[e.style],
        3,
      )
      oval(u, v, 3, 3, f > 0.79 ? '#69ffac' : '#ffd9f5')
      oval(u, v, 1.5, 1.5, '#ffffff')
    }
  }
  ctx.restore()
}
