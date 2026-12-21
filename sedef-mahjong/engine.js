// Positions in half-pitches. Upper layers can cover up to four supports.
const Rules = (() => {
  const xyz = (p) => [p % 100, Math.floor(p / 100) % 100, Math.floor(p / 10000)]
  const make = (n) => ({
    n,
    ...(n > 3
      ? Library.make(n)
      : {
          tiles: boards[n].board.map(([p, id]) => ({ p, id, ink: boards[n].flowerVariants?.[p] || id })),
        }),
    score: 0,
    chain: 0,
    history: [],
    tray: [],
    hint: [],
  })
  function blockers(tiles, p) {
    const [x, y, z] = xyz(p),
      left = [],
      right = [],
      over = []
    for (const t of tiles) {
      const [a, b, c] = xyz(t.p)
      if (Math.abs(b - y) > 1) continue
      if (c > z && Math.abs(a - x) <= 1) over.push(t.p)
      if (c === z && a === x - 2) left.push(t.p)
      if (c === z && a === x + 2) right.push(t.p)
    }
    return left.length && right.length ? over.concat(left, right) : over
  }
  function options(tiles, any = false) {
    const free = tiles.filter((t) => !blockers(tiles, t.p).length),
      counts = {},
      pairs = []
    free.forEach((t, i) => {
      counts[t.id] = (counts[t.id] || 0) + 1
      for (let b of free.slice(i + 1)) if (any || t.id === b.id) pairs.push([t, b])
    })
    return { free, pairs, count: Object.values(counts).reduce((a, b) => a + (b >> 1), 0) }
  }
  const remove = (tiles, pair) => tiles.filter((t) => !pair.includes(t))
  function path(tiles, any = false, preferred = null, memo = new Set(), originalFree = null) {
    if (!tiles.length) return []
    const key = tiles.map((t) => t.p).join()
    if (memo.has(key)) return null
    const { pairs } = options(tiles, any)
    if (originalFree) {
      const cost = (pair) => (pair.every((t) => originalFree.includes(t)) ? 1 : 0)
      pairs.sort((a, b) => cost(a) - cost(b) || b[1].p - a[1].p)
    }
    if (preferred !== null)
      pairs.sort(
        (a, b) => Number(b.some((t) => t.p === preferred)) - Number(a.some((t) => t.p === preferred)),
      )
    for (const pair of pairs) {
      let rest = path(remove(tiles, pair), any, null, memo, originalFree)
      if (rest) return [pair, ...rest]
    }
    if (!any && tiles.length === 2 && tiles[0].id === tiles[1].id) return [tiles]
    memo.add(key)
    return null
  }
  function redistribute(r) {
    // On a dead board, prefer opening one match, with the next revealed by play.
    const state = options(r.tiles)
    let slots = r.n > 3 ? null : path(r.tiles, true, null, new Set(), state.count ? null : state.free)
    // On an untouched introductory deal with only one opening pair,
    // keep that opening and permute all other pairs around it.
    if (r.n <= 3 && !r.mixed && r.tiles.length === boards[r.n].tiles && state.pairs.length === 1) {
      const opening = state.pairs[0],
        rest = remove(r.tiles, opening)
      const continuation = path(rest, true)
      if (continuation && new Set(rest.map((t) => t.id)).size > 1) {
        const draft = { ...r, tiles: rest }
        if (redistribute(draft)) {
          Object.assign(r, draft, { tiles: draft.tiles.concat(opening).sort((a, b) => a.p - b.p) })
          return true
        }
      }
    }
    if (!slots) {
      // Sequential rack picks can uncover the second member of a pair.
      const remaining = r.tiles.slice()
      slots = []
      while (remaining.length) {
        const free = remaining.filter((t) => !blockers(remaining, t.p).length)
        const i = remaining.indexOf(free[remaining.length % 2 ? 0 : free.length - 1])
        if (i < 0) return false
        if (remaining.length % 2 === 0) slots.push([])
        slots.at(-1).push(remaining.splice(i, 1)[0])
      }
    }
    let faces = [...r.tiles].sort((a, b) => a.id - b.id),
      groups = []
    while (faces.length) groups.push(faces.splice(0, 2))
    if (groups.length < 2 || groups.every((g) => g[0].id === groups[0][0].id)) return false
    let fresh
    for (let step = 0; step < 20; step++) {
      for (let i = groups.length - 1; i > 0; i--) {
        r.seed = ((r.seed || r.n * 509) * 16807) % 2147483647
        const j = r.seed % (i + 1)
        ;[groups[i], groups[j]] = [groups[j], groups[i]]
      }
      fresh = slots
        .flatMap((pair, i) => pair.map(({ p }, j) => ({ ...groups[i][j], p })))
        .sort((a, b) => a.p - b.p)
      if (fresh.some((t, i) => t.ink !== r.tiles[i].ink)) break
      fresh = null
    }
    if (!fresh) return false
    if (r.n > 3) r.order = slots.flat().map((t) => t.p)
    r.tiles = fresh
    delete r.dismissed
    r.history = []
    r.hint = []
    r.mixed = true
    return true
  }
  // The four wells are occupied by distinct faces between taps. A match
  // resolves before the capacity check, including on the fourth placement.
  const total = (r) => r.tray.length + r.tiles.length
  function available(r) {
    if (r.tray.length === 4) return 0
    const state = options(r.tiles)
    const counts = {}
    for (let t of r.tray.concat(state.free)) counts[t.id] = (counts[t.id] || 0) + 1
    const count = Object.values(counts).reduce((n, k) => n + (k >> 1), 0)
    return r.tray.length >= 3 ? r.tray.filter((a) => state.free.some((b) => a.id === b.id)).length : count
  }
  function take(r, t) {
    if (!t || r.tray.length >= 4 || !r.tiles.includes(t) || blockers(r.tiles, t.p).length) return
    const mate = r.tray.find((a) => a.id === t.id)
    const chain = r.chain
    const delta = mate ? points[t.id] * total(r) * (chain >= 2 ? 2 : 1) : 0
    let e = { tray: r.tray.slice(), chain, delta, pair: [t] }
    delete r.dismissed
    r.tiles = r.tiles.filter((a) => a !== t)
    if (mate) {
      const prev = r.history.at(-1)
      // Consecutive partners are undone as one pair. With intervening
      // moves, restore the exact rack preceding this placement instead.
      if (prev && prev.pair.length === 1 && prev.pair[0].p === mate.p) {
        r.history.pop()
        e = { ...prev, pair: [mate, t], delta }
      }
      r.tray = r.tray.filter((a) => a !== mate)
      r.chain++
      r.score += delta
      r.hint = []
    } else {
      if (r.tray.length) r.chain = 0
      if (!r.hint.includes(t.p)) r.hint = []
      r.tray.push(t)
      // A single blue tile can uncover its own partner. Follow the
      // solution through the first match without charging another hint.
      if (r.hint.length === 1) r.hint = guide(r).map((a) => a.p)
    }
    r.history.push(e)
    return { mate, delta, chain }
  }
  // Return just the last two unpaired pieces. Intervening completed pairs
  // keep their original score, and Undo cannot duplicate returned pieces.
  function revive(r) {
    if (r.tray.length !== 4) return false
    const back = r.tray.splice(2)
    const ids = new Set(back.map((t) => t.p))
    r.tiles = r.tiles.concat(back).sort((a, b) => a.p - b.p)
    r.history = r.history.filter((e) => !ids.has(e.pair[0].p))
    for (const e of r.history) if (e.tray) e.tray = e.tray.filter((t) => !ids.has(t.p))
    r.hint = []
    return true
  }
  function undo(r) {
    const e = r.history.pop()
    if (!e) return
    delete r.dismissed
    r.score -= e.delta
    r.chain = e.chain
    r.tray = e.tray || []
    r.hint = []
    r.tiles = r.tiles.concat(e.pair).sort((a, b) => a.p - b.p)
    return e
  }
  // Any subsequence of a legal removal order is still legal once the
  // other cells have gone. Its rack capacity must be checked again.
  function largePlan(r) {
    const open = new Map(r.tiles.map((t) => [t.p, t]))
    const pending = new Set(r.tray.map((t) => t.id))
    if (pending.size === 4) return null
    const route = []
    for (const p of r.order) {
      const t = open.get(p)
      if (!t) continue
      route.push(t)
      if (!pending.delete(t.id)) pending.add(t.id)
      if (pending.size === 4) break
    }
    if (!pending.size && route.length === open.size) return route
    // A budget expiry is unknown, never proof that a board is stuck.
    return searchRack(r.tiles, r.tray, 1200)
  }
  function plan(r) {
    if (r.n > 3) return largePlan(r)
    const tiles = r.tiles
    const neighbors = tiles.map((t) => {
      let over = 0,
        left = 0,
        right = 0
      const [x, y, z] = xyz(t.p)
      tiles.forEach((a, i) => {
        const [u, v, w] = xyz(a.p)
        if (Math.abs(v - y) > 1) return
        if (w > z && Math.abs(x - u) <= 1) over |= 1 << i
        if (w === z && u === x - 2) left |= 1 << i
        if (w === z && u === x + 2) right |= 1 << i
      })
      return { over, left, right }
    })
    // Try the shortest opening first. Before a match every extra pick
    // takes one well, so this also minimizes peak rack occupancy. After
    // contact only solvability matters. Keep the two memo tables separate.
    const failed = new Set()
    let prefix
    function visit(mask, tray, singles = Infinity) {
      if (!mask) return tray.length ? null : []
      const seen = singles === Infinity ? failed : prefix
      if (tray.length === 4 || seen.has(mask)) return null
      seen.add(mask)
      const free = []
      neighbors.forEach(({ over, left, right }, i) => {
        if (mask & (1 << i) && !(over & mask) && (!(left & mask) || !(right & mask))) free.push(i)
      })
      const priority = (i) =>
        tray.includes(tiles[i].id) ? 0 : free.some((j) => i !== j && tiles[j].id === tiles[i].id) ? 1 : 2
      free.sort((a, b) => priority(a) - priority(b))
      for (let i of free) {
        const id = tiles[i].id
        const match = tray.includes(id)
        if (!match && !singles) continue
        const next = match ? tray.filter((k) => k !== id) : tray.concat(id)
        if (next.length === 4) continue
        const rest = visit(mask ^ (1 << i), next, match ? Infinity : singles - 1)
        if (rest) return [tiles[i], ...rest]
      }
      return null
    }
    const held = r.tray.map((t) => t.id)
    for (let singles = 0; singles <= 3 - held.length; singles++) {
      prefix = new Set()
      const route = visit((1 << tiles.length) - 1, held, singles)
      if (route) return route
    }
    return null
  }
  const cache = new WeakMap()
  function status(r) {
    if (cache.has(r.tiles)) return cache.get(r.tiles)
    const immediate = available(r)
    const route = plan(r)
    const state = { route, immediate, blocked: route === null, bridge: !!route?.length && !immediate }
    cache.set(r.tiles, state)
    return state
  }
  // A nonstandard archive pick can leave a held partner behind several
  // unrelated cells in the saved solution. Move a shorter opening forward
  // only if the rest of that solution still fits in the four wells.
  function nearerOpening(r, route) {
    const pending = new Set(r.tray.map((t) => t.id))
    const distance = route.findIndex((t) => {
      if (pending.has(t.id)) return true
      pending.add(t.id)
      return false
    })
    if (distance <= (r.tray.length ? 0 : 1)) return route
    const open = options(r.tiles).free
    function tryFirst(picks) {
      const order = picks.concat(route.filter((t) => !picks.includes(t)))
      const rack = new Set(r.tray.map((t) => t.id))
      for (const t of order) {
        if (!rack.delete(t.id)) rack.add(t.id)
        if (rack.size === 4) return null
      }
      return order
    }
    for (const a of open) {
      if (!r.tray.some((t) => t.id === a.id)) continue
      const better = tryFirst([a])
      if (better) return better
    }
    if (distance > 1) {
      for (const a of open) {
        const rest = remove(r.tiles, [a])
        for (const b of rest) {
          if (b.id !== a.id || blockers(rest, b.p).length) continue
          const better = tryFirst([a, b])
          if (better) return better
        }
      }
    }
    return route
  }
  function guide(r) {
    const state = status(r)
    if (state.blocked) return []
    if (r.n <= 3 && state.immediate && !r.tray.length) {
      const open = path(r.tiles)?.[0]
      if (open && open.every((t) => !blockers(r.tiles, t.p).length)) return open
    }
    if (state.route === undefined) {
      for (let i = 1; i <= 6 && state.route === undefined; i++)
        state.route = searchRack(r.tiles, r.tray, 3200, i * 127773)
      state.blocked = state.route === null
      state.bridge = !!state.route?.length && !state.immediate
    }
    if (!state.route?.length) return []
    const route = r.n > 3 ? nearerOpening(r, state.route) : state.route
    const [a, b] = route
    const mate = r.tray.find((t) => t.id === a.id)
    if (mate) return [mate, a]
    if (b && a.id === b.id && !blockers(r.tiles, b.p).length) return [a, b]
    return [a]
  }
  function mix(r) {
    // All outstanding pieces return to their own positions before shuffling.
    const draft = { ...r, tiles: r.tiles.concat(r.tray).sort((a, b) => a.p - b.p), tray: [] }
    if (!redistribute(draft) || !plan(draft)) return false
    Object.assign(r, draft)
    return true
  }
  return {
    xyz,
    make,
    blockers,
    options,
    path,
    mix,
    take,
    revive,
    undo,
    total,
    available,
    plan,
    guide,
    status,
  }
})()

const Store = (() => {
  const empty = (power) => ({
    runs: {},
    last: null,
    best: {},
    wins: 0,
    seen: power,
    hint: power ? 999 : 3,
    mix: power ? 999 : 3,
    lamp: power ? 999 : 3,
    pending: null,
    style: [0, 0],
    music: true,
    sfx: true,
    vibrate: true,
  })
  let slot = 'campaign',
    memory = {},
    testing = false
  function read() {
    try {
      const p = JSON.parse(localStorage.getItem('sedef3.' + slot)) || empty(slot.endsWith('power'))
      p.lamp ??= slot.endsWith('power') ? 999 : 3
      for (const r of Object.values(p.runs))
        if (!r.tray) {
          r.tray = []
          delete r.pick
          r.hint = []
          p.seen = slot.endsWith('power')
        }
      return p
    } catch {
      return JSON.parse(memory[slot] || 'null') || empty(slot.endsWith('power'))
    }
  }
  function write(profile) {
    memory[slot] = JSON.stringify(profile)
    try {
      localStorage.setItem('sedef3.' + slot, memory[slot])
    } catch {}
  }
  function use(name) {
    slot = testing ? 'qa.' + name : name
    return read()
  }
  function test(on) {
    testing = on
  }
  function win(p, r) {
    if (p.pending || Rules.total(r) || p.runs[r.n] !== r) return
    p.best[r.n] = Math.max(r.score, p.best[r.n] || 0)
    p.pending = { n: r.n, score: r.score }
    p.wins++
    delete p.runs[r.n]
    p.last = null
    p.next = typeof Library !== 'undefined' ? Library.next(r.n) : null
    write(p)
  }
  return {
    empty,
    use,
    read,
    write,
    win,
    test,
    get testing() {
      return testing
    },
  }
})()
