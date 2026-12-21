const $ = (id) => document.getElementById(id),
  game = $('game'),
  over = $('over')
let base = $('base'),
  height = 800,
  mid = 0,
  foot = 0,
  tab = 'home',
  stage = 1,
  stack = [],
  stress = false,
  lock = false,
  serial = 0,
  callbacks = {},
  timer,
  selection = 5,
  storeJump = '',
  current = '',
  qaMode = location.search.includes('sonarQA=1')
const topPage = () => stack.at(-1)?.id
function size() {
  height = Math.max(740, Math.min(800, Math.round((innerHeight / innerWidth) * 360)))
  mid = (height - 800) / 2
  foot = mid * 2
  game.style.height = height + 'px'
  game.style.setProperty('--h', height + 'px')
  game.style.transform =
    'translate(-50%,-50%) scale(' + Math.min(innerHeight / height, innerWidth / 360) + ')'
}
function toast(s) {
  $('toast').textContent = s
  clearTimeout(timer)
  timer = setTimeout(() => ($('toast').textContent = ''), 1900)
}
const join = (list, fn) => list.map(fn).join(''),
  art = (k) => 'art/' + k + '.webp',
  img = (k, s = 40, style = '') =>
    '<img src="' + art(k) + '" width="' + s + '" height="' + s + '" style="' + style + '" alt="">'
function action(fn) {
  callbacks[++serial] = typeof fn == 'string' ? () => openPage(fn) : fn
  return ' data-act="' + serial + '"'
}
const key = (label, fn, cls = '', style = '', aria = '') =>
  '<button class="' +
  cls +
  '" style="' +
  style +
  '" ' +
  action(fn) +
  (aria ? ' aria-label="' + aria + '"' : '') +
  '>' +
  label +
  '</button>'
function pos(x, y, w, h, content, fn, cls = '', style = '', aria = '') {
  let css = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;' + style
  return fn
    ? key(content, fn, 'pos ' + cls, css, aria)
    : '<div class="pos ' + cls + '" style="' + css + '">' + content + '</div>'
}
const skin = (color) => '--art:url(' + art(color) + ');',
  btn = (s, f, c = 'green', width = 145) =>
    key(
      s,
      f,
      'btn',
      skin(c == 'muted' ? 'purple' : c) +
        (c == 'muted' ? 'filter:grayscale(.9) brightness(.78);' : '') +
        'width:' +
        width +
        'px',
    ),
  cta = (x, y, w, h, s, f, c = 'green', cls = '') => pos(x, y, w, h, s, f, 'btn ' + cls, skin(c))
const grid = (cols, s) => '<div class="grid" style="--cols:' + cols + '">' + s + '</div>',
  row = (...s) => '<div class="row">' + s.join('') + '</div>',
  box = (s) => '<div class="box">' + s + '</div>',
  line = (a, b = '') => '<div class="line"><div>' + a + '</div><div>' + b + '</div></div>',
  cap = (s) => '<span class="caption">' + s + '</span>',
  tile = (k, s, f, cls = '', sz = 56) => key(img(k, sz) + '<b>' + s + '</b>', f, 'tile ' + cls),
  meter = (v, max, txt) =>
    '<div class="meter"><i style="width:' +
    Math.min(100, (v / max) * 100) +
    '%"></i><span class="ink">' +
    txt +
    '</span></div>'
const starfield = () =>
  '<div id="stars">' +
  join(
    range(35),
    (i) =>
      '<span class="star" style="left:' +
      ((i % 5) * 86 + (i % 2) * 27 - 26) +
      'px;top:' +
      (Math.floor(i / 5) * 128 + (i % 3) * 23 - 16) +
      'px;rotate:' +
      i * 39 +
      'deg;font-size:' +
      (43 + (i % 4) * 9) +
      'px">★</span>',
  ) +
  '</div>'
function wallet() {
  return join(
    [
      [3, p.energy + '/30', 'energy'],
      [2, p.gems, 'gems'],
      [1, p.gold, 'exchange'],
    ],
    ([k, n, f], i) =>
      pos(
        58 + i * 119,
        51,
        106,
        40,
        '<span id="coin' +
          i +
          '" style="margin-right:24px;font-size:' +
          (stress || String(n).length > 7 ? 9 : 13) +
          'px">' +
          (stress ? '9,999,999,999' : n) +
          '</span>' +
          img('p' + k, 32),
        f,
        'wallet',
      ),
  )
}
const tabs = ['shop', 'heroes', 'home', 'shrine', 'locked']
function nav() {
  return (
    '<div class="nav">' +
    join(tabs, (k, i) =>
      key(
        img(i === 4 ? 'chain' : 'p' + [11, 10, 9, 12][i], 48) +
          (k === tab ? '<div>' + ['SHOP', 'HEROES', 'BATTLE', 'SHRINE', ''][i] + '</div>' : ''),
        () => switchTab(k),
        (tab == k ? 'on ' : '') +
          (clear() &&
          ((i == 0 && !p.daily.chest6) ||
            (i == 1 && roster.some((j) => canTrain(p.heroes[j]))) ||
            (i == 3 && p.sap >= costOf(raw.wall_upgrade[p.wall + 1])))
            ? 'dot '
            : '') +
          ((i == 0 && !clear()) || i == 4 ? 'dim' : ''),
        '',
        k,
      ),
    ) +
    '</div>'
  )
}
const clear = () => p.full || p.best[1] >= 100
function switchTab(k) {
  if (k == 'locked' || (k == 'shop' && !clear()))
    return denied(k == 'shop' ? 'Clear Stage 1 to open the shop' : 'This league is still locked')
  if (tab === k && !stack.length) return
  if (k === 'heroes') shelf = 'Heroes'
  if (k === 'shrine') {
    shrineTab = 'Jewel'
    skinFocus = 0
  }
  stack = []
  tab = k
  storeJump = ''
  sfx('tab')
  render()
}

// Move one continuous strip. Keep the painted outgoing DOM (including its
// scroll position) mounted, even on an early reversal or a cold image cache.
function renderTabs(old) {
  if (!tabs.includes(old) || !$('deck'))
    base.innerHTML = starfield() + '<div id="deck"></div><header></header><footer></footer>'
  const deck = $('deck')
  const header = base.querySelector('header')
  const hasPortrait = tab === 'heroes' || tab === 'shrine'
  function updateHeader(secondary) {
    header.classList.toggle('secondary', secondary)
    patchView(header, secondary ? playerHeader(tab === 'heroes') : wallet())
  }
  // Home carries the orange player plate below the wallet. Keep its wallet
  // pinned until the plate has left, so there is never a second profile.
  const deferPortrait = hasPortrait && !!deck.querySelector('.scene')
  updateHeader(hasPortrait && !deferPortrait)
  patchView(base.querySelector('footer'), nav())
  const html = tab === 'home' ? lobby() : surface(tab)
  let page = deck.querySelector('[data-tab="' + tab + '"]')
  if (page) {
    const template = document.createElement('template')
    template.innerHTML = html
    patchView(page, template.content.firstElementChild.innerHTML)
    if (tab === old) return
  } else {
    const first = deck.firstElementChild
    const forward = tabs.indexOf(tab) > tabs.indexOf(old)
    const edge = forward ? deck.lastElementChild : first
    deck.insertAdjacentHTML(forward ? 'beforeend' : 'afterbegin', html)
    page = forward ? deck.lastElementChild : deck.firstElementChild
    page.dataset.tab = tab
    page.style.translate = (edge ? parseFloat(edge.style.translate) + (forward ? 360 : -360) : 0) + 'px'
    if (!first) return
  }
  for (const layer of deck.children) layer.inert = layer !== page
  const token = ++slideSerial
  const from = parseFloat(getComputedStyle(deck).translate) || 0
  deck.style.translate = from + 'px'
  for (const animation of deck.getAnimations()) animation.cancel()
  const to = -parseFloat(page.style.translate)
  const settle = () => {
    if (token !== slideSerial || !page.isConnected) return
    for (const layer of [...deck.children]) if (layer !== page) layer.remove()
    deck.style.translate = page.style.translate = '0px'
    if (deferPortrait) {
      updateHeader(true)
      header.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 105 })
    }
  }
  if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return settle()
  const decoded = [...page.querySelectorAll('img')].map((im) => im.decode().catch(() => {}))
  if (tab === 'shrine') {
    const forest = new Image()
    forest.src = art('path2')
    decoded.push(forest.decode().catch(() => {}))
  }
  Promise.all(decoded).then(() => {
    if (token !== slideSerial || !page.isConnected) return
    const motion = deck.animate([{ translate: from + 'px' }, { translate: to + 'px' }], {
      duration: 320,
      easing: 'cubic-bezier(.23,.74,.3,1)',
      fill: 'both',
    })
    motion.onfinish = () => {
      settle()
      motion.cancel()
    }
  })
}
let slideSerial = 0
function denied(msg = 'Locked') {
  sfx('error')
  toast(msg)
}
function chooseStage(n) {
  if (n < 1 || n > 510) return
  stage = n
  sfx('tab')
  render()
  let a = $('island')
  a.animate([{ scale: 1 }, { scale: 0.64, offset: 0.32 }, { scale: 1.07, offset: 0.77 }, { scale: 1 }], {
    duration: 520,
  })
}
function lobby() {
  let ready = stage <= 2 && (stage == 1 || clear()),
    score = p.best[stage] || 0
  let s =
    join(range(6), (i) =>
      pos(
        180 + Math.cos(i) * 103,
        317 + mid + Math.sin(i) * 85,
        9,
        9,
        '✦',
        null,
        'twinkle',
        'animation-delay:-' + i * 0.4 + 's;pointer-events:none',
      ),
    ) +
    pos(
      97,
      116,
      174,
      68,
      img('h' + p.avatar, 54, p.frame == 2 ? 'border-radius:40%;outline:3px solid #f3c4ff' : '') +
        '<div style="width:114px"><div class="playerName">' +
        p.name +
        '</div>' +
        cap('Lv. ' + Math.floor(p.xp / 10) + '　' + (p.xp % 10) + '/10') +
        '</div>',
      'profile',
      'profile ink',
    ) +
    pos(
      274,
      116,
      168,
      68,
      '<div>GROVE PASS<br>' +
        cap('Locked') +
        '</div><div class="binding">' +
        img('chain', 54) +
        '</div>',
      'pass',
      'pass ink',
    ) +
    pos(
      179,
      334 + mid * 1.26,
      255,
      245,
      '<div id="island" class="rise">' +
        img(
          stage === 1 ? 'island' : stage === 2 ? 'moon' : 'snow',
          224,
          'filter:drop-shadow(0 8px 4px #35235a66) ' + (ready ? '' : 'brightness(.19) saturate(.5)'),
        ) +
        '</div>',
      'preview',
      '',
      '',
      'Course preview',
    ) +
    pos(
      324,
      191,
      44,
      44,
      img('p16', 31),
      'more',
      'round ' + (clear() && !p.mail ? 'dot' : ''),
      '',
      'More',
    ) +
    pos(
      35,
      199,
      56,
      58,
      '<div>' + img('p4', 38) + cap(clear() ? 'Events' : 'Cup') + '</div>',
      clear() ? 'events' : 'rank',
      clear() && !p.daily.meals.length ? 'dot' : '',
    ) +
    pos(35, 270 + mid * 0.52, 52, 55, '<div>' + img('p14', 34) + cap('Guest') + '</div>', 'bind') +
    pos(312, 412 + mid, 43, 43, 'ⓘ', 'preview', 'round ink') +
    pos(
      180,
      469 + mid * 1.49,
      306,
      37,
      '<i style="width:' +
        score +
        '%"></i><span style="position:relative;color:#ffeb8c;font-size:17px">' +
        (score == 100 ? 'Perfect Clear' : score + '%') +
        '</span>',
      'rank',
      'rail',
    ) +
    pos(44, 469 + mid * 1.49, 42, 42, img('p4', 36), 'rank') +
    pos(
      180,
      505 + mid * 1.49,
      266,
      31,
      'Stage ' +
        stage +
        ' · ' +
        (stage == 1 ? 'Pine Hollow' : stage == 2 ? 'Briar Bend' : 'Chapter ' + Math.ceil(stage / 10)),
      () => openPage('picker'),
      'ink',
      'background:#aa77d8;border:2px solid #6e439d;border-radius:0 0 9px 9px;font-size:16px',
    ) +
    pos(318, 505 + mid * 1.49, 45, 42, '❯', () => chooseStage(stage + 1), 'ink', 'font-size:23px') +
    (stage > 1
      ? pos(42, 505 + mid * 1.49, 45, 42, '❮', () => chooseStage(stage - 1), 'ink', 'font-size:23px')
      : '') +
    pos(180, 561 + mid * 1.59, 181, 53, '', null, 'rail', 'background:#74479c88') +
    join([40, 67, 100], (n, i) => {
      let got = p.claimed[stage + '-' + i]
      return pos(
        122 + i * 58,
        561 + mid * 1.59,
        49,
        49,
        got ? '✓' : img('p' + (5 + i), 40),
        () => openPage('milestone', i),
        'round ink ' + (!got && score >= n ? 'dot' : ''),
        'background:#bb83d7;border:2px solid #67378e;font-size:25px',
        'Milestone ' + n + '%',
      )
    }) +
    cta(
      180,
      630 + foot * 0.91,
      181,
      61,
      '<div>' + (ready ? 'BATTLE' : 'LOCKED') + cap(ready ? img('p3', 14) + ' 6' : 'Archive') + '</div>',
      enter,
      'orange',
      'cta ' + (ready && p.energy >= 6 ? '' : 'dim'),
    ) +
    pos(
      180,
      680 + foot,
      222,
      20,
      p.full ? 'FULL POWER  •  Return to campaign' : '✦　Tournament chat　✦',
      p.full ? toggleMode : 'chat',
      'pill',
    )
  if (clear())
    s +=
      pos(35, 339 + mid * 0.52, 55, 53, '<div>' + img('p8', 38) + cap('Gift') + '</div>', 'gift') +
      pos(
        44,
        630 + foot * 0.91,
        68,
        53,
        '<div>' + img('s14', 34) + cap('Blitz • 6') + '</div>',
        'blitz',
      ) +
      pos(
        314,
        630 + foot * 0.91,
        77,
        53,
        '<div>' + img('p11', 36) + cap('Territory') + '</div>',
        'territory',
      )
  return '<div class="scene">' + s + '</div>'
}
function enter() {
  if (stage > 2) return denied('Archive • Wave data unavailable')
  if (stage === 2 && !clear()) return openPage('locked')
  if (p.run) return openPage('resume')
  if (!start(stage)) return openPage('energy')
  // The pressed plate flashes once as the lobby gives way to the arena.
  const launch = base.querySelector('.scene .cta')
  if (launch && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const echo = launch.cloneNode(false)
    echo.removeAttribute('data-act')
    echo.inert = true
    echo.style.zIndex = 4
    echo.style.pointerEvents = 'none'
    game.append(echo)
    echo.animate(
      [
        { scale: 0.94, filter: 'brightness(5) saturate(0)' },
        { scale: 1.02, filter: 'brightness(5) saturate(0)', opacity: 1, offset: 0.35 },
        { scale: 1.08, opacity: 0 },
      ],
      { duration: 175 },
    ).onfinish = () => echo.remove()
  }
  stack = []
  tab = 'battle'
  sfx('deal')
  render()
  base.classList.add('entering')
  const load = document.createElement('div')
  load.className = 'arrival'
  load.innerHTML = img('p16', 42)
  base.append(load)
  setTimeout(() => {
    load.remove()
    base.classList.remove('entering')
  }, 720)
}
function openPage(id, arg) {
  if (lock) return
  if (id == 'locked') return denied('Clear the earlier courses to unlock')
  if (topPage() === id) return replace(id, arg)
  stack.push({ id, arg, anchor })
  if (!['reward', 'mailReward', 'wallReveal', 'unpack'].includes(id)) sfx('page')
  modal(id, arg)
}
function modal(id, arg, index = stack.length - 1) {
  let [name, body, style = '', cls = ''] = pageContent(id, arg)
  let html =
    cls == 'bare'
      ? body
      : '<div class="panel ' +
        cls +
        '" style="' +
        style +
        '"><h2>' +
        name +
        '</h2>' +
        key('×', back, 'close ink', '', 'Close') +
        '<div class="body">' +
        body +
        '</div></div>'
  let layer = over.children[index]
  if (!layer || layer.dataset.page !== id) {
    while (over.children.length > index) over.lastElementChild.remove()
    layer = document.createElement('section')
    layer.className = 'veil'
    layer.dataset.page = id
    over.append(layer)
    layer.innerHTML = html
  } else patchView(layer, html)
  const anchor = stack[index].anchor
  if (id === 'socket') {
    const tip = layer.firstElementChild
    const box = game.getBoundingClientRect()
    const scale = box.width / 360
    const point = anchor ? ((anchor.left + anchor.right) / 2 - box.left) / scale : 55
    const edge = anchor ? (anchor.bottom - box.top) / scale : 529
    const left = clamp(point - 56, 25, 65)
    tip.style.left = left + 'px'
    tip.style.top = clamp(edge + 6, 230, height - 154) + 'px'
    tip.style.setProperty('--notch', clamp(point - left, 18, 252) + 'px')
  }
  if (['skillTip', 'passive', 'blessingTip', 'definition'].includes(id)) {
    let panel = layer.firstElementChild,
      box = game.getBoundingClientRect(),
      scale = box.width / 360
    let x = anchor ? ((anchor.left + anchor.right) / 2 - box.left) / scale : 180
    let y = anchor ? (anchor.top - box.top) / scale : height * 0.5
    let above = y > panel.offsetHeight + 20
    panel.classList.add('bubble', above ? 'above' : 'below')
    panel.style.setProperty('--tip', Math.max(24, Math.min(292, x - 22)) + 'px')
    panel.style.margin = '0'
    panel.style.top =
      Math.max(
        14,
        Math.min(
          height - panel.offsetHeight - 12,
          above ? y - panel.offsetHeight - 9 : y + (anchor?.height || 30) / scale + 10,
        ),
      ) + 'px'
  }
}
function back() {
  if (!stack.length) return
  sfx('back')
  let old = stack.pop(),
    layer = over.lastElementChild
  if (layer) {
    const opacity = getComputedStyle(layer).opacity
    layer.remove()
    layer.inert = true
    layer.style.pointerEvents = 'none'
    layer.style.zIndex = 6
    game.append(layer)
    // Reparenting recreates CSS animations. Settle them before fading out.
    for (const animation of layer.getAnimations({ subtree: true })) {
      if (Number.isFinite(animation.effect.getComputedTiming().endTime)) animation.finish()
    }
    const summary = layer.querySelector('.jewelReadout')
    if (summary) summary.animate([{ scale: 1 }, { scale: 0.87 }], { duration: 180 })
    layer.animate([{ opacity }, { opacity: 0 }], { duration: summary ? 180 : 120 }).onfinish = () =>
      layer.remove()
  }
  if (old.id == 'unpack' || old.id == 'marketLoot') refresh()
  if (old.id == 'resume') {
    tab = 'home'
    render()
  }
  if (old.id == 'notice' && !p.notice) {
    p.notice = true
    save()
  }
  if (old.id == 'profilePrompt') {
    tab = 'title'
    render()
    setTimeout(() => {
      if (tab != 'title') return
      tab = 'home'
      render()
      openPage('notice')
    }, 2900)
  }
}
function replace(id, arg) {
  if (topPage() === id) {
    Object.assign(stack.at(-1), { arg, anchor })
    return refresh()
  }
  back()
  openPage(id, arg)
}
// Preserve node identity across state edits. This keeps native scroll positions,
// active controls, playing CSS animations and the existing canvas backing store.
function patchView(root, html) {
  const template = document.createElement('template')
  template.innerHTML = html
  function reconcile(parent, source) {
    const nodes = Array.from(source.childNodes)
    for (let i = 0; i < nodes.length; ++i) {
      const next = nodes[i],
        current = parent.childNodes[i]
      if (!current) parent.append(next)
      else if (
        current.nodeName !== next.nodeName ||
        current.id !== next.id ||
        current.dataset?.view !== next.dataset?.view
      )
        current.replaceWith(next)
      else if (next.nodeType === 3) {
        if (current.data !== next.data) current.data = next.data
      } else if (next.nodeType === 1) {
        const expanded = current.classList.contains('languages') && !current.hidden
        for (const attr of current.getAttributeNames()) {
          if (!next.hasAttribute(attr)) current.removeAttribute(attr)
        }
        for (const attr of next.attributes) {
          if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value)
        }
        if (expanded) current.hidden = false
        reconcile(current, next)
      }
    }
    while (parent.childNodes.length > nodes.length) parent.lastChild.remove()
  }
  reconcile(root, template.content)
}
function refresh() {
  render()
}
let mountedTab, mountedRun, mountedHand, mountedEnd
function render() {
  game.classList.toggle('recorded', !!p.recorded)
  callbacks = {}
  const fighting = tab === 'battle'
  const same = tab === mountedTab && (!fighting || (r === mountedRun && r.done === mountedEnd))
  if (same && fighting && r.hand !== mountedHand) base.querySelector('.hand')?.remove()
  const old = mountedTab
  mountedTab = tab
  mountedRun = r
  mountedHand = r?.hand
  mountedEnd = r?.done
  if (tabs.includes(tab)) renderTabs(old)
  else {
    const html = fighting
      ? r.done
        ? results()
        : battle()
      : '<div style="position:absolute;inset:0;background:url(art/keyart.webp) center/100% 100%"></div>' +
        pos(180, height - 49, 300, 52, '<h2>Entering the grove…</h2>', null, 'rise')
    if (same) patchView(base, html)
    else base.innerHTML = html
  }
  while (over.children.length > stack.length) over.lastElementChild.remove()
  stack.forEach((o, index) => modal(o.id, o.arg, index))
  if (fighting) paint()
  syncMix()
}
function finishView() {
  const sheet = base.querySelector('.win')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Preserve the painted canvas, veil and running animation timelines in place.
  // Reparenting just .win replays its CSS entrance for a frame over the lobby.
  if (sheet && !reduced) {
    const outgoing = base
    outgoing.inert = true
    outgoing.removeAttribute('id')
    outgoing.className = 'outgoing'
    base = document.createElement('div')
    base.id = 'base'
    outgoing.before(base)
    outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 455,
      easing: 'ease-in-out',
      fill: 'both',
    }).onfinish = () => outgoing.remove()
  }
  let gain = r.gold,
    replay = r.replay
  if (!replay) {
    p.run = null
    save()
  }
  stage = r.stage
  r = null
  fx = []
  stack = []
  tab = 'home'
  render()
  if (replay) return openPage('history')
  if (gain && !reduced) {
    const counter = $('coin2')
    const target = counter.parentElement.querySelector('img').getBoundingClientRect()
    const box = game.getBoundingClientRect()
    const dx = ((target.x + target.width / 2 - box.x) * 360) / box.width - 180
    const dy = ((target.y + target.height / 2 - box.y) * height) / box.height - (559 + mid)
    const gold = p.gold
    if (!stress) counter.textContent = gold - gain
    for (let j = 0; j < 12; j++) {
      const a = document.createElement('img')
      a.src = art('p1')
      a.style =
        'position:absolute;left:167px;top:' + (546 + mid) + 'px;width:26px;pointer-events:none;z-index:4'
      game.append(a)
      a.animate(
        [
          { opacity: 0, transform: 'scale(.4)' },
          {
            opacity: 1,
            offset: 0.25,
            transform: 'translate(' + Math.sin(j * 2) * 75 + 'px,' + ((j % 4) * 25 - 40) + 'px)',
          },
          { opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.73)' },
        ],
        { duration: 650, delay: 320 + j * 39, fill: 'both', easing: 'ease-in' },
      ).onfinish = () => {
        a.remove()
        if (!counter.isConnected || p.gold !== gold || stress) return
        sfx('coin')
        counter.textContent = gold - gain + Math.round(((j + 1) * gain) / 12)
        if (j === 11)
          counter.parentElement.animate([{ scale: 1 }, { scale: 1.11 }, { scale: 1 }], { duration: 180 })
      }
    }
    sfx('loot')
  }
}
function inspect(k) {
  openPage(k >= 846 && k <= 887 ? 'blessingTip' : 'skillTip', k)
}
function ticket(c, j) {
  let a = H(c.i),
    rec = r.kind == 'recruit',
    k = c.k,
    tag = rec
      ? a.tags.split(', ')
      : [c.i ? a.name : 'Heartseed', ['Root', 'Branch', 'Master', 'Talent'][c.tier]]
  let crown = rec
    ? 'Lv. ' + (r.setup.book.find((a) => a.id === c.i)?.lv ?? p.heroes[c.i].lv)
    : img(c.i ? 'h' + c.i : 'tree' + p.skin, 34)
  return (
    '<div class="ticket tier' +
    c.tier +
    (rec ? ' recruit' : ' magic') +
    '" role="button" tabindex="0" data-hold="' +
    k +
    '" ' +
    action(() => commit(j)) +
    ' style="animation-delay:' +
    j * 76 +
    'ms;--tier:' +
    ['#95d985', '#78c7ff', '#c88afa', '#ffcb41'][c.tier] +
    '"><div class="tear"><div class="face">' +
    pos(
      54,
      67,
      82,
      83,
      img(rec ? 'h' + c.i : skillIcon(k), rec ? 87 : 75, 'filter:drop-shadow(0 4px 1px #9c563d66)'),
      null,
      'rise',
    ) +
    '</div></div>' +
    pos(23, 17, 42, 32, crown, null, 'caption') +
    key('i', () => openPage(c.i ? 'drawer' : 'blessingTip', c.i || k), 'info', '', 'Inspect') +
    '<strong style="font-size:' +
    (title(k).length > 12 && !rec ? 11 : 14) +
    'px">' +
    (rec ? a.name : title(k)) +
    '</strong>' +
    key(
      '<span class="chip">' +
        (rec ? title(k) : tag[0]) +
        '</span><span class="chip">' +
        (rec ? tag[0] || 'Grove' : c.i ? 'Skill' : 'Blessing') +
        '</span><span class="chip">' +
        (tag[1] || 'Hero') +
        '</span>',
      () => inspect(k),
      'seal',
    ) +
    '</div>'
  )
}
function battle() {
  let s = battlefield()
  if (r.hand) {
    let all = r.all && r.kind != 'recruit',
      single = r.kind == 'single'
    s +=
      '<div class="hand">' +
      (r.w && !single ? '<div class="charged"></div>' : '') +
      pos(
        180,
        264 + mid,
        345,
        50,
        '<h1>' +
          {
            recruit: 'Draft a hero',
            skill: 'Choose a skill',
            blessing: 'Shrine blessing',
            single: 'Forest treasure',
          }[r.kind] +
          '</h1>',
      ) +
      pos(180, 430 + mid, 347, 230, join(r.hand, ticket), null, '', 'gap:6px;pointer-events:auto')
    if (!single) {
      if (r.refresh)
        s += cta(
          all ? 105 : 180,
          587 + mid,
          133,
          48,
          '▶ Refresh · ' + r.refresh,
          () => video('refresh'),
          'blue',
        )
      if (all)
        s += cta(r.refresh ? 255 : 180, 587 + mid, 133, 48, '▶ All · 1', () => video('all'), 'green')
    }
    s += '</div>'
  } else if (r.t - r.start < 100)
    s += pos(
      180,
      height * 0.603,
      176,
      34,
      '<h2>' + r.banner + '</h2>',
      null,
      'waveCall' + (r.banner === 'Boss wave' ? ' warning' : ''),
    )
  return s
}
function fragments(x, y) {
  for (let j = 0; j < 16; j++) {
    let bit = document.createElement('i'),
      angle = j * 2.4
    bit.className = 'fragment'
    bit.style.left = x + Math.cos(angle) * 39 + 'px'
    bit.style.top = y + Math.sin(angle) * 81 + 'px'
    base.append(bit)
    bit.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.15 },
        {
          transform:
            'translate(' +
            Math.cos(angle) * 83 +
            'px,' +
            (Math.sin(angle) * 64 + 36) +
            'px) rotate(' +
            angle +
            'rad)',
          opacity: 0,
        },
      ],
      { delay: 180 + j * 5, duration: 370, fill: 'both' },
    ).onfinish = () => bit.remove()
  }
}
function commit(index, all = false) {
  if (lock || !r.hand || r.replay) return
  lock = true
  sfx(r.kind === 'recruit' ? 'recruit' : 'pick')
  document.querySelectorAll('.ticket').forEach((a, i) => {
    a.style.animationDelay = '0s'
    let selected = all || i == index
    a.classList.add(selected ? 'chosen' : 'discard')
    if (selected) {
      let c = r.hand[i],
        n = r.kind == 'recruit' ? r.party.length : r.party.findIndex((o) => o.id == c.i)
      let x = 180 + 114 * (i - (r.hand.length - 1) / 2),
        y = 430 + mid
      let el = document.createElement('img')
      el.className = 'sealFlight'
      el.src = art(r.kind === 'recruit' ? 'h' + c.i : skillIcon(c.k))
      fragments(x, y)
      el.style.left = x - 25 + 'px'
      el.style.top = y - 25 + 'px'
      base.append(el)
      el.animate(
        [
          { transform: 'scale(.4)', opacity: 0 },
          { transform: 'translateY(-45px) scale(1.23)', opacity: 1, offset: 0.46 },
          {
            transform:
              'translate(' +
              ((n < 0 ? 342 - r.bless.length * 32 : 52 + n * 86) - x) +
              'px,' +
              ((n < 0 ? height - 162 : height - 79) - y) +
              'px) scale(.75)',
            opacity: 0,
          },
        ],
        { duration: 685, easing: 'ease-in' },
      )
    }
  })
  setTimeout(() => {
    input(all ? 'all' : 'pick', index)
    save()
    render()
    lock = false
  }, 695)
}
