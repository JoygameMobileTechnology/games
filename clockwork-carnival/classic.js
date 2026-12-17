// Original painted portraits and team-specific battle sheets.
const classicCast = (() => {
  function load(name) {
    const image = new Image()
    image.src = 'art/' + name + '.webp'
    return image
  }
  const friendAtlas = load('friends'),
    rivalAtlas = load('rivals'),
    finale = [load('finale'), load('finaleR')]
  const ready = Promise.all([friendAtlas, rivalAtlas, ...finale].map((image) => image.decode()))
  function icon(i, w, rival) {
    const last = i >= 96,
      extra = i >= 64
    const name = last ? (rival ? 'finaleR' : 'finale') : rival ? 'rivals' : extra ? 'encore' : 'toys'
    const cols = last ? 5 : 8,
      rows = last ? 5 : extra && !rival ? 4 : 8
    const j = last ? i - 96 : extra ? i - (rival ? 32 : 64) : i
    return `<i class="art" style="--size:${w}px;background:url(art/${name}.webp) ${((j % cols) * 100) / (cols - 1)}% ${(Math.floor(j / cols) * 100) / (rows - 1)}% / ${cols * 100}% ${rows * 100}% no-repeat"></i>`
  }
  function still(c, i, x, y, w, h, side) {
    c.save()
    c.translate(x - w / 2, y - h / 2)
    c.scale(w / 64, h / 64)
    toyLayer(c, { art: i, side: +(side === 1) }, 0, 0, 64, 64)
    c.restore()
  }
  // Rig the painted atlas in native 64px cell coordinates. The axle and trunnion
  // stay on the chassis while the barrel tracks targets independently of facing.
  function toyLayer(c, u, x, y, w, h, dx = x, dy = y) {
    let i = u.art >= 64 ? u.art - 32 : u.art
    if (u.art >= 96) {
      const i = u.art - 96,
        k = 200 / 64
      c.drawImage(
        finale[u.side],
        (i % 5) * 200 + x * k,
        ((i / 5) | 0) * 200 + y * k,
        w * k,
        h * k,
        dx,
        dy,
        w,
        h,
      )
      return
    }
    c.drawImage(u.side ? rivalAtlas : friendAtlas, (i % 8) * 64 + x, (i >> 3) * 64 + y, w, h, dx, dy, w, h)
  }
  function cannon(c, u, wind, attack) {
    if (u.aimY > 0) {
      toyLayer(c, u, 0, 30, 48, 34)
      toyLayer(c, u, 0, 12, 19, 20)
    }
    c.save()
    c.translate(32, 25)
    c.rotate(Math.atan2(u.aimY, u.aimX * u.face) + 0.47 - wind * 0.08)
    c.translate(-23 - attack * 12 + wind * 3, -28)
    toyLayer(c, u, 21, 0, 43, 31)
    c.restore()
    if (u.aimY <= 0) {
      toyLayer(c, u, 0, 30, 48, 34)
      toyLayer(c, u, 0, 12, 19, 20)
    }
    c.save()
    c.translate(15, 49)
    c.rotate(u.stride * 0.66)
    c.beginPath()
    c.arc(0, 0, 12, 0, Math.PI * 2)
    c.clip()
    toyLayer(c, u, 3, 37, 24, 24, -12, -12)
    c.restore()
  }
  function stridePose(c, u, walk, wind, attack) {
    const step = u.moving || u.drift > 0 ? walk : 0
    // Offset each foot while keeping the boots attached below the coat.
    for (let leg of [-1, 1]) {
      c.save()
      c.translate(32 + leg * 15, 44)
      c.rotate(0.36 * step * leg)
      c.translate(-32 - leg * 15, -44 - Math.max(0, step * leg) * 5)
      toyLayer(c, u, leg === 1 ? 32 : 0, 43, 32, 21)
      c.restore()
    }
    c.save()
    c.translate(30, 45)
    c.rotate(-0.36 * wind + attack * 0.54 + step * 0.085)
    c.translate(-30, -45)
    toyLayer(c, u, 0, 0, 64, 48)
    if (u.base === 0) {
      c.translate(46 + attack * 9 - 4 * wind, 44)
      c.rotate(attack * 0.4 - wind * 0.32)
      c.beginPath()
      c.ellipse(0, 0, 15, 18, 0.3, 0, Math.PI * 2)
      c.clip()
      toyLayer(c, u, 30, 25, 34, 39, -16, -19)
    }
    c.restore()
  }
  function draw(c, u, walk, wind, attack, t) {
    const gun = u.base === 1,
      ranged = u.range > 40,
      size = 64
    c.save()
    if (u.type === 14) {
      c.translate(32, 32)
      c.rotate(0.23 * Math.sin(t * 28 + u.uid))
      still(c, u.art, 0, 0, size + 1, size + 3 * Math.sin(t * 39 + u.uid), u.side)
    } else if (gun || (!ranged && u.base !== 3 && u.base !== 19)) {
      if (gun) cannon(c, u, wind, attack)
      else stridePose(c, u, walk, wind, attack)
    } else {
      c.translate(32, 32)
      c.rotate(
        (ranged ? u.aimY * 0.58 : 0) +
          walk * (u.moving || u.drift > 0 ? 0.17 : 0.048) -
          wind * 0.24 +
          attack * 0.33,
      )
      c.translate(-32, -32)
      toyLayer(c, u, 0, 33, 64, 31)
      c.translate(25, 35)
      c.rotate(-wind * 0.21 + attack * 0.23 + walk * 0.05)
      c.translate(-25 - attack * 5, -35)
      toyLayer(c, u, 0, 0, 64, 40)
    }
    c.restore()
    if (u.tier > 0) sprite(u.tier === 2 ? 39 : 60, 26, 10, 14)
  }
  return { ready, icon, draw, still }
})()
