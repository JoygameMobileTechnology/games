'use strict';
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d'),
  box = document.querySelector('#game'),
  focusLayer = document.querySelector('#focus');
const art = {},
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = () => ['hud', 'guide', 'beam', 'row', 'blast', 'shower'].includes(screenId);
let width,
  height,
  offsetX,
  offsetY,
  scale,
  dpi,
  clock = 0,
  elapsed = 0,
  screenId = 'opening',
  book = new Journal(),
  sim,
  selected = 1,
  earned = 0;
let targetRow = -1,
  lane = -1,
  aim = null,
  drag = null,
  held = null,
  pressTime = 0,
  releaseTime = -500,
  released = '',
  buttons = [],
  fx = [],
  toast = null,
  discard = '',
  swap = null,
  lock = 0;
let guideAt = -9999,
  tipAt = -9999,
  pickAt = -9999,
  picked = 0,
  changed = {},
  armedAt = -9999,
  warningAt = -9999;
let suspended = false,
  fast = false,
  stress = false,
  pose = false,
  frames = 0,
  remainder = 0,
  stamp = 0,
  backward = false,
  qaStore;
// Keep one uniformly scaled 360 × 740 play area. Extend the scenery to the
// screen edges while reserving the safe area for controls and touch targets.
const viewport = document.querySelector('main');
function resize() {
  const { clientWidth: w, clientHeight: h } = viewport;
  if (!w || !h) return;
  const style = getComputedStyle(viewport);
  const top = parseFloat(style.paddingTop), bottom = parseFloat(style.paddingBottom);
  const side = Math.max(parseFloat(style.paddingLeft), parseFloat(style.paddingRight));
  if (w <= 2 * side || h <= top + bottom) return;
  scale = Math.min((w - 2 * side) / 360, (h - top - bottom) / 740);
  const frameWidth = w <= h ? w : 360 * scale;
  width = w <= h ? w / scale : 360;
  height = h / scale;
  offsetX = (width - 360) / 2;
  offsetY = (height - 740 + (top - bottom) / scale) / 2;
  dpi = clamp(devicePixelRatio * scale, 2, 4);
  box.style.width = frameWidth + 'px';
  box.style.height = h + 'px';
  canvas.width = Math.round(width * dpi);
  canvas.height = Math.round(height * dpi);
  focusLayer.style.transformOrigin = '0 0';
  focusLayer.style.transform = `translate(${offsetX * scale}px, ${offsetY * scale}px) scale(${scale})`;
  nameField.style.left = (offsetX + 137) * scale + 'px';
  nameField.style.top = (offsetY + 231) * scale + 'px';
  nameField.style.transform = 'scale(' + scale + ')';
  lastNames = '';
}
function clearPointer() {
  if (drag && aim != null) {
    tipAt = clock;
    lastAim = aim;
  }
  peek = null;
  drag = null;
  aim = null;
  if (held) releaseButton(false);
  targetRow = lane = -1;
}
// The journal owns the stored sample. A delivery shows the charges already
// available, and cannot mint inventory on pause, replay or a repeated lesson.
const deliveryTimes = [1150, 1460];
let delivery = null;
function deliverPower() {
  const id = powers.find((p) => p.gate === selected).key;
  const size = Math.min(2, sim[id]);
  delivery = { id, size, arrived: 0 };
  lock = clock + (reduced ? 0 : deliveryTimes[size - 1] + 180);
  if (reduced) delivery = null;
}
let lastAim = 0,
  peek = null,
  review = false;
function closeLesson() {
  sound.play('confirm');
  if (review) {
    review = false;
    setScene(
      sim.armed || (selected === 1 && sim.last < 0 && !book.data.seenHints.includes(1) ? 'guide' : 'hud'),
      120,
    );
  } else {
    enter();
    if (powers.some((p) => p.gate === selected) && screenId === 'guide') deliverPower();
  }
}
function reviewLesson() {
  if (!live()) return;
  review = true;
  setScene('countdown', 310);
}
function setScene(id, delay = 0) {
  if (id === 'customize') beginProfile();
  else if (screenId === 'customize') nameField.hidden = true;
  clearPointer();
  delivery = null;
  buttons = [];
  screenId = id;
  elapsed = 0;
  lock = clock + delay;
  toast = null;
  if (id === 'guide') guideAt = -9999;
  if (id === 'countdown') backward = false;
  if (id === 'failed') {
    chargeLife();
    sound.play('failed');
    vibrate([40, 80, 60]);
  }
  if (id === 'results') {
    rewardTick = -1;
    sound.play('confirm');
  }
  if (id === 'pause' || id === 'restock') sound.stop();
  sound.sync();
}
function start(level) {
  book.refresh();
  if (!book.data.lives && !book.unlimited) {
    home();
    setScene('refill', 240);
    return;
  }
  review = false;
  book.beginRound(level);
  sim = new Court(level, eventGame);
  book.loadTools(sim);
  selected = level;
  earned = 0;
  fx = [];
  warningAt = -9999;
  guideAt = -9999;
  tipAt = -9999;
  armedAt = -9999;
  remainder = 0;
  setScene('countdown', intro() ? 320 : 0);
  sound.play('confirm');
}
function intro() {
  return review || (discoveries.some((d) => d.gate === selected) && !book.data.seenHints.includes(selected));
}
function enter() {
  book.data.visited = true;
  book.write();
  setScene(book.data.seenHints.includes(selected) ? 'hud' : 'guide');
}
function home() {
  page = previousPage = 1;
  changedAt = -999;
  selected = book.full ? 8 : book.open;
  pickAt = clock;
  picked = selected;
  setScene('home');
}
function transition(action, ms = 680, type = 'leaves') {
  clearPointer();
  swap = { action, ms, type, at: clock, done: false };
  sound.play(type === 'leaves' ? 'wipe' : 'tap');
}
function select(n) {
  picked = n;
  pickAt = clock;
  if (n > book.open) return say('Clear level ' + (n - 1) + ' first', true);
  selected = n;
  sound.play('confirm');
}
function say(text, bad = false) {
  toast = { text, at: clock };
  if (bad) sound.play('error');
}
function vibrate(ms) {
  if (!fast && book.data.vibration && navigator.vibrate) navigator.vibrate(ms);
}
function chargeLife() {
  if (!sim.charged) {
    book.lose();
    sim.charged = true;
  }
}
function leaveAttempt() {
  chargeLife();
  transition(home);
}
function claim(awards = false) {
  const n = book.collect(awards);
  if (!n) return say(awards ? 'Clear a new level to earn a star' : 'Win or replay to save coins', true);
  sound.play('reward');
  say('Collected ' + n + ' coins');
}
function refillLives() {
  if (book.data.lives === 5) return say('Lives are full');
  book.freeLife();
  sound.play('confirm');
  back();
}
function purchase(i) {
  let d = book.data,
    { price, gate } = powers[i];
  if (book.open < gate) return say('Opens at level ' + gate, true);
  if (d.dew < price) return say('Need ' + (price - d.dew) + ' more coins', true);
  if (d.boosters[i] >= 99) return say('Inventory full');
  d.dew -= price;
  d.boosters[i]++;
  book.write();
  return true;
}
function restock() {
  const i = powers.findIndex((p) => p.key === discard);
  if (!purchase(i)) return;
  sim[discard]++;
  sound.play('confirm');
  resume();
}
function eventGame(type, d) {
  if (type === 'windup' || type === 'rush') {
    book.spendTool(sim, type === 'rush' ? 0 : powers.findIndex((p) => p.key === (sim.strike.key || 'beam')));
    vibrate(26);
  }
  if (type === 'launch') {
    // A committed release ends the lesson for every input source. Keep the
    // current world and HUD alive so the first ball never restarts the intro.
    if (screenId === 'guide' || screenId === 'shower') screenId = 'hud';
    guideAt = tipAt = -9999;
    aim = null;
    vibrate(12);
  }
  if (type === 'crack' && d.kind === 'B') return;
  if (type === 'win') vibrate([24, 42, 36]);
  if (type === 'openChest' || type === 'jewel') vibrate(15);
  if (type === 'lesson') {
    book.seen(d);
    return;
  }
  if (type === 'win') {
    const before = book.data.boosters.slice();
    earned = book.win(sim.level);
    const gift = powers.findIndex((p, i) => book.data.boosters[i] > before[i]);
    sim.gift = powers[gift];
    setScene('celebration');
    sound.play('win');
    return;
  }
  if (type === 'out' || type === 'failed') {
    if (type === 'out') setScene('drain');
    else setScene('failed', 280);
    return;
  }
  if (type === 'warning') {
    warningAt = sim.t;
    sound.play('warning');
    return;
  }
  if (
    !fast &&
    ['chip', 'crack', 'bank', 'wood', 'drip', 'ring', 'peel', 'openChest', 'jewel'].includes(type)
  ) {
    fx.push({ type, d, t: sim.t, spin: Math.random() * 6.28 });
    if (fx.length > 100) fx.shift();
  }
  sound.play(type);
}
function setAim(next) {
  if (screenId === 'guide' && aim == null && next != null) guideAt = clock;
  aim = next;
}
function power(id) {
  const unlock = powers.find((p) => p.key === id).gate;
  if (sim.strike) return;
  if (!sim[id] && sim.level >= unlock && !sim.running && !sim.strike) {
    pause();
    setScene('restock', 225);
    discard = id;
    return;
  }
  if (!sim.arm(id)) {
    say(
      sim.level < unlock
        ? 'Opens at level ' + unlock
        : !sim[id]
          ? 'Used this round'
          : sim.armed
            ? 'Cancel the other power first'
            : sim.running
              ? 'Turbo in progress'
              : 'Wait for the next volley',
      true,
    );
    return;
  }
  armedAt = clock;
  setScene(sim.armed || 'hud');
  sound.play('confirm');
}
function pause() {
  if (!live()) return;
  backward = false;
  clearPointer();
  tipAt = guideAt = -9999;
  sim.armed = '';
  swap = null;
  setScene('pause', 220);
}
function resume() {
  transition(
    () => setScene(sim.last < 0 && !book.data.seenHints.includes(selected) ? 'guide' : 'hud'),
    160,
    'off',
  );
}
function confirmLeave(action) {
  discard = action;
  backward = false;
  setScene('confirm', 210);
}
function stay() {
  backward = true;
  setScene('pause', 210);
}
function toggle(key) {
  book.data[key] = !book.data[key];
  if (released.startsWith(key + ' ')) released = key + (book.data[key] ? ' on' : ' off');
  changed[key] = clock;
  book.write();
  if (key === 'vibration') vibrate(32);
  sound.sync();
  sound.play('tap');
}
function switchMode() {
  transition(() => {
    book = new Journal(!book.full, qaStore);
    book.write();
    sound.sync();
    home();
  });
}
function buy() {
  if (!sim.revive(book.data)) {
    say('More coins needed', true);
    return;
  }
  book.write();
  sound.play('confirm');
  transition(() => setScene('hud'), 1020, 'refill');
}
function back() {
  if (suspended || swap || clock < lock) return;
  pose = false;
  switch (screenId) {
    case 'countdown':
      if (intro()) closeLesson();
      break;
    case 'home':
      changeTab(1);
      break;
    case 'customize':
      setScene('profile', 200);
      break;
    case 'profile':
    case 'atlas':
    case 'piggy':
    case 'refill':
    case 'settings':
      transition(() => setScene('home'), 175, 'off');
      break;
    case 'restock':
    case 'pause':
      resume();
      break;
    case 'confirm':
      stay();
      break;
    case 'row':
    case 'blast':
    case 'beam':
    case 'shower':
      power(screenId);
      break;
    case 'hud':
    case 'guide':
      pause();
      break;
    case 'out':
      setScene('failed', 240);
      break;
    case 'results':
    case 'failed':
      transition(home);
  }
}
const inBed = (x, y) => x >= 32 && x <= 328 && y >= 130 && y <= 540;
// One stroke, including taps shorter than one animation frame. The game action
// is still dispatched on pointer-up. A cancelled stroke unwinds from its depth.
const pushMs = 72, returnMs = 104;
function buttonDepth(name) {
  if (reduced) return Number(held?.name === name);
  if (held?.name === name) return ease((clock - pressTime) / pushMs);
  if (released !== name) return 0;
  if (clock < releaseTime) return ease((clock - pressTime) / pushMs);
  const start = ease((releaseTime - pressTime) / pushMs);
  const t = clamp((clock - releaseTime) / returnMs);
  return start * (1 - t * t * (3 - 2 * t));
}
function holdButton(hit, id) {
  const depth = buttonDepth(hit.name);
  released = '';
  held = { ...hit, id };
  pressTime = clock - pushMs * (1 - Math.cbrt(1 - depth));
  sound.play('tap');
}
function releaseButton(commit) {
  released = held.name;
  held = null;
  releaseTime = commit ? Math.max(clock, pressTime + pushMs) : clock;
}
function down(x, y, id = 0) {
  if (suspended || peek || drag || held || swap || lock > clock) return;
  pose = false;
  if (screenId === 'out' && x >= 58 && x <= 302 && y >= 220 && y <= 355) {
    peek = { id, at: clock };
    return;
  }
  let hit = buttons.find((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
  if (hit) {
    holdButton(hit, id);
    return;
  }
  if (!live() || x < 32 || x > 328 || y < 130 || y > 610) return;
  if (sim.strike || !sim.volley || (sim.targeting && !inBed(x, y))) return;
  toast = null;
  drag = { x, y, id };
  move(x, y, id);
}
function move(x, y, id = 0) {
  if (!drag || id !== drag.id) return;
  if (sim.targeting) {
    lane = inBed(x, y) ? clamp(Math.floor((x - 31.5) / 33), 0, 8) : -1;
    targetRow = lane < 0 ? -1 : clamp(Math.floor(((y - 130) * rules.origin) / 454), 0, 12);
  } else setAim(Math.hypot(x - drag.x, y - drag.y) >= 10 ? angleAt(x, y) : null);
}
function up(x, y, id = 0) {
  if (peek?.id === id) {
    peek = null;
    return;
  }
  if (held && held.id === id) {
    const b = held;
    const commit = !swap && clock >= lock && Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2;
    releaseButton(commit);
    if (commit) b.action();
    return;
  }
  if (!drag || drag.id !== id) return;
  move(x, y, id);
  if (sim.targeting) {
    if (sim.target(lane, targetRow)) {
      armedAt = clock;
      setScene('hud');
    } else say('Choose a target with boxes', true);
  } else if (aim !== null && !sim.release(aim) && !sim.ready) {
    say('Reloading • No shot used', true);
  }
  clearPointer();
}
function coords(e) {
  let r = canvas.getBoundingClientRect();
  return [
    ((e.clientX - r.left) / r.width) * width - offsetX,
    ((e.clientY - r.top) / r.height) * height - offsetY,
    e.pointerId,
  ];
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  sound.unlock();
  canvas.setPointerCapture(e.pointerId);
  down(...coords(e));
};
canvas.onpointermove = (e) => move(...coords(e));
canvas.onpointerup = (e) => up(...coords(e));
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (peek?.id === e.pointerId || drag?.id === e.pointerId || held?.id === e.pointerId) clearPointer();
};
canvas.oncontextmenu = (e) => e.preventDefault();
window.onkeydown = (e) => {
  sound.unlock();
  if (e.key === 'Escape') {
    back();
    return;
  }
  if (!live() || swap || lock > clock || suspended || drag || held) return;
  if (sim.targeting && e.key.startsWith('Arrow')) {
    lane = clamp(
      (lane < 0 ? 4 : lane) + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
      0,
      8,
    );
    targetRow = clamp(
      (targetRow < 0 ? 6 : targetRow) + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
      0,
      12,
    );
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    let dir = e.key === 'ArrowLeft' ? -1 : 1;
    setAim(clamp((aim ?? sim.angle) + dir * 2, -rules.range, rules.range));
  }
  if (e.code === 'Space' && document.activeElement === document.body && !e.repeat) {
    if (sim.targeting) {
      if (sim.target(lane, targetRow)) setScene('hud');
    } else if (!sim.release(aim ?? sim.angle) && !sim.ready) say('Reloading • No shot used', true);
  }
};
function setSuspended(hidden) {
  suspended = hidden;
  if (hidden) {
    clearPointer();
    if (live() && !swap) pause();
    sound.stop();
  }
  stamp = 0;
  sound.sync();
}
document.addEventListener('visibilitychange', () => setSuspended(document.hidden));
window.addEventListener('pagehide', () => setSuspended(true));
window.addEventListener('pageshow', () => setSuspended(document.hidden));
let rewardTick = -1;
function update(ms) {
  if (suspended) return;
  clock += ms;
  if (!fast) book.refresh();
  if (toast?.text.startsWith('Reloading') && sim.ready && clock - toast.at > 560) toast = null;
  if (!pose) elapsed += ms;
  if (swap) {
    let s = swap,
      p = (clock - s.at) / s.ms;
    if (s.type === 'refill' && visibleStock() > (s.arrived || 0)) {
      s.arrived = visibleStock();
      sound.play(s.arrived === rules.extra ? 'stocked' : 'pop');
    }
    if (!s.done && p >= (s.type === 'leaves' ? 0.5 : 1)) {
      s.done = true;
      s.action();
    }
    if (p >= 1) swap = null;
    return;
  }
  if (pose) return;
  if (delivery) {
    while (delivery.arrived < delivery.size && elapsed >= deliveryTimes[delivery.arrived]) {
      delivery.arrived++;
      sound.play(delivery.arrived === 1 ? 'arrival' : 'stocked');
      vibrate(12);
    }
    if (clock >= lock) delivery = null;
  }
  switch (screenId) {
    case 'opening':
      if (elapsed >= 1350)
        transition(book.data.visited ? home : () => start(1), book.data.visited ? 440 : 420);
      break;
    case 'countdown':
      if (!intro() && elapsed >= 715) enter();
      break;
    case 'drain':
      if (elapsed >= 1010) {
        fx = [];
        setScene('out', 265);
      }
      break;
    case 'celebration':
      if (!reduced && sim.afterglow.length) {
        remainder += ms * 0.12;
        while (remainder >= 1 && sim.afterglow.length) {
          sim.afterglow = sim.afterglow.filter((b) => sim.move(b));
          remainder--;
        }
      }
      if (elapsed >= 2240) setScene('results', reduced ? 0 : 1700);
      break;
    case 'results':
      if (sim.gift && elapsed >= 1360 && elapsed - ms < 1360) sound.play('stocked');
      if (earned && elapsed >= 780 && elapsed < 1640 && Math.floor(elapsed / 136) !== rewardTick) {
        rewardTick = Math.floor(elapsed / 136);
        sound.play('reward');
      }
      break;
    default:
      if (live()) {
        remainder += ms * 0.12;
        while (remainder >= 1 && live()) {
          sim.tick();
          remainder--;
        }
        if (!live()) remainder = 0;
        let expired = 0;
        while (expired < fx.length && sim.t - fx[expired].t >= 97) expired++;
        if (expired) fx.splice(0, expired);
      }
  }
}
let lastNames = '';
function keyboardButtons() {
  let names = buttons.map((b) => b.name).join('/');
  if (names === lastNames) return;
  lastNames = names;
  focusLayer.replaceChildren();
  buttons.forEach((b) => {
    const el = document.createElement('button');
    el.ariaLabel = b.name;
    el.style.cssText =
      'left:' + (b.x - b.w / 2) + 'px;top:' + (b.y - b.h / 2) + 'px;width:' + b.w + 'px;height:' + b.h + 'px';
    el.onclick = () => {
      if (!held && !drag && !swap && !suspended && lock <= clock) {
        sound.unlock();
        const hit = buttons.find((a) => a.name === b.name);
        if (hit) {
          down(hit.x, hit.y, -1);
          up(hit.x, hit.y, -1);
        }
      }
    };
    focusLayer.append(el);
  });
}
function loop(now) {
  let ms = stamp ? clamp(now - stamp, 0, 75) : 0;
  stamp = now;
  if (!suspended && !document.hidden && !fast) {
    update(ms);
    paint();
    keyboardButtons();
    frames++;
  }
  requestAnimationFrame(loop);
}
// Some mobile canvases accept CSS filters but ignore local filter references.
// Probe a synthetic pixel only. Local artwork needs no file:// pixel access.
function supportsPalette() {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 1;
  const c = sample.getContext('2d');
  if (!('filter' in c)) return false;
  c.filter = 'url(#porcelain)';
  c.fillStyle = '#233f82';
  c.fillRect(0, 0, 1, 1);
  try {
    return c.getImageData(0, 0, 1, 1).data[0] > 210;
  } catch {
    return false;
  }
}
function preparePalette() {
  const matrices = supportsPalette();
  for (const [name, base, filter, tint] of [
    ['refillSeed', 'ball', 'sepia(1) saturate(2) brightness(1.92)'],
    ['brassBank', 'wedge', 'sepia(.94) saturate(2.7) brightness(.81) contrast(1.06)'],
    ['ribbon', 'ribbon', 'url(#chestnut)', '#9d5320d9'],
    ['selected', 'active', 'url(#meadow)', '#44bd36cc'],
    ['active', 'active', 'url(#lagoon)', '#0fc9d1bf'],
    ['well', 'well', 'url(#lagoon)', '#0fc9d1bf'],
    ['steel', 'steel', 'saturate(.29) brightness(1.36) contrast(.63)', '#babcc3bd'],
    ['disabled', 'disabled', 'saturate(.38) brightness(1.1) contrast(.84)', '#e8dacb3d'],
    ['hall', 'hall', 'saturate(.68) brightness(1.15) contrast(.84)', '#e8dacb3d'],
    ['primary', 'primary', 'hue-rotate(16deg) saturate(.8) brightness(.96)'],
    ['parchment', 'inner', 'url(#porcelain)', '#fff0c7ed'],
    ['ember', 'primary', 'hue-rotate(-96deg) saturate(1.3)', '#ff811fe6'],
  ]) {
    const im = art[base],
      out = document.createElement('canvas');
    out.width = im.width;
    out.height = im.height;
    const context = out.getContext('2d');
    const fallback = tint && (!('filter' in context) || (!matrices && filter.startsWith('url')));
    if (!fallback) context.filter = filter;
    context.drawImage(im, 0, 0);
    if (fallback) {
      context.globalCompositeOperation = 'source-atop';
      context.fillStyle = tint;
      context.fillRect(0, 0, out.width, out.height);
    }
    art[name] = out;
  }
  // Bake a common light falloff into the rendered UI materials once. Multiply
  // retains the metal highlights and bevel normals, including on mobile
  // browsers without canvas filters. Reapply the original silhouette last.
  const glaze = (key, stops) => {
    const source = art[key];
    const layer = document.createElement('canvas');
    layer.width = source.width;
    layer.height = source.height;
    const c = layer.getContext('2d');
    const ramp = c.createLinearGradient(0, 0, 0, layer.height);
    for (const [offset, color] of stops) ramp.addColorStop(offset, color);
    c.drawImage(source, 0, 0);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = ramp;
    c.fillRect(0, 0, layer.width, layer.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(source, 0, 0);
    art[key] = layer;
  };
  glaze('limeKey', [[.17, '#ffffbc'], [.28, '#cbf78b'], [.62, '#66cc6a'], [.78, '#4abc98']]);
  glaze('poolKey', [[.17, '#ffffff'], [.37, '#a8fbff'], [.78, '#5281df']]);
  glaze('medal', [[.14, '#fffcc0'], [.25, '#bbffff'], [.76, '#858fe5'], [.88, '#ffefb4']]);
  glaze('sugar', [[0, '#fff8e8'], [.26, '#fffffa'], [.78, '#fff8e3'], [1, '#ffdebd']]);
  glaze('garnet', [[.16, '#fff9e1'], [.35, '#f29ac9'], [.77, '#ce8caa'], [.86, '#ffe3cd']]);
  glaze('vermilion', [[.16, '#fff9d8'], [.35, '#ffb3b0'], [.75, '#e998be'], [.85, '#ffefd3']]);
  glaze('nav', [[.06, '#fff3b6'], [.14, '#a999ff'], [.34, '#ece4ff'], [.8, '#9d73f3']]);
}
let court3d, spatial;
async function boot() {
  await Promise.all(
    assets.map(async (name) => {
      const im = new Image();
      im.src = 'art/' + name + '.webp';
      art[name] = im;
      await im.decode();
    }),
  );
  preparePalette();
  court3d = createCourt3D();
  // Extract the rendered Cycles pieces once. Native scale is five texels per point.
  const boxes = ['blue', 'orange', 'lemon', 'night', 'coral', 'amber', 'aqua', 'plumBox', 'ruby', 'redGem'];
  boxes.forEach((key, i) => {
    const im = document.createElement('canvas');
    im.width = 166;
    im.height = 207;
    im.getContext('2d').drawImage(
      art.regalia,
      (i % 5) * 220 + 27,
      Math.floor(i / 5) * 240 + 18,
      166,
      207,
      0,
      0,
      166,
      207,
    );
    art[key] = im;
  });
  art.violet = art.plumBox;
  const shadow = document.createElement('canvas');
  shadow.width = 90;
  shadow.height = 94;
  const c = shadow.getContext('2d');
  c.filter = 'blur(4px) brightness(0.24)';
  c.drawImage(art.blue, 10, 10, 70, 74);
  art.shadow = shadow;
  resize();
  new ResizeObserver(resize).observe(viewport);
  paint();
  requestAnimationFrame(loop);
  if (new URLSearchParams(location.search).get('sonarQA') === '1') installQA();
}
