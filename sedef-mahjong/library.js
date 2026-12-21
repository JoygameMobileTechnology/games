// Index the collections without expanding two million tiles at boot.
// Codes are ordered by solution for replay. Drawing uses sorted position.
const Library = (() => {
  const intro = { offset: 1, count: 3, title: 'Başlangıç' }
  const all = [intro, ...decks]
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const group = (n) => all.find((d) => n >= d.offset && n < d.offset + d.count)
  const local = (n) => n - group(n).offset + 1
  const title = (n) => (n <= 3 ? boards[n].title : group(n).title + ' ' + local(n))
  const label = (n) => (n <= 3 ? 'Bölüm ' + n : title(n))
  const next = (n) => (n === 3 ? 4 : local(n) < group(n).count ? n + 1 : null)
  const count = 3 + archive.length
  function read(n) {
    const raw = archive[n - 4],
      code = typeof raw === 'number' ? archive[raw] : raw
    const tiles = []
    let flowers = 0
    for (let i = 0; i < code.length; i += 3) {
      const cell = alphabet.indexOf(code[i]) * 64 + alphabet.indexOf(code[i + 1])
      const p = (cell & 31) + 100 * ((cell >> 5) & 31) + 10000 * (cell >> 10)
      let id = alphabet.indexOf(code[i + 2])
      if (id >= 35) id += 66
      const ink = id === 34 ? (flowers++ % 2 ? 'peony' : 'lotus') : id
      tiles.push({ p, id, ink })
    }
    return tiles
  }
  function make(n) {
    const route = read(n)
    return { order: route.map((t) => t.p), tiles: route.sort((a, b) => a.p - b.p) }
  }
  return { all, group, local, title, label, next, count, make, read }
})()
points[101] = points[102] = 12
