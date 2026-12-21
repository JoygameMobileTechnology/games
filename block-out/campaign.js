"use strict";
const lastLevel = chapters.length + 6;
const levelData = (n) => (n <= 6 ? DATA.levels[n - 1] : chapters[n - 7]);
const prize = (g) => [20, 60, 100][g.rank || 0];
let preSelected = [false, false],
  bookPage = 0;
const unlimited = () => save.unlimited > Date.now();
function hydrate(s) {
  if (!s) return null;
  s.pre ??= full ? [99, 99] : [W.initialRocketLightBallAmount, W.initialDurationLightBallAmount];
  s.seen ??= [];
  if (s.level === 6 && s.won.includes(6) && !full) s.level = 7;
  return s;
}
function journeyAward(g) {
  wonActivity(g);
  const row = (g.n >= 95 ? rewards.journey : journey).find((a) => a.level === g.n);
  if (row) g.milestone = row.rewards.map(grantLocal).join("  ");
}
let preOffer = 0;
function armPre(i, confirmed = false) {
  if (!save.pre[i]) {
    let cost = i ? preConfig.preBoosterDurationPrice : preConfig.preBoosterRocketPrice;
    if (!confirmed) {
      preOffer = i;
      showModal("buyPre", true);
      return;
    }
    if (!buy(cost)) return;
    save.pre[i] += i ? preConfig.preBoosterDurationPurchaseAmount : preConfig.preBoosterRocketPurchaseAmount;
    persist();
    sfx("cash");
    closeModal();
  }
  preSelected[i] = !preSelected[i];
  sfx(preSelected[i] ? "confirm" : "seat");
}
function preparePiece(p, id) {
  if (p.id != null && p.w) return;
  p.id = id;
  p.x = Math.min(...p.cells.map((v) => v[0]));
  p.y = Math.min(...p.cells.map((v) => v[1]));
  p.cells = p.cells.map(([x, y]) => [x - p.x, y - p.y]);
  p.w = Math.max(...p.cells.map((v) => v[0])) + 1;
  p.h = Math.max(...p.cells.map((v) => v[1])) + 1;
}
const cellKey = (x, y) => y * 64 + x;
const gemColors = ["Pink", "Blue", "Green", "Yellow", "Purple"];
function keyFlight(p, b) {
  const target = b.kind ? centerCell(b.cells) : [b.x + b.w / 2, b.y + b.h / 2];
  (game.keyFlights ??= []).push({
    from: [p.x + p.w / 2, p.y + p.h / 2],
    to: target,
    start: game.fxAge,
    gem: b.gem,
  });
}
function centerCell(cells) {
  const [x, y, w, h] = rectCells(cells);
  const u = x + w / 2,
    v = y + h / 2;
  if (cells.length === w * h) return [u, v];
  let min = Infinity,
    pt;
  for (const [a, b] of cells) {
    const dist = Math.hypot(u - a - 0.5, v - b - 0.5);
    if (dist < min) {
      pt = [a + 0.5, b + 0.5];
      min = dist;
    }
  }
  return pt;
}
const occupied = (p, area) => p.cells.some(([i, j]) => area.has(cellKey(p.x + i, p.y + j)));
const areaOf = (cs) => new Set(cs.map(([x, y]) => cellKey(x, y)));
const covers = (b) => ["CLMS", "CCLMS", "BKMS"].includes(b.kind);
const pending = (g) => g.queues.some((q) => q.pieces.length);
const empty = (g) => !g.blocks.length && !pending(g);
const unavailable = (p) => p.hidden || p.lock || (p.frost && !p.moving);
const partners = (p) => (p.link ? game.blocks.filter((q) => q.link === p.link) : [p]);
function setupBoard(g) {
  g.panels ??= [];
  g.queues ??= [];
  g.seq = 0;
  for (let p of g.blocks) preparePiece(p, g.seq++);
  for (let d of g.doors) {
    [d.dx, d.dy] = dir[d.side];
    d.start = Math.min(...d.cells.map((v) => v[d.dx ? 1 : 0]));
    d.span = d.cells.length;
    d.edge = d.cells[0][d.dx ? 0 : 1] + (d.dx + d.dy < 0 ? 1 : 0);
    d.closed = d.flip === 2;
  }
  if (!g.grid) {
    preSelected = [false, false];
    return;
  }
  g.floor = areaOf(g.grid);
  g.gaps = [];
  for (let i = 0; i < g.w; i++)
    for (let j = 0; j < g.h; j++) if (!g.floor.has(cellKey(i, j))) g.gaps.push([i, j]);
  for (let b of g.panels) {
    b.area = areaOf(b.cells);
    if (b.kind === "CBMS" && !b.lift) connect(b);
    if (b.kind === "GRM" || b.kind === "CGRM")
      b.cells.sort(
        (a, c) =>
          Math.hypot(c[0] - b.origin[0], c[1] - b.origin[1]) -
          Math.hypot(a[0] - b.origin[0], a[1] - b.origin[1]),
      );
  }
  for (let q of g.queues) {
    for (let p of q.pieces) preparePiece(p, g.seq++);
    if (q.kind === "GMS") {
      const [x, y] = q.at;
      q.side = q.horizontal
        ? g.floor.has(cellKey(x, y + 1))
          ? "U"
          : "D"
        : g.floor.has(cellKey(x + 1, y))
          ? "L"
          : "R";
    }
    if (q.kind === "IBG") {
      let [x, y] = q.at,
        [dx, dy] = dir[q.side];
      q.cells = Array.from({ length: q.size }, (_, k) => [x + k * Math.abs(dy), y - k * Math.abs(dx)]);
      for (let p of q.pieces) {
        if (dx) p.x = x + (dx > 0 ? 1 : -p.w);
        else p.y = y + (dy > 0 ? 1 : -p.h);
      }
    }
  }
  const pool = g.blocks.concat(...g.queues.map((q) => q.pieces));
  for (const [i, lock] of pool
    .filter((p) => p.lock)
    .concat(g.panels.filter((b) => b.kind === "BKMS"))
    .entries()) {
    lock.gem = gemColors[i % gemColors.length];
    for (let key of pool)
      if ((lock.keys || [lock.lock]).includes(lock.kind ? key.boxKey : key.key)) key.gem = lock.gem;
  }
  refreshTerrain();
  spawnQueue();
  if (g.n >= preConfig.preBoosterUnlockLevel) {
    for (let i = 0; i < 2; i++)
      if (preSelected[i] && save.pre[i]) {
        const p = g.blocks.find((p) => !p.hidden && !p.power && !p.frost && !p.lock && !p.bomb);
        if (p) {
          p.power = i + 1;
          save.pre[i]--;
        }
      }
  }
  preSelected = [false, false];
}
function connect(b) {
  let group = game.blocks.filter((p) => occupied(p, b.area)),
    old = group.map((p) => p.link).filter(Boolean);
  for (let p of game.blocks) if (group.includes(p) || old.includes(p.link)) p.link = b;
}
function refreshTerrain() {
  const g = game;
  if (!g.grid) return;
  g.barriers = [...g.gaps];
  g.filters = [];
  for (let p of g.blocks) p.hidden = false;
  for (let d of g.doors) d.ivy = null;
  for (const b of g.panels) {
    if (b.gone != null || b.kind === "CBMS") continue;
    if (b.kind === "IMS") {
      const area = areaOf(b.cells);
      for (const door of g.doors)
        for (const [i, j] of door.cells) {
          if (area.has(cellKey(i, j))) (door.ivy ??= new Set()).add(door.dx ? j : i);
        }
    } else if (b.kind === "CCMS") g.filters.push(b);
    else {
      g.barriers.push(...b.cells);
      if (covers(b)) for (let p of g.blocks) if (occupied(p, b.area)) p.hidden = true;
    }
  }
  for (const q of g.queues) if (q.kind === "IBG" && q.pieces.length) g.barriers.push(...q.cells);
}
function spawnQueue() {
  const g = game;
  for (let q of g.queues) {
    if (!q.pieces.length) continue;
    let lift = q.kind === "EMS",
      batch = lift ? q.pieces.slice() : [q.pieces[0]];
    let busy = areaOf(g.barriers);
    for (let p of g.blocks) for (let [x, y] of p.cells) busy.add(cellKey(x + p.x, y + p.y));
    if (
      lift &&
      q.cells.some(([x, y]) => busy.has(cellKey(x, y)) && !g.gaps.some(([i, j]) => i === x && j === y))
    )
      continue;
    if (q.kind === "IBG") {
      const p = batch[0],
        [dx, dy] = dir[q.side];
      const options = [];
      for (let t = -q.size; t <= q.size; t++) {
        let x = p.x + t * Math.abs(dy),
          y = p.y + t * Math.abs(dx);
        if (
          p.cells.every(([i, j]) => g.floor.has(cellKey(x + i, y + j)) && !busy.has(cellKey(x + i, y + j))) &&
          p.cells.some(([i, j]) => q.cells.some(([u, v]) => x + i === u + dx && y + j === v + dy))
        )
          options.push([x, y, t]);
      }
      if (!options.length) continue;
      [p.x, p.y] = options.sort((a, b) => Math.abs(a[2]) - Math.abs(b[2]))[0];
    }
    if (batch.some((p) => occupied(p, busy))) continue;
    q.pieces.splice(0, batch.length);
    for (let p of batch) {
      p.born = g.age;
      p.from = q.side;
      g.blocks.push(p);
    }
    q.last = g.fxAge;
    if (lift) for (let b of g.panels) if (b.lift) connect(b);
    if (g.age > 0) sfx(lift ? "lift" : "spawn");
    refreshTerrain();
  }
}
function advanceObstacles(p) {
  const g = game;
  if (p.bonus || p.power === 2) {
    g.addTime = (p.bonus || 0) + (p.power === 2 ? preConfig.preBoosterDurationLightBallTime : 0);
    g.time += g.addTime;
    g.add = g.age;
    sfx("cash");
  }
  if (p.power === 1) g.rockets = (g.rockets || 0) + preConfig.minRocketCount;
  for (let b of g.blocks) {
    if (b.frost && (!b.hidden || b.moving)) {
      b.frost--;
      b.crack = g.fxAge;
      if (!b.frost) {
        for (const [x, y] of b.cells) iceBurst({ dx: 0, dy: 0 }, 6, [x + b.x + 0.5, y + b.y + 0.5], b.moving);
        b.born = g.age;
        if (b.bomb) b.thawed = g.age;
        sfx("shatter");
      } else sfx("crack");
    }
    if (p.key && b.lock && (b.keys || [b.lock]).includes(p.key)) {
      keyFlight(p, b);
      b.keys = (b.keys || [b.lock]).filter((k) => k !== p.key);
      if (!b.keys.length) {
        b.lock = 0;
        b.born = g.age;
        sfx("key");
      }
    }
  }
  if (g.doors.some((d) => d.flip)) sfx("flip");
  for (let d of g.doors)
    if (d.flip) {
      d.closed = !d.closed;
      d.turn = g.fxAge;
    }
  for (let b of g.panels) {
    if (b.gone != null) continue;
    if (b.kind === "BKMS") {
      if (!p.boxKey || !b.keys.includes(p.boxKey)) continue;
      keyFlight(p, b);
      b.keys = b.keys.filter((k) => k !== p.boxKey);
      if (b.keys.length) continue;
    } else if (b.kind === "IMS" || b.kind === "GRM" || b.kind === "CGRM") {
      if (b.color != null && b.color !== p.color) continue;
      let [x, y] = b.cells.shift();
      if (b.kind !== "IMS") {
        const [ox, oy] = b.origin;
        const other = b.cells.findIndex(([u, v]) => (x - ox) * (u - ox) + (y - oy) * (v - oy) < 0);
        if (other !== -1) b.cells.splice(other, 1);
        if (b.cells.length === 1) b.cells = [];
      }
      b.area = areaOf(b.cells);
      burst(p, null, { x: x + 0.5, y: y + 0.5 });
      if (b.cells.length) continue;
    } else if (b.count) {
      if (b.color != null && b.color !== p.color) continue;
      b.hit = g.fxAge;
      if (--b.count) continue;
      if (b.kind === "CIWMS") for (let [u, v] of b.cells) burst(p, null, { x: u + 0.5, y: v + 0.5 });
    } else continue;
    b.gone = g.fxAge;
    sfx(b.kind === "CIWMS" ? "brick" : b.kind === "BKMS" ? "key" : "unlock");
    for (let z of g.blocks) if (occupied(z, b.area)) z.born = g.age;
  }
  if (p.layers?.length) {
    let child = {
      cells: p.cells,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      id: g.seq++,
      color: p.layers[0],
      layers: p.layers.slice(1),
      born: g.age,
      frost: p.layerIce || 0,
    };
    g.blocks.push(child);
    sfx("peel");
  }
  refreshTerrain();
  spawnQueue();
}
function hasColor(g, color) {
  const has = (p) => p.color === color || p.layers?.includes(color);
  return g.blocks.some(has) || g.queues.some((q) => q.pieces.some(has));
}
function tickBombs(g, dt) {
  for (let p of g.blocks)
    if (p.bomb && !p.frost && !p.hidden && g.exit?.p !== p && !g.cast?.victims.includes(p)) {
      const prev = Math.ceil(p.bomb);
      p.bomb = p.bomb <= dt + 1e-8 ? 0 : p.bomb - dt;
      if (p.bomb <= 0) {
        g.exploded = p;
        burst(p);
        sfx("bomb");
      } else if (prev !== Math.ceil(p.bomb) && prev <= 6) sfx("alert");
    }
}
function nextPrelevel() {
  save.level = game.n + 1;
  persist();
  town();
  showModal("prelevel");
}
const lessons = {
  10: ["Ice Block", "obstacle_intro_iceblock", "Clear blocks to break the ice!"],
  15: ["Layer Block", "layer", "Remove the outer layer first", "to clear the Layer Blocks!"],
  20: ["Shutter", "obstacle_intro_shutter", "Clear blocks to unlock and", "reveal what's underneath!"],
  35: ["Generator", "obstacle_intro_generator", "Clear the area in front", "to create new blocks!"],
  50: ["Arrow Block", "obstacle_intro_arrow", "Only swipe the block in the", "direction of the arrow!"],
  59: ["Gem Lock", "Pink_Gem", "Clear matching gems", "to release the locked block!"],
  65: ["Lift", "obstacle_intro_lift", "Clear the area to reveal", "a new set underneath!"],
  100: [
    "Star Block",
    "obstacle_intro_starblock",
    "Stars need a star exit. Other blocks",
    "of that color can use either exit.",
  ],
  120: ["Bomb Block", "obstacle_intro_bomb", "Clear the Bomb Block", "before time runs out!"],
  150: ["Flip Door", "obstacle_intro_flipdoor", "This door opens or closes", "with every block you remove!"],
  200: ["Colored Grid", "obstacle_intro_colorcell", "Colored grids only allow", "matching colors!"],
  250: ["Grinder", "grinder_htop", "Clear blocks to grind", "the emeralds!"],
  300: ["Duration Block", "obstacle_intro_durationblock", "Clear Duration Blocks", "to gain bonus time!"],
  350: [
    "Connected Blocks",
    "obstacle_intro_connectedblock",
    "Connected Blocks stick together",
    "and move as one!",
  ],
  400: [
    "Generator",
    "InboardGen_Icon_New",
    "Clear space in front until",
    "the generator runs out of blocks.",
  ],
  500: ["Colored Shutter", "RedNumberCurtainUI", "Clear blocks of the same color", "to open the shutter!"],
  600: ["Hay Block", "Moving_front", "Clear blocks to reveal", "the block inside the hay!"],
  700: ["Ivy", "ivy_top_top-1", "Clear blocks to trim the ivy", "and reveal the doors!"],
  800: ["Multilayer", "layer", "Remove the outer layers", "one by one!"],
  900: ["Color Grinder", "grinder_v", "Clear blocks of the matching", "color to grind the emeralds!"],
  1000: ["Locked Shutter", "keycurtain_front", "Clear the matching gems", "to open the locked shutter!"],
  1100: ["Brick Wall", "lock_whole", "Clear blocks of the same color", "to break the Brick Wall!"],
};
function lessonCard(n, t) {
  const [name, icon, line1, line2] = lessons[n];
  const go = () => {
    if (!save.seen.includes(n)) save.seen.push(n);
    persist();
    closeModal();
  };
  shell(180, 376, 342, 441);
  title(name + "!", 180, 164, 42, 273);
  closeButton(327, 202, go);
  at(330, 180, 300, 155, 148);
  group(
    180,
    300,
    () => {
      if (icon === "layer") {
        draw(
          brick({
            cells: [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
            ],
            color: 2,
            w: 2,
            h: 2,
          }).face,
          -54,
          -54,
          108,
        );
        at(art.layer1_5, 0, 0, 108);
      } else {
        const a = img(art[icon]);
        at(a, 0, 0, 108 * Math.min(1, a.width / a.height));
      }
    },
    1 + 0.045 * Math.sin(t * 4),
  );
  label(line1, 180, line2 ? 406 : 420, 20, 284);
  if (line2) label(line2, 180, 431, 20, 284);
  actionButton(515, "OK", go);
}
function levelBook() {
  const start = bookPage * 25 + 1,
    last = Math.min(start + 24, lastLevel);
  shell(180, 396, 342, 536);
  title("Levels", 180, 137, 44, 236);
  closeButton(327, 172);
  label("Full Power", 180, 196, 24, 235, "#ffdb60");
  for (let i = 0; i < 25 && start + i <= last; i++) {
    const n = start + i,
      x = 64 + (i % 5) * 58,
      y = 250 + Math.floor(i / 5) * 57;
    const g = levelData(n);
    button(
      x,
      y,
      54,
      53,
      () => {
        save.level = n;
        persist();
        stack = [];
        showModal("prelevel");
      },
      () => {
        at(127, x, y, 55, 53);
        at(128, x, y, 51, 49);
        if (n === save.level) glow(x, y, 35, 32, "#76ff66");
        label(n, x, y - 1, 20, 43, ["white", "#ffda73", "#ff8084"][g.rank || 0]);
        if (save.won.includes(n)) at(art.icon_star, x + 17, y - 18, 17);
      },
    );
  }
  label(start + " - " + last + "  /  " + lastLevel, 180, 535, 19, 235);
  for (let [i, d] of [-10, -1, 1, 10].entries()) {
    const x = 72 + 72 * i;
    button(
      x,
      597,
      62,
      55,
      () => {
        bookPage = clamp(bookPage + d, 0, Math.floor((lastLevel - 1) / 25));
        sfx("slide");
      },
      () => {
        pair(145, x, 597, 63, 47);
        label(["<<", "<", ">", ">>"][i], x, 595, 25, 49);
      },
    );
  }
}
