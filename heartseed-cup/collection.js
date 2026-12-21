// M71–83. Collection and hero each own a tab selection. Only inspection,
// training and actions such as socketing go on the modal stack.
let shelf = 'Heroes',
  detail = 'Stats'
const roleIcons = {
  Mage: 's1',
  Support: 's16',
  Guardian: 'p14',
  Fighter: 'p9',
  Marksman: 's13',
  Assassin: 'g13',
}
const clans = {
  Human: ['s12', '#e99350'],
  Elf: ['s2', '#78b75a'],
  Undead: ['s8', '#a479dd'],
  Demon: ['s9', '#db6182'],
  Grove: ['p12', '#48ad97'],
}
const owned = () => roster.filter((i) => p.heroes[i].open)
const hasJewel = (i) => p.inventory?.some((x) => x.owner === i)
const jewelText = (s) => gemsByStat[s.stat || 'heal'] + ' +' + s.value

function portraitCard(i, mini = false) {
  const h = p.heroes[i],
    a = stats(i),
    [clan, job] = a.tags.split(', ')
  const [crest, color] = clans[clan],
    goal = raw.hero_upgrade[h.lv + 1]?.upgrade_consumption
  const ready = canTrain(h)
  const sockets = join(range(9), (n) => '<i class="' + (h.stones[n - 1] ? 'set' : '') + '"></i>')
  const artwork =
    '<div class="crop">' +
    img('h' + i, 80) +
    '</div>' +
    '<div class="classMark">' +
    img(roleIcons[job], 18) +
    '</div>' +
    '<b class="rank ink">Lv.' +
    h.lv +
    '</b><div class="microGrid">' +
    sockets +
    '</div>'
  const footer = mini
    ? ''
    : meter(h.exp, goal || 1, goal ? h.exp + '/' + goal : 'MAX') +
      (ready ? '<span class="trainUp ink">↑</span>' : '') +
      '<strong class="ink">' +
      a.name +
      '</strong><div class="clan">' +
      img(crest, 16) +
      clan +
      '</div>'
  const marked = ready || h.points || hasJewel(i)
  return key(
    artwork + footer,
    () => (mini ? changeHero(i) : openHero(i)),
    'collectorCard ' + (mini && i === selection ? 'picked ' : '') + (marked ? 'dot' : ''),
    '--accent:' + color,
    a.name,
  )
}
function changeHero(i) {
  if (selection === i) return
  selection = i
  stack.at(-1).arg = i
  refresh()
  const strip = over.querySelector('.heroStrip'),
    picked = strip.querySelector('.picked')
  const left = picked.offsetLeft - strip.scrollLeft
  if (left < 2 || left > strip.clientWidth - 67)
    strip.scrollTo({ left: picked.offsetLeft - 125, behavior: 'smooth' })
  sfx('tab')
}
function changeBook(name, inner = false) {
  if (name === 'Rune' || name === 'Runes') {
    if (!p.full) return denied('Runes are locked')
  }
  if ((inner ? detail : shelf) === name) return
  if ($('toast').textContent) toast('')
  if (inner) detail = name
  else shelf = name
  sfx('tab')
  refresh()
}
function bookTabs(inner = false) {
  const items = inner ? ['Stats', 'Jewel', 'Talent', 'Rune'] : ['Heroes', 'Jewels', 'Runes', 'Relics']
  return (
    '<div class="' +
    (inner ? 'detailTabs' : 'categories champions') +
    '">' +
    join(items, (name) => {
      const locked = name.startsWith('Rune') && !p.full
      const active = name === (inner ? detail : shelf)
      const marked =
        inner &&
        ((name === 'Jewel' && hasJewel(selection)) || (name === 'Talent' && p.heroes[selection].points))
      return key(
        name + (locked ? img('p13', 17) : ''),
        () => changeBook(name, inner),
        'ink ' + (active ? 'active ' : '') + (locked ? 'locked ' : '') + (marked ? 'dot' : ''),
        '',
        name,
      )
    }) +
    '</div>'
  )
}
function openFusion() {
  fusion = []
  openPage('fusion')
}
function looseJewels(items) {
  return (
    '<div class="loose">' +
    join(items, (x) =>
      key(
        img(jewelArt(x), 32) + img('h' + x.owner, 17),
        () => {
          lastHeroStone = x
          openPage('attach')
        },
        'looseStone',
        '',
        '' + H(x.owner).name + ' ' + jewelText(x),
      ),
    ) +
    '</div>'
  )
}
function collectionLocks() {
  const closed = roster.filter((i) => !p.heroes[i].open)
  if (!closed.length) return ''
  // Contiguous hit cells include the gutters, especially the central seam.
  return (
    '<div class="reserveTitle ink">Locked champions · ' +
    closed.length +
    '</div><div class="reserves">' +
    join(closed, (i) =>
      key(
        '<span>' +
          img('h' + i, 72) +
          img('chain', 49) +
          '<strong class="ink">' +
          H(i).name +
          '</strong></span>',
        () => {
          sfx('error')
          openPage('lockedChampion', i)
        },
        'reserve',
        '',
        H(i).name + ' · Locked',
      ),
    ) +
    '</div>'
  )
}
function collectionScreen() {
  let body
  if (shelf === 'Heroes')
    body = '<div class="roster">' + join(owned(), (i) => portraitCard(i)) + '</div>' + collectionLocks()
  if (shelf === 'Jewels')
    body =
      '<div class="inventoryFrame">' +
      looseJewels(p.inventory || []) +
      '<div>' +
      btn('Fuse', openFusion, 'red', 128) +
      '</div></div>'
  if (shelf === 'Runes') body = runePanel(p.heroes[selection])[1]
  if (shelf === 'Relics') body = relicPanel()[1]
  return (
    '<div class="surface heroes">' +
    bookTabs() +
    '<div class="collectionPage ' +
    shelf +
    '" data-view="' +
    shelf +
    '">' +
    body +
    '</div></div>'
  )
}
function openHero(i) {
  detail = 'Stats'
  selection = i
  openPage('hero', i)
  const strip = over.lastElementChild.querySelector('.heroStrip')
  strip.scrollLeft = strip.querySelector('.picked').offsetLeft - 125
}
function gemGrid(h, edit = false) {
  return (
    '<div class="gemBoard">' +
    join(range(9), (j) => {
      const stone = h.stones[j - 1]
      return key(
        stone ? img(jewelArt(stone), 31) : img('s3', 21),
        () => {
          if (!edit) return changeBook('Jewel', true)
          if (!stone) return denied('Choose a jewel below')
          ;(p.inventory ??= []).push(...h.stones.splice(j - 1, 1))
          save()
          refresh()
          sfx('remove')
        },
        stone ? 'insetStone' : 'vacant',
        '',
        stone ? (edit ? 'Remove ' : '') + jewelText(stone) : 'Socket ' + j,
      )
    }) +
    '</div>'
  )
}
function heroJewels(h) {
  return (
    '<div class="stoneSetup"><div class="legend">Jewel</div><div class="paired">' +
    gemGrid(h, true) +
    '<div class="bonuses">' +
    join(h.stones, (s) => '<b>' + jewelText(s) + '</b>') +
    '</div></div>' +
    '<div class="legend">Inventory</div>' +
    looseJewels((p.inventory || []).filter((s) => s.owner === h.id)) +
    '</div>'
  )
}
const baseIcons = {
  hp: ['s15', 'HP'],
  atk: ['p9', 'ATK'],
  def: ['p14', 'DEF'],
  regen5: ['s16', 'HP Regen'],
}
const figure = (x) => +x.toFixed(1)
function statFace(a, h) {
  const [clan, job] = a.tags.split(', '),
    [icon, color] = clans[clan]
  const skills = [a.passive, ...branches(h.id).map((l) => l.base)]
  const goal = raw.hero_upgrade[h.lv + 1]?.upgrade_consumption
  return (
    '<div class="dossierTop"><div class="standee" style="--accent:' +
    color +
    '">' +
    '<div class="watermark">' +
    img('h' + h.id, 164) +
    '</div>' +
    '<b class="ink">Lv.' +
    h.lv +
    '</b>' +
    img('h' + h.id, 120) +
    '<div class="traits"><span>' +
    img(roleIcons[job], 18) +
    job +
    '</span><span>' +
    img(icon, 18) +
    clan +
    '</span></div></div>' +
    '<div class="coreStats">' +
    key('Base Stats <i>i</i>', go('attributes', h.id), 'statLink') +
    join(
      ['hp', 'atk', 'def'],
      (k) => '<div>' + img(baseIcons[k][0], 21) + baseIcons[k][1] + '<b>' + figure(a[k]) + '</b></div>',
    ) +
    'Starting Skill<div class="skillStrip">' +
    join(skills, (k) => key(img(skillIcon(k), 25), () => inspect(k), '', '', title(k))) +
    '</div>' +
    meter(h.exp, goal || 1, goal ? h.exp + ' / ' + goal : 'MAX') +
    btn(
      goal ? 'Upgrade' : 'MAX',
      goal ? 'levelPreview' : () => denied('Maximum level'),
      canTrain(h) ? 'green' : 'orange',
      146,
    ) +
    '</div></div><div class="loadout"><div class="legend">Equipped</div><div class="paired">' +
    gemGrid(h) +
    key(
      wheelArt(h),
      () => changeBook('Rune', true),
      'wheel ' + (h.gear ? 'filled' : ''),
      '',
      'Loadout',
    ) +
    '</div></div>'
  )
}
function heroPanel(a, h) {
  const body =
    detail === 'Jewel'
      ? heroJewels(h)
      : detail === 'Talent'
        ? talentPanel(false)[1]
        : detail === 'Rune'
          ? runePanel(h)[1]
          : statFace(a, h)
  return bare(
    '<div class="dossier"><div class="folio"><h2>' +
      a.name +
      '</h2>' +
      '<div data-view="' +
      detail +
      h.id +
      '" class="leaf ' +
      detail +
      '">' +
      body +
      '</div>' +
      bookTabs(true) +
      '</div>' +
      '<div class="heroStrip">' +
      join(owned(), (i) => portraitCard(i, true)) +
      '</div>' +
      key('×', back, 'returnBook ink', '', 'Close') +
      '</div>',
  )
}
// M78/79 show a fourth blue reward but do not identify its currency.
// Keep that observed well descriptive, without crediting spendable gems.
function trainingLoot(t, lv) {
  const items = [
    ['p2', t.talent_point, 'Talent points'],
    ['s16', t.reward_exp, 'Shrine EXP'],
    ['s14', 1, 'Profile EXP'],
    ['s3', lv <= 2 && selection === 5 ? 1 : '?', 'Blue shard • use unknown'],
  ]
  return (
    '<div class="trainingLoot"><div class="legend">Rewards gained</div>' +
    join(items, ([icon, n, label], j) =>
      key(
        img(icon, 33) +
          ([1, 2].includes(j) ? '<span class="ink">EXP</span>' : '') +
          '<b class="ink">' +
          n +
          '</b>',
        go('item', [icon, label + ' × ' + n]),
        'well reward' + j,
        '',
        label + ' × ' + n,
      ),
    ) +
    '</div>'
  )
}
function trainingPanel(h, success = false) {
  const lv = h.lv + Number(!success),
    t = raw.hero_upgrade[lv]
  if (!t) return ['Training', note('Maximum level')]
  const before = stats(h.id, { ...h, lv: lv - 1 }, p.xp - Number(success))
  const after = stats(h.id, { ...h, lv }, p.xp + Number(!success))
  const order = success ? ['hp', 'atk', 'def', 'regen5'] : ['hp', 'regen5', 'atk', 'def']
  const cost = t.upgrade_consumption
  const rows = join(order, (k, i) => {
    const [icon, label] = baseIcons[k],
      up = after[k] > before[k]
    return (
      '<div class="statGain" style="--n:' +
      i +
      '">' +
      img(icon, 19) +
      '<span>' +
      label +
      '</span><b>' +
      figure(before[k]) +
      '</b><span>▸</span><strong class="ink">' +
      figure(after[k]) +
      '</strong><i class="ink">' +
      (up ? '↑' : '') +
      '</i></div>'
    )
  })
  const costs =
    '<div class="fee"><span class="xpCost ink">EXP</span>' +
    shortfall(h.exp, h.exp < cost) +
    ' / ' +
    cost +
    img('p1', 19) +
    shortfall(p.gold, p.gold < cost * 20) +
    ' / ' +
    cost * 20 +
    '</div>'
  const train = () => {
    if (!upgrade(h.id)) return denied(h.exp < cost ? 'Not enough hero EXP' : 'Not enough gold')
    refresh()
    openPage('upgrade')
    sfx('upgrade')
  }
  const button = success
    ? key('Continue', back, 'succeed ink')
    : btn('Upgrade', train, canTrain(h) ? 'green' : 'muted', 134)
  return bare(
    '<div class="lesson ' +
      (success ? 'success' : '') +
      '"><h2>' +
      (success ? 'Upgraded!' : 'Hero Upgrade') +
      '</h2>' +
      img('h' + h.id, success ? 66 : 58) +
      (success ? '' : key('×', back, 'returnBook ink', '', 'Close')) +
      '<div class="stepUp ink">Lv ' +
      (lv - 1) +
      '　➜　Lv ' +
      lv +
      '</div>' +
      '<div class="gains">' +
      rows +
      '</div>' +
      trainingLoot(t, lv) +
      (success ? '' : costs) +
      button +
      '</div>',
  )
}

// The twelve positions follow raw.rune.type. Slot 12 sits at noon.
function wheelArt(h) {
  const core = img(h.gear ? gearIcon(h.gear) : 's5', h.gear ? 41 : 30)
  return (
    core +
    join(Object.values(h.runes || {}), (id) => {
      const stone = raw.rune[id],
        angle = stone.type * 30 - 15
      return img(
        baseIcons[runeStat(stone)][0],
        18,
        'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(' +
          angle +
          'deg) translateY(-39px) rotate(-' +
          angle +
          'deg)',
      )
    })
  )
}
function runeInventory(h) {
  const a = stats(h.id)
  const contents = join(values(raw.rune), (stone) => {
    const stat = runeStat(stone),
      equipped = h.runes?.[stone.type] === stone._id_
    const [icon, name] = baseIcons[stat]
    const label = name + ' +' + stone.value1
    return key(
      img(icon, 30) + '<b>' + label + '</b><small>Slot ' + stone.type + '</small>',
      () => {
        if (!switchRune(h, stone)) return denied('Runes are locked')
        refresh()
        sfx(equipped ? 'remove' : 'fit')
      },
      'tile runeItem ' + (equipped ? 'worn' : ''),
      '',
      (equipped ? 'Remove ' : 'Socket ') + label + ' • Slot ' + stone.type,
    )
  })
  const signs = join(values(raw.rune_suit), (suit) => {
    const sign = D.txt.text[suit.name.slice(6)]
    const effects = D.txt.text[suit.desTra.slice(6)]
    return key(
      '<b>' + sign + '</b><span>' + suit.suit.join(' · ') + '</span>',
      go('item', ['s5', sign + '<br>' + effects.replaceAll('\n', '<br>')]),
      'line',
    )
  })
  return (
    '<div class="runeSummary">' +
    key(wheelArt(h), 'equipment', 'wheel ' + (h.gear ? 'filled' : ''), '', 'Equipment') +
    '<div><h2>' +
    a.name +
    '</h2>' +
    join(
      ['hp', 'atk', 'def'],
      (k) => '<div>' + img(baseIcons[k][0], 17) + baseIcons[k][1] + ' ' + figure(a[k]) + '</div>',
    ) +
    btn('Equipment', 'equipment', 'blue', 127) +
    '</div></div>' +
    '<p>Full Power · Estimated bonuses</p><p>Tap to fit or remove a rune. Each slot holds one.</p>' +
    grid(4, contents) +
    sub('Suit thresholds') +
    '<div class="signs">' +
    signs +
    '</div>'
  )
}
