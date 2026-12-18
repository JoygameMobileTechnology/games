let stillFrame = false
if (qaMode) {
  storePrefix = 'heartseed.qa.'
  function resetQA() {
    stillFrame = false
    anchor = null
    mountedTab = undefined
    shelf = 'Heroes'
    detail = 'Stats'
    fusion = []
    shrineTab = 'Jewel'
    skinFocus = 0
    mode = 'campaign'
    p = fresh()
    p.notice = true
    regen()
    r = null
    stage = 1
    tab = 'home'
    stack = []
    autoDemo = false
    fast = true
    lock = false
    stress = false
    fx = []
    selection = 5
    selectedGear = 1
    loot = []
    packId = 6
    tIndex = 1
    lastAward = []
    save()
  }
  function running(s = 1, n = 1, opts = {}) {
    if (s == 2) p.best[1] = 100
    stage = s
    start(stage, opts)
    tab = 'battle'
    if (n > 0) {
      drive(n)
      if (r.hand) strategy()
    }
  }
  function getOffer(kind) {
    running(1, 0)
    while (!r.done && r.kind != kind) {
      if (r.hand || r.chests.length) strategy()
      else tick()
    }
  }
  function qaDone() {
    fast = false
    save()
    render()
  }
  function throughResult(index, claim = false) {
    recordedRun(index)
    if (!r.done) throw Error('Run did not settle')
    p.run = r = null
    if (claim) for (let i = 0; i < 3; i++) milestone(1, i)
    save()
    loadMode('campaign')
  }
  async function show(id, long = false) {
    resetQA()
    stress = long
    if (long) p.name = 'Çağrı Işıl Gökçe'
    stillFrame = true
    const paired = {
      M13: 'drawer',
      M19: 'mixed',
      M33: 'four',
      M95: 'skins',
      M96: 'territory',
      M97: 'gift',
      M98: 'bind',
      M99: 'recruit',
      M100: 'recruit',
      M101: 'codex',
      M102: 'monster',
      M103: 'codex',
      M104: 'tips',
      M105: 'locked',
      M106: 'upgraded',
      M107: 'wallField',
      M108: 'early',
      M109: 'guide',
    }
    const ref = id
    id = paired[id] || id
    // Historical capture IDs now open their host screen with bonuses inline.
    let overlay = ['jewelStats', 'wallStats'].includes(id) ? null : id
    if (
      ['partial', 'early', 'mixed', 'four', 'upgraded', 'revive'].includes(id) ||
      ['M107', 'M109', 'M13'].includes(ref)
    ) {
      tab = 'battle'
      stage = ['mixed', 'drawer', 'guide'].includes(id) ? 1 : 2
      let i = stage === 1 ? 0 : ['partial', 'revive', 'four'].includes(id) ? 1 : 2
      let limit = { mixed: 3390, upgraded: 6635 }[id]
      if (i) throughResult(0, true)
      if (i === 2) {
        throughResult(1)
        milestone(2, 0)
        upgrade(5)
        applyLetter()
      }
      recordedRun(
        i,
        false,
        (line) =>
          line === limit ||
          (!line &&
            !r.hand &&
            ((['wallField', 'guide', 'drawer'].includes(id) && r.t >= 210) ||
              (id === 'four' && r.w === 8 && r.t - r.start > 240) ||
              (id === 'revive' && r.party.some((a) => a.revive && r.t - a.downAt > 32)))),
      )
      if (!['drawer', 'guide'].includes(id)) overlay = null
      if (id === 'drawer') selection = 11
    } else if (['title', 'home', 'heroes', 'shrine', 'shop'].includes(id)) {
      tab = id
      overlay = null
      if (id == 'shop') p.best[1] = 100
    } else if (['record', 'cleared', 'picker', 'locked'].includes(id)) {
      throughResult(0, id !== 'cleared')
      if (id === 'record') throughResult(1)
      stage = id === 'locked' ? 3 : id === 'cleared' ? 1 : 2
      overlay = null
    } else if (id == 'resume') {
      running(1, 3)
      tab = 'home'
    } else if (['results', 'partial', 'breakdown', 'replay', 'replayEnd'].includes(id)) {
      running()
      drive()
      if (!r.done) input('exit')
      if (id.startsWith('replay')) {
        r = p.run = null
        launchReplay(0)
        for (let k = 0; k < 60000 && !r.done && (id === 'replayEnd' || r.t < 230); k++) step()
      }
      overlay = id == 'breakdown' ? id : null
    } else if (
      [
        'draft',
        'passive',
        'drawer',
        'attributes',
        'definition',
        'skillTip',
        'countdown',
        'hud',
        'speed',
        'boss',
        'charge',
        'skills',
        'refreshed',
        'allOnly',
        'blessings',
        'selection',
        'fieldChest',
        'single',
        'video',
        'revive',
        'jewelStats',
        'contribution',
        'guide',
        'blessingTip',
        'pause',
        'quit',
      ].includes(id)
    ) {
      if (id === 'jewelStats') {
        p.sockets = [1]
        p.stones = [2, 3]
        running(1, 0)
        input('pick', 1)
        while (!r.hand && !r.done) tick()
      } else if (['skills', 'refreshed', 'allOnly', 'charge', 'selection', 'blessings'].includes(id)) {
        getOffer(id == 'blessings' ? 'blessing' : 'skill')
        if (['refreshed', 'allOnly'].includes(id)) input('refresh')
        overlay = null
      } else {
        running(
          1,
          [
            'draft',
            'passive',
            'drawer',
            'attributes',
            'definition',
            'skillTip',
            'video',
            'pause',
            'quit',
          ].includes(id)
            ? 0
            : id == 'countdown'
              ? 1
              : id == 'boss'
                ? 10
                : 7,
        )
        if (['hud', 'boss', 'countdown', 'revive', 'fieldChest', 'single', 'speed'].includes(id)) {
          overlay = null
          for (let j = 0; j < (id == 'countdown' ? 1 : id == 'boss' ? 15 : 320); j++) {
            if (r.hand) strategy()
            tick()
          }
          if (['single', 'fieldChest'].includes(id)) {
            while (!r.chests.length && !r.done) {
              if (r.hand) strategy()
              else tick()
            }
            if (r.hand) strategy()
            if (id == 'single') input('chest', 0)
          }
          if (id == 'revive') {
            let a = r.party[0]
            while (!r.foes.length && !r.hand && !r.done) tick()
            if (r.foes[0]) hit(r.foes[0], a, 100000)
          }
          if (id === 'boss')
            while (!r.done && !r.foes.some((a) => a.boss && r.t - a.born > 20)) {
              strategy()
              if (!r.hand) tick()
            }
          if (id !== 'single') while (r.hand && !r.done) strategy()
          if (id == 'speed') r.speed = 2
        }
        if (id == 'draft') overlay = null
        if (id == 'video') videoAction = 'refresh'
      }
    } else {
      p.best[1] = 100
      p.gold = 1774
      p.gems = 700
      p.heroes[5].exp = 19
      p.heroes[13].exp = 300
      if (
        [
          'hero',
          'fusion',
          'heroStones',
          'attach',
          'attached',
          'stoneInventory',
          'talents',
          'talent',
          'talentLock',
          'talentSpent',
          'levelPreview',
          'shortXp',
          'upgrade',
          'equipment',
          'runes',
          'relics',
          'salvage',
        ].includes(id)
      ) {
        tab = 'heroes'
        if (['heroStones', 'attach', 'attached'].includes(id)) {
          selection = 2
        }
        if (['upgrade', 'shortXp', 'talent', 'talents', 'talentLock', 'talentSpent'].includes(id))
          upgrade(5)
        if (id == 'talentSpent') {
          p.heroes[5].talents[1] = 1
          p.heroes[5].points--
        }
      }
      if (
        [
          'wallStats',
          'wallReveal',
          'wallActive',
          'wallTalent',
          'wallNext',
          'wallLevel',
          'shrineTree',
          'jewels',
          'socket',
          'skins',
        ].includes(id)
      ) {
        tab = 'shrine'
        p.points = 6
        tIndex = 3
        p.sap = 112
        if (id == 'wallStats') {
          p.sockets = [1]
          p.stones = [2, 3]
        }
        if (['wallReveal', 'wallActive', 'wallTalent', 'wallNext'].includes(id)) {
          p.wall = 1
          p.sap = 81
        }
        if (id == 'wallNext') {
          p.wt[3] = 1
          p.points = 5
        }
      }
      if (
        [
          'pack',
          'odds',
          'daily',
          'marketLoot',
          'marketTimer',
          'gems',
          'prime',
          'dailyClaim',
          'exchange',
          'storeGoods',
          'blackMarket',
          'privilege',
          'unpack',
          'jewelTip',
        ].includes(id)
      )
        tab = 'shop'
      if (['claimed', 'readMail'].includes(id)) p.mail = true
      if (id == 'mealClaimed') lastAward = [['p3', 15]]
      if (id == 'dailyClaim') lastAward = [['p3', 6]]
      if (id == 'mailReward')
        lastAward = [
          ['p1', 500],
          ['h13', '300 XP'],
          ['p2', 500],
          ['p14', 'Frame 2'],
          ['p12', 'Skin 2'],
        ]
      if (id == 'history') {
        running()
        drive()
        p.run = r = null
        tab = 'home'
      }
    }
    if (tab === 'heroes') {
      // M71–74 lead into the same observed loose jewel. Subsequent screens
      // follow the successful socket action in M75.
      lastHeroStone = { id: ++p.jewelSerial, owner: 2, value: 6, runtimeId: 79, rarity: 2, stat: 'heal' }
      if (['heroes', 'hero', 'heroStones', 'attach'].includes(id)) p.inventory = [lastHeroStone]
      else p.heroes[2].stones = [lastHeroStone]
      const snapshot = rule['observed-roster']
      p.gold = snapshot.profileGold - (p.heroes[5].lv ? rule['warden-one'].goldCost : 0)
      p.gems = 0
      snapshot.heroIds.forEach(
        (i, j) =>
          (p.heroes[i].exp = snapshot.exp[j] - (p.heroes[i].lv ? rule['warden-one'].expCost : 0)),
      )
      if (['stoneInventory', 'fusion', 'relics', 'runes', 'equipment', 'salvage'].includes(id)) {
        shelf =
          id === 'relics' ? 'Relics' : ['fusion', 'stoneInventory'].includes(id) ? 'Jewels' : 'Runes'
        if (['stoneInventory', 'relics', 'runes'].includes(id)) overlay = null
        if (shelf === 'Jewels') upgrade(5)
      } else if (id !== 'heroes') {
        if (id === 'hero') selection = 2
        if (['heroStones', 'attach', 'attached'].includes(id)) detail = 'Jewel'
        if (id.startsWith('talent')) detail = 'Talent'
        stack.push({ id: 'hero', arg: selection })
        if (['hero', 'heroStones', 'attached', 'talents', 'talentLock', 'talentSpent'].includes(id))
          overlay = null
        if (id === 'upgrade') stack.push({ id: 'levelPreview' })
      }
    }
    if (id == 'quit') stack.push({ id: 'pause' })
    if (id == 'stickers') stack.push({ id: 'chat' })
    if (id === 'language') {
      stack.push({ id: 'settings' })
      overlay = null
    }
    if (id == 'drawer' || id == 'attributes' || id === 'definition') selection = 11
    if (id === 'definition') stack.push({ id: 'attributes', arg: 11 })
    if (tab === 'shrine') {
      if (['wallLevel', 'wallActive', 'wallReveal'].includes(id)) shrineTab = 'Upgrade'
      if (['shrineTree', 'wallTalent', 'wallNext'].includes(id)) shrineTab = 'Talent'
      if (['shrineTree', 'wallLevel', 'wallActive', 'skins', 'jewels'].includes(id)) overlay = null
      if (id === 'shrine') p.sap = 112
      if (id === 'shrineTree') {
        p.wall = 1
        p.sap = 81
      }
    }
    if (id === 'skins') {
      shrineTab = 'Skin'
      p.sap = 81
      p.gems = 0
      p.xp = 1
      skinFocus = ref === 'M95' ? 2 : 0
      p.mail = true
      p.skin = skinFocus || 1
      p.points = 5
      p.wall = 1
      p.wt[3] = 1
    }
    if (id === 'codex') p.seen = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true }
    if (['runes', 'equipment', 'salvage'].includes(id)) {
      p.gear = values(raw.equip).map((a) => a._id_)
      p.full = true
    }
    if (id === 'charge') {
      // Hold before the threshold on the same battle clock.
      p.run = r = null
      p.serial = 0
      running(1, 2)
      while (r.hand) strategy()
      while (!r.hand && r.xp < waveCache[1][r.step].xpToDraft - 1) tick()
    }
    if (ref === 'M100') {
      stack.push({ id: 'recruit' })
      overlay = 'rebates'
    }
    if (overlay) stack.push({ id: overlay, arg: ref === 'M103' ? 'boss' : undefined })
    qaDone()
    if (id === 'language') over.querySelector('.languages').hidden = false
    await document.fonts.ready
    await Promise.all([...game.querySelectorAll('img')].map((el) => el.decode().catch(() => {})))
    await new Promise((res) => setTimeout(res, r?.done || id === 'upgrade' ? 2030 : 1000))

    if (id === 'selection') {
      fragments(180, 430 + mid)
      await new Promise((res) => setTimeout(res, 298))
    }
    if (id == 'selection')
      document
        .querySelectorAll('.ticket')[1]
        ?.animate([{ translate: '0 0' }, { translate: '0 -20px', filter: 'brightness(1.3)' }], {
          duration: 170,
          fill: 'forwards',
        })
  }
  async function play(type) {
    resetQA()
    let out
    if (type == 'sandbox') {
      let before = JSON.stringify(p)
      toggleMode()
      let allUnlocked = roster.every((i) => p.heroes[i].open) && equip(18, p.gear[0]) && upgrade(18)
      toggleMode()
      out = { allUnlocked, campaignUnchanged: before === JSON.stringify(p) }
    } else if (type == 'noFire') {
      let first = '',
        overlaps = 0,
        levels = 0
      for (let s = 1; s <= 2; s++) {
        running(s, 0, { noFire: true })
        input('pick', 1)
        drive(31, false, () => {
          let foes = r.foes.slice().sort((a, b) => a.y - b.y)
          for (let i = 0; i < foes.length; i++)
            for (let j = i - 1; j >= 0 && foes[i].y - foes[j].y < foes[i].radius + 26; j--) {
              let a = foes[i],
                b = foes[j]
              if (Math.abs(a.y - b.y) < a.radius + b.radius && dist(a, b) < a.radius + b.radius) {
                first ||= 'Stage ' + s + ' wave ' + r.w + ' tick ' + r.t
                overlaps++
              }
            }
        })
        if (r.w == 30 && r.done) levels++
        p.run = r = null
      }
      tab = 'home'
      out = { levels, overlaps, first }
    } else {
      let startedClean = p.energy == 90 && !p.gold && !p.gems && !p.best[1]
      running(1, 0)
      drive(31, type == 'afk')
      if (type == 'afk') out = { won: r.won, elapsedMs: Math.round((r.t * 1000) / 60) }
      if (type == 'campaign') {
        let cleared = Number(r.won)
        if (r.won) {
          p.run = r = null
          stage = 2
          start(2)
          drive()
          cleared += Number(r.won)
        }
        out = { cleared, startedClean }
      }
      if (type == 'pause') {
        let gold = r.gold
        render()
        openPage('pause')
        step()
        back()
        loadMode('campaign')
        settle()
        out = { grants: p.grants, rewardPersisted: p.gold === gold && p.best[1] === 100 }
      }
    }
    qaDone()
    return out
  }
  window.sonarQA = {
    async pose(i, tickAt, speed = 1) {
      resetQA()
      tab = 'battle'
      stage = i === 0 ? 1 : 2
      stillFrame = true
      let lastTick = 0
      recordedRun(i, false, () => {
        if (r.t >= tickAt - 60) fast = false
        if (r.t !== lastTick) ageEffects(speed)
        lastTick = r.t
        return r.t >= tickAt && !r.hand
      })
      r.speed = speed
      qaDone()
      await document.fonts.ready
    },
    frames: 0,
    play,
    show,
    async dense() {
      resetQA()
      running(2, 18)
      while (r.w < 28 && r.foes.length < 21 && !r.done) {
        strategy()
        if (!r.hand) tick()
      }
      autoDemo = true
      qaDone()
    },
  }
}
