// One lookup shared by cards, inspect, results and the recorded loadout.
const glyphs = new Map()
for (let { champion, passive, links } of values(D.branches)) {
  glyphs.set(
    passive,
    [
      null,
      's1',
      's2',
      'sig10',
      'g2',
      's5',
      's6',
      'g17',
      's8',
      's9',
      's10',
      's11',
      's12',
      's13',
      's3',
      's15',
      'sig64',
      'g13',
      'g26',
    ][champion],
  )
  links.forEach((l, i) => {
    const row = [1, 2, 5, 8, 9, 10, 11, 13, 3, 4, 6, 7, 12, 14, 15, 16, 17, 18].indexOf(champion)
    let glyph = 'sig' + (row * 4 + i + 1)
    for (let k of [l.base, l.follow, l.unlock, ...l.alternatives, ...l.plus]) glyphs.set(k, glyph)
  })
}
for (let k = 846; k <= 887; k++) glyphs.set(k, 'sig' + (73 + k - 846))
const skillIcon = (k) => glyphs.get(+k) || 'sig115'
const shortfall = (s, low) => (low ? '<span class="shortfall">' + s + '</span>' : s)
const canTrain = (h) => {
  let cost = raw.hero_upgrade[h.lv + 1]?.upgrade_consumption
  return h.open && h.exp >= cost && p.gold >= cost * 20
}
function focusShelf(i) {
  let page = base.querySelector('.surface:not([inert]) .page'),
    el = page.querySelector('#shelf' + i)
  page.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' })
  page.parentElement
    .querySelectorAll('.categories button')
    .forEach((x, j) => x.classList.toggle('active', i == j))
}
function surface(id) {
  if (id === 'shrine') return shrineScreen()
  let header = ''
  if (id == 'shop' && !p.recorded)
    header =
      '<div class="categories">' +
      join(['p4', 'x5', 'p11', 'p2', 'p1'], (k, i) =>
        key(
          img(k, 34),
          () => focusShelf(i),
          i ? '' : 'active',
          '',
          ['Offers', 'Chests', 'Market', 'Gems', 'Prime'][i],
        ),
      ) +
      '</div>'
  if (id === 'heroes') return collectionScreen()
  return (
    '<div class="surface ' +
    id +
    '">' +
    header +
    '<div class="page">' +
    pageContent(id)[1] +
    '</div></div>'
  )
}
function combatSheet(id, i) {
  let a = r?.party.find((a) => a.id == i) || stats(i),
    stones = p.heroes[i].stones
  let list = [a.passive, ...branches(i).map((l) => l.base)],
    extra = id == 'attributes'
  return bare(
    '<div class="battleSheet">' +
      key(img('h' + i, 62) + cap(a.name), () => inspect(a.passive), 'portrait') +
      '<div class="spells">' +
      join(list, (k) =>
        key(
          img(skillIcon(k), 31),
          () => inspect(k),
          a.skills?.includes(k) ? 'picked' : '',
          '',
          title(k),
        ),
      ) +
      '</div>' +
      '<div class="stones">' +
      join(
        range(9),
        (n) => '<div class="slot">' + (stones[n - 1] ? img(jewelArt(stones[n - 1]), 18) : '') + '</div>',
      ) +
      '</div>' +
      '<div class="readout">HP ' +
      Math.ceil(a.hp) +
      '　 ATK ' +
      +a.atk.toFixed(1) +
      '　 DEF ' +
      +a.def.toFixed(1) +
      '</div>' +
      '<div class="readout">DPS ' +
      dps(a) +
      '　 Heal ' +
      Math.floor(a.healed || 0) +
      '　 Taken ' +
      Math.floor(a.taken || 0) +
      '</div>' +
      (extra ? '<div class="extended">' + attrs(a) + '</div>' : '') +
      key(
        extra ? '⌃' : '⌄',
        extra ? back : go('attributes', i),
        'unfold round',
        '',
        extra ? 'Collapse' : 'Attributes',
      ) +
      key('×', back, 'round sheetClose', '', 'Close') +
      '</div>',
  )
}
function dps(a) {
  return Math.round(((a.dmg || 0) * 60) / Math.max(60, (r?.t || 0) - (a.joined || 0)))
}
function contributionSheet() {
  let max = Math.max(1, ...r.party.map((o) => o.dmg))
  return bare(
    '<div class="damageSheet">' +
      (join(r.party, (a, i) =>
        key(
          img('h' + a.id, 35) +
            '<div>' +
            a.name.split(' ')[0] +
            meter(a.dmg, max, dps(a) + ' DPS') +
            '</div>',
          go('drawer', a.id),
          '',
          '--bar:' + ['#ff744b', '#ffb831', '#83dc5a', '#43d3eb'][i],
        ),
      ) || note('No heroes yet')) +
      inlineBonuses(r.setup.sockets) +
      '</div>',
  )
}
function historyRows(x) {
  return (
    join(range(4), (j) => {
      let i = x.party[j - 1]
      return (
        '<div class="recordRow">' +
        (i
          ? img('h' + i, 41) +
            '<div>' +
            join(x.skills?.[j - 1] || [H(i).passive], (k) =>
              key(img(skillIcon(k), 26), () => inspect(k), '', '', '' + title(k)),
            ) +
            '</div>'
          : 'Vacant') +
        '</div>'
      )
    }) +
    '<div class="recordRow">' +
    img('p12', 44) +
    '<div>' +
    join(x.bless, (k) => key(img(skillIcon(k), 29), () => inspect(k))) +
    (!x.bless.length ? 'No blessings' : '') +
    '</div></div>'
  )
}
function chatSheet(id) {
  return bare(
    '<div class="chatSheet"><div class="tabsChat">' +
      join(['chat', 'world', 'friends'], (k, i) =>
        key(
          ['Grove', 'World', 'Friends'][i],
          () => {
            if (id != k) replace(k)
          },
          id == k ? 'active' : '',
        ),
      ) +
      key('×', back, 'round') +
      '</div>' +
      (id == 'friends'
        ? note('Friends 0 / 50') + row(btn('Search', 'search'), btn('Requests', 'requests'))
        : note('Offline practice room') +
          '<div id="chatLog">' +
          row(
            img(id == 'chat' ? 'h2' : 'h9', 46),
            '<div class="speech">' +
              (id == 'chat' ? 'Pip • Good luck in the grove!' : 'Rue • See you at the shrine!') +
              '</div>',
          ) +
          '</div>' +
          '<div class="compose"><input maxlength="80" placeholder="Local preview">' +
          key(img('x9', 37), 'stickers', '', '', 'Stickers') +
          key('➤', 'service', 'round', '', 'Send') +
          '</div>') +
      '</div>',
  )
}
function territorySheet() {
  if (p.recorded)
    return [
      'Workshops',
      join(['gold', 'gem', 'exp'], (k, i) => {
        let lv = p.shops[k] || 0,
          price = costOf(raw['workshop_' + k][lv + 1])
        return box(
          row(
            img(['x1', 'x2', 'x4'][i], 90),
            '<div>' +
              sub(['Gold', 'Jewel', 'EXP'][i]) +
              note(
                (lv ? 'Lv. ' + lv : 'Locked') + ' • ' + (price ? p.gems + '/' + price + ' gems' : 'Max'),
              ) +
              btn(
                lv ? 'View' : 'Unlock',
                () => {
                  workType = k
                  openPage('workshop')
                },
                'green',
                135,
              ) +
              '</div>',
          ),
        )
      }),
    ]

  return bare(
    '<div class="glade">' +
      pos(180, 116, 300, 52, '<h1>Heartwood Vale</h1>') +
      join(['gold', 'gem', 'exp', 'mine'], (k, i) => {
        let mine = i == 3,
          lv = p.shops[k],
          name = ['Gold', 'Jewel', 'EXP', 'Mine'][i]
        return pos(
          [60, 180, 300, 180][i],
          height * (mine ? 0.666 : i == 1 ? 0.367 : 0.397),
          mine ? 146 : 114,
          mine ? 202 : 169,
          '<div>' +
            img(
              ['p1', 's3', 'p10', 'g19'][i],
              30,
              'display:block;margin:auto;animation:rise 2s infinite',
            ) +
            img(['x1', 'x2', 'x4', 'x3'][i], mine ? 131 : 103) +
            '<div class="place">' +
            name +
            cap(mine ? 'Preview' : lv ? 'Lv. ' + lv : 'Locked') +
            '</div></div>',
          mine
            ? 'mine'
            : () => {
                workType = k
                openPage('workshop')
              },
          'building ink',
        )
      }) +
      cta(180, height - 79, 163, 52, 'Back', back, 'green') +
      '</div>',
  )
}
const chestArt = (id, open = false) => 'x' + ((id == 6 ? 5 : 7) + Number(open))
function chestReveal(settled = false) {
  const art =
    '<span class="coffer">' +
    img(chestArt(packId), 156) +
    img(chestArt(packId, true), 156) +
    '<i>✦</i></span>'
  return settled
    ? '<div class="unpack" inert>' + art + '</div>'
    : key(art, revealLoot, 'unpack', '', 'Reveal treasure')
}
function revealLoot() {
  if (topPage() != 'unpack') return
  // Keep the painted veil and the same open sprite for the entire purchase.
  const layer = over.lastElementChild
  layer.querySelector('.unpack').inert = true
  layer.insertAdjacentHTML('beforeend', treasureSheet())
  layer.dataset.page = 'marketLoot'
  stack[stack.length - 1] = { id: 'marketLoot' }
  sfx(loot.length > 1 ? 'treasure' : 'loot')
}
function treasureSheet() {
  let drops = loot.length ? loot : [['s16', 'Moss Hart +6']]
  return (
    '<div class="treasure">' +
    sub('Treasure') +
    '<div class="spoils ' +
    (drops.length == 1 ? 'solo' : '') +
    '">' +
    join(drops, ([k, s, rarity], j) =>
      key(
        img(k, drops.length == 1 ? 55 : 37) + '<b>' + s + '</b>',
        go('item', [k, s]),
        'tile',
        'border-color:' +
          (['', '#a19583', '#78bf45', '#398dda', '#bd55f3', '#ffd646', '#fd6271', '#eb8a20'][rarity] ||
            '#673341') +
          ';animation:flip .42s ' +
          (0.24 + j * 0.104) +
          's backwards',
      ),
    ) +
    '</div>' +
    btn('Confirm', back, 'green', 175) +
    '</div>'
  )
}
function talentProgress(wall) {
  let { book, total, points, bag } = talentInfo(wall)
  let spent = total
  let next = values(book)
    .map((x) => x.premise)
    .sort((a, b) => a - b)
    .find((n) => n > total)
  return line(
    next ? 'Next gate ' + total + '/' + next : 'All gates open',
    'Points ' + points + '/' + (points + spent),
  )
}
function talentIcon(x, wall) {
  if (wall) return { 1007: 'p12', 1004: 'g2', 1003: 'g1', 1002: 's15' }[x.icon] || 's5'
  if (x._id_ == 1) return 's5'
  let lane = x._id_ >= 38 ? 3 : x._id_ >= 26 ? 2 : x._id_ % 2
  return skillIcon(x.upgrade_options_change[0]?.[0] || branches(selection)[lane].base)
}
function talentPanel(wall) {
  let { book, bag, allowed, total } = talentInfo(wall),
    rows = {}
  for (let x of values(book)) (rows[x.premise] ??= []).push(x)
  let html = join(values(rows), (group, index) => {
    let opened = total >= group[0].premise,
      single = group.length == 1
    return (
      '<div class="tier ' +
      (opened ? 'lit' : 'waiting') +
      (single ? ' single' : '') +
      (index && !wall ? ' linked' : '') +
      '">' +
      join(group, (x) => {
        let active = allowed(x),
          rank = bag[x._id_] || 0,
          icon = talentIcon(x, wall)
        return (
          '<div class="branch ' +
          (x.line.length ? 'link' : '') +
          '">' +
          tile(
            icon,
            rank + '/' + x.level_price.length,
            () => {
              tIndex = x._id_
              openPage(wall ? 'wallTalent' : 'talent')
            },
            active ? (rank ? 'picked' : '') : 'sealed',
            36,
          ) +
          '</div>'
        )
      }) +
      '</div>'
    )
  })
  return [
    wall ? 'Shrine talents' : 'Talents',
    '<div class="treeHeader">' +
      talentProgress(wall) +
      '</div><div class="tree">' +
      html +
      '</div>' +
      btn('Reset', 'reset', 'red'),
  ]
}
const gearNames = [
  'Acorn guard',
  'Sunsteel',
  'Nightcap',
  'Briar bow',
  'Crest helm',
  'Windstep',
  'Ruby knot',
  'Frostbite',
  'Moon crook',
  'Amber plate',
  'Songwood',
  'Oak gloves',
  'Quill knife',
  'Pine round',
  'Dewdrop',
  'Tusk club',
  'Owl mask',
  'Fletching',
  'Dusk orb',
  'Dawn call',
  'Moss cloak',
  'Bloom fan',
  'River fork',
  'Rally drum',
  'Star wand',
  'Beech crown',
  'Leaf bow',
  'Forge maul',
  'Ember lamp',
  'Rose charm',
  'Pennant',
]
const gearIcon = (id) => 'g' + raw.equip[id].type,
  grade = (x) => 'Grade ' + x.quality
function runePanel(h) {
  return ['Loadout', runeInventory(h)]
}
function gearPanel(h) {
  let x = raw.equip[selectedGear],
    owns = p.gear.includes(selectedGear),
    worn = h.gear === selectedGear
  let cur = stats(h.id),
    next = stats(h.id, { ...h, gear: selectedGear })
  return [
    'Equipment',
    line(cur.name, h.gear ? 'Wearing #' + h.gear : 'Vacant') +
      row(
        img(gearIcon(selectedGear), 70),
        '<div>' +
          sub(gearNames[x.type - 1]) +
          grade(x) +
          ' • #' +
          selectedGear +
          note('ATK ' + cur.atk + ' → ' + next.atk) +
          '</div>',
      ) +
      row(
        btn(
          worn ? '✓ Equipped' : owns ? 'Equip' : 'Locked',
          () => {
            if (!equip(selection, selectedGear)) return denied(worn ? 'Already equipped' : 'Not owned')
            refresh()
            sfx('fit')
          },
          worn ? 'blue' : owns ? 'green' : 'muted',
        ),
        btn(
          'Remove',
          () => {
            if (!h.gear) return denied('Vacant')
            p.gear.push(h.gear)
            h.gear = 0
            save()
            refresh()
          },
          h.gear ? 'blue' : 'muted',
        ),
      ) +
      row(btn('Upgrade', 'gearUpgrade', 'purple'), btn('Salvage', 'salvage', 'red')) +
      grid(
        4,
        join(values(raw.equip), (t) => {
          let id = t._id_
          return tile(
            gearIcon(id),
            '#' + id + ' · G' + t.quality,
            () => {
              selectedGear = id
              refresh()
              over.lastElementChild.querySelector('.body').scrollTop = 0
            },
            'quality' +
              t.quality +
              (id == h.gear ? ' worn' : p.gear.includes(id) ? '' : ' sealed') +
              (id == selectedGear ? ' picked' : ''),
            43,
          )
        }),
      ),
  ]
}
function gearUpgrade() {
  let x = raw.equip[selectedGear],
    next = values(raw.equip).find((o) => o.type == x.type && o.quality == x.quality + 1)
  return [
    'Upgrade preview',
    img(gearIcon(selectedGear), 86) +
      sub(gearNames[x.type - 1]) +
      line(grade(x), next ? 'Compare ' + grade(next) : 'Top grade') +
      line('ATK +' + x.quality, next ? 'ATK +' + next.quality : '') +
      note('Upgrade cost and recipe unknown. No items will be spent.') +
      btn('Return', back, 'blue'),
  ]
}
function relicPanel() {
  return [
    'Challenge relics',
    note('Source • Random challenges') +
      note('Collection preview • Drops unconfirmed') +
      img('g34', 72) +
      sub('Relic records') +
      join(
        range(31),
        (i) =>
          '<div class="relic">' +
          img('g' + i, 57) +
          '<div>' +
          gearNames[i - 1] +
          row(
            ...values(raw.equip)
              .filter((x) => x.type == i)
              .sort((a, b) => a.quality - b.quality)
              .map((x) =>
                key(
                  'G' + x.quality,
                  go('item', [
                    'g' + i,
                    gearNames[i - 1] +
                      ' #' +
                      x._id_ +
                      ' • ' +
                      grade(x) +
                      ' • ' +
                      (D.txt.text[5000 + x._id_] || 'Effect unknown').replaceAll('Statue', 'shrine'),
                  ]),
                  'quality' + x.quality,
                ),
              ),
          ) +
          '</div></div>',
      ),
  ]
}
