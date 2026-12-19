function strategy(m) {
  let a = m.hand.map((c) => {
    let n = m.count[0][c.parent] || 0
    if (m.decks[0].includes(10)) {
      const weight = { 10: 63, 1: 69, 4: 48, 3: 36 }[c.base] || 0
      if (c.cardEffect === 2) return weight * Math.max(1, n / (c.base === 1 || c.base === 4 ? 3 : 1)) + 15
      if (c.cardEffect === 1) return c.base === 10 ? 53 : 10
      return weight + (m.count[0][c.base] ? 0 : 8)
    }
    return (
      (c.cardEffect === 2 ? 100 + n : c.cardEffect === 1 ? 12 : 0) +
      ({ 10: 65, 3: 38, 1: 55, 4: 30, 0: 18 }[c.base] || 0)
    )
  })
  return a.indexOf(Math.max(...a))
}
function runBout(idle = false, rank = false, stop = 'done') {
  start(rank)
  while (M.state !== stop && M.elapsed < 3000) {
    if (!idle && M.state === 'draft') commit(M, strategy(M))
    tick(M)
  }
  if (M.state !== stop)
    throw Error('Unresolved bout ' + M.serial + ' ' + M.state + ' ' + JSON.stringify(M.count))
  return P.result
}
function traverse() {
  let time = clock(),
    prior = clock,
    cleared = new Set(),
    startedClean = P.played === 0 && P.best === 0
  clock = () => time
  try {
    while (P.best < 6420 && P.played < 1500) {
      let r = runBout()
      if (r.win) cleared.add(M.arena + 1)
      optional()
      if (P.roadReady) claimRoad()
      P.result = null
      P.queue = []
      dailyGift('DailyDeal')
      dailyGift('StoreBitPack')
      dailyGift('StoreBitPack')
      dailyGift('StoreCoin')
      buildDeals().forEach((d, i) => {
        if ([10, 3, 1].includes(d.id)) buyDeal(i)
      })
      dailyGift('StoreChip')
      dailyGift('ChipPackPopup')
      for (let id of [10, 3, 1, 4, ...P.deck, ...T.map((t) => t.type)])
        if (P.Chip && P.lv[id] && P.mp[id] < 10000) {
          wind(id, Math.min(P.Chip, Math.ceil((10000 - P.mp[id]) / 10)))
          break
        }
      while (buyTin(3)) {}
      while (P.tins.length) {
        openTin(0)
        doubleTin()
        P.reveal = null
      }
      if (P.lv[10] && !P.deck.includes(10)) equip(10, 0)
      for (let id of [10, 3, 1, 4]) while (upgrade(id)) {}
      for (let t of T) while (P.lv[t.type] && P.lv[t.type] < 6 && upgrade(t.type)) {}
      time += 86400000
      daily()
    }
    return { startedClean, cleared: cleared.size, tickets: P.best, matches: P.played }
  } finally {
    clock = prior
  }
}

function driveToFight(m) {
  while (m.state === 'draft' || m.state === 'pick' || m.state === 'countdown') {
    if (m.state === 'draft') commit(m, strategy(m))
    tick(m)
  }
}
function dryRun() {
  let overlaps = 0,
    first = '',
    levels = 0,
    waves = 0
  for (let i = 0; i < 17; i++) {
    P.arena = i
    P.best = P.tickets = D.venues[i].start
    let m = start()
    m.noFire = true
    levels++
    for (let w of D.waves.filter((w) => w.level === i + 1)) {
      if (w.round > 1) {
        m.loser = w.round % 2
        m.round = w.round
        deal(m)
      }
      driveToFight(m)
      waves++
      // Check the formation before the first collision pass as well as in motion.
      for (let j = 0; j <= 256; j++) {
        if (j) tick(m)
        for (let a = 0; a < m.troops.length; a++)
          for (let b = a + 1; b < m.troops.length; b++) {
            let u = m.troops[a],
              v = m.troops[b]
            const gap = u.side === v.side ? u.footRadius + v.footRadius : 18
            if (!(dist(u, v) >= (gap - 0.001) ** 2)) {
              overlaps++
              first ||= 'Arena ' + (i + 1) + ' round ' + w.round + ' tick ' + j + ' ' + u.type + '/' + v.type
            }
          }
      }
    }
  }
  return { levels, overlaps, first, waves }
}
function peak() {
  let m = start()
  for (let i = 1; i < 4; i++) {
    driveToFight(m)
    m.round++
    m.loser = i % 2
    deal(m)
  }
  driveToFight(m)
  for (let j = 0; j < 46 && m.state === 'fight'; j++) tick(m)
  return m
}
function installQA() {
  const isolate = (suffix = 'render') => {
    mode = 'campaign'
    qaKey = 'qa.' + suffix + '.'
    restore(true)
    M = null
    instant = false
    stress = false
    frozen = false
    sel = 0
    tin = 1
    priorUpgrade = null
    prizeIndex = 0
    stack = []
    returnPath = []
  }
  const qa = (window.sonarQA = {
    get frames() {
      return frameCount
    },
    async play(test) {
      let before = { P, M, mode, qaKey, view, instant, clock, stack, frozen, playing }
      try {
        isolate(test)
        instant = true
        if (test === 'afk') {
          let r = runBout(true)
          return { won: r.win, elapsedMs: Math.round(M.elapsed * 1000) }
        }
        if (test === 'campaign') return traverse()
        if (test === 'noFire') return dryRun()
        if (test === 'sandbox') {
          let prior = localStorage.getItem(key())
          mode = 'power'
          restore(true)
          let allUnlocked = [...T, ...C].every((t) => owned(t.type)) && slots() === 3 && venue() === 16
          if (!equip(10, 0) || !upgrade(10)) throw Error('Equip or level failed')
          mode = 'campaign'
          restore()
          return { allUnlocked, campaignUnchanged: prior === localStorage.getItem(key()) }
        }
        if (test === 'pause') {
          let r
          do {
            r = runBout(false, false, 'versus')
            if (!r.win) P.result = null
          } while (!r.win)
          route('battle', false)
          openPanel('pause')
          if (!paused || M.state !== 'versus') throw Error('Missing final-heart pause')
          action('resume')
          tick(M)
          let pockets = JSON.stringify(P.tins),
            coins = P.Coin,
            tickets = P.tickets,
            mp = JSON.stringify(P.mp)
          restore()
          settle(M, true, 12)
          return {
            grants: Object.keys(P.receipts).filter((k) => k === 'bout' + M.serial).length,
            rewardPersisted:
              P.result.serial === M.serial &&
              JSON.stringify(P.tins) === pockets &&
              P.Coin === coins &&
              P.tickets === tickets &&
              mp === JSON.stringify(P.mp) &&
              coins === r.old + r.base + r.bonus,
          }
        }
        throw Error('Unknown replay')
      } finally {
        P = before.P
        M = before.M
        mode = before.mode
        qaKey = before.qaKey
        instant = before.instant
        clock = before.clock
        frozen = before.frozen
        playing = before.playing
        stack = before.stack
        if (view !== before.view && before.view) route(before.view, false)
      }
    },
    async dense() {
      isolate('dense')
      instant = true
      peak()
      instant = false
      route('battle', false)
      await delay(100)
    },
    async show(v, long = false) {
      isolate()
      stress = long
      frozen = true
      instant = true
      let overlay = ''
      if (long) P.name = 'İğneci Şölen'
      if (
        [
          'rankLobby',
          'rankTrack',
          'spells',
          'spellInfo',
          'spellEquip',
          'spellUpgrade',
          'cast',
          'deckDraft',
          'rankCap',
          'leagueRewards',
          'rankCycle',
        ].includes(v)
      )
        P = fresh(true, 317)
      if (['spellInfo', 'spellEquip', 'spellUpgrade', 'spellReward'].includes(v)) sel = 122
      if (['equip', 'unlock', 'masteryUnlock'].includes(v)) {
        sel = 10
        P.lv[10] = 1
      }
      if (v === 'deckDraft') {
        team = []
        opp = []
        rollTeam()
      }
      if (v === 'claim') {
        runBout()
        P.result = null
      }
      if (v === 'arena' || v === 'arenaChange') {
        P.best = 150
        P.arena = 1
      }
      if (
        [
          'results',
          'rankResults',
          'defeat',
          'masteryResults',
          'settlement',
          'awardQueue',
          'adPreview',
        ].includes(v)
      ) {
        if (v === 'rankResults') {
          P = fresh(true, 317)
          daily()
          runBout(false, true)
        } else runBout(v === 'defeat')
      }
      if (v === 'upgrade') {
        P.lv[0] = 2
        P.xp = cmd.unitLevel[1]
      }
      if (v === 'masteryUnlock') {
        sel = 0
        master(sel, 20)
      }
      if (v === 'buffReward') {
        P.xp = 400
        progress()
        P.queue = P.queue.filter((q) => q.kind === 'DamageBonus')
      }
      if (['pack', 'packFlip', 'packReveal', 'bronze'].includes(v)) {
        runBout()
        P.result = null
        if (v === 'bronze') {
          openTin(0)
          P.reveal = null
          runBout()
          P.result = null
        }
        openTin(0)
      }
      let battle = [
        'battle',
        'hud',
        'draft',
        'tutorial',
        'inspect',
        'emotes',
        'comeback',
        'countdown',
        'pause',
        'surrender',
        'round',
        'opponent',
        'cast',
        'waitOpponent',
        'reconnect',
      ].includes(v)
      if (battle) {
        start()
        if (!['draft', 'tutorial'].includes(v)) {
          driveToFight(M)
          if (v === 'hud') peak()
          else if (v === 'countdown') {
            M.state = 'countdown'
            M.age = 0
          } else if (v === 'round') {
            while (M.state === 'fight') tick(M)
          } else {
            M.round++
            M.loser = v === 'comeback' ? 0 : 1
            M.hp[M.loser]--
            deal(M)
          }
        }
        for (let u of M.troops) u.age = 2
        route('battle', false)
        if (v === 'inspect') page.classList.add('inspect')
        if (['pause', 'emotes', 'surrender', 'opponent', 'cast', 'reconnect'].includes(v)) overlay = v
        if (v === 'waitOpponent') $('#action').innerHTML = section('Waiting for rival…')
        if (v === 'countdown' || v === 'round') $('#action h1').style.animation = 'none'
      } else if (mainScreens.includes(v)) route(v, false)
      else {
        route(
          [
            'actions',
            'detail',
            'equip',
            'empty',
            'ability',
            'mastery',
            'upgrade',
            'milestone',
            'spellInfo',
            'spellEquip',
            'spellUpgrade',
            'spellLock',
          ].includes(v)
            ? 'collection'
            : [
                  'packInfo',
                  'dealPopup',
                  'refresh',
                  'dailyBonus',
                  'shortage',
                  'confirm',
                  'bundleInfo',
                ].includes(v)
              ? 'shop'
              : 'home',
          false,
        )
        if (!['claim', 'arena', 'settlement', 'offlineHint', 'lockedHint', 'clan'].includes(v)) overlay = v
        if (v === 'settlement') confetti(36)
        if (v.endsWith('Hint') || v === 'clan')
          toast(
            v === 'clan'
              ? 'Club • Coming soon'
              : v === 'lockedHint'
                ? 'Commander level 10 required'
                : 'Purchases unavailable offline',
          )
      }
      if (overlay) openPanel(overlay)
      instant = false
      await document.fonts.ready
      await delay(630)
      for (let anim of root.getAnimations({ subtree: true })) {
        if (Number.isFinite(anim.effect.getTiming().iterations) && anim.playState === 'running') anim.finish()
      }
    },
  })
}
