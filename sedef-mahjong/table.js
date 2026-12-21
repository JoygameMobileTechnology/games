const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const app = $('#app'),
  base = $('#base'),
  modal = $('#modal')
let H = 800,
  scale = 1,
  fast = false,
  now = 0,
  timers = [],
  locked = 0,
  drag = null,
  stress = false
let profile = Store.read(),
  run = null,
  scene = '',
  dialog = '',
  mode = 'campaign',
  busy = '',
  jobs = 0
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
const pos = (x, y, w, h) =>
  'left:' + (x - w / 2) + 'px;top:' + (y - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;'
const box = (cls, x, y, w, h, html = '', extra = '') =>
  '<div class="pos ' + cls + '" style="' + pos(x, y, w, h) + extra + '">' + html + '</div>'
const icon = (i, w = 28) =>
  '<i class="icon" style="width:' +
  w +
  'px;height:' +
  w +
  'px;background-position:' +
  ((i % 4) * 100) / 3 +
  '% ' +
  (Math.floor(i / 4) * 100) / 3 +
  '%"></i>'
const chip = (i, w = 30) =>
  '<i class="chip" style="width:' +
  w +
  'px;height:' +
  w +
  'px;background-position:' +
  (i * 100) / 3 +
  '% 0"></i>'
const fmt = (n) => (stress ? '9,999,999,999' : n.toLocaleString('tr'))
const faceNames = {
  4: 'Yengeç',
  6: 'Turkuaz balık',
  7: 'Ahtapot',
  8: 'Flamingo',
  9: 'Balina',
  10: 'Çilek',
  12: 'Armut',
  13: 'İncir',
  15: 'Karpuz',
  16: 'Havuç',
  17: 'Denizanası',
  18: 'Palmiye',
  21: 'Dalga',
  22: 'Güneş',
  25: 'Hilal',
  26: 'Fener',
  28: 'Vazo',
  29: 'Palyaço balığı',
  30: 'Tüy',
  33: 'Uğur böceği',
  101: 'Elmas',
  102: 'Kalp',
  1: 'Denizatı',
  2: 'Denizyıldızı',
  3: 'Deniz tarağı',
  5: 'Deniz kabuğu',
  11: 'Limon',
  14: 'Kiraz',
  19: 'Üzüm',
  20: 'Kaplumbağa',
  23: 'Mercan',
  24: 'Kelebek',
  27: 'Çapa',
  31: 'Yelkenli',
  32: 'Yunus',
  lotus: 'Pembe çiçek',
  peony: 'Turuncu çiçek',
}
function tile(ink, x, y, w, cls = '', p = null, z = 0) {
  return (
    '<div class="tile ' +
    cls +
    '" ' +
    (p === null ? '' : 'role="button" tabindex="0" aria-label="' + faceNames[ink] + '" data-p="' + p + '"') +
    ' style="' +
    pos(x, y, w, w * 1.273) +
    '--shadow:' +
    (0.58 + z * 0.2) +
    ';--face:url(art/ink_' +
    ink +
    '.webp)"><div class="body"><div class="wash"></div><div class="ink"></div></div></div>'
  )
}
function anim(el, frames, duration, delay = 0, easing = 'cubic-bezier(.22,.72,.25,1)') {
  if (!el || fast) return
  if (reduce) frames = [{ opacity: 0.55 }, { opacity: 1 }]
  return el.animate(frames, {
    duration: reduce ? 70 : duration,
    delay: reduce ? 0 : delay,
    easing,
    fill: 'backwards',
  })
}
function later(ms, fn, type = '') {
  timers.push({ at: now + ms, fn, type })
  timers.sort((a, b) => a.at - b.at)
}
function tick(dt) {
  now += dt
  while (timers.length && timers[0].at <= now) timers.shift().fn()
}
function clearType(k) {
  timers = timers.filter((t) => t.type !== k)
}
function shield(ms) {
  locked = now + ms
}
function save() {
  Store.write(profile)
}
function toast(msg, y = H - 185, x = 180) {
  let el = $('#toast')
  el.getAnimations().forEach((a) => a.cancel())
  el.innerText = msg
  let edge = el.offsetWidth / 2 + 5
  el.style.left = Math.max(edge, Math.min(360 - edge, x)) + 'px'
  el.style.top = y + 'px'
  if (!fast)
    el.animate(
      [
        { opacity: 0, marginTop: '6px' },
        { opacity: 1, marginTop: 0, offset: 0.1 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ],
      1250,
    )
}
function layout(list) {
  let cells = list.map((t) => {
    let [x, y, z] = Rules.xyz(t.p)
    return [x * 0.5 - 0.09 * z, y * 0.5 - 0.09 * z, z]
  })
  let bounds = (i) => [Math.min(...cells.map((c) => c[i])), Math.max(...cells.map((c) => c[i]))]
  let [l, r] = bounds(0),
    [t, b] = bounds(1)
  let pitch = Math.min(80, 330 / (r - l + 1), (H - 323) / ((b - t + 1) * 1.216))
  return { pitch, x: (r + l) / 2, y: (b + t) / 2 }
}
function slots() {
  let all = Rules.make(run.n).tiles,
    full = layout(all),
    fit =
      Rules.total(run) <= all.length * 0.55 && run.tiles.length ? layout(run.tiles.concat(run.tray)) : full
  let w = Math.min(fit.pitch, full.pitch * 1.2),
    center = (H - 8) / 2 - 144
  return run.tiles.map((t) => {
    let [x, y, z] = Rules.xyz(t.p)
    return {
      ...t,
      z,
      x: 180 + (x / 2 - z * 0.09 - fit.x) * w,
      y: center + (y / 2 - z * 0.09 - fit.y) * w * 1.216,
      w: w * 0.992,
    }
  })
}
const findTile = (p) => $('#board [data-p="' + p + '"]')
function rect(el) {
  const b = el.getBoundingClientRect(),
    a = app.getBoundingClientRect()
  return {
    x: (b.x + b.width / 2 - a.x) / scale,
    y: (b.y + b.height / 2 - a.y) / scale - 144,
    w: b.width / scale,
  }
}
function draw(kind = '', old = [], returning = old) {
  const root = $('#board')
  if (!root || !run) return
  let prev = new Map($$('#board .tile').map((el) => [+el.dataset.p, Zoom.local(rect(el))])),
    list = slots()
  root.innerHTML =
    '<div id="mat">' + list.map((t) => tile(t.ink, t.x, t.y, t.w, '', t.p, t.z)).join('') + '</div>'
  Zoom.mount(list)
  root.classList.toggle('gold', !!profile.style[0])
  root.classList.remove('dim')
  for (let [i, t] of list.entries()) {
    const el = findTile(t.p),
      a = prev.get(t.p)
    let rest = { transform: 'none', opacity: 1 }
    if (kind === 'deal')
      anim(
        el,
        [
          { transform: 'translateY(-46px) scale(.92)', opacity: 0 },
          { transform: 'translateY(3px)', opacity: 1, offset: 0.76 },
          rest,
        ],
        300,
        Math.min(i * 2, (52 * i) / Math.max(1, list.length - 1)),
      )
    const source = returning.findIndex((held) => held.p === t.p)
    if (kind === 'undo' && !a) {
      const origin =
        source < 0
          ? { transform: 'translateY(-17px) scale(.7)', opacity: 0.15 }
          : { transform: Rack.homeTransform(source, t), opacity: 1 }
      anim(el, [origin, rest], 155)
    }
    if (
      (kind === 'undo' || kind === 'fit') &&
      a &&
      Math.max(Math.abs(a.w - t.w), Math.abs(a.x - t.x), Math.abs(a.y - t.y)) > 0.02
    ) {
      const motion = anim(
        el,
        [
          {
            transform: 'translate(' + (a.x - t.x) + 'px,' + (a.y - t.y) + 'px) scale(' + a.w / t.w + ')',
          },
          rest,
        ],
        kind === 'fit' ? 1000 : 155,
      )
      if (motion && kind === 'fit') motion.id = 'fit'
    }
    if (kind === 'mix') {
      const move = (m, s = 1) =>
        'translate(' +
        ((t.x - 180) * m + i * Math.min(0.53, 22 / list.length) * Math.abs(m)) +
        'px,' +
        ((t.y - (H / 2 - 144)) * m + i * Math.min(0.58, 24 / list.length) * Math.abs(m)) +
        'px) scale(' +
        s +
        ')'
      el.querySelector('.ink').style.backgroundImage = 'url(art/ink_' + old[i].ink + '.webp)'
      later(1190, () => (el.querySelector('.ink').style.backgroundImage = ''))
      anim(
        el,
        [
          {
            transform: source < 0 ? 'none' : Rack.homeTransform(source, t),
            easing: source < 0 ? 'ease-in' : 'ease-out',
          },
          { transform: move(0.06), offset: 0.27, easing: 'ease-in-out' },
          { transform: move(-1, 0.98), offset: 0.66 },
          { transform: move(-1), offset: 0.73, easing: 'ease-out' },
          { transform: move(0.055), offset: 0.89 },
          { transform: 'none' },
        ],
        1740,
        0,
        'linear',
      )
    }
  }
  display()
}
function stockLabel(k) {
  if (mode === 'power') return '∞'
  return profile[k] > 999 ? '999+' : String(profile[k] || 0)
}
function display() {
  if (!run || !$('#score')) return
  const state = Rules.status(run)
  $('#score').textContent = fmt(run.score)
  $('#combo').innerHTML = run.chain >= 3 ? '×2<i class="gleam"></i>' : ''
  $('#undo').disabled = !run.history.length
  const stuckNow = state.blocked && run.tray.length < 4
  const canUndo = !$('#undo').disabled
  const canMix = mode === 'power' || profile.mix > 0
  const fork =
    run.n === 2 &&
    !run.mixed &&
    !run.tray.length &&
    Rules.options(run.tiles).free.filter((t) => t.id === 24).length === 3
  $('#undo').classList.toggle('warn', stuckNow && canUndo)
  $('#mix').classList.toggle('warn', stuckNow && canMix)
  $('.guidance').textContent =
    fork && !stuckNow
      ? 'Üç kelebekten üstteki, alttakini açar.'
      : canUndo
        ? canMix
          ? 'Geri al veya karıştır'
          : 'Geri al veya yeniden başla'
        : canMix
          ? 'Taşları karıştır'
          : 'Menüden yeniden başla'
  $('.hud').classList.toggle('coaching', stuckNow || fork)
  for (const k of ['hint', 'mix', 'lamp']) {
    const badge = $('#' + k + ' .bead')
    if (!badge) continue
    const value = stockLabel(k)
    if (badge.textContent === value) continue
    badge.textContent = value
    badge.classList.toggle('wide', value.length > 2)
    anim(badge, [{ scale: 1 }, { scale: 1.17 }, { scale: 1 }], 220)
  }
  Rack.paint()
  for (const el of $$('#board .tile')) {
    const p = +el.dataset.p

    el.classList.toggle('hint', run.hint.includes(p))
    el.classList.toggle('shaded', !!run.light && !!Rules.blockers(run.tiles, p).length)
  }
}
function shake(el) {
  anim(
    el,
    [0, 3, -3, 2, -2, 0].map((x) => ({ translate: x + 'px', rotate: x + 'deg' })),
    300,
    0,
    'linear',
  )
}
function stuck(p, blockers) {
  const el = findTile(p),
    a = rect(el)
  el.classList.add('stuck')
  later(300, () => el.classList.remove('stuck'))
  blockers.forEach((i) => shake(findTile(i)))
  toast('Bu taş sıkışmış', Math.max(163, a.y + 144 - a.w * 0.87), a.x)
  Sound.play('stuck')
  Sound.buzz(16)
}
function hit(clientX, clientY, exclude) {
  for (let el of $$('#board .tile').reverse()) {
    if (+el.dataset.p === exclude) continue
    const b = el.querySelector('.body').getBoundingClientRect()
    const r = b.width * 0.1,
      dx = Math.max(b.left + r - clientX, clientX - b.right + r, 0),
      dy = Math.max(b.top + r - clientY, clientY - b.bottom + r, 0)
    if (dx * dx + dy * dy <= r * r) return +el.dataset.p
  }
  return null
}
function pointer(e) {
  if (
    !e.isPrimary ||
    Zoom.active ||
    e.button > 0 ||
    !run ||
    suspended ||
    dialog ||
    busy ||
    now < locked ||
    drag ||
    !e.target.closest('#board')
  )
    return
  let p = hit(e.clientX, e.clientY)
  if (p === null) return
  let el = findTile(p),
    block = Rules.blockers(run.tiles, p)
  // Freeze just the recentering motions under this gesture. Keep the rim and hint alive.
  const motions = $$('#board .tile')
    .flatMap((tile) => tile.getAnimations())
    .filter((a) => a.id === 'fit' && a.playState === 'running')
  el.setPointerCapture(e.pointerId)
  drag = { p, el, id: e.pointerId, x: e.clientX, y: e.clientY, block, motions }
  for (const motion of motions) motion.pause()
  if (!block.length) el.classList.add('down')
}
function move(e) {
  if (!drag || drag.id !== e.pointerId || drag.block.length) return
  const d = drag,
    x = (e.clientX - d.x) / scale / Zoom.factor,
    y = (e.clientY - d.y) / scale / Zoom.factor
  if (!d.flying && Math.hypot(x, y) < 8) return
  d.flying = true
  d.el.classList.add('carried')
  // Independent properties compose with a paused fit transform.
  d.el.style.translate = x + 'px ' + y + 'px'
  d.el.style.scale = '1.06'
}
function release(e, cancel = false) {
  if (!drag || (e && drag.id !== e.pointerId)) return
  const { el, p, id, flying, motions } = drag
  drag = null
  try {
    if (cancel || suspended || dialog || busy || !run || !el.isConnected) return
    const q = hit(e.clientX, e.clientY, flying ? p : null)
    if (!flying) {
      if (q === p) pick(p)
      return
    }
    const a = run.tiles.find((t) => t.p === p),
      b = run.tiles.find((t) => t.p === q)
    if (a && b && a.id === b.id && !Rules.blockers(run.tiles, q).length) {
      if (run.tray.length === 3 && !run.tray.some((t) => t.id === a.id)) return
      const dest = rect(findTile(q))
      pick(p)
      pick(q, dest)
    } else if (a) {
      const tray = $('#holder').getBoundingClientRect()
      if (
        e.clientX >= tray.left &&
        e.clientX <= tray.right &&
        e.clientY >= tray.top &&
        e.clientY <= tray.bottom
      )
        pick(p)
    }
  } finally {
    const from = { translate: el.style.translate, scale: el.style.scale }
    el.classList.remove('down')
    el.classList.remove('carried')
    el.style.translate = ''
    el.style.scale = ''
    for (const motion of motions) if (motion.playState === 'paused') motion.play()
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    if (flying && el.isConnected)
      anim(el, [from, { translate: '0px 0px', scale: 1 }], 180, 0, 'cubic-bezier(.2,.8,.36,1.12)')
  }
}
function pick(p, origin) {
  if (!run || dialog || busy || now < locked || suspended || run.tray.length === 4) return
  const t = run.tiles.find((a) => a.p === p)
  if (!t) return
  const blockers = Rules.blockers(run.tiles, p)
  if (blockers.length) return stuck(p, blockers)
  const from = origin || rect(findTile(p))
  cancelCheck()
  const event = Rules.take(run, t)
  if (!event) return
  $('#toast')
    .getAnimations()
    .forEach((a) => a.cancel())
  Sound.play('pick', 1 + 0.045 * run.tray.length)
  Sound.buzz()
  draw('fit')
  Rack.insert(t, event, from)
  if (!Rules.total(run)) {
    Store.win(profile, run)
    busy = 'win'
  } else save()
  check(event.mate ? Rack.contact() : 0)
}
function burst(parent, x, y, n = 12, fall = false) {
  for (let i = 0; i < n; i++) {
    let angle = i * 2.4,
      dist = 40 + ((i * 31) % 54),
      petal = fall || i % 3 === 0,
      w = petal ? (fall ? 18 : 15) : 3
    parent.insertAdjacentHTML(
      'beforeend',
      box(
        petal ? 'petal' : 'spark',
        fall ? (i * 353) / n : x,
        fall ? -18 : y,
        w,
        w,
        '',
        'background-position:' + ((i % 4) * 100) / 3 + '% 0',
      ),
    )
    let el = parent.lastElementChild,
      d = fall ? 2300 : 630
    anim(
      el,
      [
        { opacity: 1, transform: 'scale(.35)' },
        { opacity: 1, scale: 1.2, offset: 0.42 },
        {
          opacity: 0,
          transform:
            'translate(' +
            Math.cos(angle) * dist +
            'px,' +
            (fall ? H + 60 : Math.sin(angle) * dist + 24) +
            'px) rotate(' +
            angle * 20 +
            'deg)',
        },
      ],
      d,
      fall ? i * 70 : 0,
      fall ? 'linear' : 'cubic-bezier(.18,.54,.44,1)',
    )
    later(d + (fall ? i * 70 : 0), () => el.remove())
  }
}
function cancelCheck() {
  clearType('auto')
  clearType('exit')
  $('#board')?.classList.remove('dim')
  $('#holder')?.classList.remove('beckon')
}
function check(contact = 0) {
  cancelCheck()
  if (!Rules.total(run)) {
    later(contact + 245, results, 'exit')
    return
  }
  if (run.tray.length === 4) {
    busy = 'full'
    later(
      Math.max(685, Rack.contact()),
      () => {
        unlockTable()
        fullRack()
      },
      'exit',
    )
    return
  }
  const state = Rules.status(run)
  if (state.blocked) {
    // Leave the fourth slot playable, even on a known dead branch.
    return
  }
  // Reconstruct either half of a covered final pair after a pause or
  // reload. An exposed last pair always waits for the player's touch.
  const tiles = run.tiles
  if (Rules.total(run) === 2) {
    const final = tiles.concat(run.tray)
    if (!final.some((t) => Rules.blockers(final, t.p).length)) return
    const finish = () => {
      if (run?.tiles !== tiles || dialog || busy) return
      if (drag || Zoom.active || now < locked || suspended) return later(100, finish, 'auto')
      pick(Rules.options(tiles).free[0].p)
    }
    later(run.tray.length ? 395 : contact + 165, finish, 'auto')
    return
  }
  if (!state.bridge || run.tray.length || run.hint.length || run.dismissed) return
  // Revalidate at the one-second rule boundary. The visual samples
  // place dim and the offer later, relative to the same placement.
  const same = () =>
    run?.tiles === tiles &&
    !dialog &&
    !drag &&
    !Zoom.active &&
    !busy &&
    !run.hint.length &&
    Rules.status(run).bridge
  later(
    510,
    () => {
      if (same()) $('#holder').classList.add('beckon')
    },
    'exit',
  )
  later(
    1000,
    () => {
      if (!same()) return
      later(
        200,
        () => {
          if (same()) $('#board').classList.add('dim')
        },
        'exit',
      )
      later(
        1580,
        () => {
          if (same()) stranded()
          else cancelCheck()
        },
        'exit',
      )
    },
    'exit',
  )
}
function illuminate() {
  if (run.light) return toast('Sıkışan taşlar gölgede')
  if (!profile.lamp) return depleted('Aydınlatma')
  spend('lamp')
  run.light = true
  display()
  save()
  Sound.play('guide')
  toast('Açık taşlar aydınlandı')
}
function spend(k) {
  if (mode !== 'power') profile[k]--
}
function hint(free = false) {
  if (timers.some((t) => t.type === 'auto')) return
  cancelCheck()
  Zoom.fit(true)
  if (run.hint.length)
    return toast(run.hint.length === 1 ? 'Mavi taş yeni bir eşin yolunu açar' : 'Mavi taşları eşleştir')
  const pair = Rules.guide(run)
  if (!pair.length) {
    display()
    if (Rules.status(run).blocked) return stranded()
    return toast('Yol bulunamadı. Geri al veya karıştır.')
  }
  if (!free && !profile.hint) return depleted('İpucu')
  run.hint = pair.map((t) => t.p)
  if (!free) spend('hint')
  save()
  display()
  Sound.play('guide')
  if (pair.length === 1)
    toast(free || mode === 'power' ? 'Eş açmak için mavi taşı al' : '−1 ipucu • Mavi taşı al, eş aç')
}
function clearFlight() {
  Zoom.fit()
  cancelCheck()
  clearType('flight')
  clearType('exit')
  $('#fx').innerHTML = $('#foam').innerHTML = $('#wake').innerHTML = ''
  Rack.sync()
  clearType('auto')
}
function undo() {
  const held = run.tray.slice()
  if (!Rules.undo(run)) return
  clearFlight()
  draw('undo', held)
  save()
  Sound.play('return')
  shield(155)
  check()
}
function mix() {
  if (mode !== 'power' && !profile.mix) return depleted('Karıştırma')
  const held = run.tray.slice()
  let before = run.tiles.concat(run.tray).sort((a, b) => a.p - b.p)
  if (!Rules.mix(run)) return toast('Farklı bir dizilim yok')
  clearFlight()
  spend('mix')
  save()
  busy = 'mixing'
  if (dialog) closeDialog()
  draw('mix', before, held)
  Sound.play('mix', 0.94)
  later(1740, () => {
    unlockTable()
    check()
  })
}
document.addEventListener('pointerdown', pointer)
document.addEventListener('pointermove', move)
document.addEventListener('pointerup', (e) => release(e))
document.addEventListener('pointercancel', (e) => release(e, true))
document.addEventListener('lostpointercapture', (e) => release(e, true))
window.addEventListener('blur', () => release(null, true))
