// Search by remaining geometry. The rack is the parity of the removed faces.
// Each cell has fences above and on either side, even across half offsets.
function searchRack(tiles, held, budget = 2400, seed = 0) {
  const count = tiles.length
  const above = [],
    left = [],
    right = [],
    weight = new Int16Array(count)
  const x = tiles.map((t) => t.p % 100),
    y = tiles.map((t) => Math.floor(t.p / 100) % 100)
  const z = tiles.map((t) => Math.floor(t.p / 10000))
  for (let i = 0; i < count; i++) {
    above.push([])
    left.push([])
    right.push([])
    for (let j = 0; j < count; j++) {
      if (Math.abs(y[i] - y[j]) > 1) continue
      const dx = x[j] - x[i]
      if (z[j] > z[i] && Math.abs(dx) <= 1) {
        above[i].push(j)
        weight[j] += 6
      }
      if (z[j] === z[i] && Math.abs(dx) === 2) {
        ;(dx < 0 ? left : right)[i].push(j)
        weight[j]++
      }
    }
  }
  const bits = tiles.map((_, i) => 1n << BigInt(i)),
    live = new Uint8Array(count).fill(1)
  const seen = new Set(),
    route = [],
    rack = new Uint8Array(103)
  const remaining = new Uint8Array(103)
  for (const t of held) rack[t.id] = 1
  for (const t of tiles) remaining[t.id]++
  const occupied = (row) => {
    for (let k = 0; k < row.length; k++) if (live[row[k]]) return true
    return false
  }
  const open = (i) => !occupied(above[i]) && (!occupied(left[i]) || !occupied(right[i]))
  const rank = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    if (seed) seed = (seed * 16807) % 2147483647
    rank[i] = weight[i] + z[i] * 3 + (seed / 2147483647) * 14
  }
  function visit(mask, n) {
    if (!mask) return n === 0
    if (n === 4 || seen.has(mask) || --budget < 0) return false
    seen.add(mask)
    const free = [],
      copies = new Uint8Array(103)
    for (let i = 0; i < count; i++)
      if (live[i] && open(i)) {
        free.push(i)
        copies[tiles[i].id]++
      }
    const choices = []
    for (const i of free) {
      const id = tiles[i].id
      if (n === 3 && !rack[id]) continue
      if (rack[id] && remaining[id] === 1) {
        choices.length = 0
        choices.push(i)
        break
      }
      choices.push(i)
    }
    function value(i) {
      const id = tiles[i].id
      return (rack[id] ? 1000 : copies[id] > 1 ? 500 : 0) + rank[i]
    }
    choices.sort((a, b) => value(b) - value(a))
    for (const i of choices) {
      const id = tiles[i].id
      live[i] = 0
      rack[id] ^= 1
      remaining[id]--
      route.push(tiles[i])
      if (visit(mask ^ bits[i], n + (rack[id] ? 1 : -1))) return true
      route.pop()
      remaining[id]++
      rack[id] ^= 1
      live[i] = 1
      if (budget < 0) break
    }
    return false
  }
  return visit((1n << BigInt(count)) - 1n, held.length) ? route : budget < 0 ? undefined : null
}
