'use strict'
const A = {},
  pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos,
  ink = '#502444',
  white = '#fffdf3',
  gold = '#ffdb4a'
const mid = (y) => (y * H) / 800,
  bottom = (y) => H - 800 + y,
  fmt = (n) => Math.round(n).toLocaleString('tr-TR')
let solid,
  active = true
function within(fn) {
  ctx.save()
  fn()
  ctx.restore()
}
function around(x, y, s, fn, angle = 0, v = s) {
  if (s === 0 || v === 0) return
  within(() => {
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(s, v)
    ctx.translate(-x, -y)
    fn()
  })
}
function alpha(a, fn) {
  if (a > 0)
    within(() => {
      ctx.globalAlpha *= clamp(a)
      fn()
    })
}
const pop = (x) => 1 + (clamp(x) - 1) ** 2 * (3.45 * (clamp(x) - 1) + 2.45)
const flatEffects = new Set(['dust', 'bubble', 'pad', 'tile', 'purple', 'blue', 'orange'])
function imageSource(id) {
  if (solid && !flatEffects.has(id)) return solid.icon(id)
  const [file, ...rect] = sprites[id]
  return [A[file], ...rect]
}
function img(id, x, y, w, h, angle = 0) {
  const [file, l, t, a, b] = imageSource(id)
  if (!h) h = (w * b) / a
  if (angle) return around(x, y, 1, () => img(id, x, y, w, h), angle)
  ctx.drawImage(file, l, t, a, b, x - w / 2, y - h / 2, w, h)
}
function fit(id, x, y, w, h = w, angle = 0) {
  let [, , , a, b] = sprites[id]
  img(id, x, y, Math.min(w, (h * a) / b), 0, angle)
}
function panel(x, y, w, h, id = 'panel', corner = 31) {
  let [file, X, Y, W, B] = imageSource(id),
    m = id === 'panel' ? W * 0.22 : W * 0.22,
    n = id === 'panel' ? B * 0.38 : B * 0.42
  const q = Math.min(corner, w * 0.44, h * 0.47)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      ctx.drawImage(
        file,
        X + [0, m, W - m][i],
        Y + [0, n, B - n][j],
        [m, W - 2 * m, m][i],
        [n, B - 2 * n, n][j],
        x - w / 2 + [0, q, w - q][i],
        y - h / 2 + [0, q, h - q][j],
        [q, w - q * 2, q][i] + 0.35,
        [q, h - q * 2, q][j] + 0.35,
      )
    }
}
function txt(str, x, y, size = 18, color = ink, max = 340, line = '', face = 'Head') {
  // Narrow Turkish names stay legible without crushing capital diacritics.
  if (stress && str.length > 10 && max <= 110) size = Math.max(12, size * 0.79)
  ctx.font = (face == 'Head' ? '' : '1000 ') + size + 'px ' + face
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  if (line) {
    ctx.strokeStyle = line
    ctx.lineWidth = Math.max(2, size * 0.17)
    ctx.strokeText(str, x, y + 1, max)
    ctx.strokeText(str, x, y, max)
  }
  ctx.fillStyle = color
  ctx.fillText(str, x, y, max)
}
function title(str, x, y, size = 20, max = 320, color = white) {
  txt(str, x, y, size, color, max, ink)
}
function textLines(lines, x, y, size = 18, max = 267) {
  lines.forEach((s, i) => txt(s, x, y + i * size * 1.17, size, ink, max, '', 'Round'))
}
function shade(a = 0.62) {
  ctx.fillStyle = 'rgba(7,19,53,' + clamp(a) + ')'
  ctx.fillRect(-80, -150, 520, H + 300)
}
function light(x, y, r, c = '#fffbd6', fade = 1) {
  alpha(fade, () => {
    let f = ctx.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, c)
    f.addColorStop(1, c + '00')
    ctx.fillStyle = f
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  })
}
function shadow(x, y, w, h = w * 0.27) {
  around(x, y, 1, () => light(x, y, w / 2, '#242142', 0.68), 0, h / w)
}
function hit(id, x, y, w = 44, h = 44, v) {
  if (active && id) hits.push({ id, x, y, w: Math.max(w, 44), h: Math.max(h, 44), v })
}
function down(id, v) {
  return id && gesture && gesture.id === id && v === gesture.v
}
function btn(id, label, x, y, w = 126, h = 48, v, bg = 'green') {
  const depressed = down(id, v)
  hit(id, x, y, w, h, v)
  y += depressed ? 3 : 0
  around(x, y, depressed ? 0.95 : 1, () => {
    panel(x, y, w, depressed ? h - 4 : h, bg, h * 0.43)
    title(label, x, y - 2, Math.min(21, h * 0.49), w - 15)
  })
}
function closeButton(x, y, id = 'close') {
  img('x', x, y, down(id) ? 31 : 37)
  hit(id, x, y)
}
function bubbles(offset = 0) {
  for (let i = 0; i < 20; i++) {
    let x = ((i * 73 + 15) % 363) + 7 * sin(gameTime / 1150 + i),
      y = H - ((i * 157 + gameTime * (0.013 + 0.004 * (i % 4))) % H)
    alpha(0.2 + (i % 5) * 0.065, () => img('bubble', x, y + offset, 5 + ((i * 23) % 13)))
  }
}
function spritz(x, y, f, n = 15, r = 90, id = 'star') {
  if (f < 0 || f > 1) return
  alpha(1 - ease((f - 0.53) / 0.47), () => {
    for (let i = 0; i < n; i++) {
      let a = i * 2.399,
        d = (0.5 + (i % 7) * 0.09) * r * (1 - (1 - f) ** 3)
      img(id, x + cos(a) * d, y + sin(a) * d + 42 * f * f, 4 + (i % 5) * 2, 0, 5 * f + i)
    }
  })
}
function hand(x, y, angle = 0) {
  let k = sin(gameTime / 235)
  img('hand', x + 18 + k * 4, y + 18 + k * 5, 54 + 3 * k, 0, angle)
}
// Draw an isolated closed mesh at its pivot. This also handles the
// low-end fallback when the browser has no WebGL2 context.
function piece(id, x, y, w, h = w, yaw = 0, tilt = 0, rot = 0) {
  if (!solid) return fit(id, x, y, w, h, rot)
  let [, , , tw, th] = sprites[id]
  const size = w > 114 ? 512 : w > 60 ? 288 : 192
  let d = Math.min(w / tw, h / th) * Math.max(tw, th) * 1.24
  around(
    x,
    y,
    1,
    () =>
      ctx.drawImage(
        solid.piece(id, yaw, tilt, size, gameTime),
        0,
        0,
        size,
        size,
        x - d / 2,
        y - d / 2,
        d,
        d,
      ),
    rot,
  )
}
function fish(id, x, y, w, enter = 1) {
  let a = gameTime / 395
  around(x, y, pop(enter), () =>
    around(
      x,
      y,
      1 + 0.018 * sin(a),
      () => piece(id, x, y + sin(a) * 4, w, w, 0.28 * sin(a * 0.81), 0.088 * cos(a)),
      0.043 * sin(a + 0.2),
      1 - 0.02 * sin(a),
    ),
  )
}
function wallet() {
  const r = g.pending,
    build = g.state === 'build',
    reward = g.state === 'reward',
    t = g.t
  let elapsed = reward ? rewardClock(r, t) : 0
  let count =
    g.gold +
    (build ? g.cost * (1 - ease(t / 1260)) : reward ? -r.gold * (1 - ease(elapsed / 490)) : 0)
  let s = total() - Number(build && t < 1780)
  let k = build ? clamp((t - 1780) / 260) : 0
  function stars() {
    img('star', 188, 64, 41 + sin(pi * k) * 9)
    title(s + '', 188, 82, 17)
  }
  img('pill', 82, 69, 139, 35)
  img('coin', 23, 66, 39)
  img('plus', 37, 79, 18)
  txt(stress ? '9.999.999.999' : fmt(count), 94, 69, 20, '#733321', 94)
  if (g.learned) hit('offer', 37, 72, 72)
  stars()
  for (let i = 0; i < 3; i++) {
    let on = i < g.shields - Number(reward && r.addedShield && elapsed < 610)
    within(() => {
      if (!on) ctx.filter = 'brightness(0.45) saturate(.5)'
      img('shield', 237 + 17 * i, 69, 29, 32)
    })
  }
  img('pill', 329, 68, 45, 36)
  txt('☰', 329, 67, 20, ink, 25, '', 'Round')
  hit('menu', 329, 68)
  if (g.full) title('Tam Güç', 316, 98, 15)
  if (g.state === 'stars') {
    shade(0.62 * ease(t / 180))
    light(188, 68, 67, '#ffed86', 0.8)
    stars()
    title('▲', 188, 110 + sin(gameTime / 175) * 3, 21, 26, gold)
  }
}
const cardStagger = 52,
  cardRise = 360,
  rowReady = cardRise + (cards.length - 1) * cardStagger
function cardRow(delay = rowReady) {
  for (let [i, x] of cards.entries()) {
    let lv = g.levels[i],
      price = costs[i][lv],
      ready = price <= g.gold,
      done = lv === 4
    let y =
      bottom(735) +
      (1 - pop((delay - i * cardStagger) / cardRise)) * 142 +
      (down('card', i) ? 5 : 0)
    const focus = !g.learned && !i && !total()
    if (focus) light(x, y, 86, '#fff194', 0.94)
    around(x, y, focus ? 1.03 + 0.02 * sin(gameTime / 240) : 1, () => {
      shadow(x + 2, y + 53, 87)
      panel(x, y, 66, 111, 'panel', 14)
      if (focus || (ready && !done)) {
        const phase = ((gameTime + i * 121) % 2450) / 2450
        light(x - 23 + phase * 46, y - 50, 12, '#ffffcf', sin(phase * pi) ** 12)
      }
      for (let j = 0; j < 4; j++)
        within(() => {
          if (j >= lv) ctx.filter = 'brightness(.51) saturate(.65)'
          img('star', x - 19.8 + j * 13.2, y - 40, 13)
        })
      const key = 's' + i + Math.min(lv, 3)
      shadow(x, y + 20, 53, 12)
      if (focus || down('card', i)) piece(key, x, y - 5, 53, 51, 0.23 * sin(gameTime / 353), -0.13)
      else fit(key, x, y - 5, 53, 51)
      within(() => {
        if (!ready && !done) ctx.filter = 'grayscale(.95) brightness(.86)'
        panel(x, y + 37, 64, 31, done ? 'aqua' : 'green', 12)
      })
      if (done) img('check', x, y + 36, 26)
      else {
        img('coin', x - 21, y + 36, 15)
        title(price / 1000 + 'K', x + 7, y + 36, 16, 40)
      }
    })
    if (delay - i * cardStagger > cardRise * 0.44) hit('card', x, y, 70, 115, i)
  }
}
function buildFX(x, y, t) {
  const k = pop((t - 130) / 470) * (1 - ease((t - 1420) / 560))
  if (t < 440) {
    let p = ease(t / 440),
      a = cards[g.item]
    fit(
      's' + g.item + (g.levels[g.item] - 1),
      a + (x - a) * p,
      bottom(730) * (1 - p) + y * p,
      50 + 55 * p,
    )
  }
  if (k > 0)
    around(x, y, k, () => {
      img('dust', x, y, 182, 157, sin(t / 210) * 0.3)
      img(
        'hammer',
        x + 33 + 12 * sin(t / 125),
        y + 22 * cos(t / 130),
        62,
        0,
        -0.45 + 0.72 * sin(t / 91),
      )
      img(
        'saw',
        x - 36 + 17 * sin(t / 130),
        y - 29 * cos(t / 130),
        74,
        0,
        -1.2 - 0.48 * sin(t / 127),
      )
    })
  let f = clamp((t - 1480) / 315)
  if (f > 0 && f < 1) {
    let X = x + (188 - x) * f,
      Y = y + (64 - y) * f
    light(X, Y, 64)
    piece('star', X, Y, 46, 46, tau * f, 0.25, tau * f)
    for (let i = 1; i < 8; i++) light(X, Y + i * 9, 14 - i, '#fff084', 0.9 - i / 10)
  }
  spritz(x, y, (t - 1500) / 610, 24, 110)
}
function bay(cardsTime) {
  const t = g.t,
    building = g.state === 'build',
    intro = !total() && !g.full
  let zoom =
    g.state === 'results'
      ? 1 + 0.07 * (1 - ease(t / 960))
      : building && g.done
        ? 1 + 0.07 * ease((t - 1540) / 440)
        : 1
  around(180, mid(410), zoom, () => {
    const parts = []
    if (!solid) ctx.drawImage(A.reef, 0, 0, 360, H)
    bases.forEach(([x, v], i) => {
      let y = mid(v) - (i >= 3 ? Math.max(0, 750 - H) * 0.18 : 0),
        lv = g.levels[i],
        newStage = building && i === g.item
      if (newStage && t < 500) lv--
      if (!lv) return
      let n = 's' + i + (lv - 1),
        sz = [126, 116, 116, 126, 110][i] * (0.63 + lv * 0.093)
      let h = Math.min(sz, (sz * sprites[n][4]) / sprites[n][3])
      let a = gameTime / 430 + i
      if (solid) {
        const amount = newStage ? 0.4 + 0.6 * pop((t - 1000) / 650) : 1
        parts.push({
          key: n,
          x,
          y: ((y - h * 0.47 * amount + (i >= 3 ? sin(a) * 3 : 0)) * 800) / H,
          base: (y * 800) / H,
          w: sz * amount,
          h: (sz * amount * 800) / H,
          tilt: i >= 3 ? 0.065 * sin(a) : i === 1 ? 0.032 * sin(a) : 0,
          yaw: (i >= 3 ? 0.18 : i === 1 ? 0.09 : 0.074) * sin(a * 0.71) + 0.54 * (1 - amount),
        })
        return
      }
      shadow(x + 4, y, sz * 0.97)
      around(x, y, newStage ? 0.4 + 0.6 * pop((t - 1000) / 650) : 1, () => {
        fit(
          n,
          x,
          y - h * 0.47 + (i >= 3 ? sin(a) * 3 : 0),
          sz,
          sz,
          i >= 3 ? sin(a) * 0.055 : i == 1 ? sin(a) * 0.025 : 0,
        )
      })
    })
    if (solid)
      ctx.drawImage(
        solid.bay('reef', parts, gameTime, g.state === 'rise' ? 0.055 * (1 - ease(t / 910)) : 0),
        0,
        0,
        720,
        1600,
        0,
        0,
        360,
        H,
      )
    bubbles()
    if (building) {
      let [x, v] = bases[g.item]
      buildFX(x, mid(v) - 44, t)
    }
  })
  if (intro) {
    img('ribbon', 180, mid(160), 330, 83)
    title('MERCAN KOYU', 180, mid(153), 29, 221)
    title('Hoş geldin!', 180, mid(231), 23)
    title('Başlamak için Kabuk Ev’e dokun', 180, mid(257), 18, 314, gold)
    shadow(243, bottom(650), 182)
    fish('guide', 244, bottom(573), 205, t / 300)
  } else if (g.state === 'home' || g.state === 'rise' || g.state === 'results' || building) {
    img('ribbon', 180, mid(148), 247, 67)
    title('Mercan Koyu', 180, mid(141), 23, 168)
    img('pill', 180, mid(183), 94, 31)
    img('star', 149, mid(183), 24)
    txt(total() - Number(building && t < 1780) + ' / 20', 189, mid(183), 17)
    if (!building && g.state !== 'results' && !g.done) {
      const show = g.state === 'home' ? (g.from === 'rise' ? ease(t / 145) : 1) : 0
      alpha(show, () =>
        title(
          '⌄  Tahta için aşağı kaydır  ⌄',
          180,
          g.levels[3] + g.levels[4] ? mid(219) : bottom(655),
          15,
          270,
        ),
      )
    }
  }
  if (cardsTime !== false) cardRow(cardsTime)
  if (intro) hand(36, bottom(642), -1.88)
}
function loc(i) {
  let a = ((i % 40) + 40) % 40
  return [a < 10 ? -a : a < 30 ? a - 20 : 40 - a, Math.abs(20 - a) - 10]
}
const order = Array.from({ length: 40 }, (_, i) => i).sort((a, b) => loc(a)[1] - loc(b)[1])
// Choose a landing point once from the arc of the roll. It stays fixed
// in pool space after the bounce, including after a save and reload.
function dieOffset(r) {
  if (!r || r.power) return 0
  const side = loc((r.end ?? g.pos) - (r.a + r.b) / 2)[0]
  const front = loc((r.end ?? g.pos) - (r.a + r.b) / 2)[1] > 0
  return front ? Math.sign(side || -1) * 84 : Math.max(-46, Math.min(46, side * 16))
}
function camera() {
  const t = g.t,
    r = g.pending
  let countdown = g.state === 'countdown'
  const lesson = r?.lesson
  const frozen = lesson && !lesson.seen && (g.state === lesson.hint || g.state === 'closing')
  const moving = countdown || frozen
  const ms = frozen ? lesson.at : t
  const travelAt = (delay) =>
    Math.min(stepsFor(r), Math.max(0, (ms - D.local.start - delay) / D.local.step))
  const raw = moving ? travelAt(0) : 0
  const stride = raw % 1
  const walk = raw + 0.52 * (ease(stride) - stride)
  const pos = moving ? r.start + walk : g.pos
  const p = loc(pos)
  const follow = moving ? loc(r.start + travelAt(85)) : p
  const wide = g.state === 'reward' && r.wipe ? 1 - ease((t - 1070) / 380) : 0
  let k = g.state === 'dive' && g.from === 'swipe' ? 0.75 + 0.25 * ease((t - 1990) / 590) : 1
  // Orthographic tilt keeps the opening pad and home tile at 322/474
  // in the 800-high layout. The interface is independent of this tilt.
  k -= 0.33 * wide
  const dx = k * 25,
    dy = k * mid(15.2)
  // Follow through the turn, easing into the horizontal stop before the
  // vertical track catches up. Keep the scoring pad in view on power rolls.
  const lateral = moving ? loc(r.start + travelAt(115)) : p
  const steps = Math.abs(lateral[0])
  const travel = 27 * Math.min(steps, 4.5) + 53 * (1 - (1 - clamp((steps - 4.5) / 3.93)) ** 2)
  const pan = -Math.sign(lateral[0]) * travel
  const framePair = (pair) => {
    if (!pair || pair.wipe) return pan
    const shift = dieOffset(pair),
      safe = pair.power ? 109.5 : 129
    return Math.max(-safe - shift, Math.min(safe - shift, pan))
  }
  const previous = framePair(g.lastPair)
  const next = framePair(r || g.lastPair)
  let X = 180 + k * (countdown ? previous + (next - previous) * ease(t / 510) : next),
    Y = mid(322) + (10 - follow[1]) * Math.min(mid(9), (H - 270 - mid(322)) / 20) * k
  X += (180 - X) * wide
  Y += (mid(381) - Y) * wide
  const focus = frozen
    ? g.state === 'closing'
      ? 1
      : ease(t / 260)
    : countdown && lesson?.seen
      ? 1 - ease((t - lesson.at) / 248)
      : 0
  if (focus) {
    const [u, v] = loc(lesson.focus)
    X += (206 - u * dx - X) * focus
    Y += (mid(454) - v * dy - Y) * focus
  }
  const cheer = countdown && energyOnly(r) ? clamp((t - landTime(r)) / cheerTime) : 0
  const jump = sin(pi * stride)
  const w = cheer
    ? 1.34 * sin(pi * cheer)
    : jump * (0.81 + 0.2 * (Math.floor(raw) % 2))
  return {
    X,
    Y,
    dx,
    dy,
    k,
    pos,
    x: X + p[0] * dx,
    y: Y + p[1] * dy,
    w,
    walk,
    cheer,
    focus,
    focusTile: lesson?.focus,
    hidden: D.surface.map((_, i) => !markerAt(i)),
  }
}
function tile(i, c) {
  const [a, b] = loc(i),
    x = c.X + a * c.dx,
    y = c.Y + b * c.dy
  if (g.state !== 'intoAttack' && (x < -45 || x > 405)) return
  const code = markerAt(i)
  if (!code) return

  if (Math.min(Math.abs(c.pos - i), Math.abs(c.pos - 40 - i), Math.abs(c.pos + 40 - i)) < 0.53)
    return
  if (code === 70) {
    shadow(x, y + 3, 26 * c.k)
    fit(
      'mystery',
      x,
      y - 12 * c.k + 2 * sin(gameTime / 330 + i),
      26 * c.k,
      29 * c.k,
      sin(gameTime / 530 + i) * 0.13,
    )
  } else if (code === 20) {
    let f = i === c.focusTile && c.focus ? 1 : cos(gameTime / 730 + i)
    if (Math.abs(((c.pos - i + 60) % 40) - 20) > 1.05) {
      shadow(x, y, 33)
      around(
        x,
        y - 14,
        Math.max(0.15, Math.abs(f)),
        () => {
          const cy = y - 21 + sin(gameTime / 310) * 3
          img('token', x + 2 / Math.max(0.15, Math.abs(f)), cy, 35 * c.k)
          img('token', x, cy, 35 * c.k)
          if (f < 0) img('p2', x, cy, 27 * c.k)
        },
        0,
        1,
      )
    }
  } else if (code === 2) {
    img('coin', x - 4, y + 1, 14 * c.k, 10 * c.k)
    img('coin', x + 4, y - 3, 14 * c.k, 11 * c.k)
  } else {
    let id = { 1: 'coin', 3: 'bag', 25: 'lock', 60: 'shield' }[code]
    let b = code === 1
    img(id, x, y - (b ? 1 : 5), c.k * (b ? 18 : 20), c.k * (b ? 13 : 21), b ? -0.2 : 0.13)
  }
}
function model(face, yaw, a, b, x, y, w) {
  let src = solid?.(face, yaw, a, b)
  if (src) ctx.drawImage(src, 0, 0, 144, 144, x - w / 2, y - w / 2, w, w)
  else if (A.backup) {
    let i = face ? face - 1 : 6 + Math.round((yaw + 1.5) * 2)
    ctx.drawImage(
      A.backup,
      144 * Math.max(0, Math.min(12, i)),
      0,
      144,
      144,
      x - w / 2,
      y - w / 2,
      w,
      w,
    )
  }
}
const release = 90
function pair(c, t, r, shots = null, amount = 1) {
  if (t < release) return
  for (let i = 0; i < 2; i++) {
    let f = clamp((t - release - i * 13) / (737 + i * 45)),
      k = ease(f),
      q = i ? 1 : -1
    let zone = r.power > 0,
      offset = dieOffset(r),
      x = (180 + q * 14) * (1 - k) + (c.X + offset + q * (zone ? 18 : 25)) * k
    const bank = Math.abs(offset) > 50
    // Land along the inside of the rail, clear of both the scoring pad
    // and the pawn's projected path on the near side of the pool.
    const rest = zone ? -13 + q * 3 : bank ? mid(q * offset > 0 ? -13 : 26) : mid(43 + q * 4)
    let y = bottom(651 + q * 5) * (1 - k) + (c.Y + rest) * k
    x += q * 35 * sin(pi * Math.min(1, f * 6)) ** 2
    let height = 125 * sin(pi * Math.min(1, f * 1.84)) + Math.abs(sin(4.4 * pi * f)) * 60 * (1 - f)
    const W =
      62 * c.k * (0.72 + 0.28 * ease(f / 0.26) + 0.32 * sin(pi * f)) * (1 - (zone ? 0.16 : 0) * k)
    // Keep the tumbling corners separated even during the highest bounce.
    x += q * 17 * sin(pi * f) ** 2
    if (f < 1) {
      const phase = (t - release) / 782
      const avoid = ease(phase / 0.097) * (1 - ease((phase - 0.68) / 0.3))
      // One arc on each side of the waiting pawn. Blend out only
      // once the dice are above the water and clear of the near rim.
      const landing = c.X + offset - c.x
      const bow = 11 * sin(phase * pi)
      const side =
        landing < -50
          ? c.x - 58 - 57 * (1 - i) - bow
          : landing > 50
            ? c.x + 58 + 57 * i + bow
            : c.x + q * (64 + bow)
      x += (side - x) * avoid
    }
    const yaw = q * (zone ? 0.29 : 0.46) + (1 - f) * 5
    if (shots) {
      shots.push({
        face: i ? r.b : r.a,
        yaw,
        ax: (1 - k) * 8 * q,
        az: (1 - k) * 6,
        x,
        y,
        width: W * amount,
        height,
        zone,
      })
      continue
    }
    shadow(x + 5, y + 10, W * 0.85, 24)
    model(i ? r.b : r.a, yaw, (1 - k) * 8 * q, (1 - k) * 6, x, y - height, W)
  }
}
function lagoon({ X, Y }) {
  ctx.drawImage(A.lagoon, -34 + (X - 180) * 0.12, -46 + (Y - mid(322)) * 0.14, 428, H + 95)
  bubbles()
}
function board() {
  const c = camera()
  lagoon(c)
  boardPlane(c)
  return c
}
function boardPlane(c) {
  const t = g.t,
    r = g.pending,
    rolling = g.state === 'countdown'
  let { X, Y, x, y, k, w } = c
  const sy = c.dy / 15.2
  shadow(X + 6, Y + sy * 61, 836 * k, 427 * sy)
  const shots = solid ? [] : null
  if (!solid) {
    ctx.drawImage(A.atoll, X - 400 * k, Y - 320 * sy, 800 * k, 640 * sy)
    reefs(c)
    for (let i of order) tile(i, c)
  }
  const showDice = (f, ms, pairData) => {
    if (!f) return
    if (solid) pair(c, ms, pairData, shots, f)
    else alpha(f, () => pair(c, ms, pairData))
  }
  if (
    r &&
    ((g.state === 'closing' && r.lesson) ||
      (rolling && t >= 400) ||
      g.state === 'reward' ||
      g.state.endsWith('Hint') ||
      g.state === 'intoAttack')
  ) {
    const visible =
      g.state === 'reward' ? (r.wipe ? 0 : 1) : g.state === 'intoAttack' ? 1 - ease(t / 225) : 1
    showDice(visible * (1 - c.focus), rolling ? t : 990, r)
  } else if (g.lastPair && (g.state === 'hud' || rolling)) {
    showDice(rolling ? 1 - ease(t / 140) : 1, 990, g.lastPair)
  }
  const heading = (i) => loc(i + 1)[0] - loc(i)[0]
  const turn = Math.floor(c.pos + 0.5)
  const dir = ease((c.pos - turn + 0.38) / 0.76)
  const face = (heading(turn - 1) * (1 - dir) + heading(turn) * dir) * 1.04
  const move =
    rolling
      ? ease((t - D.local.start + 200) / 200) * (1 - ease((t - landTime(r) + 55) / 175))
      : 0
  let blink = gameTime % 3480 < 102
  let bounce = sin(gameTime / 270),
    a = 0.15 + 0.28 * bounce + 0.6 * w
  const brace = rolling ? sin(pi * clamp((t - 250) / 670)) : 0
  let scale = k * (1 + 0.04 * bounce + 0.1 * w + 0.087 * brace)
  a += 0.35 * brace
  let pose = (1 - move) * -0.22 + move * face
  if (c.cheer > 0) {
    pose -= 0.52 * sin(pi * c.cheer)
    a += sin(c.cheer * 4 * pi) * 0.63
  }
  if (solid) {
    const squish = rolling ? sin(pi * clamp((t - landTime(r) + 40) / 160)) : 0
    const body = {
      yaw: pose,
      wing: a,
      blink,
      bank: -0.26 * face * move + 0.046 * bounce + 0.32 * sin(c.cheer * tau),
      scale,
      squish: squish + brace * 0.47,
    }
    ctx.drawImage(
      solid.board(c, H, gameTime, body, shots),
      0,
      0,
      720,
      Math.round(H * 2),
      0,
      0,
      360,
      H,
    )
  } else {
    shadow(x + 3, y + 2, 52 * k, 18 * k)
    around(
      x,
      y,
      0.99 - 0.08 * w,
      () =>
        model(
          0,
          pose,
          a,
          blink ? 0.001 : -0.26 * face * move + 0.046 * bounce,
          x,
          y - 17 * k - 9 * w,
          73 * scale,
        ),
      0,
      1 + 0.11 * w,
    )
  }
  const phase = (gameTime % 2800) / 2800
  if (!shots?.length) {
    light(
      X + 55 * k * sin(tau * phase),
      Y - 26 * k * Math.abs(cos(tau * phase)),
      16 * k,
      '#fffbd6',
      sin(pi * phase) ** 8,
    )
  }
  if (r?.power && (rolling || g.state === 'reward'))
    light(X, Y, 78 * k, '#ffed70', 0.19 + 0.09 * sin(gameTime / 115))
  if (c.cheer > 0) {
    spritz(X, Y - 10, c.cheer, 16, 105)
    light(x, y - 18, 48, '#ffef87', sin(pi * c.cheer) * 0.34)
  }
  if (rolling && c.walk > 0 && c.walk < stepsFor(r)) {
    for (let j = 0; j < 4; j++) {
      const f = (c.walk * 0.48 + j * 0.25) % 1
      const [i, z] = loc(c.pos - f * 1.26)
      alpha(0.78 * (1 - f), () =>
        img('bubble', X + c.dx * i + 9 * sin(f * 7 + j), Y + c.dy * z - 8 - 26 * f, 3 + f * 6),
      )
    }
  }
  if (rolling && isCard(r)) {
    const p = clamp((t - landTime(r)) / 1120)
    if (p > 0) {
      const z = pop(p / 0.24) * (1 - ease((p - 0.85) / 0.15))
      const cy = Math.max(230, y - 104)
      const icon = isAttack(r) ? 'claw' : r.power ? 'bolt' : r.shield ? 'shield' : 'heap'
      const label = isAttack(r)
        ? 'Saldırı!'
        : r.power
          ? '+' + r.power + ' enerji'
          : r.shield
            ? shieldGain(r)
              ? '+1 kalkan'
              : 'Kalkan dolu'
            : r.gold
              ? '+' + fmt(r.gold)
              : 'Ödül yok'
      around(x, cy, z, () => {
        light(x, cy, 85, '#fff4f8')
        around(
          x,
          cy,
          Math.abs(cos(pi * ease((p - 0.18) / 0.35))),
          () => {
            panel(x, cy, 101, 110, 'panel', 18)
            if (p < 0.355) fit('mystery', x, cy, 57)
            else {
              fit(icon, x, cy - 12, 57)
              txt(label, x, cy + 28, 17, ink, 80)
            }
          },
          0,
          1,
        )
      })
    }
  }
}
function timer() {
  const d = Math.max(0, Math.ceil((g.next - Date.now()) / 1000))
  return g.energy >= 50
    ? 'Enerji dolu'
    : '+5 enerji   ' + Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0')
}
function energyMeter() {
  const y = bottom(752),
    x = 112,
    width = 132
  const gain = g.state === 'reward' ? g.pending.power * (1 - ease((g.t - 510) / 210)) : 0
  const energy = g.energy - gain + (g.state === 'countdown' ? 1 - ease(g.t / 148) : 0)
  img('pill', 178, y, 143, 33)
  within(() => {
    ctx.beginPath()
    ctx.roundRect(x, y - 12, width, 24, 12)
    ctx.clip()
    const track = ctx.createLinearGradient(0, y - 12, 0, y + 12)
    track.addColorStop(0, '#261735')
    track.addColorStop(1, '#66365a')
    ctx.fillStyle = track
    ctx.fillRect(x, y - 12, width, 24)
    const fill = ctx.createLinearGradient(0, y - 11, 0, y + 12)
    fill.addColorStop(0, '#60fff3')
    fill.addColorStop(0.45, '#0fdfda')
    fill.addColorStop(0.5, '#09c4c8')
    fill.addColorStop(1, '#0282ac')
    const amount = width * clamp(energy / 50)
    if (amount > 0) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.roundRect(x, y - 10.5, amount, 22, [0, 5, 5, 0])
      ctx.fill()
    }
  })
  img('bolt', 144, y, 15)
  title(Math.round(energy) + ' / 50', 188, y, 17, 73)
}
function rollHand(y) {
  const pulse = sin(gameTime / 235)
  img('hand', 225 + 4 * pulse, y - 29 - 2 * pulse, 52 + 3 * pulse, 0, -0.89)
}
function dock(hint = false) {
  const t = g.t,
    y = bottom(676),
    rolling = g.state === 'countdown'
  panel(180, bottom(764), 401, 117, 'panel', 43)
  for (let [x, a] of [
    [25, 'book'],
    [78, 'hammer'],
    [278, 'pirate'],
    [334, 'duo'],
  ]) {
    let id = a === 'hammer' ? 'up' : 'locked'
    fit(a, x, bottom(752), down(id) ? 35 : 43, 44, a === 'hammer' ? 0.35 : 0)
    if (id === 'locked') img('lock', x + 12, bottom(766), 15)
    hit(id, x, bottom(753), 50, 68)
  }
  btn('bet', '×1', 280, bottom(692), 68, 38, undefined, 'aqua')
  energyMeter()
  txt(timer(), 180, bottom(778), 12, ink, 140, '', 'Round')
  if (hint) {
    hits = []
    shade(0.62 * (g.state === 'closing' ? 1 - ease(t / 110) : ease(t / 210)))
  }
  const press = down(hint ? 'hint' : 'roll') || (rolling && t < 183)
  if (hint) light(180, y, 101, '#ffe583', 0.7)
  shadow(180, y + 47, 148, 34)
  around(180, y + 44, press ? 0.93 : 1, () => {
    if (!g.energy && !g.pending?.power) ctx.filter = 'grayscale(.86)'
    piece('red', 180, y, 134, 111, 0.022 * sin(gameTime / 500), press ? -0.14 : 0.028)
    const lifting = rolling && t < release
    const away =
      rolling ||
      ['attackHint', 'shieldHint', 'zoneHint', 'intoAttack'].includes(
        g.state === 'closing' ? g.from : g.state,
      )
    const returning = g.state === 'reward' && !g.pending.wipe
    const rest = returning
      ? pop((t - 55) / 235)
      : g.state === 'hud' && g.from === 'countdown'
        ? pop(t / 245)
        : away
          ? 0
          : 1
    const lift = lifting ? ease(t / release) : 0
    const scale = lifting ? 1 - 0.06 * lift : rest
    if (scale > 0)
      piece(
        'dice',
        180,
        y - 12 - lift * 16 + 6 * (1 - scale),
        56 * scale,
        50 * scale,
        0.12 * sin(gameTime / 385) + 0.5 * lift,
        0.29 * lift,
        -0.11 + lift * 0.3,
      )
    const space = rolling ? ease((t - release) / 180) : 1 - clamp(rest)
    title('ZAR AT', 180, y + 19 - space * 19, 17 + space * 4)
  })
  hit(hint ? 'hint' : 'roll', 180, y, 125, 105)
  if (hint) rollHand(y)
  else if (g.energy && !g.done && !g.full && g.rolls < D.local.handUntil && !down('roll')) {
    const prompt =
      g.state === 'reward'
        ? ease((t - (g.pending.wipe ? 850 : 120)) / 160)
        : g.state === 'hud'
          ? 1 - ease((t - 1050) / 290)
          : 0
    alpha(prompt, () => rollHand(y))
  }
}
function pot() {
  panel(180, 134, stress ? 204 : 138, 78, 'panel', 24)
  img('p2', stress ? 110 : 141, 136, 43)
  txt(stress ? 'Çığ Şöleni Gümüş Koyu' : 'İnci', 199, 122, stress ? 13 : 17, ink, stress ? 132 : 73)
  img('coin', 169, 144, 16)
  txt('348.000', 207, 144, 15, '#983e1e', 57)
}
function shower(x, y, t, n = 29, impact = false) {
  const drops = []
  if (t <= 0) return
  for (let i = 0; i < n; i++) {
    let p = clamp((t - (i % 6) * 26) / (735 + 23 * (i % 6)))
    if (!p || p >= 1) continue
    let dx = sin(i * 19.03) * (0.4 + (i % 5) * 0.17) * 309,
      dy = -(140 + ((i * 83) % 276))
    let X = x + dx * p + (180 - x) * ease(p / 0.39),
      Y = y + dy * 4 * p * (1 - p) + p * p * 558
    if (impact) {
      const apex = 4 * p * (1 - p)
      const drift = sin(i * 2.399) * (68 + (i % 7) * 13)
      X = x + ((180 - x) * 0.56 + drift) * ease(p / 0.64)
      Y = y - Math.min(y - 50, 83 + ((i * 57) % 178)) * apex + (H - y + 56) * p ** 3
    }
    let w = 14 + (impact ? 48 : 62) * p * p
    if (solid) drops.push({ x: X, y: Y, w, angle: p * 2 + i * 0.16, spin: i + 11 * p })
    else img('coin', X, Y, w * (0.11 + Math.abs(cos(i + 11 * p)) * 0.88), w, p * 2 + i * 0.16)
  }
  if (drops.length) ctx.drawImage(solid.coins(drops, H), 0, 0, 720, Math.round(H * 2), 0, 0, 360, H)
}
function reward(c, t) {
  let { power, addedShield: shield, gold: money, wipe } = g.pending
  const x = c.x,
    y = c.y - 40
  if (t < 0) return
  if (money && !wipe) shower(x, y, t, money >= 10000 ? 31 : 19)
  if (!power && !shield && !money) {
    const message = g.pending.shield ? 'Kalkanların dolu' : 'Bu tur ödül yok'
    alpha(ease(t / 128) * (1 - ease((t - 680) / 250)), () =>
      title(message, Math.max(86, Math.min(274, x)), y - 37 - ease(t / 600) * 15, 20, 162),
    )
  }
  if (g.pending.extra)
    alpha(1 - ease((t - 330) / 305), () =>
      title('+' + fmt(g.pending.extra), 94, 102, 18, 125, gold),
    )
  let i = 0
  for (let [id, X, Y, on] of [
    ['coin', 77, 69, money - (g.pending.extra || 0)],
    ['bolt', 180, bottom(757), power],
    ['shield', 237 + 17 * (g.shields - 1), 69, shield],
  ]) {
    if (!on) continue
    for (let j = 0; j < (id === 'coin' ? 7 : 1); j++) {
      let p = clamp((t - 108 - j * 31) / 550)
      if (p > 0 && p < 1) {
        const source =
          id === 'shield' && g.pending.shieldTile != null ? loc(g.pending.shieldTile) : null
        const sx = source ? c.X + source[0] * c.dx : id === 'bolt' ? c.X : x,
          sy = source ? c.Y + source[1] * c.dy - 12 : id === 'bolt' ? c.Y : y
        const arc = (sx > 180 ? -1 : 1) * (45 + sin(j * 4) * 55)
        let a = sx + (X - sx) * p + sin(pi * p) * arc,
          b = sy + (Y - sy) * p - 100 * sin(pi * p)
        light(a, b, 36, '#fffaab', 0.7)
        fit(id, a, b, 44 - 16 * p)
      }
    }
    alpha(1 - ease((t - 535) / 351), () =>
      title(
        '+' + fmt(Number(on)) + (id === 'bolt' ? ' enerji' : id === 'shield' ? ' kalkan' : ''),
        Math.max(79, Math.min(281, id === 'bolt' ? c.X : x)),
        Math.max(168, (id === 'bolt' ? c.Y : y) - 34 - 36 * ease(t / 650) - i * 36),
        29,
        151,
        id === 'coin' ? gold : white,
      ),
    )
    i++
  }
}
function spark(x, y, p) {
  if (p < 0 || p > 1) return
  ctx.lineJoin = 'round'
  for (let [width, color] of [
    [36, '#1585ed'],
    [24, '#58f6ff'],
    [13, 'white'],
  ]) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 1; i < 14; i++)
      ctx.lineTo(x + i * 4 + 22 * sin(Math.floor(gameTime / 56) + i * 8), y - i * 57)
    ctx.lineWidth = width * (1 - p * 0.9)
    ctx.strokeStyle = color
    ctx.shadowColor = '#60f9ff'
    ctx.shadowBlur = 22
    ctx.stroke()
    ctx.shadowBlur = 0
  }
}
function attackIntro(t) {
  const c = camera()
  const offset = g.pending.introOffset || 0
  t += offset * ease(t / 660)
  const zoom = 1 - 0.39 * ease((t - 240) / 555)
  const swap = ease((t - 1170) / 320)
  if (swap < 1) {
    lagoon(c)
    around(180, mid(380), zoom, () => boardPlane(c))
    alpha(1 - ease((t - 240) / 405), () => {
      wallet()
      dock()
      pot()
    })
  }
  alpha(swap, () => opponent('intoAttack', t))
  if (g.from === 'attackHint' && t < 165) {
    const close = 1 - ease(t / 165)
    shade(0.61 * close)
    around(180, mid(264), close, () => modal('attackHint', close, c))
  }
  const grow = pop((t - 340) / 714)
  const center = ease((t - 350) / 580)
  const fall = ease((t - 1480) / 570)
  const x = 180 + (c.x - 180) * zoom * (1 - center)
  const start = mid(380) + (c.y - mid(380)) * zoom - 16
  const y = start + (mid(375) - start) * center + (bottom(736) - mid(375)) * fall
  const flash = sin(pi * clamp((t - 680) / 580))
  shade(0.5 * center * (1 - fall))
  light(x, y, 315, '#e6ffff', flash)
  if (grow > 0 || g.from === 'attackHint') {
    light(x, y, (275 - 153 * fall) * grow, '#47e5ff', 0.95 - 0.37 * fall)
    const initial = g.from === 'attackHint' ? 47 : 0
    const width = initial + (205 - initial) * grow + (clawWidth() - 205) * fall
    const tilt = sin(pi * grow) * 0.64 - 0.53 * sin(pi * fall) + sin(gameTime / 400) * 0.07
    piece('claw', x, y, width, width * 1.2, 1.06 * sin(pi * grow), 0.15 * fall, tilt)
    spritz(x, y, (t - 880) / 605, 16, 178, 'bubble')
  }
}
function clawWidth() {
  return Math.min(131, (131 * H) / 770)
}
function opponent(s, transition = 2400) {
  const t = g.t,
    b = g.rival,
    blocked = g.pending.type === 'blocked',
    list = targets[b],
    result = ['success', 'blocked'].includes(s)
  if (g.from === 'intoAttack' && (s === 'attack' || s === 'defended'))
    transition = Math.min(2400, 2160 + t)
  const pace = s === 'strike' ? t : result ? t + 1850 : s === 'wipe' ? 3000 : -1
  const hitTime = pace - 1350,
    chosen = g.target >= 0 ? g.target : 0
  const [X, Y] = list[chosen],
    y = mid(Y)
  const parts = [],
    smoke = []
  if (!solid) ctx.drawImage(b ? A.sunset : A.rival, 0, 0, 360, H)
  list.forEach(([x, z], i) => {
    let struck = i === g.target && hitTime >= 0
    let off = b && i === 4
    let a = mid(z),
      id = (b && !off ? 'sunset' : 'house') + Number(off || (struck && !blocked)) + i
    if (!solid) shadow(x + 6, a + mid(45), 128, 28)
    let recoil = struck ? sin((15 * hitTime) / 420) * (1 - clamp(hitTime / 460)) : 0
    const width = Math.min(109, (109 * H) / 740)
    const h = Math.min(width, (width * sprites[id][4]) / sprites[id][3])
    if (solid)
      parts.push({
        key: id,
        x,
        y: z + 50 - ((h / 2 + recoil * 9) * 800) / H,
        base: z + 47,
        w: width,
        h: (width * 800) / H,
        tilt: -0.19 * recoil,
        yaw: 0.36 * recoil + 0.035 * sin(gameTime / 880 + i),
      })
    else fit(id, x, a + mid(50) - h / 2 - recoil * 9, width, width, 0.19 * recoil)
    if (off || (struck && !blocked)) smoke.push([x, a])
  })
  if (solid)
    ctx.drawImage(
      solid.bay(
        b ? 'sunset' : 'rival',
        parts,
        gameTime,
        0.045 * (1 - ease((transition - 1170) / 820)),
      ),
      0,
      0,
      720,
      1600,
      0,
      0,
      360,
      H,
    )
  bubbles()
  for (const [x, a] of smoke) {
    for (let j = 0; j < 4; j++) {
      let f = (gameTime / 1800 + j / 4) % 1
      alpha((1 - f) * 0.79, () =>
        within(() => {
          ctx.filter = 'brightness(.3)'
          img('dust', x + 26 * f, a - 32 - f * 99, 36 + 48 * f, 0, f)
        }),
      )
    }
  }
  if (pace >= 0) shade(0.5 * ease((pace - 153) / 410) * (1 - ease(hitTime / 430)))
  if (pace < 800) {
    let p = pop((transition - 1550) / 370) * (1 - ease((pace - 380) / 400))
    within(() => {
      ctx.translate(0, -140 * (1 - p))
      panel(180, 57, 395, 146, 'panel', 37)
      img(b ? 'p3' : 'p2', 39, 78, 56)
      txt(stress ? 'Çağıl Şölen Üçüncü' : D.local.opponents[b], 125, 71, 18, ink, 105)
      txt('Koyu', 125, 92, 15)
      btn('revenge', 'Rövanş', 231, 81, 78, 38)
      btn('friends', 'Dostlar', 314, 81, 76, 38)
    })
  }
  if (pace < 170)
    list.slice(0, targetCount()).forEach(([x, z], i) => {
      let f = pop((transition - 1970 - i * 32) / 195) * (1 - ease(pace / 165))
      let u = mid(z),
        pulse = sin(gameTime / 198 + i)
      if (pace < 0) hit('target', x, u, 89, 86, i)
      around(x, u, f, () => {
        const diameter = down('target', i) ? 45 : 60 + pulse * 3
        ctx.shadowColor = '#fff'
        ctx.shadowBlur = 5
        ctx.beginPath()
        ctx.arc(x, u, diameter * 0.424, 0, tau)
        ctx.strokeStyle = '#74324c'
        ctx.lineWidth = diameter * 0.199
        ctx.stroke()
        ctx.strokeStyle = '#fffde5'
        ctx.lineWidth = diameter * 0.15
        ctx.stroke()
        img('ring', x, u, diameter, 0, pulse * 0.1)
      })
    })
  if (pace < 0 && transition >= 2020) title('Bir hedef seç!', 180, Math.max(153, mid(168)), 25)
  if (s !== 'intoAttack' && (!result || hitTime < 500)) {
    let p = ease((pace - 170) / 970),
      q = ease(hitTime / 485),
      py = bottom(736) - 46 * p - 60 * q
    let angle = -0.53 * p + 1.7 * q + sin(gameTime / 400) * 0.07
    const offset = (X < 180 ? 1 : -1) * p * 78 * ease((pace - 820) / 470)
    alpha(1 - q, () => {
      ctx.translate(offset, 0)
      light(180, py, 122, '#47e5ff', 0.58 + 0.4 * p)
      piece(
        'claw',
        180,
        py,
        clawWidth() + 28 * p,
        204,
        0.15 * sin(gameTime / 340) + 1.28 * q,
        0.14 * p,
        angle,
      )
      if (pace > 810 && pace < 1350) alpha(0.72, () => spark(180, py - 22, 0.81))
    })
  }
  if (hitTime >= 0) {
    spark(X, y - 6, hitTime / 220)
    const burst = clamp(hitTime / 325)
    light(X, y - 6, 142, '#dcffff', 1 - ease(hitTime / 245))
    if (burst < 1)
      within(() => {
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'white'
        ctx.lineWidth = 5 * (1 - burst)
        ctx.shadowBlur = 12
        ctx.shadowColor = '#60f9ff'
        for (let j = 0; j < 19; j++) {
          const a = j * 2.399,
            start = 7 + burst * (70 + (j % 5) * 15),
            end = start + (1 - burst) * (20 + (j % 4) * 15)
          ctx.beginPath()
          ctx.moveTo(X + cos(a) * start, y + sin(a) * start)
          ctx.lineTo(X + cos(a) * end, y + sin(a) * end)
          ctx.stroke()
        }
      })
    if (!blocked && hitTime < 540) {
      for (let j = 0; j < 11; j++) {
        const f = clamp(hitTime / (340 + 42 * (j % 5)))
        const dx = sin(j * 39.5) * (47 + j * 6) * f
        alpha(1 - ease((f - 0.6) / 0.4), () => {
          ctx.filter = 'brightness(.38)'
          fit(
            'rock' + (j % 4),
            X + dx,
            y - (51 + j * 6) * sin(pi * f) + 48 * f,
            8 + (j % 7),
            15,
            j + f * 6,
          )
        })
      }
    }
    if (blocked)
      alpha(1 - ease((hitTime - 380) / 660), () => {
        img('bubble', X, y, 142 * pop(hitTime / 220))
        fit('shield', X, y, 76 * pop(hitTime / 195))
      })
    spritz(X, y, hitTime / 610, 18, 145)
    shower(X, y, hitTime - (blocked ? 290 : 90), blocked ? 13 : 29, true)
  }
  if (result || (s === 'wipe' && t < 153)) {
    let v = bottom(752) + 153 * (s === 'wipe' ? ease(t / 153) : 1 - pop(t / 260))
    panel(180, v, 404, 153, 'panel', 37)
    const who = stress ? 'Çağıl Şölen Üçüncü' : D.local.opponents[b]
    txt(
      blocked ? who + ' saldırını engelledi!' : who + ' Koyu’na tam isabet!',
      180,
      v - 51,
      21,
      ink,
      312,
    )
    img('coin', 119, v - 21, 32)
    title('+' + fmt(D[blocked ? 'attack-block' : 'attack-win'][1]), 201, v - 20, 27, 144, gold)
    btn('collect', 'Tamam', 180, v + 20, 141, 42)
  }
}
function modal(s, a, c) {
  let y = mid(400)
  if (s === 'stars') {
    fish('guide', 238, mid(288) - 5, 146, a)
    panel(180, mid(424), 311, 213)
    txt('İlk yıldızın!', 180, mid(357), 24)
    textLines(
      ['Her inşaat bir yıldız kazandırır.', 'Koyu tamamlamak için', '20 yıldız topla!'],
      180,
      mid(391),
      17,
    )
    btn('okStars', 'Tamam', 180, mid(485))
  } else if (s === 'profile') {
    panel(180, mid(369), 300, 267)
    closeButton(314, mid(252), 'skip')
    img('shellplate', 180, mid(304), 93)
    let f = ease((gameTime - flipAt) / 320)
    alpha(f, () => img('p' + g.draft, 180 + 65 * (1 - f) * profileDir, mid(305), 70))
    alpha(1 - f, () =>
      img('p' + ((g.draft - profileDir + 4) % 4), 180 - 65 * f * profileDir, mid(305), 70),
    )
    for (let k of [-1, 1])
      btn('portrait', k === 1 ? '›' : '‹', 180 + k * 78, mid(307), 44, 42, k, 'aqua')
    txt('Sana ne diyelim?', 180, mid(373), 24)
    img('pill', 180, mid(411), 249, 36)
    btn('save', 'Kaydet', 180, mid(460))
  } else if (s === 'swipe') {
    panel(180, mid(303), 273, 137)
    textLines(['Altın kazanmak için', 'aşağı kaydır ve', 'tahtaya geç!'], 180, mid(276), 21)
    let p = (gameTime % 1520) / 1520
    alpha(1 - ease((p - 0.76) / 0.24), () => {
      let y = mid(455 + 162 * ease(p))
      light(180, y, 51)
      img('hand', 192, y, 74, 0, 0.42)
      title('▼', 180, y + 51, 30)
    })
  } else if (s === 'rollHint') {
    fish('guide', 242, mid(306) - 5, 151)
    panel(180, mid(393), 325, 125)
    textLines(['Zar at, altın topla!', 'Diğer koylara saldır', 've baskın yap.'], 180, mid(367), 19)
  } else if (s.endsWith('Hint')) {
    let zone = s === 'zoneHint',
      attack = s === 'attackHint'
    const label = attack ? 'Saldırı' : zone ? 'Enerji bölgesi' : 'Kalkan'
    const lines = attack
      ? ['Bir hedef seç ve', 'altın kazan!']
      : zone
        ? ['İki zar da bölgeye düşerse', '10 enerji kazanırsın!']
        : ['Kalkan, koyunu', 'saldırılardan korur.']
    let h = zone ? 165 : 191,
      ctr = zone ? 222 : 264
    panel(180, mid(ctr), 303, h)
    const labelY = zone ? mid(ctr) - 38 : mid(222)
    let by = labelY - 49
    img('shellplate', 180, by, 82, 72)
    fit(attack ? 'claw' : zone ? 'bolt' : 'shield', 180, by - 2, 60)
    txt(label, 180, labelY, 23)
    textLines(lines, 180, zone ? mid(ctr) - 11 : mid(251), 17)
    btn(attack ? 'attackOK' : 'pay', 'Tamam', 180, zone ? mid(ctr) + 48 : mid(315), 121, 41)
    if (zone) {
      title(
        'Çarpan arttıkça ödül artar. Bu koyda yalnızca ×1.',
        180,
        mid(ctr) + h / 2 + 20,
        15,
        334,
      )
    }
  } else if (s === 'revenge' || s === 'friends') {
    panel(180, mid(464), 323, 478)
    img('ribbon', 180, mid(236), 243, 62)
    title(s === 'revenge' ? 'Rövanş' : 'Dostlar', 180, mid(229), 23)
    closeButton(327, mid(235))
    if (s === 'revenge') {
      piece('claw', 180, mid(166), 56, 69, 0.28 * sin(gameTime / 350))
      img('pill', 180, mid(307), 289, 61)
      img(g.rival ? 'p2' : 'p3', 69, mid(306), 49)
      txt(D.local.opponents[1 - g.rival], 144, mid(305) - 9, 17, ink, 88)
      img('star', 129, mid(305) + 11, 19)
      txt(D.local.opponentStars[1 - g.rival], 152, mid(305) + 12, 15)
      btn('random', 'Rastgele', 262, mid(305), 97, 39)
    } else {
      img('duo', 180, mid(383), 117)
      txt('Davetler çevrimdışı', 180, mid(456), 20)
      alpha(0.55, () => btn('noop', 'Arkadaş çağır', 180, mid(505), 193, 49, undefined, 'aqua'))
    }
  } else if (s === 'offer') {
    panel(180, y, 300, 317)
    closeButton(319, y - 145)
    txt('Altın Paketi', 180, y - 112, 26)
    light(180, y - 32, 109)
    piece('heap', 180, y - 34, 149, 141, 0.16 * sin(gameTime / 400), -0.06)
    title('+2.000.000', 180, y + 44, 31, 226, gold)
    txt('Çevrimdışı önizleme', 180, y + 76, 15)
    alpha(0.69, () => btn('noop', '174,99 TL', 180, y + 109, 158, 44))
  } else if (['empty', 'locked', 'error'].includes(s)) {
    panel(180, y, 310, 170)
    txt(
      s === 'empty' ? 'Enerjin bitti' : s === 'locked' ? 'Henüz kapalı' : 'Bağlantı yok',
      180,
      y - 44,
      23,
    )
    txt(s === 'empty' ? timer() : 'Çevrimdışı oynuyorsun.', 180, y - 9, 17)
    if (s === 'locked') {
      closeButton(326, y - 69)
      btn('close', 'Geri', 112, y + 42, 115, 45)
      btn('error', 'Tekrar dene', 246, y + 42, 134, 45)
    } else btn('close', 'Tamam', 180, y + 41)
    if (s === 'empty') hit('up', 78, bottom(753), 55, 62)
  } else if (s === 'results') {
    light(180, y - 84, 224, '#fff3a8')
    fish('happy', 180, y - 66, 195)
    img('crown', 180, y - 161, 127, 0, -0.12)
    img('ribbon', 180, y + 38, 334, 93)
    title('Koy tamamlandı!', 180, y + 29, 27, 218)
    img('star', 135, mid(503), 42)
    title('20/20', 203, mid(504), 32, 126, gold)
    btn('results', 'Koyu gör', 180, mid(576), 159, 51)
  }
}
function render() {
  if (test && window.sonarQA) window.sonarQA.frames++
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / H, 0, 0)
  hits = []
  active = false
  let s = g.state,
    t = g.t,
    r = g.pending,
    closing = s === 'closing',
    show = closing ? g.from : s
  const sheet = [
    'profile',
    'stars',
    'rollHint',
    'swipe',
    'zoneHint',
    'shieldHint',
    'attackHint',
    'friends',
    'revenge',
    'offer',
    'empty',
    'locked',
    'error',
    'results',
  ].includes(show)
  const enemy = states.includes(show)
  let c
  const drag = gesture && !gesture.id ? Math.min(96, Math.max(-96, gesture.dy)) * 0.68 : 0
  const inBay =
    ['home', 'stars', 'build', 'swipe', 'profile', 'results', 'rise'].includes(show) ||
    (show === 'offer' && g.caller === 'home')
  if (enemy) {
    active = ['attack', 'defended', 'success', 'blocked'].includes(s)
    opponent(show)
  } else if (s === 'dive' || s === 'rise') {
    let d = s === 'dive',
      p = ease(t / (d ? 490 : 426))
    ctx.drawImage(A.lagoon, 0, 0, 360, H)
    within(() => {
      if (p < 0.52) {
        ctx.translate(0, (d ? 1 : -1) * (p * 301 + swipeLift * (1 - ease(p / 0.5))))
        if (d) bay(false)
        else {
          board()
          pot()
          dock()
        }
      } else {
        ctx.translate(0, (d ? -1 : 1) * (1 - p) * 301)
        if (d) board()
        else bay(t - 377)
      }
    })
    if (d && p >= 0.52) {
      let u = g.from === 'swipe' ? ease((t - 2110) / 583) : ease((p - 0.52) / 0.48)
      alpha(u, () => {
        pot()
        within(() => {
          ctx.translate(0, 194 * (1 - u))
          dock()
        })
      })
    }
    let f = sin(p * pi)
    alpha(f * 2, () => {
      for (let i = 0; i < 11; i++)
        img('dust', ((i * 163 + 80 * p) % 524) - 80, (i % 5) * 178 + 55, 390 * f)
    })
    wallet()
  } else if (s === 'intoAttack') {
    attackIntro(t)
  } else if (inBay) {
    active = s === 'home'
    within(() => {
      if (s === 'home' && drag > 0 && g.learned) {
        ctx.translate(0, drag)
        ctx.drawImage(A.lagoon, 0, -H, 360, H)
      }
      bay(
        ['stars', 'profile', 'swipe'].includes(show)
          ? false
          : s === 'home' && g.from === ''
            ? t
            : 600,
      )
    })
    wallet()
    if (s === 'results') {
      for (let i = 0; i < 46; i++)
        img(
          i % 2 ? 'star' : 'bubble',
          (i * 67 + t / 25) % 360,
          ((i * 157 + t / 3) % 920) - 65,
          9 + (i % 17),
          0,
          i + t / 315,
        )
    }
  } else {
    active = s === 'hud'
    let returning = s === 'reward' && r.wipe
    if (returning && t < 1040) opponent('wipe')
    within(() => {
      if (returning) {
        ctx.beginPath()
        ctx.rect(0, 0, 360 * ease((t - 153) / 876), H)
        ctx.clip()
      }
      within(() => {
        if (s === 'hud' && drag < 0) {
          ctx.translate(0, drag)
          ctx.drawImage(A.reef, 0, H, 360, H)
        }
        c = board()
      })
      alpha(returning ? ease((t - 940) / 260) : 1, pot)
      if (s === 'reward') reward(c, rewardClock(r, t))
      alpha(returning ? ease((t - 988) / 382) : 1, wallet)
      if (show === 'rollHint') active = !closing
      alpha(returning ? ease((t - 845) / 185) : 1, () => dock(show === 'rollHint'))
      // The pair clears the rim before it joins the board's depth order.
      if (s === 'countdown' && t < 400) pair(c, t, r)
    })
  }
  if (sheet) {
    active = !closing
    let a = closing
      ? 1 - ease(t / (['revenge', 'friends', 'results'].includes(show) ? 320 : 110))
      : clamp(
          (t - (show === 'offer' ? 210 : 0)) /
            (show === 'offer' ? 170 : show === 'results' ? 760 : 238),
        )
    if (c?.focus && r?.lesson) {
      const [u, v] = loc(r.lesson.focus)
      const X = c.X + u * c.dx,
        Y = c.Y + v * c.dy
      within(() => {
        const dim = ctx.createRadialGradient(X, Y - 9, 29, X, Y - 9, 106)
        dim.addColorStop(0, 'rgba(14,6,39,0)')
        dim.addColorStop(1, 'rgba(14,6,39,0.67)')
        ctx.globalAlpha = a
        ctx.fillStyle = dim
        ctx.fillRect(0, 0, 360, H)
        title('▼', X, Y - 53 + 4 * sin(gameTime / 173), 24, 30, gold)
      })
    } else if (!['stars', 'rollHint'].includes(show)) shade(a * (show === 'results' ? 0.43 : 0.61))
    if (a > 0) around(180, mid(395), closing ? a : pop(a), () => modal(show, a, c))
  }
  active = true
  if (menu || menuEase > 0) {
    hits = []
    active = menu && menuEase > 0.7
    shade(0.66 * ease(menuEase))
    around(180, mid(385), menu ? pop(menuEase) : ease(menuEase), () => {
      let y = mid(385)
      panel(180, y, 298, 328)
      closeButton(314, y - 145, 'menu')
      txt('Pof’un Mercan Koyu', 180, y - 112, 24)
      img('p' + g.portrait, 111, y - 56, 53)
      txt(g.name, 220, y - 57, 19, 143)
      btn('mute', SFX.muted ? 'Sesi aç' : 'Sesi kapat', 180, y + 3, 173, 44, undefined, 'aqua')
      btn('mode', g.full ? 'Macera’ya dön' : 'Tam Güç', 180, y + 61, 186, 46)
      textLines(['Tam Güç ayrı kaydedilir.', 'Tüm yapılar için bol altın.'], 180, y + 104, 14)
    })
  }
  if (gameTime - toastAt < 1650)
    alpha(1 - ease((gameTime - toastAt - 1310) / 340), () => {
      panel(180, bottom(573), 244, 49, 'aqua', 16)
      title(toast, 180, bottom(572), 17, 223)
    })
  const edit = s === 'profile' && t >= 180 && !menu
  field.hidden = !edit
  if (edit) field.style.top = (mid(411) / H) * 100 - 2.5 + '%'
}
function reefs(c) {
  const { X, Y, k } = c
  const islands = [
    [-103, 160, 88, 1],
    [106, 160, 87, 2],
    [-126, -144, 90, 0],
    [140, -146, 90, 3],
    [345, 42, 95, 1],
    [-335, 29, 112, 2],
    [272, 171, 92, 0],
    [-258, 208, 90, 3],
  ]
  for (let [dx, dy, size, i] of islands) {
    let x = X + dx * k,
      y = Y + (dy * c.dy) / 15.2
    if (g.state !== 'intoAttack' && (x < -75 || x > 435 || y > H - 55 || y < -52)) continue
    shadow(x + 5, y + size * k * 0.31, size * k * 1.2, 37)
    fit('rock' + i, x, y, size * k)
  }
}
