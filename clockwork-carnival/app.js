let routeToken = 0,
  returnPath = [],
  frozen = false,
  inspect = false,
  playing = false,
  paused = false,
  last = 0,
  acc = 0,
  emote = '',
  stageTime = 0,
  fromShop = false
const mainScreens =
  'loading home collection spells shop shopMoney shopPacks deals offers road command league ranked rankLobby rankTrack deckDraft pairing rankPair results defeat rankResults masteryResults battle'.split(
    ' ',
  )
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function toast(s) {
  let e = $('#toast')
  e.textContent = s
  e.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => e.classList.remove('on'), 2100)
}
function confetti(i = 32, x = 163, y = 433, to = 205, ty = 32) {
  for (let j = 0; j < 7; j++) {
    let e = document.createElement('i')
    e.innerHTML = img(i, 23)
    $('#flights').append(e)
    let a = e.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(.5)` },
        {
          transform: `translate(${x + Math.random() * 170 - 85}px,${y + Math.random() * 100 - 50}px) rotate(180deg)`,
        },
        { transform: `translate(${to}px,${ty}px) rotate(360deg) scale(.7)` },
      ],
      { duration: 430, delay: j * 24, easing: 'ease-in-out' },
    )
    a.onfinish = () => e.remove()
  }
}
function deckView() {
  return `<div class="deckDraft">${small('Rival • ' + opp.length + ' / 4')}${row(...opp.map((i) => img(U[i].art, 49, true)))}${big('Team draft')}${small('Pick ' + (team.length + 1) + ' of 4')}${grid(
    html(teamOpts, (i) => tile(i, 'recruit')),
    3,
  )}${row(...team.map((i) => img(U[i].art, 49)))}${small('Your troupe • ' + team.length + ' / 4')}</div>`
}
function rollTeam() {
  let pool = T.filter((t) => P.lv[t.type] && !team.includes(t.type))
  teamOpts = []
  while (pool.length && teamOpts.length < flow.numberOfCardsToChooseFrom)
    teamOpts.push(pool.splice(roll(0, pool.length - 1), 1)[0].type)
}
function route(v, push = true, dir = 0) {
  for (const anim of page.getAnimations()) anim.cancel()
  if (view !== v && !(v === 'home' && $('.paying'))) $('#flights').replaceChildren()
  let old = view,
    token = ++routeToken
  paused = false
  if (push && old && old !== v) returnPath.push([old, $('.scroll')?.scrollTop || 0])
  if (v === 'home' && !frozen && !P.result && !P.reveal && (P.queue.length || P.washerLesson || P.passPrompt))
    awards()
  if (v === 'home') returnPath = []
  else if (dir) returnPath = [['home', 0]]
  if (dir) {
    let ghost = page.cloneNode(true)
    ghost.id = 'leaving'
    ghost.className += ' outgoing'
    ghost.style.cssText = 'position:absolute;inset:0;pointer-events:none'
    root.insertBefore(ghost, rails)
    ghost.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-360 * dir}px)` }], {
      duration: 320,
      easing: 'ease-in-out',
    }).onfinish = () => ghost.remove()
  }
  view = v
  stack = []
  modal.dataset.screen = ''
  modal.innerHTML = ''
  playing = v === 'battle'
  board.style.display = playing ? 'block' : 'none'
  root.dataset.tint = P.color || 0
  root.style.setProperty('--sea', ['#25475a', '#692f50', '#23534b'][P.color])
  let shopTab = ['shop', 'deals', 'offers', 'shopMoney', 'shopPacks'].includes(v)
  tab = shopTab ? 0 : ['collection', 'spells'].includes(v) ? 1 : ['ranked', 'rankLobby'].includes(v) ? 4 : 2
  let navOn = shopTab || ['collection', 'spells', 'home', 'ranked', 'rankLobby'].includes(v)
  let top =
    navOn ||
    ['command', 'league', 'road', 'rankTrack', 'masteryResults', 'results', 'defeat', 'rankResults'].includes(
      v,
    )
  const preview = v === 'offers' && !!P.result
  rails.innerHTML = (top ? wallet() : '') + (navOn && !preview ? nav() : '')
  if (preview || (top && P.result)) rails.querySelector('header').inert = true
  page.className = playing ? 'battle' : shopTab ? 'shopPage' : ''
  if (playing) {
    board.style.setProperty('--floor', 'url(art/floor' + (M.arena + 1) + '.webp)')
    board.style.setProperty('--venue', M.arena)
    page.innerHTML = hud()
    if (M.state === 'pick') renderPhase()
    paint(M, 0, 0)
  } else if (v === 'loading')
    page.innerHTML = `<div class="curtain">${big('Clockwork<br>Carnival')}${bar(1, 1, tr('Winding up…', 'Yaylar kuruluyor…'))}</div>`
  else if (v === 'home') page.innerHTML = home()
  else if (shopTab) page.innerHTML = shop(v)
  else if (['collection', 'spells'].includes(v)) page.innerHTML = collection(v === 'spells')
  else if (['road', 'command', 'rankTrack'].includes(v)) {
    page.innerHTML = pathPage(v)
    let e = $('.now') || $('.node:last-child')
    $('.track').scrollTop = e.offsetTop - 135
  } else if (v === 'league') page.innerHTML = league()
  else if (['ranked', 'rankLobby'].includes(v)) page.innerHTML = rankPage()
  else if (v === 'pairing' || v === 'rankPair') {
    if (!frozen && v === 'pairing') start()
    if (v === 'rankPair') M = null
    const spinMs = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2200
    page.innerHTML = pairing(spinMs)
    if (!frozen) {
      setTimeout(() => {
        if (token === routeToken) sound('bell')
      }, spinMs)
      setTimeout(() => {
        if (token !== routeToken) return
        if (v === 'rankPair') {
          team = []
          opp = []
          rollTeam()
          route('deckDraft', false)
        } else {
          route('battle', false)
        }
      }, spinMs + 1150)
    }
  } else if (v === 'deckDraft') page.innerHTML = deckView()
  else page.innerHTML = outcome(v)
  if (old !== v)
    page.animate(
      dir
        ? [{ transform: `translateX(${360 * dir}px)` }, { transform: 'translateX(0)' }]
        : [
            { opacity: 0.15, scale: 0.97 },
            { opacity: 1, scale: 1 },
          ],
      { duration: dir ? 320 : 260, easing: 'ease-in-out' },
    )
  if (old === 'masteryResults' && ['rankResults', 'results', 'defeat'].includes(v)) {
    page.animate(
      [
        { clipPath: 'polygon(0 0,100% 0,100% 0,0 0)' },
        { clipPath: 'polygon(0 0,100% 0,100% 83%,0 45%)', offset: 0.58 },
        { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)' },
      ],
      { duration: 640 },
    )
  }

  if (v === 'masteryResults') {
    animateMastery()
    sound('upgrade')
  }

  if (v === 'results' || v === 'rankResults' || v === 'defeat') {
    if (!['offers', 'masteryResults', 'rankTrack', v].includes(old)) {
      sound(P.result?.win ? 'win' : 'loss')
      if (P.result?.win && !frozen) victoryShow()
    }
    if (P.result && !stress && !P.result.presented && !P.result.counted && !P.result.rank) {
      const r = P.result,
        value = rails.querySelectorAll('.value')[2]
      r.counted = true
      save()
      if (!frozen && r.base + r.bonus) {
        confetti(32, 265, H * 0.37, 220, H * 0.04)
        sound('score')
      }
      timeline(value, 590, (ms) => {
        if (!r.presented)
          value.textContent = fmt(Math.round(r.old + (P.Coin - r.old) * clamp((ms - 125) / 425, 0, 1)))
      })
    }
  }
}
function positionTrack() {
  const tape = modal.querySelector('.tape .scroll')
  const target = tape.querySelector('.nextStop') || tape.lastElementChild
  tape.scrollLeft = target.offsetLeft - (tape.clientWidth - target.offsetWidth) / 2
  function limits() {
    tape.previousElementSibling.disabled = tape.scrollLeft < 1
    tape.nextElementSibling.disabled = tape.scrollLeft + tape.clientWidth >= tape.scrollWidth - 1
  }
  tape.onscroll = limits
  limits()
}
function showSkill(on) {
  const tip = modal.querySelector('.skillTip')
  if (!tip) return
  tip.hidden = !on
  modal.querySelector('[data-a="pop ability"]').setAttribute('aria-expanded', String(on))
}
function selectStrip(strip, action) {
  for (const btn of strip.querySelectorAll('button')) {
    const selected = btn.dataset.a === action
    btn.classList.toggle('gold', selected)
    btn.setAttribute('aria-pressed', String(selected))
  }
}
// Peer tabs own a single frame. Do not replay the panel entrance, or replace
// the button under a pointer or the portrait's running idle animation.
function changeSheet(action, target) {
  if (stack.at(-1) === target) return
  const panel = modal.querySelector('article')
  const sheet = action === 'sheet'
  const pinned = sheet ? '.x,.portrait,.row' : '.x,.makerTabs'
  const next = document.createElement('template')
  next.innerHTML = popup(target)
  stack[stack.length - 1] = target
  modal.dataset.screen = target
  panel.className = next.content.firstElementChild.className
  selectStrip(panel.querySelector(sheet ? '.row' : '.makerTabs'), action + ' ' + target)
  for (const node of [...panel.children]) if (!node.matches(pinned)) node.remove()
  for (const node of [...next.content.firstElementChild.children]) if (!node.matches(pinned)) panel.append(node)
  panel.scrollTop = 0
  if (target === 'mastery') positionTrack()
  sound('slide')
}
function switchShelf(target) {
  const store = ['shop','offers','shopMoney','deals','shopPacks']
  const collectionTabs = ['collection','spells']
  const isShop = store.includes(view) && store.includes(target)
  if (stack.length || P.result || (!isShop && !(collectionTabs.includes(view) && collectionTabs.includes(target)))) return false
  if (view === target || (view === 'shop' && target === 'offers')) return true
  const next = document.createElement('template')
  next.innerHTML = isShop ? shop(target) : collection(target === 'spells')
  const strip = page.querySelector(isShop ? ':scope > .row' : '.shelf > .row')
  selectStrip(strip, 'go ' + target)
  if (isShop) page.querySelector('.shop').replaceWith(next.content.querySelector('.shop'))
  else {
    for (const key of ['.shelf > .grid','.collectionTitle','.inventory'])
      page.querySelector(key).replaceWith(next.content.querySelector(key))
  }
  view = target
  sound('slide')
  return true
}
function showModal() {
  let v = stack.at(-1)
  modal.dataset.screen = v || ''
  paused = stack.includes('pause') || stack.includes('reconnect')
  page.classList.toggle('paused', paused)
  if (!v && modal.firstElementChild) {
    let leaving = modal.firstElementChild
    leaving.style.pointerEvents = 'none'
    leaving.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 155,
      easing: 'ease-in',
      fill: 'forwards',
    }).onfinish = () => leaving.remove()
    leaving
      .querySelector('article')
      ?.animate([{ scale: 1 }, { scale: 0.91 }], { duration: 148, fill: 'forwards' })
    return
  }
  modal.innerHTML = v ? `<div class="shade">${popup(v)}</div>` : ''
  if (v === 'mastery') positionTrack()
  if (['upgrade', 'spellUpgrade'].includes(v)) animateUpgrade()
  if (['pack', 'packFlip', 'packReveal', 'bronze'].includes(v)) animateTin(v)
}
function openPanel(v) {
  if (v === 'ability') {
    if (stack.at(-1) !== 'detail') openPanel('detail')
    return showSkill(true)
  }
  if (v === 'pause' && !stack.includes('pause')) pauseAt = performance.now()
  if (v === 'reconnect') pauseAt = performance.now()
  if (v !== stack.at(-1)) stack.push(v)
  showModal()
}
function closeAll() {
  stack = []
  showModal()
}
function back() {
  if (modal.querySelector('.skillTip:not([hidden])')) return showSkill(false)
  if (stack.length) {
    if (stack.at(-1) === 'packFlip') return replaceTin('packReveal')
    if (['upgrade', 'spellUpgrade'].includes(stack.at(-1))) return action('finishUpgrade')
    if (stack.at(-1) === 'masteryUnlock' && view === 'masteryResults') return nextAward()
    if (['pack', 'packReveal', 'bronze'].includes(stack.at(-1))) {
      if (P.reveal?.opening) return action('finishTin')
      P.reveal = null
      save()
      closeAll()
      refresh()
      awards()
      return
    }
    if (stack.at(-1) === 'rankCap' && view === 'rankLobby') {
      closeAll()
      return awards()
    }
    if (stack.at(-1) === 'awardQueue' && P.queue.length) {
      nextAward()
      return
    }
    const closed = stack.pop()
    showModal()
    if (closed === 'equip' || closed === 'spellEquip') pending = null
    if (closed === 'washerLesson') {
      delete P.washerLesson
      save()
    }
  } else if (playing) openPanel('pause')
  else if (P.result && view === 'offers') action('toResult')
  else if (P.result && view === 'rankTrack') route('rankResults', false)
  else if (P.result && view === 'masteryResults') action('toResult')
  else if (P.result && $('.result')) action('continue')
  else if (!P.result) {
    let [dest, y] = returnPath.pop() || ['home', 0]
    route(dest, false)
    if ($('.scroll')) $('.scroll').scrollTop = y
  }
}
// Acknowledging the summary never executes a grant.
function fileAwards() {
  const rows = receiptRows()
  if (rows.length) P.lastReceipt = rows
  P.queue = []
  if (P.passPrompt) P.passSeen = true
  delete P.passPrompt
  delete P.washerLesson
  return rows
}
function awards() {
  if (P.result || P.reveal) return
  const rows = fileAwards()
  save()
  if (rows.length) toast(rows[0].label + (rows.length > 1 ? '  +' + (rows.length - 1) : ''))
}
function nextAward() {
  closeAll()
  if (view === 'masteryResults') return action('toResult')
  awards()
}
function refresh() {
  let y = $('.scroll')?.scrollTop || 0
  route(view, false)
  if ($('.scroll')) $('.scroll').scrollTop = y
}
function ask(s, fn, ad = false) {
  confirmText = s
  pending = fn
  openPanel(ad ? 'adPreview' : 'confirm')
}
function lack(s) {
  shortage = s
  sound('error')
  openPanel('shortage')
}
const suspended = {}
function switchMode() {
  if (playing && M && !P.result) {
    suspended[mode] = M
    save()
  }
  mode = mode === 'campaign' ? 'power' : 'campaign'
  restore()
  M = null
  if (audio) wake()
  if (suspended[mode] && !P.result) {
    M = suspended[mode]
    delete suspended[mode]
    fx = []
    route('battle', false)
    return
  }
  route(P.result ? (P.result.rank ? 'rankResults' : P.result.win ? 'results' : 'defeat') : 'home', false)
}
function payFlight(extra = false) {
  const r = P.result
  if (!r || $('.paying')) return
  if (r.rank || frozen || r.presented) return endResult()
  r.presented = true
  save()
  const host = $('.result'),
    value = document.querySelectorAll('.value')[2]
  host.classList.add('paying')
  host.inert = true
  const total = P.Coin,
    from = Number(value.textContent.replaceAll(',', '')) || 0
  if (extra)
    confetti(
      currency(r.extra.k),
      220,
      H * 0.73,
      r.extra.k === 'Coin' ? 220 : r.extra.k === 'Gem' ? 132 : 296,
      H * 0.04,
    )
  sound('score')
  timeline(host, 620, (ms) => {
    value.textContent = fmt(Math.round(from + (total - from) * clamp((ms - 130) / 420, 0, 1)))
    if (ms === 620 && P.result?.presented && r.serial === P.result.serial) endResult()
  })
}
function endResult() {
  const r = P.result
  if (!r) return
  fileAwards()
  P.result = null
  save()
  if (r.rank) {
    returnPath = [['home', 0]]
    return route('rankLobby', false)
  }
  route('home')
  const score = $('.scoreCount'),
    meter = $('.midway .bar'),
    pass = $('.passCount')
  const limit = D.venues[P.arena + 1]?.start || 6420
  if (r.delta) confetti(36, 175, H * 0.33, 74, H * 0.58)
  if (P.played <= 3) {
    confetti(37, 160, H * 0.25, 176, H * 0.13)
    pass.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { duration: 440 })
  }
  if (r.win) $('.ready')?.animate([{ scale: 0.6 }, { scale: 1.16 }, { scale: 1 }], { duration: 480 })
  timeline(meter, 540, (ms) => {
    const n = Math.round(r.was + (P.tickets - r.was) * (1 - (1 - ms / 540) ** 2))
    score.textContent = fmt(n)
    meter.lastElementChild.textContent = fmt(n) + ' / ' + fmt(limit)
    meter.firstElementChild.style.width = clamp((n / limit) * 100, 0, 100) + '%'
  })
}
function rankEntry() {
  if (level() < rankedLevel) return toast('Commander level 30 required')
  let fee = ladder().matchCost
  if (P.Coin < fee) return lack('Earn ' + (fee - P.Coin) + ' more coins in regular bouts.')
  ask('Ranked entry • ' + fee + ' coins • ' + (P.Coin - fee) + ' left', () => {
    P.Coin -= fee
    save()
    route('rankPair')
  })
}
function spend(k, c, fn) {
  if (P[k] < c) return lack('Need ' + (c - P[k]) + ' more ' + k + '. Check the shop and midway rewards.')
  P[k] -= c
  fn()
  save()
  sound('open')
}
function action(cmd) {
  if (!cmd) return
  if (cmd.startsWith('look ')) return castStyle.select(cmd.slice(5))
  daily()
  let [a, b] = cmd.split(' '),
    n = +b,
    id = sel,
    t = U[id]
  if (/^slot[0-3]$/.test(a)) {
    let j = +a.at(-1)
    const panel = $('.equipment')
    if (!panel || !stack.length) return
    const slot = panel.querySelectorAll('.tile,.slot')[j]
    panel.querySelector('.proposed')?.classList.remove('proposed')
    slot.classList.add('proposed')
    const confirm = panel.querySelector('[data-a=yes]')
    confirm.hidden = false
    confirm.textContent = tr('Equip in slot ', 'Kuşan • Yuva ') + (j + 1)
    pending = () => {
      const guided = P.guide === id
      if (equip(id, j)) {
        sound('upgrade')
        refresh()
        if (guided) {
          const token = routeToken
          setTimeout(() => {
            if (token === routeToken && !stack.length) route('home', false, 1)
          }, 880)
        }
        let socket = page.querySelectorAll('.shelf .grid button')[j]
        if (socket)
          socket.animate(
            [
              { transform: 'translateY(72px) scale(1.18)', opacity: 0.2 },
              { transform: 'translateY(-6px)', offset: 0.78 },
              { transform: 'none' },
            ],
            { duration: 280 },
          )
      } else toast('Already equipped')
    }
    return
  }
  switch (a) {
    case 'guideEquip':
      if (!P.guide) return
      sel = P.guide
      return openPanel('equip')
    case 'guideUpgrade':
      sel = 1
      return openPanel('detail')
    case 'slotInfo':
      return toast(tr('Win bouts to fill four chests each day', 'Günde dört kutu için maç kazan'))
    case 'claimRoad':
      if (claimRoad()) return releaseMortar()
      return
    case 'cancelEquip':
      return closeAll()
    case 'lessonDone':
      delete P.washerLesson
      save()
      return closeAll()
    case 'masterBoost':
      if (!P.result || P.result.boosted?.includes(n)) return toast('Already boosted')
      if (P.mp[n] >= 10000) return toast('Mastery complete')
      if (!P.Chip) return openPanel('boost')
      return ask('Use 1 washer for +10 mastery on ' + nameTag(n) + '?', () => {
        if (wind(n)) {
          ;(P.result.boosted ??= []).push(n)
          save()
          sound('upgrade')
          let barEl = page.querySelector('[data-a="masterBoost ' + n + '"] .bar b')
          if (barEl) {
            barEl.textContent = P.mp[n] + ' pts'
            let next = U[n].track.find((t) => t.gate > P.mp[n])?.gate || 10000
            barEl.previousElementSibling.style.width = (100 * P.mp[n]) / next + '%'
          }
        }
      })
    case 'go':
      if (switchShelf(b)) return
      if (P.result && b === 'masteryResults') return route(b, false)
      return route(b, !(P.result && b === 'offers'))
    case 'nav':
      return mainScreens.includes(b) ? route(b) : openPanel(b)
    case 'maker':
      return changeSheet(a, b)
    case 'tab':
      if (b === 'clan') return toast('Club • Coming soon')
      clearTimeout(toastTimer)
      $('#toast').classList.remove('on')
      sound('slide')
      return route(b, false, Math.sign(tabs.indexOf(b) - tab))
    case 'pop':
      if (b === 'passTrack' && P.passSeen) {
        P.passVisited = true
        save()
        $('.passCount')?.parentElement.classList.remove('alert')
      }
      return openPanel(b)
    case 'close':
      refresh()
      return awards()
    case 'back':
      return back()
    case 'pause':
      return openPanel('pause')
    case 'resume':
      return closeAll()
    case 'quit':
      if (P.result) {
        closeAll()
        return action('toResult')
      }
      closeAll()
      settle(M, false, 0)
      M.state = 'done'
      return action('toResult')
    case 'sound':
      P.audio = P.audio ? 0 : 0.55
      wake()
      save()
      return showModal()
    case 'switch':
      return switchMode()
    case 'late':
      P.late = !P.late
      save()
      return showModal()
    case 'lang':
      P.lang = b
      save()
      if (playing) {
        stack.pop()
        page.innerHTML = hud()
        return showModal()
      }
      return refresh()
    case 'vibe':
      P.vibe = !P.vibe
      save()
      return showModal()
    case 'tracks':
      toast(claimTracks(P.season) + ' rewards claimed')
      return refresh()
    case 'save':
      save()
      return toast(dirty ? 'Storage unavailable' : 'Saved')
    case 'rename':
      P.name = $('#nickname').value.trim().slice(0, 15) || P.name
      save()
      return refresh()
    case 'avatar':
      P.avatar = n
      save()
      return refresh()
    case 'color':
      P.color = n
      save()
      return refresh()
    case 'retry':
      if (playing) return closeAll()
      return boot()
    case 'start':
      if (P.result) return action('toResult')
      awards()
      M = null
      return route('pairing', false)
    case 'arena':
      if (P.arena + n < 0 || P.arena + n > venue())
        return toast(
          n < 0
            ? 'First fairground'
            : P.arena === 16
              ? 'Final fairground'
              : 'Unlock at ' + D.venues[P.arena + 1].start + ' tickets',
        )
      P.arena += n
      save()
      refresh()
      return $('.mini').animate(
        [
          { opacity: 0.1, translate: n * 90 + 'px' },
          { opacity: 1, translate: '0px' },
        ],
        { duration: 310 },
      )
    case 'pick':
      if (!inspect && commit(M, n)) {
        let d = $('.dealing')
        d.classList.add('picking')
        d.querySelector('.pos' + n).classList.add('chosen')
      }
      return
    case 'say':
      if (performance.now() - emoteAt < D.clocks[133] * 1000) return toast('Cooldown • 3 seconds')
      emoteAt = performance.now()
      closeAll()
      return toast(['Bravo!', 'Hello!', 'Oops!', 'Encore!'][n])
    case 'cast':
      if (!selectCue(M, n)) return toast('Cue unavailable')
      closeAll()
      return toast(name(n) + ' • Ready')
    case 'equipped':
      sel = n
      return openPanel('detail')
    case 'sheet':
      return changeSheet(a, b)
    case 'actBack':
      return showSkill(false)
    case 'closeSheet':
      return closeAll()
    case 'unit':
      sel = n
      return openPanel('actions')
    case 'lock':
      return toast('Commander level ' + socketLevels[n] + ' required')
    case 'advance': {
      const tape = modal.querySelector('.tape .scroll')
      sound('slide')
      return tape.scrollBy({ left: n * tape.firstElementChild.offsetWidth, behavior: 'smooth' })
    }
    case 'gate':
      infoIndex = n
      return openPanel('milestone')
    case 'finishUpgrade':
      closeAll()
      refresh()
      return awards()
    case 'upgrade': {
      let p = price(id)
      priorUpgrade = { id, level: P.lv[id], values: upgradeValues(id, P.lv[id]) }
      if (!upgrade(id))
        return lack(
          P.bits[id] < p.bits
            ? 'Collect ' + (p.bits - P.bits[id]) + ' more cards from chests and deals.'
            : 'Earn ' + (p.coins - P.Coin) + ' more coins.',
        )
      if (id === 1) delete P.upgradeGuide
      save()
      sound('upgrade')
      refresh()
      return openPanel(t.raw ? 'spellUpgrade' : 'upgrade')
    }
    case 'boost':
      if (!P.lv[id]) return toast('Unlock first')
      if (P.mp[id] >= 10000) return toast('Mastery complete')
      if (!P.Chip) return openPanel('boost')
      return ask('Use 1 washer for +' + masteryPoints[9] + ' mastery on ' + nameTag(id) + '?', () => {
        if (!wind(id)) return toast('Mastery unavailable')
        sound('upgrade')
        refresh()
        openPanel('mastery')
        if (P.queue.length) awards()
      })
    case 'toResult':
      if (!P.result) return
      return route(P.result?.rank ? 'rankResults' : P.result?.win ? 'results' : 'defeat', false)
    case 'previewBonus':
    case 'bonus':
      if (!P.result || P.result.presented) return
      if (P.result.claimed) return toast('Already claimed')
      return ask(
        P.result?.extra
          ? '+' +
              P.result.extra.bits +
              ' ' +
              nameTag(P.result.extra.id) +
              tr(' cards and ', ' kartı ve ') +
              fmt(P.result.extra.amount) +
              ' ' +
              resourceLabel(P.result.extra.k)
          : tr('Collect these extra prizes?', 'Ek ödülleri al?'),
        () => {
          if (optional()) {
            sound('open')
            if (!P.result.rank) return payFlight(true)
            refresh()
          }
        },
        true,
      )
    case 'continue':
      return payFlight()
    case 'next':
      return nextAward()
    case 'tin':
      if (P.tins[n] == null) return route('shopPacks')
      tin = P.tins[n]
      openTin(n)
      return openPanel('pack')
    case 'flip':
      return liftLid()
    case 'skipTin':
      return replaceTin('packReveal')
    case 'finishTin':
      if (P.reveal?.opening && P.lv[1] === 1 && P.bits[1] >= 5) P.upgradeGuide = true
      P.reveal = null
      save()
      closeAll()
      refresh()
      return awards()
    case 'double':
      return ask(
        'Double the cards once?',
        () => {
          doubleTin()
          sound('open')
          showModal()
        },
        true,
      )
    case 'infoTin':
      tin = n
      return openPanel('packInfo')
    case 'offer':
      offerIndex = n
      return openPanel('dealPopup')
    case 'buyTin': {
      let cost = tinCost(tin)
      return ask(tiers[tin] + ' • ' + cost + ' gems • ' + Math.max(0, P.Gem - cost) + ' left', () => {
        if (!buyTin(tin)) return lack('Collect more gems from the midway.')
        openTin(P.tins.length - 1)
        refresh()
        openPanel('pack')
      })
    }
    case 'gift':
      if (b === 'StoreGem' || b === 'FreeCoin') {
        if (!dailyGift(b)) return toast('Collected today')
        refresh()
        sound('open')
        return confetti(currency(giftValue(b)[0]))
      }
      return ask(
        'Collect ' + giftValue(b)[1] + ' ' + giftValue(b)[0] + '?',
        () => {
          if (!dailyGift(b)) return toast('Daily limit reached')
          sound('open')
          refresh()
          if (b === 'StoreBitPack') action('tin ' + (P.tins.length - 1))
          else confetti(b === 'DailyDeal' ? 33 : b === 'StoreCoin' ? 32 : 35)
        },
        true,
      )
    case 'deal': {
      let d = buildDeals()[n]
      if (d.used) return toast('Sold')
      return ask(
        d.n +
          ' ' +
          nameTag(d.id) +
          ' cards for ' +
          d.cost +
          ' coins • ' +
          Math.max(0, P.Coin - d.cost) +
          ' left',
        () => {
          if (buyDeal(n)) {
            refresh()
            sound('open')
          } else lack('Earn more coins in bouts.')
        },
      )
    }
    case 'refresh':
      if ((P.daily.refresh || 0) >= shopRules.m_DailyDealResetLimit) return toast('Already refreshed')
      P.daily.refresh = +(P.daily.refresh || 0) + 1
      P.deals = null
      return refresh()
    case 'money': {
      let x = D.rules[20 + n],
        k = x.Category === 2 ? 'Chip' : 'Coin',
        amount = x.IsArenaBasedReward
          ? x.RewardMultiplier * D.arenas[P.arena]['Coin Reward For Win']
          : x.Reward
      if (!x.GemCost) return toast('Purchases unavailable offline')
      return ask(amount + ' ' + k + ' for ' + x.GemCost + ' gems?', () =>
        spend('Gem', x.GemCost, () => {
          grant(k, amount)
          refresh()
        }),
      )
    }
    case 'yes': {
      let fn = pending
      pending = null
      back()
      return fn?.()
    }
    case 'book':
      book = (book + n + 4) % 4
      return showModal()
    case 'rank':
      return rankEntry()
    case 'recruit': {
      if (!teamOpts.includes(n)) return
      team.push(n)
      opp.push(rankDraftAI(opp, team))
      teamOpts = []
      page.innerHTML = deckView()
      page.querySelector('.deckDraft .grid').innerHTML = '<h3 style="grid-column:1/-1">Rival choosing…</h3>'
      const timing = D.timing[0],
        pause = timing.delayWhenWaitingForOpponent
      const wait = rand() < timing.chanceForWaitingForOpponent ? pause.x + rand() * (pause.y - pause.x) : 0
      const transition =
        team.length === D.clocks[129] ? timing.delayAfterDeckDrafting : timing.delayAfterDraftRounds
      setTimeout(
        () => {
          if (view !== 'deckDraft') return
          if (team.length === D.clocks[129]) {
            start(true, team, opp)
            route('battle', false)
          } else {
            rollTeam()
            page.innerHTML = deckView()
          }
        },
        1000 * (timing.delayAfterCardSelect + wait + transition),
      )
    }
  }
}
root.addEventListener('pointerdown', (e) => {
  wake()
  let a = e.target.closest('button')?.dataset.a
  if (a === 'eye') {
    inspect = true
    page.classList.add('inspect')
  }
  if (a && P.vibe) navigator.vibrate?.(8)
  eatClick = 0
  grab(e)
})
function release(e) {
  inspect = false
  page.classList.remove('inspect')
  unhold(e)
}
onpointerup = onpointercancel = release
root.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.equipment,.chestHit')) e.preventDefault()
})
root.addEventListener('click', (e) => {
  if (performance.now() < eatClick) return
  if (modal.querySelector('.skillTip:not([hidden])') && !e.target.closest('.skillTip')) {
    showSkill(false)
    if (!e.target.closest('[data-a^="sheet "], [data-a="closeSheet"]')) return
  }
  if (e.target.closest('[data-next]')) return nextPrize()
  let a = e.target.closest('button')?.dataset.a
  if (!a && e.target.classList.contains('shade')) return back()
  if (!a) return
  sound(a === 'yes' ? 'confirm' : 'tap')
  action(a)
})
root.oninput = (e) => {
  let k = e.target.dataset.key
  if (k) {
    P[k] = +e.target.value
    e.target.closest('label').querySelector('b').textContent = Math.round(100 * P[k]) + '%'
    if (k === 'audio') {
      const toggle = modal.querySelector('[data-a="sound"]')
      if (toggle) toggle.textContent = P.audio ? tr('Mute', 'Sessiz') : tr('Unmute', 'Sesi aç')
    }
    wake()
    save()
  }
}
onkeydown = (e) => {
  if (e.target.tagName === 'INPUT') return
  if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) castStyle.shortcut(e.key)
  if (e.key === 'Escape') back()
  if (playing && !stack.length && ['1', '2', '3'].includes(e.key)) action('pick ' + (+e.key - 1))
}
function renderPhase() {
  if (M.state === 'done') {
    return action('toResult')
  }
  page.classList.remove('firstDeal')
  page.innerHTML = hud()
  if (M.state === 'pick') {
    $('.dealing').classList.add('picking')
    $('.pos' + M.chosen).classList.add('chosen')
  }
}
function loop(now) {
  requestAnimationFrame(loop)
  castStyle.animate(now)
  frameCount++
  let delta = Math.min((now - last) / 1000, 0.1)
  last = now
  if (!playing || !M || instant) return
  if (paused && !frozen) {
    let left = Math.ceil(flow.maxPauseTimeSeconds - (now - pauseAt) / 1000)
    if ($('#paused')) $('#paused').textContent = 'Resuming in ' + left + 's'
    if (left <= 0) closeAll()
  }
  if (!paused && !frozen) {
    acc += delta
    while (acc >= dt && playing) {
      let old = M.state
      let wasShown = M.shown
      tick(M)
      if (!wasShown && M.shown && M.answer) {
        const c = M.answer,
          t = U[c.base],
          txt = ['+' + c.MinAmount, tr('Upgrade', 'Geliştir'), '×' + c.Multiplier, tr('Merge', 'Birleştir')][
            c.cardEffect
          ]
        page.insertAdjacentHTML(
          'beforeend',
          `<div class="rivalTag">${img(formArt(t, t.forms.indexOf(c.cardEffect === 2 ? c.parent : c.UnitType)), 31, true)}${txt}</div>`,
        )
      }
      acc -= dt
      if (M.state === 'versus' && M.age >= 2.2 && M.age < 2.2 + dt) tone('break')
      if (M.state === 'versus' && M.age >= 4.6 && M.age < 4.6 + dt) tone('score')
      if (M.state !== old) {
        if (stack.length) closeAll()
        renderPhase()
      }
      if (M.state !== 'fight') for (let u of M.troops) u.age += dt
    }
    if ($('.clock span')) {
      $('.clock span').style.width =
        (M.state === 'draft' ? (1 - M.timer / D.config[6].waitForSeconds) * 100 : 100) + '%'
      $('.clock').classList.toggle('warning', M.state === 'draft' && M.timer < D.config[6].warningFromSeconds)
    }
  }
  if (!paused && !frozen) stageTime += delta
  if (M.state === 'fight' && $('.score')) {
    let lead = [0, 0]
    for (let u of M.troops) if (!u.b.NotEndgameUnit) lead[u.side] += u.hp / u.top
    const split = lead[0] / Math.max(1, lead[0] + lead[1])
    $('.score').style.setProperty('--lead', 32 + 36 * split + '%')
  }
  paint(M, stageTime, paused || frozen ? 0 : delta)
}
async function boot() {
  let newGame = false
  try {
    newGame = !localStorage.getItem(key())
    restore()
    leagueDay()
    save()
  } catch {
    P = fresh()
    route('loading')
    openPanel('retry')
    return
  }
  route('loading', false)
  const curtain = $('.curtain')
  const windMs = newGame ? 6500 : 1450
  curtain.style.setProperty('--wind-time', windMs + 'ms')
  await Promise.all([
    document.fonts.ready,
    atlas.decode(),
    bursts.decode(),
    performers.ready,
    classicCast.ready,
    Promise.race([
      delay(windMs),
      new Promise((resolve) => curtain.addEventListener('pointerdown', resolve, { once: true })),
    ]),
  ])
  if (view !== 'loading' || frozen) return
  if (newGame) {
    start()
    route('battle', false)
    page.classList.add('firstDeal')
  } else if (P.result?.presented) endResult()
  else if (P.result) route(P.result.rank ? 'rankResults' : P.result.win ? 'results' : 'defeat', false)
  else {
    route('home')
    if (P.reveal) openPanel('packReveal')
    else awards()
  }
}
setInterval(() => {
  if (!P || instant || frozen) return
  const signature = [day(), cycle(), seasonId(P.season), seasonActive(P.season)].join('|')
  if (signature === P.calendar) return
  const changed = P.day !== day()
  daily()
  leagueDay()
  P.calendar = signature
  save()
  if (['passTrack', 'passEnd', 'rankCycle'].includes(stack.at(-1))) showModal()
  else if (
    !stack.length &&
    (view === 'league' || (changed && ['home', 'shop', 'deals', 'shopPacks'].includes(view)))
  )
    refresh()
}, 1000)
requestAnimationFrame(loop)
if (new URLSearchParams(location.search).has('sonarQA')) qaKey = 'qa.boot.'
boot()
if (new URLSearchParams(location.search).has('sonarQA')) installQA()
