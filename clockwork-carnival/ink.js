// Ink. A bestiary of paper creatures. Each silhouette is drawn in local
// coordinates around its own joint, including the non-humanoid performers.
const inkDrawing = (() => {
  const paths = new Map()
  const K = '#16171c',
    W = '#fffefa',
    S = '#b7b9bd'
  return function draw(c, id, side, frame, moving, wind, hit, aim, tier) {
    const A = side ? '#ff5146' : '#12bad6'
    const t = (frame * Math.PI) / (moving ? 5 : 12),
      pulse = Math.sin(t),
      step = moving ? pulse : 0
    const strike = hit - 0.68 * wind,
      rise = moving ? -5 * Math.abs(step) : pulse * 2
    const blink = (frame + id * 5) % 48 === 32
    c.lineJoin = 'round'
    c.lineCap = 'round'
    function mark(shape, f, w) {
      if (f) {
        c.fillStyle = f
        c.fill(shape)
      }
      if (w) {
        c.strokeStyle = K
        c.lineWidth = w
        c.stroke(shape)
      }
    }
    function p(d, f = W, w = 3.4) {
      if (!paths.has(d)) paths.set(d, new Path2D(d))
      mark(paths.get(d), f, w)
    }
    function o(x, y, r, h = r, f = K, w = 0, a = 0) {
      const v = new Path2D()
      v.ellipse(x, y, r, h, a, 0, Math.PI * 2)
      mark(v, f, w)
    }
    function at(x, y, r, fn, z = 1) {
      c.save()
      c.translate(x, y)
      c.rotate(r)
      c.scale(z, z)
      fn()
      c.restore()
    }
    function scratch(x, y, r = 0) {
      at(x, y, r, () => p('M0 1l-5 9m9 -8 -4 8m8 -6 -3 5', null, 1.45))
    }
    function gem(x, y, z = 1) {
      at(x, y, 0, () => p('M0 -12L4 -4 10 -2 4 2 0 12 -3 3 -10 -1 -4 -3Z', A, 2.2), z)
    }
    function eye(x, y, r = 0, z = 1, f = A) {
      at(
        x,
        y,
        r,
        () => {
          if (blink) {
            o(0, 0, 7, 1.25, f)
            return
          }
          p('M-10 -6L9 -3 5 5 -3 6Z', f, 0)
          p('M-6 -4L5 -2 -1 0Z', W, 0)
        },
        z,
      )
    }
    function iris(x, y, z = 1) {
      at(
        x,
        y,
        0,
        () => {
          o(0, 0, 15, blink ? 2 : 16, K)
          if (!blink) {
            o(1, 0, 10, 12, A)
            o(4, 0, 4, 10, K)
            o(7, -5, 3, 3, W)
          }
        },
        z,
      )
    }
    function feet(x, width = 20) {
      for (const s of [-1, 1]) {
        at(x + s * (width + step * 13), 108 - Math.max(0, s * step) * 12, s * step * 0.33, () => {
          p('M-6 -30L7 -29 5 -5 14 6 13 11 -10 11 -7 0Z', K)
          p('M-10 -12L8 -17 6 -5 -7 -2Z', S, 2)
        })
      }
    }
    function fire(x, y, z = 1) {
      at(
        x,
        y,
        0.16 * pulse,
        () => {
          p('M0 0Q-19 -7 -6 -23L-3 -14Q6 -25 3 -34Q23 -7 0 0Z', A, 2.7)
          p('M0 -3L-2 -10 2 -8 6 -16Q7 -7 0 -3', W, 0)
        },
        z,
      )
    }
    function fan(x, y, z, r) {
      at(
        x,
        y,
        r,
        () => {
          p('M0 0Q-14 -40 -51 -37L-41 -29 -53 -29 -40 -12 -41 -17 -27 -10 -30 -16Z')
          p('M-44 -33L-15 -12M-39 -23L-25 -15', null, 1.7)
        },
        z,
      )
    }
    function gear(x, y, z, r) {
      at(
        x,
        y,
        r,
        () => {
          for (let j = 0; j < 8; j++) at(0, 0, (j * Math.PI) / 4, () => p('M-6 -23L-6 -32H6V-21Z', S, 3))
          o(0, 0, 24, 24, W, 3)
          o(0, 0, 16, 16, K)
          o(0, 0, 9, 9, A)
        },
        z,
      )
    }
    function legs(x, y, span = 1) {
      for (const d of [-1, 1])
        for (let j = 0; j < 3; j++) {
          at(
            x + d * 10,
            y + j * 4,
            d * (step * 0.17 * (j === 1 ? -1 : 1) + j * 0.39),
            () => {
              if (d < 0) c.scale(-1, 1)
              p('M0 0L33 -27 40 -23 48 17 33 -13 9 6Z', K)
              p('M22 -15L36 -26 39 -19 30 -12Z', W, 1.8)
            },
            span,
          )
        }
    }
    function wings(x, y) {
      for (const s of [-1, 1])
        at(x, y, s * (pulse * 0.46 - 0.1), () => {
          if (s === 1) c.scale(-1, 1)
          p('M0 0L-34 -11 -55 -44 -20 -35Z')
          p('M-45 -38L-13 -11 -19 -26Z', S, 1.5)
        })
    }
    function fangs() {
      p('M-27 0L-15 5 -9 19 -3 6 10 5 17 17 21 3 32 -1 24 15 27 13 9 24 -18 19Z', W, 2.6)
    }
    function barrel() {
      c.translate(-hit * 14, 0)
      p('M-14 -16L37 -22 47 -17 47 19 33 22 -15 15Z')
      p('M-11 4L31 10 35 19 -12 13Z', S, 0)
      p('M29 -23L42 -26 45 25 28 23Z', K)
      o(44, 0, 11, 25, W, 3)
      o(46, 0, 7, 19, K)
      o(47, 0, 3, 13, A)
      p('M-7 -9L17 -12M-5 -5L7 -6', null, 1.7)
      if (hit > 0.45) gem(64, 0, 1.2)
    }
    // Keep the soles fixed through anticipation. Flying and crawling creatures
    // instead animate around the centre of their shell.
    if ([0, 2, 3, 5, 10, 11, 13, 14, 15, 16, 19, 21, 22, 25].includes(id))
      feet(58, id === 5 ? 10 : id === 22 ? 27 : 18)
    at(5 * strike, rise, 0, () => {
      switch (id) {
        case 0: // A horned scarab folds its shell forward into a shield.
          p('M48 49Q6 42 5 88L16 82 8 107 55 92 74 103 91 68Z', K)
          p('M30 50L48 19 64 18 66 35 88 41 98 71 82 97 50 104 29 90 14 67Z')
          p('M26 64L53 48 98 49 94 78 55 88 34 77Z', K)
          eye(56, 66, 0.19)
          eye(81, 61, -0.55, 0.8)
          p('M15 61Q16 25 50 25L40 10Q61 9 71 32L82 25 88 8 96 25 86 46 67 55 57 45 25 57 21 75Z')
          p('M41 25L26 15 9 18 17 24 6 32 33 30Z', A, 2.7)
          scratch(30, 39)
          at(84 + 8 * strike, 86, -0.13 + strike * 0.3, () => {
            p('M-30 -10L-2 -22 26 -18 24 6 5 33 -21 19Z')
            p('M-22 -6L0 -15 18 -12 15 5 3 22 -14 13Z', K, 2)
            gem(0, 2, 1.13)
          })
          break
        case 1: // A crab that carries a siege cannon in its shell.
          legs(58, 78, 0.84)
          p('M20 80L9 65 26 64 31 40 69 42 90 63 99 92 65 107 32 100Z')
          at(60, 48, aim, barrel)
          p('M20 66L11 43 31 53 43 31 62 47 84 69 64 95 23 86Z')
          p('M30 66L76 65 63 86 38 83Z', K)
          eye(46, 75, 0.1, 0.7)
          eye(64, 74, -0.6, 0.63)
          at(28, 93, -0.22 + strike * 0.38, () => p('M-4 14L-18 -1 -22 -24 -9 -15 -5 -7 0 -21 10 -4 10 10Z'))
          scratch(29, 48)
          break
        case 2: // A jackrabbit with a compressed coil for a waist.
          for (let n = 0; n < 4; n++) o(52, 97 - n * (8 + strike * 2), 21, 6, W, 3, -0.18)
          at(50, 51 - strike * 7, 0.11 * step, () => {
            p('M-19 -8Q-51 -11 -41 -42L-8 -22 0 -12 4 -32 19 -47 17 -18 32 -9 28 8 37 16 8 27 -20 20 -31 5Z')
            p('M-34 -33L-16 -19 -21 -14ZM8 -22L13 -35 13 -19Z', K, 1)
            eye(4, 2, 0.05, 1, K)
            eye(23, 0, -0.54, 0.64, K)
            p('M8 12L18 11 14 16Z', K, 2)
            p('M-22 15L13 25 -6 33 -35 29 -45 41 -40 19Z', A)
          })
          at(92 + strike * 14, 70 - 11 * strike, 0.26 * strike, () => {
            p('M-26 4L-15 -17 5 -23 20 -9 20 9 4 20 -23 16Z', K)
            p('M-10 -12L0 -17 13 -8 13 4 9 5 6 -2 6 9 0 10 -3 0 -5 10 -11 6Z', W, 1)
          })
          break
        case 3: // A walking festival drum, with a painted oni mask.
          for (const s of [-1, 1])
            at(60 + s * 38, 78, s * (0.24 - 0.86 * strike), () => {
              p('M-2 6V-48H3V5Z', K)
              o(0, -52, 8, 8, W, 3)
              o(0, 0, 10, 11, K)
            })
          p('M24 35L94 30 99 94Q65 113 27 95Z')
          o(60, 34, 38, 12, W, 3.4)
          o(60, 34, 29, 6, S, 1.7)
          p('M29 54L21 15 42 51 81 51 101 12 95 62 83 91 46 91Z')
          p('M37 54L64 64 90 53 80 79 63 86 45 76Z', K)
          eye(52, 66, 0.28, 0.91)
          eye(78, 65, -0.8, 0.88)
          at(61, 75, 0, fangs, 0.69)
          gem(63, 52, 0.65)
          break
        case 4: // Bell Mortar
          p('M9 108L33 84 73 86 85 55 108 54Q101 80 115 92L108 106 73 115 24 112Z')
          o(48, 79, 33, 32, W, 3.4)
          p('M21 85Q29 56 48 61C85 68 60 110 42 94Q27 81 49 74L54 79', null, 4)
          at(47, 50, -0.31 + hit * 0.23, () => {
            p('M-35 8Q-25 5 -21 -20Q-5 -49 16 -30L31 0 38 5V12L-34 15Z')
            o(0, 11, 36, 7, K)
            o(0, 14, 10, 9, A, 3)
            scratch(-10, -23)
          })
          p('M78 70L73 47 85 52 91 31 100 47 118 41 110 69Z', K)
          eye(100, 58, -0.2)
          break
        case 5: // A paper ballerina, with a pin for a foil.
          fan(48, 67, 0.81, -0.15 + pulse * 0.12)
          p('M34 103L12 96 44 75 55 53 71 56 68 75 98 95 74 92 61 105 45 96Z')
          p('M48 68L64 73 68 86 58 82 44 89Z', K)
          at(56, 43, 0.09 * pulse, () => {
            p('M-25 10L-38 -8 -22 -7 -25 -31 -9 -20 2 -39 12 -20 32 -30 27 -6 36 1 18 22 -4 28Z')
            p('M-16 2L0 -13 23 0 11 17 -5 17Z', K)
            gem(6, 4)
          })
          at(84, 74, 0.36 + strike * 0.69, () => {
            p('M-3 10L0 -64 4 8Z')
            o(0, -10, 10, 4, A, 2)
          })
          break
        case 6: // Two candle spirits tied at the wick.
          for (let j = 0; j < 2; j++)
            at(36 + j * 50, 67 + (j ? 1 : -1) * pulse * 6, j ? 0.14 : -0.17, () => {
              p('M-21 -24Q-4 -32 23 -22L21 22 29 36 10 33 -2 49 -15 32 -29 39 -20 10Z')
              p('M-23 -20L-23 -2Q-17 6 -11 -11Q-6 -18 -2 0Q3 7 6 -11L20 -15', W, 2)
              iris(5, 9, 0.72)
              fire(0, -24, 0.95)
              scratch(-12, 22)
            })
          break
        case 7: // Stilt Jack, a long-legged rook.
          for (const s of [-1, 1])
            at(58 + s * 19, 56, -step * s * 0.32, () => {
              p('M-6 0L-4 59 10 64 3 55 6 -3Z', K)
              p('M-9 22L9 14 6 34 -6 32Z')
            })
          p('M15 23L30 28 31 10 46 19 61 6 74 18 91 8 92 29 103 24 88 61 60 75 26 59Z')
          p('M26 39L90 32 82 55 57 67 37 54Z', K)
          eye(49, 47, 0.17)
          eye(74, 44, -0.6)
          gem(59, 25, 0.76)
          break
        case 8: // Ink Flask
          p('M13 106L22 67 46 45 42 17 77 13 81 47 106 66 111 98 88 115 32 116Z')
          p('M38 14L81 8 85 20 39 27Z', K)
          p('M20 98L27 74Q46 61 62 76T102 70L105 96 87 108 34 107Z', K)
          iris(67, 87, 0.98)
          o(55, 49, 5, 7, A)
          o(68, 37, 3, 4, K)
          at(37, 49, 0.5 * pulse, () => p('M0 0L-28 -2 -17 -18 -6 -21 -17 -9Z', K))
          scratch(88, 60)
          break
        case 9: // Hive Float
          wings(61, 56)
          p('M23 50L49 32 80 34 102 55 96 82 62 118 34 91Z')
          p('M25 53L97 52 96 74 33 79ZM39 88L89 84 78 96 46 98Z', K)
          eye(51, 65, 0.2)
          eye(82, 63, -0.6)
          p('M38 37L24 14 51 25 61 7 72 24 98 16 85 36Z')
          gem(62, 31, 0.78)
          break
        case 10: // Trapdoor Tom
          p('M18 56L100 62 95 106 27 102Z')
          p('M26 64L92 69 85 97 33 95Z', K)
          gem(58, 82, 1.2)
          at(21, 55, -0.15 - 0.4 * hit + 0.09 * pulse, () => {
            p('M0 2L9 -23 74 -22 89 -8 81 4Z')
            scratch(39, -16)
          })
          p('M26 56L17 35 36 43 52 22 63 38 85 27 93 58Z', K)
          eye(49, 47, 0.1)
          eye(74, 46, -0.8)
          break
        case 11: // Long Lens, the one-eyed owl
          p('M25 54L9 102 44 91 72 107 93 77 91 31 66 39 35 28Z', K)
          p('M18 59L9 11 51 32 92 6 85 48 64 79 53 85Z')
          p('M13 27L43 43 30 54Z', K)
          at(67, 51, aim, () => {
            p('M-15 -19L28 -23 34 21 -14 19Z', S)
            o(28, 0, 23, 26, W, 3)
            iris(28, 0, 1.2)
            scratch(-10, -14)
          })
          break
        case 12: // Shell Waltzer
          p('M28 76L9 100 33 98 23 116 52 104 86 112 119 95 99 84 117 63 94 58Z', K)
          at(54, 63, -0.5 * step + 0.8 * strike, () => {
            p('M-43 -10L-28 -34 7 -47 36 -28 46 5 26 35 -10 43 -41 22Z')
            p('M-38 15Q-12 48 22 15C49 -19 0 -42 -18 -17Q-35 9 -8 15Q12 18 12 -2', null, 5)
            scratch(25, -18)
          })
          eye(98, 78, -0.3)
          break
        case 13: // Spark Wand
          p('M27 38L74 34 67 77 88 92 53 108 36 94 9 99 35 64Z', K)
          p('M8 56L34 29 12 11 49 15 70 38 94 50 77 58 46 47Z')
          eye(53, 61, 0.05, 0.88)
          p('M33 70L66 77 39 96 15 86Z')
          at(92, 73, 0.14 + 0.37 * strike, () => {
            p('M-3 39V-43H2V38Z', K)
            gem(0, -44, 1.85)
          })
          scratch(38, 26)
          break
        case 14: // Pike Mime
          p('M14 95L30 51 48 36 71 59 82 95 50 101Z', K)
          p('M9 33L28 17 56 26 74 15 81 46 62 68 48 77 20 57Z')
          p('M26 36L44 50 36 54ZM55 48L74 29 64 51Z', K)
          p('M22 67L65 73 64 83 16 76ZM21 86L73 91 63 97 16 94Z')
          at(86, 78, 0.29 + 0.54 * strike, () => {
            p('M-2 45V-43H3V42Z', K)
            p('M-12 -34L1 -75 13 -32 0 -37Z')
            gem(1, -47, 0.73)
          })
          break
        case 15: // Clasp Clown
          p('M20 87L43 58 84 52 103 84 85 80 77 104 56 89 35 100 33 82Z', K)
          p('M27 39L37 21 65 14 96 34 88 62 65 79 38 65Z')
          for (const s of [-1, 1]) {
            at(61, 25, s * pulse * 0.15, () => {
              if (s < 0) c.scale(-1, 1)
              p('M0 10Q38 -41 53 16Q37 -2 20 22Z')
              o(54, 15, 7, 7, A, 2)
            })
          }
          p('M35 41L60 44 49 54ZM72 43L87 35 80 50Z', K)
          o(66, 54, 9, 9, A, 3)
          p('M47 57Q63 70 81 55L66 71Z', K, 1.8)
          break
        case 16: // Six Clicks, a revolver cylinder with six chambers.
          p('M21 58L35 95 72 106 92 78 85 48Z', K)
          at(64, 48, aim, barrel, 0.9)
          at(44, 56, (strike * Math.PI) / 3, () => {
            o(0, 0, 36, 36, W, 3.6)
            for (let n = 0; n < 6; n++) at(0, 0, (n * Math.PI) / 3, () => o(0, -23, 7, 8, K))
            iris(0, 0, 0.88)
          })
          break
        case 17: // Velvet Maw
          p('M12 57L100 54 116 88 84 111 33 113 12 96Z', K)
          p('M16 80L34 95 54 88 71 95 96 79 107 92 81 114 28 110Z')
          at(19, 66, -0.09 - 0.42 * hit + 0.065 * pulse, () => {
            p('M-11 -7L1 -49 25 -35 53 -45 78 -36 95 -52 91 -10 57 3 15 4Z')
            p('M8 -27L42 -16 76 -26 66 -5 26 -4Z', K)
            eye(35, -13, 0.1, 0.82)
            eye(61, -14, -0.69, 0.83)
            at(41, -3, 0, fangs, 1.32)
          })
          break
        case 18: // Mirror Spy
          for (const j of [-1, 1])
            at(61 + j * 41, 63 + j * 9 * pulse, j * 0.18, () => {
              p('M-7 -23L7 -37 6 12 -4 34 -10 19Z')
              scratch(-1, 0)
            })
          at(61, 62, 0.12 * pulse, () => {
            p('M-31 -25L0 -55 31 -23 25 19 1 53 -26 26Z')
            p('M-23 -21L0 -40 23 -18 18 16 0 38 -19 22Z', K)
            iris(0, -3, 1.1)
            p('M-17 -24L2 -38 -13 -15ZM8 26L20 0 18 15Z', W, 0)
          })
          break
        case 19: // Smoke Baron
          p('M14 97L31 51 83 43 108 89 86 84 93 108 58 90 20 111 33 83Z', K)
          p('M33 55L26 8 84 13 78 44 99 51 12 56Z')
          p('M30 32L81 30 81 39 30 44Z', K)
          eye(48, 62, 0.08)
          eye(73, 60, -0.41)
          at(62, 77, pulse * 0.1, () =>
            p('M0 4Q-18 -16 -34 -3L-50 -16Q-46 16 0 9Q43 23 54 -13Q37 6 26 -6Q16 -13 0 4Z'),
          )
          break
        case 20: // Pipe Organ
          for (let j = 0; j < 5; j++)
            at(23 + j * 19, 67, -0.12 + j * 0.06, () => {
              c.translate(0, Math.abs(j - 2) * 12 + pulse * 2)
              p('M-9 13V-54H9V13Z')
              o(0, -54, 11, 5, K)
              scratch(-3, -40)
            })
          p('M10 64L110 61 103 105 61 119 13 101Z', K)
          eye(44, 76, 0.14)
          eye(82, 75, -0.55)
          for (let j = 0; j < 7; j++)
            at(24 + j * 12, 91 + Math.sin(j + t) * 3, 0, () => p('M-5 -4V9H6V-4Z', W, 1))
          break
        case 21: // Cap Juggler
          p('M27 96L40 55 78 55 91 105 59 91 35 109Z')
          o(59, 66, 28, 24, K)
          eye(50, 69, 0.22)
          eye(73, 66, -0.48)
          p('M12 53Q59 -16 104 50L74 58 50 52 22 64Z')
          for (let j = 0; j < 3; j++) {
            const r = t + (j * Math.PI * 2) / 3
            o(60 + 48 * Math.cos(r), 28 + 17 * Math.sin(r), 8, 8, j === 1 ? A : W, 3)
          }
          break
        case 22: // Gearwright
          gear(43, 43, 1.14, 0.5 * step + 0.24 * pulse)
          p('M23 66L49 36 82 36 98 83 75 102 35 98Z')
          p('M46 49L86 46 89 66 43 65Z', K)
          eye(65, 56, -0.27, 1.3)
          at(98, 80, strike * 0.7, () => {
            p('M-5 23V-21Q-26 -43 -9 -59L-7 -38 4 -38 10 -60Q27 -33 5 -21L6 21Z')
            o(0, 0, 10, 10, K)
          })
          scratch(45, 77)
          break
        case 23: // Lace Loom
          legs(62, 77, 0.91)
          p('M28 43L36 17 67 8 96 27 102 62 74 101 40 90Z')
          p('M34 30L90 77M28 58L88 25M60 10L55 69M34 25L52 37 67 31 88 34', null, 2.3)
          o(63, 76, 33, 25, K)
          for (const j of [-1, 1]) {
            o(63 + j * 12, 76, 6, 8, A)
            o(63 + j * 22, 67, 3, 4, W)
            o(63 + j * 14, 62, 3, 3, W)
          }
          break
        case 24: // Kite Drake
          at(58, 62, pulse * 0.4, () => {
            p('M4 0L-48 -47 -39 -20 -56 -14 -38 -8 -43 20 -17 10 -2 21Z')
            p('M-43 -39L-16 5 -36 -12Z', S, 1.8)
          })
          p('M78 50Q94 91 36 93L9 74 18 102 4 98Q27 122 73 109L93 82Z', K)
          at(79, 49, 0.14 * strike, () => {
            p('M-19 35L-38 -22 -19 -15 -13 -42 2 -21 23 -36 18 -6 44 5 41 24 13 18 -2 29Z')
            p('M-13 -12L16 -2 4 11 -6 4Z', K)
            eye(2, 0, 0, 0.72)
            scratch(22, 7)
          })
          break
        case 25: // Hookmaster
          p('M8 97L21 57 43 26 75 45 91 100 60 94 49 107 31 91Z', K)
          p('M6 49L24 18 36 26 53 5 75 23 97 15 79 40 62 61 38 45Z')
          p('M27 57L48 51 67 63 49 77Z', S)
          eye(63, 55, -0.46, 1.02)
          at(93, 83, -0.12 + 0.5 * strike, () => {
            p('M-7 18L-7 -15Q-13 -56 14 -50Q39 -46 27 -21L15 -33 23 -33Q21 -47 10 -37L6 14Z')
            o(0, 5, 12, 12, W, 3)
            gem(0, 5, 0.8)
          })
          break
        case 26:
        case 27:
          p('M19 112L31 52 72 40 96 113Z')
          p('M31 67L85 64 90 82 25 89Z', K)
          at(58, 45, aim, barrel)
          gear(42, 52, 0.76, strike * 0.45)
          scratch(46, 95)
          break
        case 28:
        case 29:
          wings(61, 66)
          p('M20 66L40 52 82 44 110 70 94 93 48 89 8 104Z')
          p('M24 67L42 56 62 91 46 89Z', K)
          iris(84, 70, 1.12)
          break
      }
    })
    if (tier)
      at(
        20,
        27,
        -0.26,
        () => {
          p('M-13 0L-17 -17 -6 -10 0 -24 7 -10 18 -16 14 2Z', tier === 2 ? '#ffce53' : S, 2.6)
          gem(0, -6, 0.54)
        },
        tier === 2 ? 1 : 0.82,
      )
  }
})()
