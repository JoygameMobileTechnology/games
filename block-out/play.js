"use strict";
const W = DATA.wallet,
  prices = [W.timeFreezePrice, W.rocketPrice, W.ufoPrice],
  dir = { U: [0, -1], L: [-1, 0], R: [1, 0], D: [0, 1] },
  refill = W.refillDurationAsMinutes * 60000;
let qaMode = new URLSearchParams(location.search).has("sonarQA"),
  fast = false,
  full = false,
  preview = false;
function fresh(power = false) {
  return {
    level: 1,
    won: [],
    coins: power ? 999999 : W.initialCoin,
    tools: power ? [99, 99, 99] : [W.initialTimeFreezeAmount, W.initialRocketAmount, W.initialUfoAmount],
    life: 5,
    next: 0,
    options: [true, true, true],
    ice: false,
    pre: power ? [99, 99] : [W.initialRocketLightBallAmount, W.initialDurationLightBallAmount],
    seen: [],
  };
}
function key() {
  return "block1264" + (qaMode ? "QA" : "") + (full ? "Power" : "Campaign");
}
function read() {
  try {
    return hydrate(JSON.parse(localStorage.getItem(key())));
  } catch {
    return null;
  }
}
let save = read(),
  returning = !!save;
save ??= fresh();
function persist() {
  if (preview) return;
  try {
    localStorage.setItem(key(), JSON.stringify(save));
  } catch {}
}
function regen() {
  let t = Date.now();
  if (save.next && save.next <= t) {
    while (save.life < 5 && save.next <= t) {
      save.life++;
      save.next += refill;
    }
    if (save.life === 5) save.next = 0;
    heartPulse = now;
    persist();
  }
}
function setPower(on) {
  full = on;
  save = read() || fresh(on);
  persist();
  town();
}
const mmss = (n) =>
  [Math.floor(Math.ceil(n) / 60), Math.ceil(n) % 60].map((v) => ("0" + v).slice(-2)).join(":");
let now = 0,
  game = null,
  modal = "",
  stack = [],
  opened = 0,
  closing = null,
  drag = null,
  pressed = null,
  target = 0,
  dim = 0,
  toast = null,
  after = null,
  heartPulse = -2,
  stress = false,
  displayCoins = save.coins;
function say(t, ok = false) {
  toast = { t, start: now };
  sfx(ok ? "confirm" : "bad");
}
let dissolve;
function capture(duration = 0.25) {
  if (fast) {
    dissolve = null;
    return;
  }
  dissolve = {
    start: now,
    duration,
    image: layer(canvas.width, canvas.height, (g) => g.drawImage(canvas, 0, 0)),
  };
}
function showModal(id, push = false) {
  if (modal && modal !== id && id !== "quit") capture(id === "storeOverlay" ? 0.16 : 0.21);
  else dissolve = null;
  if (push && id === "pause" && game?.won) game.pausedAt = now - opened;
  if (push) stack.push(modal);
  modal = id;
  opened = now;
  closing = null;
  pressed = null;
  if (id === "journey") posterIndex = posters.findLastIndex((q) => save.level >= q.level);
  if (id === "prelevel") preSelected = [false, false];
  if (id === "levels") bookPage = Math.floor((save.level - 1) / 25);
  if (id === "storeOverlay") scroll = velocity = 0;
}
function closeModal() {
  if (closing) return;
  if (modal === "quit" && stack.at(-1) === "pause") {
    closing = { id: modal, start: now, opened, duration: cfg[6].StuckAreYouSureMoveDownDuration };
    modal = stack.pop();
    opened = now - 0.5;
    pressed = dissolve = null;
    sfx("slide");
    return;
  }
  if (stack.at(-1)) {
    capture(0.18);
    modal = stack.pop();
    opened = now - (game?.pausedAt ?? 0.45);
    if (game) delete game.pausedAt;
    closing = pressed = null;
    return;
  }
  closing = { id: modal, start: now };
  modal = stack.pop() || "";
  opened = now - 0.5;
  pressed = null;
}
function resetUI() {
  swipe = null;
  drag = pressed = after = toast = closing = null;
  modal = "";
  stack = [];
  target = dim = 0;
}
function town() {
  if (game || modal) capture(0.32);
  resetUI();
  game = null;
  page = tab = 2;
  navMove = null;
  scroll = velocity = 0;
  displayCoins = save.coins;
}
function launch(n = save.level, auto = false) {
  const manual = !auto && ["prelevel", "retry", "failed", "lives"].includes(modal);
  if (!auto && (game || modal)) capture(0.29);
  resetUI();
  let g = (game = structuredClone(levelData(n)));
  Object.assign(g, {
    n,
    time: DATA.times[n - 1] ?? g.time,
    age: 0,
    fxAge: 0,
    auto,
    manual,
    playing: false,
    freeze: 0,
    spent: 0,
    effects: [],
    intro: (n === 6 && !save.ice) || (!!lessons[n] && !save.seen.includes(n)),
    won: false,
  });
  setupBoard(g);
  sfx("start");
  persist();
}
function layout(g = game) {
  let cell = Math.min(g.n === 3 ? 45 : 49, (H - 265) / (g.h + 1.5), 346 / (g.w + 1.5));
  return {
    cell,
    x: 180 - (g.w * cell) / 2,
    y: H / 2 + ([0, 7.5, 8.5, 8, 7, 5, 7.5][g.n] ?? 4) - (g.h * cell) / 2,
  };
}
function spendLife() {
  if (!full && !unlimited()) {
    if (save.life === 5) save.next = Date.now() + refill;
    save.life = Math.max(0, save.life - 1);
    persist();
  }
}
function fail() {
  if (game.lost) return;
  game.lost = true;
  spendLife();
  sfx("lose");
  stack = [];
  game.breakAt = now;
  after = { at: now + 0.54, fn: () => showModal("failed") };
}
function retry() {
  if (modal === "retry" && !game.lost) {
    spendLife();
    game.lost = true;
  }
  if (!save.life) {
    if (modal === "retry") modal = "failed";
    showModal("lives", true);
  } else launch(game?.n ?? save.level);
}
function buy(price) {
  if (save.coins < price) {
    showModal("storeOverlay", true);
    return false;
  }
  save.coins -= price;
  return true;
}
const extraCost = () => [900, 1900, 2900][Math.min(2, game.spent)];
function extend() {
  if (!buy(extraCost())) return;
  game.spent++;
  game.addTime = 30;
  if (game.exploded) {
    for (let p of game.blocks)
      if (p.bomb != null && !p.frost && !p.hidden) {
        p.bomb += 30;
        p.revived = game.age;
      }
    game.exploded = null;
  } else {
    game.time += 30;
    game.add = game.age;
  }
  persist();
  sfx("cash");
  closeModal();
}
function win() {
  const g = game;
  if (g.won) return;
  g.won = true;
  g.clear = g.age;
  g.newWin = !save.won.includes(g.n);
  if (g.newWin) {
    save.won.push(g.n);
    save.level = Math.min(lastLevel, Math.max(save.level, g.n + 1));
    if (g.n >= 4) save.coins += prize(g);
    journeyAward(g);
    persist();
  }
  sfx("win");
  if (g.n >= 4) showModal("congrats");
}
function results() {
  displayCoins = save.coins;
  showModal("results");
}
function collect(home = false, double = false) {
  if (after || game.claimed) return;
  game.claimed = true;
  if (double && game.newWin) {
    save.coins += prize(game);
    persist();
    say("Offline preview  +" + prize(game), true);
  }
  sfx("cash");
  game.fly = now;
  after = {
    at: now + (double ? 1 : 0.8),
    fn: () => (home || game.n === lastLevel ? town() : game.n >= 11 ? nextPrelevel() : launch(game.n + 1)),
  };
}
function tool(i) {
  if (!game || modal || closing || game.cast || game.exit || game.won || game.time <= 0) return;
  if (i === 0 && game.freeze > 0) return;
  game.focus = null;
  if (target) {
    target = 0;
    return;
  }
  if (!save.tools[i] && save.coins < prices[i]) {
    showModal("storeOverlay", true);
    return;
  }
  game.playing = true;
  if (i) {
    target = i;
    game.aim = i;
  } else {
    debit(0);
    freeze();
  }
}
function debit(i) {
  if (save.tools[i]) save.tools[i]--;
  else save.coins -= prices[i];
  persist();
}
const freezeImpact = () => cfg[17].Delay + 0.105;
function freeze() {
  game.freeze = W.timeFreezeDurationAsSeconds;
  game.frost = game.age;
  sfx("freeze");
}
function attack(p, free = false) {
  if (p?.hidden) return;
  if (!target || modal || game.cast || !game.blocks.includes(p) || !game.time) return;
  game.focus = null;
  let i = target;
  target = 0;
  if (!free) debit(i);
  sfx(i === 2 ? "saucer" : "launch");
  const g = game,
    top = p.y + p.h / 2 <= g.h / 2,
    left = p.x + p.w / 2 < g.w / 2;
  const victims = [p];
  if (i === 2) {
    const distance = (b) => Math.hypot(b.x - p.x, b.y - p.y);
    victims.push(
      ...g.blocks
        .filter((b) => b !== p && !b.hidden && b.color === p.color)
        .sort((a, b) => distance(a) - distance(b)),
    );
  }
  const lifts =
    i === 2
      ? victims.map((piece, index) => ({
          piece,
          start: 0.25 + index * cfg[19].BlockConsecutiveDelay,
        }))
      : [];
  g.cast = {
    i,
    p,
    start: g.age,
    dur:
      i === 2
        ? lifts.at(-1).start + cfg[12].UfoMoveDuration
        : cfg[18][(top ? "Top" : "Bottom") + (left ? "Left" : "Right") + "Duration"],
    victims,
    lifts,
    taken: 0,
  };
}
function intakePoint() {
  const { y, cell } = layout();
  return { x: game.w / 2, y: Math.max(-0.98, (138 - y) / cell) };
}
function advanceUfo(a, t) {
  while (a.taken < a.lifts.length) {
    const { piece, start } = a.lifts[a.taken];
    if (t + 1e-8 < start + cfg[12].UfoMoveDuration) break;
    a.taken++;
    a.pulse = t;
    game.shake = { type: 2, start: game.fxAge };
    burst(piece, null, intakePoint());
    sfx("intake", a.taken);
    remove([piece]);
  }
  if (t >= a.dur + cfg[19].UfoHitPunchDuration) {
    game.cast = null;
    if (empty(game)) win();
  }
}
function pick(x, y, exact = false) {
  let best = exact ? 0.000001 : 0.3,
    found;
  for (let p of game.blocks)
    if (!p.hidden)
      for (let [i, j] of p.cells) {
        let dist = Math.hypot(
          Math.max(0, Math.abs(p.x + i + 0.5 - x) - 0.5),
          Math.max(0, Math.abs(p.y + j + 0.5 - y) - 0.5),
        );
        if (dist < best) {
          best = dist;
          found = p;
        }
      }
  return found;
}
// Analytic per-axis clearance over the union of unit cells.
function limit(p, axis, delta, x = p.x, y = p.y) {
  let a = axis ? y : x,
    b = axis ? x : y,
    cap = axis ? game.h - p.h : game.w - p.w;
  if (p.axis && p.axis !== axis + 1) return 0;
  let d = clamp(delta, -a, cap - a);
  if (game.grid) {
    const stops = ([u, v]) => {
      for (let i of p.cells) {
        if (Math.abs(b + i[1 - axis] - (axis ? u : v)) >= 0.999999) continue;
        const gap = (axis ? v : u) - a - i[axis];
        if (d > 0 && gap > 0) d = Math.min(d, Math.max(0, gap - 1));
        if (d < 0 && gap < 0) d = Math.max(d, Math.min(0, gap + 1));
      }
    };
    game.barriers.forEach(stops);
    for (const zone of game.filters) if (zone.color !== p.color) zone.cells.forEach(stops);
  }
  for (let q of game.blocks) {
    if (p === q || (p.link && p.link === q.link)) continue;
    for (let i of p.cells)
      for (let j of q.cells) {
        if (Math.abs(b + i[1 - axis] - (axis ? q.x : q.y) - j[1 - axis]) >= 0.999999) continue;
        let gap = (axis ? q.y : q.x) + j[axis] - a - i[axis];
        if (d > 0 && gap > 0) d = Math.min(d, Math.max(0, gap - 1));
        if (d < 0 && gap < 0) d = Math.max(d, Math.min(0, gap + 1));
      }
  }
  return d;
}
function gate(p, range = 0.18) {
  let g = game;
  for (let d of g.doors) {
    if (p.color !== d.color || d.ice || d.closed || (p.star && !d.star) || p.frost || d.unlock > g.age)
      continue;
    let dist =
      d.dx < 0 ? p.x - d.edge : d.dx ? d.edge - p.x - p.w : d.dy < 0 ? p.y - d.edge : d.edge - p.y - p.h;
    if (dist < -0.00001) continue;
    let pos = d.dx ? p.y : p.x,
      span = d.dx ? p.h : p.w,
      end = d.start + d.span - span;
    if (end < d.start || dist > range || pos < d.start - 0.24 || pos > end + 0.24) continue;
    let cross = clamp(Math.round(pos), d.start, end);
    // IvyDoorObstacle stores blocked positions, not a lock for the full rail.
    if (d.ivy && p.cells.some((cell) => d.ivy.has(cross + cell[d.dx ? 1 : 0]))) continue;
    if (Math.abs(limit(p, d.dx ? 1 : 0, cross - pos) - (cross - pos)) > 1e-5) continue;
    if (
      p.link &&
      partners(p).some((q) => Math.abs(limit(q, d.dx ? 1 : 0, cross - pos) - (cross - pos)) > 1e-5)
    )
      continue;
    let x = d.dx ? p.x : cross,
      y = d.dx ? cross : p.y;
    let blocked = false;
    for (let [i, j] of p.cells)
      for (let q of g.blocks)
        if (p !== q)
          for (let [k, l] of q.cells) {
            let dx = q.x + k - x - i,
              dy = q.y + l - y - j;
            if (
              Math.abs(d.dx ? dy : dx) < 0.999999 &&
              dx * d.dx + dy * d.dy > 0 &&
              ((d.dx ? q.x + k : q.y + l) + 0.5 - d.edge) * (d.dx + d.dy) < 0
            )
              blocked = true;
          }
    const obstacles = g.grid
      ? g.barriers.concat(...g.filters.filter((b) => b.color !== p.color).map((b) => b.cells))
      : [];
    for (let [u, v] of obstacles) {
      if (((d.dx ? u : v) + 0.5 - d.edge) * (d.dx + d.dy) >= 0) continue;
      for (let [i, j] of p.cells)
        if (Math.abs(d.dx ? v - y - j : u - x - i) < 0.99999 && (u - x - i) * d.dx + (v - y - j) * d.dy > 0)
          blocked = true;
    }
    if (!blocked) return { d, x, y, dist };
  }
}
// A lost pointer before the end of capture may return to a legal seat.
// Pointer-up or the end of the physical transfer commits it permanently.
function finishContact(cancel) {
  const e = game?.exit;
  if (!e?.contact) return;
  if (cancel) {
    game.effects = game.effects.filter((fx) => fx.exit !== e);
    e.d.hit = e.previousHit;
    game.exit = null;
    drag = e.contact;
  }
  e.contact = null;
}
function clearance(group, axis, delta, ox = 0, oy = 0) {
  for (let q of group) {
    delta = limit(q, axis, delta, q.x + ox, q.y + oy);
    if (!delta) break;
  }
  return delta;
}
function translateGroup(group, axis, delta) {
  if (!delta) return;
  delta = clearance(group, axis, delta);
  for (let q of group) q[axis ? "y" : "x"] += delta;
}
function ingest(p, m) {
  if (p.link) {
    const group = partners(p);
    translateGroup(group, 0, m.x - p.x);
    translateGroup(group, 1, m.y - p.y);
    for (const q of group) {
      q.x = Math.round(q.x);
      q.y = Math.round(q.y);
    }
  }
  let g = game,
    { d, x, y, dist } = m;
  g.exit = { p, d, x: x + d.dx * dist, y: y + d.dy * dist, start: g.age };
  g.exit.contact = drag;
  g.exit.previousHit = d.hit;
  d.hit = g.fxAge;
  drag = null;
}
function startDrag(p, x, y) {
  game.playing = true;
  const group = partners(p);
  if (group.some(unavailable)) {
    p.bump = game.age;
    sfx("stop");
    if (p.lock) say("Clear the matching gems first");
    return;
  }
  p.seat = null;
  drag = { p, group, x, y, px: p.x, py: p.y, start: game.age, initialGate: gate(p)?.d };
  sfx("pick");
}
// A finger often rounds a corner just short of a cell boundary. Only guide
// the piece to the nearest lane if BOTH legs are clear for the entire group.
function guideTurn(a, axis, travel) {
  const { p, group } = a;
  const cross = axis ? p.x : p.y;
  const shift = Math.round(cross) - cross;
  const error = Math.abs(shift);
  if (error < 1e-6 || Math.abs(travel) < Math.max(0.14, error + 0.06)) return false;
  const step = Math.sign(travel) * 0.1;
  if (Math.abs(clearance(group, axis, step)) > 1e-6) return false;
  if (Math.abs(clearance(group, 1 - axis, shift) - shift) > 1e-6) return false;
  const free = clearance(group, axis, step, axis ? shift : 0, axis ? 0 : shift);
  if (Math.abs(free - step) > 1e-6) return false;
  translateGroup(group, 1 - axis, shift);
  return true;
}
function captureDrag(a, dx, dy) {
  const { p } = a,
    m = gate(p);
  // Sliding into a new lane can trigger a transverse exit. A piece
  // already in the mouth still requires an outward push.
  if (!m) return false;
  const aligned = m.d !== a.initialGate && (p.x !== a.px || p.y !== a.py) && m.dist < 0.08;
  if (!aligned && dx * m.d.dx + dy * m.d.dy <= 0.16) return false;
  ingest(p, m);
  return true;
}
function moveDrag(x, y) {
  if (!drag) return;
  const a = drag,
    { p, group } = a,
    dx = x - a.x,
    dy = y - a.y;
  if (!a.moved && Math.hypot(dx, dy) < 0.065) return;
  a.moved = true;
  const tx = a.px + dx,
    ty = a.py + dy;
  const u = clamp(tx, 0, game.w - p.w),
    v = clamp(ty, 0, game.h - p.h);
  // Continue the blocked component as soon as the other axis clears it,
  // even if the entire bend arrived in one pointer event.
  for (let pass = 0; pass < 2; pass++) {
    const mx = u - p.x,
      my = v - p.y;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 0.1));
    const vertical = Math.abs(my) > Math.abs(mx);
    for (let k = n; k > 0; k--) {
      const ox = p.x,
        oy = p.y;
      const sx = clamp((u - ox) / k, -0.1, 0.1),
        sy = clamp((v - oy) / k, -0.1, 0.1);
      if (vertical) translateGroup(group, 1, sy);
      translateGroup(group, 0, sx);
      if (!vertical) translateGroup(group, 1, sy);
      if (captureDrag(a, dx, dy)) return;
      if (p.x === ox && p.y === oy) break;
    }
    if (pass || (Math.abs(u - p.x) < 1e-6 && Math.abs(v - p.y) < 1e-6)) break;
    if (guideTurn(a, 0, u - p.x) || guideTurn(a, 1, v - p.y)) {
      if (captureDrag(a, dx, dy)) return;
    }
  }
  a.rx = clamp(tx - p.x, -0.15, 0.15);
  a.ry = clamp(ty - p.y, -0.15, 0.15);
  if (!a.bump && Math.hypot(a.rx, a.ry) > 0.1) {
    a.bump = game.age;
    sfx("stop");
  }
}
function settle(cancel = false) {
  if (!drag) return;
  let { p, group, moved, initialGate, px, py } = drag,
    ox = p.x,
    oy = p.y;
  drag = null;
  let x = Math.round(ox),
    y = Math.round(oy);
  translateGroup(group, 0, x - ox);
  translateGroup(group, 1, y - oy);
  for (let q of group) {
    q.x = Math.round(q.x);
    q.y = Math.round(q.y);
  }
  let m = moved && !cancel && gate(p);
  if (m && m.d !== initialGate && (p.x !== px || p.y !== py)) {
    ingest(p, m);
    return;
  }
  p.seat = { x: ox, y: oy, t: game.age };
  spawnQueue();
  sfx("seat");
}
function remove(victims, door) {
  let g = game;
  g.blocks = g.blocks.filter((p) => !victims.includes(p));
  for (const p of victims) advanceObstacles(p);
  let damaged = false,
    broken = false;
  for (let d of g.doors) {
    if (d.ice) {
      d.ice = Math.max(0, d.ice - victims.length);
      d.crack = g.fxAge;
      damaged = true;
      if (!d.ice) {
        d.unlock = g.age + 0.3;
        broken = true;
        iceBurst(d);
      } else iceBurst(d, 4);
    }
    if (!d.retire && !hasColor(g, d.color)) d.retire = d === door ? d.hit : g.fxAge;
  }
  if (damaged) sfx(broken ? "shatter" : "crack");
  if (empty(g) && !g.cast) win();
}
function advance(dt) {
  now += dt;
  regen();
  updateNav(dt);
  if (after && now >= after.at) {
    let f = after.fn;
    after = null;
    f();
  }
  dim = clamp(dim + (target ? 1 : -1) * dt * 5);
  if (!game?.fly || now - game.fly > 0.31) displayCoins = mix(displayCoins, save.coins, clamp(dt * 12));
  if (closing && now - closing.start >= (closing.duration ?? 0.18) - 1e-8) closing = null;
  if (modal === "congrats" && now - opened >= cfg[3]._animationsDuration) results();
  const g = game;
  if (!g) return;
  // Debris and gate light have their own clock. Never advance a pending
  // move, payment or timer from behind an overlay.
  g.fxAge += dt;
  if (g.keyFlights) g.keyFlights = g.keyFlights.filter((k) => g.fxAge - k.start < 0.47);
  if (g.effects.length) g.effects = g.effects.filter((e) => g.fxAge - e.t < (e.lifetime ?? 0.49));
  if (modal || closing) return;
  g.age += dt;
  if (g.freeze && g.age - g.frost >= freezeImpact() && g.age - g.frost - dt < freezeImpact())
    g.shake = { type: 0, start: g.fxAge };
  if (g.intro && g.age >= (g.manual ? 1 : 0.4)) {
    g.intro = false;
    showModal(g.n === 6 ? "iceIntro" : "lesson");
    return;
  }
  if (g.won) {
    if (g.n < 4 && g.age - g.clear >= 1.78) launch(g.n + 1, true);
    return;
  }
  if (g.rockets && !g.cast && !g.exit && !drag && g.time > 0) {
    let p = g.blocks.find((p) => !p.hidden);
    if (p) {
      g.rockets--;
      target = 1;
      attack(p, true);
    }
  }
  if (g.playing && g.time > 0 && !g.exploded) {
    let before = Math.ceil(g.time);
    if (g.freeze > 0) g.freeze = g.freeze <= dt + 1e-8 ? 0 : g.freeze - dt;
    else {
      g.time = g.time <= dt + 1e-8 ? 0 : g.time - dt;
      if (g.time) tickBombs(g, dt);
    }
    if (Math.ceil(g.time) !== before && (Math.ceil(g.time) === 20 || g.time <= 10)) {
      g.alert = g.age;
      sfx("alert");
    }
  }
  if (g.time <= 0 || g.exploded) {
    target = 0;
    pressed = g.focus = null;
    settle(!!g.exploded);
  }
  if (g.exit) {
    let { p, d, start } = g.exit,
      t = g.age - start;
    if (t >= cfg[12].ExitSfxTime && !g.exit.sounded) {
      g.exit.sounded = true;
      sfx("exit");
    }
    if (t >= cfg[13].FxTimeV2 && !g.exit.fx) {
      g.exit.fx = true;
      burst(p, d);
    }
    if (t >= cfg[12].SnapToDoorDuration + cfg[12].MoveThroughDoorDuration) {
      p.x = Math.round(g.exit.x);
      p.y = Math.round(g.exit.y);
      g.exit = null;
      remove([p], d);
    }
  }
  if (g.cast) {
    let a = g.cast,
      t = g.age - a.start;
    if (a.i === 2) advanceUfo(a, t);
    else {
      if (t >= a.dur && !a.hit) {
        a.hit = true;
        g.shake = { type: 1, start: g.fxAge };
        sfx("blast");
        burst(a.p);
      }
      if (t >= a.dur + cfg[12].RocketHitScaleDuration) {
        g.cast = null;
        remove(a.victims);
      }
    }
  }
  if ((!g.time || g.exploded) && !g.exit && !g.cast && !g.won) {
    showModal("timeout");
    sfx("lose");
  }
}
