// Rubber Hose. Pose the hands, feet, instruments and faces on held paper cels.
const hoseDrawing = (() => {
  const paths = new Map()
  const black = '#211a1b'
  const white = '#fff2ce'
  const shade = '#d3b186'
  const gold = '#f8b842'
  const berry = '#d94c36'
  const tau = Math.PI * 2
  const paper = document.createElement('canvas')
  paper.width = paper.height = 128
  const pc = paper.getContext('2d')
  // Never consume the battle RNG or change the background outside a cel.
  const noise = pc.createImageData(128, 128)
  let seed = 301
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise.data.fill(seed & 256 ? 255 : 29, i, i + 3)
    noise.data[i + 3] = (seed >>> 27) * 0.66
  }
  pc.putImageData(noise, 0, 0)
  // Hand-painted light, base, core shadow and reflected light. The graphite
  // outlines stay solid, even where a light source crosses the form.
  const pigments = {
    [white]: ['#fffef3', '#fff2d2', '#d9ad84', '#f5d9ad'],
    [gold]: ['#fff3a3', '#ffc049', '#bf5928', '#e58a39'],
    [berry]: ['#ff9970', '#e65139', '#882335', '#bc4240'],
    '#419ba6': ['#ace5d6', '#489fa6', '#22506b', '#2c7381'],
    '#ea5841': ['#ffa572', '#ef5841', '#982637', '#c6463f'],
    '#28556b': ['#659d9d', '#28556b', '#172838', '#395972'],
    '#922e29': ['#e46042', '#922e29', '#4b1923', '#8c3432'],
  }
  function drawCel(c, id, team, frame, moving, wind, hit, aim, tier) {
    const accent = team ? '#ea5841' : '#419ba6'
    const coat = accent,
      dark = team ? '#922e29' : '#28556b'
    const red = berry
    const edge = 2.65
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const phase = (frame * tau) / (moving ? 10 : 24)
    const beat = Math.sin(phase),
      step = moving ? beat : 0
    const bounce = moving ? -4 * Math.abs(step) : beat * 1.7
    const boil = [0, 0.48, -0.32][frame % 3]
    const kick = hit - wind * 0.65
    // Turn the head around its vertical axis. The nose projects farther
    // than the eyes, while the far eye and cheek compress in profile.
    const yaw = 0.36 + 0.24 * Math.sin(phase - 0.64) + 0.23 * kick
    const turn = Math.sin(yaw),
      foreshorten = Math.cos(yaw)
    const shoulder = Math.sin(phase + 0.7)
    const detailed = c.canvas.width > 96
    function light(g, f, band) {
      const colors = pigments[f]
      g.addColorStop(0, colors[0])
      g.addColorStop(0.46, colors[1])
      g.addColorStop(band, colors[1])
      g.addColorStop(band + 0.075, colors[2])
      g.addColorStop(0.93, colors[2])
      g.addColorStop(1, colors[3])
      return g
    }
    function sphere(f, x, y, r) {
      if (!pigments[f] || (!detailed && r < 15)) return f
      const dx = -0.32 + turn * 0.15
      return light(c.createRadialGradient(x + dx * r, y - r * 0.45, 0, x, y, r * 1.03), f, 0.69)
    }
    function roll(f, top, bottom) {
      return light(c.createLinearGradient(0, top, 0, bottom), f, 0.61)
    }
    function paint(p, f, w) {
      if (f) {
        c.fillStyle = f
        c.fill(p)
      }
      if (w) {
        c.strokeStyle = black
        c.lineWidth = w
        c.stroke(p)
      }
    }
    function path(d, f, w = edge) {
      if (!paths.has(d)) paths.set(d, new Path2D(d))
      paint(paths.get(d), f, w)
    }
    function oval(x, y, rx, ry, f, w = edge, r = 0) {
      const p = new Path2D()
      p.ellipse(x, y, rx, ry, r, 0, tau)
      paint(p, rx > 5 ? sphere(f, x, y, Math.max(rx, ry)) : f, w)
    }
    function at(x, y, a, fn, scale = 1) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.scale(scale, scale)
      fn()
      c.restore()
    }
    function hose(x, y, bx, by, ex, ey, width) {
      const p = new Path2D()
      p.moveTo(x, y)
      p.quadraticCurveTo(bx, by, ex, ey)
      paint(p, null, width)
    }
    function star(x, y, s = 1, f = gold) {
      at(x, y, 0, () => path('M0 -10 L3 -4 10 -3 5 2 6 9 0 6 -7 9 -5 2 -10 -3 -3 -4Z', f, 1.9), s)
    }
    function hatch(x, y, r = 0) {
      at(x, y, r, () => path('M0 0l-3 6m6 -5 -3 6m6 -4 -2 4', null, 1.2))
    }
    function wheel(x, y, r) {
      at(
        x,
        y,
        moving ? phase : 0,
        () => {
          oval(0, 0, 18, 18, black)
          oval(0, 0, 14, 14, gold, 1)
          path('M0 -13V13M-13 0H13M-9 -9L9 9M-9 9L9 -9', null, 3)
          oval(0, 0, 6, 6, accent)
        },
        r,
      )
    }
    function bell() {
      path('M-11 3Q-10 -15 0 -15T11 3L16 8Q0 14 -16 8Z', gold)
      oval(0, 9, 15, 4, black, 1)
      oval(1, 11, 4, 4, white, 1.6)
      path('M-6 -4Q-6 -8 -3 -9', null, 1.6)
    }
    function feather() {
      path('M0 1Q-9 -21 -35 -7L-28 -6Q-41 -2 -39 12Q-30 4 -20 6L-23 2Q-10 1 0 8Z', red)
      path('M-31 3Q-18 -6 -6 0', null, 1.4)
    }
    function crown() {
      path('M-14 4L-18 -10 -6 -4 0 -15 7 -4 17 -11 14 4Z', gold)
      oval(0, -3, 3, 3, accent, 1.3)
    }
    function barrel() {
      path('M-10 -14 Q-26 0 -10 14 L38 17 38 -17Z', roll(coat, -16, 16))
      path('M-6 -14V14H1V-14Z M29 -18V18H43V-18Z', roll(gold, -18, 18))
      oval(42, 0, 8, 18, gold)
      oval(44, 0, 5, 13, black, 0)
      path('M7 -9H23', null, 1.6)
      if (hit > 0.45) path('M51 0l12 -9 -3 7 10 4 -13 2 3 7Z', gold, 1.9)
    }
    // Rear attachments. All vane, wing and propeller pivots stay on the body.
    const flying = id === 9 || id === 24 || id >= 28
    const wheeled = id === 1 || id === 4 || id === 12 || id === 20 || id === 26 || id === 27
    at(54, 68 + bounce, -0.04 * beat, () => {
      if ([0, 2, 7, 11, 14, 18, 25].includes(id)) {
        at(-9, -7, 0.12 * beat, () => path('M0 0Q-28 -9 -43 10L-32 9 -42 20Q-24 11 -15 17L4 9Z', red))
      }
      if (id === 4 || id === 9 || id === 12) {
        oval(-19, -2, 28, 28, coat)
        path('M-20 -29C-50 -16 -42 20 -17 15C6 10 -4 -17 -18 -14C-34 -12 -28 6 -17 2Q-12 0 -16 -5', null, 4)
        if (id === 4) at(-23, -18, -1.34 + aim * 0.14 - wind * 0.13, barrel, 0.8)
      }
      if (id === 10)
        at(-13, 11, 0.09 * beat, () => {
          path('M-29 -23L0 -34 19 -15 15 17 -22 14Z', dark)
          path('M-29 -23L-34 -33 -8 -46 0 -34Z', gold)
          star(-14, -6, 0.85, white)
        })
      if (id === 24)
        at(-9, -4, 0.34 * beat, () => {
          path('M7 14Q-13 -22 -48 -41L-40 -21 -49 -18 -41 11Q-23 -1 -17 15Q-5 9 7 19Z', coat)
          path('M-43 -33L-15 10M-42 -29L-39 6', null, 2)
          path('M-43 -32L-25 -9 -35 -5Z', accent, 1)
        })
      if (id === 20)
        for (let n = 0; n < 4; n++)
          at(-36 + n * 11, (-n % 3) * 8, 0, () => {
            path('M-5 20V-34H5V20Z', gold)
            oval(0, -34, 7, 3, black, 2)
          })
      if (id === 23)
        for (const s of [-1, 1])
          for (let j = 0; j < 2; j++) {
            at(s * 18, 6 + j * 11, s * (beat * 0.12 + j * 0.27), () => {
              if (s < 0) c.scale(-1, 1)
              path('M0 2L24 -20 35 18 23 -10 1 8Z', black)
            })
          }
      if (id === 9 || id >= 28) {
        path('M10 -8Q-29 -20 -44 17L-55 22 -42 24Q-12 41 10 12Z', gold)
        path('M-34 1Q-35 12 -24 28L-16 29Q-26 11 -20 -7Z', black)
      }
      if (id >= 28 || id === 9)
        at(-6, -5, beat * 0.45, () => {
          oval(-15, -19, 12, 25, white, edge, -0.76)
          oval(3, -22, 10, 24, white, edge, 0.27)
          path('M-29 -34L-5 -6 6 -35', null, 1.5)
        })
    })
    if (wheeled) {
      path('M15 83H94L85 104H20Z', roll(dark, 83, 104))
      wheel(78, 105, 0.83)
      if (id !== 1) wheel(35, 100, 1.15)
    } else if (!flying) {
      for (const side of [1, -1]) {
        const dx = step * side * 17 - side * 3 * turn,
          lift = moving ? Math.max(0, side * Math.cos(phase)) * 13 : 0
        const x = 55 + side * 14 + dx,
          y = 108 - lift
        hose(55 + side * 9, 79 + bounce, 54 + side * 14 + dx * 0.5 + lift, 95 - lift * 0.85, x, y, 8)
        at(x, y, -0.024 * lift, () => {
          // The far boot is smaller. Keep the sole on the contact line.
          const depth = side === 1 ? 0.92 - 0.06 * step : 1.09 + 0.05 * step
          c.translate(0, 10 * (1 - depth))
          c.scale(depth, depth)
          if (id === 7) {
            path('M-4 -38H4V9H-4Z', gold)
            path('M-9 -26H10V-18H-9ZM-7 5H8V11H-7Z', dark, 2)
            return
          }
          path(
            'M-10 1Q-12 -10 0 -7L5 -4C23 -13 29 7 17 10Q3 14 -10 9Z',
            sphere(id === 2 ? berry : gold, 7, 1, 14),
          )
          path('M-10 5Q6 10 21 4L20 10Q4 14 -11 10Z', roll(white, 4, 12), 2)
          path('M-8 -6Q-3 -3 4 -5L8 -2Q3 5 -9 2Z', '#55251b47', 0)
          if (side === 1) path('M-8 1Q3 6 20 2L17 8Q6 12 -8 8Z', '#44222450', 0)
          oval(13, -3, 4, 1.6, white, 0)
          oval(-1, -7, 8, 3, white, 2)
        })
      }
    }
    function glove(x, y, a, boxing = false) {
      at(
        x,
        y,
        a,
        () => {
          oval(-8, 3, 4, 9, white, 2)
          path(
            'M-8 -5C-6 -12 7 -13 10 -6Q16 5 8 10Q0 14 -7 7Q-14 4 -8 -5Z',
            sphere(boxing ? red : white, 1, 0, 11),
          )
          path('M-7 0Q-1 4 -4 7Q5 11 11 3Q10 12 2 12Q-7 11 -7 0Z', '#63202445', 0)
          oval(3, -7, 4, 1.4, '#fffaddb0', 0, -0.27)
          path('M-9 -2Q-5 -8 0 -4L-3 0M5 -9L5 -5M10 -6L9 -2', null, 1.7)
        },
        boxing ? 1.32 : 0.92,
      )
    }
    if (id === 1) {
      // A smiling confetti howitzer with a burning fuse and a sprung carriage.
      at(54, 62 + bounce, aim + beat * 0.046, () => {
        c.translate(-hit * 11, 0)
        path('M-31 -10Q-54 -41 -31 -48Q-22 -53 -28 -57', null, 5)
        star(-28, -53, 1 + beat * 0.16, red)
        if (tier) at(-3, -35, -0.14, crown, tier === 2 ? 1 : 0.68)
        path('M-31 -27Q-53 -10 -36 13Q-19 33 42 23L42 -27Z', roll(coat, -27, 25))
        path('M-35 -20Q-31 -26 -16 -24L32 -24 27 -20Z', '#ffffea86', 0)
        const rim = 36 - turn * 6
        const bore = 7 + 10 * turn
        path('M19 -27Q9 0 18 25L35 24V-27Z', '#381e285a', 0)
        at(rim, -2, 0, () => {
          path('M-6 -27C-26 -26 -26 26 -6 27H5V-27Z', roll(gold, -27, 27))
          oval(5, 0, bore + 2, 27, gold)
          oval(6, 0, bore, 22, black, 1)
          oval(9, 1, bore * 0.65, 17, '#783133', 0)
          oval(10, 0, bore * 0.46, 15, black, 0)
          oval(3, -24, 4, 1.35, white, 0)
        })
        c.translate(-4 + turn * 10, 0)
        for (const x of [-17, 2]) {
          oval(x - 2, -12, 12, 16, '#44162057', 0)
          oval(x, -18, 11, 16, white)
          oval(x + 3, -17, 6, 10, black, 0)
          at(x + 3, -17, 0, () => path('M-1 -3L7 -7 7 -1Z', white, 0))
        }
        path('M-25 0Q-9 9 16 1Q-6 29 -25 0Z', white)
        path('M-13 6L-12 10M-5 7V14M4 6L3 11', null, 1.3)
        if (hit > 0.5) star(62, 0, 1.26)
      })
      wheel(36, 99, 1.19)
    }
    const shift = id === 4 || id === 12 ? 13 : id === 20 ? 8 : 0
    if (id !== 1)
      at(shift + kick * 5 + 1.6 * shoulder, bounce + boil, kick * 0.03, () => {
        if (id === 7) {
          c.translate(10, -3)
          c.scale(0.84, 0.83)
        }
        if (id === 9 || id >= 28) {
          c.translate(17, 7)
          c.scale(0.81, 0.82)
        }
        const offX = 22 + step * 11 + shoulder * 4,
          offY = 82 + step * 6 + beat * 3
        if (!wheeled && !flying) {
          hose(47, 68, 12, 50, offX, offY, 8)
          at(offX, offY, 1.52, () => glove(0, 0, 0, id === 2), 0.86 - 0.09 * shoulder)
          if (id === 3)
            at(offX, offY, -0.33 + hit * 1.6 + 0.22 * beat, () => {
              path('M0 6V-39', null, 4)
              oval(0, -39, 5, 5, gold)
            })
        }
        if (id === 26 || id === 27) at(67, 71, aim, () => at(-hit * 12, 0, 0, barrel))
        if (id === 10) {
          path('M26 56L81 63 76 100 23 94Z', coat)
          path('M25 65L77 95M24 88L80 67', null, 4)
          star(54, 81, 1.42, red)
        } else if (id === 2) {
          oval(55, 78, 17, 14, black)
          for (let j = 0; j < 4; j++) oval(55, 67 + j * (6 + beat), 18, 5, gold, 2, -0.16)
        } else if (id === 3 || id === 20) {
          path('M29 58H83L81 94Q56 104 31 94Z', sphere(coat, 56, 76, 28))
          path('M32 68Q57 80 81 70L81 80Q47 86 32 71Z', '#43172164', 0)
          path('M32 68L41 92 51 69 62 92 72 69 81 91', null, 3)
          oval(56, 62, 29, 7, white)
          path('M30 89Q55 98 82 89V96Q57 105 30 96Z', roll(gold, 89, 99))
          if (id === 20) path('M29 77H81V93H29ZM37 77V92M46 77V92M55 77V92M64 77V92M73 77V92', white, 2)
        } else if (id === 5 || id === 13) {
          path('M31 59Q59 79 78 52L66 75Q70 82 89 92Q48 106 20 90L41 74Z', coat)
          path('M20 90Q39 80 49 96Q60 83 73 94L85 91Q66 106 21 94Z', white, 2)
          star(55, 78, 0.72)
        } else if (id === 14 || id === 15 || id === 21) {
          oval(54, 74, 29, 26, white)
          if (id === 14) path('M29 73Q52 79 80 70M29 81Q51 90 80 78M34 91Q50 98 75 89', null, 4)
          else for (const x of [37, 54, 70]) oval(x, x === 54 ? 89 : 80, 5, 5, red, 1.5)
          path('M33 54L57 66 79 53 76 75 56 69 34 77Z', coat)
        } else if (id === 8) {
          path('M41 57H69L86 75V91L77 98H32L24 89V74Z', coat)
          path('M30 77Q39 70 53 76T80 77V91H30Z', black)
          star(54, 84, 0.76, white)
        } else {
          oval(55, 74, 25, 21, coat)
          path('M31 73Q52 88 79 75L77 89Q46 105 31 83Z', black)
          oval(54, 82, 4, 5, white, 1)
          oval(66, 82, 4, 5, white, 1)
          path('M29 60Q47 74 79 63L74 54 35 51Z', gold)
        }
        // The head occludes the collar as the chest twists underneath it.
        if (id < 26 && id !== 9) oval(54 + turn * 8, 65, 22, 7, '#2e141962', 0, -0.05)
        function head() {
          if (id === 17) {
            // The mimic opens along its hinge on contact.
            at(-32, 6, -0.17 * beat - 0.32 * hit, () => {
              path('M0 2Q-1 -41 21 -41H55Q71 -41 70 2Z', coat)
              path('M10 -31L14 -38H21L16 1H10ZM53 -40H59L63 0H55Z', gold)
              if (!blink) {
                oval(31, -16, 6, 10, black)
                oval(46, -16, 6, 10, black)
                oval(33, -19, 2, 3, white, 0)
                oval(48, -19, 2, 3, white, 0)
              }
              path('M0 0L70 0 65 17 57 4 48 15 40 2 30 19 22 5 12 15Z', white)
            })
            path('M-33 7L-17 18 1 14 16 22 35 10 34 30 -28 27Z', red)
            return
          }
          if (id === 9 || id >= 28) {
            oval(-4, 2, 35, 30, black)
            path('M-20 -10Q-22 -28 -31 -33M7 -15Q8 -32 21 -36', null, 4)
            oval(-32, -33, 6, 6, accent)
            oval(22, -36, 6, 6, accent)
            for (const x of [-9, 17]) {
              oval(x, 0, 16, 19, white)
              oval(x + 4, 1, 8, blink ? 1 : 12, black, 0)
              if (!blink) oval(x + 6, -4, 3, 3, accent, 0)
            }
            path('M-4 13L20 15 5 28Z', gold)
            return
          }
          if (id === 4 || id === 12) {
            oval(0, 4, 32, 24, coat)
            path('M-20 4Q-22 -7 -6 -9L19 -3Q43 -2 28 16Q13 34 -13 22Z', white)
            path('M-6 13Q9 21 20 12Q8 31 -6 13Z', black, 2)
            for (const x of [-5, 18])
              at(x, -16 + beat * x * 0.17, 0.01 * x, () => {
                oval(0, 0, 12, 21, white)
                oval(4, 0, 6, blink ? 1 : 11, black, 0)
                path('M2 -2L11 -7V-2Z', white, 0)
              })
            return
          }
          if (id === 2) {
            oval(-24, -24, 10, 22, black, 2, -0.61)
            oval(-23, -25, 5, 16, red, 0, -0.61)
          }
          if ([8, 19, 20, 25].includes(id)) {
            path('M-18 -11Q-32 -21 -42 -11Q-33 21 -14 13ZM12 -15Q36 -28 39 -11L27 6Z', black)
          }
          if ([3, 5, 13, 21].includes(id)) {
            path('M-19 -14L-33 -30 -37 1 -20 17M9 -18L21 -29 28 -4Z', black)
            path('M-24 -9L-31 -21 -32 -7Z', red, 1)
          }
          oval(-2, 0, 30, 28, black)
          oval(-27 + turn * 5, 5, 9, 10, white)
          oval(-26 + turn * 5, 6, 5, 6, '#a55447', 1.4)
          c.translate(turn * 20 - 8, -1 + beat * 1.45)
          c.scale(0.75 + 0.25 * foreshorten, 1)
          // Round cheek plane, lower jaw and the shadow of the moving hat.
          path(
            'M-20 5Q-22 -15 -9 -18Q1 -21 6 -14C22 -26 30 -10 26 3C43 13 20 31 4 28Q-18 26 -20 5Z',
            sphere(white, 5, 4, 26),
          )
          path('M-18 -6Q-10 -23 6 -14Q22 -25 25 -7Q5 -14 -18 0Z', '#73393438', 0)
          path('M-16 16Q0 26 21 18Q13 28 0 26Q-10 24 -16 16Z', '#a452343b', 0)
          oval(-12, 11, 6, 4, '#ed9b74', 0)
          for (const x of [0, 11 + 6 * foreshorten]) {
            if ([5, 13, 21].includes(id)) at(x, -9, 0, () => path('M-3 4L-8 0M-2 2L-3 -3', null, 2.3))
            if (blink || (id === 21 && x === 0)) at(x, 3, 0, () => path('M-5 1Q0 -4 5 1', null, 2.6))
            else {
              oval(x, 0, x === 0 ? 6.3 : 5.8 * foreshorten, x === 0 ? 10.6 : 9.6, black, 0, 0.08)
              at(x, 0, 0, () => path('M0 -3L7 -7 7 -1Z', white, 0))
            }
          }
          if (id === 24) {
            path('M-4 9Q21 15 28 1Q43 -10 50 2Q56 17 32 24L8 25Z', coat)
            oval(43, 5, 3, 2, black, 0)
            return
          }
          if (id !== 14) {
            const noseX = 16 + 18 * turn
            const large = [8, 20, 25].includes(id),
              clown = [15, 19, 22].includes(id)
            const radius = large ? 11 : clown ? 9 : [3, 5, 13, 21].includes(id) ? 5 : 7.6
            oval(noseX - 3, 9, radius, 4, '#793e3466', 0)
            oval(noseX, 6, radius, radius * 0.78, clown ? red : black, 1.4, -0.18)
            oval(noseX - 1, 6 - radius * 0.36, radius * 0.38, 1.6, white, 0, -0.28)
          }
          if (hit > 0.3 || id % 5 === 3) {
            oval(10, 18, 6, 6, black, 1)
            oval(11, 21, 3.5, 2, '#ef7463', 0)
          } else {
            path('M-6 11Q6 17 22 12Q9 33 -6 11Z', black, 1.4)
            path('M3 19Q9 16 14 19Q10 24 3 19', '#e16153', 0)
            path('M-8 13L-4 9', null, 1.5)
          }
        }
        function flame(x, y) {
          at(x, y, 0.13 * beat, () => {
            path('M0 0Q-10 -3 -5 -10L1 -21Q2 -16 6 -10Q13 -1 0 0Z', red, 2)
            oval(1, -5, 3, 4, gold, 0)
          })
        }
        function hat() {
          switch (id) {
            case 9:
            case 17:
            case 28:
            case 29:
              break
            case 14:
              oval(0, -20, 27, 9, black)
              oval(-9, -29, 5, 5, red)
              path('M-17 7L-10 16 -5 5Z', accent, 1)
              break
            case 0:
            case 26:
            case 27:
              at(-6, -27, beat * 0.11, feather, 0.88)
              path(
                'M-34 3Q-34 -34 -1 -32Q24 -33 29 -14L36 -11Q-7 -18 -22 1L-25 10 -35 8Z',
                sphere(coat, -4, -9, 29),
              )
              path('M-25 -16Q-20 -27 -3 -28Q-17 -25 -20 -17Z', white, 0)
              path('M-30 -5Q-10 -24 34 -17L38 -10Q-4 -16 -27 2Z', roll(gold, -18, 1))
              if (id === 0) path('M3 -18Q18 -24 22 -41Q31 -19 15 -15Z', gold)
              oval(-27, 2, 6, 6, accent)
              break
            case 11:
              oval(-17, 4, 12, 12, gold)
              path('M-18 11Q-36 19 -26 32', null, 2)
              path('M-30 -7L-28 -33 16 -26 24 -12Z', coat)
              oval(13, 0, 16, 17, gold)
              oval(13, 0, 12, 13, dark)
              hatch(12, -6)
              oval(17, -6, 4, 3, white, 0)
              break
            case 16:
              path('M-37 -16Q-26 -12 -22 -16L-20 -36 12 -30 17 -19 33 -16Q5 -7 -29 -7Z', gold)
              star(0, -21, 0.72, accent)
              break
            case 2:
            case 22:
              path('M-29 3Q-36 -31 -6 -33Q19 -35 28 -17L-18 -12 -20 9Z', coat)
              for (const x of [-6, 15]) {
                oval(x, -18, 11, 10, gold)
                oval(x + 1, -18, 7, 7, dark, 1.7)
                oval(x - 1, -20, 3, 2, white, 0, -0.4)
              }
              if (id === 22) wheel(-28, -12, 0.63)

              break
            case 10:
              path('M-32 -18L-39 -30 26 -44 32 -29 -7 -16Z', coat)
              path('M-16 -17L-19 -26 2 -30 4 -20Z', gold)
              break
            case 20:
              path('M-37 -10L-32 -39 -17 -22 0 -40 16 -22 32 -36 26 -10Z', gold)
              star(0, -22, 0.8, accent)
              break
            case 3:
            case 7:
            case 19:
              path('M-20 -16L-28 -39Q-11 -34 16 -41L14 -17Z', id === 19 ? black : coat)
              path('M-24 -26Q-6 -22 15 -29V-20L-23 -17Z', gold, 2)
              oval(0, -16, 32, 5, id === 19 ? black : coat, edge, -0.06)
              star(-4, -26, 0.76, id === 19 ? white : accent)
              if (id === 19)
                path('M-2 13Q-21 8 -27 18L-39 13Q-31 34 5 19Q27 30 39 14Q28 17 21 13L11 11Z', black)
              break
            case 4:
            case 12:
              if (id === 12) at(-17, -14, -0.5, feather, 0.65)
              break
            case 6:
              path('M-26 -9L-25 -31H22V-14Q16 -9 13 -18Q4 -24 2 -12Q-3 -6 -8 -16Q-17 -22 -20 -4Z', white)
              flame(0, -31)
              break
            case 8:
            case 18:
            case 25:
              path('M-38 -10Q-25 -11 -26 -34Q-7 -30 0 -39L16 -29 34 -31 23 -17 39 -12Z', black)
              star(-4, -23, 0.85, white)
              if (id === 25) path('M-17 -8L23 3M-10 -5L5 -3Q8 20 -10 7Z', black)
              break
            case 13:
              path('M-36 -11Q-22 -21 -35 -40Q-8 -43 19 -19L33 -17Q8 -7 -36 -11Z', dark)
              star(-6, -25, 0.88, white)
              break
            case 5:
              at(-10, -14, -0.35, feather)
              path('M-30 -7Q-27 -22 -13 -20L21 -13Z', gold)
              break
            case 15:
            case 21:
              path('M-30 -7Q-39 -33 -12 -23L-8 -40Q6 -38 7 -22Q36 -38 33 -15Q14 -22 6 -13Z', coat)
              for (const x of [-33, 32]) oval(x, -12, 6, 6, gold)
              if (id === 15) oval(23, 6, 10, 9, red)
              break
            case 24:
              path('M-20 -18Q-40 -20 -42 -40Q-30 -31 -13 -30L-1 -40 9 -28 32 -42Q30 -16 15 -14Z', coat)
              path('M-27 10Q-6 26 32 9L29 20 22 16 17 26 10 19 5 29 -3 20 -7 26 -12 19 -22 21Z', white, 2)
              break
            default:
              path('M-22 -22Q-41 -36 -23 -39Q-15 -41 -5 -26Q14 -43 20 -33L12 -18Z', coat)
              oval(-6, -25, 6, 6, gold)
          }
        }
        const blink = (frame + id * 7) % 48 === 18
        function portrait(x, y, s, angle) {
          at(
            x,
            y,
            angle,
            () => {
              c.save()
              head()
              c.restore()
              at(turn * 7 - 2, boil - 1.35 * shoulder, beat * 0.054, hat)
              if (tier) at(-15, -29, -0.2, crown, tier === 2 ? 1 : 0.69)
            },
            s,
          )
        }
        const angle = 0.092 * Math.sin(phase - 0.4) + kick * 0.155
        if (id === 4 || id === 12) portrait(63, 49, 0.93, angle)
        else if (id === 17) portrait(52, 43, 1.05, angle)
        else if (id === 6) {
          portrait(35, 43, 0.78, -0.17 + angle)
          portrait(73, 47, 0.81, 0.21 - angle)
        } else if (id === 26 || id === 27) portrait(38, 45, 0.85, angle)
        else portrait(55, 43 + (id === 7 ? -4 : 0), id === 7 ? 0.87 : 1, angle)
        // Props travel with the wrist through wind-up, contact and follow-through.
        const hx = 88 + kick * 14 - step * 10 + shoulder * 3,
          hy = 79 + step * 7 - 13 * hit + aim * 10 - beat * 4
        if (id !== 26 && id !== 27 && id < 28) {
          hose(65, 72, 78, 101 + beat * 6, hx, hy, 8)
          at(hx, hy, kick * 0.56 + beat * 0.09, () => {
            const reach = 1.07 + 0.16 * hit - 0.1 * wind + 0.08 * shoulder
            c.scale(reach, reach)
            switch (id) {
              case 10:
                at(5, -6, 0.6, bell)
                break
              case 0:
                c.scale(0.86 + 0.18 * foreshorten, 1)
                path('M-17 -13L0 -24 18 -15 16 8Q14 17 0 25Q-18 18 -17 -13Z', sphere(gold, 0, 0, 22))
                path('M-11 -10L0 -17 12 -10 10 8 0 18 -10 8Z', sphere(accent, 0, 0, 16), 2)
                star(0, 0, 0.88, white)
                return
              case 3:
              case 5:
              case 13:
              case 14:
              case 22:
                path('M-5 14L9 -37', null, 5)
                if (id === 14) path('M0 -33L13 -58 16 -29 9 -35Z', white)
                else if (id === 22)
                  at(9, -35, 0.24, () =>
                    path('M-14 -19L-6 -15 -6 -7H5V-16L13 -21Q19 8 0 6Q-19 5 -14 -19Z', shade),
                  )
                else if (id === 13) star(10, -38, 1.45, accent)
                else oval(10, -37, id === 5 ? 9 : 6, id === 5 ? 14 : 6, id === 5 ? white : gold)
                break
              case 4:
                at(1, -14, 0, bell, 0.9)
                break
              case 8:
                path('M-6 12L9 -28M6 -23Q-6 -42 21 -48L16 -27Z', black, 4)
                break
              case 11:
              case 16:
                at(-5, -10, aim - 0.53, barrel, 0.62)
                break
              case 12:
              case 18:
                oval(6, -19, 14, 21, gold)
                oval(6, -19, 10, 16, white, 2)
                hatch(6, -26, 0.2)
                break
              case 19:
              case 25:
                path('M0 6Q-12 -19 3 -31Q26 -42 19 -17L10 -24Q3 -25 3 -17L10 -1Z', shade)
                break
              case 21:
                for (let j = 0; j < 3; j++)
                  oval(
                    4 + Math.sin(phase + (j * tau) / 3) * 14,
                    -34 + 19 * Math.cos(phase + (j * tau) / 3),
                    8,
                    8,
                    [accent, gold, white][j],
                  )
                break
              case 23:
                path('M-6 14L16 -42 16 -19Z', white)
                break
              case 24:
                flame(8, -13)
                break
            }
            glove(0, 0, -0.45, id === 2)
          })
        }
      })
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = c.createPattern(paper, 'repeat')
    c.translate((frame % 3) * 11, (frame % 3) * 7)
    c.fillRect(-54, -54, 224, 224)
  }
  return drawCel
})()
