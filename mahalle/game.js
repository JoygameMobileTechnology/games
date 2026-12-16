'use strict';
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)),
  mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t)),
  back = (t) => 1 + 2.70158 * (clamp(t) - 1) ** 3 + 1.70158 * (clamp(t) - 1) ** 2;
const copy = (o) => JSON.parse(JSON.stringify(o)),
  dt = 1 / 60;
let H = 740,
  ratio = 1,
  testing = false,
  stress = false,
  mode = 'campaign',
  storageKey = 'mahalle_v1',
  game = null,
  profile,
  route = 'loading',
  panels = [],
  clock = 0,
  age = 0,
  pay = null,
  transition = null,
  toast = null,
  tabSlide = null;
function defaults(full = false) {
  return {
    hearts: 5,
    lifeAt: 0,
    coins: full ? 9999999999 : rules.coin_start,
    won: full ? 3 : 0,
    avatar: 'AvatarIconJones',
    name: '',
    lang: 'en',
    notifications: false,
    music: true,
    sound: true,
    haptic: true,
    hints: true,
    guide: [],
    save: null,
    attempt: 0,
    grants: 0,
    lastGrant: -1,
    full,
  };
}
function readProfile() {
  try {
    return JSON.parse(localStorage.getItem(storageKey + mode)) || defaults(mode === 'sandbox');
  } catch {
    return defaults(mode === 'sandbox');
  }
}
function commit() {
  profile.save = game;
  try {
    localStorage.setItem(storageKey + mode, JSON.stringify(profile));
  } catch {}
}
function regen() {
  if (profile.hearts >= 5) {
    profile.lifeAt = 0;
    return;
  }
  let now = Date.now();
  if (!profile.lifeAt) profile.lifeAt = now + 1800000;
  if (now >= profile.lifeAt) {
    let count = 1 + Math.floor((now - profile.lifeAt) / 1800000);
    profile.hearts = Math.min(5, profile.hearts + count);
    profile.lifeAt = profile.hearts === 5 ? 0 : profile.lifeAt + count * 1800000;
    commit();
  }
}
function tr(en, tur) {
  return profile.lang === 'tr' ? tur : en;
}
const label = (type) => shop().families[type][profile.lang],
  shop = () => shops[game.level - 1],
  items = () => shop().props,
  topPanel = () => panels.at(-1)?.id,
  active = () => route === 'room' && !panels.length && !transition && game?.state === 'play';
function notify(en, tur) {
  toast = { s: tr(en, tur), t: clock };
}
function openPanel(id, data = {}) {
  panels.push({ id, t: clock, ...data });
  sound.play('open');
}
function closePanel() {
  retirePanel(panels.pop());
  nameField.hidden = true;
}
function page(id) {
  route = id;
  age = 0;
  panels = [];
  toast = null;
  nameField.hidden = true;
}
function goHome(tab = 'home') {
  dissolve(pay ? 0.6 : 0.29);
  game = null;
  if (!testing) releaseRooms();
  page(tab);
  commit();
}
function restore() {
  profile = readProfile();
  game = profile.save;
  regen();
  if (game) {
    page('room');
    ensureRoom(game.level);
    if (game.state === 'full') openPanel('trayFull');
    if (game.state === 'lost') openPanel('failed');
  } else if (!profile.attempt && !profile.full) start(1, true);
  else page('home');
}
function start(level, intro = false, retry = false) {
  regen();
  if (!intro && !profile.full && !profile.hearts) {
    openPanel('lives', { level });
    return false;
  }
  dissolve(retry ? 0.15 : 0.22);
  if (!intro && !profile.full) {
    profile.hearts--;
    regen();
  }
  profile.attempt++;
  const guided = !profile.guide.includes(level) && !profile.full;
  game = {
    level,
    id: profile.attempt,
    time: 0,
    state: 'play',
    zoom: 1,
    cx: 0,
    cy: 0,
    guide: guided && level < 3 ? (level === 1 ? 'tap' : 'pinch') : '',
    tour: level === 3,
    alive: shops[level - 1].props.map(() => true),
    bins: [],
    next: 0,
    slots: 5,
    tray: [],
    reserve: [],
    flights: [],
    effects: [],
    rescues: 0,
    chain: 0,
    matched: 0,
    lastMatch: -30,
    lastPick: 0,
    lastPraise: -20,
    hintCount: 0,
    hintAt: 10,
    guideCount: 0,
    denied: {},
    warnAt: -10,
  };
  game.bins = [order(70), order(180)];
  page('room');
  ensureRoom(level);
  transition = { time: 0, duration: intro ? 0.36 : retry ? 0.17 : 0.74, retry };
  commit();
  return true;
}
function order(x) {
  let o = shop().orders[game.next++];
  return { type: o.Type, count: o.Count, got: 0, reserved: 0, x, at: -2, land: -2, phase: 'open' };
}
function fail() {
  dissolve(0.14);
  game.state = 'lost';
  panels = [];
  openPanel('failed');
  sound.play('lost');
  commit();
}
function clearRoom() {
  const g = game;
  g.state = 'clear';
  g.endAt = g.time;
  g.guide = '';
  g.hint = null;
  g.tour = false;
  profile.hearts = Math.min(profile.hearts + 1, 5);
  regen();
  profile.won = Math.max(profile.won, g.level);
  if (!profile.guide.includes(g.level)) profile.guide.push(g.level);
  sound.play('clear');
  commit();
}
function grant(double = false) {
  if (game?.state !== 'results' || profile.lastGrant === game.id) return;
  profile.lastGrant = game.id;
  profile.grants++;
  const amount = rules.reward_base[0] * (double ? 2 : 1);
  profile.coins += amount;
  pay = { amount, t: clock };
  goHome();
  sound.play('confirm');
}
// The mask is sampled in source space, never from a potentially tainted file:// canvas.
function initGeometry() {
  for (const s of shops)
    for (const p of s.props) {
      const [u, v, w, h, bits] = masks[p.sheet][p.cell],
        m = atob(bits);
      p.src = [u, v, w, h];
      p.w = (p.longEdge * w) / Math.max(w, h);
      p.h = (p.longEdge * h * (p.foreshorten ?? 1)) / Math.max(w, h);
      // Project a fold or flat tool along the supporting edge. Sample from
      // the unprojected cell so thin silhouettes retain their hit density.
      const slope = p.slope ?? 0;
      p.span = p.h + Math.abs(slope) * p.w;
      p.left = p.x - p.w / 2;
      p.top = p.y - p.h / 2;
      p.index = p.peel - 1;
      p.mask = (x, y) => {
        let i = ((x - p.left) * 64) / p.w,
          j = ((y - p.top - slope * (x - p.x)) * 64) / p.h;
        if (i < 0 || i >= 64 || j < 0 || j >= 64) return false;
        // The front of the receiving vessel hides the inserted base. Match
        // the quadratic lip in worldPaint, including for hints and covering.
        if (p.rim && y > p.rim[0] - p.rim[1] * (i / 32 - 1) ** 2) return false;
        let k = (j | 0) * 64 + (p.flip ? 63 - (i | 0) : i | 0);
        return !!(m.charCodeAt(k >> 3) & (128 >> (k & 7)));
      };
      p.points = [];
      for (let j = 0; j < 40; j++)
        for (let i = 0; i < 40; i++) {
          let x = p.left + (p.w * (i + 0.5)) / 40,
            y = p.top + (p.h * (j + 0.5)) / 40 + slope * (x - p.x);
          if (p.mask(x, y)) p.points.push([x, y]);
        }
      p.covers = [];
      for (const q of s.props.slice(0, p.index)) {
        if (
          Math.abs(q.x - p.x) > (q.w + p.w) / 2 ||
          Math.abs(q.y - p.y) > (q.span + p.span) / 2
        ) continue;
        // Sample both ways. A whisk wire can fall between the sample
        // points of a large object beneath it, and vice versa.
        if (
          p.points.some(([x, y]) => q.mask(x, y)) ||
          q.points.some(([x, y]) => p.mask(x, y))
        ) p.covers.push(q.index);
      }
    }
}
function exposed(p) {
  return !p.covers.some((i) => game.alive[i]);
}
const scale = () => (H / 1560) * game.zoom,
  screen = (x, y) => [180 + (x - game.cx) * scale(), H / 2 + (y - 780 - game.cy) * scale()],
  world = (x, y) => [game.cx + (x - 180) / scale(), 780 + game.cy + (y - H / 2) / scale()];
function bounds() {
  let w = Math.max(0, shop().w / 2 - 180 / scale()),
    h = Math.max(0, 780 - H / 2 / scale());
  game.cx = clamp(game.cx, -w, w);
  game.cy = clamp(game.cy, -h, h);
}
function zoomAt(z, x, y, oldX = x, oldY = y) {
  interruptHint();
  const [u, v] = world(oldX, oldY);
  game.tour = false;
  game.zoom = clamp(z, 1, 2);
  game.cx = u - (x - 180) / scale();
  game.cy = v - 780 - (y - H / 2) / scale();
  bounds();
  if (game.guide === 'pinch' && game.zoom >= 1.15) game.guide = '';
}
function dest(type) {
  let choice;
  for (let b of game.bins)
    if (
      b.phase === 'open' &&
      b.type === type &&
      b.reserved < b.count &&
      (!choice || b.reserved > choice.reserved)
    )
      choice = b;
  return choice;
}
function guideItem() {
  return items().find((p) => game.alive[p.index] && p.type === shop().orders[0].Type && exposed(p));
}
function deny(p, covered) {
  game.denied[p.index] = game.time;
  if (profile.haptic && !testing) navigator.vibrate?.([15, 28, 12]);
  sound.play('error');
  if (covered && !game.coverExplained) {
    game.coverExplained = true;
    notify('Pick the top item first!', 'Önce üstteki eşyayı al!');
    commit();
  }
}
function interruptHint() {
  if (!game) return;
  game.panHint = game.hint = null;
  game.hintAt = game.time + rules.hint[0][Math.min(2, game.hintCount)];
}
// Aim at actual opaque, unblocked pixels. A handle or the hole of a ring can contain air.
function aimPoint(p) {
  let best,
    distance = Infinity;
  for (let point of p.points) {
    const [x, y] = screen(...point),
      d = (p.x - point[0]) ** 2 + (p.y - point[1]) ** 2;
    if (x < 16 || x > 344 || y < 222 * ratio || y > H - 18 || d >= distance) continue;
    if (items().some((q) => q.index < p.index && game.alive[q.index] && q.mask(...point))) continue;
    best = point;
    distance = d;
  }
  return best;
}
function updateHints(g) {
  if (fingers.size || g.guide || g.tour) {
    interruptHint();
    return;
  }
  if (!profile.hints) {
    if (g.hint || g.panHint) interruptHint();
    return;
  }
  if (g.hint && g.time - g.hint.t >= 4) g.hint = null;
  if (g.time < g.hintAt || g.hintCount >= rules.hint[1]) return;
  const valid = (p) => g.alive[p.index] && dest(p.type) && exposed(p);
  const pan = g.panHint;
  if (pan) {
    if (!valid(items()[pan.i])) {
      g.panHint = null;
      return;
    }
    const u = (g.time - pan.t) / pan.duration;
    g.cx = mix(pan.x, pan.tx, ease(u));
    g.cy = mix(pan.y, pan.ty, ease(u));
    bounds();
    if (u < 1) return;
    g.panHint = null;
  }
  const choices = items().filter(valid);
  if (pan) choices.sort((a, b) => Number(b.index === pan.i) - Number(a.index === pan.i));
  for (const p of choices) {
    const [x, y] = screen(p.x, p.y);
    if (x < 14 || x > 346 || y < 221 * ratio || y > H - 16) continue;
    const point = aimPoint(p);
    if (!point) continue;
    g.hint = { i: p.index, t: g.time, point };
    g.hintCount++;
    g.hintAt = g.time + rules.hint[0][Math.min(2, g.hintCount)];
    return;
  }
  if (!choices.length || pan) {
    g.hintAt = g.time + 0.5;
    return;
  }
  const distance = (p) => Math.hypot(p.x - g.cx, p.y - 780 - g.cy - 105 / scale());
  const p = choices.sort((a, b) => distance(a) - distance(b))[0];
  const x = g.cx,
    y = g.cy;
  g.cx = p.x;
  g.cy = p.y - 780 - 105 / scale();
  bounds();
  g.panHint = {
    i: p.index,
    x,
    y,
    tx: g.cx,
    ty: g.cy,
    t: g.time,
    duration: clamp((Math.hypot(x - g.cx, y - g.cy) * scale()) / 600, 0.36, 0.82),
  };
  g.cx = x;
  g.cy = y;
}
function target(x, y) {
  const G = game.guide === 'tap' ? guideItem() : null;
  let direct = items().find((p) => game.alive[p.index] && p.mask(x, y));
  if (direct && (!G || direct === G) && exposed(direct)) return direct;
  let nearest,
    r = (30 / game.zoom) ** 2;
  for (let p of items()) {
    if (
      !game.alive[p.index] ||
      (G && p !== G) ||
      !dest(p.type) ||
      Math.abs(p.x - x) > p.w / 2 + 30 ||
      Math.abs(p.y - y) > p.span / 2 + 30 ||
      !exposed(p)
    )
      continue;
    for (const [u, v] of p.points) {
      let d = (u - x) ** 2 + (v - y) ** 2;
      if (d < r) {
        r = d;
        nearest = p;
      }
    }
  }
  if (!nearest && direct) {
    deny(direct, !exposed(direct));
  } else if (!nearest) sound.play('miss');
  return nearest;
}
function tapRoom(x, y) {
  if (!active() || (game.guide === 'tap' && game.time < 0.5)) return;
  game.tour = false;
  interruptHint();
  let p = target(...world(x, y));
  if (p) pick(p);
  return p;
}
const trayX = (i, res = game.reserve.length) => (res ? 39 + i * 41.6 : 55 + i * 41.6);
function fly(p, b, x, y, size, delay = 0, auto = false) {
  if (b) b.reserved++;
  else {
    game.tray.push(p.index);
    if (game.tray.length === game.slots - 1) {
      game.warnAt = game.time;
      sound.play('warn');
    }
    game.tag = { i: p.index, t: game.time };
  }
  let dist = Math.hypot(x - (b ? b.x : trayX(game.tray.length - 1)), y - (b ? 84 : 172) * ratio);
  // The camera spans 10 world units at base height. Flights use the fixed UI plane.
  let travel = clamp(dist / (H / 10) / 14.102564, 0.35, 0.7);
  game.flights.push({
    i: p.index,
    x,
    y,
    size,
    delay,
    auto,
    t: 0,
    bin: game.bins.indexOf(b),
    dur: b ? 0.18 + clamp(travel * 0.85, 0.3, 0.52) : travel,
  });
}
function pick(p, forced, delay = 0) {
  const g = game,
    b = forced || dest(p.type);
  if (!g.alive[p.index]) return false;
  if (!b && g.tray.length >= g.slots) {
    deny(p, false);
    return false;
  }
  g.alive[p.index] = false;
  const [x, y] = screen(p.x, p.y);
  fly(p, b, x, y, p.longEdge * scale(), delay);
  if (g.guide === 'pinch' || (g.guide === 'tap' && !guideItem())) g.guide = '';
  g.guideCount++;
  interruptHint();
  if (!b) g.chain = 0;
  else if (!forced && g.lastPick && g.time - g.lastPick >= 7 && g.time - g.lastPraise >= 20) {
    g.flights.at(-1).nice = true;
    g.lastPraise = g.time;
  }
  g.lastPick = g.time;
  commit();
  return true;
}
function effect(kind, x, y, extra = {}) {
  game.effects.push({ kind, x, y, t: game.time, ...extra });
}
// Count actual launches, including staggered Fill picks, independently of flight distance.
function markPickup(f) {
  const g = game,
    p = items()[f.i];
  g.chain = g.time - g.lastMatch <= 0.5 ? g.chain + 1 : 1;
  g.lastMatch = g.time;
  const n = g.chain % 3 === 0 ? g.chain / 3 : 0;
  const kind = n || f.nice ? 'praise' : 'check';
  if (kind === 'praise') {
    for (const e of g.effects) if (e.kind === 'praise' && !e.retire) e.retire = g.time + 0.09;
  }
  effect(kind, p.x, p.y, { n, t: g.time + 0.09 });
}
function pull() {
  const g = game,
    old = g.tray.slice(),
    res = g.reserve.length;
  let k = 0;
  for (const i of [...g.reserve].reverse().concat(old)) {
    if (g.flights.some((f) => f.i === i)) continue;
    let p = items()[i],
      b = dest(p.type);
    if (!b) continue;
    let j = g.reserve.indexOf(i),
      from = j !== -1;
    if (from) g.reserve.splice(j, 1);
    else g.tray.splice(g.tray.indexOf(i), 1);
    fly(p, b, from ? 335 : trayX(old.indexOf(i), res), 172 * ratio, 32, k++ * 0.08, true);
  }
  if (k) {
    g.shift = { old, res, t: g.time };
  }
}
function land(f) {
  const g = game,
    b = g.bins[f.bin];
  if (profile.haptic && !testing) navigator.vibrate?.(9);
  if (f.reserve) {
    sound.play('drop');
    return;
  }
  if (!b) {
    g.slotLand = { i: f.i, t: g.time };
    sound.play('drop');
    return;
  }
  b.got++;
  b.land = g.time;
  g.matched++;
  sound.play('land', Math.min(9, b.got * 1.5));
  effect('spark', b.x, 85 * ratio);
  const badge = rules.badge_threshold[g.level]?.indexOf(g.matched);
  if (badge >= 0) g.badge = { t: g.time, percent: [25, 50, 75, 90][badge] };
  if (b.got === b.count) {
    b.phase = 'closing';
    b.at = g.time;
    b.launch = g.time - f.dur;
  }
}
function reflow() {
  const g = game,
    live = g.bins.filter((b) => b.phase !== 'gone'),
    lock = g.next < shop().orders.length;
  live.forEach((b, i) => {
    let x = 180 + (i - ((lock ? 3 : live.length) - 1) / 2) * 110;
    if (x !== (b.goal ?? b.x)) {
      b.origin = b.x;
      b.goal = x;
      b.move = g.time;
    }
    if (b.goal) b.x = mix(b.origin, b.goal, ease((g.time - b.move - 0.1) / 0.4));
  });
}
// From the last pickup launch, independent of the height of its shelf.
const signAt = 4.12 - 1.64,
  resultAt = 7.1 - 1.64;
function closeAge(b) {
  return game.time - (b.launch ?? b.at - 0.66);
}
function advance() {
  let g = game;
  g.time += dt;
  if (g.state === 'clear') {
    if (g.time - g.endAt >= signAt) {
      g.state = 'winSign';
      sound.play('win');
      commit();
    }
    return;
  }
  if (g.state === 'winSign') {
    if (!g.lettersIn && g.time - g.endAt >= signAt + 0.86) {
      g.lettersIn = true;
      sound.play('letters');
    }
    if (g.time - g.endAt >= resultAt) {
      g.state = 'results';
      sound.play('open');
      commit();
    }
    return;
  }
  if (g.state !== 'play') return;
  if (g.tour) {
    let e = shop().w / 2 - 180 / scale() - 25,
      t = g.time;
    g.cx =
      e *
      (t < 0.9 ? ease(t / 0.8) : t < 2.6 ? 1 - 2 * ease((t - 0.9) / 1.6) : ease((t - 2.6) / 0.8) - 1);
    if (t >= 3.4) g.tour = false;
  }
  updateHints(g);
  g.effects = g.effects.filter((e) => g.time - e.t < 1.3);
  let dirty = false;
  for (const f of [...g.flights]) {
    if (!f.sounded && f.t >= f.delay) {
      sound.play(f.reserve ? 'slide' : 'lift');
      f.sounded = true;
    }
    if (!f.auto && f.bin >= 0 && !f.marked && f.t >= f.delay) {
      markPickup(f);
      f.marked = true;
    }
    f.t += dt;
    if (f.t >= f.dur + f.delay) {
      g.flights.splice(g.flights.indexOf(f), 1);
      land(f);
      dirty = true;
    }
  }
  for (let [i, b] of g.bins.entries()) {
    if (b.phase === 'closing' && !b.stamped && closeAge(b) >= 1.08) {
      b.stamped = true;
      sound.play('seal');
    }
    if (b.phase === 'closing' && !b.ring && closeAge(b) >= 1.39) {
      b.ring = true;
      effect('ring', b.x, 107 * ratio);
      sound.play('slide');
    }
    if (b.phase === 'closing' && closeAge(b) >= 1.64) {
      if (g.next < shop().orders.length) {
        let n = order(b.x);
        n.at = g.time;
        n.phase = 'enter';
        g.bins[i] = n;
        if (g.next === shop().orders.length) g.lockExit = g.time;
        sound.play('open');
      } else b.phase = 'gone';
      dirty = true;
    } else if (b.phase === 'enter' && g.time - b.at >= 0.35) {
      b.phase = 'open';
      dirty = true;
    }
  }
  reflow();
  if (dirty) {
    pull();
    commit();
  }
  if (g.flights.length || g.bins.some((b) => ['closing', 'enter'].includes(b.phase))) return;
  if (g.bins.every((b) => b.phase === 'gone')) clearRoom();
  else if (g.tray.length >= g.slots) {
    g.state = 'full';
    openPanel('trayFull');
    sound.play('error');
    commit();
  }
}
function rescueCount(video) {
  const steps = video ? rules.continue_ad.SlotCounts : rules.continue_coins[3];
  const n = steps[Math.min(game.rescues, steps.length - 1)];
  return n === -2 ? game.slots : Math.min(game.slots, n);
}
function rescuePrice() {
  return rules.continue_coins[Math.min(2, game.rescues)];
}
function rescue(video) {
  if (game.state !== 'full') return;
  if (!video && profile.coins < rescuePrice()) {
    openPanel('shopOverlay');
    return;
  }
  if (!video) profile.coins -= rescuePrice();
  let g = game,
    n = rescueCount(video);
  g.rescues++;
  g.warnAt = -10;
  let old = g.tray.slice(),
    res = g.reserve.length;
  for (let i of g.tray.splice(-n)) {
    g.reserve.push(i);
    g.flights.push({
      i,
      reserve: true,
      x: trayX(old.indexOf(i), res),
      y: 172 * ratio,
      size: 31,
      delay: (g.reserve.length - res - 1) * 0.06,
      t: 0,
      bin: -1,
      dur: 0.36,
    });
  }
  g.shift = { old, res, t: g.time };
  g.state = 'play';
  g.tag = null;
  dissolve(0.18);
  panels = [];
  sound.play('unlock');
  commit();
}
function fill(b) {
  const g = game;
  if (!g.bins.includes(b) || b.phase !== 'open' || b.reserved >= b.count) return;
  const waiting = () => [...g.reserve, ...g.tray].filter((i) => items()[i].type === b.type).length;
  const live = () => items().filter((p) => g.alive[p.index] && p.type === b.type);
  if (b.count - b.reserved > waiting() + live().length) {
    sound.play('error');
    notify('Not enough items', 'Yeterli eşya yok');
    return;
  }
  reward('fill', () => {
    g.tour = false;
    interruptHint();
    pull();
    // A late tray/reserve arrival is still queued. land() will re-run pull().
    const need = Math.max(0, b.count - b.reserved - waiting());
    live()
      .slice(0, need)
      .forEach((p, j) => pick(p, b, 0.09 * j));
    commit();
  });
}
