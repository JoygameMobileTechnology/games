let videoAction,
  packId = 6,
  loot = [],
  tIndex = 1,
  workType = 'gold',
  socketType = 1,
  selectedGear = 1,
  lastAward = [],
  historyIndex = 0,
  fusion = [],
  lastHeroStone,
  shopItems = [
    ['Sage stone', 1, 100],
    ['Moss Hart', 200, 200],
    ['Lantern Moth', 100, 100],
  ]
const go = (name, arg) => () => openPage(name, arg),
  values = Object.values,
  menu = (items) =>
    grid(
      2,
      join(items, ([icon, s, f]) => tile(icon, s, f, '', 42)),
    )
const bare = (s) => ['', s, '', 'bare'],
  note = (s) => '<p>' + s + '</p>',
  sub = (s) => '<h2>' + s + '</h2>',
  mark = (k, n) => img(k, 24) + ' ' + n,
  gate = (ok, f) => (ok ? f : () => denied('Clear Stage 1 first'))
// Archive display only. BX numbers join text2 63003, 63005 and 63007–12.
// Keep ambiguous resource IDs visible until their names can be verified.
function prizeLabel(entry) {
  const [type, id, amount] = entry.split(':')
  const count = Number(amount).toLocaleString('en-US')
  if (type === 'resource') return count + ' ' + ({ 1: 'gold', 2: 'gems' }[id] || '× event item ' + id)
  if (type === 'heroSkin') return H(raw.hero_skin[id].type).name + ' skin × ' + count
  if (type === 'heroFra') return count + ' hero shards'
  if (type === 'randomRune') return 'Random rune · tier ' + id.split('_').pop() + ' × ' + count
  if (type === 'gemRare') return 'Jewel · tier ' + id.split('_').pop() + ' × ' + count
  const boxes = {
    BX1003: 'Hero EXP chest',
    BX1005: 'Jewel chest',
    BX1007: '1,200 gems',
    BX1008: '1,300–1,400 gems',
    BX1009: '1,500–1,600 gems',
    BX1010: '1,700–1,800 gems',
    BX1011: '1,900–2,000 gems',
    BX1012: '2,500 gems',
  }
  return (boxes[id] || 'Chest ' + id) + (amount === '1' ? '' : ' × ' + count)
}
function award(items) {
  lastAward = items
  save()
  refresh()
  openPage('reward')
  sfx('loot')
}
function video(fn) {
  videoAction = fn
  openPage('video', 1)
}
function acceptVideo() {
  let job = videoAction
  videoAction = null
  back()
  if (job == 'all') commit(0, true)
  else if (job == 'refresh') {
    input('refresh')
    save()
    render()
    sfx('deal')
  } else if (typeof job == 'function') job()
}
function stamina(paid) {
  let d = p.daily
  if (paid && p.gems < 60) return denied('Need 60 gems')
  if (paid ? d.buy >= 4 : d.ad >= 3) return denied('Daily limit reached')
  if (paid) {
    d.buy++
    p.gems -= 60
  } else d.ad++
  addEnergy(paid ? 15 : 5)
  award([['p3', paid ? 15 : 5]])
}
function applyLetter() {
  if (p.mail) return false
  p.mail = true
  p.points += raw.wall_skin[2].talent_up
  p.gold += 500
  p.gems += 500
  p.heroes[13].exp += 300
  return true
}
function claimMail() {
  if (!applyLetter()) return denied('Already claimed')
  lastAward = [
    ['p1', 500],
    ['h13', '300 XP'],
    ['p2', 500],
    ['p14', 'Frame 2'],
    ['tree2', 'Bloom'],
  ]
  save()
  refresh()
  openPage('mailReward')
  sfx('loot')
}
function claimMeal(h) {
  dailyReset()
  if (p.daily.meals.includes(h) || new Date().getHours() < h) return denied('This meal is unavailable')
  p.daily.meals.push(h)
  addEnergy(15)
  award([['p3', 15]])
}
function rewardSheet(items) {
  return bare(
    '<div class="sheet">' +
      sub('Rewards') +
      row(
        ...items.map(([k, n], i) =>
          key(
            img(k, 43) + '<br>' + n,
            go('item', [k, n]),
            '',
            items.length == 2 && i == 0
              ? 'animation:firstCoin .62s both'
              : 'animation:spring .4s ' + i * 0.15 + 's backwards',
          ),
        ),
      ) +
      note('Tap outside to continue') +
      '</div>',
  )
}
function levelWall() {
  let a = raw.wall_upgrade[p.wall + 1],
    n = costOf(a)
  if (!a || p.sap < n) return denied('Not enough shrine EXP')
  p.sap -= n
  p.wall++
  save()
  refresh()
  openPage('wallReveal')
  sfx('upgrade')
}
function talentInfo(wall) {
  let h = p.heroes[selection],
    book = wall ? raw.wall_talent : raw['hero_' + selection + '_talent'],
    bag = wall ? p.wt : h.talents,
    total = values(book).reduce(
      (s, x) => s + x.level_price.slice(0, bag[x._id_] || 0).reduce((a, b) => a + b, 0),
      0,
    ),
    points = wall ? p.points : h.points
  let allowed = (x) => total >= x.premise && (!x.line.length || x.line.some((k) => bag[k]))
  return { h, book, bag, total, points, allowed }
}
function talentDetail(wall) {
  let { h, book, bag, total, points, allowed } = talentInfo(wall),
    x = book[tIndex] || values(book)[0],
    rank = bag[x._id_] || 0,
    cost = x.level_price[rank],
    id = Number(x.upgrade[rank]?.[0] || x.upgrade[0]?.[0]),
    str = desc(id)
  if (wall && x._id_ == 3) str = 'ATK +' + rank * 20 + ' → +' + (rank + 1) * 20
  else if (!wall && h.id == 5 && x._id_ == 1) str = 'HP +225 • ATK +5 • DEF +12 • Damage reduction +3'
  else if (wall && x._id_ === 26) str = 'DEF +5 per rank • estimated'
  else if (!wall && h.id === 1 && [8, 9, 29, 41].includes(x._id_))
    str = str.replace('{0}', 5 * (rank + 1)) + ' • estimated'
  else if (str.includes('{')) str = 'Effect ' + id + ' • magnitude unknown'
  let delta = x.upgrade_options_change.length,
    available = wall
      ? [3, 26].includes(x._id_)
      : x._id_ == 1 || delta || (h.id === 1 && [8, 9, 29, 41, 13].includes(x._id_))
  return [
    'Rank ' + rank + ' / ' + x.level_price.length,
    img(talentIcon(x, wall), 80) +
      note(str) +
      (delta
        ? row(
            ...x.upgrade_options_change.map(([k, n]) =>
              key(img(skillIcon(k), 36) + cap((n > 0 ? '+ ' : '− ') + title(k)), () => inspect(k)),
            ),
          )
        : '') +
      talentProgress(wall) +
      (x.premise ? note('Requires ' + x.premise + ' spent') : '') +
      btn(
        !available ? 'Preview only' : cost ? 'Learn • ' + cost : 'Max',
        () => {
          if (!available) return denied('Effect not verified • preview only')
          if (!allowed(x) || !cost || points < cost) return denied('Check points and linked talents')
          bag[x._id_] = rank + 1
          if (wall) p.points -= cost
          else h.points -= cost
          save()
          refresh()
          sfx('fit')
        },
        available && allowed(x) && cost && points >= cost ? 'green' : 'muted',
      ),
  ]
}
function attrs(a) {
  const hasOrZero = (a, k) => a.skills?.includes(k)
  return grid(
    2,
    join(
      [
        ['Regen', a.regen5],
        ['Speed', Math.round(a.atkSpd)],
        ['Crit', 5],
        ['Crit dmg', '50%'],
        ['Cooldown', '0%'],
        ['Reduction', a.dr || 0],
        ['Spell', a.focus || 0],
        ['Summon', '0%'],
        ['Luck', a.luck || 0],
        ['Hit', 0],
        ['Move', a.moveSpeed],
        ['Dodge', hasOrZero(a, 1002) ? 10 : 0],
        ['Aggro', aggro(a)],
        [
          'Targets',
          a.id === 13
            ? 3 + [1077, 1078, 1079].filter((k) => hasOrZero(a, k)).length
            : a.range < 200
              ? 3
              : 1,
        ],
        ['Heal', a.heal || 0],
        ['Revive', a.reviveSeconds + 's'],
        ['Range', a.range],
        ['Shield', Math.round(a.ward || 0)],
        ['Interval', (500 / (100 + a.atkSpd)).toFixed(2) + 's'],
      ],
      ([name, n]) => key(name + ' ' + n, go('definition', name), 'line'),
    ),
  )
}
function rack() {
  return grid(
    7,
    join(range(28), (i) => {
      let t = Math.ceil(i / 7),
        k = p.sockets.includes(t) && i % 7 == 1
      return key(
        img(stoneArt(t), 31, k ? '' : 'filter:brightness(.3);opacity:.38'),
        () => {
          socketType = t
          openPage('socket')
        },
        'slot',
        k ? 'background:#7a51bd' : '',
        'Socket ' + i,
      )
    }),
  )
}
const stoneArt = (t) => ['', 's15', 'p9', 'p14', 'sig107'][t]
function launchReplay(i) {
  let rec = p.history[i]
  if (!rec || p.run) return denied('No available log')
  r = create(rec.setup)
  r.previous = rec.percent
  r.replay = true
  r.events = clone(rec.log)
  r.speed = 2
  tab = 'battle'
  stack = []
  render()
}
function packOpen(id) {
  packId = id
  openPage('pack')
}
function buyPack(n, ad = false) {
  let id = packId,
    price = Number(raw.sold_cardPack[id].resPrice.split(':')[2]) * n
  if (ad && p.daily['chest' + id]) return denied('Free chest already opened')
  if (!ad && p.gems < price) return denied('Not enough gems')
  if (ad) p.daily['chest' + id] = true
  else p.gems -= price
  loot = []
  for (let j = 0; j < n; j++) {
    let { grade, rarity } = rollChest(id, Math.random() * 100)
    if (grade == 6) {
      if (!p.bonusSkin) p.points += raw.wall_skin[3].talent_up
      p.bonusSkin = true
      loot.push(['p12', 'Shrine skin'])
    } else {
      let stone = jewel(id, grade, rarity)
      ;(p.inventory ??= []).push(stone)
      loot.push([
        jewelArt(stone),
        H(stone.owner).name + '<br>' + gemsByStat[stone.stat] + ' +' + stone.value,
        stone.rarity,
      ])
    }
  }
  save()
  if ($('coin1') && !stress) $('coin1').textContent = p.gems
  openPage('unpack')
  let active = stack.at(-1)
  setTimeout(() => {
    if (active === stack.at(-1)) sfx('latch')
  }, 390)
  setTimeout(() => {
    if (active === stack.at(-1)) revealLoot()
  }, 920)
}
function pickLocal(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}
function goods() {
  return box(
    sub('Jewel chests') +
      grid(
        2,
        join([5, 6], (i) =>
          tile(
            chestArt(i),
            (i == 5 ? 'Grove' : 'Royal') + ' • ' + (10 - p.pity[i]) + ' left',
            () => packOpen(i),
            '',
            88,
          ),
        ),
      ) +
      row(btn('Energy', 'energy', 'green'), btn('Gems', 'gems', 'blue')),
  )
}
function market() {
  return box(
    sub('Forest market') +
      line(
        '01:47:01',
        btn(
          '▶ Refresh',
          () =>
            video(() => {
              shopItems.push(shopItems.shift())
              refresh()
            }),
          'purple',
          116,
        ),
      ) +
      grid(
        3,
        join(shopItems, ([name, n, price], i) =>
          tile(
            name == 'Sage stone' ? 's3' : name == 'Moss Hart' ? 'h2' : 'h10',
            name + ' ×' + n + '<br>' + mark('p2', price),
            () => {
              if (p.gems < price || p.daily[name]) return denied('Sold or insufficient gems')
              p.daily[name] = true
              p.gems -= price
              if (name == 'Sage stone') p.sage = (p.sage || 0) + 1
              else p.heroes[name == 'Moss Hart' ? 2 : 10].exp += n
              award([['p10', n]])
            },
          ),
        ),
      ),
  )
}
function gems() {
  return grid(
    3,
    join(
      values(raw.jade_recharge).sort((a, b) => a.coin - b.coin),
      (a) =>
        tile(
          'p2',
          a.jadeCnt + ' + ' + a.complimentary + '<br>' + a.coin + ' Prime',
          go('exchange', a),
          '',
          43,
        ),
    ),
  )
}
function prime() {
  return grid(
    3,
    join(rule['market-display'].tokens, (n, i) =>
      tile('p1', n + ' Prime<br>₺' + rule['market-display'].snapshotPrices[i], 'service', '', 43),
    ),
  )
}
function shop() {
  return [
    'Shop',
    '<div id="shelf0">' +
      box(
        row(
          img('p4', 67),
          '<div>' + sub('Privilege Pass') + btn('View pass', 'privilege', 'green') + '</div>',
        ),
      ) +
      btn('Value packs', 'daily', 'orange', 244) +
      '</div><div id="shelf1">' +
      goods() +
      '</div><div id="shelf2">' +
      market() +
      '</div><div id="shelf3">' +
      box(sub('Gems') + gems()) +
      '</div><div id="shelf4">' +
      box(sub('Prime') + prime()) +
      '</div>',
  ]
}
function monsters() {
  return grid(
    3,
    join([1, 3, 5, 2, 4, 6], (i) =>
      tile('e' + i, E(i).boss ? 'Boss' : E(i).name, go('monster', i), '', 60),
    ),
  )
}
function pageContent(id, arg) {
  let h = p.heroes[selection],
    a = stats(selection),
    w = stats(0),
    d = p.daily,
    F = p.full
  switch (id) {
    case 'lockedChampion':
      return [
        H(arg).name,
        img('h' + arg, 119) + sub('Locked in campaign') +
          note('This champion is available in Full Power. Open Settings from Battle to switch to its separate save.') +
          btn('Got it', back),
      ]
    case 'notice':
      return [
        'Cup bulletin',
        img('island', 157) +
          sub('Welcome to Pine Hollow') +
          note(
            'Choose four champions and protect the Heartseed through 30 waves. Tap a skill seal to study it before choosing.',
          ) +
          note('The shrine loses 0.6% HP each second for every fallen hero it revives.') +
          btn('Play', back),
      ]
    case 'profilePrompt':
      return [
        'Local profile',
        img('h11', 125) +
          sub('Play as a guest') +
          note('Your progress stays on this device.') +
          btn('Continue', back) +
          btn('Cancel', back, 'purple'),
      ]
    case 'resume':
      return [
        'Saved battle',
        img('p12', 110) +
          note('Stage ' + r.stage + ' · Wave ' + r.w + ' • Already paid') +
          btn('Resume', () => {
            stack = []
            tab = 'battle'
            render()
          }) +
          btn('Later', back, 'purple'),
      ]
    case 'picker':
      return [
        'Course atlas',
        note(
          'Only the first two courses have playable wave data. Later chapter numbers are listed for reference.',
        ) +
          join(values(raw.chapter), (x) =>
            line(
              'Chapter ' + x._id_ + ' • HP +' + x.hp_up + ' • ATK +' + x.atk_up,
              btn(
                x.level[0] + ' – ' + x.level.at(-1),
                () => {
                  stage = x.level[0]
                  stack = []
                  render()
                },
                'blue',
                116,
              ),
            ),
          ),
      ]
    case 'preview':
      return [
        'Stage ' + stage,
        stage > 2
          ? note('Archive • Chapter ' + Math.ceil(stage / 10) + ' • Wave data unavailable')
          : monsters() +
            sub('Average drops') +
            grid(
              2,
              join(
                [
                  ['p1', stage == 1 ? 200 : 201],
                  ['p10', '25 XP'],
                  ['s3', '1.4 jewels'],
                  ['p7', '10%'],
                ],
                ([k, s]) => tile(k, s, go('item', [k, s]), '', 35),
              ),
            ),
      ]
    case 'guide':
      return [
        'Field guide',
        join([2, 4, 6, 1, 3, 5], (i) =>
          key(
            row(
              img('e' + i, 51),
              '<div style="font-size:12px;width:209px;text-align:left"><b>' +
                E(i).name +
                (E(i).boss ? ' • Boss' : '') +
                '</b><br>' +
                D.txt.text[E(i).trait] +
                '</div>',
            ),
            go('monster', i),
            'line',
          ),
        ),
      ]
    case 'monster': {
      let i = arg || 1,
        m = E(i)
      return [
        m.name,
        img('e' + i, 86) +
          line(
            'HP ' + (stage == 2 && i == 1 ? 132 : m.hp),
            'ATK ' + (stage == 2 && i == 1 ? 19 : m.atk),
          ) +
          note(D.txt.text[m.trait] || 'No recorded trait'),
      ]
    }
    case 'milestone': {
      let j = arg || 0,
        n = [40, 67, 100][j],
        got = p.claimed[stage + '-' + j],
        items =
          j == 2
            ? [
                ['p2', 50],
                ['p3', 12],
              ]
            : [
                ['p1', j ? 500 : 200],
                ['p2', 50],
              ]
      return [
        n + '% chest',
        img('p' + (5 + j), 90) +
          row(...items.map(([k, n]) => mark(k, n))) +
          btn(
            got ? 'Claimed' : (p.best[stage] || 0) >= n ? 'Claim' : 'Reach ' + n + '%',
            () => {
              if (!milestone(stage, j)) return denied('Chest unavailable')
              back()
              award(items)
            },
            got || (p.best[stage] || 0) < n ? 'muted' : 'green',
          ),
      ]
    }
    case 'energy':
      return [
        'Energy',
        img('p3', 66) +
          sub(p.energy + ' / 30') +
          note('Recover 1 every 10 minutes below 30. Extra energy stays in your wallet.') +
          line(
            '+5 • ' + (3 - d.ad) + ' left',
            btn('▶ Free', () => video(() => stamina(false)), 'green', 114),
          ) +
          line(
            '+15 • ' + (4 - d.buy) + ' left',
            btn(mark('p2', 60), () => stamina(true), 'orange', 114),
          ),
      ]
    case 'blitz': {
      let q = blitzQuote(stage)
      if (stage > 2) return ['Blitz', note('Archive only')]
      if (!q || p.recorded) return pageContent('privilege')
      return [
        'Blitz',
        img('s1', 88) +
          sub('Stage ' + q.stage) +
          line('Energy ' + p.energy, mark('p3', q.energy)) +
          line('Base reward', mark('p1', q.gold) + ' + hero XP') +
          note('Runs today: ' + (p.daily.runs || 0) + ' • Daily limit unknown') +
          note('Offline estimate • No milestone chests') +
          btn(
            'Blitz × 1',
            () => {
              let result = runBlitz(stage)
              if (!result) return denied(p.run ? 'Finish your battle first' : 'Need 6 energy')
              back()
              award(result)
            },
            p.energy < 6 ? 'purple' : 'green',
          ) +
          btn('Pass details', 'privilege', 'blue'),
      ]
    }
    case 'privilege':
      return [
        'Privilege Pass',
        img('p4', 113) +
          sub('30 days') +
          note('Ad-free rewards • +20 energy capacity • 300 gems • Unlimited Blitz runs') +
          note('Blitz costs 6 energy. Clear the selected stage for a local run.') +
          btn('300 Prime', 'service', 'orange'),
      ]
    case 'reward':
    case 'mealClaimed':
    case 'dailyClaim':
    case 'mailReward':
      return rewardSheet(
        lastAward.length
          ? lastAward
          : [
              ['p1', 200],
              ['p2', 50],
            ],
      )
    case 'item':
      return [
        'Reward',
        img(arg?.[0] || 'p1', 84) +
          note(arg?.[1] || 'Gold • earned from battles and chests. Use it to train champions.'),
      ]
    case 'drawer':
    case 'breakdown':
    case 'attributes':
      return combatSheet(id, arg || selection)
    case 'definition':
      return [
        arg || 'Move',
        note(
          {
            Move: 'Movement speed in field units per second.',
            Speed: 'Attack speed determines interval. Divide 500 by 100 plus speed.',
            Aggro: 'Maximum simultaneous pursuers. Guardians draw the most, assassins the fewest.',
            Luck: 'Chance to improve a refreshed choice by one tier.',
            Targets: 'Maximum enemies struck by one basic attack.',
            Cooldown: 'Reduction to skill wait time, capped at 60%.',
            Crit: 'Chance of a critical strike.',
            'Crit dmg': 'Bonus damage on a critical strike.',
            Shield: 'Damage absorbed before losing HP.',
            Regen: 'Health restored every five seconds.',
            Revive: 'Seconds until returning at full health.',
          }[arg] || 'Current ' + (arg || 'movement speed') + ' including equipped bonuses.',
        ),
      ]
    case 'skillTip':
    case 'passive':
    case 'blessingTip': {
      let k = arg || (id == 'blessingTip' ? 867 : 991)
      return [title(k), img(skillIcon(k), 55) + note(desc(k)), 'margin-top:-240px']
    }
    case 'video':
      return [
        'Reward break',
        img('p8', 112) +
          note('Offline preview · ' + (arg || 1) + ' / 2') +
          btn(arg == 2 ? 'Collect' : 'Continue', arg == 2 ? acceptVideo : () => replace('video', 2)) +
          btn('Cancel', back, 'red'),
      ]
    case 'contribution':
      return contributionSheet()
    case 'quit':
      return [
        'Leave battle?',
        note(
          r.replay
            ? 'End this replay? Your rewards will stay the same.'
            : 'End this run and bank your progress? The 6 energy entry cost will not be refunded.',
        ) +
          row(
            btn('Cancel', back, 'blue'),
            btn(
              'Exit',
              () => {
                stack = []
                if (!r.done) input('exit')
                render()
              },
              'red',
            ),
          ),
      ]
    case 'pause':
      return [
        'Paused',
        monsters() +
          row(
            btn(
              'Exit',
              p.recorded
                ? () => {
                    stack = []
                    if (!r.done) input('exit')
                    render()
                  }
                : 'quit',
              'red',
            ),
            btn('Continue', back),
          ) +
          key(
            (p.damage ? '☑' : '☐') + ' Show damage',
            () => {
              p.damage = !p.damage
              save()
              refresh()
            },
            'line',
          ) +
          row(
            btn(
              p.sound ? 'Sound on' : 'Sound off',
              () => {
                p.sound = !p.sound
                save()
                refresh()
              },
              'blue',
            ),
            btn(
              p.music ? 'Music on' : 'Music off',
              () => {
                p.music = !p.music
                save()
                refresh()
              },
              'purple',
            ),
          ) +
          (r.hand && r.party.length && !r.replay
            ? key(
                'Pass this choice',
                () => {
                  input('pass')
                  stack = []
                  save()
                  render()
                },
                'line',
              )
            : ''),
      ]
    case 'more':
      return [
        'Menu',
        menu([
          ['h13', 'Invite', 'recruit'],
          ['p15', 'Mail', gate(clear(), 'mail')],
          ['p16', 'Settings', 'settings'],
          ['e4', 'Codex', 'codex'],
          ['p10', 'Notice', 'notice'],
          ['p12', 'Tips', 'tips'],
        ]) + btn(F ? 'Campaign' : 'Full Power', toggleMode, 'orange', 210),
      ]
    case 'settings':
      return [
        'Settings',
        row(
          ...['music', 'sound'].map((k) =>
            btn(
              (k == 'music' ? 'Music' : 'SFX') + (p[k] ? ' ✓' : ' ×'),
              () => {
                p[k] = !p[k]
                save()
                refresh()
              },
              p[k] ? 'green' : 'purple',
            ),
          ),
        ) +
          join(['music', 'sound'], (k) =>
            line(
              k === 'music' ? 'Music' : 'Effects',
              '<input aria-label="' +
                k +
                ' volume" type="range" min="0" max="100" data-mix="' +
                k +
                '" value="' +
                (p[k + 'Vol'] ?? 80) +
                '">',
            ),
          ) +
          menu([
            [
              'p10',
              'Language',
              () => {
                let el = over.lastElementChild.querySelector('.languages')
                el.hidden = !el.hidden
                sfx('tab')
              },
            ],
            ['p15', 'Feedback', 'service'],
            ['p14', 'Account', 'bind'],
            ['p8', 'Gift code', 'service'],
          ]) +
          '<div class="languages" hidden>' +
          pageContent('language')[1] +
          '</div>' +
          btn(F ? 'Campaign' : 'Full Power', toggleMode, 'orange', 190) +
          line(
            'Interface',
            btn(
              p.recorded ? 'Recorded' : 'Tournament',
              () => {
                p.recorded = !p.recorded
                save()
                refresh()
              },
              'blue',
              150,
            ),
          ) +
          note(
            p.recorded
              ? 'Exit ends a battle immediately. Blitz opens the pass.'
              : 'Exit asks for confirmation. Cleared stages offer offline Blitz.',
          ),
      ]
    case 'language':
      return [
        'Language',
        grid(
          3,
          join(
            [
              'English ✓',
              'Türkçe',
              'Español',
              'Français',
              'Português',
              'Deutsch',
              '日本語',
              '한국어',
              '中文',
            ],
            (s, i) =>
              key(
                s,
                i
                  ? 'service'
                  : () => {
                      let el = over.lastElementChild.querySelector('.languages')
                      if (el) el.hidden = true
                      else back()
                    },
                'slot',
              ),
          ),
        ) + note('English is installed.'),
      ]
    case 'service':
      return [
        'Offline',
        img('p15', 79) +
          note('This preview has no connection to accounts, purchases or live services.') +
          btn('Return', back),
      ]
    case 'events':
      return [
        'Events',
        menu([
          ['p3', 'Meal time', 'meals'],
          ['p4', 'Schedule', 'eventList'],
        ]),
      ]
    case 'meals':
      return [
        'Meal time',
        note('Stored meals ' + (p.stored || 0) + ' / 30') +
          (p.stored
            ? btn('Claim stored', () => {
                let n = p.stored * 15
                p.stored = 0
                addEnergy(n)
                award([['p3', n]])
              })
            : '') +
          join(
            [8, 12, 18, 21].sort((a, b) => d.meals.includes(a) - d.meals.includes(b)),
            (hour) =>
              line(
                hour + ':00　' + mark('p3', 15),
                btn(
                  d.meals.includes(hour) ? 'Claimed' : new Date().getHours() < hour ? 'Later' : 'Claim',
                  () => claimMeal(hour),
                  d.meals.includes(hour) || new Date().getHours() < hour ? 'muted' : 'green',
                  111,
                ),
              ),
          ),
      ]
    case 'eventList':
      return [
        'Festival',
        menu([
          ['p9', 'Challenge', 'challenge'],
          ['p4', 'Pass', 'pass'],
          ['s14', 'Lucky wheel', 'wheel'],
          ['p6', 'Mine', 'mine'],
        ]) +
          note('No live schedule') +
          join(values(raw.event_config_opt), (x) => line('Event ' + x._id_, 'Condition ' + x.condition)),
      ]
    case 'challenge':
      return [
        'Challenge',
        join(values(raw.challenge), (x) =>
          line('Trial ' + x._id_ + ' • ' + x.lock + ' required', x.switch ? 'Locked' : 'Inactive'),
        ) + btn('Relics', 'relics', 'blue'),
      ]
    case 'pass':
      return [
        'Grove Pass',
        note('Season unavailable • Free / Basic / Deluxe') +
          join(values(raw.battle_pass_level), (x) =>
            line(
              'Lv ' + x.level + ' · ' + x.bpexp + ' XP',
              [x.freeReward, x.payReward, x.payReward2]
                .map((t) => t.map((s) => s.split(':').pop()).join('+'))
                .join(' / '),
            ),
          ),
      ]
    case 'wheel':
    case 'mine':
      return [
        id == 'mine' ? 'Mine' : 'Prize wheel',
        (id == 'mine' ? img('x3', 108) : '') +
          note('Inactive • Listed weights have no verified odds') +
          join(values(id == 'mine' ? raw.mine : raw.event_reward_zhuanpan), (x) =>
            line(x.reward.map(prizeLabel).join(' · '), 'Weight ' + x.pro),
          ),
      ]
    case 'mail':
    case 'readMail':
      return [
        'Mailbox',
        note('Letters expire after 30 days') +
          (p.deleted
            ? note('No mail')
            : key(
                row(img('p15', 58), p.mail ? 'Welcome • Read' : 'Welcome • Unread'),
                p.mail ? 'claimed' : 'letter',
                'line',
              )) +
          btn(p.mail ? 'Delete read' : 'Claim all', () => {
            if (p.mail) {
              p.deleted = true
              save()
              refresh()
            } else claimMail()
          }),
      ]
    case 'claimed':
    case 'letter':
      return [
        'Welcome gift',
        img('p15', 88) +
          note('From the tournament council') +
          row(mark('p1', 500), mark('p10', '300 XP'), mark('p2', 500)) +
          row(mark('p14', 'Frame'), mark('tree2', 'Bloom')) +
          (p.mail ? sub('✓ Claimed') : btn('Claim', claimMail)),
      ]
    case 'profile':
      return [
        'Profile',
        row(
          key(img('h' + p.avatar, 85), 'avatars'),
          '<div style="width:174px">' +
            '<h2 class="playerName">' +
            p.name +
            '</h2>' +
            'Level ' +
            Math.floor(p.xp / 10) +
            ' • ' +
            (p.xp % 10) +
            '/10</div>',
        ) +
          line('Heartseed', w.hp + ' HP') +
          menu([
            ['p10', 'Avatar', 'avatars'],
            ['p15', 'Rename', 'rename'],
            ['p9', 'Battle log', 'history'],
            ['p14', 'Guest', 'bind'],
          ]),
      ]
    case 'avatars':
      return [
        'Portrait',
        btn('Frames', 'frames', 'purple') +
          grid(
            4,
            join(roster, (i) =>
              tile(
                'h' + i,
                p.avatar == i ? '✓' : '',
                () => {
                  if (!p.heroes[i].open) return denied()
                  p.avatar = i
                  save()
                  refresh()
                },
                p.heroes[i].open ? '' : 'sealed',
              ),
            ),
          ),
      ]
    case 'frames':
      return [
        'Frames',
        grid(
          2,
          join([1, 2], (i) =>
            tile('p14', (p.frame == i ? '✓ ' : '') + 'Frame ' + i, () => {
              if (i == 2 && !p.mail && !F) return denied('Collect welcome mail')
              p.frame = i
              save()
              refresh()
            }),
          ),
        ),
      ]
    case 'rename':
      return [
        'Rename',
        '<input id="name" maxlength="14" placeholder="Guest name">' +
          btn('Save', () => {
            let n = $('name').value.trim()
            if (!/^[\p{L}\p{N} _-]{2,14}$/u.test(n)) return denied('Use 2–14 letters or digits')
            p.name = n
            save()
            back()
            refresh()
          }),
      ]
    case 'history':
      return [
        'Battle log',
        join(p.history, (x, i) =>
          box(
            line('Stage ' + x.setup.stage, x.percent + '%') +
              historyRows(x) +
              btn('Replay', () => launchReplay(i), 'blue'),
          ),
        ) || note('Finish a battle to record it.'),
      ]
    case 'friends':
    case 'chat':
    case 'world':
      return chatSheet(id)
    case 'stickers':
      return bare(
        '<div class="stickers">' +
          grid(
            4,
            join(range(8), (i) =>
              key(img('x' + (i + 8), 57), () => {
                back()
                let log = $('chatLog')
                if (log) {
                  log.insertAdjacentHTML(
                    'beforeend',
                    '<div class="sent">' + img('x' + (i + 8), 52) + '</div>',
                  )
                  log.scrollTop = log.scrollHeight
                }
              }),
            ),
          ) +
          '</div>',
      )
    case 'search':
      return ['Find friends', '<input placeholder="Player ID">' + btn('Search', 'service')]
    case 'empty':
    case 'requests':
      return ['Nothing here', img('p15', 67) + note('No items yet.')]
    case 'recruit':
      return [
        'Apprentices',
        sub('Recruitment rewards') +
          grid(
            3,
            tile('p1', '900 Prime', 'rebates') +
              tile('p2', '10% rebate', 'rebates') +
              tile('p10', 'Welcome gift', 'rebates'),
          ) +
          note('Offline preview • No invitations or payouts') +
          line('Career rewards', btn('Details', 'rebates', 'blue', 112)) +
          grid(
            3,
            join([1, 3, 6], (n, i) => tile('p' + (i + 5), '0 / ' + n, 'rebates', 'sealed')),
          ) +
          btn('Invite', 'service') +
          line('Total earned', mark('p1', 0)) +
          meter(0, 10, 'Apprentices 0 / 10'),
      ]
    case 'rebates':
      return [
        'Apprentice rewards',
        join([1, 5, 10, 20, 30, 40], (n, i) =>
          line('Clear Stage ' + n, mark('p1', [10, 50, 100, 160, 220, 360][i]) + ' Prime'),
        ) +
          note(
            'Each stage reward can be claimed ten times. Earn 10% of an apprentice’s Prime top-ups.',
          ) +
          note('Offline preview'),
      ]
    case 'bind':
      return [
        'Guest account',
        img('p14', 94) +
          note('Link reward preview') +
          row(mark('p2', 300), mark('p10', '×1')) +
          btn('Link account', 'service'),
      ]
    case 'gift':
      return [
        'Exclusive gift',
        img('p8', 110) +
          sub('2000% value') +
          row(mark('p10', '×1'), mark('p2', 120), mark('p3', 12)) +
          btn('60 Prime', 'service', 'orange'),
      ]
    case 'codex': {
      let boss = arg === 'boss'
      return [
        'Challengers',
        row(
          btn('Normal', () => replace('codex', 'normal'), boss ? 'purple' : 'green'),
          btn('Bosses', () => replace('codex', 'boss'), boss ? 'green' : 'purple'),
        ) +
          note('Encounter foes to reveal their traits.') +
          grid(
            3,
            join(
              range(30).filter((i) => !!E(i).boss === boss),
              (i) => {
                let known = p.full || p.seen?.[i]
                return tile(
                  'e' + i,
                  known ? E(i).name : 'Unseen',
                  known
                    ? go('monster', i)
                    : () => denied(i > 6 ? 'Archive • later courses' : 'Not encountered'),
                  known ? '' : 'unseen',
                )
              },
            ),
          ),
      ]
    }
    case 'tips':
      return [
        'Field notes',
        sub('Attributes') +
          note(
            'Add flat bonuses, then multiply by the sum of percentage bonuses plus 100%. Add conversions last.',
          ) +
          sub('Aggro') +
          note(
            'Guardians attract the most foes, followed by fighters. Mages, marksmen and supports share a limit. Assassins attract the fewest.',
          ) +
          sub('Training') +
          note(
            'Each guardian level adds 2% HP and 1% DEF. Fighters gain 1% HP and DEF. Assassins gain 1% HP and ATK. Every ten upgrades grant all champions 1% HP, ATK and DEF.',
          ) +
          note(
            'Each 200 extra speed before battle speeds up attack and casting poses by 10%. A melee attack hits up to three foes.',
          ) +
          sub('Survival') +
          note(
            'Enraged bosses trade 30% HP for +100% ATK and +40% attack speed. Revivals pause when the shrine cannot pay the next drain.',
          ) +
          btn('Courses', 'picker', 'blue'),
      ]
    case 'rank':
      return [
        'Cup record',
        line('Stage 1', p.best[1] + '%') +
          line('Stage 2', p.best[2] + '%') +
          note('Global ranks offline') +
          btn('Battle log', 'history', 'blue'),
      ]
    case 'territory':
      return territorySheet()
    case 'workshop': {
      let lv = p.shops[workType] || 0,
        b = raw['workshop_' + workType],
        x = b[lv + 1] || b[lv],
        n = costOf(x)
      return [
        'Workshop',
        img({ gold: 'x1', gem: 'x2', exp: 'x4' }[workType], 100) +
          line('Storage ' + x.storage, 'Time ' + x.time) +
          note(x.reward.map(prizeLabel).join(' · ')) +
          note('Archive • Production timing and output unverified. No gems spent.') +
          line(
            p.gems + ' gems',
            btn('Preview • ' + n, () => denied('Production unavailable • gems kept'), 'muted'),
          ),
      ]
    }
    case 'shop':
      return shop()
    case 'exchange':
      return [
        'Exchange',
        img(arg ? 'p2' : 'p1', 92) +
          note(
            arg
              ? arg.jadeCnt + ' gems + ' + arg.complimentary + ' • First bonus ' + arg.firstJadeCnt
              : 'Gold comes from battle rewards and milestone chests.',
          ) +
          btn(
            arg ? arg.coin + ' Prime' : 'View shop',
            arg ? 'service' : gate(clear(), () => switchTab('shop')),
          ),
      ]
    case 'storeGoods':
      return ['Jewel chests', goods() + btn('Forest market', 'blackMarket', 'blue')]
    case 'blackMarket':
    case 'marketTimer':
      return ['Forest market', market() + btn('Gems', 'gems', 'blue')]
    case 'gems':
      return ['Gems', gems() + btn('Prime', 'prime', 'purple')]
    case 'prime':
      return ['Prime', prime() + note('Price snapshot • Offline')]
    case 'daily':
      return [
        'Value packs',
        line(
          mark('p3', 6),
          btn(d.gift ? 'Claimed' : 'Free', () => {
            if (d.gift) return denied('Already claimed')
            d.gift = true
            addEnergy(6)
            award([['p3', 6]])
          }),
        ) +
          menu([
            ['p6', 'Daily bundle', 'service'],
            ['p7', 'Royal bundle', 'service'],
          ]),
      ]
    case 'pack': {
      let n = packId == 5 ? 50 : 250
      return [
        packId == 5 ? 'Grove chest' : 'Royal chest',
        img(chestArt(packId), 122) +
          note('Guarantee in ' + (10 - p.pity[packId]) + ' • Keys 0') +
          btn('Odds', 'odds', 'blue') +
          row(
            btn(mark('p2', n), () => buyPack(1)),
            btn('10 × ' + n, () => buyPack(10), 'orange'),
          ) +
          (!d['chest' + packId] ? btn('▶ Free', () => video(() => buyPack(1, true)), 'purple') : ''),
      ]
    }
    case 'odds':
      return [
        'Jewel odds',
        join(D.txt.text2[63000 + packId].replace(/#c.|#n/g, '').split('\n'), (x) => line(x)) +
          note('Pull 10 • ' + (packId === 6 ? 'Epic' : 'Rare') + ' jewel. Counter reset estimated.'),
      ]
    case 'unpack':
      return bare(chestReveal())
    case 'marketLoot':
      return bare(chestReveal(true) + treasureSheet())
    case 'jewelTip':
      return [
        'Growth jewel',
        img('s16', 73) + note('Heal Boost • Equip in the matching hero’s jewel rack.'),
      ]
    case 'hero':
      return heroPanel(a, h)
    case 'levelPreview':
    case 'shortXp':
      return trainingPanel(h)
    case 'upgrade':
      return trainingPanel(h, true)
    case 'wallReveal': {
      const o = w,
        last = raw.wall_upgrade[p.wall - 1],
        before = {
          hp: 3000 + (last?.hp_bonus || 0),
          atk: 100 + (last?.atk_bonus || 0) + 20 * (p.wt[3] || 0),
          def: last?.def_bonus || 0,
        }
      return bare(
        '<div class="elevation"><div class="rays"></div>' +
          join(
            range(24),
            (n) =>
              '<i class="pollen" style="--turn:' +
              n * 137 +
              'deg;--travel:' +
              (86 + (n % 6) * 19) +
              'px;animation-delay:' +
              (n % 4) * 0.07 +
              's"></i>',
          ) +
          img('tree' + p.skin, 149) +
          '<div class="plate">' +
          sub('Level ' + p.wall) +
          '</div>' +
          join(
            ['hp', 'atk', 'def'],
            (k, i) =>
              '<h2 class="plate statPlate" style="animation:pop .4s ' +
              i * 0.14 +
              's backwards">' +
              (k == 'regen5' ? 'REGEN' : k.toUpperCase()) +
              '　' +
              +before[k].toFixed(1) +
              ' → ' +
              +o[k].toFixed(1) +
              '</h2>',
          ) +
          btn('Continue', back, 'green', 195) +
          '</div>',
      )
    }
    case 'talents':
    case 'talentLock':
    case 'talentSpent':
      return talentPanel(false)
    case 'talent':
      return talentDetail(false)
    case 'reset':
      return [
        'Reset talents',
        note('Reset cost unknown. No points will be spent.') + btn('Return', back),
      ]
    case 'runes':
      return runePanel(h)
    case 'equipment':
      return gearPanel(h)
    case 'gearUpgrade':
      return gearUpgrade()
    case 'relics':
      return relicPanel()
    case 'salvage':
      return ['Salvage', note('Return rate unavailable. Gear retained.') + btn('Cancel', back)]
    case 'attach':
      return [
        gemsByStat[lastHeroStone?.stat || 'heal'],
        img(jewelArt(lastHeroStone), 96) +
          note('+' + (lastHeroStone?.value || 6) + ' • ' + H(lastHeroStone?.owner || 2).name) +
          btn('Socket', () => {
            let i = p.inventory?.findIndex((x) => x.id == lastHeroStone?.id),
              owner = p.heroes[lastHeroStone?.owner]
            if (
              !owner ||
              i == null ||
              i < 0 ||
              owner.stones.length >= 9 ||
              owner.stones.some((z) => (z.stat || 'heal') === (lastHeroStone.stat || 'heal')) ||
              !owner.open ||
              (stack.at(-2)?.id == 'hero' && owner != h)
            )
              return denied('Incompatible or duplicate')
            owner.stones.push(...p.inventory.splice(i, 1))
            save()
            back()
            refresh()
            sfx('fit')
          }),
      ]
    case 'wallTalent':
    case 'wallNext':
      return talentDetail(true)
    case 'jewels':
      return [
        'Shrine jewels',
        rack() +
          sub('Inventory') +
          grid(
            4,
            join(p.stones, (t) =>
              tile(stoneArt(t), 'Type ' + t, () => {
                socketType = t
                openPage('socket')
              }),
            ),
          ) +
          btn('Fuse', openFusion, 'purple'),
      ]
    case 'socket': {
      const equipped = p.sockets.includes(socketType)
      const duplicate = equipped && arg === 'loose'
      const change = () => {
        if (duplicate) return denied('This jewel type is already equipped')
        const [from, to] = equipped ? [p.sockets, p.stones] : [p.stones, p.sockets]
        const index = from.indexOf(socketType)
        if (index < 0) return denied('No matching jewel')
        from.splice(index, 1)
        to.push(socketType)
        save()
        back()
        refresh()
        sfx(equipped ? 'remove' : 'fit')
      }
      return bare(
        '<div class="socketTip">' +
          '<div>' + img(stoneArt(socketType), 38) +
          (socketType === 1 ? 'Common · Ranged HP Boost' : 'Jewel ' + socketType) + '</div>' +
          '<strong>' + shrineEffect(socketType) + '</strong>' +
          key('×', back, 'close ink', '', 'Close') +
          btn(duplicate ? 'Equipped' : equipped ? 'Remove' : 'Socket', change,
            duplicate ? 'muted' : equipped ? 'red' : 'green', 97) +
        '</div>',
      )
    }
    case 'fusion': {
      const bag = tab === 'heroes' ? p.inventory || [] : p.stones
      const icon = tab === 'heroes' ? jewelArt : stoneArt
      return [
        'Fusion',
        grid(
          5,
          join(
            range(5),
            (i) =>
              '<div class="slot">' +
              (fusion[i - 1] != null ? img(icon(bag[fusion[i - 1]]), 35) : '+') +
              '</div>',
          ),
        ) +
          grid(
            4,
            join(bag, (t, j) =>
              tile(
                icon(t),
                '#' + (j + 1),
                () => {
                  if (fusion.includes(j)) fusion = fusion.filter((k) => k != j)
                  else if (fusion.length < 5) fusion.push(j)
                  refresh()
                },
                fusion.includes(j) ? 'picked' : '',
              ),
            ),
          ) +
          note(
            fusion.length < 2
              ? 'Choose at least two jewels.'
              : 'Fusion rates unknown. No jewels consumed.',
          ),
      ]
    }
    default:
      throw Error('Unknown page ' + id)
  }
}
