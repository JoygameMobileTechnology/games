"use strict";
let pointer = null,
  frames = 0,
  previous = 0,
  bank = 0;
const dt = 1 / 120;
function render() {
  hits = [];
  offsetY = 0;
  if (game) hud();
  else drawTown();
  overlays();
  if (dissolve) {
    let a = 1 - (now - dissolve.start) / dissolve.duration;
    if (a > 0) fade(a, () => draw(dissolve.image, 0, 0, 360, H));
    else dissolve = null;
  }
  if (toast) {
    let t = now - toast.start;
    fade(Math.min(1, (1.3 - t) * 4), () => {
      well(42, 180, H - 132, 245, 45, 49);
      label(toast.t, 180, H - 132, 18, 224);
    });
    if (t > 1.3) toast = null;
  }
  frames++;
}
function frame(t) {
  bank += Math.min(1, (t - (previous || t)) / 1000);
  previous = t;
  while (bank >= dt) {
    advance(dt);
    bank -= dt;
  }
  render();
  music();
  requestAnimationFrame(frame);
}
function down(x, y) {
  if (closing || after || (dissolve && now - dissolve.start < 0.14) || (modal && now - opened < 0.16)) return;
  if (game && !modal && (game.exit || game.cast || game.intro || game.age < 0.33 || game.won)) return;
  pressed = hits.findLast((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
  if ((!game && !modal) || modal === "storeOverlay") {
    if (y > 100 && (modal || y < H - 90)) {
      swipe = { x, y, scroll, from: page, last: y, time: now };
      velocity = 0;
    }
  }
  if ((modal === "storeOverlay" || (!game && tab === 0)) && y < 117 && pressed?.y > 90) pressed = null;
  if (pressed || modal || !game) return;
  let { cell: s, x: ox, y: oy } = layout(),
    u = (x - ox) / s,
    v = (y - oy) / s,
    p = pick(u, v, !!target);
  if (target) {
    if (p) game.focus = p;
    else if (u < 0 || v < 0 || u > game.w || v > game.h) target = 0;
  } else if (p) startDrag(p, u, v);
}
function move(x, y) {
  if (swipe) {
    let a = swipe,
      dx = x - a.x,
      dy = y - a.y;
    if (!a.axis && Math.hypot(dx, dy) > 7) {
      a.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      pressed = null;
    }
    if (a.axis === "x" && !modal) {
      navMove = null;
      page = clamp(a.from - dx / 360, 0, 4);
    }
    if (a.axis === "y" && (modal || tab === 0)) {
      let dest = a.scroll - dy;
      scroll = clamp(dest, 0, scrollEnd) + (dest - clamp(dest, 0, scrollEnd)) * 0.24;
      if (y !== a.last)
        velocity = clamp(mix(velocity, (a.last - y) / Math.max(0.01, now - a.time), 0.52), -2000, 2000);
      a.last = y;
      a.time = now;
    }
  } else if (target && game.focus != null && !pressed) {
    game.focus = targetAt(x, y) || false;
  } else if (drag) {
    let m = layout();
    moveDrag((x - m.x) / m.cell, (y - m.y) / m.cell);
  }
}
function targetAt(x, y) {
  const m = layout();
  return pick((x - m.x) / m.cell, (y - m.y) / m.cell, true);
}
function up(x, y, cancel = false) {
  if (target && game.focus != null && !pressed) {
    game.focus = null;
    if (!cancel) attack(targetAt(x, y));
    return;
  }
  if (!cancel && (drag || (swipe && !swipe.axis))) move(x, y);
  if (swipe?.axis === "x" && !modal)
    navigate(
      cancel ? tab : Math.round(swipe.from) + (Math.abs(x - swipe.x) > 40 ? Math.sign(swipe.x - x) : 0),
    );
  if (swipe && now - swipe.time > 0.14) velocity = 0;
  swipe = null;
  let b = pressed;
  pressed = null;
  if (b && !cancel && Math.abs(x - b.x) <= b.w / 2 + 5 && Math.abs(y - b.y) <= b.h / 2 + 5) {
    sfx();
    b.action();
  }
  finishContact(cancel);
  settle(cancel);
}
function point(e) {
  let b = canvas.getBoundingClientRect();
  return [(e.clientX - b.left) / zoom, (e.clientY - b.top) / zoom];
}
function pause() {
  if (pointer !== null) {
    up(0, 0, true);
    pointer = null;
  }
  if (game && !modal && !game.won && !game.intro && !closing) {
    target = 0;
    showModal("pause");
  } else if (modal === "congrats" || (modal === "results" && !after)) showModal("pause", true);
}
function bind() {
  canvas.onpointerdown = (e) => {
    if (pointer !== null) return;
    unlock();
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    down(...point(e));
  };
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    // Preserve the path around tight corners when the browser batches input.
    const samples = drag && e.getCoalescedEvents?.();
    if (samples?.length) {
      for (const sample of samples) {
        move(...point(sample));
        if (!drag) break;
      }
    } else move(...point(e));
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (pointer === e.pointerId) {
          pointer = null;
          up(...point(e), e.type !== "pointerup");
        }
      };
  window.onblur = () => {
    if (pointer !== null) {
      up(0, 0, true);
      pointer = null;
    }
  };
  document.onvisibilitychange = () => {
    if (document.hidden) pause();
    previous = 0;
  };
  window.onkeydown = (e) => {
    if (e.key === "Escape") {
      if (target) {
        target = 0;
        game.focus = null;
        pressed = null;
      } else if (modal === "pause") closeModal();
      else pause();
    }
  };
  canvas.onwheel = (e) => {
    if (modal === "storeOverlay" || (!modal && !game && tab === 0)) {
      scroll = clamp(scroll + e.deltaY / zoom, 0, scrollEnd);
      velocity = 0;
    }
    e.preventDefault();
  };
}
function ticks(seconds) {
  for (let i = 0; i < Math.round(seconds / dt); i++) advance(dt);
}
function tap(x, y) {
  render();
  down(x, y);
  up(x, y);
}
function clean() {
  dissolve = null;
  preview = stress = full = false;
  fast = true;
  save = fresh();
  displayCoins = save.coins;
  launch(1);
  ticks(0.6);
  render();
}
function replayCast(id, type) {
  const p = game.blocks.find((b) => b.id === id);
  if (!p) return;
  const { x, y, cell } = layout(),
    [i, j] = p.cells[0];
  tap(type === "Z" ? 180 : 262, H - 74);
  ticks(0.24);
  tap(x + (p.x + i + 0.5) * cell, y + (p.y + j + 0.5) * cell);
  ticks((game.cast?.dur || 0) + 0.65);
}
function replayPath(path, check = () => {}) {
  for (let token of path.split(" ")) {
    if (/[XZ]$/.test(token)) {
      replayCast(parseInt(token), token.at(-1));
      continue;
    }
    let [, id, d] = token.match(/(\d+)([UDLRXZ])/),
      p = game.blocks.find((p) => p.id === +id);
    if (!p) continue;
    let { x, y, cell: s } = layout(),
      [i, j] = p.cells[0],
      [dx, dy] = dir[d];
    x += (p.x + i + 0.5) * s;
    y += (p.y + j + 0.5) * s;
    down(x, y);
    for (let z = 1; z <= 8; z++) {
      move(x + (dx * s * z) / 8, y + (dy * s * z) / 8);
      ticks(0.016);
      check();
    }
    up(x + dx * s, y + dy * s);
    check();
    ticks(game.n <= 6 ? 0.31 : game.exit ? 0.56 : 0.09);
  }
}
// Keep each piece held across consecutive steps, cutting corners slightly
// early. Check position before the next step or release can mask a missed turn.
function replayHeld(path, check, stats) {
  const steps = path.split(" ").map((token) => {
    const [, id, d] = token.match(/(\d+)([UDLRXZ])/);
    return { id: +id, d, exit: token.endsWith("!") };
  });
  const { x, y, cell } = layout();
  for (let i = 0; i < steps.length;) {
    if ("XZ".includes(steps[i].d)) {
      replayCast(steps[i].id, steps[i].d);
      i++;
      continue;
    }
    const id = steps[i].id,
      p = game.blocks.find((b) => b.id === id);
    if (!p) {
      i++;
      continue;
    }
    const [u, v] = p.cells[0];
    let tx = p.x,
      ty = p.y;
    let px = x + (tx + u + 0.5) * cell,
      py = y + (ty + v + 0.5) * cell;
    down(px, py);
    while (steps[i]?.id === id && !"XZ".includes(steps[i].d)) {
      const { d, exit } = steps[i++],
        next = steps[i];
      const [dx, dy] = dir[d];
      const bend = next?.id === id && !next.exit && next.d !== d;
      if (bend) stats.turns++;
      tx += dx;
      ty += dy;
      const early = bend ? 0.28 : 0;
      const ex = dx ? x + (tx + u + 0.5 - dx * early) * cell : px;
      const ey = dy ? y + (ty + v + 0.5 - dy * early) * cell : py;
      for (let j = 1; j <= 6; j++) {
        move(mix(px, ex, j / 6), mix(py, ey, j / 6));
        ticks(1 / 60);
        check();
      }
      if (!exit && drag && (Math.abs(p.x - tx) > 0.5 || Math.abs(p.y - ty) > 0.5))
        stats.missed.push([game.n, id, i]);
      px = ex;
      py = ey;
      if (exit) break;
    }
    up(px, py);
    ticks(game.n > 70 ? (game.exit ? 0.57 : 0.09) : game.n > 6 ? (game.exit ? 0.565 : 0.17) : 0.58);
    check();
  }
}
function verifyBoards(stop = 6, held = false) {
  const stats = { turns: 0, missed: [] };
  let levels = 0,
    overlaps = 0,
    first = "";
  function check() {
    let g = game;
    for (let p of g.blocks)
      for (let q of g.blocks)
        if (p.id < q.id)
          for (let [x, y] of p.cells)
            for (let [u, v] of q.cells)
              if (Math.abs(p.x + x - q.x - u) < 0.99999 && Math.abs(p.y + y - q.y - v) < 0.99999) {
                overlaps++;
                first ||= "Level " + g.n + " pieces " + p.id + " and " + q.id;
              }
  }
  for (let n = 1; n <= stop; n++) {
    if (modal === "iceIntro" || modal === "lesson") {
      tap(180, H / 2 + 115);
      ticks(0.3);
    }
    render();
    check();
    const path = solutions[n] || DATA.rules["path-" + n].join(" ");
    if (held || n > 6) replayHeld(path, check, stats);
    else replayPath(path, check);
    if (!game.won) break;
    levels++;
    if (n === stop) break;
    if (n < 4) ticks(2.25);
    else if (n < stop) {
      ticks(3.95);
      tap(180, H / 2 + (stop > 55 ? 130 : 34));
      ticks(1.6);
      if (modal === "prelevel") {
        tap(180, H / 2 + 109);
        ticks(1.4);
      }
    }
  }
  return { levels, overlaps, first, ...(held ? stats : {}) };
}
// A separate catalog pass uses fresh sandbox stock per map. This exercises
// queued spawns and end-state routing, and makes no no-tool claim.
function verifyLibrary() {
  full = preview = true;
  let cleared = 0,
    casts = 0,
    overlaps = 0;
  const failures = [];
  for (let n = 7; n <= lastLevel; n++) {
    save = fresh(true);
    save.seen = [n];
    launch(n);
    ticks(0.6);
    for (let turn = 0; turn < 98 && !game.won && !modal; turn++) {
      const cells = new Set();
      for (const p of game.blocks)
        for (const [i, j] of p.cells) {
          const k = cellKey(p.x + i, p.y + j);
          if (cells.has(k) || !game.floor.has(k)) overlaps++;
          cells.add(k);
        }
      const p = game.blocks.find((b) => !b.hidden);
      if (!p) break;
      tool(2);
      attack(p);
      if (!game.cast) break;
      casts++;
      ticks(game.cast.dur + cfg[19].UfoHitPunchDuration + 0.05);
    }
    if (game.won) cleared++;
    else failures.push(n);
  }
  return { firstLevel: 7, cleared, casts, overlaps, failures };
}
async function play(mode) {
  clean();
  try {
    if (mode === "library") return verifyLibrary();
    if (mode === "extended" || mode === "sustained" || mode === "turns") preview = true;
    if (mode === "turns") return verifyBoards(6, true);
    if (mode === "afk") {
      let start = now;
      tap(94, H / 2 + 88);
      while (!modal && now - start < 182) ticks(0.1);
      return { won: game.won, elapsedMs: Math.round((now - start) * 1000) };
    }
    if (mode === "sandbox") {
      let before = JSON.stringify(save);
      setPower(true);
      let allUnlocked = full && save.tools.every(Boolean);
      save.level = 6;
      launch();
      ticks(0.8);
      iceOK();
      ticks(0.4);
      tool(0);
      setPower(false);
      return { allUnlocked, campaignUnchanged: JSON.stringify(save) === before };
    }
    if (mode === "pause") {
      let before = save.coins;
      verifyBoards(4);
      pause();
      ticks(0.6);
      closeModal();
      ticks(4);
      save = read();
      return {
        grants: save.won.filter((n) => n === 4).length,
        rewardPersisted: save.coins === before + 20,
      };
    }
    let startedClean = save.level === 1 && !save.won.length && save.coins === 1000;
    let r = verifyBoards(mode === "sustained" ? 80 : mode === "extended" ? 55 : 6);
    return mode === "campaign" ? { cleared: r.levels, startedClean } : r;
  } finally {
    fast = false;
    render();
  }
}
async function show(id, test = false) {
  dissolve = null;
  preview = true;
  stress = !!test;
  save = fresh();
  displayCoins = save.coins;
  full = false;
  fast = true;
  town();
  // Capture-specific stock lives only in the non-persisting preview.
  save.level = id === "home" ? 3 : 5;
  const shopOffset = { shopLower: 436, shopBottom: 597, shopCoins: 2167 - (H - 90) }[id];
  const townId = shopOffset ? "shop" : id === "homeEmpty" ? "home" : id;
  const i = titles.map((x) => x.toLowerCase()).indexOf(townId);
  if (id === "levels") {
    full = true;
    showModal("levels");
  } else if (id === "journey") {
    save.level = 24;
    showModal("journey");
  } else if (id === "buyPre") {
    save.level = 12;
    save.pre[0] = 0;
    showModal("prelevel");
    armPre(0);
  } else if (id === "prelevel12") {
    save.level = 12;
    showModal("prelevel");
    armPre(0);
  } else if (i >= 0 || ["profile", "settings", "prelevel", "lives", "storeOverlay"].includes(id)) {
    if (save.level === 5) save.coins = 420;
    save.life = id === "home" ? 4 : 0;
    save.next = Date.now() + 1000 * ({ home: 1520, prelevel: 799, lives: 1166 }[id] ?? 825);
    if (i >= 0) {
      page = tab = i;
      scroll = shopOffset || 0;
    } else if (id === "storeOverlay") {
      launch(5);
      game.lost = true;
      game.time = 0;
      save.coins = 420;
      showModal("failed");
      showModal("lives", true);
      showModal("storeOverlay", true);
    } else showModal(id);
  } else {
    const n =
      Number(id.match(/^(?:board|lesson)(\d+)$/)?.[1]) ||
      {
        tutorial: 1,
        countdown: 1,
        hud: 2,
        iceIntro: 6,
        results: 4,
        congrats: 4,
        pause: 3,
        quit: 3,
        retry: 3,
        timeout: 2,
        continue: 2,
        failed: 2,
      }[id] ||
      5;
    if (n > lastLevel) throw new RangeError("Missing board " + n);
    save.level = n;
    save.ice = id !== "iceIntro";
    save.seen = id.startsWith("lesson") ? [] : [n];
    save.won = Array.from({ length: n - 1 }, (_, j) => j + 1);
    if (n === 3) save.tools[1] = id === "board3" ? 2 : 1;
    if (n === 4 || n === 5) save.tools[1] = 0;
    if (n === 5) save.coins = ["postUfo", "timeoutPlayed"].includes(id) ? 420 : 1020;
    launch(n);
    ticks(0.6);
    render();
    if (id === "board3") game.time = 27;
    if (["freeze", "rocket", "ufo"].includes(id)) {
      if (id === "freeze") game.time = 48;
      tool(["freeze", "rocket", "ufo"].indexOf(id));
    } else if (id === "postUfo") {
      game.time = 49.9;
      tap(262, H - 74);
      ticks(0.25);
      const { x, y, cell } = layout();
      tap(x + cell / 2, y + cell / 2);
      ticks(3.2);
    } else if (["results", "congrats"].includes(id)) {
      replayPath(DATA.rules["path-4"].join(" "));
      if (id === "results") ticks(3.65);
    } else if (["pause", "quit", "retry"].includes(id)) {
      showModal(id === "retry" ? "retry" : "pause");
      if (id === "quit") showModal("quit", true);
    } else if (["timeout", "continue", "failed", "timeoutPlayed"].includes(id)) {
      if (n === 2) replayPath(DATA.rules["path-2"].slice(0, 3).join(" ") + " 1U 1U 1U 1U 2U 2U 2U 2U");
      else game.playing = true;
      ticks(game.time + 0.25);
      if (id === "continue" || id === "failed") tap(324, 76);
      if (id === "failed") {
        ticks(0.4);
        tap(324, H / 2 - 217);
        ticks(0.6);
      }
    }
  }
  displayCoins = save.coins;
  ticks(id === "congrats" ? 1.2 : id === "freeze" ? 2.5 : id === "storeOverlay" ? 0.78 : 0.43);
  fast = false;
  render();
  await Promise.all(pendingImages.values());
  render();
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
}
Promise.all([boardReady, returning && loadTown()]).then(() => {
  if (returning) town();
  else launch(1);
  bind();
  render();
  requestAnimationFrame(async () => {
    if (!returning) await loadTown();
    // Warm whole animation sequences before a booster needs individual frames.
    await loadSheet("rocket");
    await loadSheet("ufo");
  });
  requestAnimationFrame(frame);
  if (qaMode)
    window.sonarQA = {
      play,
      show,
      get frames() {
        return frames;
      },
      async dense() {
        await show("board5");
        tool(2);
        attack(game.blocks.find((p) => p.color === 10));
      },
    };
});
