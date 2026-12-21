function tapsUntilEnd(b, path, stopSeeking = false, final = false) {
  let used = '',
    next = 0
  while (!b.end && b.time < 1500) {
    if (b.time >= next) {
      if (path && b.legal()) {
        let o = b.stacks[+path[0] - 1][0]
        if (!b.group(o).length) throw Error('Illegal replay ' + b.n + ' ' + used)
        b.send(o)
        used += path[0]
        path = path.slice(1)
      }
      next = b.time + 0.45
    }
    b.tick()
    if (final && !b.grid.size) break
    if (stopSeeking && !path && b.wait > 3 && !b.flights.length && !b.legal()) break
  }
  return used
}
// Legal front taps found by simulation. The static candidates for 8
// and 13 rely on access to sealed or obstructed cells.
const timedRoutes = {
  8: '111323342334422224231',
  13: '1112133423343322244412',
  20: '112343343421123411111242442233333131424232113443112',
  23: '11121333111111111111111133223232323232323333333322222232322',
}
function solve(b) {
  if (timedRoutes[b.n]) return tapsUntilEnd(b, timedRoutes[b.n])

  let plan = PLAN[b.n - 1],
    path = plan.columns1Based.slice(plan.prefill),
    used = ''
  while (!b.end && b.time < 3000) {
    if (
      b.time >= b.auto - 0.4 &&
      path &&
      b.legal() &&
      (!b.docks.length || b.wait > (b.n >= 21 ? 7.5 : 1.3))
    ) {
      let o = b.stacks[+path[0] - 1][0]
      if (!b.group(o).length) break
      b.send(o)
      used += path[0]
      path = path.slice(1)
    }
    b.tick()
  }
  return used
}

if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('sonarQA') === '1') {
  const qaKey = saveKey + '-test'
  function reset(n) {
    if (full) exitFull()
    clearTimeout(toastTimer)
    $('notice').style.opacity = 0
    $('notice').textContent = ''
    returnPage = null
    offer = 'starter_pack'
    saveId = qaKey
    P = profile()
    P.level = n
    P.cleared = n - 1
    P.wins = n - 1
    P.gold += 20 * (n - 1)
    P.stock = unlocks.map((k) => (k < n ? 2 : 0))
    job = null
    effects.innerHTML = ''
    effects.style.maskImage = ''
    effects.style.background = ''
    elapsed = 0
    freeze = false
    stress = false
  }
  function advance(t) {
    for (let i = 0; i < Math.round(t * 60); i++) B.tick()
  }
  function populate() {
    reset(1)
    board(1, true)
    B.signal = () => {}
    B.send(B.stacks[0][0])
    advance(15.5)
    for (let [i, t] of [
      [1, 0.66],
      [0, 0.8],
      [1, 0.54],
      [0, 5.15],
    ]) {
      B.send(B.stacks[i][0])
      advance(t)
    }
    B.signal = feedback
    drawBoard(B, 3, 0)
    updateLabels()
  }
  window.sonarQA = {
    get frames() {
      return renderFrames
    },
    async dense() {
      populate()
    },
    async play(mode) {
      if (mode === 'sandbox') {
        if (job || !B) {
          reset(1)
          board(1, true)
        }
        const original = saveId,
          before = JSON.stringify([localStorage.getItem(original), P])
        enterFull()
        let key = saveId
        preview = { ...P, avatar: 'santa', frame: 2 }
        action('apply')
        let allUnlocked = read(key).stock.every(Boolean) && LEVELS.every((l) => P.seen[l.level])
        exitFull()
        return {
          allUnlocked,
          campaignUnchanged: before === JSON.stringify([localStorage.getItem(original), P]),
        }
      }
      reset(1)
      board(1, true)
      if (mode === 'afk') {
        lesson('firstTap')
        // This puzzle waits indefinitely for the first legal input.
        let t = 0
        for (; t < 3600; t++) runIdle()
        function runIdle() {
          B.tick()
          guideClock += 1 / 60
        }
        return { won: B.end === 'win', elapsedMs: (t * 1000) / 60 }
      }
      if (mode === 'noFire') {
        let levels = 0,
          overlaps = 0,
          first = ''
        for (let n = 1; n <= 25; n++) {
          let b = new Board(n)
          b.noFire = true
          let pts = []
          for (let o of b.queue.concat(b.docks)) {
            let p = spot(b, o)
            for (let k of pts)
              if (Math.hypot(k.x - p.x, k.y - p.y) < (k.s + p.s) * 0.99) {
                overlaps++
                first ||= 'Level ' + n + ' column ' + (o.x + 1)
              }
            pts.push(p)
          }
          for (let i = 0; i < 60; i++) b.tick()
          levels++
        }
        return { levels, overlaps, first }
      }
      if (mode === 'campaign') {
        let startedClean = P.level === 1 && !P.cleared && P.gold === 1000 && !P.stock.some(Boolean),
          cleared = 0
        freeze = true
        for (let n = 1; n <= 25; n++) {
          let b = new Board(P.level)
          solve(b)
          if (b.end !== 'win') break
          award(P, b.n, qaKey)
          cleared = P.cleared
        }
        return { cleared, startedClean }
      }
      if (mode === 'pause') {
        B.signal = () => {}
        tapsUntilEnd(B, '1111122222', false, true)
        B.signal = feedback
        syncDeparture()
        startFinale()
        freeze = true
        run(0.05)
        freeze = false
        while (!B.end && B.time < 200) run(0.1)
        if (B.end !== 'win') return { grants: 0, rewardPersisted: false }
        let paid = P.gold
        freeze = true
        run(0.05)
        freeze = false
        run(0.1)
        let disk = read(qaKey)
        award(disk, 1, qaKey)
        return {
          grants: (disk.gold - 1000) / 20,
          rewardPersisted: paid === 1020 && disk.gold === paid && disk.level === 2,
        }
      }
      throw Error('Unknown replay')
    },
    async show(id, long = false) {
      let n =
        {
          swipe: 2,
          speed: 4,
          speedOn: 2,
          glove: 6,
          unlock: 3,
          boostGuide: 6,
          iris: 2,
          pairIntro: 7,
          hiddenIntro: 12,
          iceIntro: 18,
          selectColor: 9,
          selectGlove: 6,
          buyBoost: 7,
          hard: 10,
          preFail: 22,
          stuck: 22,
          revive: 22,
          loss: 22,
          results: 1,
          finalArrival: 1,
          firstTap: 1,
          hud: 1,
          countdown: 1,
        }[id] || 5
      reset(n)
      stress = long
      if (long) {
        P.gold = 9999999999
        P.name = 'Çığ Şöleni ğ ş ı İ ö ü ç'
        P.lang = 'Türkçe'
      }
      if (
        [
          'home',
          'shop',
          'shopCombo',
          'shopGold',
          'leaderboard',
          'teams',
          'collection',
          'profile',
          'editProfile',
          'name',
          'settings',
          'language',
          'info',
          'lives',
          'starter',
          'noAds',
          'purchase',
          'purchaseFail',
          'rewards',
        ].includes(id)
      ) {
        toHome()
        if (tabs.includes(id) || id.startsWith('shop')) {
          page = id.startsWith('shop') ? 'shop' : id
          scroll = id === 'shopGold' ? -1 : id === 'shopCombo' ? -2 : 0
          renderPage()
        } else {
          preview = { ...P }
          info = 'Customer Care'
          openModal(id)
        }
      } else {
        P.fast = id === 'speedOn'
        board(n, true)
        if (['stuck', 'preFail', 'revive', 'loss'].includes(id)) {
          // Replay legal taps until the dock colors are enclosed. Keep seeking
          // live so rotating, opening a slot and using a magnet still work.
          B.signal = () => {}
          tapsUntilEnd(B, '11121324123', id === 'stuck')
          B.signal = feedback
          drawBoard(B, intro, 0)
          updateLabels()
          if (id !== 'stuck') {
            run(0)
            if (id !== 'preFail') pop()
            if (id === 'loss') pop()
          }
        } else if (
          [
            'firstTap',
            'swipe',
            'speed',
            'glove',
            'unlock',
            'boostGuide',
            'selectGlove',
            'selectColor',
            'pairIntro',
            'hiddenIntro',
            'iceIntro',
          ].includes(id)
        ) {
          tool = id === 'selectGlove' || id === 'boostGuide' ? 1 : id === 'selectColor' ? 2 : 0
          if (id.startsWith('select') || id === 'boostGuide') {
            P.stock[tool] = 3
            drawHud()
          }
          lesson(id)
          if (id === 'swipe') {
            advance(1.3)
            drawBoard(B, 3, 0)
            updateLabels()
          }
          if (id === 'selectGlove') {
            autoglove = 0.6
            for (let frame = 0; frame < 49; frame++) run(1 / 60)
            freeze = true
          }
        } else if (id === 'countdown') {
          intro = 0.84
        } else if (id === 'hud' || id === 'speedOn') {
          B.signal = () => {}
          if (id === 'hud') {
            B.send(B.stacks[0][0])
            advance(16.48)
          } else {
            // Run the recorded 500 ms stroke through the live drag handler.
            advance(1.3)
            const pointer = { x: 320 * 0.556, sx: 320 * 0.556, y: H * 0.208, sy: H * 0.208, moved: false }
            for (let frame = 1; frame <= 30; frame++) {
              movePointer(pointer, pointer.x, H * (0.208 + (0.334 * frame) / 30))
              advance(2 / 60)
            }
            advance(0.34)
            freeze = true
          }
          B.signal = feedback
          drawBoard(B, 3, 0)
          updateLabels()
        } else if (id === 'finalArrival') {
          B.signal = () => {}
          tapsUntilEnd(B, '1111122222', false, true)
          B.signal = feedback
          drawBoard(B, 3, 0)
          updateLabels()
          syncDeparture()
          startFinale()
          advance(1.09)
          animateFinale()
          drawBoard(B, 3, 0)
          freeze = true
        } else if (id === 'results') {
          solve((B = new Board(1)))
          drawBoard(B, 3, 0)
          updateLabels()
          syncDeparture()
          finishBoard()
          {
            modalEl.getAnimations({ subtree: true }).forEach((a) => {
              if (isFinite(a.effect.getComputedTiming().endTime)) a.finish()
            })
            ending = 3
          }
        } else if (['boot', 'loading', 'iris'].includes(id)) {
          effects.innerHTML = loader(id === 'boot')
          if (id === 'iris') {
            freeze = true
            intro = 0
            drawBoard(B, 0, 0)
            updateLabels()
            effects.querySelector('.loaderHero').style.scale = 0
            iris(0.49)
          }
        } else if (id === 'hard')
          effects.innerHTML = cover(txt('Hard', 160, H / 2, 50, 300, 'goldType'), 'scrim')
        else if (!['speedOn', 'hud'].includes(id)) {
          tool = 0
          openModal(id)
        }
      }
      if (id === 'countdown') {
        drawBoard(B, intro, 0)
        freeze = true
      }
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      fitLabels()
      await new Promise((r) =>
        setTimeout(
          r,
          ['quit', 'retry'].includes(id) ? 1160 : id === 'rewards' ? 840 : id === 'finalArrival' ? 500 : 370,
        ),
      )
      if (['finalArrival', 'speedOn', 'selectGlove'].includes(id)) freeze = false
    },
  }
}
