// Only the frame buffers and the battle/portrait interface are shared.
// Each style supplies its own silhouettes and motion curves.
function cartoonCast(mode, drawCel) {
  const sheets = new Map(),
    tau = Math.PI * 2
  // Cache held poses at battle resolution. Reuse the oldest backing store so
  // crowded rounds cannot continuously allocate GPU canvases.
  function render(i, side, frame, moving = false, wind = 0, hit = 0, aim = -0.24, size = 96, area = 140) {
    const id = performers.base(i)
    const tier = i >= 118 ? 0 : i >= 92 ? 2 : i >= 28 ? 1 : 0
    const key = [i, side, frame, moving, wind, hit, aim, area].join('/')
    if (!sheets.has(size)) sheets.set(size, new Map())
    const cache = sheets.get(size)
    if (cache.has(key)) return cache.get(key)
    let canvas
    if (cache.size >= (size === 96 ? 420 : 24)) {
      const oldest = cache.keys().next().value
      canvas = cache.get(oldest)
      cache.delete(oldest)
    } else {
      canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
    }
    const c = canvas.getContext('2d')
    c.clearRect(0, 0, size, size)
    c.save()
    // Leave a bleed around live poses for swinging pikes and recoiling barrels.
    c.scale(size / area, size / area)
    c.translate((area - 128) / 2, (area - 128) / 2)
    drawCel(c, id, side, frame, moving, wind, hit, aim, tier)
    c.restore()
    cache.set(key, canvas)
    return canvas
  }
  function icon(i, w, rival) {
    const res = w > 95 ? 320 : w > 48 ? 160 : 96
    return `<i class="art" style="--size:${w}px;background:none"><canvas aria-hidden="true" data-mode="${mode}" data-cel="${i}" data-red="${+rival}" width="${res}" height="${res}"></canvas></i>`
  }
  function portrait(el, i, side, frame) {
    const small = el.width === 96
    if (el.painted && small) return
    if (!small) {
      const box = el.getBoundingClientRect()
      if (box.bottom < 0 || box.top > innerHeight) return
    }
    const c = el.getContext('2d')
    c.clearRect(0, 0, el.width, el.height)
    c.drawImage(render(i, side, small ? 0 : (frame + i * 3) % 48, false, 0, 0, -0.24, el.width), 0, 0)
    el.painted = true
  }
  function still(c, i, x, y, w, h, side) {
    c.drawImage(render(i, +(side === 1), 0), x - w / 2, y - h / 2, w, h)
  }
  function draw(c, u, walk, wind, attack, t) {
    const moving = !!(u.moving || u.drift > 0)
    const frame = moving
      ? ((Math.round(((u.stride + u.uid * 7) * 10) / tau) % 10) + 10) % 10
      : (Math.floor(t * 12) + u.uid * 3) % 48
    const angle = Math.atan2(u.aimY, u.aimX * u.face)
    const aim = u.range > 40 || u.base === 1 ? Math.round(angle * 7) / 7 : 0
    const cel = render(
      u.art,
      u.side,
      frame,
      moving,
      Math.round(wind * 4) / 4,
      Math.round(attack * 4) / 4,
      aim,
      96,
      180,
    )
    c.drawImage(cel, -13, -10, 90, 90)
  }
  return { icon, still, draw, portrait }
}
