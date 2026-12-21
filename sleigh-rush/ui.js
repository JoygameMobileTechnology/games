const $ = (s) => document.getElementById(s),
  app = $('app'),
  hud = $('hud'),
  modalEl = $('modal'),
  pages = $('pages'),
  play = $('play'),
  effects = $('effects')
let P = read(),
  B,
  page = '',
  modal = '',
  guide = '',
  intro = 0,
  tool = -1,
  stress = false,
  backPage = '',
  stack = [],
  offer = 'starter_pack',
  info = '',
  preview = {},
  editTab = 0,
  saveId = saveKey
let elapsed = 0,
  ending = 0,
  job = null,
  freeze = false,
  skip = false,
  autoglove = 0,
  guideClock = 0,
  toastTimer,
  lastHud = '',
  result = 0,
  noticeTime = 0
const save = () => persist(P, saveId),
  seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  px = (n) => n + 'px'
const pos = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px;`
const box = (x, y, w, h, v = '', cl = '', css = '') =>
  `<div class="pos ${cl}" style="${pos(x, y, w, h)}${css}">${v}</div>`
const pic = (i, w, h = w, cl = '') =>
  `<img draggable="false" class="${cl}" src="assets/${i}.webp" width="${w}" height="${h}" alt="">`
const art = (i, x, y, w, h = w, cl = '', css = '') => box(x, y, w, h, pic(i, w, h, cl), '', css)
const btn = (id, x, y, w, h, v, cl = 'btn', css = '') =>
  `<button type=button data-do="${id}" aria-label="${id}" class="pos ${cl}" style="${pos(x, y, w, h)}${css}">${v}</button>`
const close = (x, y) => btn('close', x, y, 33, 33, '✖', 'btn close'),
  cover = (v, cl = '', css = '') => `<div class="cover ${cl}" style="${css}">${v}</div>`
const txt = (s, x, y, size, w = 290, cl = 'ink', h = size * 1.16) =>
  box(x, y, w, h, s, cl, 'font-size:' + size + 'px')
function toast(s) {
  $('notice').textContent = localLabel(s)
  $('notice').style.opacity = 1
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('notice').style.opacity = 0), 1550)
}
function fitLabels() {
  localize(app)
  for (let o of app.querySelectorAll('.title,.stat,.plaque,.btn,.ribbon,.hint,.goldType,.tab,.fit')) {
    let n = parseFloat(getComputedStyle(o).fontSize)
    while (n > 8 && (o.scrollWidth > o.clientWidth + 1 || o.scrollHeight > o.clientHeight + 2))
      o.style.fontSize = --n + 'px'
  }
}
function resize() {
  view = Math.min(innerWidth / 320, innerHeight / 575)
  H = Math.min(770, innerHeight / view)
  app.style.height = px(H)
  app.style.transform = `scale(${view}) translate(-50%,-50%)`
  gl.setPixelRatio(clamp(devicePixelRatio * view, 1.5, 3))
  gl.setSize(320, H, false)
  cam.bottom = -H
  cam.updateProjectionMatrix()
  if (B) {
    drawHud()
    drawBoard(B, intro, 0)
    updateLabels()
    if (guide) lesson(guide)
  }
  if (page) renderPage()
  if (modal) sheet()
}
function wallet(x, y, light = false, num = P.gold) {
  const amount = stress ? '9,999,999,999' : String(num)
  const wide = amount.length > 7
  // Include the projecting coin and its plus in the real hit target.
  const w = light ? (wide ? 108 : 86) : wide ? 100 : 92
  const center = light ? (wide ? 119 : x - 7) : x < 160 ? 5 + w / 2 : 313 - w / 2
  return btn(
    'gold',
    center,
    y + 2,
    w,
    40,
    box(w / 2 + 7, 18, w - 14, light ? 23 : 29, '', light ? 'stat' : 'plaque') +
      art(5, 15, 18, light ? 27 : 30) +
      box(25, 31, 14, 14, '+', 'badge green') +
      box(
        (w + 26) / 2,
        18,
        w - 30,
        21,
        amount,
        'fit ' + (light ? '' : 'ink'),
        'white-space:nowrap;font-size:' + (wide ? 12 : 16) + 'px;letter-spacing:-.25px',
      ),
    'wallet',
  )
}
const unlocks = [3, 6, 9],
  prices = ECON['boosters-play'].map((o) => o.price),
  names = ['Add Slot', 'Glove', 'Magnet']
function booster(i) {
  let locked = B.n < unlocks[i],
    spent = i === 0 && B.num === 6
  return btn(
    'boost' + i,
    85 + i * 75,
    H - 31,
    50,
    55,
    box(
      25,
      23,
      43,
      43,
      pic(locked ? 10 : 11 + i, locked ? 21 : 34),
      locked ? 'lock' : spent ? 'booster spent' : 'booster',
    ) +
      (locked
        ? box(25, 46, 32, 15, 'Lv.' + unlocks[i], 'badge grey')
        : guide === 'boostGuide' && tool === i
          ? box(25, 43, 49, 17, 'Free', 'badge free')
          : P.stock[i]
            ? box(39, 39, 20, 20, P.stock[i], 'badge')
            : box(25, 44, 44, 16, pic(5, 13) + prices[i], 'badge grey')),
    'toolTarget',
  )
}
function drawHud() {
  $('holes').innerHTML = seq(B.num, (i) => box(seat(B, i), H - 218, 44, 44, '', 'hole'))
  hud.classList.toggle('raised', guide === 'selectGlove')
  hud.inert = !!B.departed
  if (B.departed) {
    hud.innerHTML = ''
    return
  }
  hud.innerHTML =
    cover(
      box(44, 56, 77, 29, 'Level ' + B.n, 'plaque', B.n === 10 ? 'background:#a0265a' : '') +
        wallet(275, 56) +
        btn('pause', 21, 96, 27, 27, pic(9, 21), 'gear') +
        btn('speed', 283, 96, 54, 26, '<span class="arrows">▶▶</span> 2x', 'speed' + (P.fast ? ' fast' : '')),
      'upper',
    ) + cover('<div class="tray"></div>' + seq(3, booster), 'lower')
  fitLabels()
  syncDeparture()
}
function depart() {
  hud.inert = true
  for (let el of hud.querySelectorAll('.upper>*,.lower')) {
    let dx = parseInt(el.style.left) < 160 ? -108 : 108
    el.style.pointerEvents = 'none'
    el.animate(
      [{ translate: '0 0' }, { translate: el.classList.contains('lower') ? '0 88px' : dx + 'px 0' }],
      {
        duration: 350,
        fill: 'forwards',
        delay: 100,
      },
    )
  }
}
const labelMap = new Map()
function updateLabels() {
  for (let [o, l] of labelMap)
    if (!coords.has(o) || !o.count) {
      l.remove()
      labelMap.delete(o)
    }
  for (let [o, p] of coords) {
    if (!o.count) continue
    let l = labelMap.get(o)
    if (!l) {
      l = document.createElement('div')
      $('labels').append(l)
      labelMap.set(o, l)
    }
    let cl =
      'count' +
      (o.slot < 0 && o.row && !B.group(o, gloveMix > 0.5).length ? ' back' : '') +
      (o.ice ? ' ice' : '')
    if (l.className !== cl) l.className = cl
    if (o.ice) l.style.setProperty('--crack', clamp(0.15 + 1 - o.ice / o.initialIce))
    let val = String(o.ice || (o.hidden || (o.flip != null && B.time - o.flip < 0.1) ? '?' : o.count))
    if (l.textContent !== val) {
      if (l.textContent && o.slot >= 0 && !o.ice)
        l.animate([{ fontSize: '21.5px' }, { fontSize: '19.5px' }], { duration: 88 })
      if (l.textContent && o.ice)
        l.animate(
          [
            { scale: 1.12, filter: 'brightness(1.7)' },
            { scale: 1, filter: 'brightness(1)' },
          ],
          { duration: 185 },
        )
      l.textContent = val
    }
    l.style.zIndex = o.glove && B.time < o.ready ? 1 : 0
    l.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s / 21.3})`
  }
  for (let i = 0; i < B.num; i++) {
    let a = $('holes').children[i]
    if (!a) continue
    a.style.left = px(seat(B, i))
    a.style.top = px(dock)
    a.style.scale = (1 - 0.14 * gloveMix) * (i === 5 ? smooth((B.time - B.expand) / 0.16) : 1)
  }
}
function promptLine(s, y) {
  return (
    box(172, y, 234, 66, box(135, 29, 184, 53, s, 'fit', 'font-size:16px'), 'hint') +
    box(55, y, 83, 83, pic('santa', 86), 'blue', 'border-radius:50%;overflow:hidden')
  )
}
let lessons = {
  1: 'firstTap',
  2: 'swipe',
  3: 'unlock',
  4: 'speed',
  6: 'glove',
  7: 'pairIntro',
  9: 'magnet',
  12: 'hiddenIntro',
  18: 'iceIntro',
}
function lesson(id) {
  guide = id
  guideClock = 0
  hud.classList.toggle('raised', id === 'selectGlove')
  let artHtml = '',
    mask = '#000a',
    tip = '',
    y = H * 0.5
  if (!id) {
    modalEl.innerHTML = ''
    return
  }
  let hand = (x, y, cl = 'hand') => art(14, x + 6, y, 39, 47, cl, 'rotate:-23deg')
  if (id === 'firstTap') {
    mask = `radial-gradient(ellipse 40px 36px at 133px ${H - 159}px,transparent 67%,#0009 100%)`
    artHtml = promptLine('<span><b>Tap a spool</b> to wrap gifts for Santa!</span>', y) + hand(141, H - 143)
  } else if (id === 'swipe') {
    mask = `linear-gradient(#000b 10%,transparent 13% 67%,#000b 71%)`
    artHtml =
      promptLine('<span><b>Swipe</b> vertically to turn the model and reach every side!</span>', H - 281) +
      hand(257, H - 357, 'swipe')
  } else if (id === 'speed' || id === 'boostGuide') {
    let speed = id === 'speed',
      x = speed ? 283 : 85 + tool * 75,
      dy = speed ? 96 : H - 35
    mask = `radial-gradient(circle 48px at ${x}px ${dy}px,transparent 58%,#000a)`
    if (!speed) drawHud()
    artHtml = speed
      ? promptLine('<span>Use <b>Speed Up</b> to wrap gifts faster!</span>', y) + hand(x + 9, dy + 13)
      : hand(x + 35, dy - 1)
  } else if (id === 'selectGlove' || id === 'selectColor') {
    mask = 'transparent'
    let g = id === 'selectGlove'
    artHtml =
      g && autoglove > 0
        ? ''
        : box(160, H - (g ? 324 : 228), 211, 35, g ? 'Choose a spool' : 'Tap a color to collect', 'plaque') +
          btn('cancelTool', 286, H - (g ? 324 : 228), 34, 34, '✖', 'btn close')
  } else {
    let i = ['unlock', 'glove', 'magnet', 'pairIntro', 'hiddenIntro', 'iceIntro'].indexOf(id)
    mask = '#000e'
    tip = [
      'Add an extra slot!',
      'Pick any spool and send it to the slots!',
      'Collect all cubes of one color!',
      'These spools stick and move together!',
      'Hidden spools reveal their color at the front.',
      'Send spools to break the ice!',
    ][i]
    const demo = (x, image, count) =>
      art(image, x, 63, 81, 83, 'demo') + txt(count, x, 66, 32, 73, 'ink demoNumber')
    let figure =
      i < 3
        ? pic(11 + i, 111, 111, 'float')
        : i === 3
          ? box(83, 63, 94, 9, '', 'badge') + demo(41, 'paired', 10) + demo(125, 'paired', 10)
          : i === 4
            ? demo(83, 'hidden', '?')
            : demo(83, 'frozen', 12)
    artHtml =
      box(160, y - 34, 237, 227, '', 'rays lessonRays') +
      txt([...names, 'Linked Spools', 'Hidden Spool', 'Icy Spool'][i], 160, y - 183, 42, 307, 'goldType') +
      txt('New ' + (i < 3 ? 'booster' : 'mechanic') + ' unlocked', 160, y - 126, 24, 302, 'ink caption') +
      box(160, y - 34, 166, 126, figure, '', 'background:radial-gradient(#ffce5687,transparent 68%)') +
      box(160, y + 97, 232, 69, tip, 'hint', 'font-size:19px') +
      btn('lesson', 160, y + 192, 240, 54, i < 3 ? 'Tap to claim' : 'Tap to continue', 'under')
  }
  modalEl.innerHTML = cover(artHtml, 'scrim', 'background:' + mask)
  fitLabels()
}
function finishGuide() {
  P.seen[B.n] = 1
  save()
  lesson('')
}
function claim() {
  if (guide.endsWith('Intro')) {
    snd('ok')
    finishGuide()
    return
  }
  tool = ['unlock', 'glove', 'magnet'].indexOf(guide)
  if (tool < 0) return
  if (!P.seen[B.n]) P.stock[tool] += 3
  P.seen[B.n] = 1
  save()
  drawHud()
  snd('bonus')
  lesson('boostGuide')
  let el = modalEl.querySelector('.hand')
  if (el) {
    let x = 85 + tool * 75
    effects.innerHTML = art(11 + tool, x, H - 35, 38)
    const img = effects.firstChild
    img.animate(
      [
        { translate: `${160 - x}px ${1 - H / 2}px`, scale: 3 },
        { translate: '0 0', scale: 1 },
      ],
      { duration: 510, easing: 'ease-in' },
    ).onfinish = () => img.remove()
  }
}
function activate(i) {
  if (B.n < unlocks[i] || (i === 0 && B.num === 6)) {
    snd('error')
    toast(i === 0 && B.num === 6 ? 'All slots open' : 'Unlocks at Level ' + unlocks[i])
    return
  }
  let teaching = guide === 'boostGuide'
  if (teaching && tool !== i) return
  tool = i
  if (!P.stock[i]) return openModal('buyBoost')
  if (!i) {
    B.add()
    consume()
    return
  }
  if (teaching && i === 1) autoglove = 0.6
  lesson(i === 1 ? 'selectGlove' : 'selectColor')
}
function consume() {
  B.aid = false
  if (!full) P.stock[tool]--
  tool = -1
  snd('bonus')
  save()
  lesson('')
  if (!B.departed) drawHud()
}
// Start the reward flight when the last cell comes free. It remains
// small and off the entry lane until the final parcel clears the cuff.
function reindeer(x, y, height) {
  const width = (height * 440) / 516
  // Reuse the painted brow and eye regions. Bring each upper eyelid
  // down separately while the body rises and settles.
  return box(
    x,
    y,
    width,
    height,
    '<div class="mascot">' +
      pic('comet', width, height) +
      '<span class="eye nearEye"></span><span class="eye farEye"></span></div>',
  )
}
function prizeSprite() {
  return art('reward', 75, 169, 136, 142, 'swing') + reindeer(75, 49, 128)
}
function startFinale() {
  if (B.procession != null) return
  B.procession = B.time
  play.insertBefore(
    Object.assign(document.createElement('div'), { id: 'twilight', className: 'cover' }),
    play.querySelector('canvas'),
  )
  effects.innerHTML =
    '<div id="procession" class="cover">' +
    box(160, 96, 150, 239, prizeSprite(), 'early') +
    seq(20, (i) =>
      box(
        160 + Math.sin(i * 4) * 25,
        83 + i * 2,
        6,
        6,
        '✦',
        'twinkle',
        '--x:' + Math.sin(i * 4) * 23 + 'px;--y:' + (12 + i * 4) + 'px;animation-delay:' + i * 14 + 'ms',
      ),
    ) +
    '</div>'
  snd('spark')
}
function animateFinale() {
  const el = $('procession')
  if (!el) return
  const age = B.time - B.procession
  if ($('twilight')) $('twilight').style.opacity = smooth((age - 0.23) / 1.25) * 0.91
  const early = el.firstElementChild
  early.style.translate = 46 * Math.sin(age * 2.27) + 'px ' + 134 * (1 - Math.exp(-age * 1.24)) + 'px'
  early.style.scale = 0.035 + 0.19 * smooth(age / 1.5)
  if (age >= (P.fast ? 0.66 : 0.58)) receiptBurst()
}
// Let both tiers bloom behind the returning ribbons, then transfer the
// still-animated layer to the result without resetting particle ages.
function receiptBurst() {
  if ($('fireworks')) return
  B.burstAt = B.time
  const layer = document.createElement('div')
  layer.id = 'fireworks'
  layer.className = 'cover shower'
  const centers = [
    [48, 165],
    [160, 166],
    [272, 165],
    [91, 64],
    [229, 64],
  ]
  layer.innerHTML = centers
    .map(([x, y], i) => {
      const color = ['#10c9ff', '#ff327e', '#fc35fc', '#ff20ab', '#10eaff'][i]
      const delay = i < 3 ? 0 : 0.19
      return (
        box(
          x,
          y,
          148,
          148,
          '',
          'flare',
          'background:radial-gradient(#fff,' + color + ' 21%,transparent 69%);animation-delay:' + delay + 's',
        ) +
        seq(94, (j) => {
          const angle = 2.39996 * j
          const speed = 28 + Math.random() * 94
          const dx = Math.cos(angle) * speed
          const dy = Math.sin(angle) * speed - 21
          return box(
            x,
            y,
            1.7 + Math.random() * 2,
            4.8,
            '',
            'paper',
            `background:${['#ff3656', '#ffee49', '#24fc87', '#06c7ff', '#e04dff', '#ff8710'][j % 6]};--dx:${dx}px;--dy:${dy}px;--fall:${dx * 1.55}px;animation:confetti ${2.6 + Math.random() * 1.6}s ${delay + Math.random() * 0.06}s both`,
          )
        })
      )
    })
    .join('')
  play.insertBefore(layer, play.querySelector('canvas'))
  snd('burst')
}
function celebrate() {
  B.presented = true
  const early = $('procession')?.firstElementChild
  const from = early?.getBoundingClientRect(),
    bounds = app.getBoundingClientRect()
  effects.innerHTML = ''
  receiptBurst()
  const rain = $('fireworks')
  const lead = clamp((B.time - B.burstAt) / (P.fast ? 2 : 1.75), 0, 0.55)
  let y = H * 0.5
  modalEl.innerHTML =
    cover('', 'scrim', 'background:black;animation-duration:1.3s') +
    cover(
      txt('Level ' + B.n, 160, y - 191, 27, 260, 'goldType prizeLevel') +
        box(
          160,
          y - 144,
          300,
          60,
          [...'Excellent!']
            .map(
              (s, i) =>
                `<span style="font-size:45px;rotate:${i * 1.6 - 7}deg;translate:0 ${0.27 * (i - 4.5) ** 2}px;animation:spring .28s ${0.78 - lead + i * 0.045}s both">${s}</span>`,
            )
            .join(''),
          'goldType',
          'color:white;-webkit-text-stroke-color:#1847cc;',
        ),
      'word',
    ) +
    box(160, y + 37, 150, 239, prizeSprite(), 'prize') +
    cover(
      txt(result ? '+20' : '✓', 160, y + 119, 33) +
        btn('next', 160, y + 204, 123, 55, 'Continue', 'btn big', 'font-size:23px'),
      'next',
    )
  fitLabels()
  const word = modalEl.querySelector('.word')
  if (modalEl.moveBefore) modalEl.moveBefore(rain, word)
  else {
    const times = rain.getAnimations({ subtree: true }).map((a) => a.currentTime)
    modalEl.insertBefore(rain, word)
    rain.getAnimations({ subtree: true }).forEach((a, i) => (a.currentTime = times[i] || 0))
  }
  let el = modalEl.querySelector('.prize')
  el.animate(
    [
      {
        translate: from
          ? (from.left + from.width / 2 - bounds.left) / view -
            160 +
            'px ' +
            ((from.top + from.height / 2 - bounds.top) / view - y - 37) +
            'px'
          : '0 -202px',
        scale: from ? from.width / view / 150 : 0.16,
      },
      { translate: '74px -82px', scale: 0.51, rotate: '19deg' },
      { translate: '0 0', scale: 1, rotate: '0deg' },
    ],
    { duration: 1300 - lead * 820, easing: 'ease-in-out' },
  )
  modalEl
    .querySelector('.word')
    .animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, delay: 710 - lead * 1000, fill: 'backwards' })
  modalEl.querySelector('.next').animate(
    [
      { opacity: 0, scale: 0.3 },
      { opacity: 1, scale: 1 },
    ],
    { duration: 220, delay: 2100 - lead * 1000, fill: 'backwards' },
  )
  snd('win')
  ending = lead
}
function coins() {
  let y = H / 2
  effects.innerHTML =
    wallet(45, 57, false, P.gold - result) + seq(result ? 16 : 0, (i) => art(5, 160, y + 119, 25))
  effects.querySelectorAll(':scope>div').forEach((el, i) => {
    el.firstElementChild?.animate([{ scale: '1 1' }, { scale: '.12 1' }, { scale: '1 1' }], {
      duration: 240,
      iterations: 6,
      delay: i * 37,
    })
    el.animate(
      [
        { translate: '0 0', opacity: 0 },
        { translate: '0 0', opacity: 1, offset: 0.08 },
        { translate: `${-120 + Math.random() * 100}px -70px`, offset: 0.42 },
        { translate: `-142px ${57 - y - 119}px` },
      ],
      { duration: 1090, delay: 370 + i * 37, fill: 'both' },
    )
  })
}
