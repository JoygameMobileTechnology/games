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
const img = (i, w = 32, rival = false) =>
  performers.has(i)
    ? castStyle.icon(i, w, rival)
    : performers.hasIcon(i)
      ? performers.icon(i, w, rival)
      : `<i class="art" style="--size:${w}px;background-position:${((i % 8) * 100) / 7}% ${(Math.floor(i / 8) * 100) / 7}%"></i>`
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
const name = (id) => {
  if (stress) return 'İğneci Şövalye'
  const t = U[id], role = castStyle.active.roles?.[t?.art]
  return role ? tr(role[0], role[1]) : t?.name || 'Toy'
}
function nameTag(id, tag = 'span') {
  return `<${tag} data-performer="${id}">${safe(name(id))}</${tag}>`
}
function abilityText(art) {
  const role = castStyle.active.roles?.[art]
  return role?.[2] ? tr(role[2], role[3]) : tr(acts[art], actsTR[art])
}
// Update the open screen in place. Re-dealing or rebuilding a modal on a
// shortcut would interrupt selection, animations and scroll position.
function refreshCastText() {
  for (const label of root.querySelectorAll('[data-performer]')) {
    const card = label.closest('.collectible')
    const next = name(+label.dataset.performer)
    if (card) card.ariaLabel = card.ariaLabel.replace(label.textContent, next)
    label.textContent = next
  }
  for (const tip of root.querySelectorAll('[data-ability]'))
    tip.textContent = abilityText(+tip.dataset.ability)
}
const currency = (k) => ({ Coin: 32, Gem: 33, Chip: 35, Dice: 45 })[k] ?? 36,
  owned = (id) => P.lv[id] > 0,
  scenery = (i) => `<img class="venue" src="art/v${i}.webp">`,
  tr = (a, b) => (P.lang === 'Türkçe' || stress ? b : a)
function wallet() {
  return `<header>${html(
    [
      ['command', 34, P.xp + '/' + (D.command[level()]?.Points || '★')],
      ['shopMoney', 33, fmt(P.Gem)],
      [
        'shopMoney',
        32,
        fmt(P.result && !P.result.counted && !P.result.presented && !P.result.rank ? P.result.old : P.Coin),
      ],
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
  return `<nav>${html(tabs, (v, i) => B('tab ' + v, img([44, 45, 46, 'club', 47][i], tab === i ? 47 : 37) + `<b>${[tr('Shop', 'Dükkan'), tr('Troupe', 'Takım'), tr('Battle', 'Savaş'), tr('Club', 'Kulüp'), tr('Ranked', 'Lig')][i]}</b>`, (tab === i ? 'active' : '') + ((i === 0 && (!P.daily?.StoreGem || !P.daily?.FreeCoin)) || (i === 1 && T.some((t) => owned(t.type) && P.bits[t.type] >= price(t.type).bits)) ? ' alert' : '')))}</nav>`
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
    if (i >= 0) return B('tin ' + i, img(40 + P.tins[i], 42) + small('✓'), 'ready')
    const done = slot.claimed
    return B('slotInfo', done ? '✓' : img(40, 34) + small(slot.index + 1), done ? 'collected' : 'vacant')
  })
}
function guideButton() {
  if (P.guide) return B('guideEquip', img(U[P.guide].art, 36) + tr('Equip', 'Kuşan') + ' ›', 'marker')
  if (P.upgradeGuide && P.lv[1] === 1)
    return B('guideUpgrade', img(U[1].art, 36) + tr('Upgrade', 'Geliştir') + ' ›', 'marker')
  return ''
}
function home() {
  let i = P.arena,
    v = D.venues[i],
    amt = D.venues[i + 1]?.start || 6420
  return `<div class="home">
 <div class="makers">${pop('profile', img(P.avatar, 42) + `<span>${safe(P.name)}<small>${tr('Maker', 'Usta')} ${level()} · <b class=scoreCount>${P.tickets}</b></small></span>`, 'badge')}${pop('passTrack', img(37, 23) + '<b class=passCount>' + (P.played >= 3 ? tr('Pass', 'Bilet') : Math.min(3, P.played + 1) + '/3') + '</b>', P.passSeen && !P.passVisited ? 'alert' : '')}${go('league', img(47, 32))}${pop('settings', img('settings', 30))}</div>
 ${castStyle.picker()}
 <div class="mini">${go('road', scenery(i) + `<div class="cast">${html(P.deck, (id, j) => `<span style="--j:${j}">${img(formArt(U[id], P.lv[id] >= 10 ? 2 : P.lv[id] >= 5 ? 1 : 0), j === 1 ? 82 : 57)}</span>`)}</div>`, 'theatre')}
 ${P.roadReady ? B('claimRoad', img(U[10].art, 44) + tr('Claim • 50', 'Al • 50') + control(0, 26), 'marker') : guideButton()}
 <div class="district">
   ${go('road', img(36, 33) + bar(P.tickets, amt), 'midway')}
   <div class="venueName">${B('arena -1', '‹', 'prev')}${go('road', `${i + 1} · ${v.name}`, 'venueTitle')}${B('arena 1', '›', 'next')}</div>
 </div></div>
 <div class="sockets">${socketButtons()}</div>
 <div class="lever">${B('start', tr('Battle', 'Savaşa başla'), 'green huge')}${P.lastReceipt?.length ? pop('receiptLog', img(36, 29), 'logKey') : ''}${pop('settings', mode === 'power' ? tr('Full Power', 'Tam Güç') : tr('Campaign', 'Kampanya'), 'mode')}</div>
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
    art = formArt(t, t.forms.indexOf(c.cardEffect === 2 ? c.parent : c.UnitType))
  const cast = castStyle.icon(art, 77, false, c.cardEffect ? 1 : c.MinAmount)
  let label = ['+' + c.MinAmount, tr('Upgrade', 'Geliştir'), '×' + c.Multiplier, tr('Merge', 'Birleştir')][
    c.cardEffect
  ]
  return B(
    'pick ' + i,
    `<div class="shine"></div><b class="pickLevel">L${P.lv[c.base]}</b><div class="stars">${'✦'.repeat(1 + t.g.Rarity)}</div><div class="cluster">${cast}</div><div class="label"><strong>${label}</strong>${nameTag(c.base)}</div>`,
    'choice eff' + c.cardEffect + ' pos' + i,
  )
}
function hud() {
  let m = M
  if (m.state === 'versus') return finalHeart(m)
  return `<div class="score">${pop('profile', img(P.avatar, 29) + safe(P.name) + ' · ' + (M.ranked ? P.elo : P.tickets), 'me')}${pop('opponent', m.profile.rating + ' · ' + m.rival + img(U[m.decks[1][0]].art, 28, true), 'them')}${B('pause', 'Ⅱ', 'stopKey')}<div class="hearts">${hearts(0)}</div><div class="hearts red">${hearts(1)}</div></div>
 <div id="action">${phase()}</div>
 <div class="footer">${pop('emotes', '•••', 'chat')}${P.cues.some(Boolean) ? pop('cast', img(60, 30), 'cue') : ''}<div class="clock"><b>${m.state === 'draft' ? (m.step ? m.step + ' / 3' : 'Repair') : tr('Round ', 'Tur ') + m.round}</b>${bar(m.state === 'draft' ? D.config[6].waitForSeconds - m.timer : 30, 30, ' ')}</div>${B('eye', img('eye', 35), 'eye')}</div>`
}
function control(i, w) {
  return `<i class="art control" style="--size:${w}px;background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></i>`
}
function phase() {
  let m = M
  if (m.state === 'draft' || m.state === 'pick')
    return `<div class="dealing">${m.round === 1 && m.step === 1 && P.played === 0 ? '<div class="finger">' + control(0, 41) + '</div>' : ''}<div class="prompt">${!m.step ? tr('Repair pick', 'Onarım seçimi') : m.round === 1 && m.step === 1 ? tr('Choose a performer', 'Bir oyuncu seç') : tr('Wind up your troupe', 'Takımını kur')}</div><div class="hand">${html(m.hand, tray)}</div></div>`
  if (m.state === 'countdown') return big(tr('Round ', 'Tur ') + m.round)
  if (m.state === 'fight') return big(tr('Fight!', 'Başla!'))
  return big(
    m.loser === 0
      ? tr('Heart lost', 'Kalp kaybı')
      : m.loser === 1
        ? tr('Round won!', 'Tur senin!')
        : tr('Draw', 'Berabere'),
  )
}
function finalHeart(m) {
  return `<div class="finalHeart">${wallet()}
  <div class="versusTop">${img(U[m.decks[1][0]].art, 90, true)}<h2>${m.rival}</h2><section>${hearts(1, true)}</section></div>
  <div class="versusBottom"><section>${hearts(0, true)}</section><h2>${safe(P.name)}</h2>${img(P.avatar, 90)}</div>
  <div class="heartMeter">${img(37, 37)}${bar(Math.min(3, P.played), 3, tr('Carnival pass', 'Panayır bileti'))}</div>
  ${html(seq(7), (i) => `<span class="heartRain" style="--i:${i};--dx:${(i - 3) * 32}px">${img(37, 24)}</span>`)}
  ${B('pause', 'Ⅱ', 'endPause')}</div>`
}
function pairing(spinMs) {
  const ranked = view === 'rankPair'
  const rating = ranked ? P.elo : P.tickets
  const targetArt = ranked ? 45 : M ? U[M.decks[1][0]].art : 9
  function ticket(kind, art, label, score) {
    return `<div class="duelCard ${kind}"${kind === 'candidate' ? ' aria-hidden="true"' : ''}>
      <div class="duelPortrait">${img(art, 66, kind !== 'player')}</div>
      <div class="duelName${label.length > 8 ? ' compact' : ''}">${safe(label)}</div>
      <div class="duelScore">${img(ranked ? 47 : 36, 21)}${score}</div>
    </div>`
  }
  // Cosmetic candidates must not advance the seeded match. The last ticket
  // belongs to the match itself and stays in the same strip through the stop.
  const previews = [
    ['Mina', 6], ['Atlas', -9], ['Rory', 17], ['Nova', 3],
    ['Bruno', -12], ['Ivy', 8], ['Finn', -4], ['Cleo', 11],
  ]
  const reel = html(previews, (_, i) => {
    const [label, offset] = previews[(i + P.played) % previews.length]
    const art = (targetArt + T.length - previews.length + i) % T.length
    return ticket('candidate', art, label, Math.abs(rating + offset))
  })
  // Ranked decks and opponent ratings are decided after team selection.
  const target = ranked
    ? ticket('winner', targetArt, tr('Team draft', 'Takım seçimi'), tr('Ranked', 'Dereceli'))
    : ticket('winner', targetArt, M?.rival ?? tr('Rival', 'Rakip'), M?.profile.rating ?? rating)
  return `<div class="duel" style="--spin:${spinMs}ms">
    <div class="roulette"><div class="roll">${reel}${target}</div></div>
    ${big('VS')}
    ${ticket('player', P.avatar, P.name, rating)}
    <div class="duelTitle">
      <span>${tr('Finding a rival…', 'Rakip aranıyor…')}</span>
      <span>${tr('Rival found!', 'Rakip bulundu!')}</span>
    </div>
  </div>`
}
// Shared face for the collection, equipment, victory and tin reveals.
function cardFace(id, { equipped = false, amount = 0, reward = false } = {}) {
  const t = U[id], lv = P.lv[id] || 0, count = P.bits[id] || 0
  const needed = price(id).bits
  const locked = !lv && !reward
  const full = lv && !needed
  const can = needed && count >= needed
  const progress = full ? 100 : needed ? clamp(count / needed, 0, 1) * 100 : 0
  const gate = t.tickets || t.road
  const caption = t.availability === 2 ? tr('Pass', 'Bilet') :
    gate && gate > P.best ? (venue(gate) ? 'Arena ' + (venue(gate) + 1) : fmt(gate) + tr(' tickets', ' bilet')) :
    t.raw && !gate ? tr('Lv 10', 'Sv 10') : ''
  const status = locked ? tr('Locked', 'Kilitli') : full ? 'MAX' :
    [tr('Level ', 'Seviye ') + lv, needed ? count + ' / ' + needed : ''].join(' · ')
  const seal = locked
    ? `<svg class="cardLock" viewBox="0 0 84 34" aria-hidden="true">
        <path d="M-2 30L35 8H49L86 30" stroke="#3e303a" stroke-width="6" fill="none"/>
        <path d="M-2 30L35 8H49L86 30" stroke="#c7ad98" stroke-dasharray="5 2" stroke-width="3.8" fill="none"/>
        <path d="M36 12V8a6 6 0 0 1 12 0v4" stroke="#e4d0b4" stroke-width="3" fill="none"/>
        <rect x="32" y="9" width="20" height="16" rx="5" fill="#debfa1" stroke="#442f3d" stroke-width="1.5"/>
        <path d="M40 21l1-4a3 3 0 1 1 2 0l1 4Z" fill="#442f3d"/>
      </svg>` : equipped ? '<b class="wornMark">✓</b>' : ''
  const foot = locked ? (caption ? `<small class="lockLabel">${caption}</small>` : '') :
    `<span class="cardMeter" style="--progress:${progress}%">
       <i></i><b>${lv || '★'}</b>${full ? '<em class="maxLevel">MAX</em>' : '<em>↑</em>'}
     </span>`
  return `<span class="collectible rarity${t.g?.Rarity || 0} ${locked ? 'sealedCard' : ''} ${can ? 'can' : ''}" aria-label="${safe(name(id))} · ${status}">
    ${img(t.art, 60)}${seal}${nameTag(id, 'strong')}${foot}
    ${amount ? `<b class="cardGain">+${fmt(amount)}</b>` : ''}
  </span>`
}
function tile(id, act = 'unit', compact = false) {
  const equipped = !compact && [...P.deck, ...P.cues].includes(id)
  return B(act + ' ' + id, cardFace(id, { equipped }), 'tile')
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
  const label = sp ? tr('Cue Collection', 'Büyü Koleksiyonu') : tr('Toy Collection', 'Oyuncak Koleksiyonu')
  const ownedCount = a.filter(t => owned(t.type)).length
  return `<div class="shelf">
    ${row(go('collection', tr('Performers', 'Oyuncular'), !sp ? 'gold' : ''), go('spells', tr('Cues', 'Büyüler'), sp ? 'gold' : ''))}
    ${sockets(sp)}
    <div class="collectionTitle"><h3>${label}</h3><b>${ownedCount}/${a.length}</b></div>
  </div><div class="inventory scroll">${grid(html(a, t => tile(t.type)))}</div>`
}
function strip(a) {
  return `<div class="strip">${html(a, ([k, v]) => `<div>${small(k)}${v}</div>`)}</div>`
}
// Painted symbols, shared between the stat preview and the upgrade receipt.
function statIcon(kind) {
  const symbols = {
    hp: '<path fill="#f56464" d="M16 28C11 24 2 18 2 10a7.5 7.5 0 0 1 14-3 7.5 7.5 0 0 1 14 3c0 8-9 14-14 18Z"/><path stroke="white" d="M6 11q0-3 3-3"/>',
    damage: '<path fill="#a8efff" d="m10 18 12-13 8-3-2 8-13 13Z"/><path stroke="white" d="M15 17 25 7"/><path fill="#ffc747" d="m4 16 4-3 11 11-3 4-4-5-6 7-4-4 7-6Z"/>',
    range: '<circle cx="16" cy="16" r="13" fill="#ff8360"/><circle cx="16" cy="16" r="8" fill="#fff4ce"/><circle cx="16" cy="16" r="3" fill="#f76550"/>',
    speed: '<path fill="#ffd142" d="M16 2h11l-8 11h8L10 30l3-11H5Z"/>',
    time: '<path fill="#ffd480" d="M12 2h8v6h-8z"/><circle fill="#76d6fc" cx="16" cy="18" r="12"/><path d="M16 10v8l5 3" fill="none"/>',
    skill: '<path fill="#ffcb45" d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z"/><path stroke="white" d="m11 15 4-1 1-3"/>',
  }
  return `<svg class="statIcon" viewBox="0 0 32 32" stroke="#543346" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[kind]}</svg>`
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
        ? pop(sp ? 'spellEquip' : 'equip', tr('Equip', 'Kuşan'), 'green')
        : ''
  const canLevel = !!(lv && p.coins)
  const up = canLevel
    ? B('upgrade', tr('Upgrade', 'Geliştir') + img(32, 23) + fmt(p.coins), 'green')
    : ''
  let lock = sp
    ? t.road
      ? t.road + tr(' tickets', ' bilet')
      : tr('Commander 10', 'Komutan 10')
    : t.availability === 2
      ? tr('Season pass', 'Sezon bileti')
      : t.tickets <= P.best
        ? tr('Available in chests', 'Kutularda bulunur')
        : t.tickets + tr(' tickets', ' bilet')
  if (sp)
    return (
      `<div class="portrait"><div>${nameTag(sel, 'h2')}${small(lv ? tr('Level ', 'Seviye ') + lv : tr('Locked • ', 'Kilitli • ') + lock)}${small('Cue • ' + t.raw.Charge + ' charges')}${action}</div>${img(t.art, 139)}</div>` +
      section('Effects') +
      `<p>${cueInfo[sel - 120]}</p>` +
      strip([
        ['Effect 1', +curve(t.raw.Effect1, l).toFixed(2)],
        ['Effect 2', +curve(t.raw.Effect2, l).toFixed(2)],
        ['Charges', t.raw.Charge],
      ]) +
      (lv
        ? bar(P.bits[sel], p.bits || 1, p.bits ? 'Cards ' + P.bits[sel] + '/' + p.bits : 'MAX') + up
        : '')
    )
  const rarity = tr(rarities[t.g.Rarity], ['Sıradan', 'Nadir', 'Destansı', 'Efsanevi'][t.g.Rarity])
  const top = `<div class="portrait">
    <div>${nameTag(sel, 'h2')}<strong>${rarity}</strong><small data-ability="${t.art}">${abilityText(t.art)}</small>${action}</div>
    ${img(formArt(t, lv >= 10 ? 2 : lv >= 5 ? 1 : 0), 181)}
  </div>`
  let tabs = row(
    B('sheet detail', tr('Stats', 'Değerler'), which === 'detail' ? 'gold' : ''),
    B('sheet mastery', tr('Mastery', 'Ustalık'), which === 'mastery' ? 'gold' : ''),
  )
  if (which === 'mastery') {
    return top + tabs + masteryTrack(t, mp || 0)
  }
  const current = upgradeValues(sel, l)
  const next = canLevel && upgradeValues(sel, l + 1, cmd.unitLevel[l])
  const stat = (icon, label, value, i) => {
    const diff = next && i != null ? next[i][1] - value : 0
    const change = diff ? `<em>${diff > 0 ? '+' : ''}${diff}</em>` : ''
    return `<div>${statIcon(icon)}<span>${small(label)}${value}${change}</span></div>`
  }
  const statsPanel = `<div class="statGrid">
    ${stat('hp', tr('Health', 'Can'), current[0][1], 0)}
    ${stat('damage', tr('Damage', 'Hasar'), current[1][1], 1)}
    ${stat('range', tr('Range', 'Menzil'), forms[sel].range)}
    ${stat('speed', tr('Speed', 'Hız'), forms[sel].speed)}
    ${stat('time', tr('Hit speed', 'Vuruş süresi'), forms[sel].displaySeconds + 's')}
    ${pop('ability', statIcon('skill') + tr('Skill', 'Yetenek') + ' ›')}
  </div>`
  const progress = lv
    ? `<div class="levelLine"><strong>${tr('Level ', 'Seviye ')}${lv}</strong>${canLevel ? bar(P.bits[sel], p.bits) : '<b>MAX</b>'}</div>` + up
    : `<b class="mastered">${tr('Locked • ', 'Kilitli • ') + lock}</b>`
  return top + tabs + statsPanel + progress + skillTip(t)
}
function skillTip(t) {
  return `<aside class="skillTip" hidden>
    ${B('actBack', '×', 'tipClose')}<b>${tr('Base stats · Level 1', 'Temel değerler · Sv 1')}</b>
    <div>${html(t.forms, (f, i) =>
      `<div>${img(formArt(t, i), 40)}${small(tr('Form ', 'Biçim ') + (i + 1))}
       <span>♥ ${Math.trunc(forms[f].hp1)}</span> <span>⚔ ${forms[f].damage1}</span></div>`
    )}</div></aside>`
}
function masteryTrack(t, mp) {
  const next = t.track.find(x => x.gate > mp)
  const stop = (x, i) => {
    const reached = mp >= x.gate, following = t.track[i + 1]
    // Each cell owns half the path on either side of its marker.
    const progress = (a, b) => (mp - a.gate) / (b.gate - a.gate)
    const left = i ? clamp(progress(t.track[i - 1], x) * 200 - 100, 0, 100) : 100
    const right = following ? clamp(progress(x, following) * 200, 0, 100) : 0
    const card = x.kind === 'Card', form = card ? Number(x.value.slice(-1)) || 1 : 1
    const symbol = {Coin:32, UnitBit:45, UnitHealth:37, UnitDamage:46, PlayerTag:36}[x.kind]
    const label = card ? masterName(x).split(' • ')[0] : x.kind === 'Avatar' ? tr('Portrait','Portre')
      : x.kind === 'PlayerTag' ? tr('Title','Unvan') : x.kind === 'UnitBit' ? '+' + fmt(x.value) : masterName(x)
    return B('gate ' + i,
      `<span class="milestoneGift ${card ? 'formGift' : ''}">
        ${img(symbol ?? formArt(t, form - 1), 47)}${small(label)}<b>${reached ? '✓' : '?'}</b>
       </span><span class="trackStep" style="--start:${left}%;--end:${right}%"><b>${i + 1}</b></span>
       <strong>${fmt(x.gate)}</strong>`,
      'stop ' + (reached ? 'earnedStop' : x === next ? 'nextStop' : ''))
  }
  return `<div class="tape">
    ${B('advance -1','‹')}<div class="scroll">${html(t.track,stop)}</div>${B('advance 1','›')}
  </div>
  <div class="masterTotal">${img(34,20)}${fmt(mp)}${next ? ' / ' + fmt(next.gate) : ' ✓'}</div>
  ${next ? B('boost', img(35,25) + '1 • +' + masteryPoints[9] + tr(' mastery',' ustalık'),'gold')
    : '<b class="mastered">' + tr('Mastery complete','Ustalık tamamlandı') + '</b>'}`
}
const actsTR = [
  'Yakın dövüşte kalkanıyla korunur.',
  'Arka sıradan konfeti fırlatır.',
  'Öne sıçrar ve art arda vurur.',
  'Temasta patlar, yakındaki rakiplere hasar verir.',
  'Sahayı aşan ağır bir gülle atar.',
  'Rakibin arkasına sızar.',
  'Önce üç, sonra iki oyuncak birleşir.',
  'İri bir yakın dövüşçü.',
  'Temasta mürekkep saçar.',
  'Kurmalı arı sürüsü çıkarır.',
  'Rakip safa delerek girer.',
  'Uzaktan tek atış yapar.',
  'Kalın zırhıyla darbeleri karşılar.',
  'Orta menzilde kıvılcım atar.',
  'Mızrağıyla ön sıranın ötesine uzanır.',
  'Zayıflamış oyuncağı ele geçirir.',
  'Altı el ateş eder.',
  'Verdiği hasarın dörtte biriyle kendini onarır.',
  'Rakip takımın arkasına atlar.',
  'Zayıflamış rakibi kendi safına çeker.',
  'Mermileri zamanla ek hasar verir.',
  'Patlayıcı kapsül fırlatır.',
  'Küçük mekanik yardımcılar kurar.',
  'Kurmalı örümcekler çıkarır.',
  'Kısa alev püskürterek çevreyi yakar.',
  'Rakibi yakına çeker. Üst biçimlerde sersemletir.',
]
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
  'Pulls a rival close. Higher forms stun on landing.',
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
// Persisted rewards use the original catalogue text. Resolve character
// names only when rendering a track or receipt for the current style.
function rewardLabel(x) {
  if (x['Reward Type'] !== 'Unit') return rewardText(x)
  const t = T.find(t => t.g.Name === x['Reward Value'])
  return nameTag(t.type) + (t.availability === 2 ? ' • Pass' : ' in tins')
}
function pathPage(k) {
  let a = k === 'road' ? D.road : k === 'command' ? D.command : D.milestones,
    p = k === 'road' ? P.best : k === 'command' ? P.xp : P.high,
    n = a.find((x) => x.Points > p)
  return `<div class="trackTop">${cross()}${img(k === 'road' ? 36 : k === 'command' ? 39 : 47, 53)}<h2>${k === 'road' ? 'Midway map' : k === 'command' ? 'Commander ' + level() : 'Ranked prizes'}</h2>${bar(p, n?.Points || p)}${k === 'command' ? pop('commandStats', 'View bonuses') : ''}</div><div class="track scroll">${html(a, (x) => (x.ID === 'UnlockSnail' && P.roadReady ? B('claimRoad', img(4, 63) + '50 · ' + nameTag(10) + control(0, 32), 'node now roadGift') : `<div class="node ${x === n ? 'now' : ''} ${x.Points <= p ? 'earned' : ''}">${x['Reward Type'] === 'ArenaUnlock' ? scenery(venue(x.Points)) : ''}<b>${fmt(x.Points)} ${P.receipts[x.ID] ? '✓' : ''}</b><span>${rewardLabel(x)}</span></div>`))}</div>`
}
function tinInfo() {
  let p = packData(tin)
  return (
    img(40 + tin, 119) +
    section(tiers[tin] + ' chest') +
    small('Fairground ' + (P.arena + 1)) +
    strip([
      ['Distinct', p['Min Unique Units'] + '–' + p['Max Unique Units']],
      ['Cards', p['Min Total Bits'] + '–' + p['Max Total Bits']],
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
      go(
        a,
        img([39, 42, 32, 45][i], 23) + tr(['Offers', 'Chests', 'Money', 'Daily'][i], ['Özel', 'Kutular', 'Para', 'Günlük'][i]),
        v === a || (v === 'shop' && i === 0) ? 'gold' : '',
      ),
    ),
  )
  let list = ''
  if (['shop', 'offers'].includes(v)) {
    let a = D.offers.filter(triggers).sort((a, b) => a.Priority - b.Priority)
    for (let x of a) P.timers[x.ID] ??= clock() + x.Timer * 36e5
    const active = a.filter((x) => P.timers[x.ID] > clock()).slice(0, v === 'shop' ? 1 : 53)
    const season = pop('bundleInfo',
      img(39, 74) +
        `<span>${tr('No ads', 'Reklamsız')}${small(tr('Season bundles', 'Sezon paketleri'))}</span>` +
        `<b>${tr('Offline preview', 'Çevrimdışı önizle')} ›</b>`,
      'special spotlight',
    )
    list +=
      section(tr('Spotlight', 'Vitrin')) +
      `<div class="posters">${season}${html(active, (x) => {
        const title = x.OfferType === 'StarterChain'
          ? tr('Starter Chain', 'Başlangıç paketi')
          : x.OfferType.replace(/([a-z])([A-Z])/g, '$1 $2')
        return B(
          'offer ' + D.offers.indexOf(x),
          img(43, 77) +
            `<span>${title}${small(Math.ceil((P.timers[x.ID] - clock()) / 36e5) + tr('h left', ' sa kaldı'))}</span>` +
            `<b>${tr('Preview', 'Önizle')} ›</b>`,
          'special',
        )
      })}</div>`
  }
  if (['shop', 'shopPacks'].includes(v))
    list +=
      section(tr('Prize chests', 'Ödül kutuları')) +
      grid(
        html([1, 2, 3], (i) =>
          B('infoTin ' + i, img(40 + i, 85) + tr(tiers[i], ['', 'Gümüş', 'Altın', 'Elmas'][i]) + small(img(33, 19) + tinCost(i)), 'product tinProduct'),
        ),
        3,
      ) +
      B(
        'gift StoreBitPack',
        img(40, 42) + tr('Bronze • ', 'Bronz • ') + (dailyLimit('StoreBitPack') - (P.daily.StoreBitPack || 0)) + tr(' left', ' kaldı'),
        'bronze',
      )
  if (['shop', 'deals'].includes(v))
    list +=
      section(tr('Free today', 'Bugün ücretsiz')) +
      row(kiosk('FreeCoin'), kiosk('StoreGem')) +
      section(tr('Optional prizes', 'Ek ödüller')) +
      row(kiosk('StoreCoin'), kiosk('StoreChip'), kiosk('DailyDeal')) +
      section(tr('Daily kiosk', 'Günlük fırsatlar')) +
      grid(
        html(buildDeals(), (x, i) =>
          B(
            'deal ' + i,
            cardFace(x.id, { reward: true, amount: x.n }) + small(x.used ? tr('Sold', 'Satıldı') : img(32, 16) + x.cost),
            'product cardOffer',
          ),
        ),
        3,
      ) +
      pop(
        'refresh',
        P.daily.refresh
          ? tr('Refreshed', 'Yenilendi')
          : tr('Refresh • ', 'Yenile • ') + shopRules.m_DailyDealResetLimit + tr(' per day', ' / gün'),
      )
  if (['shop', 'shopMoney'].includes(v)) {
    const packs = D.rules.slice(20, 31).map((offer, index) => ({ offer, index }))
    // Group the presentation only. Purchases still use the original rule index.
    list += html(['coin', 'gem', 'cog'], (key, category) => {
      const group = packs.filter(({ offer }) => offer.Category === category)
      const label = tr(['Coin packs', 'Gem packs', 'Mastery washers'][category],
        ['Altın paketleri', 'Elmas paketleri', 'Ustalık pulları'][category])
      return section(label) + `<div class="bundles">` + html(group, ({ offer: x, index }, rank) =>
        B(
          'money ' + index,
          img(key + rank, 76) +
            fmt(x.IsArenaBasedReward ? x.RewardMultiplier * D.arenas[P.arena]['Coin Reward For Win'] : x.Reward) +
            small(x.GemCost ? img(33, 18) + fmt(x.GemCost) : tr('Offline', 'Çevrimdışı')),
          'product exchange' + category,
        ),
      ) + '</div>'
    })
  }
  if (v === 'offers' && P.result)
    return `<div class="offerReturn">${section(tr('Special offers', 'Özel teklifler'))}${cross()}</div>
      <div class="shop scroll previewList">${list}</div>${B('back', tr('Back to victory', 'Zafere dön'), 'gold previewBack')}`
  return shortcut + '<div class="shop scroll">' + list + '</div>'
}
function rankPage() {
  let l = ladder(),
    j = D.profiles.indexOf(l),
    open = level() >= rankedLevel
  return `<div class="podium">${big('Ranked')}${img(47, 166)}${section(rankName(P.elo))}${open ? bar(P.elo, l.maxElo) + small(P.shield + ' protections • ' + (l.canDemoteFromHere ? 'Demotion possible' : 'Tier floor')) + B('rank', img(32, 26) + l.matchCost + ' • Enter', 'green huge') : bar(P.xp, 5900) + small('Opens at commander level 30')}${row(pop('rules', 'Rules'), go('rankTrack', 'Prizes'), pop(P.elo >= 1499 ? 'rankCap' : 'rankCycle', P.elo >= 1499 ? tr('Top tier', 'Zirve') : 'Cycle'))}</div>`
}
function volumeControl(key, label) {
  return `<label><span>${label} · <b>${Math.round(100 * P[key])}%</b></span>
    <input type="range" data-key="${key}" min="0" max="1" step=".01" value="${P[key]}"></label>`
}
function makerTabs(current) {
  const tab = (id, icon, label) => B('maker ' + id, icon + label, current === id ? 'gold' : '')
  return `<div class="makerTabs">${tab('profile', img(P.avatar, 30), tr('Maker', 'Usta'))}${tab('settings', img('settings', 27), tr('Settings', 'Ayarlar'))}</div>`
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
  const emblem = r.win ? img(36, 80) : '<img class="spring" src="art/brokenSpring.png" alt="Broken spring">'
  const rows = receiptRows()
  const gains = r.gains || r.deck.map(() => r.mp)
  const prize = a
    ? B(
        'previewBonus',
        cardFace(a.id, { reward: true, amount: a.bits }) +
          `<div class="moneyPrize">${img(a.k === 'Coin' ? 'coin0' : currency(a.k), 59)}
            <b>+${fmt(a.amount)}</b>${resourceLabel(a.k)}</div>`,
        'previewPrize',
      ) +
      B(
        'bonus',
        r.claimed ? tr('Claimed ✓', 'Alındı ✓') : tr('Claim • Optional', 'Al • İsteğe bağlı'),
        r.claimed ? '' : 'green',
      )
    : img(40, 50) + small(tr('Daily prizes collected', 'Günlük ödüller alındı'))
  return `<div class="result standard ${r.win ? 'victory' : 'lost'}">
    ${big(r.win ? tr('Victory!', 'Zafer!') : tr('Defeat', 'Yenilgi'))}
    ${row(emblem, `<strong>${r.delta > 0 ? '+' : ''}${r.delta}</strong>`)}
    ${strip([
      [tr('Reward', 'Ödül'), fmt(r.base)],
      [tr('Bonus', 'Bonus'), fmt(r.bonus)],
      [tr('Total', 'Toplam'), img(32, 24) + fmt(r.base + r.bonus)],
    ])}
    <div class="settled">
      ${go('masteryResults', img(34, 28) + tr('Mastery', 'Ustalık') + ' +' + sum(gains) + ' ›', 'masterLink')}
      ${rows.length === 1 ? '<div class="splitGains">' + html(r.deck, (id, i) => img(U[id].art, 32) + '+' + gains[i]) + '</div>' : ''}
      <div class="ledger scroll">${receiptHTML(rows)}</div>
    </div>
    <div class="bonus">${prize}</div>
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
          castStyle.picker() +
          B('resume', tr('Resume', 'Devam'), 'green') +
          B('sound', P.audio ? tr('Mute sound', 'Sesi kapat') : tr('Unmute sound', 'Sesi aç')) +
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
        nameTag(sel),
        img(t.art, 158) +
          row(
            pop(t.raw ? 'spellInfo' : 'detail', 'Info'),
            owned(sel) && ![...P.deck, ...P.cues].includes(sel)
              ? pop(t.raw ? 'spellEquip' : 'equip', tr('Equip', 'Kuşan'), 'green')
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
                      : 'Available in prize chests',
              )
            : ''),
      )
    case 'empty':
      return cap('Empty socket', img(60, 93) + small('Choose an owned cue in your collection to equip it.'))
    case 'equip':
    case 'spellEquip':
      return cap(
        tr('Choose a slot', 'Yuva seç'),
        sockets(v === 'spellEquip', true) +
          row(
            B('cancelEquip', tr('Cancel', 'İptal')),
            '<button data-a="yes" class="green" hidden></button>',
          ) +
          img(t.art, 123) +
          nameTag(sel, 'small') +
          small(
            P.guide === sel
              ? tr('Try replacing ' + nameTag(P.deck[2]) + ' in slot 3', '3. yuvadaki ' + nameTag(P.deck[2]) + ' yerine dene')
              : tr('Hold a slot to preview removing its toy', 'Boş yuva için basılı tut'),
          ),
        'wide equipment' + (P.guide === sel ? ' guided' : ''),
      )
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
          section(masterName(g)) +
          small(
            g.gate +
              ' points' +
              (u
                ? ' • Form ' + (t.forms.indexOf(u.UnitType) + 1) + ' × ' + u.MinAmount + '–' + u.MaxAmount
                : ''),
          ),
      )
    }
    case 'receiptLog':
      return cap(
        tr('Last rewards', 'Son ödüller'),
        '<div class="ledger scroll">' + receiptHTML(P.lastReceipt || []) + '</div>',
      )
    case 'washerLesson':
      return cap(
        tr('Mastery washers', 'Ustalık pulları'),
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
        tr('Mastery washers', 'Ustalık pulları'),
        img(35, 90) +
          small(
            tr(
              'Use one washer for 10 mastery points on a performer’s mastery page.',
              'Takımda bir oyuncunun ustalık sayfasında 1 pul ile 10 ustalık puanı kazan.',
            ),
          ) +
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
        tr('Inside the chest', 'Kutu içeriği'),
        `<div class="odds scroll">${tinInfo()}</div>` +
          (tin ? B('buyTin', img(33, 26) + tinCost(tin), 'green') : ''),
        'tinInfo',
      )
    case 'confirm':
    case 'adPreview':
    case 'dailyBonus':
      return cap(
        v === 'confirm' ? tr('Confirm', 'Onayla') : tr('Optional reward', 'Ek ödül'),
        (v === 'adPreview' && P.result?.extra
          ? row(cardFace(P.result.extra.id, { reward:true, amount:P.result.extra.bits }), img(currency(P.result.extra.k), 72))
          : img(v === 'confirm' ? 32 : 36, 91)) +
          `<p>${confirmText || 'Confirm this local reward?'}</p>` +
          (v !== 'confirm'
            ? small(tr('Offline preview • No ads or charges', 'Çevrimdışı • Reklam ve ücret yok'))
            : '') +
          row(B('back', tr('Cancel', 'İptal')), B('yes', tr('Confirm', 'Onayla'), 'green')),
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
        tr('Season bundles', 'Sezon paketleri'),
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
        tr('Carnival pass', 'Panayır bileti'),
        img(25, 135) +
          grid(
            html(
              [
                [tr('New toy', 'Yeni figür'), 25],
                [tr('85 bits', '85 parça'), 34],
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
          small(tr('Preview • TRY 344.99 • Purchases offline', 'Önizleme • 344,99 TL • Satış kapalı')) +
          pop('passTrack', tr('See tracks', 'Ödül yolu'), 'gold'),
          'carnivalPass',
      )
    case 'passTrack':
    case 'passEnd':
      if (P.season?.Rows?.length) {
        let s = P.season,
          rows = seasonRows(s),
          end = Date.parse(s.EndUtcOverride) || Date.parse(s.StartUtc) + s.DurationDays * 86400000
        return cap(
          clock() >= end
            ? 'Season ended'
            : seasonActive(s)
              ? tr('Carnival pass', 'Panayır bileti')
              : 'Upcoming season',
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
        v === 'passEnd' ? 'Season ended' : tr('Carnival pass', 'Panayır bileti'),
        img(36, 106) +
          small(tr('No local season schedule', 'Yerel sezon takvimi yok')) +
          grid('<div class="slot">Free<br>◆</div><div class="slot">Premium<br>◆</div>', 2) +
          small(tr('Endless prizes • Locked', 'Sonsuz ödüller • Kilitli')) +
          pop('pass', tr('Preview', 'Önizleme')),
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
          row(
            B('vibe', tr('Haptics ', 'Titreşim ') + (P.vibe ? '✓' : '×')),
            B('sound', P.audio ? tr('Mute', 'Sessiz') : tr('Unmute', 'Sesi aç')),
          ) +
          row(
            pop('language', tr('Language', 'Dil')),
            pop('privacy', tr('Data', 'Veri')),
            pop('info', tr('Help', 'Yardım')),
          ) +
          small(
            dirty
              ? tr('Save failed', 'Kayıt başarısız')
              : tr('Saved locally • ', 'Yerel kayıt • ') +
                  (P.full ? tr('Full Power', 'Tam Güç') : tr('Campaign', 'Kampanya')),
          ) +
          B(
            'switch',
            P.full ? tr('Back to campaign', 'Kampanyaya dön') : tr('Full Power • Tam Güç', 'Tam Güç'),
            'gold',
          ) +
          B(
            'late',
            tr('Draft pool • ', 'Kart havuzu • ') + (P.late ? tr('Late', 'Geç') : tr('Early', 'Erken')),
          ) +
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
            (r?.title === 'New arrival' ? nameTag(i) : r?.text) ||
              (v.startsWith('arena')
                ? D.venues[P.arena].name
                : v === 'leagueResult'
                  ? 'Weekly standings'
                  : nameTag(i)),
          ) +
          B('next', 'Continue', 'green'),
      )
    }
  }
}

function masterName(x) {
  const label = masterLabel(x)
  return tr(label.replace('UnitBit','Cards'), label.replace('Double troupe','Takımı katla').replace('Merge','Birleştir')
    .replace('Upgrade','Geliştir').replace('Form','Biçim').replace('Damage','Hasar')
    .replace('Health','Can').replace('Coin','Altın').replace('UnitBit','Kart'))
}
