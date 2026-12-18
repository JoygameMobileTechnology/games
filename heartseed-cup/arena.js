const sprites = {}
for (let [prefix, n] of [
  ['strike', 6],
  ['tree', 4],
  ['a', 18],
  ['e', 30],
  ['h', 18],
  ['s', 16],
  ['p', 16],
  ['g', 32],
])
  for (let i of range(n)) {
    let img = new Image()
    img.src = 'art/' + prefix + i + '.webp'
    sprites[prefix + i] = img
  }
let ctx, lantern
function drawPic(key, x, y, size) {
  let im = sprites[key]
  if (!im?.naturalWidth) return
  let f = size / Math.max(im.naturalWidth, im.naturalHeight),
    w = im.naturalWidth * f,
    h = im.naturalHeight * f
  ctx.drawImage(im, x - w / 2, y - h, w, h)
}
function oval(x, y, w, h, c, stroke = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  if (stroke) {
    ctx.lineWidth = stroke
    ctx.strokeStyle = c
    ctx.stroke()
  } else {
    ctx.fillStyle = c
    ctx.fill()
  }
}
function beam(x, y, u, v, c, w) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(u, v)
  ctx.strokeStyle = c
  ctx.lineWidth = w
  ctx.stroke()
}
function label(text, x, y, size, color) {
  ctx.font = size + 'px cup'
  ctx.textAlign = 'center'
  ctx.lineWidth = 2.6
  ctx.strokeStyle = '#482537'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}
// Split the foot band at the stance midpoint. Overlap the upper band so
// the alternating step stays attached even on the smaller 16px foes.
function stride(key, size, step, snake) {
  let im = sprites[key]
  if (!im?.naturalWidth) return
  let w = im.width,
    h = im.height,
    scale = size / Math.max(w, h),
    W = w * scale,
    H = h * scale
  if (snake) {
    for (let j = 0; j < 9; j++) {
      let y = (h * j) / 9
      ctx.drawImage(
        im,
        0,
        y,
        w,
        h / 9,
        Math.sin(j * 0.56 + step * 1.7) * W * 0.065 - W / 2,
        -H + (j * H) / 9,
        W,
        H / 9 + 0.42,
      )
    }
    return
  }
  for (let side of [-1, 1]) {
    let dx = side * step,
      off = side === 1 ? 0 : -W / 2
    ctx.drawImage(
      im,
      side === 1 ? w / 2 : 0,
      h * 0.75,
      w / 2,
      h * 0.25,
      off + dx * size * 0.056,
      -H * 0.26,
      W / 2,
      H * (0.26 - 0.075 * Math.max(dx, 0)),
    )
  }
  ctx.drawImage(im, 0, 0, w, h * 0.79, -W / 2, -H, W, H * 0.79)
}
function actor(a) {
  let t = r.t,
    d = t - a.born,
    hero = !a.foe && !a.owner && a.id,
    pose = poses.get(a),
    s = a.foe
      ? foeSize(a)
      : a.owner
        ? 25
        : a.id
          ? [0, 45, 49, 46, 51, 48, 43, 47, 48, 52, 43, 46, 50, 45, 47, 46, 48, 44, 53][a.id]
          : 89,
    gait = pose?.gait || 0,
    walk = gait > 0.05,
    face = a.id ? pose?.face || a.face || 1 : 1,
    strideStep = Math.sin(pose?.stride || 0) * gait,
    breath = Math.sin(t * 0.062 + a.uid),
    step = strideStep + breath * (1 - gait) * 0.46
  let rate = a.motionRate || 1,
    atk = Math.max(0, 1 - ((t - (a.swing ?? -100)) * rate) / 15),
    prep = a.preparing ? Math.min(1, ((t - a.chargeAt) * rate) / 9) : 0
  let { x, y } = staged.get(a.uid),
    ghost = a.hp <= 0
  if (!a.id) y += 17
  if (ghost) {
    beam(x, y, 180, 544, '#fdfdeaaf', 1.4)
    let phase = Math.max(0, Math.min(1, (t - (a.downAt ?? t - 30) - 7) / 16))
    oval(x, y, 13, 4, '#43244955')
    if (a.id) {
      ctx.save()
      ctx.globalAlpha = 0.52
      ctx.filter = 'grayscale(1) brightness(1.8)'
      drawPic('h' + a.id, x, y - step, phase * 32)
      ctx.restore()
    } else drawPic('g32', x, y - step, phase * (29 + step * 2))
    label(a.blockedRevival ? 'Ⅱ' : Math.ceil((a.revive - t) / 60), x, y - 33, 15, 'white')
    return
  }
  const ground = a.id ? y : y - 12
  const shadow = ctx.createRadialGradient(x, ground, 0, x, ground, s * 0.49)
  shadow.addColorStop(0, '#2517269c')
  shadow.addColorStop(
    0.62,
    a.enraged ? '#ba253f94' : a.foe ? '#83213573' : a.id ? '#10433f70' : '#35231f80',
  )
  shadow.addColorStop(1, '#20142d00')
  ctx.save()
  ctx.translate(0, ground)
  ctx.scale(1, 0.3)
  ctx.translate(0, -ground)
  oval(x, ground, s * 0.49, s * 0.49, shadow)
  ctx.restore()
  if (a.ward) {
    // The shield is a body-height film. Keep the foot shadow visible.
    const cy = y - s * 0.45,
      radius = s * 0.59
    const film = ctx.createRadialGradient(x, cy, radius * 0.62, x, cy, radius)
    film.addColorStop(0, '#85e4ff00')
    film.addColorStop(1, '#8ce5ff71')
    oval(x, cy, radius, radius, film)
    ctx.beginPath()
    ctx.arc(x, cy, radius, -2.94, -1.5)
    ctx.strokeStyle = '#d0f7ff'
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  const melee = a.range < 200 && a.id
  const beat = (t - (a.swing ?? -100)) * rate
  const striking = melee && beat < 12 && a.contact && !(t - a.blink < 12)
  const focus = striking
    ? a.contact
    : melee && a.preparing
      ? near(a, a.foe ? [...r.party, ...r.allies, r.wall] : r.foes)
      : null
  const endpoint = focus && (staged.get(focus.uid) || { x: approach(focus.x, focus.y), y: focus.y })
  let theta = striking ? a.contact.aim : (a.aim ?? Math.PI / 2)
  if (striking) face = a.contact.face
  if (endpoint && a.preparing) face = a.face
  if (a.charge > t) {
    beam(x, y, x + Math.cos(theta) * 57, y + Math.sin(theta) * 57, '#ff3188aa', 5)
    beam(x, y, x + Math.cos(theta) * 57, y + Math.sin(theta) * 57, '#fff4c4', 1)
  }
  if (a.burn > t || a.poison > t || a.poisoned > t || a.stun > t) {
    let c = a.burn > t ? '#ff772a' : a.stun > t ? '#ffe977' : '#c355ff'
    for (let i = 0; i < 3; i++)
      oval(x + Math.sin(t * 0.18 + i * 2.1) * 8, y - s - 6 - ((t + i * 7) % 18) * 0.5, 2, 2.6, c)
  }
  if (!a.id) {
    for (let i = 0; i < 5; i++)
      oval(x + Math.sin(i * 23 + t * 0.022) * 28, y - ((t * 0.32 + i * 13) % 55), 1.15, 1.8, '#d3ff9b')
  }
  let scale = Math.min(1, d / 15) + Math.sin(Math.min(1, d / 23) * Math.PI) * 0.12
  ctx.save()
  const thrust = a.id ? (atk * atk * 0.19 - prep * 0.072) * s : 0,
    knock = a.flash > t && a.id ? (a.flash - t) * 0.72 : 0
  if (t - a.blink < 9) scale *= 0.25 + (0.75 * (t - a.blink)) / 9
  if (t - a.rise < 22) {
    ctx.globalAlpha = Math.min(1, d / 12)
    scale = 1 + 0.32 * (1 - d / 22)
    y -= 18 * (1 - d / 22)
  }
  const cut = hero && a.id === 11 && (striking || (a.preparing && a.cd * rate <= 3))
  const swingTime = a.preparing ? -a.cd * rate : beat
  if (cut && endpoint) {
    const recover = clamp((swingTime - 2) / 9, 0, 1)
    const dx = endpoint.x - x,
      dy = endpoint.y - 12 - (y - 13)
    const arc = Math.atan2(dy, dx) - face * clamp(swingTime / 4, -1, 0.23) * 0.86
    const tilt = clamp(Math.atan2(Math.sin(arc), face * Math.cos(arc)), -1.07, 0.75)
    const reach = Math.hypot(dx, dy) * (1 + Math.min(0, swingTime) * 0.068)
    const tipX = reach * Math.cos(arc),
      tipY = reach * Math.sin(arc)
    ctx.translate(x + (1 - recover) * tipX + face * s * 0.44 * recover, y - 13 + (1 - recover) * tipY)
    ctx.scale(face, 1)
    ctx.rotate(tilt * (1 - recover))
    ctx.scale(scale, scale)
    ctx.translate(-s * 0.565, s * 0.205)
  } else {
    ctx.translate(
      x + thrust * Math.cos(theta) + knock * Math.cos(a.impact || 0),
      y + thrust * Math.sin(theta) + knock * Math.sin(a.impact || 0) - Math.abs(strideStep) * s * 0.05,
    )
    if (a.id) {
      const lean = walk && hero ? clamp((pose?.vy || 0) * 0.56, -0.23, 0.23) : 0
      ctx.rotate((strideStep * 0.073 + breath * 0.009 + atk * 0.19 - prep * 0.26 + lean) * face)
    }
    let squash = 1 + step * 0.034 + (a.id ? atk * 0.07 - prep * 0.095 : atk * 0.021 - prep * 0.018)
    ctx.scale((face * scale) / squash, scale * squash)
  }
  if (a.flash > t) ctx.filter = 'brightness(2.5)'
  else if (a.owner) ctx.filter = 'brightness(1.45) saturate(.55)'
  let casting = hero && (cut || atk > 0.27)
  let key = casting
    ? 'a' + a.id
    : a.foe && atk > 0.25
      ? 'strike' + a.id
      : a.art || (a.id ? 'h' + a.id : 'tree' + a.skin)
  if (walk && key === 'h11' && atk <= 0.25 && sprites.h11.naturalWidth)
    foxStride(sprites.h11, s, pose.stride, gait)
  else if (walk && !casting && a.id && atk <= 0.25)
    stride(key, s, strideStep, a.foe && [3, 4].includes(a.id))
  else drawPic(key, 0, 0, casting ? s * 1.16 : s)
  if (hero) {
    socket(a, casting, s)
    if (a.id === 10) lantern = { uid: a.uid, ...muzzles.get(a.uid) }
  }
  if (a.gear) drawPic(gearIcon(a.gear), 14, -2, 18)
  ctx.restore()
  ctx.globalAlpha = 1
  if (a.id && (hero || a.hp < a.max || a.boss)) {
    let w = hero ? 33 : s * 0.88
    // Put the melee meter below the feet at contact. The usual cap
    // sits directly on the incoming target when the opponent is due north.
    const barY = hero && melee ? y + 9 : y - s - 6
    ctx.fillStyle = '#392839'
    ctx.fillRect(x - w / 2 - 1, barY, w + 2, 5)
    ctx.fillStyle = a.foe ? '#ff4557' : '#86ff62'
    ctx.fillRect(x - w / 2, barY + 1, (w * a.hp) / a.max, 3)
  }
  if (melee && endpoint) slash(x, y - 13, endpoint.x, endpoint.y - 12, face, swingTime, a.foe)
}
// A low, wide light against the lid, narrowing and dissipating into pollen.
function treasureLight(x, y, age) {
  ctx.save()
  ctx.translate(x, y - 8)
  ctx.globalCompositeOperation = 'lighter'
  const pulse = 0.88 + 0.12 * Math.sin(age * 0.09)
  ctx.globalAlpha = Math.min(1, age / 24) * pulse
  ctx.save()
  ctx.beginPath()
  ctx.rect(-20, -80, 40, 80)
  ctx.clip()
  ctx.scale(1, 4)
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 19)
  glow.addColorStop(0, '#9affaab8')
  glow.addColorStop(0.35, '#36c79062')
  glow.addColorStop(1, '#2ca28400')
  oval(0, 0, 19, 19, glow)
  ctx.restore()
  for (let j = 0; j < 7; j++) {
    const t = ((age + j * 29) % 67) / 67
    const u = Math.sin(j * 21 + t * 2) * (16 - t * 9)
    const v = -t * (j % 2 ? 53 : 72)
    const w = Math.sin(Math.PI * t) ** 2
    ctx.globalAlpha = w * pulse
    beam(u, v - w * 3, u, v + w * 3, '#fff5ac', 1)
    beam(u - w * 2, v, u + w * 2, v, '#ffed85', 1)
  }
  ctx.restore()
}
// Lock the impact point and lane once. Expiring neighbours must not move held numbers.
function hitLabel(e, x, y, labels) {
  if (!e.lane) {
    const heightOffset = e.overhead || 35
    const minY = (97 * 800) / height
    const top = Math.max(y - heightOffset, minY)
    const width = String(e.label).length * e.size * 0.72 + 4
    // Try nearer rows first. Near a HUD edge, search both sides of the
    // origin instead of bouncing back and forth between occupied columns.
    let best = Infinity
    for (const dy of [0, -16, -32, -48, 16, 32]) {
      const v = top + dy
      if (v < minY) continue
      const left = (v * height) / 800 < 195 ? 62 : 18
      const right = Math.min(341, 357 - width / 2)
      const center = clamp(x, left, right)
      for (const dx of [0, 1, -1, 2, -2, 3, -3]) {
        const u = center + dx * Math.max(width, 24)
        if (u < left || u > right) continue
        let score = Math.abs(u - x) + Math.abs(dy) * (dy > 0 ? 3 : 1)
        if (score >= best) continue
        for (const o of labels) {
          if (Math.abs(o.u - u) < (width + o.width) / 2 && Math.abs(o.v - v) < 15) score += 150
        }
        if (score < best) {
          e.lane = { u, v, width }
          best = score
        }
      }
      if (!best) break
    }
  }
  labels.push(e.lane)
  const rise = Math.min(1, e.t / 10)
  const ease = 1 - (1 - rise) ** 2
  ctx.globalAlpha = Math.min(1, rise * 1.6)
  ctx.save()
  ctx.translate(e.lane.u, e.lane.v + 12 * (1 - ease))
  ctx.scale(0.62 + 0.38 * ease, 0.62 + 0.38 * ease)
  label(e.label, 0, 0, e.size, e.color)
  ctx.restore()
}
function paint() {
  let c = document.getElementById('arena')
  if (!c || !r) return
  lantern = null
  const call = base.querySelector('.waveCall')
  if (call) {
    const elapsed = r.t - r.start
    const contact =
      r.foes.some((a) => a.preparing || a.flash > r.t || a.swing >= r.start) ||
      r.party.some((a) => a.preparing || a.swing >= r.start)
    if (contact && !call.dataset.contact) call.dataset.contact = String(r.t)
    const since = call.dataset.contact ? r.t - Number(call.dataset.contact) : 0
    call.style.opacity = Math.max(0, Math.min(1, (100 - elapsed) / 24, 1 - since / 14))
  }
  ctx = c.getContext('2d')
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 360, 800)
  ctx.imageSmoothingQuality = 'medium'
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i++)
    oval(11 + (i % 2) * 337, 128 + ((i * 105 + r.t * 0.24) % 457), 1.7, 2, '#fff595')
  const actors = stageFeet()
  spellGround()
  for (let a of actors) actor(a)
  spellAccents()
  for (let z of r.bolts) {
    let arrow = ['volley', 'arrow'].includes(z.kind),
      len = arrow ? 19 : 10
    const { x, y } = missilePoint(z)
    beam(x, y, x - Math.cos(z.angle) * len, y - Math.sin(z.angle) * len, z.color, arrow ? 2 : 4)
    if (arrow) beam(x, y, x - Math.cos(z.angle) * 8, y - Math.sin(z.angle) * 8, '#fff', 3)
    else oval(x, y, z.kind === 'flame' ? 7 : 5, z.kind === 'flame' ? 7 : 5, z.color)
    oval(x, y, 2, 2, '#fff')
  }
  for (let z of r.chests) {
    let y = z.y - 40 * Math.max(0, 1 - (r.t - z.born) / 17)
    oval(z.x, z.y + 11, 19 - (z.y - y) * 0.24, 5, '#27203870')
    treasureLight(z.x, y, r.t - z.born)
    drawPic('p6', z.x, y + 12, 33)
  }
  const labels = [],
    captions = []
  for (let e of fx) {
    if (e.type === 'spell' || e.type === 'bind' || e.type === 'siphon') continue
    let { x, y, X, Y, type, color, size } = e,
      f = e.t / e.life
    const source = staged.get(e.source)
    if (source && type === 'beam') {
      x = source.x
      y = source.y - 12
    } else if (source && type !== 'fall') {
      const a = r.party.find((a) => a.uid === e.source)
      x += a ? source.x - a.x : approach(x, y + 12) - x
    } else if (y < 265) x = approach(x, y + 12)
    ctx.globalAlpha = 1 - f
    if (type === 'ring') {
      // Keep overlapping on-kill pulses translucent when a beam clears a pack.
      const radius = size * (1 - (1 - f) ** 2)
      const pulse = ctx.createRadialGradient(x, y, 0, x, y, Math.max(0.01, radius))
      pulse.addColorStop(0, color + '72')
      pulse.addColorStop(0.72, color + '35')
      pulse.addColorStop(1, color + '00')
      oval(x, y, radius, radius, pulse)
      for (let j = 0; j < 6; j++) {
        const angle = (j * Math.PI) / 3 + f * 0.6 + x
        const dx = Math.cos(angle) * radius,
          dy = Math.sin(angle) * radius * 0.75
        beam(x + dx * 0.86, y + dy * 0.86, x + dx, y + dy, color, 1.5)
      }
    }
    if (type == 'spark')
      for (let i = 0; i < 6; i++) {
        let a = i * 1.047 + f * 0.65
        beam(
          x + Math.cos(a) * f * size,
          y + Math.sin(a) * f * size,
          x + Math.cos(a) * (f + 0.49) * size,
          y + Math.sin(a) * (f + 0.49) * size,
          color,
          2,
        )
      }
    if (type == 'beam') {
      if (e.track) {
        let target = staged.get(e.track)
        if (target) {
          X = target.x
          Y = target.y - 12
        }
      }
      if (e.emitter) {
        if (e.emitter !== lantern?.uid) {
          ctx.globalAlpha = 1
          continue
        }
        x = lantern.x
        y = lantern.y
        oval(x, y, 5, 5, '#fffad3')
      }
      beam(x, y, X, Y, color, size * 1.7)
      beam(x, y, X, Y, '#fff3fc', size * 0.42)
    }
    if (type === 'text') captions.push({ e, x, y })
    if (type == 'xp' && !r.replay) {
      ctx.globalAlpha = 0.94
      let u = x + (X - x) * f * f,
        v = y + (Y - y) * f * f
      drawPic('s3', u, v, 12)
    }
    if (type == 'fall') {
      ctx.save()
      ctx.translate(x, y - 9 * Math.sin(f * 3))
      for (let j = 0; j < 5; j++)
        oval(Math.sin(j * 5) * f * 24, Math.cos(j * 5) * f * 18, 2.3, 2.3, '#442d46')
      ctx.scale(1 + f * 0.26, 1 - f * 0.7)
      ctx.rotate(f * 0.77)
      drawPic(e.art, 0, 8, size * (1 - f))
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  ctx.globalAlpha = 1
  for (const { e, x, y } of captions) hitLabel(e, x, y, labels)
  ctx.globalAlpha = 1
  let bar = document.getElementById('wallBar')
  if (!bar) return
  let hp = Math.max(0, r.wall.hp) / r.wall.max
  bar.style.width = hp * 100 + '%'
  bar.style.background = hp < 0.8 ? '#ff4545' : '#a8ef36'
  document.getElementById('life').textContent = Math.ceil(Math.max(0, r.wall.hp))
  let xp = document.getElementById('xp')
  if (xp)
    xp.style.width =
      (r.won || (r.hand && r.w > 0 && r.kind !== 'single')
        ? 1
        : Math.min(1, r.xp / (waveCache[r.stage][r.step]?.xpToDraft || 1))) *
        100 +
      '%'
  for (let [i, a] of r.party.entries()) {
    let u = document.getElementById('party' + i)
    if (!u) continue
    u.classList.toggle('down', !!a.revive)
    u.querySelector('i').style.width = Math.max(0, a.hp / a.max) * 100 + '%'
    u.querySelector('span').textContent = a.revive
      ? a.blockedRevival
        ? 'Ⅱ'
        : Math.ceil((a.revive - r.t) / 60) + 's'
      : ''
  }
}
