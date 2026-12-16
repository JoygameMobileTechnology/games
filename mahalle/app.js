'use strict';
function confetti(a) {
  for (let i = 0; i < 100; i++) {
    let u = a - (i % 13) * 0.037;
    if (u < 0) continue;
    let x = 180 + (i % 2 ? 1 : -1) * (192 - u * (58 + ((i * 47) % 211))),
      y = H * 0.81 - u * (570 + ((i * 29) % 430)) + u * u * 344;
    if (y > H + 10) continue;
    local(x, y, 1, Math.sin(9 * u + i), u * 8 + i, () => {
      rect(-4, -6, 8, 12, ['#ffde39', '#fd637b', '#6adef5', '#8ff06c', '#ff9656'][i % 5], 1);
    });
  }
}
function ending() {
  let g = game,
    d = g.time - g.endAt;
  if (d < signAt) {
    let a = d - 0.72,
      s = back(a / 0.42);
    if (a > 0)
      fade((signAt - d) * 3, () =>
        local(180, 144 * ratio - 330 * (1 - s), 1, 1, 0, () =>
          arched(tr('All Clear!', 'Tertemiz!'), 0, 0, 282, 52, true),
        ),
      );
    for (let j = 0; j < 73; j++) {
      let v = d - 0.41 - ((j * 47) % 71) / 58;
      if (v < 0 || v > 0.65) continue;
      let x = 180 + (j % 2 ? 1 : -1) * (180 - v * 312),
        y = (0.16 + ((j * 23) % 61) * 0.012) * H;
      glow(x, y, 54, 54, '#ffda51', 0.49);
      pic('add_sparkle', x, y, 26 * Math.sin((Math.PI * v) / 0.65));
    }
    return;
  }
  dim(0.76 * clamp((d - signAt) * 7));
  if (d < resultAt) {
    const a = d - signAt;
    const s =
      back(a / 0.27) +
      0.18 * Math.sin(Math.PI * clamp((a - 0.22) / 0.49)) +
      0.07 * Math.sin(Math.PI * clamp((a - 2.28) / 0.24));
    const exit = 1 - ease((a - 2.49) / 0.42);
    glow(180, 338 * ratio, 370 * s, 325 * s, '#ffd454', 0.48 * exit);
    confetti(a);
    local(180, 337 * ratio, s * exit, s * exit, 0, () => {
      pic('plaque', 0, 10, 227, 82);
      const z = back((a - 0.76) / 0.52);
      if (z > 0) local(0, 10 - (1 - z) * 44, z, z, 0, () => pic('letters', 0, 0, 201, 61));
      const v = back((a - 1.18) / 0.5);
      if (v > 0) local(0, -44 - 18 * (1 - v), v, v, 0, () => pic('crest', 0, 0, 147, 46));
      sparks(52, -42, a - 1.49, 8, 44);
    });
    return;
  }
  let a = d - resultAt,
    v = back(a / 0.4);
  local(180, 144 * ratio, 1, 1, 0, () => arched(tr('PERFECT!', 'HARİKA!'), 0, 0, 284, 51, true, a));
  glow(180, 333 * ratio, 225, 189, '#ffcb4b', 0.62);
  for (let i = 0; i < 14; i++)
    pic(
      'add_sparkle',
      180 + Math.sin(i * 17) * 87,
      338 * ratio + Math.cos(i * 24) * 78,
      12 * Math.abs(Math.sin(d * 3 + i)),
    );
  local(180, 336 * ratio, v, v, 0, () => {
    pic('CoinPile256', 0, -20, 132, 132);
    for (let side of [-1, 1])
      local(side * 62, 22, -side, 1, 0, () => pic('RedRibbonBack', 0, 0, 39, 41));
    half('LevelWinRibbonFront', 0, 31, 139, 51, 1.5);
    txt(String(Math.round(20 * clamp(a / 0.61))), 0, 38, 29, 74, '#fffdf7', '#8f1820', 3);
  });
  let z = back((a - 0.12) / 0.37);
  for (let j = 0; j < 2; j++) {
    let x = 89 + 183 * j,
      y = 572 * ratio;
    if (z <= 0.01) continue;
    local(x, y, z, z, 0, () => {
      ctx.translate(-x, -y);
      btn(
        'claim' + j,
        j ? '' : tr('Continue', 'Devam'),
        x,
        y,
        174,
        88,
        () => (j ? reward('double', () => grant(true)) : grant()),
        'green blue'.split(' ')[j],
        27,
      );
      if (j) {
        dark(tr('Claim x2', 'İkiye katla'), x, y - 19, 17, 120);
        pic('CoinIcon', x - 27, y + 9, 31);
        txt('40', x + 15, y + 10, 29, 59);
        local(x + 64, y - 36, 1, 1, -0.42, () => pic('AdsIcon', 0, 0, 40, 43));
      }
    });
  }
  if (a < 0.58) controls = [];
}
let outgoing = null,
  denseDriver = null;
function dissolve(duration = 0.16) {
  if (testing || !booted || qaHold) return;
  let layer = sheet(canvas.width, canvas.height);
  layer.getContext('2d').drawImage(canvas, 0, 0);
  outgoing = { layer, start: clock, duration };
}
let retiring = null;
function retirePanel(p) {
  if (!p || testing || qaHold || !booted) return;
  const prev = ctx,
    prior = controls;
  const layer = sheet(canvas.width, canvas.height);
  ctx = layer.getContext('2d');
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / H, 0, 0);
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  controls = [];
  try {
    dialog(p);
  } finally {
    ctx = prev;
    controls = prior;
  }
  retiring = { t: clock, layer, dim: p.id !== 'reserve' };
}
function modalScale(t) {
  const quad = (v) => 1 - (1 - clamp(v)) ** 2;
  return t < 0.05
    ? mix(1.01, 1.02, quad(t / 0.05))
    : t < 0.15
      ? mix(1.02, 0.99, quad((t - 0.05) / 0.1))
      : mix(0.99, 1, quad((t - 0.15) / 0.05));
}
function drawOutgoing() {
  if (outgoing) {
    let v = (clock - outgoing.start) / outgoing.duration;
    if (v >= 1) outgoing = null;
    else fade(1 - ease(v), () => pic(outgoing.layer, 180, H / 2, 360, H));
  }
}
function render() {
  controls = [];
  rect(0, 0, 360, H, '#123677');
  if (route === 'room' && roomReady !== game.level) {
    loading();
    drawOutgoing();
    if (window.sonarQA) sonarQA.frames++;
    return;
  }
  if (route === 'room') {
    if (!testing) sharpenVisible();
    worldPaint();
    if (game.state !== 'results' && game.state !== 'winSign') {
      drawHUD();
      drawFlights();
    }
    if (['clear', 'winSign', 'results'].includes(game.state)) {
      controls = [];
      ending();
    }
    if (game.guide === 'tap') controls = [];
    if (transition) {
      controls = [];
      if (!transition.retry) fade(1 - ease(transition.time / transition.duration), loading);
    }
  } else if (route === 'loading') loading();
  else homePaint();
  if (retiring) {
    const u = clamp((clock - retiring.t) / 0.15);
    if (u >= 1) retiring = null;
    else
      fade(1 - ease(u), () => {
        if (retiring.dim && !panels.length) dim(0.78);
        pic(retiring.layer, 180, H / 2, 360 * (1 - 0.025 * u), H * (1 - 0.025 * u));
      });
  }
  for (let p of panels) {
    controls = [];
    let a = clock - p.t,
      scale = modalScale(a),
      mini = p.id === 'reserve';
    if (!mini && !(p.id === 'trayFull' && peek))
      dim((panels[0] === p ? 0.79 : 0.54) * clamp(a / 0.11));
    fade(a / 0.11, () =>
      local(180, H / 2, scale, scale, 0, () => {
        ctx.translate(-180, -H / 2);
        dialog(p);
      }),
    );
    if (a < 0.11) controls = [];
  }
  if (toast && clock - toast.t < 2) {
    fade(Math.min((clock - toast.t) * 6, (2 - clock + toast.t) * 4), () => {
      half('CreamTooltipBackground', 180, 238 * ratio, 258, 49);
      dark(toast.s, 180, 238 * ratio, 16, 225);
    });
  }
  drawOutgoing();
  if (window.sonarQA) sonarQA.frames++;
}
function tick() {
  clock += dt;
  age += dt;
  if (!testing && route === 'room' && roomReady !== game.level) {
    // Decode under the already-running transition, leaving time for its final dissolve.
    if (transition) transition.time = Math.min(transition.duration * 0.55, transition.time + dt);
    return;
  }
  if (denseDriver) denseDriver();
  if (transition) {
    transition.time += dt;
    if (transition.time >= transition.duration) transition = null;
    return;
  }
  if (pay) {
    let a = clock - pay.t;
    if (a > 1.36 && a < 3.11 && Math.floor((a - 1.36) * 11) !== Math.floor((a - 1.36 - dt) * 11))
      sound.play('coin');
    if (a >= 3.32) pay = null;
  }
  if (topPanel() === 'reserve' && clock - panels.at(-1).t > 5) closePanel();
  if (route === 'room' && !panels.length) {
    advance();
    if (!profile.notified && game.guide === 'tap' && game.time >= 0.66) openPanel('permission');
  }
}
function swapProfile() {
  commit();
  mode = mode === 'campaign' ? 'sandbox' : 'campaign';
  restore();
  sound.levels();
  sound.play('unlock');
}
const fingers = new Map();
let gesture = null,
  pinch = null;
function point(e) {
  const b = canvas.getBoundingClientRect();
  return { x: ((e.clientX - b.left) * 360) / b.width, y: ((e.clientY - b.top) * H) / b.height };
}
function findControl(x, y) {
  return controls.findLast((c) => Math.abs(x - c.x) <= c.w / 2 && Math.abs(y - c.y) <= c.h / 2);
}
function span() {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}
function scrollPanel(d) {
  let p = panels.at(-1);
  if (p?.id === 'language' || p?.id === 'profile') {
    p.scroll = clamp(
      (p.scroll || 0) + d / ratio,
      p.id === 'language' ? -24 : 0,
      p.id === 'language' ? 331 : 236,
    );
    return true;
  }
}
function endPeek() {
  if (!peek) return;
  peek = false;
  // Only the preview rewinds. The real five pieces stay in their wells.
  if (topPanel() === 'trayFull') panels.at(-1).demoAt = clock;
}
function pointerStart(id, p) {
  if (!booted || (!testing && route === 'room' && roomReady !== game.level)) return;
  if (!testing) qaHold = false;
  denseDriver = null;
  interruptHint();
  fingers.set(id, p);
  if (fingers.size > 1) {
    if (fingers.size === 2 && active() && !pressed && game.guide !== 'tap') {
      pinch = span();
      pinch.z = game.zoom;
    }
    gesture = pressed = null;
    endPeek();
    return;
  }
  pressed = findControl(p.x, p.y);
  if (pressed?.hold) {
    peek = true;
    panels.at(-1).peekAt = clock;
  }
  const room = active() && !pressed && p.y > 202 * ratio;
  if (room) game.tour = false;
  gesture = { id, start: p, last: p, room, moved: false, panel: topPanel(), route };
}
function pointerMove(id, p) {
  if (!fingers.has(id)) return;
  fingers.set(id, p);
  if (pinch && fingers.size === 2 && active()) {
    let q = span();
    zoomAt((game.zoom * q.d) / pinch.d, q.x, q.y, pinch.x, pinch.y);
    pinch = q;
    return;
  }
  if (!gesture || gesture.id !== id) return;
  let { start, last } = gesture;
  if (Math.hypot(p.x - start.x, p.y - start.y) > H / 130) gesture.moved = true;
  if (gesture.moved && !peek) {
    if (!scrollPanel(last.y - p.y) && gesture.room && active() && game.guide !== 'tap')
      zoomAt(game.zoom, p.x, p.y, last.x, last.y);
    pressed = null;
  }
  gesture.last = p;
}
function pointerEnd(id, p, cancel = false) {
  pointerMove(id, p);
  fingers.delete(id);
  if (fingers.size < 2) pinch = null;
  let c = pressed,
    j = gesture;
  gesture = pressed = null;
  endPeek();
  if (cancel || !j || j.id !== id || j.route !== route || j.panel !== topPanel()) return;
  if (j.moved) {
    if (game) commit();
    return;
  }
  if (c && !c.hold) {
    controls = [];
    sound.play('tap');
    c.run();
  } else if (j.room) tapRoom(j.start.x, j.start.y);
}
canvas.onpointerdown = (e) => {
  e.preventDefault();
  sound.wake();
  canvas.setPointerCapture(e.pointerId);
  pointerStart(e.pointerId, point(e));
};
canvas.onpointermove = (e) => {
  pointerMove(e.pointerId, point(e));
  if (!fingers.size) {
    let p = point(e);
    canvas.style.cursor = findControl(p.x, p.y) || active() ? 'pointer' : 'default';
  }
};
canvas.onpointerup = (e) => pointerEnd(e.pointerId, point(e));
canvas.onpointercancel = (e) => pointerEnd(e.pointerId, point(e), true);
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (scrollPanel(e.deltaY)) return;
    if (active() && game.guide !== 'tap') {
      let p = point(e);
      zoomAt(game.zoom * Math.exp(-e.deltaY * 0.002), p.x, p.y);
      commit();
    }
  },
  { passive: false },
);
window.addEventListener('keydown', (e) => {
  if (!booted) return;
  if (e.key.toLowerCase() === 'm' && nameField.hidden) {
    sound.mute();
    return;
  }
  if (e.key === 'Escape') {
    let c = controls.find((c) => c.id === 'close' || c.id === 'pause');
    if (c) c.run();
    return;
  }
  if (e.key === 'Enter' && topPanel() === 'name') {
    saveName();
    return;
  }
  if (!active() || game.guide === 'tap') return;
  interruptHint();
  let key = e.key,
    delta = { '+': 0.15, '=': 0.15, '-': -0.15 }[key] || 0;
  if (delta) zoomAt(game.zoom + delta, 180, H * 0.6);
  if (key.startsWith('Arrow')) {
    game.tour = false;
    game.cx += ({ ArrowRight: 70, ArrowLeft: -70 }[key] || 0) / game.zoom;
    game.cy += ({ ArrowDown: 70, ArrowUp: -70 }[key] || 0) / game.zoom;
    bounds();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && booted) {
    commit();
    fingers.clear();
    gesture = pressed = pinch = null;
    endPeek();
  }
});
window.addEventListener('resize', fit);
let lastFrame = 0,
  lag = 0,
  booted = false,
  qaHold = false;
function frame(now) {
  let elapsed = Math.min(0.125, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!document.hidden && !qaHold) {
    lag += elapsed;
    while (lag >= dt) {
      tick();
      lag -= dt;
    }
    sound.music();
    if (profile.lifeAt && Date.now() >= profile.lifeAt) regen();
  }
  if (!qaHold && !document.hidden) render();
  requestAnimationFrame(frame);
}
async function boot() {
  fit();
  profile = readProfile();
  const load = async (k) => {
    let im = new Image();
    im.src = files[k];
    await im.decode();
    art[k] = im;
  };
  await Promise.all([
    document.fonts.load('20px Bango'),
    document.fonts.load('18px Nunito'),
    load('splash'),
    load('sign'),
    load('loading_2x'),
  ]);
  loading();
  const queue = Object.keys(files).filter(
    (k) => !art[k] && !/ttf|otf|^items\//.test(files[k]) && !k.endsWith('_room'),
  );
  await Promise.all(
    Array.from({ length: 7 }, async () => {
      while (queue.length) await load(queue.shift());
    }),
  );
  initGeometry();
  restore();
  if (game || route === 'loading') await ensureRoom(game?.level || 1);
  booted = true;
  if (new URLSearchParams(location.search).get('sonarQA') === '1') installQA();
  requestAnimationFrame(frame);
}
// Replay only by advancing the fixed step and dispatching gestures to the live board.
function installQA() {
  const run = (n) => {
    for (let j = 0; j < Math.round(n * 60); j++) tick();
  };
  function reset() {
    qaHold = true;
    testing = true;
    retiring = denseDriver = outgoing = null;
    peek = stress = false;
    transition = pay = tabSlide = null;
    panels = [];
    game = null;
    storageKey = 'mahalle_replay_v1';
    mode = 'campaign';
    profile = defaults();
    profile.agreed = profile.notified = true;
    clock = 0;
    page('home');
    commit();
  }
  function begin(n, guided = false) {
    profile.guide = guided ? [] : [1, 2];
    start(n, n === 1);
    run(1.65);
    game.tour = false;
    game.cx = 0;
  }
  function pressProp(rank) {
    let p = items()[rank - 1];
    if (game.guide !== 'tap') {
      let [sx, sy] = screen(p.x, p.y);
      if (sx < 23 || sx > 337) zoomAt(game.zoom, 180, 440, sx, 440);
    }
    let point = p.points
      .filter(([a, b]) => {
        let [x, y] = screen(a, b);
        return (
          x > 1 &&
          x < 359 &&
          y > 205 * ratio &&
          y < H &&
          p.mask(a, b) &&
          !items()
            .slice(0, p.index)
            .some((q) => game.alive[q.index] && q.mask(a, b))
        );
      })
      .sort(([x, y], [u, v]) => (x - p.x) ** 2 + (y - p.y) ** 2 - (u - p.x) ** 2 - (v - p.y) ** 2)[0];
    if (!point) throw Error('No visible hit L' + game.level + ' #' + rank);
    let [x, y] = screen(...point);
    controls = [];
    pointerStart(1, { x, y });
    pointerEnd(1, { x, y });
    if (game.alive[rank - 1]) throw Error('Blocked L' + game.level + ' #' + rank);
  }
  function solve(stop = items().length, check = () => {}) {
    for (let j = 1; j <= stop; j++) {
      if (!game.alive[j - 1]) continue;
      for (let k = 0; !dest(items()[j - 1].type) && k < 170; k++) tick();
      if (!dest(items()[j - 1].type)) throw Error('No order at ' + j);
      pressProp(j);
      run(0.18);
      check();
    }
  }
  function wrong(n) {
    for (let i of [11, 12, 14, 19, 20].slice(0, n)) {
      pressProp(i);
      run(0.23);
    }
    run(0.96);
    game.cx = 0;
  }
  async function play(name) {
    reset();
    let result;
    if (name === 'afk') {
      begin(1, true);
      run(120);
      result = { won: game.state === 'results', elapsedMs: Math.round(game.time * 1000) };
    } else if (name === 'sandbox') {
      begin(1, true);
      goHome();
      let before = JSON.stringify(profile);
      swapProfile();
      let allUnlocked = profile.won === 3;
      start(3);
      run(1);
      profile.avatar = avatars[1];
      reward('slot', () => {
        game.slots++;
      });
      finishReward();
      commit();
      swapProfile();
      result = { allUnlocked, campaignUnchanged: JSON.stringify(profile) === before };
    } else if (name === 'pause') {
      begin(1, true);
      solve();
      run(2.15);
      openPanel('pause');
      let time = game.time;
      run(2);
      if (game.time !== time) throw Error('Unfrozen board');
      closePanel();
      restore();
      run(6);
      grant();
      grant();
      restore();
      result = {
        grants: profile.grants,
        rewardPersisted: profile.coins === 1020 && profile.won === 1,
      };
    } else if (name === 'campaign' || name === 'noFire') {
      let cleared = 0,
        overlaps = 0,
        first = '',
        startedClean = profile.won === 0 && profile.attempt === 0 && profile.coins === 1000;
      for (let l = 1; l <= 3; l++) {
        begin(l, true);
        solve(undefined, () => {
          for (let b of game.bins)
            if (b.got > b.reserved || b.reserved > b.count) {
              overlaps++;
              first ||= 'Order ' + game.next;
            }
          for (let f of game.flights)
            if (game.alive[f.i] || game.flights.filter((q) => q.i === f.i).length !== 1) {
              overlaps++;
              first ||= 'L' + l + ' #' + f.i;
            }
        });
        run(8);
        if (game.state !== 'results') break;
        grant();
        run(3.5);
        cleared = profile.won;
      }
      result = name === 'campaign' ? { cleared, startedClean } : { levels: cleared, overlaps, first };
    } else throw Error('Unknown replay ' + name);
    if (game) await ensureRoom(game.level, true);
    testing = qaHold = false;
    render();
    return result;
  }
  async function show(id, large = false) {
    reset();
    stress = large;
    if (large) {
      profile.lang = 'tr';
      profile.coins = 9999999999;
      profile.name = 'Çığ Şöleni ğ ş ı İ ö ü ç';
    }
    if (['loading', 'notice'].includes(id)) {
      page('loading');
      if (id === 'notice') openPanel('notice');
    } else if (
      [
        'shop',
        'settings',
        'home',
        'profile',
        'name',
        'replay',
        'lives',
        'info',
        'language',
        'languageConfirm',
        'purchase',
        'payout',
        'shopOverlay',
      ].includes(id)
    ) {
      profile.won = 1;
      if (!large && id !== 'payout') profile.coins = id === 'lives' ? 1040 : 1020;
      if (id === 'lives') {
        profile.hearts = 4;
        profile.lifeAt = Date.now() + 1015000;
      }
      regen();
      if (id === 'settings' || id.startsWith('language') || id === 'info') page('settings');
      if (['shop', 'purchase'].includes(id)) page('shop');
      if (id === 'profile')
        openPanel(id, { name: profile.name || 'Sonar', avatar: profile.avatar, scroll: 0 });
      if (id === 'name') enterName();
      if (id === 'replay') {
        profile.won = 3;
        openPanel(id);
      }
      if (id === 'lives' || id === 'shopOverlay') openPanel(id);
      if (id === 'info') service(tr('Support', 'Destek'));
      if (id === 'purchase') openPanel(id, { i: 2 });
      if (id.startsWith('language')) {
        openPanel('language', { scroll: 0 });
        if (id === 'languageConfirm') openPanel(id, { code: tr('tr', 'en') });
      }
      if (id === 'payout') {
        begin(1);
        solve();
        run(8);
        grant();
        run(0.88);
      }
    } else {
      let second = [
        'countdown',
        'pause',
        'quit',
        'rewarded',
        'lastSlot',
        'repeatOffer',
        'toast',
        'warning',
        'trayFull',
        'peek',
        'failed',
        'continued',
        'reserve',
        'pinchGuide',
        'zoomed',
        'progress',
      ].includes(id);
      const level = id === 'ceramics' ? 3 : second ? 2 : 1;
      profile.won = level - 1;
      if (!large) profile.coins += 20 * profile.won;
      begin(level, ['tapGuide', 'pinchGuide', 'permission', 'hint', 'countdown'].includes(id));
      if (id === 'countdown') game.time = 0.3;
      if (id === 'pinchGuide' || id === 'tapGuide') run(0.65);
      if (id === 'ceramics') run(3.5);
      if (id === 'permission') openPanel(id);
      if (id === 'zoomed') zoomAt(2, 160, 470);
      if (['pause', 'quit'].includes(id)) openPanel(id);
      if (id === 'waiting' || id === 'sealed') {
        solve(5);
        run(2);
        pressProp(26);
        run(2.5);
        if (id === 'sealed') {
          pressProp(12);
          run(0.2);
          pressProp(13);
          run(0.2);
          pressProp(19);
          run(0.8);
          pressProp(14);
          run(0.19);
          pressProp(15);
          run(1.12);
        }
        game.cx = 0;
      }
      if (id === 'warning' || id === 'lastSlot' || id === 'toast') {
        wrong(3);
        pressProp(19);
        run(id === 'lastSlot' ? 0.76 : 2.5);
        game.cx = 0;
        if (id === 'toast') {
          const p = items()[12];
          const [x, y] = p.points.find(
            ([a, b]) =>
              b > p.y &&
              !items().some((q) => q.index < p.index && game.alive[q.index] && q.mask(a, b)),
          );
          zoomAt(2, 245, H * 0.64, ...screen(x, y));
          tapRoom(...screen(x, y));
          run(0.12);
        } else zoomAt(2, 244, 377);
      }
      if (
        ['trayFull', 'repeatOffer', 'peek', 'failed', 'continued', 'reserve', 'rewarded'].includes(id)
      ) {
        wrong(5);
        if (id === 'peek') {
          peek = true;
          panels.at(-1).peekAt = clock;
        }
        if (id === 'trayFull') run(2);
        if (id === 'rewarded') reward('rescue', () => rescue(true));
        if (['reserve', 'continued', 'repeatOffer', 'failed'].includes(id)) {
          rescue(true);
          run(1.9);
          if (id === 'reserve') openPanel(id);
          if (id === 'repeatOffer' || id === 'failed') {
            pressProp(15);
            run(2.7);
            game.cx = 0;
            if (id === 'failed') fail();
          }
        }
        zoomAt(2, 244, 377);
      }
      if (id === 'progress') {
        solve(40);
        run(0.97);
        game.cx = 0;
      }
      if (id === 'hint') {
        run(2);
        game.guideCount = 3;
      }
      if (id === 'praise') {
        solve(5);
        run(0.016);
      }

      if (id === 'finalPair') {
        solve(15);
        run(2);
      }
      if (id === 'lastOrder') {
        solve(22);
        run(2);
      }
      if (['clear', 'winSign', 'results'].includes(id)) {
        solve();
        run({ clear: 2.62, winSign: 5.85, results: 8 }[id]);
      }
    }
    if (game) await ensureRoom(game.level, true);
    if (game) await sharpenVisible();
    clock += id === 'toast' ? 0.04 : 0.35;
    render();
    testing = false;
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }
  window.sonarQA = {
    frames: 0,
    show,
    play,
    async dense() {
      reset();
      begin(3);
      await ensureRoom(3, true);
      solve(5);
      game.cx = 0;
      game.tour = false;
      let due = clock + 0.12;
      denseDriver = () => {
        if (!active()) {
          denseDriver = null;
          return;
        }
        if (clock < due) return;
        const p = items().find((p) => game.alive[p.index]);
        if (!p) return;
        if (!dest(p.type)) return;
        const [x] = screen(p.x, p.y);
        if (x < 23 || x > 337) {
          game.cx += clamp((x - 180) / scale(), -26, 26);
          bounds();
          return;
        }
        const driver = denseDriver;
        pressProp(p.peel);
        denseDriver = driver;
        due = clock + 0.163;
      };
      qaHold = testing = false;
      render();
    },
  };
}
boot().catch((e) => {
  console.error(e);
  document.title = 'Mahalle • ' + e.message;
});
