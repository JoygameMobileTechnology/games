// Pop performers and carnival souvenirs share a 64-unit stage.
const performers = (() => {
  const ink = '#35283e', white = '#fff9e7', gold = '#ffca40', amber = '#f38824',
    cherry = '#ff5060', mint = '#65e5c0', violet = '#ac87ff'
  // The smaller souvenir icons retain their lighter outlines.
  const line = (fill, stroke, width) =>
    stroke !== ink || fill === 'none' && width > 4 ? width : Math.min(2.15, width * .57)
  const path = (d, fill = 'none', stroke = ink, width = 2.6) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${line(fill, stroke, width)}"/>`
  const patch = (d, fill) => path(d, fill, 'none')
  const oval = (x, y, rx, ry, fill, stroke = ink, width = 2.6) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${line(fill, stroke, width)}"/>`
  const dot = (x, y, r, color = ink) => oval(x, y, r, r, color, 'none')
  const group = (transform, s) => `<g transform="${transform}">${s}</g>`
  const at = (x, y, s, scale = 1, deg = 0) => group(`translate(${x} ${y}) rotate(${deg}) scale(${scale})`, s)
  const glint = (d) => path(d, 'none', white, 1.85)
  const star = (x, y, r, color = gold) =>
    at(x, y, path('M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z', color, ink, 2), r / 10)
  const eyes = (x, y, dist = 11, color = white, r = 4.4) =>
    [-1, 1].map(k => oval(x + k * dist / 2, y, r * .57, r, color, 'none')).join('')
  const mask = (x, y, scale = 1) => at(x, y,
    path('M-14 0Q-14-10-3-8L10-9C18-9 18 8 10 8L-5 9Q-14 9-14 0Z', ink, ink, 1) + eyes(2, 0, 13), scale)
  const flame = (x, y, scale = 1) => at(x, y,
    path('M0 7Q-12 4-1-10Q0-6 5-3Q11 6 0 7', cherry) + dot(0, 3, 3.5, gold), scale)

  const teams = [
    { coat: '#507aff', shadow: '#3143ae', pale: '#bce8ff' },
    { coat: '#ff5149', shadow: '#b9284e', pale: '#ffcfab' },
  ]

  // Indexed by art slot, not by battle type. Roles without new ability
  // text use the shared description in the collection.
  const roles = [
    ['Knight', 'Şövalye'],
    ['Archer', 'Okçu', 'Shoots arrows from the back row.', 'Arka sıradan ok atar.'],
    ['Ram', 'Koç', 'Charges ahead and hits with its horns.', 'Öne atılıp boynuzlarıyla toslar.'],
    ['Bomb', 'Bomba'],
    ['Cannon', 'Top'],
    ['Ninja', 'Ninja'],
    ['Slime', 'Balçık', 'Merge three slimes, then two, for a bigger slime.', 'Önce üç, sonra iki balçığı birleştir.'],
    ['Ogre', 'Dev', 'Swings a heavy club in close combat.', 'Yakın dövüşte sopasıyla vurur.'],
    ['Toadstool', 'Mantar', 'Bursts on contact and leaves a toxic pool.', 'Temasta patlar ve zehirli bir göl bırakır.'],
    ['Queen Bee', 'Kraliçe Arı', 'Calls a swarm of bees.', 'Bir arı sürüsü çağırır.'],
    ['Mole', 'Köstebek', 'Digs under the enemy line.', 'Rakip sıranın altından tünel kazar.'],
    ['Musketeer', 'Silahşor'],
    ['Tortoise', 'Kaplumbağa'],
    ['Wizard', 'Büyücü'],
    ['Spearman', 'Mızrakçı'],
    ['Ghost', 'Hayalet', 'Possesses a weakened enemy.', 'Zayıf düşmüş bir rakibi ele geçirir.'],
    ['Sheriff', 'Şerif'],
    ['Vampire', 'Vampir', 'Heals for a quarter of the damage dealt.', 'Verdiği hasarın dörtte biri kadar iyileşir.'],
    ['Bandit', 'Haydut'],
    ['Witch', 'Cadı'],
    ['Dart Frog', 'Kurbağa', 'Poison darts deal damage over time.', 'Zehirli okları zamanla hasar verir.'],
    ['Goblin', 'Goblin', 'Throws a bomb from a distance.', 'Uzaktan bomba atar.'],
    ['Engineer', 'Mühendis'],
    ['Spider', 'Örümcek', 'Hatches a brood of spiderlings.', 'Yavru örümcekler çıkarır.'],
    ['Dragon', 'Ejderha'],
    ['Pirate', 'Korsan'],
  ]

  const base = baseArt
  const has = i => Number.isInteger(i) && i >= 0 && (i < 32 || (i >= 64 && i < 90) || (i >= 92 && i <= 119))
  const svg = (w, h, s, inline = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${inline ? '100%' : w}" height="${inline ? '100%' : h}" style="display:block" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${s}</svg>`
  // Each pose holds two rows per team. Upgraded sentries and worker
  // bees share the same drawings as their small counterparts.
  const columns = 14
  function frameIndex(id, rival) {
    return (id < 26 ? id : id < 28 ? 26 : 27) + (rival ? 28 : 0)
  }
  function load(pose) {
    const image = new Image()
    image.src = 'art/pop-' + pose + '.webp?v=cycles1'
    return image
  }
  const stand = load('stand'), blink = load('blink'), step = load('step'), strike = load('attack')
  function portrait(id, rival) {
    const i = frameIndex(id, rival)
    return `<svg width="64" height="64" viewBox="${i % columns} ${Math.floor(i / columns)} 1 1" overflow="hidden"><image href="${stand.getAttribute('src')}" width="${columns}" height="4"/></svg>`
  }
  const silver = star(13, 16, 11, '#effaff') + dot(13, 16, 2.5, '#7394db')
  const crown = at(15, 14, path('M-9 7L-12-6L-5-2L0-10L5-2L12-6L9 7Z', gold) +
    dot(0, 1, 3, cherry), .93, -18)
  // Wallet, prizes and navigation use the same ink and highlight as the cast.
  function souvenirs() {
    const blue = '#559fff', lavender = '#cdc2ff'
    const goods = Object.create(null)
    goods[32] = oval(32, 33, 27, 28, amber, ink, 3.5) + oval(32, 30, 26, 25, gold) +
      oval(32, 30, 19, 19, amber, 'none') + star(32, 30, 17, '#fff498') + glint('M12 23Q15 14 24 11')
    goods[33] = path('M4 24L18 9H47L60 24L32 57Z', mint, ink, 3.5) +
      patch('M7 25H57L32 54Z', '#198b94') + patch('M20 25L32 14L44 25L32 54Z', '#20d9bd') +
      patch('M20 23L32 11L44 23Z', '#b8ffef') + glint('M13 23L22 14')
    for (const i of [34,35]) {
      const color = i === 34 ? violet : '#c1d7f8'
      const outline = Array.from({length: 8}, (_, k) =>
        group(`rotate(${45*k} 32 32)`, path('M26 16L27 3H37L38 16Z', color, ink, 3.5))).join('')
      goods[i] = outline + oval(32,32,22,22,color,ink,3) +
        Array.from({length: 8},(_,k)=>group(`rotate(${45*k} 32 32)`,patch('M28 7H36V20H28Z',color))).join('') +
        oval(32,32,11,11,i === 34 ? gold : '#6872ad',ink,3) + glint('M18 26L23 20')
    }
    goods[36] = group('rotate(-23 32 32)', path('M4 15H60V26Q49 32 60 38V49H4V38Q15 32 4 26Z', gold, ink, 3.5) +
      path('M17 17V47M47 17V47','none',amber,3) + star(32,32,13,cherry))
    for (const i of [37,38]) {
      goods[i] = path('M32 57C26 52 4 39 4 23C4 7 21 2 32 15C44 2 60 7 60 23C60 39 38 53 32 57Z', i === 37 ? cherry : blue, ink, 4) +
        patch('M9 30Q29 53 56 28Q53 40 32 54Q14 42 9 30', i === 37 ? '#cd385d' : '#4053ce') +
        glint('M12 23Q13 15 21 15')
    }
    goods[39] = path('M11 49L5 14L21 26L32 6L43 26L59 14L53 49Z', gold, ink, 3.5) +
      path('M11 44H53V54H11Z',amber) + star(32,34,12,cherry) +
      [[6,14],[32,7],[58,14]].map(([x,y]) => oval(x,y,4,4,'#fff697')).join('')
    for (const [j, [lid, base, band]] of [
      ['#ed9363','#a9584b','#ffd291'], ['#c8edff','#658bc6','#fff7db'],
      ['#ff7164','#ad375c',gold], [violet,'#6641ab',gold],
    ].entries()) {
      goods[40+j] = path('M7 31H57V51Q57 56 52 56H12Q7 56 7 51Z',base,ink,3.4) +
        path('M5 32V25Q5 10 19 10H45Q59 10 59 25V32Z',lid,ink,3.4) +
        path('M12 32L13 13Q16 10 20 10V55H12ZM52 32L51 13Q48 10 44 10V55H52Z',band,ink,2) +
        path('M5 29H59V35H5Z',band) + path('M24 29H40V41L32 46L24 41Z',band) +
        dot(32,36,3) + glint('M25 16H38') + (j >= 2 ? star(51,13, j === 3 ? 10 : 7,white) : '')
    }
    goods[44] = path('M10 23H54V54H10Z',amber,ink,3.5) + path('M15 31H49V49H15Z',ink) +
      path('M6 49H58V57H6Z',gold) +
      [0,1,2,3,4].map(j => path(`M${4+j*11.2} 24L${13+j*7.6} 9h7.6L${4+(j+1)*11.2} 24v3q-5.6 10-11.2 0Z`,j%2 ? white : cherry)).join('') +
      star(32,41,8)
    goods[45] = group('rotate(-16 22 32)',path('M7 11H39V54H7Z',cherry,ink,3.5)) +
      group('rotate(12 38 32)',path('M21 9H54V55H21Z',blue,ink,3.5) + star(38,31,15))
    const blade = path('M27 46V12L32 3L38 12V46Z',white,ink,3) + patch('M32 9L36 13V40H32Z','#a2c8ef') +
      path('M20 40H44V46H36V58H28V46H20Z',gold)
    goods[46] = group('rotate(-45 32 32)',blade) + group('rotate(45 32 32)',blade)
    goods[47] = path('M17 15H4Q4 36 25 35M47 15H60Q60 36 39 35',gold,ink,3.5) +
      path('M14 8H50Q51 35 36 41V49H44L48 57H16L20 49H28V41Q13 35 14 8Z',gold,ink,3.5) +
      star(32,24,11,white) + path('M20 49H44')
    goods.club = path('M7 10Q32 18 57 10L54 37Q52 48 32 58Q12 48 10 37Z', gold, ink, 3.5) +
      path('M14 18Q32 23 50 18L47 37Q42 46 32 51Q22 46 17 37Z',cherry) + star(32,33,13,white)
    // Cues keep their original indices. The Club crest is a separate symbol.
    // Marching Band is shared across styles, independent of the fourth fighter.
    goods[48] = path('M10 21H54V50Q32 62 10 50Z', violet, ink, 3.5) +
      path('M10 28L20 50L32 30L44 50L54 28', 'none', white, 3) +
      path('M10 45Q32 55 54 45V51Q32 63 10 51Z', gold) +
      path('M10 21H54V27C54 37 10 37 10 27Z', gold) +
      oval(32, 21, 22, 8, white) + path('M13 8L26 21M51 8L39 19', 'none', ink, 4) +
      oval(13, 8, 5, 5, blue) + oval(51, 8, 5, 5, blue)
    goods[49] = [-30,0,30].map(a=>group(`rotate(${a} 32 55)`,
      path('M32 56L24 19L32 5L40 19Z', a ? cherry : blue) + path('M25 25H39', 'none', gold, 4))).join('')
    goods[50] = path('M23 44Q23 38 15 31C-5-1 67-9 50 30L41 44Z', '#95dcff') +
      path('M23 44H41V55L33 60L23 55Z',gold) + path('M34 8L21 27H31L28 40L43 19H34Z',gold)
    goods[51] = path('M21 6H43L39 21C62 36 61 57 34 57H29C5 57 2 36 25 21Z',cherry) +
      path('M20 13H44V21H20Z',gold) + flame(32,41,1.4) + glint('M16 39L20 33')
    goods[52] = path('M10 34L56 4L47 23L59 17L33 53Z',cherry) + star(24,39,21,gold)
    goods[53] = [-20,0,20].map((x,j)=>at(x,0,path('M37 6Q16 15 32 29Q45 43 26 55','none',ink,10) +
      path('M37 6Q16 15 32 29Q45 43 26 55','none',[cherry,gold,blue][j],5))).join('')
    goods[54] = path('M25 21H40V54H25Z',gold) + oval(32,50,20,7,amber) +
      path('M6 28C6-3 58-3 58 28Q35 44 6 28Z',cherry) + star(32,21,11,white)
    goods[55] = path('M12 54L20 24H43L52 54H44L38 34H26L20 54Z',amber) +
      path('M6 24L32 5L58 24V29H6Z',cherry) + star(32,17,8)
    goods[56] = path('M9 11L52 5M14 11L20 36M48 7L46 34M32 8V24') +
      oval(32,32,13,13,gold) + mask(33,32,.65) + path('M16 33L31 50L48 34M23 57L31 49L40 57','none',ink,5)
    const doll = color => path('M19 26C14 3 49 1 45 26Q65 57 32 57Q1 57 19 26Z',color) +
      oval(32,23,10,10,white) + eyes(33,23,8,ink,3.2) + star(32,43,8)
    goods[57] = at(-8,-2,doll(cherry)) + at(24,17,doll(blue),.72)
    goods[58] = goods.club
    goods[59] = path('M5 49C5 1 59 1 59 49Z',mint) + path('M20 49L14 25L31 15L49 25L44 49Z', '#26ab8e') +
      path('M5 47H59V54H5Z',gold)
    goods[60] = group('rotate(32 32 32)',path('M27 22H37V57H27Z',amber) +
      oval(22,20,12,13,gold) + oval(42,20,12,13,gold) + dot(21,20,5) + dot(43,20,5) +
      path('M23 34H41V41H23Z',gold))
    goods[61] = path('M32 58Q-2 40 7 8L25 24L32 12L39 24L57 8Q65 40 32 58Z',mint) + star(32,35,15)
    goods[62] = oval(29,50,26,7,'#6651b6') + group('rotate(30 32 32)',
      path('M21 17Q3 38 18 44H45Q62 38 43 17Z',violet) + path('M19 11H45V22H19Z',gold) + mask(33,33,.74))
    goods[63] = path('M4 38L14 29L6 13L24 17L33 4L40 18L59 11L50 29L60 42L42 44L33 60L24 44Z',cherry) +
      star(32,31,17,gold)
    goods.eye = path('M4 32Q31-5 60 32Q32 69 4 32Z',white,ink,4) +
      oval(32,32,13,14,blue) + dot(32,32,8) + dot(36,28,3,white)
    goods.settings = goods[35].replaceAll('#c1d7f8',gold).replace('#6872ad',ink)

    const pouch = path('M20 20L14 6L28 9L38 4L47 7L40 20C68 56 47 58 28 58C9 58-4 51 20 20Z', '#dd8053') +
      path('M18 17L42 16V22L18 23Z', gold) + glint('M14 40Q15 34 21 29')
    const barrel = path('M9 20H55Q62 38 55 55Q32 62 9 55Q2 38 9 20Z', '#c27549') +
      path('M23 25Q18 42 24 57M41 25Q46 42 40 57', 'none', '#8b4840', 3) +
      path('M6 19H58V27H6ZM7 48Q32 54 57 48V55Q32 62 7 55Z', gold)
    const openTin = path('M11 35L6 8Q32 2 51 7L56 35Z', '#9e5552') +
      path('M5 28H59L55 56H9Z', '#ca784f') + path('M4 28H60V35H4ZM26 32H38V44H26Z',gold) + dot(32,38,3)
    for (const [key, type] of [['coin',32], ['gem',33], ['cog',35]]) {
      const piece = (x, y, size, turn = 0) => at(x, y, group('translate(-32 -32)', goods[type]), size / 64, turn)
      const heap = piece(18,23,26,-14) + piece(33,16,30,8) + piece(46,23,26,12)
      goods[key + 0] = piece(22,37,39,-8) + piece(42,40,34,14)
      goods[key + 1] = pouch + piece(34,39,26) + piece(50,49,23,12)
      goods[key + 2] = heap + barrel + piece(32,37,25)
      goods[key + 3] = openTin + at(4,5,heap,.86) + piece(46,45,30,12)
      goods[key + 4] = heap + piece(18,40,31,-18) + piece(46,40,31,18) +
        piece(32,45,38) + star(52,14,10,white) + star(10,11,6,white)
    }
    return goods
  }
  const goods = souvenirs()

  // Each row is [centre Y, ...centres X] on the ticket. Draw the front
  // row last, keeping faces and feet clear even on the eight-toy pick.
  const lineups = {
    1: [74, [38, 52]],
    2: [54, [34, 28], [43, 76]],
    3: [41, [21, 25, 79], [56, 52]],
    4: [40, [21, 29, 70], [55, 34, 75]],
    5: [34, [22, 35, 69], [55, 19, 52, 85]],
    6: [34, [22, 18, 51, 84], [53, 20, 53, 86]],
    7: [26, [14, 37, 67], [39, 22, 52, 82], [64, 37, 67]],
    8: [26, [14, 22, 52, 82], [39, 37, 67], [64, 22, 52, 82]],
  }
  function lineup(toy, count, medal) {
    const [size, ...rows] = lineups[count] || lineups[1]
    const figure = group('translate(-32 -32)', toy)
    const shadow = oval(0, 26, 21, 6, '#6a392e40', 'none')
    const cast = rows.map(([y, ...xs]) => xs.map(x =>
      at(x, y, shadow + figure, size / 64, (x - 52) * .1)
    ).join('')).join('')
    return svg(104, 78, cast + at(0, 0, medal, .82), true)
  }
  function icon(i, w, rival = false, count = 0) {
    const wrap = s => `<i class="art" style="--size:${w}px;background:none">${svg(64, 64, s, true)}</i>`
    if (goods[i]) return wrap(goods[i])
    const id = base(i)
    const medal = i >= 92 && i < 118 ? crown : (i >= 28 && i < 92 ? silver : '')
    const art = portrait(id, rival)
    if (count) return `<i class="art lineup">${lineup(art, count, medal)}</i>`
    return wrap(art + medal)
  }

  // Only the shared prize icons and upgrade badges are vector art.
  const badges = new Image()
  const props = Array.from({ length: 32 }, (_, j) => at(j * 32, 64, goods[j + 32], .5)).join('')
  badges.src = 'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(svg(2048, 192, at(0, 0, silver + at(64, 0, crown) + props, 2)))
  const ready = Promise.all([stand, blink, step, strike, badges].map(image => image.decode()))

  function frame(c, image, id, rival, x, y, w, h, pose = 0) {
    const i = frameIndex(id, rival), cell = image.naturalWidth / columns
    const row = pose * 4 + Math.floor(i / columns)
    c.drawImage(image, i % columns * cell, row * cell, cell, cell, x, y, w, h)
  }
  function still(c, i, x, y, w, h, side) {
    if (goods[i])
      return c.drawImage(badges, (i - 32) * 64, 128, 64, 64, x - w/2, y - h/2, w, h)
    frame(c, stand, base(i), side === 1, x - w/2, y - h/2, w, h)
  }
  // The passing foot comes down between the two airborne strides.
  const run = [0, 1, 2, 1]
  function draw(c, u, stride, wind, attack, t, walking = u.moving) {
    const id = base(u.art)
    const bee = id === 9 || id >= 28
    const machine = id === 4 || id === 26 || id === 27
    const flying = bee || id === 15
    let lift = flying ? -3 + 2 * Math.sin(t * 6 + u.uid) : 0
    if (wind > 0 || attack > .18) {
      // Exploders leave the field on contact, so show the leap before that tick.
      const burst = u.b.unitBehaviour?.selfDestruct && wind >= .76
      const hit = burst || (wind <= 0 && attack > .18)
      if (burst) lift -= 4
      // The extra 8 units on each side leave room for extended weapons.
      frame(c, strike, id, u.side, -8, lift - 8, 80, 80, hit ? 1 : 0)
    } else if (walking) {
      const phase = Math.floor(stride * 2 / Math.PI) & 3
      if (!flying && !machine)
        lift -= (id === 6 ? 5 : 2.8) * Math.cos(stride - Math.PI / 4) ** 2
      frame(c, step, id, u.side, 0, lift, 64, 64, run[phase])
    } else {
      const rest = (t + u.uid * .73) % (2.3 + (u.uid % 5) * .17)
      const flap = bee && Math.sin(t * 32 + u.uid) > 0
      const idle = rest < .14 ? blink : flap ? step : stand
      frame(c, idle, id, u.side, 0, lift, 64, 64)
      if (id === 3) popFx.sparkle(c, 20, 10, 5 + 2 * Math.sin(t * 19 + u.uid))
      if ((id === 0 || machine) && rest > .45 && rest < .71)
        popFx.sparkle(c, id === 4 ? 45 : 52, id === 4 ? 12 : 21, 7 * Math.sin((rest - .45) * Math.PI / .26))
    }
    if (u.tier > 0)
      c.drawImage(badges, (u.tier - 1) * 128, 0, 128, 128, 0, lift, 64, 64)
  }
  return {base, has, hasIcon: i => has(i) || !!goods[i], roles, teams, icon, ready, still, draw}
})()
