// Receipt views always read the committed ledger. Their timers never award resources.
const columns = (...items) =>
  '<div class="columns">' + html(items, (x) => '<span>' + x + '</span>') + '</div>'
function resourceLabel(k) {
  const labels = {
    Coin: ['Coins', 'Altın'],
    Chip: ['Washers', 'Pullar'],
    Gem: ['Gems', 'Elmas'],
    Dice: ['Dice', 'Zar'],
    BitPackBronze: ['Bronze chest', 'Bronz kutu'],
    BitPackSilver: ['Silver chest', 'Gümüş kutu'],
    BitPackGold: ['Gold chest', 'Altın kutu'],
    BitPackDiamond: ['Diamond chest', 'Elmas kutu'],
    UnitBit: ['Cards', 'Kartlar'],
    UnitUnlock: ['Performer', 'Oyuncu'],
    SpellUnlock: ['Cue', 'Büyü'],
    MasteryLevel: ['Mastery level', 'Ustalık düzeyi'],
  }
  return labels[k] ? tr(...labels[k]) : k.replace('BitPack', '').replace(/([a-z])([A-Z])/g, '$1 $2')
}
function offerLine(k, v) {
  const t = k === 'SpellUnlock' ? C.find((s) => s.raw.column0 === v) : T.find((s) => s.g.Name === v)
  return columns(
    img(t?.art ?? (k === 'BitPackDiamond' ? 43 : currency(k)), 31),
    resourceLabel(k),
    t ? nameTag(t.type) : fmt(v),
  )
}
function rankName(elo) {
  let j = D.profiles.indexOf(ladder(elo))
  return ['Copper', 'Sterling', 'Gilt'][Math.floor(j / 3)] + ' ' + (3 - (j % 3))
}
function rankOutcome(r) {
  let prior = r.wasElo ?? P.elo - r.delta,
    old = rankName(prior),
    current = rankName(P.elo)
  const crossed = D.milestones.filter((x) => x.Points > (r.previousHigh ?? P.high) && x.Points <= P.high)
  let crest = P.queue.find((q) => q.title === 'Rank crest')
  return `<div class="result rankedEnd ${r.win ? 'victory' : 'lost'}">
   ${big(r.win ? tr('Victory!', 'Zafer!') : tr('Defeat', 'Yenilgi'))}
   ${img(47, 102)}
   <strong>${r.delta >= 0 ? '+' : ''}${r.delta} Elo</strong>
   <section class="drawer">
   ${section(old === current ? current : old + ' → ' + current)}
   ${bar(P.elo, ladder().maxElo, fmt(prior) + ' → ' + fmt(P.elo) + ' Elo')}
   ${row(img(0, 38), P.shield + ' / 3 shields', small(P.shield < r.wasShield ? 'Protected!' : ladder().canDemoteFromHere ? 'Demotion possible' : 'Tier floor'))}
   ${crest ? pop('crestReward', img(47, 24) + current + ' crest', 'gold') : small(crossed.length ? crossed.map(rewardLabel).join(' • ') : 'Best rating • ' + fmt(P.high))}
   ${columns(tr('Coins', 'Altın'), r.base + ' + ' + r.bonus, img(32, 22) + fmt(r.base + r.bonus))}
   ${r.extra ? B('bonus', r.claimed ? 'Claimed ✓' : '+' + r.extra.bits + ' cards • +' + r.extra.amount + ' ' + resourceLabel(r.extra.k), 'green') : ''}
   </section>
   ${go('rankTrack', tr('Ranked prizes', 'Lig ödülleri'), 'rankPrizes')}
   ${B('continue', tr('Continue', 'Devam'), 'gold')}
   </div>`
}
function awardPage(v, r, compact = false) {
  const id = r?.id ?? sel,
    t = U[id]
  if (!r) {
    if (v === 'masteryUnlock') {
      let g = t.track.find((g) => g.kind === 'Card' && g.gate)
      r = { ...g, title: 'Mastery unlocked', text: masterLabel(g) }
    } else {
      let x = D.command.find((x) => x['Reward Type'] === 'DamageBonus')
      r = {
        kind: x['Reward Type'],
        value: x['Reward Value'],
        title: 'Commander ' + (D.command.indexOf(x) + 1),
      }
    }
  }
  const pct = (x) => Number((x * 100).toFixed(1)) + '%'
  let caption = compact ? t.name : nameTag(id),
    effect = r.text,
    detail = owned(id) ? tr('Owned • Level ', 'Seviye ') + P.lv[id] : 'Eligible in chests',
    art = t.art
  if (r.kind === 'Card') {
    let c = pools[id + 'Early'].find((c) => c.label === r.value),
      q = c?.UnitRequirements[0]
    if (q) {
      let parent = t.forms.indexOf(q.UnitType),
        next = t.forms.indexOf(c.UnitType)
      let src = forms[q.UnitType],
        dest = forms[c.UnitType]
      if (c.cardEffect === 2) {
        effect = '×' + c.Multiplier + ' performers'
        next = parent
      } else if (src && dest) {
        effect =
          tr('HP ', 'Can ') +
          pct(dest.hp1 / src.hp1) +
          tr('　Damage ', '　Hasar ') +
          pct(dest.damage1 / src.damage1)
        if (c.cardEffect === 3) effect = 'Merge ' + c.Multiplier + ' to 1 • ' + effect
      }
      art = formArt(t, next)
      caption += tr(' • Form ', ' • Biçim ') + (parent + 1) + (next === parent ? '' : ' → ' + (next + 1))
      detail +=
        tr(' • Requires ', ' • Gereken ') +
        q.MinAmount +
        '–' +
        q.MaxAmount +
        tr(' in Form ', ' adet • Biçim ') +
        (parent + 1)
    }
  } else if (['DamageBonus', 'HealthBonus'].includes(r.kind)) {
    art = 39
    caption = 'All owned performers'
    effect = (r.kind === 'DamageBonus' ? 'Damage' : 'Health') + ' +' + pct(+r.value)
    detail = 'Permanent • All forms • ' + pct(1 + Number(r.value)) + ' of base'
  } else if (r.kind === 'Unit') {
    effect = t.availability === 2 ? 'Season pass performer' : 'Available in prize chests'
    detail = owned(id)
      ? tr('Owned • Level ', 'Seviye ') + P.lv[id]
      : t.availability === 2
        ? 'Pass required'
        : 'Eligible • Collect to unlock'
  } else if (r.kind === 'UnitBit') effect = '+' + r.value + ' cards'
  else if (r.kind === 'PlayerTag') effect = 'New maker title'
  if (compact) return { art, label: caption + ' · ' + (effect || r.title), detail }
  const reward = r.kind === 'UnitBit' || r.kind === 'Unit'
    ? cardFace(id, { reward: true, amount: r.kind === 'UnitBit' ? r.value : 0 })
    : img(art, 163)
  return `<article class="earnedPage">${section(r.title)}${reward}<div><h2>${caption}</h2><b>${effect}</b>${small(detail)}</div>${B('next', 'Continue', 'green')}</article>`
}
function performerStats(id, lv, xpAward = 0) {
  const bonus = buffs()
  // A level-up can cross a commander threshold in the same transaction.
  if (xpAward)
    for (const reward of D.command.slice(level())) {
      if (reward.Points > P.xp + xpAward) break
      if (reward['Reward Type'] in bonus) bonus[reward['Reward Type']] = +reward['Reward Value']
    }
  return stats(id, lv, P.mp[id], bonus)
}
function upgradeValues(id, l, xpAward = 0) {
  let t = U[id]
  if (t.raw)
    return ['Effect1', 'Effect2']
      .map((k, i) => ['Effect ' + (i + 1), +curve(t.raw[k], l).toFixed(2)])
      .concat([['Charges', t.raw.Charge]])
  let z = performerStats(id, l, xpAward)
  return [
    ['Health', Math.floor(z.hp)],
    ['Damage', Math.floor(z.display)],
    ['Commander', P.xp + xpAward],
  ]
}
let priorUpgrade
function upgradePage(t) {
  let level = P.lv[sel],
    now = upgradeValues(sel, level),
    prev =
      priorUpgrade?.id === sel && priorUpgrade.level === level - 1
        ? priorUpgrade.values
        : upgradeValues(sel, level - 1)
  const art = t.raw ? t.art : formArt(t, level >= 10 ? 2 : level >= 5 ? 1 : 0)
  const reward = t.raw
    ? tr('Charges ', 'Kullanım ') + now[2][1]
    : tr('Reward ', 'Ödül ') + img(34, 28) + ' +' + fmt(cmd.unitLevel[level - 1])
  return `<article class="won">
    ${wallet()}${img(art, 169)}
    <h2 class="levelToken">${level}</h2>
    ${section(nameTag(sel) + tr(' Level Up!', ' Seviye Atladı!'))}
    <div class="deltas">${html(now.slice(0, 2), ([label, value], i) => {
      const caption = tr(label, (t.raw ? ['Etki 1', 'Etki 2'] : ['Can', 'Hasar'])[i])
      return `<div class="delta">${statIcon(t.raw ? 'skill' : i ? 'damage' : 'hp')}
        <span>${caption}</span><b data-from="${prev[i][1]}" data-end="${value}">${fmt(value)}</b></div>`
    })}</div>
    <div class="xpPrize">${reward}</div>
    ${B('finishUpgrade', tr('Continue', 'Devam'), 'green')}
  </article>`
}
function timeline(host, duration, draw) {
  let zero = performance.now()
  function frame(t) {
    if (!host?.isConnected) return
    let ms = frozen ? duration : clamp(t - zero, 0, duration)
    draw(ms)
    if (ms < duration) requestAnimationFrame(frame)
  }
  frame(zero)
}
function animateUpgrade() {
  let host = $('.won'),
    rows = [...host.querySelectorAll('.delta')],
    badge = host.querySelector('.levelToken')
  const lv = P.lv[sel],
    xp = host.querySelector('header .value'),
    target = D.command[level()]?.Points || '★'
  let last = -1
  if (!frozen) {
    for (let i = 0; i < 17; i++) {
      let glint = document.createElement('span')
      glint.className = 'glint'
      glint.textContent = '✦'
      host.append(glint)
      let theta = i * 2.4,
        dx = 138 * Math.cos(theta),
        dy = 123 * Math.sin(theta)
      glint.animate(
        [
          { transform: 'scale(0)' },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(160deg)', offset: 0.65 },
          { transform: 'translate(' + dx + 'px,' + (dy + 46) + 'px) scale(0)' },
        ],
        { duration: 1150, delay: 300 + i * 32, fill: 'both' },
      ).onfinish = () => glint.remove()
    }
  }
  timeline(host, 1700, (ms) => {
    const value = host.querySelectorAll('header .value')[2]
    if (priorUpgrade?.id === sel && value && !stress) {
      const spent = U[sel].price.coins[lv - 1 - U[sel].price.start]
      value.textContent = fmt(P.Coin + Math.round(spent * clamp((1550 - ms) / 500, 0, 1)))
    }
    badge.textContent = ms < 380 ? lv - 1 : lv
    if (xp && sel < 120 && !stress)
      xp.textContent = fmt(P.xp - Math.round(cmd.unitLevel[lv - 1] * clamp((1500 - ms) / 430, 0, 1))) + '/' + target
    rows.forEach((row, i) => {
      let e = row.querySelector('b'),
        start = 480 + 280 * i,
        k = clamp((ms - start) / 390, 0, 1)
      let from = +e.dataset.from,
        to = +e.dataset.end
      let value = from + (to - from) * k
      e.textContent = fmt(
        Number.isInteger(to) && Number.isInteger(from) ? Math.round(value) : +value.toFixed(2),
      )
      row.style.visibility = ms < start ? 'hidden' : 'visible'
      row.style.transform = 'translateY(' + Math.max(0, 1 - (ms - start) / 260) * 16 + 'px)'
      if (ms >= start && last < i) {
        last = i
        if (!frozen) sound('score')
      }
    })
  })
}
function masteryPage(r) {
  let gains = r.gains || r.deck.map(() => r.mp)
  return `<div class="prize">${big(tr('Mastery', 'Ustalık'))}
    ${grid(html(r.deck, (id, i) => B('masterBoost ' + id, `${img(U[id].art, 60)}${nameTag(id)}<b>${!gains[i] && P.mp[id] === 10000 ? 'MAX' : '+' + gains[i]}</b>${bar(P.mp[id], U[id].track.find((g) => g.gate > P.mp[id])?.gate || 10000, P.mp[id] + ' pts')}`, 'receipt')))}
    <div class="pool">${img(34, 54)}<h2>+${sum(gains)}</h2></div>
    ${B('toResult', tr('Back to summary', 'Özete dön'), 'green')}</div>`
}
function animateMastery() {
  let host = $('.prize'),
    pool = host.querySelector('.pool'),
    cards = [...host.querySelectorAll('.receipt')],
    r = P.result
  if (!r) return
  let gains = r.gains || r.deck.map(() => r.mp),
    launched = new Set(),
    hit = new Set()
  timeline(host, 4620, (ms) => {
    let remaining = sum(gains)
    cards.forEach((el, i) => {
      const end = 1820 + i * 515,
        start = end - 990,
        id = r.deck[i],
        n = gains[i],
        progress = clamp((ms - start) / 890, 0, 1)
      const arrived = Math.round(n * clamp((ms - end + 300) / 300, 0, 1)),
        pts = P.mp[id] - n + arrived
      remaining -= Math.floor(progress * n)
      const gate = U[id].track.find((g) => g.gate > P.mp[id])?.gate || 10000
      el.querySelector('.bar b').textContent = pts + ' pts'
      el.querySelector('.bar span').style.width = (100 * pts) / gate + '%'
      el.querySelector(':scope > b').style.visibility = ms >= end ? 'visible' : 'hidden'
      if (!frozen && n && ms >= start && !launched.has(i)) {
        launched.add(i)
        let rect = el.getBoundingClientRect(),
          bounds = root.getBoundingClientRect(),
          x = (rect.left + rect.width / 2 - bounds.left) / scl,
          y = (rect.top + rect.height / 2 - bounds.top) / scl
        for (let j = 0; j < Math.min(7, n); j++) {
          let gear = document.createElement('span')
          gear.className = 'flyingGear'
          gear.innerHTML = img(34, 22)
          host.append(gear)
          let path = (x, y, r) => ({ transform: `translate(${x - 11}px,${y - 11}px) rotate(${r}deg)` })
          gear.animate(
            [path(180, H * 0.705, 0), path(180 + 28 * Math.sin(4 * j + i), H * 0.64, 145), path(x, y, 360)],
            { duration: 730, delay: 42 * j, easing: 'ease-in', fill: 'backwards' },
          ).onfinish = () => gear.remove()
        }
      }
      if (!frozen && n && ms >= end && !hit.has(i)) {
        hit.add(i)
        sound('score')
        el.animate([{ scale: 1 }, { scale: 1.13, filter: 'brightness(1.8)' }, { scale: 1 }], {
          duration: 375,
        })
      }
    })
    pool.querySelector('h2').textContent = '+' + remaining
    pool.style.opacity = sum(gains) ? clamp((4620 - ms) / 460, 0, 1) : 0
  })
}

let prizeIndex = 0,
  holdSlot = null,
  eatClick = 0
function chestStage(tier) {
  return `<canvas class="chestArt" width="720" height="880" data-tier="${tier}" aria-hidden="true"></canvas>`
}
function sealedTin(a) {
  return `<article class="tinStage sealed">${cross()}${section(tiers[a.tier] + tr(' Chest', ' Sandık'))}
    ${chestStage(a.tier)}
    <button class="chestHit" data-a="flip" aria-label="${tr('Open chest','Sandığı aç')}"></button>
    ${B('flip', tr('Open chest', 'Sandığı aç'), 'green')}</article>`
}
function prizeCard(d) {
  const face = d.id != null
    ? cardFace(d.id, { reward: true })
    : `<div class="currencyPrize">${img(currency(d.k), 64)}${resourceLabel(d.k)}</div>`
  return `<div class="receipt dropCard">${face}<h2>+${fmt(d.amount)}</h2></div>`
}
function singlePrize(a) {
  let ix = Math.min(prizeIndex, a.drops.length - 1)
  return `<article class="tinStage firstPrize">${section(tiers[a.tier] + ' • ' + (ix + 1) + ' / ' + a.drops.length)}
    ${chestStage(a.tier)}
    <div class="centerPrize" data-next>${prizeCard(a.drops[ix])}</div>
    ${B('skipTin', tr('Show all', 'Tümünü göster'), 'gold')}</article>`
}
function prizeFan(a) {
  let total = a.drops.length
  return `<article class="tinStage fan ${!a.tier && !a.doubled ? 'bronzeTin' : ''} ${total > 3 ? 'many' : ''}">${section(tr('Your prizes', 'Ödüllerin'))}
    <div class="fanGrid">${html(a.drops, prizeCard)}</div>
    ${!a.doubled ? B('double', tr('Double cards', 'Kartları katla'), 'gold') : ''}
    ${B('finishTin', tr('Continue', 'Devam'), 'green')}</article>`
}
function replaceTin(v) {
  if (stack.at(-1) === 'pack' || stack.at(-1) === 'packFlip') {
    stack[stack.length - 1] = v
    modal.dataset.screen = v
    modal.firstElementChild.innerHTML = popup(v)
    animateTin(v)
  }
}
function liftLid() {
  const canvas = modal.querySelector('.sealed .chestArt')
  if (!canvas || stack.at(-1) !== 'pack') return
  const stage = canvas.parentElement
  if (stage.classList.contains('opening')) return replaceTin('packReveal')
  stage.classList.add('opening')
  stage.querySelector('button.green').textContent = tr('Show all', 'Tümünü göster')
  prizeIndex = 0
  sound('latch')
  let chimed = false
  // The ledger has already delivered the drops. Only advance the mounted chest.
  timeline(canvas, chest.duration, ms => {
    chest.paint(canvas, ms)
    if (!chimed && ms >= 345) {
      chimed = true
      sound('open')
    }
    if (ms >= chest.duration) replaceTin('packFlip')
  })
}
function nextPrize() {
  if (stack.at(-1) !== 'packFlip') return
  if (++prizeIndex < (P.reveal?.drops.length ?? 2)) {
    sound('deal')
    replaceTin('packFlip')
  } else replaceTin('packReveal')
}
function animateTin(v) {
  const host = $('.tinStage')
  if (!host) return
  const canvas = host.querySelector('.chestArt')
  if (canvas) chest.paint(canvas, v === 'pack' ? 0 : chest.duration)
  if (v === 'pack') return
  const one = v === 'packFlip',
    cards = [...host.querySelectorAll('.receipt')]
  const drops = P.reveal?.drops
  if (one) {
    if (!prizeIndex && !frozen)
      canvas.animate([{ transform: 'translate(-50%,-50%)' },
        { transform: 'translate(-50%,-50%) translateY(132px) scale(.6)' }],
        { duration: 400, easing: 'cubic-bezier(.2,.75,.3,1)' })
    for (let i = 0; i < 21; i++) {
      let part = document.createElement('i')
      part.className = 'paper'
      host.prepend(part)
      part.animate(
        [
          { transform: 'translate(0,0)' },
          {
            transform: `translate(${Math.sin(i * 4) * 175}px,${-130 - Math.random() * 220}px) rotate(${i * 65}deg)`,
            opacity: 0,
          },
        ],
        { duration: 670 + Math.random() * 460 },
      ).onfinish = () => part.remove()
    }
    if (!frozen)
      setTimeout(
        () => {
          if (host.isConnected) nextPrize()
        },
        prizeIndex === 0 ? 1670 : 1540,
      )
  }
  cards.forEach((el, i) => {
    const d = drops?.[one ? prizeIndex : i],
      wait = one ? 0 : i * 95
    if (!frozen) {
      let dx = 180 - el.offsetLeft - el.offsetWidth / 2
      el.animate(
        [
          {
            transform: one ? 'translateY(70px) perspective(420px) rotateY(-92deg) scale(.5)' :
              `translate(${dx}px,25px) perspective(360px) rotateY(-100deg) scale(.76)`,
            opacity: 0,
          },
          {
            transform: 'translateY(-7px) perspective(360px) rotateY(10deg)',
            filter: 'brightness(1.4)',
            offset: 0.74,
          },
          { transform: 'none' },
        ],
        { duration: 400, delay: wait, fill: 'backwards' },
      )
    }
    if (!d) return
    const amount = el.querySelector('h2'),
      id = d.id,
      req = id != null && price(id).bits
    let ding = false
    timeline(el, wait + 930, (ms) => {
      let k = clamp((ms - wait - 230) / 680, 0, 1),
        n = Math.round(d.amount * k)
      amount.textContent = '+' + fmt(n)
      if (req) {
        let count = P.bits[id] - d.amount + n
        const face = el.querySelector('.collectible')
        face.querySelector('.cardMeter').style.setProperty('--progress', clamp(count / req, 0, 1) * 100 + '%')
        face.classList.toggle('can', count >= req)
      }
      if (!ding && k === 1 && !frozen) {
        ding = true
        sound('score')
      }
    })
  })
}
function grab(e) {
  const slot = e.target.closest('[data-a^="slot"]')
  if (slot && slot.classList.contains('tile')) {
    let hold = (holdSlot = { slot, id: e.pointerId, x: e.clientX, y: e.clientY })
    hold.timer = setTimeout(() => {
      if (!slot.isConnected) return
      hold.active = true
      slot.classList.add('vacated')
      sound('slide')
    }, 440)
  }
}
function unhold(e) {
  if (!holdSlot || holdSlot.id !== e.pointerId) return
  clearTimeout(holdSlot.timer)
  if (holdSlot.active) {
    holdSlot.slot.classList.remove('vacated')
    eatClick = performance.now() + 400
  }
  holdSlot = null
}
window.addEventListener('pointermove', (e) => {
  if (holdSlot && Math.hypot(e.clientX - holdSlot.x, e.clientY - holdSlot.y) > 16 * scl) unhold(e)
})

// Unlock credit is already durable. The sequence can be interrupted at any point.
async function releaseMortar() {
  sel = 10
  const old = P.xp - cmd.unitLevel[0],
    cap = D.command.find((x) => x.Points > old)?.Points || '★'
  const node = $('.roadGift') || $('.marker')
  node.disabled = true
  sound('open')
  const origin = node.getBoundingClientRect()
  const stage = root.getBoundingClientRect()
  confetti(
    36,
    (origin.x + origin.width / 2 - stage.x) / scl,
    (origin.y + origin.height / 2 - stage.y) / scl,
    108,
    H - 44,
  )
  await delay(390)
  if (!node.isConnected) return

  route('collection', false, -1)
  const tile = $('.inventory [data-a="unit 10"]'),
    xp = $('header .value')
  const grid = $('.inventory')
  grid.scrollTop = Math.max(0, tile.offsetTop - 115)
  setTimeout(() => {
    if (grid.isConnected) grid.scrollBy({ top: 58, behavior: 'smooth' })
  }, 820)
  tile.classList.add('released')
  const chain = document.createElement('div')
  chain.className = 'chain'
  chain.innerHTML = img(60, 40) + html(seq(8), (i) => img(35, 16))
  tile.append(chain)
  xp.textContent = old + '/' + cap
  await delay(440)
  if (!tile.isConnected) return
  sound('break')
  ;[...chain.children].forEach((el, i) => {
    el.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(-52px) rotate(70deg)', offset: 0.28 },
        { transform: 'translate(' + (i - 4) * 42 + 'px,475px) rotate(350deg)' },
      ],
      { duration: 680, fill: 'forwards' },
    )
  })
  await delay(720)
  if (!tile.isConnected) return
  chain.remove()
  sound('upgrade')
  tile.insertAdjacentHTML('beforeend', '<strong class="credit">+25</strong>')
  const rect = tile.getBoundingClientRect(),
    bounds = root.getBoundingClientRect()
  confetti(34, (rect.x - bounds.x) / scl + 30, (rect.y - bounds.y) / scl + 25, 29, 28)
  timeline(tile, 560, (t) => {
    xp.textContent = Math.round(old + (25 * t) / 560) + '/' + (D.command[level()]?.Points || '★')
  })
  await delay(560)
  if (tile.isConnected && P.guide && !stack.length) {
    tile.querySelector('.credit')?.remove()
    tile.dataset.a = 'guideEquip'
    tile.classList.remove('released')
    tile.classList.add('guideTile')
    tile.insertAdjacentHTML('beforeend', '<strong class="equipTag">' + tr('Equip', 'Kuşan') + ' ›</strong>')
    awards()
  }
}

// Read the earned amounts from the transaction. No new rolls at presentation time.
function receiptRows() {
  const rows = []
  if (P.washerLesson)
    rows.push({
      art: 35,
      label: '+' + tutorial.chipAmount + tr(' washers · 1 washer = 10 mastery', ' pul · 1 pul = 10 ustalık'),
    })
  if (P.passPrompt)
    rows.push({
      art: 37,
      label: tr('Carnival pass · See the heart on the midway', 'Panayır bileti · Ana ekrandaki kalbe dokun'),
    })
  for (const q of P.queue) {
    if (q.gate != null || ['DamageBonus', 'HealthBonus'].includes(q.kind)) rows.push(awardPage('', q, true))
    else rows.push({ art: U[q.id]?.art ?? 36, label: q.title + ' · ' + (q.text || q.value || '') })
  }
  if (P.result) {
    const slot = P.tinKeys?.find((s) => s?.serial === P.played)
    if (slot)
      rows.push({
        art: 40 + slot.tier,
        label: resourceLabel('BitPack' + tiers[slot.tier]) + tr(' · Ready to open', ' · Açılmaya hazır'),
      })
    if (P.roadReady)
      rows.push({
        art: U[10].art,
        label: tr('Claim ' + U[10].name + ' on the midway', 'Ana ekrandaki ödülü al · ' + U[10].name),
      })
    if (!rows.length) rows.push({ art: 36, label: tr('Tickets', 'Bilet') + ' · ' + P.tickets })
  }
  return rows
}
function receiptHTML(rows) {
  return html(
    rows,
    (x) => {
      const t = performers.has(x.art) && T[baseArt(x.art)]
      const label = t ? safe(x.label).replace(t.name, nameTag(t.type)) : safe(x.label)
      return `<div>${img(x.art, 24)}<span>${label}${x.detail ? small(safe(x.detail)) : ''}</span></div>`
    },
  )
}
function victoryShow() {
  const host = $('.result')
  for (let j = 0; j < 34; j++) {
    const part = document.createElement('i')
    const dir = j % 2 ? 1 : -1,
      x = dir > 0 ? 0 : 360
    part.className = 'streamer'
    part.innerHTML = j % 6 === 0 ? img(36, 21) : ''
    part.style.color = ['#ffdc6b', '#f06e50', '#26e6db', '#fff6db'][j % 4]
    host.append(part)
    part.animate(
      [
        { transform: `translate(${x}px,${H * 0.45}px)` },
        {
          transform: `translate(${x + dir * (30 + j * 4)}px,${H * (0.02 + 0.035 * (j % 6))}px) rotate(280deg)`,
          offset: 0.38,
        },
        { transform: `translate(${x + dir * (48 + j * 6)}px,${H * 0.61}px) rotate(675deg)`, opacity: 0 },
      ],
      { duration: 1100 + (j % 5) * 120, delay: 60 + j * 10, fill: 'both' },
    ).onfinish = () => part.remove()
  }
}
