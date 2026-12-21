// Visual rack may briefly contain a resolving pair. The save and solver
// always use the settled rack, even if the page closes mid-flight.
const Rack = (() => {
  const center = (i) => 117 + 42 * i
  const seat = 117
  let occupants = [],
    queue = [],
    latest = 0
  const lanes = [0, 0, 0]
  function contact() {
    return Math.max(0, latest - now)
  }
  function sync() {
    occupants = []
    queue = []
    latest = 0
    lanes.fill(0)
    const root = $('#rack')
    if (!root) return
    root.innerHTML = ''
    for (const t of run.tray) add(t, occupants.length)
    paint()
  }
  function paint() {
    $('#rack')?.classList.toggle('gold', !!profile.style[0])
    $('#rack')?.classList.toggle('warning', run.tray.length >= 3)
    for (const { t, el } of occupants) el.classList.toggle('hint', run.hint.includes(t.p))
  }
  function add(t, i) {
    $('#rack').insertAdjacentHTML('beforeend', tile(t.ink, center(i), seat, 41))
    const el = $('#rack').lastElementChild
    el.dataset.seated = t.p
    el.setAttribute('aria-label', faceNames[t.ink])
    const item = { el, t }
    occupants.splice(i, 0, item)
    return item
  }
  function shift() {
    occupants.forEach(({ el }, j) => {
      const x = center(j) - 20.5
      const d = parseFloat(el.style.left) - x
      if (!d) return
      el.style.left = x + 'px'
      anim(el, [{ translate: d + 'px 0' }, { translate: '0 0' }], 165)
    })
  }
  function fly(el, origin, x) {
    const dx = origin.x - x,
      dy = origin.y + 144 - seat
    const keys = [],
      curve = dx > 0 ? -1 : 1
    for (let i = 0; i <= 20; i++) {
      const u = i / 20,
        k = 1 - (1 - u) ** 1.7,
        arc = Math.sin(Math.PI * k)
      const a = dx * (1 - k) + curve * arc * Math.min(46, Math.abs(dy) * 0.29)
      const b = dy * (1 - k) - arc * Math.min(73, Math.abs(dy) * 0.46)
      const s = 1 + (origin.w / 41 - 1) * (1 - k) + 0.16 * arc
      keys.push({
        transform: 'translate(' + a + 'px,' + b + 'px) scale(' + s + ') rotate(' + curve * arc * 5 + 'deg)',
        offset: u,
      })
      if (!fast && !reduce && i > 0 && i < 20) {
        const echo = document.createElement('i')
        echo.className = 'wake'
        echo.style.cssText = pos(x + a, seat + b, s * 27, s * 46)
        $('#wake').append(echo)
        anim(
          echo,
          [
            { opacity: 0, scale: 0.4 },
            { opacity: 0.96, scale: 1, offset: 0.2 },
            { opacity: 0, scale: 0.14 },
          ],
          280,
          u * 390,
          'linear',
        )
        later(u * 390 + 285, () => echo.remove(), 'flight')
      }
    }
    anim(el, keys, 390, 0, 'linear')
    anim(
      el.querySelector('.body'),
      [{ scale: 1 }, { scale: '1.08 .89', offset: 0.3 }, { scale: 1 }],
      150,
      375,
    )
    const lit = document.createElement('i')
    lit.className = 'dock'
    lit.style.cssText = pos(x, seat, 43, 56)
    $('#wake').append(lit)
    anim(
      lit,
      [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.85, offset: 0.72 }, { opacity: 0 }],
      595,
    )
    later(595, () => lit.remove(), 'flight')
    later(
      385,
      () => {
        if (el.isConnected) Sound.play('tap', 1.33, 0.55)
      },
      'flight',
    )
  }
  function shatter(x, y, event) {
    if (fast) return
    Sound.play('pair', event.chain >= 2 ? 1.14 : 1)
    Sound.buzz(22)
    const layer = document.createElement('div')
    layer.className = 'layer'
    $('#foam').append(layer)
    // Reserve a distinct readable lane until its label fades.
    if (Math.max(...lanes) + 200 < now) lanes.fill(0)
    const lane = [1, 0, 2].sort((a, b) => lanes[a] - lanes[b])[0]
    const delay = Math.max(0, lanes[lane] - now)
    lanes[lane] = now + delay + 800
    layer.innerHTML =
      box('impact', x, y, 176, 125) + box('gain', 66 + 114 * lane, y + 62, 108, 38, '+' + event.delta)
    anim(
      layer.firstChild,
      [
        { opacity: 0, scale: 0.35 },
        { opacity: 1, scale: 1.16, offset: 0.21 },
        { opacity: 0, scale: 1.5 },
      ],
      340,
    )
    anim(
      layer.lastChild,
      [
        { opacity: 0, scale: 0.46 },
        { opacity: 1, scale: 1.15, offset: 0.22 },
        { opacity: 1, scale: 1, translate: '0 -10px', offset: 0.68 },
        { opacity: 0, translate: '0 -24px' },
      ],
      780,
      delay,
      'linear',
    )
    if (!reduce && !fast) {
      for (let i = 0; i < 31; i++) {
        const a = i * 2.399,
          r = 48 + ((i * 43) % 76),
          d = 560 + i * 17
        const piece = document.createElement('i')
        piece.className = 'shard'
        piece.style.cssText = pos(x + ((i * 13) % 69) - 34, y + ((i * 7) % 43) - 21, 4 + (i % 8), 6 + (i % 7))
        layer.append(piece)
        anim(
          piece,
          Array.from({ length: 13 }, (_, j) => {
            const t = j / 12
            return {
              transform:
                'translate(' +
                Math.cos(a) * r * t +
                'px,' +
                ((Math.sin(a) * 52 - 51) * t + (220 + r) * t * t) +
                'px) rotate(' +
                a * 12 * t +
                'deg) scale(' +
                (1 - t * t) +
                ')',
              opacity: Math.min(1, (1 - t) * 3),
            }
          }),
          d,
          0,
          'linear',
        )
      }
      burst(layer, x, y, 14)
    }
    for (const sel of ['#score', '#combo'])
      anim($(sel), [{ scale: 1.22, color: '#ffdd6b' }, { scale: 1 }], 325)
    later(1120 + delay, () => layer.remove(), 'flight')
  }
  function insert(t, event, from) {
    // Input settles immediately. Overflowing visuals lift into a short
    // holding arc until an older pair has actually landed and compressed.
    const wait = occupants.length >= 4 || queue.length
    const hold = wait ? document.createElement('div') : null
    if (hold) {
      hold.className = 'layer'
      hold.innerHTML = tile(t.ink, from.x, from.y + 144, from.w)
      $('#wake').append(hold)
      anim(
        hold.firstChild,
        [
          { translate: '0', scale: 1 },
          { translate: '0 -32px', scale: 0.91 },
        ],
        270,
      )
    }
    queue.push({ t, event, from, hold })
    latest = now + (event.mate ? 820 : 390) + (wait ? 530 * Math.ceil(queue.length / 2) : 0)
    drain()
  }
  function drain() {
    while (queue.length) {
      if (occupants.length >= 4) {
        const pair = occupants.filter((o) => o.finish).sort((a, b) => a.ready - b.ready)[0]
        if (!pair || pair.ready > now) return
        pair.finish()
        continue
      }
      const { t, event, from, hold } = queue.shift()
      const origin = hold ? rect(hold.firstChild) : from
      hold?.remove()
      launch(t, event, origin)
    }
  }
  function launch(t, event, from) {
    const mate = event.mate && occupants.find((o) => o.t.p === event.mate.p)
    const index = mate ? occupants.indexOf(mate) + 1 : occupants.length
    const item = add(t, index)
    shift()
    fly(item.el, from, center(index))
    paint()
    if (!mate) return
    const finish = () => {
      if (!occupants.includes(item)) return
      const x = center(occupants.indexOf(item)) - 21
      for (const o of [mate, item]) o.el.remove()
      occupants = occupants.filter((o) => o !== item && o !== mate)
      shift()
      shatter(x, seat, event)
    }
    item.finish = mate.finish = finish
    item.ready = mate.ready = now + 530
    later(530, drain, 'flight')
    for (const o of [mate, item]) {
      anim(o.el.querySelector('.wash'), [{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0.15 }], 390, 395)
      anim(o.el, [{ scale: 1 }, { scale: 0.95, offset: 0.58 }, { scale: 1.1 }], 345, 470)
    }
    later(
      820,
      () => {
        finish()
        drain()
      },
      'flight',
    )
  }
  function homeTransform(index, to) {
    return (
      'translate(' + (center(index) - to.x) + 'px,' + (seat - to.y - 144) + 'px) scale(' + 41 / to.w + ')'
    )
  }
  return { insert, paint, sync, homeTransform, contact }
})()
