// Pop battle effects use the same event clock as the painted cast. Coordinates
// are in board pixels. A shot's local +X follows the tangent of its trajectory.
const popFx = (() => {
  const ink = '#271932', paper = '#fffbee', gold = '#ffcf40'
  const team = side => performers.teams[side].coat
  const light = side => performers.teams[side].pale
  const glint = new Path2D('M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6Z')
  const burst = new Path2D('M-10-3L-4-4L-4-10L1-5L7-9L6-3L12-1L6 2L8 8L2 5L-2 11L-4 5L-11 6L-7 1Z')
  const flare = new Path2D('M0 0L3-5L5-2L12-4L9 0L13 3L6 2L5 6Z')
  const sweep = new Path2D('M-7-12Q18 0-7 12Q9 0-7-12Z')
  const puff = new Path2D('M-6 4C-12 2-10-5-5-5C-3-11 5-9 6-4C13-2 9 6 4 5Q-2 9-6 4Z')
  const arrow = new Path2D('M7 0L1-3V-1H-5L-8-3L-7 0L-8 3L-5 1H1V3Z')
  const hook = new Path2D('M-7-2H0Q7-2 3-6L1-4L0-11L7-9L5-8Q13 2 0 2H-7Z')

  function mark(c, shape, fill, width = 1) {
    c.fillStyle = fill
    c.fill(shape)
    if (width) {
      c.strokeStyle = ink
      c.lineWidth = width
      c.lineJoin = 'round'
      c.stroke(shape)
    }
  }
  function oval(c, x, y, w, h, fill, edge, width = 1) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = width
      c.stroke()
    }
  }
  function stamp(c, path, x, y, size, fill, width) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    mark(c, path, fill, width)
    c.restore()
  }
  function sparkle(c, x, y, size) {
    stamp(c, glint, x, y, size / 12, paper, 1.2)
  }
  function shadow(c, radius, lift) {
    // The core recedes on a jump. Keep the outer edge inside the same footprint.
    oval(c, 0, 1, radius, 3.7, '#55342b32')
    const contact = Math.max(0, 1 - lift / 30)
    if (contact) oval(c, 0, .6, radius * .74 * contact, 2.4 * contact, '#46243936')
  }
  function claw(c, x, y, angle) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    mark(c, hook, gold, 1.3)
    c.restore()
  }
  function shot(c, p, distance) {
    const { side, base, art } = p.u
    const id = performers.base(art ?? U[base]?.art)
    const tint = team(side)
    if (id === 1 || id === 18 || id === 20) {
      stamp(c, arrow, 0, 0, id === 1 ? 1 : .8, id === 20 ? '#c7ff44' : tint, .85)
      return
    }
    const tail = Math.min(distance, id === 11 ? 17 : 11)
    if (tail > 0) {
      c.globalAlpha = .8
      c.beginPath()
      c.moveTo(-tail, 0)
      c.quadraticCurveTo(-tail * .38, -2.7, 0, -2.7)
      c.lineTo(0, 2.7)
      c.quadraticCurveTo(-tail * .38, 2.7, -tail, 0)
      c.fillStyle = light(side)
      c.fill()
      c.globalAlpha = 1
    }
    if (id === 4 || id === 21) {
      const r = id === 4 ? 4.6 : 3.8
      oval(c, 0, 0, r, r, '#36354e', ink, .9)
      oval(c, 1, -1.6, 1.45, 1.1, paper)
      if (id === 21) stamp(c, glint, -4, -3, .58, gold, 1)
    } else if (id === 13 || id === 19) {
      c.rotate(p.age * 12)
      mark(c, glint, id === 13 ? gold : '#ff76bd')
    } else if (id === 24) {
      stamp(c, flare, 4, 0, -1, '#ff8842')
      oval(c, 0, 0, 3, 2.5, gold)
    } else {
      const r = id === 16 ? 2.3 : 3.3
      oval(c, 0, 0, r, r, id === 16 ? gold : tint, ink, .95)
      oval(c, .24 * r, -.35 * r, .35 * r, .29 * r, paper)
    }
  }

  // A brief paper flash, then separate puffs and curled confetti. Their
  // motion is derived from the event, including on pause and style changes.
  function confetti(c, e, k, count, radius) {
    const seed = e.x * .31 + e.y * .17
    for (let i = 0; i < count; i++) {
      const a = seed + i * 2.4
      const r = radius * (.7 + .3 * Math.sin(a * 3)) * (1 - (1 - k) ** 3)
      c.save()
      c.translate(Math.cos(a) * r, Math.sin(a) * r * .76 - radius * k * (1.7 - 2.2 * k))
      c.rotate(a + (i % 2 ? -8 : 8) * k)
      c.fillStyle = i % 3 === 0 ? gold : i % 3 === 1 ? team(e.side) : paper
      c.fillRect(-2, -1, 4 * (1 - k * .6), 1.9 * Math.cos(k * 10 + i))
      c.restore()
    }
  }
  function boom(c, e, k) {
    const radius = Math.min(48, e.n)
    const wave = Math.min(1, k * 3.2)
    if (wave < 1) {
      const r = radius * (1 - (1 - wave) ** 2)
      oval(c, 0, 0, r, .78 * r, null, paper, 3 * (1 - wave))
      c.save()
      c.translate(0, -4)
      const size = radius / 16 * Math.sin(Math.sqrt(wave) * Math.PI)
      stamp(c, burst, 0, 0, size, '#ff8738', .65)
      stamp(c, burst, 0, 0, size * .75, gold, 0)
      stamp(c, burst, 0, 0, size * .48, paper, 0)
      c.restore()
    }
    if (k > .12 && k < .72) {
      const q = (k - .12) / .6
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + e.x
        const r = radius * (.38 + q * .55) * (.92 + .15 * Math.sin(a * 3))
        stamp(c, puff, Math.cos(a) * r, Math.sin(a) * r * .65 - q * 12,
          Math.sin(q * Math.PI) * .8, paper, .9)
      }
    }
    confetti(c, e, k, 10, radius)
  }
  function zone(c, z) {
    c.save()
    c.translate(z.x, z.y)
    if (z.mine) {
      oval(c, 0, 2, 9, 4, team(z.side), ink)
      sprite(54, 0, -2, 16)
    } else {
      c.globalAlpha *= Math.min(1, z.age * 9, (3 - z.age) * 4)
      oval(c, 0, 0, 38, 27, '#8143c054', '#632f8ca8', 1.3)
      for (let j = 0; j < 4; j++) {
        const k = (z.age * 1.6 + j * .37) % 1
        const r = 2.6 * Math.sin(k * Math.PI)
        oval(c, Math.cos(j * 2.5) * 27, Math.sin(j * 2.5) * 14 - k * 8, r, r, '#e2c4ff', '#73469c', .8)
      }
    }
    c.restore()
  }
  const events = {
    boom,
    impact(c, e, k) {
      c.translate(0, -4)
      c.rotate(e.n)
      c.translate(-5, 0)
      const size = (.54 + .045 * e.b) * (1 - k * k)
      stamp(c, burst, 0, 0, size, gold)
      stamp(c, burst, 0, 0, size * .62, paper, 0)
      for (const j of [-1, 1])
        sparkle(c, 4 + k * 8, j * (4 + k * 7), 6 * (1 - k))
    },
    muzzle(c, e, k) {
      if (k > .62) return
      c.rotate(e.n)
      const size = .86 * (1 - k / .62)
      stamp(c, flare, 0, 0, size, gold, .9)
      stamp(c, flare, 0, 0, size * .64, paper, 0)
    },
    slash(c, e, k) {
      c.translate(0, -4)
      c.rotate(e.n + Math.PI - 1.1 + 2.2 * k)
      c.translate(6, 0)
      c.scale(1 - k * k, 1)
      mark(c, sweep, paper, .85)
    },
    fall(c, e, k) {
      const q = Math.min(1, k * 2)
      if (q === 1 || e.b?.burst) return
      c.translate(Math.cos(e.n) * q * 14, -5 + Math.sin(e.n) * q * 12 - 12 * Math.sin(q * Math.PI))
      c.rotate((e.side ? -1 : 1) * q * 2.5)
      if (e.side) c.scale(-1, 1)
      sprite(e.art, 0, 0, 21 * (1 - q), 21 * (1 - q), e.side)
    },
    smoke(c, e, k) {
      if (k > .74) return
      const q = k / .74
      c.globalAlpha *= 1 - q * q
      if (q < .55) stamp(c, puff, 0, -q * 13, .75 * Math.sin(q * Math.PI / .55), light(e.side))
      confetti(c, e, q, 4, 19)
    },
    spark(c, e, k) {
      for (let j = 0; j < 3; j++) {
        c.rotate(2.094)
        sparkle(c, 8 + 8 * k, 0, 9 * (1 - k * k))
      }
    },
    beam(c, e, k) {
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(e.b.x - e.x, e.b.y - e.y)
      c.strokeStyle = team(e.side)
      c.lineWidth = 5 * (1 - k)
      c.stroke()
      c.strokeStyle = paper
      c.lineWidth = 2 * (1 - k)
      c.stroke()
    },
  }
  return { shot, events, zone, sparkle, claw, shadow }
})()
