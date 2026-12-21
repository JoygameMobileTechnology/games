const tabs = ['shop', 'leaderboard', 'home', 'teams', 'collection'],
  tabLabels = ['Shop', 'Leaderboard', 'Home', 'Clan', 'Collections']
const packs = [
  'removeadspack',
  'removeads',
  'starter_pack',
  'powerpack',
  'ultrapack',
  'ultimatepack',
  'legendarypack',
  ...Array.from({ length: 6 }, (_, i) => 'gold' + (i + 1)),
]
const packNames = [
  'Remove Ads Pack',
  'Remove Ads',
  'Starter Pack',
  'Power Pack',
  'Ultra Pack',
  'Ultimate Pack',
  'Legendary Pack',
]
const pack = (k) => ECON['shop-' + k],
  price = (k) => 'TRY ' + Number(pack(k).tryPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })
let scroll = 0,
  returnPage = null,
  deadline = 0
function hearts() {
  let now = Date.now(),
    t = Math.max(86400000 + P.date, P.unlimitedUntil || 0) - now
  if (P.life < 5) {
    let add = Math.floor((now - P.regen) / 1800000)
    if (add > 0) {
      P.life = Math.min(P.life + add, 5)
      P.regen += add * 1800000
      save()
    }
  }
  if (t > 0) return '∞ ' + Math.floor(t / 3600000) + 'h ' + Math.floor((t / 60000) % 60) + 'm'
  if (P.life === 5) return '5 Full'
  let left = Math.max(0, 1800 - Math.floor((now - P.regen) / 1000))
  return P.life + '  ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
}
function home() {
  return cover(
    box(
      160,
      H - 218,
      135,
      24,
      '',
      'floor',
      'background:radial-gradient(ellipse,#41172cc9,#64242961 37%,transparent 70%)',
    ) +
      box(
        160,
        H - 307,
        135,
        145,
        pic('sack', 132, 145) + txt('Level', 67, 86, 16) + txt(P.level, 67, 115, 34),
        'swing',
      ) +
      reindeer(160, H - 427, 135) +
      btn(
        'play',
        160,
        H - 149,
        139,
        66,
        full ? 'Full Power' : P.cleared === 25 ? 'Replay 25' : 'Play',
        'btn green big',
      ) +
      btn(
        'profile',
        36,
        72,
        52,
        52,
        pic(P.avatar, 43) + badgeArt(P, 40),
        'avatar',
        'border-color:' + frames[P.frame],
      ) +
      wallet(115, 72, true) +
      btn(
        'lives',
        224,
        72,
        92,
        36,
        box(
          52,
          18,
          79,
          23,
          '<span id="lifeTime">' + hearts() + '</span>',
          'stat',
          'padding-left:10px;font-size:12px',
        ) + art(7, 16, 18, 31),
        'lifeTarget',
      ) +
      btn('settings', 293, 72, 38, 38, pic(9, 27), 'gear') +
      (P.level >= 5
        ? btn(
            'starter',
            283,
            139,
            58,
            69,
            pic(17, 50) + box(29, 60, 57, 15, 'Starter Pack', 'badge green', 'font-size:10px'),
            '',
          ) +
          btn('noAds', 283, 216, 58, 69, art(16, 29, 32, 47) + box(29, 60, 55, 16, 'No Ads', 'badge red'), '')
        : ''),
    '',
    'background:url(assets/garden.webp) center/100% 100%',
  )
}
// Compose piles from the original embossed coin and stack art. Shared baseline.
function pile(tier, x, y, size = 1) {
  const layers = [
    [
      [5, 37, 36, 24],
      [5, 52, 33, 31],
    ],
    [[6, 46, 27, 43]],
    [
      [6, 59, 29, 39],
      [6, 33, 31, 37],
      [5, 47, 39, 22],
    ],
    [
      [6, 53, 24, 48],
      [6, 29, 32, 37],
      [5, 62, 39, 25],
    ],
    [
      [6, 49, 21, 45],
      [6, 22, 35, 32],
      [6, 69, 34, 34],
      [5, 38, 38, 27],
    ],
    [
      [6, 42, 18, 40],
      [6, 60, 25, 41],
      [6, 24, 29, 40],
      [6, 76, 36, 29],
      [6, 43, 35, 37],
      [5, 19, 43, 17],
      [5, 62, 40, 23],
    ],
  ][tier]
  return box(
    x,
    y,
    94,
    57,
    layers.map(([i, u, v, w]) => art(i, u, v - 1.5, w * 1.14)).join(''),
    'pile',
    'transform:translate(-50%,-50%) scale(' + size + ')',
  )
}
const discount = '<div class="discount ink">90%<br>OFF</div>'
function bundle(k, w = 254) {
  const p = pack(k)
  let items = []
  if (p.removeAds) items.push([16, 'No Ads'])
  if (p.gold) items.push([6, p.gold.toLocaleString('en-US')])
  if (p.eachOfThree) {
    for (let i = 0; i < 3; i++) items.push([11 + i, '×' + p.eachOfThree])
    items.push([7, p.infiniteHours + 'h'])
  }
  return (
    '<div class="prizes" style="width:' +
    w +
    'px">' +
    items
      .map(
        ([icon, label]) =>
          '<div class="item" data-icon="' +
          icon +
          '">' +
          (icon === 6 && packs.indexOf(k) >= 3 && packs.indexOf(k) < 7
            ? '<div class="tierGold">' + pile(packs.indexOf(k) - 1, 37, 29, 0.91) + '</div>'
            : pic(icon, icon === 6 ? 53 : 39, 48)) +
          (icon === 7 ? '<span class="infinity ink">∞</span>' : '') +
          '<span>' +
          label +
          '</span></div>',
      )
      .join('') +
    '</div>'
  )
}
function feature(k, i, h) {
  let starter = i === 2,
    lone = i === 1,
    p = pack(k),
    sy = (h - 6) / (lone ? 88 : 139)
  let content = lone
    ? art(16, 66, 43, 72) + txt('Remove Ads', 222, 20, 21, 143)
    : box(79, 15, 165, 30, packNames[i], 'offerTag ink') +
      box(
        38,
        85,
        55,
        88,
        starter
          ? art(7, 28, 34, 42) + txt('∞', 28, 33, 22, 37) + txt('1h', 28, 69, 16, 49)
          : pile(3, 26, 32, 0.61) + txt('2,000', 28, 65, 17, 55),
        'pocket',
      ) +
      box(
        116,
        85,
        92,
        88,
        [starter ? 11 : 7, starter ? 12 : 11, starter ? 13 : 12, 13]
          .slice(0, starter ? 3 : 4)
          .map((icon, j) => {
            let x = starter && j === 2 ? 44 : 19 + 42 * (j % 2),
              y = j < 2 ? 18 : 58
            return (
              art(icon, x, y, 35) +
              (icon === 7 ? txt('∞', x, y, 15, 24) : '') +
              txt(icon === 7 ? '2h' : '×' + p.eachOfThree, x + 10, y + 12, 14, 29)
            )
          })
          .join(''),
        'pocket',
      ) +
      (starter
        ? pile(5, 231, 39, 0.94) + txt('1,000', 231, 70, 20, 99)
        : pile(5, 231, 53, 1.1) + art(16, 231, 31, 43))
  return (
    '<div id="' +
    k +
    '" class="pack feature ' +
    (starter ? 'pink' : '') +
    '" style="height:' +
    h +
    'px">' +
    '<div class="featureArt" style="--ratio:' +
    sy +
    ';transform:scaleY(' +
    sy +
    ')">' +
    content +
    '</div>' +
    btn('buy.' + k, 230, h - 26, 118, Math.min(38, h * 0.44), price(k), 'btn green') +
    (starter ? discount : '') +
    '</div>'
  )
}
function shop() {
  // Fit both dividers, margins and featured packs above the fixed footer.
  const gutter = clamp((H - 535) / 16, 4, 11)
  const room = Math.min(390, Math.floor(H - 169 - 70 - 6 * gutter - 12))
  let list = packs.map((k, i) => {
    if (i < 3) return feature(k, i, Math.floor(room * [0.39, 0.245, 0.365][i]))
    const p = pack(k),
      gold = i >= 7,
      h = gold ? 129 : 147
    let v = gold
      ? pile(i - 7, 48, 31, 0.88) + txt(p.gold.toLocaleString('en-US'), 48, 66, 17, 94)
      : box(149, 44, 287, 76, bundle(k, 276)) + txt(packNames[i], 77, 114, 19, 144)
    return `<div id="${k}" class="pack" style="height:${h}px">${v}${btn('buy.' + k, gold ? 48 : 222, h - 29, gold ? 85 : 135, gold ? 33 : 40, price(k), 'btn green', gold ? 'font-size:12px' : '')}${[4, 6].includes(i) ? '<div class="sale">' + { 4: 'Most Popular', 6: 'Best Value' }[i] + '</div>' : ''}</div>`
  })
  return (
    '<div class="shop" style="--gap:' +
    gutter +
    'px"><div class="divider ink" style="background:#ec4d05">No Ads</div>' +
    list.slice(0, 2).join('') +
    '<div class="divider ink" style="background:#145bd9">Combo</div>' +
    list.slice(2, 7).join('') +
    '<div class="divider ink">Gold</div><div class="tiles">' +
    list.slice(7).join('') +
    '</div></div>'
  )
}
function header(s) {
  return '<div class="header"></div>' + txt(s, 160, 71, 30, 270, 'title')
}
function renderPage(dir = 0) {
  play.hidden = !!page
  pages.hidden = !page
  if (!page) {
    pages.innerHTML = ''
    return
  }
  let i = tabs.indexOf(page),
    last = pages.querySelector('.currentPage')
  let content =
    page === 'home'
      ? home()
      : header(['Shop', 'Leaderboard', '', 'Teams', 'Collection'][i]) +
        (i === 0
          ? shop()
          : box(
              160,
              (H + 33) / 2,
              300,
              Math.min(374, H - 198),
              i === 3
                ? pic('club', 290) + '<span>Reach <b>Level 70</b><br>Create or join a TEAM</span>'
                : (i === 1
                    ? '<span>Achieve <b>Level 50</b><br>to join the Leaderboard</span>'
                    : '<span>Coming soon!</span>') + pic('tea', 290),
              'card',
            ))
  pages.innerHTML =
    cover(content, 'currentPage', 'background:' + (page === 'shop' || i === 1 ? '#1c2944' : '#252643')) +
    (returnPage ? close(295, 72) : '') +
    '<div class="footer">' +
    seq(
      5,
      (j) =>
        `<button data-do="tab.${j}" aria-label="${tabLabels[j]}" class="tab ${j === i ? 'active' : ''}">${pic(j, j === i ? 39 : 34)}${j === i ? tabLabels[j] : ''}</button>`,
    ) +
    '</div>'
  if (dir && last) {
    let fx = { duration: 345, easing: 'cubic-bezier(.38,0,.32,1)' }
    for (let tab of pages.querySelectorAll('.tab.active'))
      tab.animate(
        [
          { translate: '0 13px', scale: 0.88 },
          { translate: '0 -2px', scale: 1.04 },
          { translate: '0 0', scale: 1 },
        ],
        { duration: 200 },
      )
    last.classList.remove('currentPage')
    const prevHeader = last.querySelector('.header')
    const newHeader = pages.firstElementChild.querySelector('.header')
    if (prevHeader && newHeader && last.querySelector('.title')) {
      prevHeader.style.visibility = 'hidden'
      newHeader.style.visibility = 'hidden'
      const base = newHeader.cloneNode()
      base.style.visibility = 'visible'
      pages.append(base)
      const title = pages.firstElementChild.querySelector('.title')
      const old = last.querySelector('.title')
      base.after(title, old)
      title.animate([{ translate: dir * 320 + 'px 0' }, { translate: '0 0' }], fx)
      old.animate([{ translate: '0 0' }, { translate: -dir * 320 + 'px 0' }], fx).onfinish = () => {
        newHeader.style.visibility = 'visible'
        newHeader.after(title)
        old.remove()
        base.remove()
      }
    }
    pages.firstElementChild.animate([{ translate: dir * 320 + 'px 0' }, { translate: '0 0' }], fx)
    pages.insertBefore(last, pages.firstElementChild)
    last.style.pointerEvents = 'none'
    let motion = last.animate([{ translate: '0 0' }, { translate: -dir * 320 + 'px 0' }], fx)
    motion.onfinish = () => last.remove()
  }
  if (i === 0) {
    let sc = pages.querySelector('.currentPage .shop')
    sc.scrollTop =
      scroll === -1
        ? $('legendarypack').offsetTop - clamp((H - 636) * 0.3, 4, 7)
        : scroll === -2
          ? $('powerpack').offsetTop
          : scroll
    sc.onscroll = () => (scroll = sc.scrollTop)
  }
  fitLabels()
}
function goShop() {
  if (!returnPage && (!page || modal)) returnPage = { page, modal, stack }
  stack = []
  modal = ''
  modalEl.innerHTML = ''
  scroll = -1
  page = 'shop'
  renderPage()
}
function returnShop() {
  if (!returnPage) return
  ;({ page, modal, stack } = returnPage)
  returnPage = null
  renderPage()
  if (modal) sheet()
  else if (B) drawHud()
}
function openModal(id, replace = false) {
  if (modal && !replace) stack.push(modal)
  modal = id
  if (id === 'preFail') {
    deadline = B.resumeAid ? 7 : 10
    B.resumeAid = false
  }
  if (id === 'editProfile' && !preview.name) {
    preview = { ...P }
    editTab = 0
  }
  sheet()
}
function pop() {
  if (modal === 'rewards') return collectBundle()
  if (modal === 'loss') return openModal('revive', true)
  if (modal === 'revive') return openModal('loss', true)
  if (modal === 'preFail') return openModal('revive', true)
  if (modal === 'editProfile') preview = {}
  if (modal) {
    const previous = modalEl.firstElementChild
    if (previous) {
      previous.inert = true
      effects.append(previous)
      previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190 }).onfinish = () => previous.remove()
      previous
        .querySelector('.panel')
        ?.animate([{ scale: 1 }, { scale: 0.86, translate: '0 16px' }], { duration: 190 })
    }
  }
  modal = stack.pop() || ''
  if (modal) sheet()
  else {
    modalEl.innerHTML = ''
    if (page === 'home') renderPage()
    else if (!page && B) drawHud()
  }
}
const frames = ['#ffcb23', '#14e2ff', '#ff6eb2', '#54ed5d'],
  icons = [15, 'comet', 'santa', 17],
  editKeys = ['avatar', 'frame', 'badge', 'style']
const escapeHtml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const styleColors = ['white', '#95fcff', '#ffcefe', '#ffcc73']
function badgeArt(p, x) {
  return p.badge ? art([4, 1, 3, 7][p.badge], x, x, 21) : ''
}
function sheet() {
  let m = modal,
    y = H / 2,
    html = '',
    cost = 900 + (B?.revives || 0) * 1000
  function shell(title, h, inner, w = 292, cy = y, x = true) {
    return box(
      160,
      cy,
      w,
      h,
      box(
        w / 2 - 3,
        10,
        w - 64,
        53,
        title,
        ['settings', 'pause', 'quit', 'retry'].includes(m) ? 'ribbon cap' : 'ribbon',
      ) +
        inner +
        (x ? close(w - 19, 14) : ''),
      'panel',
    )
  }
  let tray = (h = 104, top = 96) =>
    box(
      142,
      top,
      265,
      h,
      seq(3, (i) =>
        btn(
          'toggle.' + ['music', 'sound', 'buzz'][i],
          50 + 80 * i,
          h / 2 - 2,
          65,
          65,
          pic(20 + i, 43),
          'btn',
          P[['music', 'sound', 'buzz'][i]] ? '' : 'filter:grayscale(1) brightness(.74)',
        ),
      ),
      m === 'settings' ? 'settingsTop' : 'cream',
    )
  let act = (id, x, v, c) => btn(id, x, 208, 117, 56, v, 'btn ' + c)
  let retry =
    act('retry', 78, pic(24, 24) + ' Retry', 'green') + act('quit', 207, pic(23, 24) + ' Home', 'red')
  if (m === 'choose')
    html = shell(
      'Full Power',
      406,
      seq(25, (i) =>
        btn(
          'choose.' + (i + 1),
          38 + (i % 5) * 52,
          75 + Math.floor(i / 5) * 53,
          46,
          45,
          i + 1,
          'btn ' + (P.level === i + 1 ? 'green' : ''),
        ),
      ) + btn('exitFull', 142, 354, 215, 47, 'Campaign', 'btn green'),
    )
  if (m === 'pause') html = shell('Settings', 249, tray() + retry)
  if (m === 'settings')
    html = shell(
      'Settings',
      428,
      box(142, 211, 265, 376, '', 'cream settingsInset') +
        tray() +
        btn('social', 82, 181, 113, 45, pic(15, 25) + ' +50 ' + pic(5, 19), 'btn', 'font-size:17px') +
        btn('social', 204, 181, 113, 45, pic(3, 25) + ' +50 ' + pic(5, 19), 'btn', 'font-size:17px') +
        btn('language', 143, 242, 233, 51, P.lang, 'btn violet') +
        btn('help', 143, 304, 233, 52, 'Customer Care', 'btn green') +
        btn('terms', 82, 367, 113, 46, 'Terms') +
        btn('privacy', 204, 367, 113, 46, 'Privacy'),
    )
  if (m === 'language')
    html = shell(
      'Language',
      342,
      seq(5, (i) => {
        let s = ['English', 'Türkçe', 'Deutsch', 'Español', 'Français'][i]
        return btn(
          'lang.' + s,
          142,
          73 + i * 55,
          223,
          47,
          s + (P.lang === s ? ' ✓' : ''),
          'btn ' + (P.lang === s ? 'green' : ''),
        )
      }),
    )
  if (m === 'quit' || m === 'retry') {
    let warning =
      '<span>The level will count as <b>failed</b> and you will lose <b>1 heart</b>. Are you sure?</span>'
    html = shell(
      'Level ' + B.n,
      340,
      box(
        142,
        145,
        263,
        207,
        box(
          130,
          74,
          246,
          125,
          pic(7, 80, '80', 'whole') + art(8, 122, 62, 81, 81, 'broken'),
          '',
          'border-radius:14px;background:#f5c99d',
        ) + box(130, 171, 236, 60, warning, 'fit'),
        'cream',
      ) + btn('commit.' + m, 142, 294, 117, 56, m === 'quit' ? 'Quit' : 'Retry', 'btn red'),
    )
  }
  if (m === 'loss')
    html = shell(
      'Level Failed',
      256,
      box(142, 102, 259, 108, pic(8, 76), 'cream') +
        retry
          .replace('data-do="retry"', 'data-do="commit.retry"')
          .replace('data-do="quit"', 'data-do="commit.quit"'),
      292,
      y,
      false,
    )
  if (m === 'preFail' || m === 'revive') {
    let pre = m === 'preFail'
    html = shell(
      pre ? 'One more try?' : 'Out of Space',
      352,
      box(
        142,
        112,
        259,
        136,
        pre
          ? pic(13, 72) +
              '<span>' +
              (P.stock[2] ? 'Use a Magnet' : 'No Magnets left') +
              '<br><span id="deadline">10</span> s</span>'
          : 'Move up to three spools aside or thaw blocked spools.',
        'cream',
      ) +
        btn(
          pre ? (P.stock[2] ? 'aid' : 'close') : 'reviveNow',
          142,
          214,
          222,
          52,
          pre ? (P.stock[2] ? 'Magnet × ' + P.stock[2] : 'Revive options') : pic(5, 32) + ' Continue ' + cost,
          'btn green',
        ) +
        btn(pre ? 'buy.starter_pack' : 'ad', 142, 277, 218, 43, pre ? 'Starter Pack' : 'Watch Ad') +
        btn('decline', 142, 320, 211, 32, 'Skip to Retry', 'under', 'font-size:17px'),
    )
  }
  if (m === 'buyBoost')
    html = shell(
      names[tool],
      285,
      box(142, 118, 251, 142, pic(11 + tool, 94) + ' ×1', 'cream') +
        btn('buyTool', 142, 228, 167, 53, pic(5, 33) + prices[tool], 'btn green'),
    )
  if (m === 'lives')
    html = shell(
      'Lives',
      245,
      box(
        142,
        110,
        246,
        121,
        pic(7, 75) + '<span id="lifeTime">' + hearts() + '</span>',
        'cream',
        'font-size:23px',
      ) + btn('close', 142, 201, 144, 47, 'OK', 'btn green'),
    )
  if (m === 'profile') {
    html =
      header('Profile') +
      close(292, 72) +
      box(
        160,
        191,
        309,
        102,
        btn(
          'editProfile',
          47,
          57,
          88,
          85,
          box(
            51,
            37,
            70,
            70,
            pic(P.avatar, 62) + badgeArt(P, 54),
            'avatar',
            'border-color:' + frames[P.frame],
          ) + art(18, 16, 69, 30),
          'editTarget',
        ) +
          box(
            154,
            47,
            125,
            69,
            '<span style="width:100%"><span class="profileName">' +
              escapeHtml(P.name) +
              '</span><span class="teamIcon"></span>No team<br><span class="calendar">▦</span>' +
              new Date(P.date).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) +
              '</span>',
            'fit',
            'text-align:left;line-height:1.34;overflow-wrap:anywhere;font-size:14px;color:' +
              styleColors[P.style],
          ) +
          box(
            265,
            37,
            67,
            90,
            'Level<br>' + P.level,
            'ink',
            'border-radius:0 0 40px 40px;background:#881064;border:3px solid gold;color:#ffd969;font-size:21px',
          ),
        'blue',
        'background:#353156',
      ) +
      box(
        160,
        350,
        302,
        162,
        box(147, 16, 211, 35, 'Stats', 'ribbon statStrip', 'font-size:21px') +
          seq(3, (i) =>
            box(
              48 + i * 99,
              93,
              91,
              101,
              '<span>' +
                pic([19, 7, 17][i], 41) +
                '<br>' +
                ['One-Shot Win', 'Helps Given', 'Helps Received'][i] +
                '<strong>' +
                [P.wins, 0, 0][i] +
                '</strong></span>',
              'counterWell',
              'font-size:13px',
            ),
          ),
        'cream',
      )
  }
  if (m === 'editProfile') {
    html = shell(
      'Edit Profile',
      462,
      btn(
        'name',
        145,
        85,
        225,
        61,
        pic(preview.avatar, 53) +
          badgeArt(preview, 46) +
          '<span class="profileName fit">' +
          escapeHtml(preview.name) +
          '</span>' +
          pic(18, 25),
        'btn',
        'border-color:' + frames[preview.frame] + ';color:' + styleColors[preview.style],
      ) +
        seq(4, (i) =>
          btn(
            'edit.' + i,
            34 + i * 72,
            142,
            68,
            37,
            ['Avatar', 'Frame', 'Badge', 'Style'][i],
            'btn ' + (i === editTab ? 'green' : ''),
            'font-size:14px',
          ),
        ) +
        box(
          143,
          273,
          264,
          196,
          seq(9, (i) =>
            btn(
              'look.' + i,
              45 + (i % 3) * 85,
              33 + 62 * ((i / 3) | 0),
              66,
              54,
              i > 3
                ? pic(10, 26)
                : editTab === 3
                  ? '<span style="color:' + styleColors[i] + '">Aa</span>'
                  : pic(editTab === 0 ? icons[i] : editTab === 2 ? [4, 1, 3, 7][i] : preview.avatar, 40),
              'btn ' +
                (i > 3
                  ? 'spent'
                  : preview[editKeys[editTab]] === (editTab === 0 ? icons[i] : i)
                    ? 'chosen'
                    : ''),
              'border:3px solid ' + frames[i % 4],
            ),
          ),
          'cream',
        ) +
        btn('apply', 142, 412, 144, 47, 'Save', 'btn green'),
    )
  }
  if (m === 'name')
    html = shell(
      'Name',
      230,
      box(142, 101, 235, 46, `<input id="nickname" maxlength="18" value="${escapeHtml(preview.name)}">`) +
        btn('setName', 142, 177, 146, 48, 'Apply', 'btn green'),
    )
  if (m === 'starter' || m === 'noAds') {
    let ad = m === 'noAds',
      key = ad ? 'removeadspack' : 'starter_pack'
    html =
      box(
        160,
        y,
        288,
        470,
        box(
          141,
          8,
          291,
          54,
          ad ? 'Remove Ads' : 'Starter Pack',
          'ribbon offerBanner',
          'background:#d30a44;border-color:gold',
        ) +
          (ad
            ? pile(5, 140, 115, 1.73) +
              art(16, 141, 77, 69) +
              seq(3, (i) =>
                box(
                  140,
                  183 + 36 * i,
                  235,
                  31,
                  art([16, 16, 17][i], 17, 14, 25) +
                    ['Remove Fullscreen Ads', 'Remove Banner Ads', 'Reward Ads still available'][i],
                  'plaque',
                  'padding-left:24px',
                ),
              )
            : box(
                140,
                161,
                274,
                234,
                pic('scooter', 272, 262),
                'cream',
                'overflow:hidden;background:white url(assets/garden.webp) center/cover',
              ) + close(264, 9)) +
          box(140, 333, 266, 93, bundle(key, 252), 'ribbon ' + (ad ? 'ocean' : 'berry')) +
          (ad ? '' : box(24, 289, 42, 42, discount, 'deal')) +
          btn('buy.' + key, 140, 413, 165, 57, price(key), 'btn green'),
        'panel',
        'border-color:#b6083a;background:#342389',
      ) +
      (ad
        ? btn('close', 160, y + 260, 289, 37, "I'll Stick with Ads for Now", 'under', 'font-size:17px')
        : '')
  }
  if (m === 'purchase' || m === 'rewards') {
    const earned = m === 'rewards',
      i = packs.indexOf(offer)
    const tray = box(142, earned ? 246 : 100, 268, 103, bundle(offer), 'cream')
    const heading = packNames[i] || 'Gold'
    html = earned
      ? shell(
          'Rewards',
          394,
          box(142, 114, 210, 167, '', 'rays') +
            art(pack(offer).gold && i >= 7 ? 'reward' : i === 1 ? 16 : 17, 142, 112, 132, 126, 'unwrap') +
            tray +
            btn('collect', 142, 341, 182, 54, 'Claim', 'btn green'),
          292,
          y,
          false,
        )
      : shell(
          heading,
          244,
          tray + btn('confirmOffer', 142, 195, 208, 53, full ? 'Preview rewards' : price(offer), 'btn green'),
        )
  }
  if (m === 'purchaseFail' || m === 'info')
    html = shell(
      m === 'info' ? info : 'Shop',
      228,
      box(
        142,
        96,
        260,
        99,
        m === 'info' ? 'Unavailable offline.' : 'Purchases are unavailable offline. No charge was made.',
        'cream',
      ) + btn('close', 142, 180, 133, 46, 'OK', 'btn green'),
    )
  modalEl.innerHTML = cover(html, 'scrim', m === 'profile' ? 'background:#000e' : '')
  if (m === 'purchase') {
    const wait = document.createElement('div')
    wait.className = 'cover waiting'
    modalEl.append(wait)
    wait.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).onfinish = () => wait.remove()
  }
  if (m === 'rewards') {
    snd('bonus')
    const panel = modalEl.querySelector('.panel')
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      const spark = document.createElement('span')
      spark.className = 'pos glimmer'
      spark.style.cssText = pos(142 + Math.cos(a) * 84, 114 + Math.sin(a) * 72, 12, 14)
      spark.textContent = '✦'
      panel.append(spark)
      spark.animate(
        [
          { opacity: 0, scale: 0.25 },
          { opacity: 1, scale: 1.2 },
          { opacity: 0, scale: 0.6, translate: '0 -8px' },
        ],
        { duration: 620, delay: 150 + (j % 3) * 70, fill: 'both' },
      ).onfinish = () => spark.remove()
    }
    modalEl.querySelectorAll('.item').forEach((el, i) =>
      el.animate(
        [
          { translate: '0 -55px', scale: 0.2, opacity: 0 },
          { translate: '0 3px', scale: 1.12, opacity: 1 },
          { translate: '0 0', scale: 1 },
        ],
        { duration: 260, delay: 260 + i * 48, fill: 'backwards' },
      ),
    )
  }
  if ($('nickname')) $('nickname').focus()
  if (modalEl.querySelector('.whole')) {
    modalEl
      .querySelector('.whole')
      .animate([{ opacity: 1 }, { opacity: 0 }], { delay: 900, duration: 90, fill: 'forwards' })
    modalEl.querySelector('.broken').animate(
      [
        { opacity: 0, scale: 1.25 },
        { opacity: 1, scale: 1 },
      ],
      { delay: 939, duration: 180, fill: 'backwards' },
    )
  }
  fitLabels()
}
// Only the practice profile can simulate an entitlement. The modal owns the
// receipt until collection, and is removed synchronously before another tap.
function collectBundle() {
  if (modal !== 'rewards') return
  const packInfo = pack(offer)
  const items = Array.from(modalEl.querySelectorAll('.item img'), (el) => {
    const r = el.getBoundingClientRect(),
      root = app.getBoundingClientRect()
    return {
      icon: +el.parentNode.dataset.icon,
      x: (r.left + r.width / 2 - root.left) / view,
      y: (r.top + r.height / 2 - root.top) / view,
    }
  })
  const start = P.gold
  if (full) {
    P.gold += packInfo.gold
    P.stock = P.stock.map((n) => n + packInfo.eachOfThree)
    if (packInfo.infiniteHours)
      P.unlimitedUntil =
        Math.max(P.unlimitedUntil || 0, P.date + 86400000, Date.now()) + packInfo.infiniteHours * 3600000
    if (packInfo.removeAds) P.removeAds = true
    save()
  }
  const total = P.gold
  modal = ''
  pop()
  const fx = document.createElement('div')
  fx.className = 'cover receipt'
  fx.innerHTML = wallet(47, 57, false, start)
  effects.append(fx)
  const amount = fx.querySelector('.fit')
  const collect = async () => {
    await Promise.all(
      items.flatMap(({ icon, x, y }, j) => {
        const gold = icon === 6
        return Array.from({ length: gold ? 12 : 1 }, (_, i) => {
          const el = document.createElement('div')
          el.className = 'pos'
          el.style.cssText = pos(x, y, 30, 30)
          el.innerHTML = pic(gold ? 5 : icon, 30)
          fx.append(el)
          const dest = gold ? 20 : icon === 7 ? 221 : icon === 16 ? 270 : 85 + (icon - 11) * 75
          const land = icon >= 11 && icon <= 13 ? H - 35 : 57
          return el
            .animate(
              [
                { translate: '0 0', scale: 1 },
                { translate: ((i % 5) - 2) * 14 + 'px -50px', scale: 1.17, offset: 0.34 },
                { translate: dest - x + 'px ' + (land - y) + 'px', scale: 0.63 },
              ],
              { duration: 640, delay: j * 54 + i * 38, easing: 'ease-in' },
            )
            .finished.then(() => {
              el.remove()
              if (!fx.isConnected) return
              if (gold) {
                amount.textContent = start + Math.round(((total - start) * (i + 1)) / 12)
                snd('coin')
              } else snd('ok')
            })
        })
      }),
    )
    await fx.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 240, duration: 180 }).finished
    fx.remove()
  }
  collect()
}
