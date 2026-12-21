let suspended = false
let ruleFrom = '',
  pageNum = 1,
  emptyName = '',
  fromEmpty = '',
  focusBack,
  firstN = 1
const names = {
  rules: 'Nasıl oynanır?',
  pause: 'Ayarlar',
  back: 'Ana ekran',
  close: 'Kapat',
  hint: 'İpucu',
  mix: 'Karıştır',
  undo: 'Geri al',
  lamp: 'Aydınlatma',
  prev: 'Geri',
}
function btn(id, cls, x, y, w, h, html, label = names[id] || '') {
  return (
    '<button data-do="' +
    id +
    '" class="pos ' +
    cls +
    '" style="' +
    pos(x, y, w, h) +
    '" ' +
    (label ? 'aria-label="' + label + '"' : '') +
    '>' +
    html +
    '</button>'
  )
}
const mini = (id, x, y, i, label) => btn(id, 'mini', x, y, 44, 44, icon(i, 23), label)
const cta = (id, text, x, y, w = 236, h = 62, cls = '') =>
  btn(id, 'cta ' + cls, x, y, w, h, '<span class="skin"></span><span class="label">' + text + '</span>', text)
const bead = (k) => {
  const count = stockLabel(k)
  return '<span class="bead' + (count.length > 2 ? ' wide' : '') + '">' + count + '</span>'
}
function fitText() {
  for (let el of $$('.cta,.heading,.row,.meter,.title,.copy,.setting,.ribbon,.big,.bead')) {
    if (!el.isConnected) continue
    el.style.fontSize = ''
    let size = parseFloat(getComputedStyle(el).fontSize)
    const label = el.querySelector('.label')
    const safeWidth = el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft)
    while (
      size > 11 &&
      ((label && label.offsetWidth > safeWidth) ||
        el.scrollWidth > el.clientWidth ||
        el.scrollHeight > el.clientHeight)
    )
      el.style.fontSize = --size + 'px'
  }
}
let layoutPending = false
function unlockTable() {
  if (layoutPending) {
    layoutPending = false
    draw()
  }
  busy = ''
}
function resize() {
  scale = Math.min(innerWidth / 360, innerHeight / 648)
  H = Math.min(850, Math.round(innerHeight / scale))
  scale = Math.min(scale, innerHeight / H)
  app.style.height = H + 'px'
  app.style.transform = 'translate(-50%,-50%) scale(' + scale + ')'
  if (scene === 'hud') {
    Zoom.cancel()
    release(null, true)
    for (let el of $$('#base .helper')) el.style.top = H - 139 + 'px'
    layoutPending = !!run && !!busy
    if (run && !busy) {
      draw()
      if (dialog === 'stranded') $('#board').classList.add('dim')
    }
  } else if (scene === 'home') {
    for (let [i, el] of $$('#base .cta').entries()) el.style.top = H - 210 + i * 78 + 'px'
  }
}
function reset(sceneName) {
  Zoom.reset()
  release(null, true)
  layoutPending = false
  timers = []
  locked = 0
  busy = ''
  dialog = ''
  modal.innerHTML = ''
  base.inert = false
  $('#toast')
    .getAnimations()
    .forEach((a) => a.cancel())
  scene = sceneName
  run = null
}
function transition(html, ms = 300, wipe = false) {
  let old = base.firstElementChild
  // In-table routes have their own exit choreography. Never overlay two HUDs.
  if (scene === 'hud' && old?.classList.contains('hud')) old = null
  if (old) {
    if (wipe) old.classList.add('opening')
    old.remove()
    old.inert = true
    old.querySelectorAll('[data-do]').forEach((el) => el.removeAttribute('data-do'))
    // Preserve ID-based positioning while fading, without duplicate document IDs.
    old.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
    app.insertBefore(old, modal)
    if (wipe)
      old
        .querySelectorAll('.gate')
        .forEach((gate, i) => anim(gate, [{ translate: '0' }, { translate: (i ? 50 : -50) + '% 0' }], ms))
    const a = anim(old, [{ opacity: 1 }, { opacity: 0 }], ms)
    if (a) a.onfinish = () => old.remove()
    else old.remove()
  }
  base.innerHTML = html
  fitText()
}
function topBar(home) {
  return (
    mini(home ? 'rules' : 'back', home ? 24 : 26, 69, home ? 0 : 3) +
    mini('pause', 334, 69, home ? 2 : 4, home ? names.pause : 'Menü')
  )
}
function nextLevel() {
  return profile.last && profile.runs[profile.last]
    ? profile.last
    : profile.next || [1, 2, 3].find((n) => !profile.best[n]) || firstOpen(decks[0])
}
// The menu fan uses the actual playing pieces and the selected glaze.
function sampleTiles(n) {
  const [left, center, right] =
    [
      [2, 31, 3],
      [20, 24, 11],
      ['lotus', 32, 'peony'],
    ][n - 1] || [...new Set(Library.read(n).map((t) => t.ink))].slice(0, 3)
  return (
    '<div aria-hidden="true" class="samples ' +
    (profile.style[0] ? 'gold' : '') +
    '">' +
    tile(left, 137, 43, 46) +
    tile(right, 223, 43, 46) +
    tile(center, 180, 35, 54) +
    '</div>'
  )
}
function home(initial = false) {
  reset('home')
  let n = nextLevel(),
    resume = profile.runs[n],
    m = initial ? 1 : 0.42
  let title = resume ? 'Devam et' : Library.label(n)
  if (stress) title = 'Kaldığın yerden devam et'
  transition(
    '<div class="page home"><div class="gate" style="clip-path:inset(0 50% 0 0)"></div><div class="gate" style="clip-path:inset(0 0 0 50%)"></div><div class="sun"></div><div class="glints" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="seal"></div>' +
      sampleTiles(n) +
      topBar(true) +
      cta('start', title, 180, H - 179) +
      cta(
        'levels',
        stress ? 'Tüm bölümler • ğ ş ı İ ö ü ç' : 'Bölümler',
        180,
        H - 101,
        236,
        62,
        'secondary',
      ) +
      (mode === 'power' ? box('title', 180, H - 44, 200, 30, 'Tam Güç') : '') +
      '</div>',
  )
  $$('#base .gate').forEach((el, i) =>
    anim(el, [{ translate: (i ? 100 : -100) + 'px 0' }, { translate: '0' }], 675 * m),
  )
  anim(
    $('#base .seal'),
    [{ scale: 0.69, opacity: 0, translate: '0 -25px' }, { scale: 1.04, opacity: 1 }, { scale: 1 }],
    390 * m,
    510 * m,
  )
  $$('#base .samples .tile').forEach((el, i) =>
    anim(
      el,
      [
        { transform: 'translateY(20px) scale(.65)', opacity: 0 },
        { transform: 'translateY(-3px) scale(1.045)', opacity: 1, offset: 0.74 },
        { transform: 'none', opacity: 1 },
      ],
      410 * m,
      (460 + i * 72) * m,
    ),
  )
  $$('#base .cta,.sun').forEach((el, i) =>
    anim(
      el,
      [
        { translate: '0 25px', opacity: 0 },
        { translate: '0', opacity: 1 },
      ],
      340 * m,
      (580 + i * 110) * m,
    ),
  )
  shield(300 * m)
}
function hud(n, blank = false) {
  reset('hud')
  run = blank ? null : profile.runs[n]
  let s = ['lamp', 'mix', 'hint', 'undo']
    .map((k, i) => {
      let label = ['Aydınlat', 'Karıştır', 'İpucu', 'Geri al'][i]
      return btn(
        k,
        'helper',
        [52, 138, 225, 310][i],
        H - 90,
        80,
        98,
        box('tool', 40, 39, 62, 62, icon(i + 7, i === 1 ? 39 : 37)) +
          (i === 0 && !lampOpen(n) ? box('padlock', 64, 16, 24, 24, icon(6, 17)) : i === 3 ? '' : bead(k)) +
          '<span class="caption">' +
          label +
          '</span>',
      ).replace('<button', '<button id="' + k + '"')
    })
    .join('')
  transition(
    '<div class="page hud ' +
      (profile.style[1] ? 'silk' : '') +
      '">' +
      topBar(false) +
      box('scoreLabel', 180, 29, 260, 20, 'Puan') +
      box(
        stress ? 'meter wideScore' : 'meter',
        180,
        58,
        218,
        42,
        '<span class="tally"><b id="score">' + fmt(0) + '</b><b id="combo"></b></span>',
      ) +
      '<div id="holder" class="pos holder" style="' +
      pos(180, 117, 179, 64) +
      '"></div>' +
      '<div class="layer" id="wake"></div><div class="layer" id="rack" role="group" aria-label="Dört taşlık tepsi"></div><div class="layer" id="foam"></div>' +
      '<div id="board" class="playfield"></div><div id="fx" class="playfield"></div><div class="rim"></div>' +
      s +
      '<div class="guidance" role="status">Geri al veya karıştır</div>' +
      '</div>',
    270,
    true,
  )
  $('#lamp').classList.toggle('unlocked', lampOpen(n))
  if (!run) $('#undo').disabled = true
}
function unlocked(n) {
  return !!Library.group(n) && (mode === 'power' || n === Library.group(n).offset || !!profile.best[n - 1])
}
function lampOpen(n) {
  return mode === 'power' || (n >= 4 && Library.local(n) >= 15) || !!profile.best[decks[0].offset + 13]
}
function restartBoard() {
  const n = run.n
  const duration = dialog === 'stranded' ? 280 : 260
  clearFlight()
  busy = 'restart'
  closeDialog()
  for (const el of $$('#board .tile')) {
    const dx = rect(el).x < 180 ? -224 : 224
    const exit = anim(
      el,
      [
        { translate: '0', opacity: 1 },
        { translate: dx + 'px 0', opacity: 0 },
      ],
      duration,
      0,
      'cubic-bezier(.5,0,.8,.5)',
    )
    if (exit) exit.effect.updateTiming({ fill: 'both' })
  }
  later(duration, () => start(n, true))
}
function start(n, restart = false) {
  if (!unlocked(n)) return
  if (!profile.seen) {
    firstN = n
    hud(n, true)
    ruleFrom = 'first'
    rules(1)
    return
  }
  const fresh = restart || !profile.runs[n]
  if (fresh) profile.runs[n] = Rules.make(n)
  profile.last = n
  save()
  hud(n)
  Rack.sync()
  draw(fresh ? 'deal' : '')
  if (fresh) {
    busy = 'countdown'
    Sound.play('deal')
    $('#fx').innerHTML = box('title', 180, 30, 240, 32, Library.label(n))
    anim($('#fx').firstChild, [{ opacity: 1 }, { opacity: 0 }], 345)
    later(354, () => {
      unlockTable()
      check()
      $('#fx').innerHTML = ''
      if (n === 3) toast('İki çiçek de birbirinin eşi.', 169)
      if (Zoom.dense) toast('İki parmakla büyüt ve kaydır', 172)
    })
  } else {
    shield(240)
    check()
  }
}
function panel(id, title, w, h, cy, content, close = true) {
  Zoom.cancel()
  release(null, true)
  if (!dialog) focusBack = document.activeElement
  dialog = id
  base.inert = true
  const head = cy - h / 2 + 26
  modal.innerHTML =
    '<div class="veil"><div role="dialog" aria-modal="true" aria-label="' +
    title +
    '" class="panel ' +
    id +
    '" style="height:800px;top:calc(50% - 400px)">' +
    box('plaque', 180, cy, w, h) +
    box('heading', 180, head, w - 86, 42, title) +
    content +
    (close ? mini('close', id === 'stranded' ? 326 : 315, head, 5) : '') +
    '</div></div>'
  anim($('.veil'), [{ opacity: 0 }, { opacity: 1 }], 200)
  anim(
    $('.panel'),
    [{ scale: 0.89, translate: '0 17px' }, { scale: 1.025, translate: '0', offset: 0.72 }, { scale: 1 }],
    260,
  )
  shield(135)
  fitText()
  modal.querySelector('button')?.focus({ preventScroll: true })
}
function closeDialog(after) {
  if (!dialog) return
  const resume = dialog === 'pause' || dialog === 'depleted'
  if (dialog === 'stranded') {
    cancelCheck()
    if (!busy && !after) {
      run.dismissed = true
      save()
    }
  }
  const veil = $('.veil'),
    ms = busy === 'mixing' ? 210 : 187
  dialog = ''
  shield(ms)
  anim(veil, [{ opacity: 1 }, { opacity: 0 }], ms)
  anim(veil.querySelector('.panel'), [{ scale: 1 }, { scale: busy === 'mixing' ? 0.3 : 0.87 }], ms)
  later(ms, () => {
    veil.remove()
    base.inert = !!dialog
    if (!dialog) focusBack?.focus?.({ preventScroll: true })
    if (after) after()
    else if (resume && run && !busy && !dialog) check(Rack.contact())
  })
}
function levels() {
  let rows = boards
    .slice(1)
    .map(({ level: n, title }, i) => {
      let open = unlocked(n),
        best = profile.best[n],
        sub = !open ? 'Kilitli' : profile.runs[n] ? 'Devam et' : best ? 'Rekor ' + fmt(best) : 'Oyna'
      return btn(
        'level' + n,
        'row ' + (open ? '' : 'lock'),
        180,
        309 + 86 * i,
        268,
        68,
        '<span class="souvenir">' +
          tile([31, 24, 'lotus'][i], 21, 28, 40) +
          '</span><span><small class="chapterNum">Bölüm ' +
          n +
          '</small>' +
          title +
          '<small>' +
          sub +
          '</small></span>' +
          (!open ? icon(6, 22) : best ? chip(1) : '<span class="go">' + icon(3, 18) + '</span>'),
      )
    })
    .join('')
  panel(
    'levels',
    'Bölümler',
    316,
    452,
    430,
    rows +
      cta('library', 'Bölüm arşivi', 180, 602, 236, 50) +
      btn(
        'mode',
        'textbtn',
        180,
        548,
        232,
        44,
        mode === 'power' ? 'Normal oyuna dön' : 'Tam Güç • Tümünü aç',
      ),
  )
  $$('.row').forEach((row, i) =>
    anim(
      row,
      [
        { opacity: 0, translate: '0 9px' },
        { opacity: 1, translate: '0' },
      ],
      200,
      55 + i * 43,
    ),
  )
}
function slide(content, dir) {
  let win = $('.window'),
    old = win.firstElementChild
  win.insertAdjacentHTML('beforeend', '<div class="slide">' + content + '</div>')
  if (old) {
    old.inert = true
    const a = anim(old, [{ translate: '0' }, { translate: -dir * 100 + '% 0' }], 320)
    if (a) a.onfinish = () => old.remove()
    else old.remove()
    anim(win.lastElementChild, [{ translate: dir * 100 + '% 0' }, { translate: '0' }], 320)
    Sound.play('return', 1.18, 0.5)
  }
  fitText()
}
function rules(k) {
  let dir = k - pageNum
  pageNum = k
  if (!dialog.startsWith('rules'))
    panel(
      'rules1',
      'Nasıl oynanır?',
      328,
      500,
      390,
      box('window', 180, 366, 288, 342) + '<div id="steps"></div>',
      false,
    )
  dialog = 'rules' + k
  const scene = (y, html, text) =>
    box('demo', 144, y, 280, 108, html) + box('copy', 144, y + 80, 281, 47, text)
  const twins = (a, b) =>
    tile(a, 81, 53, 60, 'picked') + tile(b, 197, 53, 60, 'picked') + box('', 139, 54, 45, 45, chip(1, 36))
  let content =
    k === 1
      ? scene(
          59,
          box('holder', 140, 53, 216, 76) +
            tile(31, 65, 53, 48, 'waiting') +
            tile(31, 115, 53, 48, 'incoming') +
            box('impact demoFlash', 90, 53, 148, 102) +
            Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6
              return box(
                'shard demoShard',
                90,
                53,
                5 + (i % 3),
                7,
                '',
                '--dx:' + Math.round(Math.cos(a) * 63) + 'px;--dy:' + Math.round(Math.sin(a) * 40) + 'px',
              )
            }).join(''),
          'Dokunduğun taş üst tepsiye gider. İki eş taş yan yana gelince kırılır.',
        ) +
        scene(
          228,
          box('holder', 140, 53, 216, 76) +
            [24, 11, 20, 2].map((id, i) => tile(id, 65 + i * 50, 53, 48, i === 3 ? 'stuck' : '')).join(''),
          'Dört farklı taş tepsiyi doldurur. Yer açmak için eşleri bul.',
        )
      : k === 2
        ? scene(
            59,
            tile(19, 78, 63, 60, 'stuck') +
              tile(11, 59, 39, 57) +
              tile(27, 139, 63, 60, 'stuck') +
              tile(3, 200, 63, 60, 'picked'),
            'Üstü açık ve en az bir yanı boş olan taşları alabilirsin.',
          ) + scene(228, twins('lotus', 'peony'), 'Pembe ve turuncu çiçekler de birbirinin eşi.')
        : box(
            'demo',
            144,
            72,
            278,
            140,
            [
              [3, 'Diğer tüm taşlar', 4],
              [27, 'Çapa, vazo, tüy, turuncu balık', 8],
              [31, 'Yelkenli, yunus, böcek', 10],
              ['lotus', 'Çiçek, elmas, kalp', 12],
            ]
              .map(
                ([id, t, p], i) =>
                  tile(id, 31, 20 + 33 * i, 25) +
                  box(
                    '',
                    140,
                    20 + 33 * i,
                    178,
                    32,
                    t,
                    'justify-content:start;font-size:13px;line-height:1.03;text-align:left',
                  ) +
                  box('', 241, 20 + 33 * i, 34, 34, p),
              )
              .join(''),
          ) +
          box(
            'copy',
            144,
            176,
            278,
            61,
            'Çifti kaldırmadan önce masa ve tepsiyi say. 20 taş varsa yelkenli çifti 10 × 20 = 200 puan.',
          ) +
          box(
            'copy',
            144,
            244,
            278,
            65,
            'Üçüncü çiftten itibaren puan ×2. Tepside limon beklerken üzüm almak seriyi bozar.',
          ) +
          box('copy', 144, 308, 278, 55, 'İpucu bir hak harcar. Mavi taşı alınca açılan eş de mavi olur.')
  slide(content, dir)
  $('#steps').innerHTML =
    box(
      '',
      180,
      536,
      90,
      18,
      [1, 2, 3].map((i) => '<i class="dot ' + (i === k ? 'on' : '') + '"></i>').join(''),
    ) +
    (k > 1 ? btn('prev', 'tool', 63, 582, 54, 54, icon(3, 28)) : '') +
    cta('next', k === 3 ? 'Kapat' : 'İleri', k === 1 ? 180 : 216, 582, 200, 60)
}
function pause() {
  cancelCheck()
  let playing = scene === 'hud'
  let labels = ['Müzik', 'Ses efektleri', 'Titreşim', 'Nasıl oynanır?']
  panel(
    'pause',
    playing ? 'Duraklatıldı' : 'Ayarlar',
    324,
    486,
    395,
    ['music', 'sfx', 'vibrate', 'rules']
      .map((key, i) =>
        btn(
          key,
          'setting',
          180,
          241 + i * 52,
          266,
          48,
          icon([12, 13, 14, 0][i], 27) +
            labels[i] +
            (i === 3 ? '' : '<i class="switch ' + (profile[key] ? 'on' : '') + '"></i>'),
        ),
      )
      .join('') +
      (playing ? cta('restart', 'Yeniden başla', 180, 466, 252, 52, 'secondary') : '') +
      cta('close', playing ? 'Devam et' : 'Kapat', 180, 535, 252, 54),
  )
  for (const key of ['music', 'sfx', 'vibrate']) {
    const toggle = $('#modal [data-do="' + key + '"]')
    toggle.setAttribute('role', 'switch')
    toggle.setAttribute('aria-checked', profile[key])
  }
}
function fullRack() {
  const row = run.tray.map((t, i) => tile(t.ink, 96 + i * 56, 325, 54)).join('')
  Sound.play('stuck', 0.85)
  panel(
    'full',
    'Tepsi doldu',
    324,
    392,
    389,
    box('holder', 180, 325, 240, 83) +
      row +
      box('copy', 180, 395, 278, 42, 'Ücretsiz iki yer açıp yeni bir eş arayabilirsin.') +
      cta('revive', 'Devam et', 180, 453, 228, 57) +
      cta('restart', 'Yeniden başla', 180, 522, 228, 57, 'secondary'),
    false,
  )
}
function revive() {
  const held = run.tray.slice()
  Rules.revive(run)
  clearFlight()
  draw('undo', held)
  save()
  closeDialog()
  check()
  Sound.play('return')
}
function stranded() {
  cancelCheck()
  const { bridge, blocked } = Rules.status(run)
  if (!bridge && !blocked) return
  const canMix = mode === 'power' || profile.mix > 0
  const canUndo = run.history.length > 0
  const actions = []
  if (bridge) actions.push(['closeFree', 'Ücretsiz devam et'])
  else if (canUndo) actions.push(['undoFree', 'Geri al'])
  if (canMix) actions.push(['mix', mode === 'power' ? 'Karıştır' : 'Karıştır  −1'])
  actions.push(['restart', 'Yeniden başla'])
  const extra = actions.length === 3 ? 28 : 0
  const message = bridge
    ? 'Mavi taşı tepsiye al. Sonra yeni açılan mavi taşı seç.'
    : canUndo
      ? 'Son taşı geri alıp tepside yer açabilirsin.'
      : 'Bu dizilimde açık bir eş kalmadı.'
  $('#board').classList.add('dim')
  Sound.play('guide', 0.76, 0.53)
  panel(
    'stranded',
    bridge ? 'Yol hâlâ açık' : 'Eş açılamıyor',
    324,
    392 + 2 * extra,
    389,
    box('slot', 180, 304 - extra, 94, 94, icon(bridge ? 9 : 10, 54)) +
      box('copy', 180, 381 - extra, 268, 58, message) +
      actions
        .map(([id, label], i) => {
          const y = 448 - extra + i * 65
          const button = cta(id, label, 180, y, 235, 56, i ? 'secondary' : '')
          return id === 'mix' ? button.replace('</button>', bead('mix') + '</button>') : button
        })
        .join(''),
  )
}
function depleted(name) {
  emptyName = name
  fromEmpty = dialog
  panel(
    'depleted',
    name + ' bitti',
    304,
    266,
    400,
    box('copy', 180, 379, 256, 85, 'Son hamleni geri alabilir veya bölümü yeniden başlatabilirsin.') +
      cta('okay', 'Tamam', 180, 455, 224, 54),
    false,
  )
}
function results() {
  let { n, score } = profile.pending
  busy = ''
  Sound.play('win')
  const next = Library.next(n)
  const ratio = Math.round((100 * score) / profile.best[n])
  panel(
    'results',
    'Tebrikler!',
    244,
    234,
    404,
    box('fan', 180, 244, 203, 112) +
      box(
        'ribbon',
        180,
        297,
        346,
        105,
        '<span class="label">' + (next ? 'Tebrikler!' : 'Koleksiyon tamam!') + '</span>',
      ) +
      box('chapter', 180, 337, 216, 22, Library.title(n)) +
      box('big', 180, 366, 215, 42, '<b id="total">' + fmt(score) + '</b> puan') +
      box(
        'copy',
        180,
        407,
        215,
        44,
        chip(3, 22) +
          '<span>Kişisel rekorun ' +
          fmt(profile.best[n]) +
          '<br>Rekora göre %' +
          ratio +
          '</span>',
      ) +
      cta('advance', next ? Library.label(next) : 'Ana ekran', 180, 463, 188, 50),
    false,
  )
  $('.heading').remove()
  anim(
    $('.fan'),
    [{ transform: 'scaleX(.09) rotate(-10deg)' }, { transform: 'scaleX(1.04)' }, { transform: 'none' }],
    490,
    130,
    'ease-in-out',
  )
  anim(
    $('.ribbon'),
    [{ transform: 'scaleX(.22) rotate(-5deg)' }, { transform: 'scaleX(1.06)' }, { transform: 'none' }],
    535,
  )
  anim($('.chip'), [{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], 700, 280)
  burst($('.veil'), 0, 0, 22, true)
  if (!fast && !reduce)
    for (let i = 0; i <= 24; i++)
      later(i * 24, () => {
        if ($('#total')) $('#total').textContent = fmt(Math.round(score * (1 - (1 - i / 24) ** 3)))
      })
  shield(520)
}
function resumePending() {
  const { n, score } = profile.pending
  hud(n, true)
  $('#score').textContent = fmt(score)
  results()
}
function toggleMode() {
  mode = mode === 'power' ? 'campaign' : 'power'
  profile = Store.use(mode)
  Sound.sync()
}
function action(id, el) {
  if (now < locked || busy || drag || Zoom.active || suspended) return
  Sound.play('tap')
  if (id === 'back') return home()
  if (id === 'start') return start(nextLevel())
  if (id === 'levels') return levels()
  if (id === 'mode') {
    const keep = dialog === 'collection'
    toggleMode()
    if (profile.pending) return resumePending()
    home()
    if (keep) return collection(selectedDeck, pageStart)
    levels()
    return
  }
  if (id === 'library') return libraryMenu()
  if (id.startsWith('deck')) return collection(+id.slice(4))
  if (id === 'jump') return jump()
  if (id === 'earlier' || id === 'later') {
    const dir = id === 'earlier' ? -1 : 1
    return collection(selectedDeck, pageStart + dir * 3, dir)
  }
  if (id.startsWith('level')) {
    let n = +id.slice(5)
    if (!unlocked(n)) {
      Sound.play('stuck')
      shake(el)
      return toast('Önceki bölümü bitir')
    }
    return start(n)
  }
  if (id === 'rules') {
    ruleFrom = dialog || scene
    return rules(1)
  }
  if (id === 'prev') return rules(pageNum - 1)
  if (id === 'next') {
    if (pageNum < 3) return rules(pageNum + 1)
    if (ruleFrom === 'first') {
      profile.seen = true
      save()
      return closeDialog(() => start(firstN))
    }
    return closeDialog(ruleFrom === 'pause' ? pause : null)
  }
  if (id === 'pause') return pause()
  if (id === 'closeFree') return closeDialog(() => hint(true))
  if (id === 'close') return closeDialog()
  if (id === 'undoFree') return closeDialog(undo)
  if (id === 'revive') return revive()
  if (id === 'restart') return restartBoard()
  if (id === 'advance') {
    let n = profile.pending.n
    profile.pending = null
    save()
    anim($('.ribbon'), [{ scale: 1 }, { scale: 0.3 }], 178)
    return closeDialog(() => (Library.next(n) ? start(Library.next(n)) : home()))
  }
  if (['music', 'sfx', 'vibrate'].includes(id)) {
    profile[id] = !profile[id]
    el.setAttribute('aria-checked', profile[id])
    el.querySelector('.switch').classList.toggle('on', profile[id])
    Sound.sync()
    if (id === 'vibrate') Sound.buzz()
    save()
    return
  }
  if (id === 'okay') return closeDialog(fromEmpty === 'stranded' ? stranded : null)
  if (id === 'lamp') {
    if (lampOpen(run.n)) return illuminate()
    Sound.play('stuck')
    return toast('15. bölümde açılır')
  }
  if (id === 'undo') return undo()
  if (id === 'hint') return hint()
  if (id === 'mix') return mix()
}
app.addEventListener('click', (e) => {
  let el = e.target.closest('button')
  if (!el || el.disabled || el.closest('[inert]')) return
  if (e.detail) {
    let r = el.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
  }
  action(el.dataset.do, el)
})
document.addEventListener('keydown', (e) => {
  if (drag) {
    if (e.key === 'Escape') release(null, true)
    return
  }
  if (e.key === 'Tab') app.classList.add('keyboard')
  if (e.key === 'Tab' && dialog) {
    let a = $$('#modal button:not(:disabled),#modal input'),
      i = a.indexOf(document.activeElement)
    e.preventDefault()
    a[(i + (e.shiftKey ? -1 : 1) + a.length) % a.length]?.focus()
  }
  if (e.key === 'Escape' && !busy && now >= locked) {
    if (!dialog && run) pause()
    else if (['pause', 'stranded', 'levels', 'library', 'collection'].includes(dialog)) closeDialog()
  }
  if (e.target.dataset.p && ['Enter', ' '].includes(e.key)) pick(+e.target.dataset.p)
})
window.addEventListener('resize', resize)
document.fonts.addEventListener('loadingdone', fitText)
function suspendGame(hidden) {
  suspended = hidden
  if (hidden) {
    Zoom.cancel()
    release(null, true)
    save()
  } else if (busy === 'win') {
    resumePending()
  } else if (run && !dialog && !busy) {
    clearFlight()
    draw()
    check()
  }
}
document.addEventListener('visibilitychange', () => suspendGame(document.hidden))
resize()
if (profile.pending) resumePending()
else home(true)
let stamp = performance.now(),
  lag = 0
function frame(t) {
  lag += suspended ? 0 : Math.min(100, t - stamp)
  stamp = t
  while (lag >= 1000 / 60) {
    tick(1000 / 60)
    lag -= 1000 / 60
  }
  if (window.sonarQA) sonarQA.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
app.addEventListener('pointerdown', () => app.classList.remove('keyboard'))
