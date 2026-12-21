function syncDeparture() {
  if (!B || B.latest < 0 || B.departed) return
  B.departed = true
  clearTimeout(holdTimer)
  depart()
}
function feedback(k, a) {
  if (k === 'depart') return syncDeparture()
  if (k === 'wrapped') startFinale()
  if (k === 'entry') return
  if (k === 'cuff') k = 'entry'
  if (k === 'entry' && (ring <= 0.11 || a.last)) {
    ring = 0.26
    finale = a.last
    lining = a.v.c
    for (const side of [-1, 1]) spray(160 + side * 13, 42, '#ffe778', a.last ? 10 : 2, 246)
    if (a.last) {
      snd('delivered')
      if (P.buzz) navigator.vibrate?.(14)
      for (const el of document.querySelectorAll('.santa,.deer'))
        el.animate(
          [
            { translate: '0 0' },
            { translate: '0 3px', offset: 0.17 },
            { translate: '0 -5px', offset: 0.49 },
            { translate: '0 0' },
          ],
          { duration: 410 },
        )
    }
  }
  if (k === 'thaw' && B) {
    const p = spot(B, a)
    if (p.y < H) spray(p.x, p.y, '#acffff', 12)
  }
  if (k === 'burst') {
    let p = spot(B, a)
    spray(p.x, p.y, '#ffb418', 14)
    let node = document.createElement('div')
    node.className = 'pos bloom'
    node.style.cssText = pos(p.x, p.y, 68, 68)
    $('labels').append(node)
    node.animate(
      [
        { scale: 0.48, opacity: 0.2 },
        { scale: 1, opacity: 0.94, offset: 0.24 },
        { scale: 1.2, opacity: 0 },
      ],
      { duration: 266 },
    ).onfinish = () => node.remove()
  }
  if (k === 'sweep') {
    if (a.i % 7 === 0) spray(160, 0.7 * H, coat(a.c), 3)
  }
  if (k === 'hop' && P.buzz) navigator.vibrate?.(8)
  if (k !== 'sweep' && !(k === 'entry' && a.last)) snd(k)
}
function board(n, ready = false) {
  page = guide = modal = ''
  modalEl.innerHTML = ''
  stack = []
  returnPage = null
  tool = -1
  gloveMix = 0
  FX = []
  ring = -1
  finale = false
  autoglove = 0
  elapsed = 0
  $('fireworks')?.remove()
  $('twilight')?.remove()
  B = new Board(n, feedback)
  intro = ready ? 3 : 0
  freeze = false
  renderPage()
  drawHud()
  drawBoard(B, intro, 0)
  updateLabels()
  if (!ready) {
    for (let el of hud.querySelectorAll('.upper>*'))
      el.animate(
        [{ translate: (parseInt(el.style.left) < 160 ? '-103px' : '103px') + ' 0' }, { translate: '0 0' }],
        { duration: 330, delay: 280, fill: 'backwards' },
      )
  }
}
function toHome() {
  page = 'home'
  B = null
  guide = modal = ''
  stack = []
  modalEl.innerHTML = ''
  renderPage()
}
function loader(boot = false) {
  const strip = box(
    160,
    H - 39,
    206,
    17,
    '<div id="bar"></div>' + txt('Loading…', 102, 7, 11, 120),
    'plaque progress',
  )
  if (boot) return cover(strip, 'loader splash')
  return cover(
    seq(28, (i) =>
      art(
        i % 2 ? 'comet' : 4,
        18 + (i % 4) * 89,
        30 + Math.floor(i / 4) * 117,
        52,
        47,
        'loadmark',
        'rotate:' + (i % 2 ? 21 : -31) + 'deg',
      ),
    ) +
      art('load', 160, H / 2, 108, 138, 'float loaderHero') +
      strip,
    'loader',
  )
}
function travel(home = false, type = 'play') {
  let cold = type === 'boot',
    delay = cold ? 0 : type === 'next' ? 2.56 : 0.69,
    stay = cold ? 2.5 : type === 'next' ? 1.24 : type === 'quit' ? 1.67 : 1.42
  job = { home, type, t: 0, delay, stay }
  if (type === 'next') coins()
}
function iris(r) {
  const loader = effects.querySelector('.loader')
  if (!loader) return
  const radius = smooth(r) * Math.hypot(H / 2, 160) * 1.18
  loader.style.maskImage = r ? `radial-gradient(circle,transparent ${radius}px,black ${radius + 24}px)` : ''
  effects.style.background = r ? 'rgba(0,6,24,' + 0.76 * (1 - smooth((r - 0.43) / 0.57)) + ')' : ''
}
function transition(dt) {
  let j = job,
    t = (j.t += dt),
    u = t - j.delay
  if (j.type === 'next' && t > 1.43 && u < 0) {
    let a = effects.querySelector('.fit')
    if (a) {
      let n = P.gold - Math.ceil(result * (1 - clamp((t - 1.43) / 0.64)))
      if (a.textContent !== String(n)) {
        a.textContent = n
        snd('coin')
      }
    }
  }
  if (u < 0 && j.type === 'next' && u < -0.26) return
  if (!j.shown) {
    effects.innerHTML = loader(j.type === 'boot')
    j.shown = true
    $('bar').animate([{ width: 0 }, { width: '100%' }], {
      duration: j.stay * 970,
      delay: Math.max(0, -u * 1000),
      fill: 'both',
    })
  }
  if (u < 0) {
    let a = clamp(-u / 0.47)
    effects.style.maskImage = `radial-gradient(circle,transparent ${a * 420}px,black ${a * 420 + 22}px)`
    return
  }
  const hero = effects.querySelector('.loaderHero')
  if (hero) hero.style.scale = 1 - smooth((u - j.stay + 0.28) / 0.29)
  if (u >= j.stay && !j.ready) {
    j.ready = true
    if (j.home) toHome()
    else board(P.level)
  }
  let r = clamp((u - j.stay) / 0.44)
  effects.style.maskImage = ''
  iris(r)
  if (r === 1) {
    effects.style.background = ''
    job = null
    effects.innerHTML = ''
    effects.style.maskImage = ''
    if (!page) {
      snd('start')
      if (B.n === 10) {
        effects.innerHTML = txt('Hard', 160, H / 2, 55, 301, 'goldType')
        effects.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 950, fill: 'both' })
      }
    }
  }
}
function leave(retry) {
  if (!full && !hearts().startsWith('∞')) {
    if (P.life === 5) P.regen = Date.now()
    P.life = Math.max(0, P.life - 1)
  }
  P.failed = true
  save()
  travel(!retry || P.life === 0, 'quit')
}
function action(cmd) {
  if (job) return
  let [k, v] = cmd.split('.')
  snd('tap')
  if (k === 'close') {
    if (modal) pop()
    else returnShop()
    return
  }
  if (k === 'choose') {
    pickLevel(+v)
    return
  }
  if (k === 'exitFull') {
    exitFull()
    return
  }
  if (k === 'tab') {
    let prev = tabs.indexOf(page)
    if (returnPage) {
      returnShop()
      return
    }
    page = tabs[+v]
    snd('tab')
    renderPage(Math.sign(+v - prev))
    return
  }
  if (k === 'play' && full) {
    openModal('choose')
    return
  }
  if (k === 'play') {
    if (!hearts().startsWith('∞') && !P.life) openModal('lives')
    else travel()
    return
  }
  if (k === 'gold') return goShop()
  if (k === 'buy') {
    offer = v
    openModal('purchase')
    return
  }
  if (k === 'confirmOffer' && modal === 'purchase') return openModal(full ? 'rewards' : 'purchaseFail', true)
  if (k === 'collect') return collectBundle()
  if (k === 'ad') return toast('Reward ads are unavailable offline.')
  if (['social', 'help', 'terms', 'privacy'].includes(k)) {
    info = { social: 'Friends', help: 'Customer Care', terms: 'Terms', privacy: 'Privacy' }[k]
    openModal('info')
    return
  }
  if (k === 'toggle') {
    P[v] = !P[v]
    mute()
    save()
    sheet()
    return
  }
  if (k === 'lang') {
    P.lang = v
    if (page) renderPage()
    save()
    pop()
    return
  }
  if (k === 'setName') {
    preview.name = $('nickname').value.trim() || P.name
    pop()
    return
  }
  if (k === 'edit') {
    editTab = +v
    sheet()
    return
  }
  if (k === 'look') {
    if (+v > 3) {
      snd('error')
      toast('Locked')
      return
    }
    preview[editKeys[editTab]] = editTab === 0 ? icons[+v] : +v
    sheet()
    return
  }
  if (k === 'apply') {
    for (let a of ['name', ...editKeys]) P[a] = preview[a]
    save()
    pop()
    return
  }
  if (k === 'commit') {
    leave(v === 'retry')
    return
  }
  if (k === 'reviveNow' || k === 'buyTool') {
    if (k === 'reviveNow' && modal !== 'revive') return
    let sum = k === 'buyTool' ? prices[tool] : 900 + B.revives * 1000
    if (P.gold < sum) return goShop()
    P.gold -= sum
    if (k === 'buyTool') P.stock[tool]++
    else {
      B.revive()
      // Accepting the offer bypasses the decline-to-loss path in pop().
      modal = ''
    }
    save()
    snd('bonus')
    pop()
    return
  }
  if (k === 'decline') {
    openModal('loss', true)
    return
  }
  if (k === 'aid') {
    if (!P.stock[2]) return openModal('revive', true)
    B.end = ''
    B.wait = 0
    modal = ''
    pop()
    B.aid = true
    activate(2)
    return
  }
  if (k === 'next') {
    if (ending >= 2.25) travel(full || B.n >= 20, 'next')
    return
  }
  if (k === 'speed') {
    P.fast = !P.fast
    save()
    drawHud()
    snd('ok')
    return
  }
  if (k.startsWith('boost')) {
    activate(+k.slice(-1))
    return
  }
  if (k === 'cancelTool') {
    if (B?.aid) {
      B.aid = false
      B.end = 'stuck'
      deadline = 7
      B.resumeAid = true
    }
    autoglove = 0
    tool = -1
    lesson('')
    return
  }
  if (k === 'lesson') return claim()
  if (k === 'retry' || k === 'quit') return openModal(k)
  if (
    ['pause', 'profile', 'editProfile', 'name', 'settings', 'language', 'lives', 'starter', 'noAds'].includes(
      k,
    )
  )
    openModal(k)
}
function tapBoard(x, y) {
  if (guide === 'speed') {
    if (Math.abs(x - 283) < 35 && Math.abs(y - 96) < 25) {
      P.fast = true
      finishGuide()
      drawHud()
      snd('ok')
    }
    return
  }
  if (guide === 'boostGuide') {
    if (y > H - 71 && Math.abs(x - 85 - tool * 75) < 32) activate(tool)
    return
  }
  if (guide === 'selectColor') {
    let v = projected
      .filter((a) => Math.abs(x - a.x) < a.s * 0.67 && Math.abs(y - a.y) < a.s * 0.67)
      .sort((a, b) => b.z - a.z)[0]
    if (v && B.clear(v.c)) consume()
    else snd('error')
    return
  }
  if (autoglove > 0 || (guide && !['selectGlove', 'firstTap'].includes(guide))) return
  if (y >= front - 29) {
    let o = [...coords].find(([o, p]) => o.slot < 0 && Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 24)?.[0]
    if (!o || (guide === 'firstTap' && (o.x || o.row))) return
    if (B.send(o, guide === 'selectGlove')) {
      if (guide === 'firstTap') finishGuide()
      if (guide === 'selectGlove') {
        autoglove = 0
        consume()
      }
    } else {
      const needed = o.pair && B.queue.filter((m) => m.pair === o.pair).length
      if (needed > B.free && needed > 1)
        toast('Linked spools need ' + needed + ' slots · ' + B.free + ' free')
      else if (!B.free) toast('No free slots')
    }
  } else if (!guide && y > 105 && y < dock - 30) {
    shake = 1
    B.speedKick = 0.4
    snd('tap')
  }
}
let pointers = new Map(),
  span = 0
const point = (e) => {
  let r = app.getBoundingClientRect()
  return [(e.clientX - r.left) / view, (e.clientY - r.top) / view]
}
const dist = () => {
  let [a, b] = pointers.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
app.addEventListener('pointerdown', (e) => {
  unlockAudio()
  if (job || modal || page) return
  if (B.end === 'win') {
    if (ending < 2.25) {
      modalEl.getAnimations({ subtree: true }).forEach((a) => {
        if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish()
      })
      ending = 2.3
    }
    return
  }
  if (B.latest >= 0 && point(e)[1] < 115) return
  if (intro < 2.7 || e.target.closest('button')) return
  let [x, y] = point(e)
  pointers.set(e.pointerId, { x, y, sx: x, sy: y, moved: false })
  app.setPointerCapture(e.pointerId)
  if (pointers.size === 2) {
    span = dist()
    pointers.forEach((a) => (a.moved = true))
  }
})
function dragToy(dx, dy) {
  // Normalize camera travel in portrait space independently of pixel density.
  B.response = 1 - Math.exp(-1 / (60 * 0.06 * (P.fast ? 2 : 1)))
  B.rotate(dx * 2.25, (dy * 1455) / H)
}
app.addEventListener('pointermove', (e) => {
  let a = pointers.get(e.pointerId)
  if (!a || page || modal || job || !B) return
  let [x, y] = point(e)
  if (pointers.size === 2) {
    a.x = x
    a.y = y
    let d = dist()
    if (Math.abs(d - span) > 7) {
      B.zoom = clamp((B.zoom * d) / Math.max(span, 5), 0.64, Math.min(1.33, 31 / B.scale))
      span = d
    }
    return
  }
  movePointer(a, x, y)
})
function movePointer(a, x, y) {
  const dx = x - a.x,
    dy = y - a.y
  if (!a.moved && Math.hypot(x - a.sx, y - a.sy) < 5.93) return
  a.x = x
  a.y = y
  a.moved = true
  if (guide === 'swipe' && Math.abs(y - a.sy) > 25) {
    finishGuide()
    snd('ok')
  }
  if (a.sy > 94 && a.sy < dock - 14 && (!guide || guide === 'swipe' || guide === 'selectColor'))
    dragToy(dx, dy)
}
app.addEventListener('pointercancel', (e) => pointers.delete(e.pointerId))
app.addEventListener('pointerup', (e) => {
  let a = pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if (a && !a.moved && !page && !modal && !job && B && !B.end) tapBoard(a.x, a.y)
})
app.addEventListener('click', (e) => {
  let el = e.target.closest('button')
  if (
    el &&
    (!B || modal || page || (intro >= 2.7 && (B.latest < 0 || modalEl.contains(el)))) &&
    (!(modal || guide || B?.end === 'win') || modalEl.contains(el))
  )
    action(el.dataset.do)
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !job) {
    if (modal) pop()
    else if (returnPage) returnShop()
    else if (B && B.latest < 0 && !guide && !B.end && intro >= 2.7) openModal('pause')
  }
})
function run(dt) {
  if (job) {
    transition(dt)
    return
  }
  if (page || modal || freeze || !B) {
    if (modal === 'preFail') {
      deadline -= dt
      if ($('deadline')) $('deadline').textContent = Math.ceil(deadline)
      if (deadline <= 0) pop()
    }
    return
  }
  if (B.end === 'win') {
    if (!B.presented) finishBoard()
    ending += dt
    if (ending < 0.52) drawBoard(B, intro, dt)
    return
  }
  if (B.end === 'stuck') {
    $('seek')?.remove()
    openModal(B.n >= 10 ? 'preFail' : 'revive')
    snd('lose')
    return
  }
  if (intro < 2.7) {
    intro += dt
    if (intro >= 2.7) {
      let id = lessons[B.n]
      if (id && !P.seen[B.n]) lesson(id)
    }
  } else {
    guideClock += dt
    if (guide === 'firstTap') B.tick(dt)
    if (autoglove > 0 && (autoglove -= dt) <= 0) {
      let o = B.stacks[1][4]
      if (o && B.send(o, true)) {
        autoglove = -1
        consume()
      }
    }
    if (
      !guide ||
      guide === 'selectGlove' ||
      guide === 'selectColor' ||
      (guide === 'swipe' && B.time < 1.299)
    ) {
      syncDeparture()
      let rate = (P.fast ? 2 : 1) * (B.latest >= 0 && !P.fast ? 1.75 : 1) * (B.speedKick > 0 ? 1.5 : 1)
      B.speedKick -= dt
      elapsed += dt * rate
      while (elapsed >= 1 / 60) {
        B.tick(1 / 60, guide === 'selectGlove' || guide === 'selectColor')
        elapsed -= 1 / 60
      }
      syncDeparture()
      for (let o of B.docks)
        if (!o.landed && o.ready > 0 && o.ready <= B.time) {
          o.landed = true
          snd('land')
          spray(seat(B, o.slot), dock, '#77e626', 7)
        }
      if (!B.grid.size && !B.procession) startFinale()
      if (B.procession && !B.end) animateFinale()
      if (B.end === 'win') finishBoard()
    }
  }
  shake = Math.max(0, shake - dt * 3.55)
  gloveMix = clamp(
    gloveMix +
      (guide === 'selectGlove' || B.docks.some((o) => o.glove && B.time < o.ready + 0.16) ? 1 : -1) * dt * 5,
  )
  drawBoard(B, intro, dt)
  updateLabels()
  if (B.latest < 0 && B.wait > 3 && !B.legal() && !B.flights.length && !B.end) {
    if (!$('seek'))
      hud.insertAdjacentHTML(
        'beforeend',
        '<div id="seek" class="pos plaque" style="' + pos(160, dock - 35, 248, 25) + '">' + '' + '</div>',
      )
    $('seek').textContent = localLabel(
      B.wait > 7 ? (B.defeatAt ? 'No open matches' : 'Rotate the toy to expose a color') : 'Finding a match…',
    )
  } else $('seek')?.remove()
  const age = B.time - B.magnetStart
  if (age >= 0 && age < 2.225 && !B.procession) {
    if (!$('suction')) {
      effects.insertAdjacentHTML('beforeend', art(13, 160, H * 1.2, 78, 78))
      effects.lastElementChild.id = 'suction'
    }
    const nozzle = $('suction')
    nozzle.style.top = px(H * (1.2 - 0.5 * smooth(age / 0.35) + 0.5 * smooth((age - 1.87) / 0.35)))
    nozzle.style.rotate = Math.sin(age * 18) * 5 + 'deg'
  } else $('suction')?.remove()
  let lift = B.docks.find((o) => o.glove && B.time < o.ready)
  hud.classList.toggle('raised', guide === 'selectGlove' || gloveMix > 0.4)
  if (lift) {
    let a = spot(B, lift)
    if (!$('lifting')) {
      effects.innerHTML = art(12, a.x + 12, a.y + 18, 55, 55, '', 'rotate:-26deg')
      effects.firstChild.id = 'lifting'
    }
    $('lifting').style.left = px(a.x + 12)
    $('lifting').style.top = px(a.y + 18)
  } else if (gloveMix > 0 && !$('procession')) effects.innerHTML = ''
}
let last = performance.now(),
  renderFrames = 0
function loop(now) {
  let dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (!document.hidden) {
    run(dt)
    renderFrames++
  }
  requestAnimationFrame(loop)
}
setInterval(() => {
  let s = hearts()
  if ($('lifeTime')) $('lifeTime').textContent = s
}, 1000)
window.addEventListener('resize', resize)
resize()
travel(P.cleared > 0 || P.failed, 'boot')
requestAnimationFrame(loop)
function finishBoard() {
  if (B.presented) return
  result = award(P, B.n, saveId)
  guide = ''
  celebrate()
}

// Holding the level number opens a separate practice save without changing the campaign HUD.
let full = false,
  restore = null,
  holdTimer
function enterFull() {
  if (!full) {
    restore = { P, saveId, B, page, modal, guide, stack, tool, intro, gloveMix }
    saveId += '-sandbox'
    P = read(saveId)
    P.stock = P.stock.map((n) => Math.max(n, 99))
    P.gold = Math.max(P.gold, 99999)
    for (let n = 1; n <= 25; n++) P.seen[n] = 1
    full = true
    save()
  }
  toHome()
  openModal('choose')
}
function pickLevel(n) {
  P.level = n
  save()
  travel()
}
function exitFull() {
  if (!restore) return
  save()
  full = false
  ;({ P, saveId, B, page, modal, guide, stack, tool, intro, gloveMix } = restore)
  restore = null
  mute()
  modalEl.innerHTML = ''
  renderPage()
  if (B) {
    drawHud()
    drawBoard(B, intro, 0)
    updateLabels()
  }
  if (guide) lesson(guide)
  if (modal) sheet()
}
app.addEventListener('pointerdown', (e) => {
  let [x, y] = point(e)
  if (
    !job &&
    !modal &&
    !guide &&
    ((page === 'home' && Math.abs(x - 160) < 60 && Math.abs(y - H + 270) < 55) ||
      (!page && B && B.latest < 0 && !B.end && x < 83 && Math.abs(y - 56) < 20))
  )
    holdTimer = setTimeout(() => {
      pointers.clear()
      enterFull()
    }, 1100)
})
for (let k of ['pointerup', 'pointercancel']) app.addEventListener(k, () => clearTimeout(holdTimer))
window.addEventListener('keydown', (e) => {
  if (!job && e.shiftKey && e.code === 'KeyP' && !$('nickname')) full ? exitFull() : enterFull()
})
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'nickname') {
    action('setName')
    return
  }
  if (e.key !== 'Tab' || (!modal && !guide)) return
  const choices = [...modalEl.querySelectorAll('input,button')]
  e.preventDefault()
  if (!choices.length) return
  let i = choices.indexOf(document.activeElement)
  choices[(i + (e.shiftKey ? -1 : 1) + choices.length) % choices.length].focus()
})
