// Cut-paper toys. All pivots and artwork share a 64-unit stage. Keep the
// silhouette and eyes legible at 19px, even when the toy has no portrait halo.
const performers = (() => {
  const ink = '#35283e', white = '#fff9e7', gold = '#ffca40', amber = '#f38824',
    cherry = '#ff5060', mint = '#65e5c0', violet = '#ac87ff'
  // Keep axle lines, springs and highlights structural, but lighten the ink
  // around filled shapes. Small battle sprites retain a readable perimeter.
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
  const boot = (x, color) => at(x, 54,
    path('M-6 -12L4 -12 5 -4Q12 -3 10 4Q9 7 -5 6Q-10 6 -8 1Z', color) +
    path('M-8 4Q1 6 10 3L10 5Q7 8 -7 6Z', ink, ink, 1) +
    path('M-8 -8Q-2 -6 5 -8L6 -4Q-1 -2 -8 -4Z', color))
  const flame = (x, y, scale = 1) => at(x, y,
    path('M0 7Q-12 4-1-10Q0-6 5-3Q11 6 0 7', cherry) + dot(0, 3, 3.5, gold), scale)

  function parts(id, red) {
    const coat = red ? '#ff6058' : '#46b7ff', shade = red ? '#cd3650' : '#4261df',
      light = red ? '#ffb396' : '#92efff', trim = red ? mint : cherry
    const shoe = boot(21, shade), toe = boot(42, coat)
    const head = oval(32, 32, 19, 18, coat) +
      patch('M15 31Q23 47 48 39Q43 50 28 48Q16 46 15 31', shade) + mask(36, 34, .86)
    const tunic = path('M19 34L43 34L49 53Q34 58 13 53L18 44Z', shade) +
      path('M16 45Q31 51 46 44L47 48Q35 54 15 49Z', coat)
    const scarf = path('M22 40Q10 33 3 36L9 42L4 47Q14 50 24 45Z', trim) +
      path('M17 42Q32 47 46 41L45 48Q33 54 18 48Z', trim)
    const brim = path('M10 24Q29 29 56 20L57 26Q30 36 10 29Z', gold)
    const hat = path('M15 26L12 6Q28 2 44 4L47 25Z', shade) +
      path('M14 19Q26 23 46 16L47 24 15 27Z',coat) + brim
    const glove = (x, y) => at(x,y,
      path('M-6 1Q-8 -4 -3 -6Q2 -8 5 -4Q9 0 5 5Q2 7 -3 6L-6 3Z',white) +
      path('M-6 2Q-2 1 -3 -2', 'none',ink,1.6))
    // Draw the sleeve in the same local space as the grip. Keep its root
    // inside the coat through both wind-up and extension.
    const arm = (x,y,ax=30,ay=46) => {
      const bend = (x+ax)/2
      const seam = `M${ax} ${ay}Q${bend} ${Math.max(y,ay)+5} ${x} ${y}`
      return path(seam,'none',ink,9) + path(seam,'none',coat,5.8)
    }
    let body, hand = '', back = shoe, front = toe
    switch (id) {
      case 0: // Brass Beetle
        body = path('M16 29Q1 21 4 42Q5 52 19 52Z', shade) +
          path('M11 36C8 4 49 3 54 28Q61 54 34 55Q12 55 11 36Z', coat) +
          patch('M13 32Q23 53 54 39Q50 55 29 53Q15 51 13 32', shade) +
          path('M22 14Q17 4 8 7Q15 9 12 16Q15 21 22 19Z', trim) +
          path('M33 23Q43 16 40 3Q55 12 46 25Z', gold) +
          path('M20 29Q36 20 55 24L57 30L21 36Z', gold) + mask(39, 36, 1.02) +
          glint('M21 22Q23 18 28 17')
        hand = path('M6 36L19 31L31 37Q30 52 18 58Q6 53 6 36Z', gold) +
          patch('M10 39L19 35L27 39Q26 49 18 54Q11 49 10 39', amber) + star(18.5, 43, 7, white)
        break
      case 1: // Confetti Gun. Wheels share the carriage axle, not the recoiling barrel.
        back = oval(42,49,11,11,ink) + oval(42,49,8,8,shade)
        body = path('M8 37Q10 31 23 29L35 32 49 43 46 50H7Z',shade) +
          path('M6 40L45 39Q53 41 49 46L6 48Z',gold) +
          path('M15 39L16 28Q24 21 32 27L38 40Z',coat)
        hand = path('M12 25Q3 20 11 11','none',ink,3.5) + star(12,10,6,trim) +
          path('M17 17Q4 18 6 30Q6 39 18 40L47 41 47 15Z', coat) +
          patch('M7 31Q20 37 45 32V40L17 39Q9 39 7 31Z', shade) +
          path('M15 17Q9 26 14 39L9 37Q2 25 10 19Z',gold) +
          path('M35 16Q29 27 34 40L38 40Q33 28 39 16Z',shade) +
          eyes(23,27,9,ink,4.3) + glint('M18 21L26 20') +
          path('M44 13L53 12V44L43 43Q36 29 44 13Z',gold) +
          oval(53,28,8,16,amber) + oval(54,28,5.7,12,ink,'none') +
          patch('M51 34Q56 40 59 30Q57 42 51 36Z',shade) + glint('M44 19L43 23')
        front = oval(20,47,14,14,shade) + oval(20,47,11,11,gold) +
          oval(20,47,8,8,amber,'none') + star(20,47,8,white) + dot(20,47,2.3,ink)
        break
      case 2: // Spring Ace. A continuous helix under a padded aviator jacket.
        back = boot(22,shade)
        front = boot(41,coat)
        body = path('M21 35L39 35Q46 36 41 40L23 44Q18 45 23 47L40 50Q44 53 39 54H27','none',ink,7) +
          path('M21 35L39 35Q46 36 41 40L23 44Q18 45 23 47L40 50Q44 53 39 54H27','none',gold,3.5) +
          path('M24 32Q10 25 2 29L8 35 3 39Q14 43 24 36Z',trim) +
          path('M15 30Q7 13 23 8Q37 1 47 13Q55 19 48 32L38 38H23Z',coat) +
          path('M17 26Q20 16 31 19Q47 13 49 23Q52 37 34 37Q16 37 17 26Z',white) +
          eyes(35,26,12,ink,3.7) + path('M32 31Q36 34 39 30','none',ink,2) +
          path('M13 20L21 12 43 7 47 14 16 25Z',shade) +
          [25,41].map((x,j)=>oval(x,14-j*3,8.6,7.7,gold) +
            oval(x,14-j*3,5.6,5,shade,'none') + glint(`M${x-3} ${14-j*3}l3 -3`)).join('') +
          path('M18 33Q32 39 43 33L43 39Q29 44 18 37Z',trim) +
          path('M20 35Q10 35 10 43L17 47 25 39Z',shade) +
          path('M7 40Q2 37 3 32Q4 28 9 28Q14 27 15 34L18 34Q20 39 14 42Z',trim) +
          path('M8 40L16 37 18 42 11 45Z',gold)
        hand = arm(49,41,37,39) +
          path('M44 38Q38 31 43 29L46 30Q47 21 56 23Q65 26 59 36L52 42Z',trim) +
          path('M46 30Q47 32 51 32','none',ink,2) +
          path('M43 36L54 39 51 45 41 42Z', gold)
        break
      case 3: // Pop Drum
        body = path('M17 27L8 11M44 26L54 9', 'none', ink, 4) +
          oval(8, 10, 5, 5, gold) + oval(54, 9, 5, 5, gold) +
          path('M8 22H55V46C55 60 8 60 8 46Z', coat) +
          patch('M10 24H21L22 54Q9 52 10 45Z', shade) +
          path('M10 28L17 45L24 31M46 32L51 46L55 28', 'none', white, 3) +
          path('M7 42Q33 51 56 42V50Q32 61 7 50Z', gold) + mask(35, 38, .75)
        hand = oval(31.5, 23, 25, 9, gold) + oval(32, 22, 20, 5, white, ink, 1.8) +
          star(32, 22, 6, trim)
        break
      case 4: // Bell Mortar. The bell, lip and nested bore share one axis.
        back = path('M5 51L13 45 36 44 49 43Q63 46 58 54Q55 61 22 59L6 57Z',amber)
        front = path('M19 49Q35 52 38 35L56 36Q65 54 46 56H13Z',gold) +
          path('M41 38L39 28M53 37L56 26','none',ink,4) +
          dot(39,28,3.3) + dot(56,26,3.3) +
          path('M36 42C33 31 55 28 59 38Q63 51 46 51Q36 50 36 42Z',gold) +
          eyes(50,41,8,ink,3.3)
        body = oval(21,39,17,16,coat) +
          path('M36 43C33 56 10 57 9 42Q8 29 22 29Q34 29 31 42Q27 50 19 46Q14 43 17 38Q21 34 24 40','none',shade,4) +
          path('M9 31Q16 21 31 26L32 31Q19 27 12 35Z',amber)
        hand = at(22,30,path('M-11 0Q-6 -7 -11 -17L-13 -23H13L11 -17Q6 -7 11 0Z',coat) +
          patch('M-10 -19Q-4 -12 -6 -3L-10 0H8L6 -4Q-3 -5 -4 -18Z',shade) +
          path('M-14 -23H14V-17Q0 -11 -14 -17Z',amber) +
          oval(0,-23,14,6,gold) + oval(0,-23,10,3.8,ink,'none') +
          path('M-10 -5Q0 -1 10 -5L13 0Q0 6 -13 0Z',gold) + glint('M5 -12L5 -9'),.94,25)
        break
      case 5: // Pin Dancer
        body = path('M24 37L5 48Q18 60 52 48L41 37Z', trim) +
          head + path('M14 26L5 19L10 9Q25-2 40 14Q23 9 14 26Z', trim) +
          path('M12 24L45 17L50 22L12 31Z', gold) + dot(39, 42, 2, cherry)
        hand = arm(43,46) + path('M42 45L54 13Q59 7 59 15L56 33 49 48Z', white) +
          path('M39 40L54 48', 'none', ink, 5) + glove(44, 48)
        break
      case 6: // Wax Twins
        back = front = ''
        for (const [x, y] of [[18, 28], [44, 35]]) {
          const wax = at(x, y, path('M-12 0Q-14-7 0-7Q13-7 12 1L13 23Q13 31-12 25Z', coat) +
            mask(2, 13, .68) + path('M-12-3Q1-10 12-4V3L5 1Q0 12-4 3L-12 6Z', white) + flame(0,-14))
          if (x === 18) body = wax
          else hand = wax
        }
        break
      case 7: // Stilt Jack
        back = path('M21 36L13 60', 'none', ink, 8) + path('M21 36L13 60', 'none', gold, 3) + oval(13,59,5,3,shade)
        front = path('M39 40L49 60', 'none', ink, 8) + path('M39 40L49 60', 'none', gold, 3) + oval(49,59,5,3,shade)
        body = at(5, -2, head, .85) + path('M17 23Q1 2 15 9L31 16Q37 3 55 8L43 22Z', shade) +
          oval(9, 12, 5, 5, gold) + oval(54, 9, 5, 5, gold) + oval(38, 32, 5, 5, trim)
        hand = arm(52,34,43,36) + glove(52, 32)
        break
      case 8: // Ink Flask
        back = front = ''
        body = path('M23 22V8H42V23C67 41 55 58 41 58H15Q1 58 7 52L14 46Q6 34 23 22Z', light) +
          patch('M17 31Q29 39 47 30C59 46 50 56 39 56H10L17 46Q12 38 17 31', shade) +
          mask(36, 43) + glint('M21 29L26 24')
        hand = path('M20 4H44V14H20Z', amber) + path('M18 14H46V21H18Z', coat)
        break
      case 9: // Hive Float
        back = front = ''
        body = path('M13 18L4 9L6 33L15 29Z', trim) +
          oval(32, 25, 25, 19, coat) +
          path('M26 7Q11 23 24 42L32 44Q22 25 34 6Z', gold) + mask(45, 26, .8) +
          path('M21 42L26 55M45 41L40 56', 'none', ink, 3)
        hand = path('M20 48H46L42 60H24Z', shade) + path('M18 46H48L46 50H20Z',gold) + star(33, 53, 6)
        break
      case 10: // Trapdoor Tom
        body = path('M9 41L3 17L25 9L44 33Z', shade) + head + path('M9 31Q9 8 33 8Q50 9 53 23Z', gold) +
          path('M7 41H53L50 55H11Z', coat)
        hand = path('M39 31L60 39L38 52Q31 43 39 31Z', white) +
          path('M43 34L46 45M51 37L52 42', 'none', ink, 2)
        break
      case 11: // Long Lens
        body = tunic + head + scarf +
          path('M9 30Q14 12 31 17Q22 1 8 8L12 12Q0 18 9 30', trim)
        hand = arm(28,39,24,45) + path('M15 25L54 13L57 33L18 39Z', gold) + oval(53, 23, 8, 13, shade) +
          oval(55, 22, 4, 8, light, 'none') + path('M28 21L31 36 37 35 34 19Z',amber) + path('M16 25L21 23 24 38 18 39Z',amber) + glove(27, 39)
        break
      case 12: // Shell Waltzer
        body = path('M13 27L6 16L21 17L26 5L35 15L49 10L48 24Z', gold) +
          oval(28, 35, 24, 20, coat) + path('M7 39Q21 30 22 17L31 17Q33 42 12 48Z', shade)
        hand = oval(45, 39, 15, 14, gold) + mask(47, 39, .77)
        break
      case 13: // Spark Wand
        body = tunic + head + path('M8 30L22 12L7 5Q34 0 45 21Z', shade) + brim + star(28, 17, 6)
        hand = arm(46,44) + path('M44 52L53 18', 'none', ink, 5) + star(53, 16, 10) + glove(46, 44)
        break
      case 14: // Pike Mime
        body = tunic + oval(30, 29, 18, 17, white) + eyes(33, 31, 12, ink) +
          oval(28, 17, 20, 8, coat) + oval(24, 8, 5, 4, trim) + scarf
        hand = path('M11 56L55 24', 'none', ink, 5) + path('M39 27L61 16L53 37Z', gold) + glove(35, 39)
        break
      case 15: // Clasp Clown
        body = tunic + head + path('M15 25Q-2 9 17 10Q29-2 37 10Q51 5 50 23Z', trim) +
          oval(40, 36, 7, 6, cherry)
        hand = arm(11,41,23,45) + arm(52,41,40,46) + [6, 56].map((x, j) => at(x + (j ? -4 : 5), 41,
          path('M0-13Q16-8 6 5L4 11H-6Q-17-4-6-11L-3-1Z', gold), .89)).join('')
        break
      case 16: // Six Clicks
        body = tunic + head + path('M17 25L10 5L28 11L43 6L47 24Z', shade) + brim + star(31, 19, 6)
        hand = arm(35,47,23,45) + path('M33 39H58V46H48L42 56 34 53Z', gold) +
          oval(44,43,7,7,shade) + oval(58,42,3.5,6,gold) + oval(59,42,1.6,4,ink,'none') +
          dot(44,43,2,white) + glove(33,49)
        break
      case 17: // Velvet Maw
        back = front = ''
        body = path('M23 40L3 36Q4 53 25 53L15 60H46Q47 50 35 39Z', shade) +
          path('M58 19Q46 3 24 11C-2 19 3 52 36 52Q54 52 60 40L50 29Z', ink) +
          path('M10 26L5 8L27 12Q48 1 58 19L16 31Z', coat) + eyes(32, 16, 11, ink, 3) +
          path('M24 28L32 36L36 25L46 31L50 22Z', white, ink, 1.5)
        hand = path('M24 43L33 35L39 44L49 33L58 43Z', white, ink, 1.6) +
          path('M12 39L60 41Q39 65 12 39Z', coat)
        break
      case 18: // Mirror Spy
        body = path('M26 27L4 55L37 51Z', shade) + tunic + head + hat + scarf
        hand = arm(46,46) + path('M49 35L43 53', 'none', ink, 5) + oval(51, 28, 10, 13, gold) +
          oval(51, 28, 7, 10, light, 'none') + glint('M48 30L54 23') + glove(46, 46)
        break
      case 19: // Smoke Baron
        body = path('M29 11C26-5 6 4 11 14C-2 17 3 29 15 28Z', violet) +
          tunic + head + hat + star(31, 19, 6)
        hand = path('M38 39Q31 33 23 40Q16 45 11 39Q15 57 37 45Q54 56 60 38Q53 43 49 39Q43 34 38 39', white)
        break
      case 20: // Pipe Organ
        body = [0,1,2].map(j => at(11 + 14*j, 18 - j*6,
          path('M0 32V0H12V32Z', gold) + oval(6, 0, 7, 3, ink))).join('') +
          path('M6 26Q33 20 57 26V53Q34 59 6 53Z', coat) + mask(33, 34, .88)
        hand = path('M9 43H55L57 54H7Z', gold) + path('M12 44H51V53H12Z', white) + path('M20 45V50M28 45V50M36 45V50M44 45V50')
        break
      case 21: // Cap Juggler
        body = tunic + head + path('M13 29Q7 16 4 20Q9 4 24 15Q31 3 46 15L51 23Z', shade) +
          oval(9, 22, 5, 5, gold) + oval(39, 36, 4, 4, trim)
        hand = arm(54,43,38,46) + arm(11,41,22,45) + oval(55, 14, 6, 6, gold) + oval(16, 8, 5, 5, trim) + glove(54, 43) + glove(11, 41)
        break
      case 22: // Gearwright
        body = tunic + head + path('M10 25Q10 10 24 10V5H35V10Q46 11 49 23Z', gold) + brim
        hand = arm(39,43,25,46) + path('M28 52L47 25L54 31L38 56Z', amber) +
          path('M30 18L42 5L61 20L50 35Z', shade) + star(46, 20, 8) + glove(39, 43)
        break
      case 23: // Lace Loom
        back = front = ''
        body = path('M6 15L51 4L60 30L22 42ZM7 15L42 26L51 4M42 26L59 30', white) +
          path('M10 56Q10 21 34 28Q54 22 58 57M22 59Q24 35 37 34Q44 41 45 59', 'none', ink, 5) +
          oval(24, 34, 19, 15, shade) + path('M9 35Q12 27 20 25M12 41Q15 34 22 31','none',coat,3)
        hand = oval(40, 37, 18, 14, coat) + mask(43, 37, .83)
        break
      case 24: // Kite Drake
        back = front = ''
        body = path('M17 27L30 8L35 17L45 6L50 23Q62 21 60 35Q60 43 41 43Q33 63 5 55Q20 49 17 27Z', coat) +
          patch('M13 55Q34 51 32 35Q45 41 58 34Q56 42 39 41Q34 56 13 55', gold) +
          eyes(41, 26, 10, ink, 4) + dot(54, 30, 1.6)
        hand = path('M25 41Q22 14 3 10L9 25L4 29L13 34L9 39Z', trim) + path('M8 19L21 37L10 29', 'none', ink, 2) + oval(26,43,5,3,gold)
        break
      case 25: // Hookmaster
        body = tunic + head + path('M11 28L4 12L18 15Q28-2 41 11L52 5L48 23Z', shade) +
          star(29, 16, 8) + path('M24 27L39 37', 'none', ink, 3) + oval(32, 34, 6, 6, ink) + oval(44, 34, 2, 4, white, 'none') + scarf
        hand = arm(42,50) + path('M42 49Q41 37 53 38Q59 38 57 32L53 33 58 24C68 36 60 44 54 44Q47 44 49 52Z', white) + glove(42, 51)
        break
      case 26: // Sentry
      case 27:
        body = path('M9 54L15 24H48L55 54Z', coat) +
          path('M12 26L9 12H19V18H27V9H39V18H45V12H55L51 26Z', gold) + mask(34, 35)
        hand = path('M35 37L56 30L59 42L36 45Z', shade) + oval(57, 36, 5, 7, gold) + oval(58,36,2.5,4.5,ink,'none')
        break
      case 28: // Hive drones
      case 29:
        back = front = ''
        body = path('M17 29L3 36L17 41Z', ink) + oval(34, 35, 22, 17, coat) +
          path('M27 19Q17 33 24 50L32 52Q26 31 36 19Z', gold) + mask(45, 35, .77)
        hand = path('M31 23Q7 26 10 10Q15 1 26 14Q37-2 42 13Q42 20 31 23Z', id === 29 ? gold : light)
        break
    }
    return {back, front, body, hand}
  }

  // Existing combat and save data use sparse indices for the three forms.
  function base(i) {
    if (i >= 118) return i - 90
    if (i >= 92) return i - 92
    if (i >= 64) return i - 64
    if (i >= 28) return i - 28
    return i
  }
  const has = i => Number.isInteger(i) && i >= 0 && (i < 32 || (i >= 64 && i < 90) || (i >= 92 && i <= 119))
  const svg = (w, h, s, inline = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${inline ? '100%' : w}" height="${inline ? '100%' : h}" style="display:block" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${s}</svg>`
  const company = [false, true].map(red => Array.from({length: 30}, (_, i) => parts(i, red)))
  function portrait(p, id) {
    if (id === 4) return p.back + p.hand + p.body + p.front
    return id === 1
      ? p.back + p.body + group('rotate(-15 26 29)', p.hand) + p.front
      : p.back + p.front + p.body + p.hand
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
    goods[48] = portrait(company[0][3],3)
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

  function icon(i, w, rival = false) {
    const wrap = s => `<i class="art" style="--size:${w}px;background:none">${svg(64, 64, s, true)}</i>`
    if (goods[i]) return wrap(goods[i])
    const id = base(i), toy = company[+rival][id]
    const medal = i >= 92 && i < 118 ? crown : (i >= 28 && i < 92 ? silver : '')
    return wrap(portrait(toy, id) + medal)
  }

  // Bake the two teams once. Each column is a single toy with independent
  // moving pieces, plus a complete pose for particles and knockout effects.
  const sheet = document.createElement('canvas')
  const badgeColumn = company[0].length * 64
  // Bake at twice the rig resolution. A 128px cell preserves the small
  // bore, fingers and coil when the stage scales up on a dense display.
  const cell = 128
  sheet.width = (company[0].length + 1) * cell
  sheet.height = 10 * cell
  const source = at(badgeColumn, 0, silver) + at(badgeColumn, 64, crown) + company.map((team, side) => team.map((p, id) =>
    [p.back, p.front, p.body, p.hand, portrait(p, id)].map((s, layer) =>
      at(id * 64, (side * 5 + layer) * 64, s)).join('')).join('')).join('')
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(sheet.width, sheet.height, at(0,0,source,cell / 64)))
  const ready = image.decode().then(() => sheet.getContext('2d').drawImage(image, 0, 0))
  function still(c, i, x, y, w, h, side) {
    c.drawImage(sheet, base(i) * cell, (side === 1 ? 9 : 4) * cell, cell, cell, x - w/2, y - h/2, w, h)
  }
  function draw(c, u, walk, wind, attack, t) {
    c.save()
    pose(c, u, walk, wind, attack, t)
    c.restore()
    if (u.tier > 0)
      c.drawImage(sheet, sheet.width - cell, (u.tier - 1) * cell, cell, cell, 0, 0, 64, 64)
  }
  function pose(c, u, walk, wind, attack, t) {
    const id = base(u.art), x = id * cell, y = u.side * cell * 5
    const step = u.moving || u.drift > 0 ? walk : 0
    function layer(n, dx = 0, dy = 0) {
      c.drawImage(sheet, x, y + n * cell, cell, cell, dx, dy, 64, 64)
    }
    if (id === 1) {
      layer(0)
      layer(2)
      c.save()
      c.translate(26, 29)
      c.rotate(Math.atan2(u.aimY, u.aimX * u.face) - wind * .08)
      layer(3, -26 - attack * 9, -29)
      c.restore()
      c.translate(20, 47)
      c.rotate(u.stride * .66)
      layer(1, -20, -47)
      return
    }
    if (id === 4) {
      // The snail glides under a fixed saddle. Rock the tube around the
      // saddle pin, then slide back along the bore rather than across its rim.
      layer(0)
      c.save()
      c.translate(22,30)
      const tilt = Math.max(-.24, Math.min(.42, u.aimY * .35 + wind * .2 - attack * .18))
      c.rotate(tilt)
      layer(3,-22 - attack * 2,-30 + attack * 5)
      c.restore()
      layer(2)
      layer(1,step * 1.2,walk * .7)
      return
    }
    layer(0, step * 5, -Math.max(0, step) * 5)
    layer(1, -step * 5, Math.min(0, step) * 5)
    c.translate(31, 44)
    c.rotate(-wind * .24 + attack * .27 + step * .09 + (u.range > 40 ? u.aimY * .33 : 0))
    c.translate(-31, -44)
    layer(2)
    if (id === 0) {
      layer(3,attack * 3 - wind,attack * 3 + walk * .65)
    } else if (id === 6) {
      layer(3,0,walk * 2.2)
    } else if (id === 8 || id === 9 || id === 3) {
      layer(3,0,id === 3 ? 5 * attack - 2 * wind : .6 * walk - 1.5 * attack)
    } else if (id === 2) {
      // Shoulder, cuff and fist turn together. Keep the sleeve inside its socket.
      c.translate(37,39)
      c.rotate(-.41 * attack + .3 * wind - .15 * step)
      if (attack > 0) {
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(-3,0)
        c.lineTo(12 * attack,2)
        c.strokeStyle = ink
        c.lineWidth = 9
        c.stroke()
        c.strokeStyle = u.side ? '#ff6058' : '#46b7ff'
        c.lineWidth = 5.8
        c.stroke()
      }
      layer(3,-37 + 10 * attack - 2 * wind,-39)
    } else if ([7,10,12,15,19,20,21,23].includes(id)) {
      layer(3,attack * 1.7 - wind,walk * .6)
    } else if (id === 24 || id >= 28) {
      const pivot = id === 24 ? 40 : 23
      c.translate(28, pivot)
      c.rotate(.47 * Math.sin(t * (id === 24 ? 14 : 35) + u.uid))
      layer(3, -28, -pivot)
    } else {
      c.translate(30, 41)
      c.rotate(.31 * attack - .25 * wind - step * .11)
      layer(3, -30 + 4 * attack - 2 * wind, -41)
    }
  }
  return {base, has, hasIcon: i => has(i) || !!goods[i], icon, ready, still, draw}
})()
