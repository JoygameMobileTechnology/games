// Combat readouts share the same selected skills, damage counters and rewards as the run.
function partySlot(j) {
  const a = r.party[j - 1]
  if (!a) return '<div class="vacant">' + img('g1', 46) + '</div>'
  // Substituted upgrades also store their base as a combat alias.
  const aliases = branches(a.id).flatMap((l) =>
    l.plus.flatMap((k, i) => (a.skills.includes(k) ? [[l.base, l.follow, l.unlock][i]] : [])),
  )
  const rank = 1 + a.skills.filter((k) => !aliases.includes(k)).length
  return (
    '<div class="partySlot" id="party' +
    (j - 1) +
    '">' +
    key(
      img('h' + a.id, 68) + '<div class="health"><i></i></div><span></span>',
      go('drawer', a.id),
      'heroFrame',
      '',
      a.name,
    ) +
    key(
      img(skillIcon(a.passive), 24) + '<b>' + rank + '</b>',
      () => inspect(a.passive),
      'skillRank ink',
      '--rank:' +
        ['#777082', '#64bf70', '#4e9ded', '#ba6bf1', '#ffa739'][Math.min(4, Math.floor(rank / 2))],
      title(a.passive) + ' ' + rank,
    ) +
    '</div>'
  )
}
function blessingRow() {
  return join(r.bless, (k) => key(img(skillIcon(k), 24), () => inspect(k), 'boon', '', title(k)))
}
function battlefield() {
  return (
    '<div class="field path' +
    r.stage +
    '"></div><canvas id="arena" width="720" height="1600"></canvas>' +
    '<div class="hud ink">' +
    pos(28, 38, 42, 42, '<b><i></i></b>', 'pause', 'control', '', 'Pause') +
    (!r.replay
      ? pos(
          73,
          38,
          42,
          42,
          '<b>▶▶</b>',
          () => {
            r.speed = 3 - r.speed
            sfx(r.speed === 2 ? 'ok' : 'back')
            save()
            refresh()
          },
          'control pace ' + (r.speed === 2 ? 'quick' : ''),
          '',
          'Speed',
        )
      : '') +
    pos(180, 39, 157, 36, 'Wave ' + r.w + ' / 30', null, 'big', 'font-size:21px') +
    pos(308, 39, 95, 36, 'Stage ' + r.stage, null, 'big', 'font-size:20px') +
    (r.replay
      ? ''
      : pos(180, 70, 250, 12, '<i id="xp"></i>', null, 'experience') +
        pos(55, 70, 27, 28, '<i></i>', null, 'diamond')) +
    pos(
      25,
      110,
      42,
      42,
      '<b><i></i><i></i><i></i></b>',
      'contribution',
      'utility chart',
      '',
      'Damage',
    ) +
    pos(25, 161, 42, 42, img('x11', 31), 'guide', 'utility bestiary', '', 'Boss guide') +
    pos(180, height - 162, 356, 31, blessingRow(), null, 'boons') +
    pos(
      180,
      height - 139,
      360,
      12,
      '<i id="wallBar"></i><span id="life" class="ink"></span>',
      null,
      'shrineHP',
    ) +
    pos(180, height - 66, 360, 132, join(range(4), partySlot), null, 'partyDock') +
    '</div>'
  )
}

const compactScore = (v) =>
  v >= 1000 ? (Math.floor(v / 10) / 100).toFixed(2) + 'k' : Math.floor(v)
function resultSlot(j) {
  let a = r.party[j - 1]
  if (!a) return '<div class="emptyResult"></div>'
  let mvp = a.dmg > 0 && a === r.party.reduce((x, y) => (x.dmg >= y.dmg ? x : y))
  let bars = join(
    [
      ['dmg', 'g2', 'Damage'],
      ['taken', 'g1', 'Taken'],
      ['healed', 's16', 'Healing'],
    ],
    ([k, icon, name]) => {
      let total = r.party.reduce((n, h) => n + h[k], 0)
      return (
        '<div class="scoreBar" title="' +
        name +
        ' ' +
        Math.floor(a[k]) +
        '"><i style="width:' +
        (total ? (a[k] * 100) / total : 0) +
        '%"></i>' +
        img(icon, 12) +
        '<b>' +
        compactScore(a[k]) +
        '</b></div>'
      )
    },
  )
  return (
    '<div class="resultColumn" style="animation-delay:' +
    (0.61 + j * 0.075) +
    's">' +
    key(
      '<div class="finalFace">' + img('h' + a.id, 66) + '</div>' + bars,
      go('breakdown', a.id),
      'resultCard',
      '',
      a.name,
    ) +
    key('i', go('breakdown', a.id), 'resultInfo', '', 'Info ' + a.name) +
    (mvp ? '<div class="mvp ink">' + img('g26', 25) + 'MVP</div>' : '') +
    '</div>'
  )
}
function winnings() {
  if (r.replay) return 'No rewards for replays'
  if (!r.gold && !r.exp.length && !r.extra.length) return 'No rewards earned'
  let list = [
    ['p1', r.gold, r.gold + ' gold'],
    ...r.exp.map(([i, n]) => ['h' + i, n, H(i).name + ' • ' + n + ' XP']),
    ...r.extra.map((i) => [stoneArt(i), 1, 'Jewel']),
  ]
  return join(range(Math.max(5, list.length)), (j) => {
    let entry = list[j - 1]
    if (!entry) return '<div class="rewardBlank"></div>'
    let [icon, n, description] = entry
    return key(
      img(icon, 31) + (icon.startsWith('h') ? '<em>EXP</em>' : '') + '<b>' + n + '</b>',
      go('item', [icon, description]),
      'rewardCell ink',
      'animation-delay:' + (1 + j * 0.081) + 's',
      description,
    )
  })
}
function results() {
  let win = r.won
  const best = r.previous || 0
  let headline = r.replay ? 'Battle log' : win ? 'Victory' : r.wall.hp <= 0 ? 'Defeat' : 'Run ended'
  return (
    '<div inert class="frozenField">' +
    battlefield() +
    '</div><div class="win ' +
    (win ? '' : 'loss') +
    '">' +
    starfield() +
    (win ? '<div class="sunburst"></div>' : '') +
    pos(
      180,
      201 + mid,
      303,
      146,
      '<div class="prizeArt">' +
        img('g2', 95) +
        img('g25', 92) +
        img(win ? 'p4' : 'p14', 116) +
        '</div>' +
        '<h1>' +
        headline +
        '</h1>',
      null,
      'laurel',
    ) +
    pos(180, (win ? 348 : 341) + mid, 315, 31, '<h2>Stage ' + r.stage + '</h2>') +
    (win
      ? ''
      : pos(
          180,
          294 + mid,
          270,
          22,
          '<div class="comparison">' +
            meter(r.percent, 100, '') +
            join([40, 67, 100], (n) => '<i style="left:' + n + '%"></i>') +
            '<strong style="left:' +
            clamp(r.percent, 12, 88) +
            '%">' +
            (r.percent > best ? 'New record · ' : '') +
            r.percent +
            '%</strong>' +
            (best ? '<b style="left:' + clamp(best, 11, 89) + '%">Best ' + best + '%</b>' : '') +
            '</div>',
        )) +
    pos(184, 423 + mid, 326, 113, join(range(4), resultSlot), null, 'scoreboard') +
    pos(180, 500 + mid, 314, 31, blessingRow(), null, 'awards', 'animation-delay:.98s') +
    pos(
      180,
      527 + mid,
      310,
      21,
      r.replay || (!r.gold && !r.exp.length && !r.extra.length) ? '' : 'Rewards Gained',
      null,
      'big',
      'font-size:15px;animation-delay:1s',
    ) +
    pos(182, 559 + mid, 325, 40, winnings(), null, 'rewards', 'animation-delay:1s') +
    cta(180, 677 + foot, 184, 61, 'CONFIRM', finishView, 'green', 'cta doneButton') +
    '</div>'
  )
}

let shrineTab = 'Jewel',
  skinFocus = 0
const skinNames = ['', 'Bud', 'Bloom', 'Summer', 'Autumn']
const ownsTree = (i) => p.full || i === 1 || (i === 2 && p.mail) || (i === 3 && p.bonusSkin)
function changeShrineTab(name) {
  if (shrineTab === name) return
  shrineTab = name
  skinFocus = 0
  sfx('tab')
  refresh()
}
function treeFace(i, preview = false) {
  const equipped = p.skin === i,
    owned = ownsTree(i)
  const cost = raw.wall_skin[i].level_price[owned ? 1 : 0]
  const face =
    '<div class="treeFace tree' +
    i +
    '">' +
    img('tree' + i, 68) +
    (preview ? '' : '<b>★</b>') +
    '</div>'
  if (preview) return face
  return key(
    face + (equipped ? '<strong>✓</strong>' : '') + (cost ? '<small>0/' + cost + '</small>' : ''),
    () => {
      skinFocus = i
      if (owned && !equipped) {
        p.skin = i
        sfx('fit')
        save()
      } else if (!owned) sfx('error')
      refresh()
    },
    'skinChoice ' +
      (owned ? '' : 'unowned ') +
      (equipped ? 'equipped' : '') +
      (i === skinFocus ? ' inspecting' : ''),
    '',
    skinNames[i] + (equipped ? ' equipped' : owned ? ' equip' : ' locked'),
  )
}
function skinCollection() {
  const i = skinFocus || p.skin,
    item = raw.wall_skin[i]
  const ability = ['', 'Root guard', 'Bloom blessing', 'Summer renewal', 'Autumn fire'][i]
  const effect = [
    '',
    'Base shrine',
    'Hero ATK +5%',
    'One extra battle refresh',
    'Fire skill damage · amount unknown',
  ][i]
  return (
    '<div class="skinPreview">' +
    treeFace(p.skin, true) +
    '<h2>In Use</h2></div>' +
    '<div class="skinRow">' +
    join(range(4), (j) => treeFace(j)) +
    '</div>' +
    (skinFocus && i !== 1
      ? '<article class="treeDetail"><h2>' +
        skinNames[i] +
        ' Shrine' +
        (ownsTree(i) ? '' : ' • Locked') +
        '</h2><div>Grants a skill when equipped</div>' +
        '<h3>' +
        ability +
        '</h3>' +
        effect +
        '<h3>Collection bonus</h3>Shrine talent points +' +
        item.talent_up +
        '</article>'
      : '')
  )
}
function shrineContents() {
  if (shrineTab === 'Skin') return [skinCollection(), '']
  if (shrineTab === 'Talent') {
    let { book, bag, total, points, allowed } = talentInfo(true)
    let groups = {}
    for (let x of values(book)) (groups[x.premise] ??= []).push(x)
    let nodes = join(
      values(groups),
      (group) =>
        '<div class="groveRow">' +
        join(
          group.sort((a, b) => b.icon - a.icon),
          (x) =>
            key(
              img(talentIcon(x, true), 42) +
                '<b>' +
                (bag[x._id_] || 0) +
                '/' +
                x.level_price.length +
                '</b>',
              () => {
                tIndex = x._id_
                openPage('wallTalent')
              },
              'talentNode ink ' + (allowed(x) ? '' : 'dim'),
              '',
              'Talent ' + x._id_,
            ),
        ) +
        '</div>' +
        '<div class="groveGate">' +
        total +
        '/' +
        (group[0].premise + 100) +
        '</div>',
    )
    return [
      nodes,
      '<h2>Talent points　' +
        points +
        '/' +
        (points + total) +
        '</h2>' +
        btn('Reset', 'reset', 'red', 102),
    ]
  }
  if (shrineTab === 'Upgrade') {
    const next = raw.wall_upgrade[p.wall + 1],
      n = costOf(next)
    const w = stats(0)
    let path = join(range(4).reverse(), (i) => {
      let level = p.wall + i,
        data = raw.wall_upgrade[level]
      if (!data) return ''
      const icon = { 11021: 's15', 11022: 'g2', 11023: 'g1' }[data.upgrade1[0]?.[0]] || 'p12'
      return key(
        img(icon, 42) + '<b>Lv ' + level + '</b>',
        go('item', [icon, 'Level ' + level + ' • ' + costOf(data) + ' shrine EXP']),
        'talentNode ink ' + (i === 1 ? '' : 'dim'),
      )
    })
    return [
      '<div class="levelRoute">' +
        path +
        '</div><div class="nextLevel">' +
        (next
          ? '<h2>Level ' +
            (p.wall + 1) +
            '</h2>' +
            line('HP', w.hp + ' → ' + (3000 + next.hp_bonus)) +
            line('ATK', w.atk + ' → ' + (100 + next.atk_bonus + 20 * (p.wt[3] || 0))) +
            line('DEF', w.def + ' → ' + (next.def_bonus + 5 * (p.wt[26] || 0)))
          : 'Maximum level') +
        '</div>',
      next
        ? '<div class="leafCost">' +
          meter(p.sap, n, p.sap + ' / ' + n) +
          '</div>' +
          btn('Upgrade', levelWall, p.sap < n ? 'muted' : 'green', 112)
        : '',
    ]
  }
  return [
    '<div class="shrineRack">' +
      rack() +
      '</div><div class="jewelPouch">' +
      join(p.stones, (t) =>
        key(
          img(stoneArt(t), 33),
          () => {
            socketType = t
            openPage('socket', 'loose')
          },
          'pouchGem',
          '',
          'Jewel ' + t,
        ),
      ) +
      '</div>',
    inlineBonuses(p.sockets) + btn('Fuse', openFusion, 'orange', 104),
  ]
}
const shrineEffect = (t) => (t === 1 ? 'Ranged HP +6%' : 'Jewel ' + t + ' · Effect unknown')
function shrineValues(w) {
  return (
    '<div class="shrineValues">' +
    join(
      [
        ['s15', 'HP', w.hp],
        ['g2', 'ATK', w.atk],
        ['g1', 'DEF', w.def],
      ],
      ([icon, label, n]) => '<div>' + img(icon, 22) + label + '<b>' + n + '</b></div>',
    ) +
    '</div>'
  )
}
function inlineBonuses(sockets = []) {
  const seen = sockets.includes(1)
  const unknown = sockets.filter((t) => t !== 1)
  return (
    '<div class="socketBonuses">' +
    (seen ? '<div>' + img(stoneArt(1), 20) + shrineEffect(1) + '</div>' : '') +
    (unknown.length
      ? '<div>' + join(unknown, (t) => img(stoneArt(t), 18)) + 'Effect unknown</div>'
      : '') +
    '</div>'
  )
}
function playerHeader(hero = false) {
  const balance = (n) => (stress ? '9,999,999,999' : n)
  const level = Math.floor(p.xp / 10)
  return (
    key(
      img('h' + p.avatar, 46) +
        '<div><b>' +
        p.name +
        '</b><small>' +
        (p.full ? 'Full Power' : 'Heartseed Cup') +
        '</small><div>Lv ' +
        level +
        meter(p.xp % 10, 10, (p.xp % 10) + '/10') +
        '</div></div>',
      'profile',
      'shrineProfile ink',
    ) +
    '<div class="shrineFunds">' +
    (hero
      ? key(
          img('s3', 16, 'filter:hue-rotate(184deg)') + balance(p.sage || 0),
          go('item', ['s3', 'Sage stone']),
        )
      : key(
          '<b>EXP</b>' + balance(p.sap),
          go('item', ['tree1', 'Train champions to earn shrine EXP']),
        )) +
    key(img('p2', 16) + balance(p.gems), 'gems') +
    (hero ? key(img('p1', 16) + balance(p.gold), 'exchange') : '') +
    '</div>'
  )
}
function shrineScreen() {
  const w = stats(0),
    [body, tools] = shrineContents()
  return (
    '<div class="surface shrine">' +
    '<div class="livingTree">' +
    img('tree' + p.skin, p.skin === 1 ? 108 : 128) +
    '<b class="ink">Lv ' +
    p.wall +
    '</b></div>' +
    shrineValues(w) +
    '<div class="shrineTabs">' +
    join(['Jewel', 'Upgrade', 'Talent', 'Skin'], (name) =>
      key(
        name,
        () => changeShrineTab(name),
        'ink ' +
          (shrineTab === name ? 'active ' : '') +
          ((name === 'Upgrade' && p.sap >= costOf(raw.wall_upgrade[p.wall + 1])) ||
          (name === 'Talent' && p.points)
            ? 'dot'
            : ''),
      ),
    ) +
    '</div>' +
    '<div data-view="' +
    shrineTab +
    '" class="shrineBody ' +
    shrineTab +
    '"><div class="shrinePage">' +
    body +
    '</div>' +
    (tools ? '<div class="shrineTools">' + tools + '</div>' : '') +
    '</div></div>'
  )
}
