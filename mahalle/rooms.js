'use strict';
// Only the current shop owns decoded cells. Decode at most two atlases together,
// trim them immediately and discard their large padded source surfaces.
let roomReady = 0,
  loadingRoom = 0,
  roomTask = null,
  generation = 0;
async function loadImage(k, base = false) {
  const im = new Image();
  im.src = base ? 'items/base/' + k + '.webp' : files[k];
  await im.decode();
  return im;
}
function releaseRooms() {
  generation++;
  loadingRoom = 0;
  for (const s of shops) {
    delete art[s.asset];
    for (const p of s.props) {
      if (p.cellArt) p.cellArt.width = 0;
      dropDetail(p);
      delete p.cellArt;
    }
  }
  for (const key of cache.keys()) if (/^(florist|ceramics|bakery)_/.test(key)) cache.delete(key);
  detailQueue.clear();
  roomReady = 0;
}
function ensureRoom(level, force = false) {
  if (testing && !force) return;
  if (roomReady === level || loadingRoom === level) return roomTask;
  releaseRooms();
  const token = generation;
  loadingRoom = level;
  const s = shops[level - 1];
  const queue = Object.values(s.families).map((f) => f.sheet);
  const ppu = canvas.height / 1560;
  async function decode() {
    while (queue.length && token === generation) {
      const key = queue.shift(),
        source = await loadImage(key, true);
      if (token !== generation) return;
      for (const p of s.props)
        if (p.sheet === key) {
          const size = Math.round(clamp(p.longEdge * ppu, 120, 192));
          prepareCell(p, source, size);
        }
      source.removeAttribute('src');
    }
  }
  roomTask = Promise.all([loadImage(s.asset), decode(), decode()])
    .then(([background]) => {
      if (token !== generation) return;
      art[s.asset] = background;
      roomReady = level;
      loadingRoom = 0;
    })
    .catch((err) => {
      if (token !== generation) return;
      loadingRoom = 0;
      console.error(err);
      throw err;
    });
  return roomTask;
}

// The unzoomed cell stays available during pan. High-resolution
// variants are standalone lossless crops, so one vase never decodes its siblings.
const detailQueue = new Set();
let detailTask,
  detailActive = false;
function dropDetail(p) {
  if (!p.detail) return;
  p.detail.cellArt.width = 0;
  delete p.detail;
}
function visibleDetail(p, margin = 0) {
  const [x, y] = screen(p.x, p.y),
    r = (p.longEdge * scale()) / 2 + margin;
  return (
    game.alive[p.index] &&
    game.zoom > 1.12 &&
    x + r >= 0 &&
    x - r <= 360 &&
    y + r >= 196 * ratio &&
    y - r <= H
  );
}
function sharpenVisible() {
  if (!game || roomReady !== game.level || route !== 'room') return;
  if (game.zoom <= 1.12 && !detailActive) return;
  detailActive = game.zoom > 1.12;
  for (const p of items()) {
    if (p.detail && !visibleDetail(p, 145) && !game.flights.some((f) => f.i === p.index))
      dropDetail(p);
    if (!p.detail && !p.loading && visibleDetail(p, 16)) detailQueue.add(p);
  }
  if (!detailQueue.size) return;
  if (detailTask) return detailTask;
  async function promote() {
    while (detailQueue.size) {
      const [p] = detailQueue,
        token = generation;
      detailQueue.delete(p);
      if (!game || !visibleDetail(p, 16) || p.detail || p.loading) continue;
      p.loading = true;
      const source = new Image();
      try {
        source.src = 'items/focus/' + p.sheet + '_' + p.cell + '.webp';
        await source.decode();
        if (token !== generation || !game || !visibleDetail(p, 48)) continue;
        const pixels = Math.round(
          clamp(
            (p.longEdge * canvas.height) / 780,
            200,
            Math.max(source.naturalWidth, source.naturalHeight),
          ),
        );
        const detail = { src: p.src };
        prepareCell(detail, source, pixels, true);
        p.detail = detail;
      } finally {
        source.removeAttribute('src');
        p.loading = false;
      }
    }
  }
  detailTask = Promise.all([promote(), promote()]).finally(() => {
    detailTask = null;
  });
  return detailTask;
}
