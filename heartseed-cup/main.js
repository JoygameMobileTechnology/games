function toggleMode() {
  save()
  loadMode(mode == 'campaign' ? 'full' : 'campaign')
  stage = 1
  tab = 'home'
  stack = []
  render()
  if (r) openPage('resume')
}
function boot() {
  size()
  loadMode('campaign')
  stage = r?.stage || p.history[0]?.setup.stage || 1
  tab = p.notice || qaMode ? 'home' : 'title'
  render()
  if (r) {
    if (r.done) {
      tab = 'battle'
      render()
    } else openPage('resume')
  } else if (tab == 'title')
    setTimeout(() => {
      if (tab == 'title') {
        tab = 'home'
        render()
        openPage('profilePrompt')
      }
    }, 1400)
}
let holdTimer, pressed, anchor
function stopPress() {
  clearTimeout(holdTimer)
  pressed = null
}
game.addEventListener('pointerdown', (e) => {
  stillFrame = false
  wake()
  let b = e.target.closest('[data-act]')
  pressed = b
  if (b) anchor = b.getBoundingClientRect()
  if (!b) return
  if (b.dataset.hold)
    holdTimer = setTimeout(() => {
      if (pressed == b) {
        pressed = null
        inspect(+b.dataset.hold)
      }
    }, 220)
})
game.addEventListener('pointermove', (e) => {
  if (pressed && !pressed.contains(document.elementFromPoint(e.clientX, e.clientY))) stopPress()
})
game.addEventListener('pointercancel', stopPress)
game.addEventListener('pointerup', () => {
  clearTimeout(holdTimer)
  if (ac?.state === 'suspended') wake()
})
game.addEventListener('click', (e) => {
  if (lock) return
  let b = e.target.closest('[data-act]'),
    valid = !e.detail || pressed == b
  stopPress()
  if (b && valid) {
    wake()
    const before = cueSerial
    callbacks[b.dataset.act]?.()
    if (before === cueSerial) sfx()
    return
  }
  if (e.target.classList.contains('veil') || e.target.classList.contains('sheet')) return back()
  if (e.target.id == 'arena' && r && !r.replay && !r.hand && !stack.length) {
    let box = e.target.getBoundingClientRect(),
      pt = {
        x: ((e.clientX - box.left) / box.width) * 360,
        y: ((e.clientY - box.top) / box.height) * 800,
      }
    let index = r.chests.findIndex((z) => dist(z, pt) < 29)
    if (index >= 0 && input('chest', index)) {
      lock = true
      sfx('latch')
      save()
      let reveal = document.createElement('div')
      reveal.className = 'fieldReveal'
      reveal.innerHTML = img('open', 128)
      base.append(reveal)
      setTimeout(() => {
        lock = false
        sfx('deal')
        render()
      }, 355)
    }
  }
})
window.addEventListener('keydown', (e) => {
  wake()
  if (e.target.tagName == 'INPUT') return
  if (e.key == 'Enter' && e.target.classList.contains('ticket')) e.target.click()
  if (e.key == 'Escape') {
    if (stack.length) back()
    else if (tab == 'battle') openPage('pause')
    else switchTab('home')
  }
})
// The reveal uses relative positioning. Rebuild the store on dismissal,
// so a viewport change or energy tick can't restart the latch or card flips.
const showingTreasure = () => stack.some(({ id }) => id == 'unpack' || id == 'marketLoot')
window.addEventListener('resize', () => {
  size()
  if (!showingTreasure()) render()
})
window.addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    ac?.suspend().catch(() => {})
  } else if (ac) wake()
})
let prevTime = 0,
  bank = 0,
  autoDemo = false
// Hands and pause freeze both clocks. Give the player the same reading
// window at double speed without changing the attack clock.
function ageEffects(speed) {
  fx = fx.filter((e) => {
    e.t += e.type === 'text' ? 1 / speed : 1
    return e.t < e.life
  })
}
function step() {
  if (!r || r.done || stack.length || tab != 'battle' || lock) return
  let hand = r.hand,
    old = r.w
  if (r.replay) {
    while (r.events.length && r.events[0][0] <= r.t) {
      let [, type, v] = r.events.shift()
      input(type, v)
    }
  } else if (autoDemo) strategy()
  if (!r.hand && !r.done) {
    tick()
    ageEffects(r.speed)
    if (!r.replay && r.t % 120 == 0) save()
  }
  if (r.done || r.hand !== hand || r.w != old || (!hand && r.t - r.start == 100)) {
    if (r.hand && !hand) {
      sfx('deal')
      save()
    }
    if (r.done && !stillFrame) {
      let ended = r
      lock = true
      let elapsed = 0,
        last = performance.now()
      function outro(now) {
        if (r !== ended) return
        const ticks = Math.min(6, Math.max(0, (now - last) * 0.06))
        last = now
        elapsed += ticks
        for (let e of fx) e.t += ticks
        fx = fx.filter((e) => e.t < e.life)
        paint()
        if (elapsed < 47) requestAnimationFrame(outro)
        else {
          lock = false
          render()
        }
      }
      requestAnimationFrame(outro)
    } else if (!fast) render()
  }
}
function frame(tm) {
  let dt = Math.max(0, Math.min(100, tm - prevTime))
  prevTime = tm
  if (!document.hidden && tab == 'battle' && r) {
    bank += dt * 0.06 * r.speed
    while (bank >= 1) {
      if (!stillFrame) step()
      bank--
    }
    if (!r.done) paint()
  }
  if (window.sonarQA) sonarQA.frames++
  requestAnimationFrame(frame)
}
setInterval(() => {
  if (!p) return
  let n = p.energy
  regen()
  if (n != p.energy) {
    save()
    if (showingTreasure()) {
      if ($('coin0') && !stress) $('coin0').textContent = p.energy + '/30'
    } else if (tab != 'battle') refresh()
  }
}, 10000)
boot()
// A restored result has no live tick to repaint the field after asset decode.
window.addEventListener(
  'load',
  () => {
    if (tab === 'battle' && r?.done) paint()
  },
  { once: true },
)
requestAnimationFrame(frame)
game.addEventListener('change', (e) => {
  if (e.target.dataset.mix === 'sound') sfx('tap')
})
game.addEventListener('input', (e) => {
  if (e.target.dataset.mix) {
    p[e.target.dataset.mix + 'Vol'] = Number(e.target.value)
    syncMix()
    save()
  }
})
