// Local space is right handed, Unity z reflected. HUD and flight distances use the 320-wide capture.
const T = THREE,
  V = T.Vector3,
  Q = T.Quaternion,
  PI = Math.PI,
  rad = PI / 180,
  clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (t) => (t = clamp(t)) * t * (3 - 2 * t)
const euler = ([x, y, z]) => new Q().setFromEuler(new T.Euler(-x * rad, -y * rad, z * rad, 'YXZ'))
const key = (x, y, z) => x + y * 128 + z * 16384,
  offsets = [1, -1, 128, -128, 16384, -16384],
  axes = offsets.map((_, i) => new V().setComponent(i >> 1, i % 2 ? -1 : 1))
const profile = () => ({
  level: 1,
  cleared: 0,
  gold: ECON['wallet-play'],
  stock: [0, 0, 0],
  life: 5,
  date: Date.now(),
  regen: Date.now(),
  fast: false,
  seen: {},
  music: true,
  sound: true,
  buzz: true,
  name: 'Player_1108',
  avatar: 15,
  frame: 0,
  style: 0,
  badge: 0,
  wins: 0,
  failed: false,
  lang: 'English',
})
const saveKey = 'pocket-purrs-v1',
  read = (id = saveKey) => {
    try {
      const player = JSON.parse(localStorage.getItem(id)) || profile()
      // Preserve progress and map portraits from the original theme.
      if (player.avatar === 'cat') player.avatar = 'comet'
      if (player.avatar === 'specs') player.avatar = 'santa'
      return player
    } catch {
      return profile()
    }
  },
  persist = (p, id = saveKey) => {
    try {
      localStorage.setItem(id, JSON.stringify(p))
    } catch {}
  }
function award(p, l, id) {
  if (p.cleared >= l) return 0
  if (!p.failed) p.wins++
  p.failed = false
  p.gold += 20
  p.cleared = l
  p.level = Math.min(l + 1, 25)
  persist(p, id)
  return 20
}
function curve(name, t) {
  const keys = CURVES['bf_beereturnconfigdata-' + name + 'curve']
  t = clamp(t)
  let i = 1
  while (i < keys.length - 1 && t > keys[i].time) i++
  let a = keys[i - 1],
    b = keys[i],
    h = b.time - a.time,
    u = (t - a.time) / h
  return mix(a.value, b.value, smooth(u)) + h * u * (1 - u) * (a.outSlope * (1 - u) - b.inSlope * u)
}
class Board {
  constructor(n, signal = () => {}) {
    this.n = n
    this.data = LEVELS[n - 1]
    this.signal = signal
    this.seed = n * 5667
    this.time = this.wait = this.auto = this.seq = this.revives = this.speedKick = 0
    this.q = euler([24.2, 0, 0])
      .multiply(euler([-75, 90, -60]))
      .multiply(euler(this.data.modelEuler))
    if (n === 1) this.q.premultiply(euler([0, 148, 0]))
    if (n === 2) this.q.premultiply(euler([-15, 16, 0]))
    if (n === 4) this.q.premultiply(euler([-4, 14, -11]))
    if (n === 7) this.q.premultiply(euler([0, 8, 0]))
    this.height = 711
    this.drag = new V()
    this.manual = 0
    this.zoom = 1
    this.expand = -1
    this.num = this.data.slotBaseCount
    this.docks = []
    this.flights = []
    this.end = ''
    this.pop = []
    this.latest = -1
    this.noFire = false
    const vox = this.data.voxels,
      center = [0, 1, 2].map((i) => {
        const a = vox.map((b) => b[i])
        return (Math.max(...a) + Math.min(...a)) / 2
      })
    this.suction = []
    const mobile =
      typeof navigator !== 'undefined' && (navigator.deviceMemory <= 3 || navigator.hardwareConcurrency <= 4)
    this.cap = mobile ? 60 : 120
    this.probes = 0
    this.crawls = 0
    this.grid = new Set()
    this.colors = {}
    this.all = vox.map(([x, y, z, c], i) => {
      let v = { p: new V(x - center[0], y - center[1], center[2] - z), k: key(x, y, -z), c, i }
      this.grid.add(v.k)
      ;(this.colors[c] ??= []).push(v)
      return v
    })
    // Capture settled height before any tumble, zoom or camera movement.
    // Shallow camera tilt should not unzip a horizontal layer. Use the
    // projected row center for nearly upright models, including inverted Y.
    const up = new V(0, 1, 0).applyQuaternion(this.q.clone().invert())
    const vertical = axes.find((axis) => axis.dot(up) > 0.97)
    const heights = this.all.map((v) => (vertical ? v.p.dot(vertical) * vertical.dot(up) : v.p.dot(up)))
    const bottom = Math.min(...heights),
      span = Math.max(...heights) - bottom || 1
    this.all.forEach((v, i) => (v.dropAt = (1.25 * (heights[i] - bottom)) / span))
    this.scale =
      161 /
      Math.max(
        ...this.all.map((v) =>
          Math.hypot(Math.abs(v.p.x) + 0.5, Math.abs(v.p.y) + 0.5, Math.abs(v.p.z) + 0.5),
        ),
      )
    this.stacks = this.data.stacks.map((col, x) =>
      col.map(([c, count, base, hidden, reveal, ice, pair, bond, member, links], row) => ({
        c,
        count,
        base,
        hidden: !!hidden && !reveal && row > 0,
        ice,
        initialIce: ice,
        pair,
        member,
        links,
        x,
        row,
        ready: 0,
        next: 0,
        slot: -1,
      })),
    )
    this.hasLinks = this.queue.some((b) => b.pair)
    this.columns = this.stacks.map((_, i) => ({ to: i - (this.stacks.length - 1) / 2 }))
    if (n === 2) {
      for (let c of [1, 2, 3, 1, 2]) this.send(this.stacks[c - 1][0], false, true)
      // The second spool in column one joins the prefill after the lead pair.
      this.docks[3].next += 0.47
    }
  }
  rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  get queue() {
    return this.stacks.flat()
  }
  get free() {
    return this.num - this.docks.filter((b) => b.slot < this.num).length
  }
  group(b, glove = false) {
    if (!b || b.ice || this.end || b.slot >= 0) return []
    const g = [b]
    if (b.pair) {
      const members = this.queue.filter((o) => o.pair === b.pair)
      // Enter a linked run at its leading endpoint even on a middle tap.
      const start = members.find((o) => o.member === 0)
      if (start) g[0] = start
      for (const source of g) {
        for (const index of source.links) {
          const link = members.find((o) => o.member === index)
          if (link && !g.includes(link)) g.push(link)
        }
      }
      for (const o of members) if (!g.includes(o)) g.push(o)
    }
    if (
      g.length > this.free ||
      g.some(
        (o) =>
          o.ice ||
          (o.row >= (glove ? 5 : 1) &&
            (!b.pair || glove || this.stacks[o.x].slice(0, o.row).some((k) => k.pair !== b.pair))),
      )
    )
      return []
    return g
  }
  legal() {
    return this.stacks.some((s) => this.group(s[0]).length)
  }
  pack() {
    let i = 0
    for (let b of this.docks.filter((o) => o.slot < this.num).sort((a, b) => a.slot - b.slot)) {
      if (b.slot !== i) b.slide = { from: b.slot, time: this.time }
      b.slot = i++
    }
  }
  column(x) {
    const c = this.columns[x]
    return c.at == null ? c.to : mix(c.from, c.to, smooth((this.time - c.at) / 0.19))
  }
  reveal(melt) {
    const live = this.stacks.flatMap((s, i) => (s.length ? [i] : []))
    live.forEach((x, i) => {
      const to = i - (live.length - 1) / 2
      if (this.columns[x].to !== to) this.columns[x] = { from: this.column(x), to, at: this.time }
    })
    let wave = 0
    for (let s of this.stacks)
      s.forEach((b, i) => {
        if (b.ice && b.ice <= melt) this.signal('thaw', b)
        b.ice = Math.max(0, b.ice - melt)
        if (i !== b.row) {
          b.was = b.row
          b.shift = this.time
          b.row = i
        }
        if (!i && b.hidden) {
          b.hidden = false
          b.flip = this.time + 0.02 * wave++
          this.signal('reveal', b)
        }
      })
    this.wait = 0
    this.auto = this.time + 0.4
    if (!this.queue.length && this.latest < 0) {
      this.latest = this.time
      this.signal('depart')
    }
  }
  send(b, glove = false, pre = false) {
    let g = this.group(b, glove)
    if (!g.length) {
      if (b) b.reject = this.time
      this.signal('error')
      return false
    }
    if (g.length > 1) this.pack()
    g.forEach((o, i) => {
      let slot = 0
      while (this.docks.some((d) => d.slot === slot)) slot++
      o.slot = slot
      o.from =
        o.row + (o.shift == null ? 0 : (o.was - o.row) * (1 - smooth((this.time - o.shift - 0.08) / 0.2)))
      o.originX = this.column(o.x)
      o.hidden = false
      o.glove = glove
      o.start = pre ? -1 : this.time + i * 0.04
      o.ready = pre ? 0 : o.start + (glove ? 0.7 : 0.34)
      o.next = o.ready + (g.length > 1 ? 0.076 - i * 0.018 : 0.068 + slot * 0.05)
      this.docks.push(o)
      this.stacks[o.x].splice(this.stacks[o.x].indexOf(o), 1)
    })
    this.reveal(g.length)
    if (!pre) this.signal('hop', b)
    return true
  }
  add() {
    if (this.num >= 6) return false
    this.num++
    this.expand = this.time
    this.wait = 0
    return true
  }
  clear(c) {
    if (!this.colors[c]?.some((v) => !v.gone && !v.claim)) return false
    const removed = this.queue.filter((b) => b.c === c).length
    this.stacks = this.stacks.map((s) => s.filter((o) => o.c !== c))
    this.docks = this.docks.filter((b) => b.c !== c)
    let stagger = 0
    this.magnetStart = this.time
    const targets = this.colors[c].filter((v) => !v.claim && !v.gone)
    for (let v of targets) {
      v.claim = true
      v.suck = this.time + 0.35 + Math.min(0.0214, 0.714 / targets.length) * stagger++
      this.suction.push(v)
    }
    this.reveal(removed)
    this.signal('bonus')
    return true
  }
  revive() {
    const extra = this.docks.filter((o) => o.slot >= 6)
    let movable = this.docks.filter((o) => o.slot < 6).slice(0, Math.min(3, 6 - extra.length))
    let i = 6
    for (let b of movable) {
      while (extra.some((o) => o.slot === i)) i++
      b.rescue = { from: b.slot, time: this.time + (i - 6) * 0.04 }
      b.slot = i++
    }
    this.end = ''
    this.defeatAt = null
    if (!movable.length || !this.legal()) this.queue.forEach((b) => (b.ice = 0))
    this.revives++
    this.wait = 0
  }
  rotate(x, y) {
    this.drag.x += x * 0.35
    this.drag.y += y * 0.3
    this.manual = 1.2
    this.turned = true
    this.wait = 0
  }
  // Trace from voxel center to the camera through the occupied lattice.
  ray(v, d, face = -1) {
    let x = 0.5 / Math.abs(d.x),
      y = 0.5 / Math.abs(d.y),
      z = 0.5 / Math.abs(d.z),
      dx = x * 2,
      dy = y * 2,
      dz = z * 2,
      k = v.k
    // The center of a step can be hidden while its top face is fully visible.
    // Cast from just inside the selected face on linked, stepped shells.
    if (Number.isInteger(face) && face >= 0) {
      if (face < 2) x *= 0.04
      else if (face < 4) y *= 0.04
      else z *= 0.04
    }
    for (let i = 0; i < 68; i++) {
      if (x < y && x < z) {
        k += Math.sign(d.x)
        x += dx
      } else if (y < z) {
        k += Math.sign(d.y) * 128
        y += dy
      } else {
        k += Math.sign(d.z) * 16384
        z += dz
      }
      if (this.grid.has(k)) return false
    }
    return true
  }
  // Grid keys and normals share the same reflected Z. A reservation is
  // always solid until release, including when multiple spools work.
  face(v, d, local = false) {
    if (v.gone || !this.grid.has(v.k)) return -1
    let best = local ? -2 : 0,
      face = -1
    for (let i = 0; i < 6; i++) {
      let w = axes[i].dot(d)
      if (w > best && !this.grid.has(v.k + offsets[i])) {
        best = w
        face = i
      }
    }
    return face >= 0 && (local || this.ray(v, d, this.hasLinks || this.n === 2 ? face : -1)) ? face : -1
  }
  inView(v) {
    const s = this.scale * this.zoom * Math.min(1, (this.height - 331) / 336)
    if (this.zoom <= 1) return true // the fitted sphere is entirely on screen
    const p = v.p.clone().applyQuaternion(this.q).multiplyScalar(s)
    const y = (this.height - 180) / 2 - p.y
    return Math.abs(p.x) <= 192 && y >= -0.1 * this.height && y <= 1.1 * this.height
  }
  find(c, d, local = false) {
    for (const v of this.colors[c]) {
      if (v.claim || v.gone || !this.inView(v)) continue
      let face = this.face(v, d, local)
      if (face >= 0 && (!local || this.corridor(v, d))) {
        v.face = face
        return v
      }
    }
  }
  // Probe two headings per step. Only use the short crawl window after
  // both full reveal turns, and never carry a waiver to another dispatch.
  probe() {
    if (this.wait < 3 || this.probes >= 24) return
    for (let i = 0; i < 2; i++) {
      let angle = (this.probes++ * PI) / 12
      let d = new V(Math.sin(angle), 0, Math.cos(angle)).applyQuaternion(this.q.clone().invert())
      if (!this.hasView && this.docks.some((b) => this.find(b.c, d))) this.hasView = d
    }
  }
  // Route from an open neighbour to a patch of visible sky. Breadth
  // first keeps each turn between adjacent empty grid cells, even in a
  // deep bore. A sealed cavity stays reserved until it opens.
  corridor(v, d) {
    let seen = new Set([v.k]),
      nodes = [{ k: v.k, p: v.p, parent: null }]
    for (let i = 0; i < nodes.length && i < 4000; i++) {
      let node = nodes[i]
      if (i && this.ray(node, d)) {
        let path = []
        for (let u = node; u.parent; u = u.parent) path.unshift(u.p)
        return { face: node.face, path }
      }
      for (let j = 0; j < 6; j++) {
        const k = node.k + offsets[j]
        if (seen.has(k) || this.grid.has(k)) continue
        seen.add(k)
        nodes.push({ k, p: node.p.clone().add(axes[j]), face: node.face ?? j, parent: node })
      }
    }
  }
  contact(a, d) {
    let face = this.inView(a.v) ? this.face(a.v, d) : -1
    if (face < 0) {
      const other = this.find(a.v.c, d)
      if (other) {
        // Keep the original launch and its one debit. Travel across the
        // open shell toward a new match before attempting another wrap.
        const prev = a.v
        prev.claim = false
        a.v = other
        other.claim = true
        a.scanned = false
        a.approach = null
        a.route = null
        a.retarget = { p: prev.p, at: a.t }
        a.out = a.t + clamp(prev.p.distanceTo(other.p) * 0.065, 0.24, 0.94)
        a.pick = a.out + 0.5
        return false
      }
      // Once attached, a turn may hide the cell. Follow the local surface
      // around the back instead of tunnelling through an occupied neighbor.
      const route = this.corridor(a.v, d)
      if (!route) {
        a.out = a.t + 0.25
        a.pick = a.out + 0.5
        a.retarget = { p: a.v.p, at: a.t }
        return false
      }
      face = route.face
      a.route = route.path
      if (!a.crawl) {
        a.crawl = true
        this.crawls++
        if (!this.inView(a.v)) this.offscreenCrawls = (this.offscreenCrawls || 0) + 1
      }
    } else a.route = null
    a.v.face = face
    return true
  }
  dispatch(b, v) {
    v.claim = true

    let r = this.rand(),
      a = this.rand(),
      p = v.p.clone().applyQuaternion(this.q).multiplyScalar(this.scale)
    let side = p.x + 100 * (r - 0.5) > 0 ? 1 : -1
    let out = clamp((205 - p.y) / 143 + (this.docks.length === 1 ? 0.78 : 0.68) + 0.7 * a, 1.65, 3.6)
    // Several active sockets shorten the launch fan before the dive.
    out -= 0.55 * clamp((this.docks.length - 1) / 2)
    // Shorter fan for the lead end of linked runs.
    if (b.pair) out -= Math.max(0, 0.1 - b.slot * 0.05)
    let f = {
      id: ++this.seq,
      v,
      slot: b.slot,
      origin: this.num,
      spread: smooth((this.time - this.expand) / 0.16),
      side,
      r,
      a,
      out,
      t: 0,
      pick: out + 0.46 + 0.08 * r,
      hold: false,
    }
    b.lastLaunch = this.time
    this.flights.push(f)
    // Serialized remaining-percent bands. Sample a sparse flourish without
    // consuming the physics random stream, extra slots, or additional cells.
    const remaining = 100 * (1 - f.id / this.all.length)
    const band = remaining >= 20 && remaining < 50 ? 1 : remaining >= 10 && remaining < 20 ? 2 : 0
    if (
      band &&
      this.all.length >= 20 &&
      f.id - (this.lastSketch || 0) > 8 &&
      this.time >= (this.nextSketch || 0) &&
      this.flights.length < 80
    ) {
      this.sketches ??= [0, 0, 0]
      const quota = band + ((this.n + band) % (2 + band))
      if (this.sketches[band] < quota) {
        this.sketches[band]++
        this.lastSketch = f.id
        this.nextSketch = this.time + 3
        f.sketch = true
      }
    }
    this.signal('launch', f)
    this.wait = 0
    if (!--b.count) {
      this.docks.splice(this.docks.indexOf(b), 1)
      b.death = this.time
      this.pop.push(b)
    }
  }
  tick(dt = 1 / 60, targeting = false) {
    if (this.end) return
    this.time += dt
    this.manual -= dt
    if (this.defeatAt && (this.wait < 10 || targeting || this.legal())) this.defeatAt = null
    let seek = this.wait > 3,
      response = this.response ?? 0.24,
      dx = this.drag.x * response,
      dy = this.drag.y * response
    this.drag.x -= dx
    this.drag.y -= dy
    if (this.manual <= 0) {
      // Keep the cup's long axis steady after a drag. Yaw around
      // the handle until an active search needs the camera axes.
      if (this.n === 2 && this.turned && !seek) this.q.multiply(euler([0, 10 * dt, 0]))
      else
        dx +=
          (seek && this.wait < 7
            ? 180
            : seek && this.wait < 10 && !this.legal()
              ? 360
              : this.n === 1 || this.n === 7
                ? -10
                : 10) * dt
      if (seek && !this.hasView && this.wait < 7) dy += Math.cos((this.wait - 3) * PI) * 175 * dt
    }
    this.q.premultiply(euler([-dy, -dx, 0])).normalize()
    for (let i = this.pop.length - 1; i >= 0; i--) {
      let b = this.pop[i]
      if (this.time - b.death > 0.39) {
        this.signal('burst', b)
        this.pop.splice(i, 1)
      }
    }
    if (targeting || this.pop.length) this.auto = this.time + 0.4
    if (!targeting && this.time >= this.auto) {
      let q = this.queue
      if (q.length && q.length <= this.free) {
        let a = this.stacks.find((s) => this.group(s[0]).length)
        if (a) this.send(a[0])
      }
      this.auto = this.time + 0.4
    }
    const dir = new V(0, 0, 1).applyQuaternion(this.q.clone().invert())
    if (this.suction.length) {
      this.suction = this.suction.filter((v) => {
        if (this.time < v.suck + 0.357) return true
        v.gone = true
        this.grid.delete(v.k)
        this.signal('sweep', v)
        return false
      })
      this.wait = 0
    }
    const f = this.flights
    for (let i = f.length - 1; i >= 0; i--) {
      let a = f[i]
      // Close the last gap along the same path. Keep the full pull and cuff
      // durations. No instant teleport or removal of actors still in flight.
      let step = dt
      if (a.hold && !this.grid.size && a.t >= a.pick + 0.23 && a.t < a.pick + a.back) {
        const left = a.pick + a.back - a.t
        // Reserve the last beat for a single large fold.
        const duration = a.anchor ? 0.93 : 0.12 + 0.52 * clamp(left / 3)
        a.rush ??= Math.max(1, left / duration)
        step = Math.min(left, dt * a.rush)
      }
      a.t += step
      if (!a.hold && !a.scanned && a.t >= a.out - 0.28) {
        a.scanned = true
        if (this.face(a.v, dir) < 0) a.approach = this.corridor(a.v, dir)?.path
      }
      if (!a.hold && a.t >= a.out && (!a.attached || a.t >= a.pick)) {
        if (!this.contact(a, dir)) {
          a.attached = false
          continue
        }
        a.attached = true
      }
      if (!a.hold && a.t >= a.pick) {
        let v = a.v
        v.gone = true
        this.grid.delete(v.k)
        this.wait = 0
        a.hold = true
        a.rot = this.q.clone()
        a.zoom = this.zoom
        const p = v.p.clone().applyQuaternion(a.rot).multiplyScalar(this.scale)
        a.side = Math.abs(p.x) > 20 ? Math.sign(p.x) : a.side
        // The outer arc and the slow final climb remain even on high pickups.
        const distance = 193 - p.y + Math.abs(p.x) * 0.4
        // The outside file has further to travel around an intact shoulder.
        const crowd = (a.traffic = clamp((f.length - 55) / 32))
        a.back = mix(
          Math.max(5.94 + 0.42 * a.r, distance / 71 + 3.42 + 0.9 * a.r),
          clamp(distance / 98 + 2.12 + 0.92 * a.r, 3.65, 6.2),
          crowd,
        )
        if (this.latest >= 0) {
          const sparse = smooth(this.grid.size / 48)
          a.back = mix(1.52 + 0.3 * a.r, a.back, sparse)
        }
        // Keep each return file in order within its approach window.
        this.traffic ??= new Map()
        const busy = f.length > 65
        const strand = busy ? a.id % 3 : a.id % 2
        a.strand = strand
        const lane = a.side * (1 + strand)
        const eta = this.time + a.back
        let arrival = eta
        const gap = busy ? 0.144 : 0.224
        const times = (this.traffic.get(lane) || []).filter((t) => t > this.time)
        for (let t of times) if (Math.abs(t - arrival) < gap) arrival = t + gap
        const throat = (this.throat || []).filter((t) => t > this.time)
        for (const t of throat)
          if (Math.abs(t - arrival) < (busy ? 0.019 : 0.056)) arrival = t + (busy ? 0.019 : 0.056)
        a.back += Math.min(1.25, arrival - eta)
        this.throat = throat.concat(this.time + a.back).sort((a, b) => a - b)
        a.fold = mix(0.35, 0.19, smooth((f.length - 48) / 96))
        times.push(this.time + a.back)
        this.traffic.set(
          lane,
          times.sort((a, b) => a - b),
        )
        this.signal('pull', a)
        if (!this.grid.size) {
          a.anchor = true
          this.signal('wrapped', a)
        }
      }
      // The rim responds as the box crosses it. Inventory completion
      // still waits until the full receipt, including the final tuck.
      if (a.hold && !a.crossed && a.t >= a.pick + a.back + a.fold * 0.49) {
        a.crossed = true
        a.last = !this.grid.size && (a.anchor || (!f.some((o) => o.anchor) && f.every((o) => o.crossed)))
        this.signal('cuff', a)
      }
      if (a.hold && a.t >= a.pick + a.back + 0.35) {
        a.last = !this.grid.size && f.length === 1
        this.signal('entry', a)
        f.splice(i, 1)
      }
    }
    if (!this.grid.size) {
      if (!f.length) this.end = 'win'
      return
    }
    if (this.wait < 3) {
      this.probes = 0
      this.hasView = false
      this.probeStart = this.time
    } else this.probe()
    let active = f.length < this.cap ? f.length : f.reduce((n, a) => n + !a.hold, 0)

    if (!this.noFire)
      for (let b of [...this.docks]) {
        if (this.time + 1e-6 < b.next || active >= this.cap) continue

        if (this.probes === 24 && this.wait > 7.1 && this.relaxStart !== this.probeStart) {
          this.relaxStart = this.probeStart
          this.relax = this.time + 1.5
          this.budget = 18
        }
        let v = this.find(b.c, dir)
        if (!v && this.time < this.relax && this.budget > 0) {
          v = this.find(b.c, dir, true)
          if (v) {
            this.budget--
            this.relaxedClaims = (this.relaxedClaims || 0) + 1
          }
        }
        if (v) {
          active++
          this.dispatch(b, v)
          b.next = Math.max(b.next, this.time - dt) + 0.11765
        } else b.next = this.time + 0.12
      }
    if (
      !this.suction.length &&
      !f.some((a) => !a.hold) &&
      this.docks.every((b) => b.ready < this.time) &&
      (this.docks.length || !this.legal())
    ) {
      this.wait += dt
      if (!targeting && !f.length && this.probes === 24 && this.wait >= 10 && !this.legal() && !this.noFire) {
        this.defeatAt ??= this.time + 0.8
        if (this.time + 1e-6 >= this.defeatAt) this.end = 'stuck'
      } else this.defeatAt = null
    }
  }
}
