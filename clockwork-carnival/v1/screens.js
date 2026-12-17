let view = '',
  stack = [],
  sel = 0,
  tin = 0,
  stress = false,
  quick = false,
  tab = 2,
  book = 0,
  pending = null,
  team = [],
  teamOpts = [],
  opp = [],
  pauseAt = 0,
  emoteAt = -9999,
  showId = '',
  frameCount = 0
const html = (a, fn) => a.map(fn).join(''),
  fmt = (n) => Number(n).toLocaleString('en-US'),
  safe = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const img = (i, w = 32) =>
  i >= 96
    ? `<i class="art finale" style="--size:${w}px;background-position:${((i - 96) % 5) * 25}% ${Math.floor((i - 96) / 5) * 25}%"></i>`
    : `<i class="art ${i >= 64 ? 'elite' : ''}" style="--size:${w}px;background-position:${((i % 8) * 100) / 7}% ${(Math.floor((i % 64) / 8) * 100) / (i >= 64 ? 3 : 7)}%"></i>`
const B = (action, label, cls = '') => `<button class="${cls}" data-a="${action}">${label}</button>`,
  go = (v, l, c = '') => B('go ' + v, l, c),
  pop = (v, l, c = '') => B('pop ' + v, l, c),
  cross = () => B('back', '×', 'x'),
  row = (...a) => `<div class="row">${a.join('')}</div>`,
  section = (s) => `<h3>${s}</h3>`,
  big = (s) => `<h1>${s}</h1>`,
  small = (s) => `<small>${s}</small>`,
  grid = (s, n = 4) => `<div class="grid" style="--cols:${n}">${s}</div>`,
  bar = (p, n, l = '') =>
    `<div class="bar"><span style="width:${clamp(p / n, 0, 1) * 100}%"></span><b>${l || fmt(p) + ' / ' + fmt(n)}</b></div>`
const name = (id) => (stress ? 'İğneci Şövalye' : U[id]?.name || 'Toy'),
  currency = (k) => ({ Coin: 32, Gem: 33, Chip: 35, Dice: 45 })[k] ?? 36,
  owned = (id) => P.lv[id] > 0,
  scenery = (i) => `<img class="venue" src="art/v${i}.webp">`,
  tr = (a, b) => (P.lang === 'Türkçe' || stress ? b : a)
function wallet() {
  return `<header>${html(
    [
      ['command', 34, P.xp + '/' + (D.command[level()]?.Points || '★')],
      ['shopMoney', 33, fmt(P.Gem)],
      ['shopMoney', 32, fmt(P.result && !P.result.presented && !P.result.rank ? P.result.old : P.Coin)],
      ['boost', 35, fmt(P.Chip)],
    ],
    ([route, id, value]) =>
      B(
        'nav ' + route,
        img(id, 25) +
          `<span class="value ${stress || value.length > 7 ? 'long' : ''}">${stress ? '9,999,999,999' : value}</span>`,
        'wallet',
      ),
  )}</header>`
}
let tabs = ['shop', 'collection', 'home', 'clan', 'ranked']
function nav() {
  return `<nav>${html(tabs, (v, i) => B('tab ' + v, img([44, 45, 46, 56, 47][i], tab === i ? 47 : 37) + `<b>${[tr('Shop', 'Dükkan'), tr('Troupe', 'Takım'), tr('Battle', 'Savaş'), tr('Club', 'Kulüp'), tr('Ranked', 'Lig')][i]}</b>`, (tab === i ? 'active' : '') + ((i === 0 && (!P.daily?.StoreGem || !P.daily?.FreeCoin)) || (i === 1 && T.some((t) => owned(t.type) && P.bits[t.type] >= price(t.type).bits)) ? ' alert' : '')))}</nav>`
}
function socketButtons() {
  const indexes = seq(P.tins.length)
  const slots = (P.daily?.home || seq(4).map((index) => ({ index }))).map((slot) => {
    const i = slot.ready && !slot.claimed ? P.tinKeys?.findIndex((x) => x?.serial === slot.serial) : -1
    if (i >= 0) indexes.splice(indexes.indexOf(i), 1)
    return { slot, i }
  })
  return html(slots, ({ slot, i }) => {
    if (i < 0 && indexes.length) i = indexes.shift()
    if (i >= 0) return B('tin ' + i, img(40 + P.tins[i], 43) + '✓', 'ready')
    return B('slotInfo', img(40, 27) + small(slot.claimed ? '✓' : slot.index + 1 + ' W'), 'vacant')
  })
}
function home() {
  let i = P.arena,
    v = D.venues[i],
    amt = D.venues[i + 1]?.start || 6420,
    ready = P.tins.length
  return `<div class="home">
 <div class="makers">${pop('profile', img(P.avatar, 42) + `<span>${safe(P.name)}<small>${tr('Maker', 'Usta')} ${level()} · <b class=scoreCount>${P.tickets}</b></small></span>`, 'badge')}${pop('passTrack', img(37, 23) + '<b class=passCount>' + (P.played >= 3 ? 'Pass' : Math.min(3, P.played + 1) + '/3') + '</b>')}${go('league', img(47, 32))}${pop('settings', control(9, 30))}</div>
 <div class="mini">${B('arena -1', '‹', 'prev')}${B('arena 1', '›', 'next')}${go('road', scenery(i) + `<div class="cast">${html(P.deck, (id, j) => `<span style="--j:${j}">${img(formArt(U[id], P.lv[id] >= 10 ? 2 : P.lv[id] >= 5 ? 1 : 0), j === 1 ? 88 : 65)}</span>`)}</div>`, 'theatre')}
 ${P.roadReady ? B('claimRoad', img(4, 44) + tr('Claim', 'Al') + control(0, 26), 'marker') : ''}
 ${go('road', img(36, 38) + bar(P.tickets, amt) + `<strong>${i + 1} · ${v.name}</strong>`, 'midway')}</div>
 <div class="sockets">${socketButtons()}</div>
 <div class="lever">${B(P.roadReady ? 'go road' : ready ? 'tin 0' : 'start', P.roadReady ? 'Claim • 50' : ready ? tr('Open tin', 'Kutuyu aç') : tr('Battle', 'Savaşa başla'), 'green huge')}${pop('settings', mode === 'power' ? 'Full Power' : 'Campaign', 'mode')}</div>
 </div>`
}
function hearts(side, final = false) {
  return html(
    seq(4),
    (i) =>
      `<span class="${i < M.hp[side] ? '' : final && i === 0 ? 'draining' : 'spent'}">${img(side ? 37 : 38, 24)}</span>`,
  )
}
function tray(c, i) {
  let t = U[c.base],
    art = formArt(t, t.forms.indexOf(c.cardEffect === 2 ? c.parent : c.UnitType)),
    n = c.cardEffect === 0 ? c.MinAmount : 1
  let label = ['+' + c.MinAmount, tr('Upgrade', 'Geliştir'), '×' + c.Multiplier, tr('Merge', 'Birleştir')][
    c.cardEffect
  ]
  return B(
    'pick ' + i,
    `<div class="shine"></div><b class="pickLevel">L${P.lv[c.base]}</b><div class="stars">${'✦'.repeat(1 + t.g.Rarity)}</div><div class="cluster n${Math.min(n, 3)}">${html(seq(Math.min(n, 3)), () => img(art, Math.min(n === 1 ? 89 : 63, 88)))}</div><div class="label"><strong>${label}</strong><span>${name(c.base)}</span></div>`,
    'choice eff' + c.cardEffect + ' pos' + i,
  )
}
function hud() {
  let m = M
  if (m.state === 'versus') return finalHeart(m)
  return `<div class="score">${pop('profile', img(P.avatar, 29) + safe(P.name) + ' · ' + (M.ranked ? P.elo : P.tickets), 'me')}${pop('opponent', m.profile.rating + ' · ' + m.rival + img(U[m.decks[1][0]].art, 28), 'them')}${B('pause', 'Ⅱ', 'stopKey')}<div class="hearts">${hearts(0)}</div><div class="hearts red">${hearts(1)}</div></div>
 <div class="pitbar">${B('sound', P.audio ? '♫' : '×', 'sound')}</div>
 <div id="action">${phase()}</div>
 <div class="footer">${pop('emotes', '•••', 'chat')}${P.cues.some(Boolean) ? pop('cast', img(60, 30), 'cue') : ''}<div class="clock"><b>${m.state === 'draft' ? (m.step ? m.step + ' / 3' : 'Repair') : 'Round ' + m.round}</b>${bar(m.state === 'draft' ? D.config[6].waitForSeconds - m.timer : 30, 30, ' ')}</div>${B('eye', control(3, 35), 'eye')}</div>`
}
function control(i, w) {
  return `<i class="art control" style="--size:${w}px;background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></i>`
}
function phase() {
  let m = M
  if (m.state === 'draft' || m.state === 'pick')
    return `<div class="dealing">${m.round === 1 && m.step === 1 && P.played === 0 ? '<div class="finger">' + control(0, 41) + '</div>' : ''}<div class="prompt">${!m.step ? tr('Repair pick!', 'Onarım seçimi') : m.round === 1 && m.step === 1 ? tr('Choose a performer!', 'Bir oyuncu seç!') : tr('Wind up your troupe!', 'Takımını kur!')}</div><div class="hand">${html(m.hand, tray)}</div></div>`
  if (m.state === 'countdown') return big('Round ' + m.round)
  if (m.state === 'fight') return big(tr('Fight!', 'Başla!'))
  return big(m.loser === 0 ? 'Heart lost' : m.loser === 1 ? 'Round won!' : 'Draw')
}
function finalHeart(m) {
  return `<div class="finalHeart">${wallet()}
  <div class="versusTop">${img(U[m.decks[1][0]].art, 90)}<h2>${m.rival}</h2><section>${hearts(1, true)}</section></div>
  <div class="versusBottom"><section>${hearts(0, true)}</section><h2>${safe(P.name)}</h2>${img(P.avatar, 90)}</div>
  <div class="heartMeter">${img(37, 37)}${bar(Math.min(3, P.played), 3, 'Carnival pass')}</div>
  ${html(seq(7), (i) => `<span class="heartRain" style="--i:${i};--dx:${(i - 3) * 32}px">${img(37, 24)}</span>`)}
  ${B('pause', 'Ⅱ', 'endPause')}</div>`
}
function pairing() {
  return `<div class="duel"><div class="roulette"><div class="roll">${html(T.slice(0, 9), (t) => img(t.art, 76))}</div>
    <h2>Finding a rival •••</h2></div>
    <div class="arrive">${img(M ? U[M.decks[1][0]].art : 9, 88)}<h2>${M?.rival || 'Rival'}</h2>${small('★ ' + (M?.profile.rating ?? P.elo))}</div>
    ${big('VS')}${row(img(P.avatar, 95))}<h2>${safe(P.name)}</h2>${small('★ ' + (view === 'rankPair' ? P.elo : P.tickets))}</div>`
}
function tile(id, act = 'unit', compact = false) {
  let t = U[id],
    lv = P.lv[id],
    p = price(id),
    ok = lv && P.bits[id] >= p.bits
  let lock = t.tickets ?? t.road ?? 'Lv 10',
    equipped = [...P.deck, ...P.cues].includes(id)
  return B(
    act + ' ' + id,
    `<b class="corner">${lv ? 'L' + lv : '◆'}</b>${equipped && !compact ? '<b class="check">✓</b>' : ''}${img(t.art, compact ? 49 : 58)}<span>${name(id)}</span>${lv ? bar(P.bits[id], p.bits || 1, p.bits ? P.bits[id] + '/' + p.bits : 'MAX') : small(t.availability === 2 ? 'Pass' : typeof lock === 'string' ? lock : lock + ' tickets')}`,
    `tile rarity${t.g?.Rarity || 0} ${lv ? '' : 'locked'} ${ok ? 'can' : ''}`,
  )
}
function sockets(spell = false, replace = false) {
  return grid(
    html(seq(spell ? 3 : 4), (i) => {
      let id = (spell ? P.cues : P.deck)[i],
        lock = spell && i >= slots()
      return id != null
        ? tile(id, replace ? 'slot' + i : spell ? 'unit' : 'equipped', true)
        : B(
            lock ? 'lock ' + i : replace ? 'slot' + i : 'pop empty',
            lock ? '◆ Lv ' + socketLevels[i] : '＋',
            'slot',
          )
    }),
    spell ? 3 : 4,
  )
}
function collection(sp) {
  let a = sp ? C : flow.collectableUnitTypes.map((id) => U[id])
  return `<div class="shelf">${row(go('collection', tr('Performers', 'Oyuncular'), !sp ? 'gold' : ''), go('spells', tr('Cues', 'Büyüler'), sp ? 'gold' : ''))}${sockets(sp)}${section((sp ? 'Cue tray' : 'Toy collection') + '　' + a.filter((t) => owned(t.type)).length + ' / ' + a.length)}</div><div class="inventory scroll">${grid(html(a, (t) => tile(t.type)))}</div>`
}
function strip(a) {
  return `<div class="strip">${html(a, ([k, v]) => `<div>${small(k)}${v}</div>`)}</div>`
}
function detail(which) {
  let t = U[sel],
    sp = !!t.raw,
    lv = P.lv[sel],
    l = lv || t.price.start,
    p = price(sel),
    mp = P.mp[sel],
    action =
      owned(sel) && !(sp ? P.cues : P.deck).includes(sel)
        ? pop(sp ? 'spellEquip' : 'equip', 'Equip', 'green')
        : ''
  let z = sp ? null : performerStats(sel, l),
    up = lv < 15 && lv ? B('upgrade', img(32, 23) + fmt(p.coins) + tr(' • Upgrade', ' • Geliştir'), 'green') : ''
  let lock = sp
    ? t.road
      ? t.road + ' tickets'
      : 'Commander 10'
    : t.availability === 2
      ? 'Season pass'
      : t.tickets <= P.best
        ? 'Available in tins'
        : t.tickets + ' tickets'
  let top = `<div class="portrait"><div><h2>${name(sel)}</h2>${small(lv ? 'Level ' + lv : 'Locked • ' + lock)}${small(sp ? 'Cue • ' + t.raw.Charge + ' charges' : rarities[t.g.Rarity])}${action}</div>${img(t.raw ? t.art : formArt(t, lv >= 10 ? 2 : lv >= 5 ? 1 : 0), 139)}</div>`
  if (sp)
    return (
      top +
      section('Effects') +
      `<p>${cueInfo[sel - 120]}</p>` +
      strip([
        ['Effect 1', +curve(t.raw.Effect1, l).toFixed(2)],
        ['Effect 2', +curve(t.raw.Effect2, l).toFixed(2)],
        ['Charges', t.raw.Charge],
      ]) +
      (lv
        ? bar(P.bits[sel], p.bits || 1, p.bits ? 'Fragments ' + P.bits[sel] + '/' + p.bits : 'MAX') + up
        : '')
    )
  if (which === 'ability') {
    return (
      section(tr('Skill', 'Yetenek') + ' • ' + name(sel)) +
      small(acts[t.art]) +
      '<b>' + tr('Level 1 base stats', '1. seviye temel değerler') + '</b>' +
      grid(html(t.forms, (f, i) =>
        `<div>${img(formArt(t, i), 64)}${small(tr('Form ', 'Biçim ') + (i + 1))}
        <span>♥ ${Math.trunc(forms[f].hp1)}</span><span>⚔ ${forms[f].damage1}</span></div>`
      ), 3) +
      B('actBack', tr('Back to stats', 'Değerlere dön'), 'gold')
    )
  }
  let tabs = row(
    B('sheet detail', tr('Stats', 'Değerler'), which === 'detail' ? 'gold' : ''),
    B('sheet mastery', tr('Mastery', 'Ustalık'), which === 'mastery' ? 'gold' : ''),
  )
  if (which === 'mastery') {
    const next = t.track.find((x) => x.gate > mp)
    return (
      top +
      tabs +
      `<div class="tape">
        ${B('advance -1', '‹')}
        <div class="scroll">${html(t.track, (x, i) =>
          B('gate ' + i, img(x.kind === 'Coin' ? 32 : t.art, 44) +
            `<span>${fmt(x.gate)} ${mp >= x.gate ? '✓' : ''}<small>${masterLabel(x)}</small></span>`,
            mp >= x.gate ? 'green' : x === next ? 'gold' : '')
        )}</div>
        ${B('advance 1', '›')}
      </div>` +
      bar(mp, next?.gate || t.track.at(-1).gate) +
      (next
        ? B('boost', img(35, 25) + '1 • +' + masteryPoints[9] + tr(' mastery', ' ustalık'), 'gold')
        : '<b class="mastered">' + tr('Mastery complete', 'Ustalık tamamlandı') + '</b>')
    )
  }
  return (
    top +
    tabs +
    strip([
      [tr('Health', 'Can'), Math.floor(z.hp)],
      [tr('Damage', 'Hasar'), Math.floor(z.display)],
      [tr('Range', 'Menzil'), forms[sel].range],
      [tr('Speed', 'Hız'), forms[sel].speed],
      [tr('Hit speed', 'Vuruş süresi'), forms[sel].displaySeconds + 's'],
      [tr('Level', 'Seviye'), l],
    ]) +
    `<div class="skillLink">${small(acts[t.art])}${pop('ability', tr('Skill', 'Yetenek') + ' ›')}</div>` +
    (lv ? bar(P.bits[sel], p.bits || 1, p.bits ? tr('Fragments ', 'Parçalar ') + P.bits[sel] + '/' + p.bits : 'MAX') + up : '')
  )
}
const acts = [
  'Braces behind a shield in close combat.',
  'Fires arcing confetti from the back line.',
  'Springs ahead and strikes in quick succession.',
  'Explodes on contact and hits nearby targets.',
  'Lobs a heavy shell across the floor.',
  'Slips behind enemy lines.',
  'Merge three into one, then two into one.',
  'Towering melee brawler.',
  'Spills ink on contact.',
  'Releases a swarm of wind-up drones.',
  'Drills into the opposing line.',
  'A single long-range shot from across the stage.',
  'A heavy shell soaks up blows.',
  'Launches sparks at midrange.',
  'Reaches past the front with a pike.',
  'Takes over a weakened toy.',
  'Fires a cylinder of six shots.',
  'Repairs itself with a quarter of damage dealt.',
  'Jumps behind the rival troupe.',
  'Turns a weakened rival into an ally.',
  'Projectiles deal extra damage over time.',
  'Throws an explosive cap.',
  'Builds small mechanical helpers.',
  'Spins out clockwork spiderlings.',
  'Short bursts of fire splash nearby rivals.',
  'Pulls a rival close and stuns it.',
]
const cueInfo = [
  'Add five marching toys.',
  'Add five dart throwers.',
  'Shock a group of rivals.',
  'Increase damage for selected performers.',
  'Strike a cluster with a meteor.',
  'Rain ribbons on the opposing line.',
  'Scatter hidden charges.',
  'Build five sentry towers.',
  'Call five puppets.',
  'Survivors multiply each round.',
  'Reduce incoming damage.',
  'Trade speed for protection.',
  'Advance selected forms for this round.',
  'Return to the stage with partial health.',
  'Leave a pool of ink on defeat.',
  'Explode when defeated.',
]
function pathPage(k) {
  let a = k === 'road' ? D.road : k === 'command' ? D.command : D.milestones,
    p = k === 'road' ? P.best : k === 'command' ? P.xp : P.high,
    n = a.find((x) => x.Points > p)
  return `<div class="trackTop">${cross()}${img(k === 'road' ? 36 : k === 'command' ? 39 : 47, 53)}<h2>${k === 'road' ? 'Midway map' : k === 'command' ? 'Commander ' + level() : 'Ranked prizes'}</h2>${bar(p, n?.Points || p)}${k === 'command' ? pop('commandStats', 'View bonuses') : ''}</div><div class="track scroll">${html(a, (x) => (x.ID === 'UnlockSnail' && P.roadReady ? B('claimRoad', img(4, 63) + '50 · Bell Mortar ' + control(0, 32), 'node now roadGift') : `<div class="node ${x === n ? 'now' : ''} ${x.Points <= p ? 'earned' : ''}">${x['Reward Type'] === 'ArenaUnlock' ? scenery(venue(x.Points)) : ''}<b>${fmt(x.Points)} ${P.receipts[x.ID] ? '✓' : ''}</b><span>${rewardText(x)}</span></div>`))}</div>`
}
function tinInfo() {
  let p = packData(tin)
  return (
    img(40 + tin, 119) +
    section(tiers[tin] + ' tin') +
    small('Fairground ' + (P.arena + 1)) +
    strip([
      ['Distinct', p['Min Unique Units'] + '–' + p['Max Unique Units']],
      ['Fragments', p['Min Total Bits'] + '–' + p['Max Total Bits']],
      ['Gems', 100 * p['Gem Chance'] + '%'],
    ]) +
    html(rarities, (r) =>
      columns(
        r,
        (p[r + ' Chance'] * 100).toFixed(1) + '%',
        small(
          'Unlock ' + (100 * p[r + (r === 'Common' ? ' Unlock  Chance' : ' Unlock Chance')]).toFixed(1) + '%',
        ),
      ),
    ) +
    row(...T.filter((t) => t.availability === 1 && t.tickets <= P.best).map((t) => img(t.art, 26)))
  )
}
function kiosk(k) {
  const [kind, n] = giftValue(k),
    free = k === 'FreeCoin' || k === 'StoreGem'
  return B(
    'gift ' + k,
    img(currency(kind), 25) + (P.daily[k] ? '✓' : fmt(n)),
    P.daily[k] ? '' : free ? 'green' : 'gold',
  )
}
function shop(v) {
  let shortcut = row(
    ...['offers', 'shopPacks', 'shopMoney', 'deals'].map((a, i) =>
      go(a, ['Special', 'Tins', 'Money', 'Daily'][i], v === a ? 'gold' : ''),
    ),
  )
  let list = ''
  if (['shop', 'offers'].includes(v)) {
    let a = D.offers.filter(triggers).sort((a, b) => a.Priority - b.Priority)
    for (let x of a) P.timers[x.ID] ??= clock() + x.Timer * 36e5
    list +=
      B('pop bundleInfo', img(39, 55) + 'No ads' + small('Offline preview'), 'special spotlight') +
      section('Spotlight') +
      html(a.filter((x) => P.timers[x.ID] > clock()).slice(0, v === 'shop' ? 1 : 53), (x) =>
        B(
          'offer ' + D.offers.indexOf(x),
          img(43, 70) +
            `<span>${x.OfferType.replace(/([a-z])([A-Z])/g, '$1 $2')}<small>${Math.ceil((P.timers[x.ID] - clock()) / 36e5)}h • Preview</small></span>`,
          'special',
        ),
      ) +
      pop('bundleInfo', 'Season bundles')
  }
  if (['shop', 'shopPacks'].includes(v))
    list +=
      section('Prize tins') +
      grid(
        html([1, 2, 3], (i) =>
          B('infoTin ' + i, img(40 + i, 85) + tiers[i] + small(img(33, 19) + tinCost(i)), 'product'),
        ),
        3,
      ) +
      B(
        'gift StoreBitPack',
        img(40, 46) + 'Bronze • ' + (dailyLimit('StoreBitPack') - (P.daily.StoreBitPack || 0)) + ' left',
      )
  if (['shop', 'deals'].includes(v))
    list +=
      section('Free today') +
      row(kiosk('FreeCoin'), kiosk('StoreGem')) +
      section('Optional prizes') +
      row(kiosk('StoreCoin'), kiosk('StoreChip'), kiosk('DailyDeal')) +
      section('Daily kiosk') +
      grid(
        html(buildDeals(), (x, i) =>
          B(
            'deal ' + i,
            img(U[x.id].art, 60) + '+' + x.n + small(x.used ? 'Sold' : img(32, 16) + x.cost),
            'product',
          ),
        ),
        3,
      ) +
      pop(
        'refresh',
        P.daily.refresh ? 'Refreshed' : 'Refresh • ' + shopRules.m_DailyDealResetLimit + ' per day',
      )
  if (['shop', 'shopMoney'].includes(v))
    list +=
      section('Exchange') +
      grid(
        html(D.rules.slice(20, 31), (x, i) =>
          B(
            'money ' + i,
            img([32, 33, 35][x.Category] || 32, 62) +
              fmt(
                x.IsArenaBasedReward
                  ? x.RewardMultiplier * D.arenas[P.arena]['Coin Reward For Win']
                  : x.Reward,
              ) +
              small(x.GemCost ? img(33, 16) + x.GemCost : 'Offline'),
            'product',
          ),
        ),
        3,
      )
  if (v === 'offers' && P.result)
    return `<div class="offerReturn">${section(tr('Special offers', 'Özel teklifler'))}${cross()}</div>
      <div class="shop scroll previewList">${list}</div>${B('back', tr('Back to victory', 'Zafere dön'), 'gold previewBack')}`
  return shortcut + '<div class="shop scroll">' + list + '</div>'
}
function rankPage() {
  let l = ladder(),
    j = D.profiles.indexOf(l),
    open = level() >= rankedLevel
  return `<div class="podium">${big('Ranked')}${img(47, 166)}${section(rankName(P.elo))}${open ? bar(P.elo, l.maxElo) + small(P.shield + ' protections • ' + (l.canDemoteFromHere ? 'Demotion possible' : 'Tier floor')) + B('rank', img(32, 26) + l.matchCost + ' • Enter', 'green huge') : bar(P.xp, 5900) + small('Opens at commander level 30')}${row(pop('rules', 'Rules'), go('rankTrack', 'Prizes'), pop('rankCycle', 'Cycle'))}</div>`
}
function volumeControl(key, label) {
  return `<label><span>${label} · <b>${Math.round(100 * P[key])}%</b></span>
    <input type="range" data-key="${key}" min="0" max="1" step=".01" value="${P[key]}"></label>`
}
function makerTabs(current) {
  const tab = (id, icon, label) => B('maker ' + id, icon + label, current === id ? 'gold' : '')
  return `<div class="makerTabs">${tab('profile', img(P.avatar, 30), tr('Maker', 'Usta'))}${tab('settings', control(9, 27), tr('Settings', 'Ayarlar'))}</div>`
}
function league() {
  let a = leagueRows(),
    place = a.findIndex((x) => x.me) + 1
  const score = P.weekScore + (P.weekScore === 1 ? ' win' : ' wins')
  const player = `<span class="leaguePlayer">#${place} • ${safe(P.name)} · ${score}</span>`
  return `<div class="trackTop">${cross()}${img(47, 67)}<h2>${['Copper', 'Silver', 'Gold', 'Prism', 'Rainbow'][P.league]} league</h2>${small('Local standings • ' + (P.week + 7 - day()) + ' days left')}${row(player, pop('leagueRewards', 'Prizes'))}</div><div class="track scroll">${html(a, (x, i) => `<div class="standing ${x.me ? 'earned' : ''}">${i + 1} ${i < 20 ? '▲' : i >= 80 ? '▼' : '·'} ${safe(x.name)} <b>${x.score}</b></div>`)}</div>`
}
function outcome(v) {
  let r = P.result || {
      deck: P.deck,
      win: v !== 'defeat',
      base: 100,
      bonus: 12,
      mp: 10,
      delta: v === 'defeat' ? -15 : 30,
      extra: { id: 1, k: 'Coin', amount: 100, bits: 4 },
    },
    a = r.extra
  if (v === 'masteryResults') return masteryPage(r)
  if (r.rank) return rankOutcome(r)
  const emblem = r.win
    ? img(36, 80)
    : '<img class="spring" src="art/brokenSpring.png" alt="Broken spring">'
  const prize = a
    ? B('previewBonus', `<span>${img(U[a.id].art, 88)}<h2>+${a.bits}</h2>${resourceLabel('UnitBit')}</span>
        <span>${img(currency(a.k), 82)}<h2>+${fmt(a.amount)}</h2>${resourceLabel(a.k)}</span>`, 'previewPrize') +
      B('bonus', r.claimed ? tr('Claimed ✓', 'Alındı ✓') : tr('Claim • Optional', 'Al • İsteğe bağlı'), r.claimed ? '' : 'green')
    : img(40, 100) + small(tr('Daily prizes collected', 'Günlük ödüller alındı'))
  return `<div class="result standard ${r.win ? 'victory' : 'lost'}">
    ${big(r.win ? tr('Victory!', 'Zafer!') : tr('Defeat', 'Yenilgi'))}
    ${row(emblem, `<strong>${r.delta > 0 ? '+' : ''}${r.delta}</strong>`)}
    ${strip([
      [tr('Reward', 'Ödül'), fmt(r.base)],
      [tr('Bonus', 'Bonus'), fmt(r.bonus)],
      [tr('Total', 'Toplam'), img(32, 24) + fmt(r.base + r.bonus)],
    ])}
    <div class="bonus">${section(r.win ? tr('Winner’s tin', 'Zafer kutusu') : tr('Repair prize', 'Onarım ödülü'))}${prize}</div>
    <div class="resultActions">
      ${r.win ? go('offers', img(44, 28) + tr('Offers', 'Teklifler')) : ''}
      ${B('continue', tr('Continue', 'Devam') + ' ›', 'gold')}
    </div></div>`
}

let infoIndex = 0,
  offerIndex = 0,
  chosenSlot = 0,
  shortage = '',
  confirmText = '',
  returnTo = '',
  toastTimer
function popup(v) {
  let t = U[sel],
    r = P.queue[0],
    x = D.offers[offerIndex],
    a = P.reveal || {
      tier: tin,
      drops: [
        { id: 1, amount: 3 },
        { id: 4, amount: 2 },
      ],
    }
  let cap = (title, body, cls = '') =>
    `<article class="${cls}">${cross()}${title ? section(title) : ''}${body}</article>`
  switch (v) {
    case 'pause':
      return cap(
        tr('Intermission', 'Duraklatıldı'),
        `<small id="paused">Round ${M.round}</small>` +
          B('resume', tr('Resume', 'Devam'), 'green') +
          pop('settings', tr('Settings', 'Ayarlar')) +
          (P.result ? B('quit', 'Show result') : pop('surrender', tr('Surrender', 'Pes et'), 'danger')),
        'intermission',
      )
    case 'surrender':
      return cap(
        'Surrender?',
        `<p>Lose this bout and return to the midway?</p>` +
          row(B('back', 'Keep playing'), B('quit', 'Surrender', 'danger')),
      )
    case 'emotes':
      return cap(
        '',
        row(...['Bravo!', 'Hello!', 'Oops!', 'Encore!'].map((s, i) => B('say ' + i, s))),
        'emotes',
      )
    case 'cast':
      return cap(
        'Choose a cue',
        small('Round draw • Use before the bell') +
          html(M.draw ? [M.draw] : [], (id) =>
            B('cast ' + id, img(U[id].art, 49) + name(id) + ' ×' + (M.charges[id] || 0)),
          ) +
          (!M.draw ? 'No charges left' : ''),
      )
    case 'actions':
      return cap(
        name(sel),
        img(t.art, 158) +
          row(
            pop(t.raw ? 'spellInfo' : 'detail', 'Info'),
            owned(sel) && ![...P.deck, ...P.cues].includes(sel)
              ? pop(t.raw ? 'spellEquip' : 'equip', 'Equip', 'green')
              : '',
          ) +
          (!owned(sel)
            ? small(
                t.availability === 2
                  ? 'Season exclusive'
                  : (t.tickets || t.road || 0) > P.best
                    ? 'Midway • ' + (t.tickets || t.road) + ' tickets'
                    : t.commander
                      ? 'Commander level 10'
                      : 'Available in prize tins',
              )
            : ''),
      )
    case 'empty':
      return cap('Empty socket', img(60, 93) + small('Choose an owned cue in your collection to equip it.'))
    case 'equip':
    case 'spellEquip':
      return cap(
        'Choose a slot',
        sockets(v === 'spellEquip', true) +
          B('cancelEquip', tr('Cancel', 'İptal')) +
          img(t.art, 123) +
          small(name(sel)) +
          small(
            P.guide === sel
              ? 'Try replacing Spring Ace in slot 3'
              : tr('Hold a slot to preview removing its toy', 'Boş yuva için basılı tut'),
          ),
        'wide equipment' + (P.guide === sel ? ' guided' : ''),
      )
    case 'ability':
      return `<article class="actPanel">${B('actBack', '×', 'x')}${detail(v)}</article>`
    case 'detail':
    case 'mastery':
      return `<article class="wide dossier ${v}">${B('closeSheet', '×', 'x')}${detail(v)}</article>`
    case 'spellInfo':
      return cap('', detail(v), 'wide')
    case 'upgrade':
    case 'spellUpgrade':
      return upgradePage(t)
    case 'milestone': {
      let g = t.track[infoIndex],
        c = pools[sel + 'Early'].find((y) => y.label === g.value),
        u = c?.UnitRequirements[0]
      return cap(
        'Mastery ' + (infoIndex + 1),
        img(t.art, 115) +
          section(masterLabel(g)) +
          small(
            g.gate +
              ' points' +
              (u
                ? ' • Form ' + (t.forms.indexOf(u.UnitType) + 1) + ' × ' + u.MinAmount + '–' + u.MaxAmount
                : ''),
          ) +
          small('Advance price field ' + g.quote + ' • Currency unconfirmed'),
      )
    }
    case 'washerLesson':
      return cap(
        'Mastery washers',
        img(35, 102) +
          section('+' + tutorial.chipAmount + ' washers') +
          small(
            'Spend one washer on a performer to add ' +
              masteryPoints[9] +
              ' mastery points. Choose a performer in your collection.',
          ) +
          B('lessonDone', 'Got it', 'green'),
      )
    case 'boost':
      return cap(
        'Mastery washers',
        img(35, 90) +
          small('Use one washer for 10 mastery points on a performer’s mastery page.') +
          B('gift ChipPackPopup', 'Daily • ' + giftValue('ChipPackPopup')[1] + ' washers'),
      )
    case 'pack':
      return sealedTin(a)
    case 'packFlip':
      return singlePrize(a)
    case 'packReveal':
    case 'bronze':
      return prizeFan(a)
    case 'packInfo':
      return cap(
        tr('Inside the tin', 'Kutu içeriği'),
        `<div class="odds scroll">${tinInfo()}</div>` +
          (tin ? B('buyTin', img(33, 26) + tinCost(tin), 'green') : ''),
        'tinInfo',
      )
    case 'confirm':
    case 'adPreview':
    case 'dailyBonus':
      return cap(
        v === 'confirm' ? 'Confirm' : 'Optional reward',
        (v === 'adPreview' && P.result?.extra
          ? row(img(U[P.result.extra.id].art, 78), img(currency(P.result.extra.k), 78))
          : img(v === 'confirm' ? 32 : 36, 91)) +
          `<p>${confirmText || 'Confirm this local reward?'}</p>` +
          (v !== 'confirm' ? small('Offline preview • No ads or charges') : '') +
          row(B('back', 'Cancel'), B('yes', 'Confirm', 'green')),
        v === 'adPreview' ? 'optionalPreview' : '',
      )
    case 'shortage':
      return cap('More needed', img(32, 80) + small(shortage || 'Earn prizes in bouts and on the midway.'))
    case 'refresh':
      return cap(
        'New deals?',
        small('Replace today’s offers. One refresh each day.') + B('refresh', 'Refresh', 'green'),
      )
    case 'dealPopup':
      return cap(
        'Kiosk special',
        img(43, 124) +
          html([1, 2, 3, 4], (j) => (x['Type' + j] ? offerLine(x['Type' + j], x['Amount' + j]) : '')) +
          small('Available for ' + x.Timer + ' hours • Purchases offline'),
      )
    case 'bundleInfo':
      return cap(
        'Season bundles',
        img(36, 100) +
          html(D.config[5].m_PassDatas.valueData, (x, i) =>
            columns(
              ['Pocket', 'Grand', 'Deluxe', 'Quiet'][i],
              x.DurationDays + tr(' days', ' gün'),
              tr('Offline', 'Çevrimdışı'),
            ),
          ),
      )
    case 'pass':
      return cap(
        'Carnival pass',
        img(25, 135) +
          grid(
            html(
              [
                ['New toy', 25],
                ['85 bits', 34],
                ['9', 40],
                ['12', 41],
                ['18', 42],
                ['27', 43],
                ['500', 33],
                ['22,500', 32],
                ['200', 35],
              ],
              ([n, i]) => `<div>${img(i, 43)}${small(n)}</div>`,
            ),
            3,
          ) +
          small('Preview • TRY 344.99 • Purchases offline') +
          pop('passTrack', 'See tracks'),
      )
    case 'passTrack':
    case 'passEnd':
      if (P.season?.Rows?.length) {
        let s = P.season,
          rows = seasonRows(s),
          end = Date.parse(s.EndUtcOverride) || Date.parse(s.StartUtc) + s.DurationDays * 86400000
        return cap(
          clock() >= end ? 'Season ended' : seasonActive(s) ? 'Carnival pass' : 'Upcoming season',
          small(P.passHearts + ' hearts • ' + new Date(end).toLocaleDateString()) +
            html(rows, (r) =>
              row(
                r.Hearts + ' ♥',
                r.Free && r.Free.length !== 0 ? 'Free' : '–',
                r.Paid && r.Paid.length !== 0 ? 'Premium' : '–',
                r.Hearts > P.passHearts ? '◆' : '✓',
              ),
            ) +
            small('Endless • ' + s.EndlessRewardEveryHearts + ' hearts') +
            B('tracks', 'Claim • ' + passClaims(s, P.premium).length, 'green'),
        )
      }
      return cap(
        v === 'passEnd' ? 'Season ended' : 'Carnival pass',
        img(36, 106) +
          small('No local season schedule') +
          grid('<div class="slot">Free<br>◆</div><div class="slot">Premium<br>◆</div>', 2) +
          small('Endless prizes • Locked') +
          pop('pass', 'Preview'),
      )
    case 'profile':
    case 'opponent': {
      let me = v === 'profile'
      return cap(
        me ? safe(P.name) : M.rival,
        (me ? makerTabs(v) : '') +
          img(me ? P.avatar : 37, me ? 84 : 102) +
          small(me ? 'Commander ' + level() : 'Simulated rival') +
          row(...(me ? P.deck : M.decks[1]).map((id) => img(U[id].art, 50))) +
          (me
            ? strip([
                ['Bouts', P.played],
                ['Wins', P.wins],
                ['Losses', P.played - P.wins],
                ['Win rate', Math.round((100 * P.wins) / Math.max(1, P.played)) + '%'],
                ['Best', P.best],
                ['Rating', P.elo],
                ['Toys', T.filter((x) => owned(x.type)).length],
                ['Titles', P.tags.length],
                ['Tickets', P.tickets],
              ]) +
              row(pop('edit', 'Name'), pop('avatar', 'Portrait'), pop('background', 'Color')) +
              B('back', tr('Close', 'Kapat'), 'danger')
            : ''),
        me ? 'makerPanel' : '',
      )
    }
    case 'settings':
      return cap(
        tr('Settings', 'Ayarlar'),
        makerTabs(v) +
          volumeControl('audio', tr('Effects', 'Efektler')) +
          volumeControl('music', tr('Music', 'Müzik')) +
          row(B('vibe', 'Haptics ' + (P.vibe ? '✓' : '×')), B('sound', P.audio ? 'Mute' : 'Unmute')) +
          row(pop('language', 'Language'), pop('privacy', 'Data'), pop('info', 'Help')) +
          small(dirty ? 'Save failed' : 'Saved locally • ' + (P.full ? 'Full Power' : 'Campaign')) +
          B('switch', P.full ? 'Back to campaign' : 'Full Power • Tam Güç', 'gold') +
          B('late', 'Draft pool • ' + (P.late ? 'Late' : 'Early')) +
          B('back', tr('Close', 'Kapat'), 'danger'),
        'makerPanel settingsPanel',
      )
    case 'edit':
      return cap(
        'Maker name',
        `<input id="nickname" value="${safe(P.name)}" maxlength="15">` + B('rename', 'Save', 'green'),
      )
    case 'avatar':
      return cap(
        'Portrait',
        grid(html(P.avatars, (i) => B('avatar ' + i, img(i, 46), P.avatar === i ? 'gold' : ''))) +
          small('Collect more portraits through mastery.'),
      )
    case 'background':
      return cap(
        'Workshop color',
        row(...['Sea', 'Berry', 'Pine'].map((s, i) => B('color ' + i, s, ['', 'danger', 'green'][i]))),
      )
    case 'privacy':
      return cap(
        'Your data',
        small(
          'Stored on this device in two independent saves. No login, tracking, purchases or external services.',
        ) +
          small('Campaign and Full Power retain separate progress.') +
          B('save', 'Save now'),
      )
    case 'language':
      return cap(
        'Language',
        B('lang English', 'English') +
          B('lang Türkçe', 'Türkçe • ğ ş ı İ ö ü ç') +
          small('Turkish preview for primary controls.'),
      )
    case 'info':
      return cap(
        'How to play',
        img(46, 83) +
          `<p>Pick three times each round. Your toys return for the next round. Lose a heart and get a repair pick. Hold the eye to inspect the stage. Four lost hearts end the bout.</p>` +
          small(
            'Local rules preview • ' +
              (P.late ? 'Late' : 'Early') +
              ' pools. AI, attack timing and payouts include estimates. Five coin wins and five optional prizes per day.',
          ) +
          small(
            'Clockwork Carnival • Offline edition. Network support unavailable. Nunito by Vernon Adams and contributors.',
          ),
      )
    case 'rules':
      return cap(
        'Ranked rules',
        `<div class="teach">${img(120, 142)}${img([39, 45, 46, 47][book], 75)}</div>` +
          `<p>${['Reach commander level 30. Pay the entry fee with coins.', 'Draft four different performers, one at a time. Your rival drafts too.', 'Win or lose 8–12 Elo. New tiers begin with three protections.', 'Collect milestone prizes once and earn crests at league boundaries.'][book]}</p>` +
          row(B('book -1', '‹'), book + 1 + ' / 4', B('book 1', '›')),
      )
    case 'crestReward':
      return cap(
        'Rank crest',
        img(47, 136) +
          section(rankName(P.elo)) +
          small(tr('Tier complete', 'Kademe tamamlandı')) +
          B('back', tr('Continue', 'Devam'), 'green'),
      )
    case 'rankCycle':
    case 'rankCap':
      return cap(
        v === 'rankCap' ? 'Top tier' : 'Rank cycle',
        img(47, 103) +
          small('30-day cycles from 13 Nov 2025 • Local simulation') +
          small('Cycle ' + cycle() + ' • Reset policy unknown') +
          small(P.shield + ' protections remaining'),
      )
    case 'leagueRewards':
      return cap(
        tr('Weekly prizes', 'Haftalık ödüller'),
        img(47, 95) +
          html(leaguePrizes(), (q) =>
            columns(tr('Top ', 'İlk ') + q.Place, fmt(q.Amount), resourceLabel(q.RewardType.name.slice(8))),
          ) +
          small(tr('Top 20 rise • Bottom 20 fall', 'İlk 20 yükselir • Son 20 düşer')),
      )
    case 'commandStats':
      return cap(
        'Commander bonuses',
        img(39, 93) +
          strip([
            ['Health', Math.round(buffs().HealthBonus * 100) + '%'],
            ['Damage', Math.round(buffs().DamageBonus * 100) + '%'],
            ['Slots', slots()],
          ]) +
          small('Cue sockets at levels 10, 20 and 35 • Ranked at 30'),
      )
    case 'spellLock':
      return cap('Cue sockets', sockets(true) + small('Open at 1,000 • 2,900 • 9,100 commander points'))
    case 'retry':
    case 'reconnect':
      return cap('Workshop interrupted', img(60, 90) + B('retry', 'Retry', 'green'))
    default: {
      if (
        v === 'masteryUnlock' ||
        v === 'buffReward' ||
        r?.gate != null ||
        ['DamageBonus', 'HealthBonus', 'Unit'].includes(r?.kind)
      )
        return awardPage(v, r)
      let i = r?.id ?? (v === 'spellReward' ? 130 : sel)
      return cap(
        r?.title ||
          {
            unlock: 'New performer',
            masteryUnlock: 'Mastery unlocked',
            arenaChange: 'New fairground',
            arenaComplete: 'Fairground complete',
            crestReward: 'New crest',
            spellReward: 'New cue',
            buffReward: 'Permanent bonus',
            leagueResult: 'Weekly result',
          }[v] ||
          'Prize',
        (r?.arena != null || v.startsWith('arena')
          ? scenery(r?.arena ?? P.arena)
          : img(
              r?.kind === 'Resource' || v === 'leagueResult' || v === 'crestReward' ? 47 : (U[i]?.art ?? 47),
              150,
            )) +
          section(
            r?.text ||
              (v.startsWith('arena')
                ? D.venues[P.arena].name
                : v === 'leagueResult'
                  ? 'Weekly standings'
                  : name(i)),
          ) +
          B('next', 'Continue', 'green'),
      )
    }
  }
}
