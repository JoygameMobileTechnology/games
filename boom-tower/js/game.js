// Base Demolish · game flow: levels, shells, win/fail, rewards, lives, boosters, tutorials. One fixed 50 Hz clock drives everything that matters.
(function (g) {
  "use strict";
  const C = g.SonarCore, S = g.BDSim, A = g.BDAudio, X = g.BDText, B = g.BDBoost, LV = () => g.BD_LEVELS.levels, IX = (n) => g.BD_LEVELS.index[n - 1], $ = (s) => document.querySelector(s);
  const R = { // spec/data numbers (boosters-flow.json, levels.json, combat.json)
    levels: 600, win: 25, winBoss: 50, winBy: [25, 50, 75, 25], /* LevelDifficultyRewards: Normal, Hard, SuperHard, Medium */ startCoins: 500, lives: 5, lifeS: 600, refill: 900, revShells: [8, 12, 16], revPrice: [900, 1900, 2900], boost: { radar: { at: 3, price: 300 }, heli: { at: 6, price: 600 }, drone: { at: 8, price: 600 } }, startBoost: 3, chain: 3, quiet: 0.625, poll: 0.125, still: 0.02, settleMin: 2, settleMax: 5, retry: 1.15, bars: [[1, 5], [6, 7], [8, 10], [11, 15], [16, 20], [21, 30], [31, 40], [41, 50], [51, 60], [61, 70], [71, 80], [81, 90], [91, 100], [101, 120], [121, 140], [141, 170], [171, 200], [201, 250], [251, 300], [301, 380], [381, 480]], // runs up to the next LevelMechanismConfig.FirstElement
    lens: 116.5,
    cancel: 0.12, adWait: 1.5, pack: { coins: 1500, min: 30 }, starter: { coins: 3000, min: 60 }
  };
  const ELS = ["glass", "rope", "gate", "tnt", "patrol", "balloon", "ice", "parachute", "cliff", "metal", "shield", "fan", "jetpack", "airship", "turret", "lift", "hostage", "missile", "oil"]; // first-time element cards (heli and drone are booster tutorials)
  const fresh = () => ({ v: 1, coins: R.startCoins, lives: R.lives, lifeAt: 0, endless: 0, done: 0, boost: { radar: R.startBoost, heli: R.startBoost, drone: R.startBoost }, freeRevive: 1, tut: {}, seen: {}, fail: { n: 0, c: 0 }, free: {} });
  const power = () => Object.assign(fresh(), { coins: 9999999, done: R.levels, cur: 1, boost: { radar: 99, heli: 99, drone: 99 }, endless: 9e15, tut: { 1: 1, 2: 1, 3: 1, 6: 1, 8: 1 }, seen: Object.fromEntries(ELS.map((k) => [k, 1])), freeRevive: 99 });
  const save = C.createSave("basedemolish", fresh, power), opts = C.createSave("basedemolish.opt", () => ({ sound: true, music: false, vib: true, hq: false, ammo: 0, lang: /^tr/i.test(navigator.language || "") ? "tr" : "en", full: false }));
  const G = { save, opts, R, mode: "loading", sim: null, boost: null, run: null, tasks: [], laters: [], time: 0, fast: false, hook: null, shown: null };
  const st = () => save.state, now = () => Date.now(), full = () => save.mode === "sandbox", hasBoss = (n) => n % 10 === 0, diff = (n) => IX(n)[6], bossKind = (n) => (n / 10) % 2 ? 10 : 20; // BossLevelSchedule every 10; the two boss looks alternate
  G.diff = diff; G.bossKind = bossKind; G.ELS = ELS;
  let ui, sc, fx, clock, W, H;

  // ---------- helpers ----------
  G.after = (s, f, tag) => { const k = { at: G.time + s, f, tag }; G.tasks.push(k); return k; };
  G.later = (s, f) => { G.laters.push({ at: G.sim.t + s, f }); }; // game time: stands still while paused
  G.drop = (tag) => { G.tasks = G.tasks.filter((k) => k.tag !== tag); };
  const vib = (ms) => { if (opts.state.vib && !G.fast && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { void e; } };
  function lives() { const s = st(); let ch = false; while (s.lives < R.lives && s.lifeAt && now() >= s.lifeAt) { s.lives++; s.lifeAt = s.lives < R.lives ? s.lifeAt + R.lifeS * 1000 : 0; ch = true; } if (ch) save.save(); return s.lives; }
  const endless = () => Math.max(0, (st().endless - now()) / 1000), lifeT = () => Math.max(0, (st().lifeAt - now()) / 1000);
  function loseLife() { if (endless() > 0) return; const s = st(); lives(); if (s.lives > 0) { s.lives--; if (!s.lifeAt) s.lifeAt = now() + R.lifeS * 1000; } save.save(); }
  function addLife(n) { const s = st(); s.lives = Math.min(R.lives, s.lives + n); if (s.lives >= R.lives) s.lifeAt = 0; }
  function coinsTo(v) { G.coinsNow = v; res(); }
  function res(mode) { const s = st(), o = G.stress; ui.top({ coins: o ? o.coins : G.coinsNow === undefined ? s.coins : G.coinsNow, lives: lives(), endless: full() ? 0 : endless(), timer: lifeT(), mode }); if (full()) ui.$("#top .lv").textContent = X.t("max"); }
  const next = () => (full() ? st().cur || 1 : Math.min(R.levels, st().done + 1));

  // ---------- level ----------
  // level records come one file each (data/lv/L{n}.js); prefetch the following two once play starts
  const loadingLevels = new Map();
  function lvLoad(n) {
    if (LV()[n - 1]) return Promise.resolve(LV()[n - 1]);
    if (loadingLevels.has(n)) return loadingLevels.get(n);
    // A tap can join a home-screen prefetch. Both callers must see failures.
    const request = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "data/lv/L" + n + ".js";
      script.onload = () => LV()[n - 1] ? resolve(LV()[n - 1]) : script.onerror();
      script.onerror = () => {
        script.remove();
        reject(new Error("level " + n));
      };
      document.head.appendChild(script);
    }).finally(() => loadingLevels.delete(n));
    loadingLevels.set(n, request);
    return request;
  }
  G.lvLoad = lvLoad; const ahead = (n) => { for (const k of [n + 1, n + 2]) if (k <= R.levels) lvLoad(k).catch(() => 0); };
  function startLevel(n, o) {
    if (!LV()[n - 1]) { ui.veil(true); lvLoad(n).then(() => { ui.veil(false); startLevel(n, o); }, () => { ui.veil(false); ui.toast("soon"); }); return; } ahead(n);
    o = o || {}; G.tasks = []; G.laters = []; if (G.sim) G.sim.destroy(); if (G.boost) { A.loop("rotor", 0); A.loop("drone", 0); } fx.clear(); const s = st(), L = LV()[n - 1], pw = s.fail.n === n && s.fail.c > 0 ? R.retry : 1; if (full()) { s.cur = n; save.save(); }
    G.sim = new S.Sim(L, { power: pw, noDamage: !!o.noDamage }); G.boost = new B.Boost(G.sim, onBoost);
    G.run = { id: now().toString(36) + Math.random().toString(36).slice(2, 7), n, shells: full() && opts.state.ammo ? opts.state.ammo : L.ammo, fired: 0, rev: 0, state: "play", last: -9, chain: 0, lastKill: -9, quiet: 0, radar: false, used: {} }; sc.build(G.sim, !G.fast); sc.boost = G.boost; sc.lens.on = false; sc.lens.r = 0; sc.aimAt(0, -2, true); sc.setView({ fov: 47.9, look: null, k: 0, dist: 0, win: null });
    G.mode = "play"; G.lock = 0; G.target = null; G.tut = null; G.coinsNow = undefined; ui.closePop(); ui.results(null); ui.newEl(null); ui.tut(null); ui.intro(null); ui.hard(false); ui.prompt(null); ui.targets(null); ui.lens(false); ui.aim(null); ui.showHome(false); if (ui.shopFrom) ui.shop(false); hudBuild(); ui.showHud(true); ui.dim(false); res("no"); if (!G.fast) A.enter(); G.hold = false; G.intro = null;
    const el0 = IX(n)[8], el = ELS.includes(el0) ? el0 : null, hd = diff(n) === 1 || diff(n) === 2; const go = () => { if (hd) { G.hold = true; ui.hard(diff(n)); A.hard(); G.after(1.3, () => { ui.hard(false); if (hasBoss(n)) bossIntro(n); else G.hold = false; }); } else if (hasBoss(n)) bossIntro(n); else tutorial(n); };
    if (hasBoss(n) && !hd) sc.setView(closeUp());
    if (el && !s.seen[el]) { G.hold = true; ui.newEl(el); A.element(); G.afterEl = () => { s.seen[el] = 1; save.save(); ui.newEl(null); G.hold = false; go(); }; } else go();
  }
  G.startLevel = startLevel;
  function tiles(n) { return ["radar", "heli", "drone"].filter((k) => full() || n >= R.boost[k].at).map((k) => ({ id: k, count: st().boost[k] })); }
  function guideOf(n) { const e = IX(n)[7].filter((k) => ELS.includes(k)); return e.length ? e : null; } // LevelMechanismConfig.Rules[n].Elements
  function hudBuild() { const r = G.run, s = G.sim; ui.hud({ n: r.n, diff: diff(r.n), boss: hasBoss(r.n) && bossKind(r.n), shells: r.shells, kills: s.kills, total: s.total, bulb: guideOf(r.n), tiles: tiles(r.n), full: full(), hostages: s.mx ? s.mx.hostages.length : 0 });  }
  const bossE = () => G.sim.enemies.find((e) => e.boss), bossK = () => { const b = bossE(); return b ? Math.max(0, b.hp / b.maxHp) : 0; }, bossLook = () => { const b = bossE(); return b ? { x: b.p.x, y: b.p.y + b.height * 0.55, z: b.p.z } : null; };
  const closeUp = () => { const b = bossE(); return { fov: 30, look: bossLook(), k: 1, dist: b ? b.height * 8.8 : 0, win: { x: 180 * ui.k, y: H * 0.506, r: 148 * ui.k } }; };
  function bossIntro(n) { G.hold = true; const z = diff(n) && !G.fast ? 1 : 0; G.intro = { out: false, z: z ? 0 : 1 }; if (!z) sc.setView(closeUp()); G.after(0.35 + z, () => { ui.intro(bossKind(n)); A.boss(); if (G.intro) G.intro.ready = true; }); }
  function introTap() { const i = G.intro; if (!i || i.out || !i.ready) return; i.out = true; i.t = 0; ui.intro(null); A.tap(); }
  // ---------- tutorials ----------
  const dp = (p) => { const q = sc.project(p); return { x: q.x / ui.k, y: q.y / ui.k }; }, mid = (e, k) => ({ x: e.p.x, y: e.p.y + e.height * (k === undefined ? 0.5 : k), z: e.p.z });
  function seen(e) { const m = mid(e), t = S.viewTan(m), h = G.sim.pick(t.tx, t.ty); return h && h.body.kind === "enemy" && h.body === e; }
  function nearEnemy(x, y, skip) { let b = null, bd = 1e9; for (const e of G.sim.enemies) if (!e.dead && e !== skip) { const q = dp(mid(e)), d = Math.hypot(q.x - x, q.y - ui.dy - y) + (seen(e) ? 0 : 400); if (d < bd) { bd = d; b = e; } } return b; }
  function tutorial(n) {
    if (st().tut[n] || G.noTut) return; const cy = (y) => y + ui.dy;
    if (n === 1) { const T = G.tut = { n, k: "fire", i: 0, e: nearEnemy(156, 564) }; T.draw = () => { const q = dp(mid(T.e)); T.p = q; ui.tut({ text: "t1", spot: { x: q.x, y: q.y, r: 45 }, x0: 75, x1: 322, y: Math.max(200, q.y - 227), hand: { x: q.x + 2, y: q.y + 4 } }); }; T.fired = () => { if (T.i++ === 0) { G.tut = Object.assign({}, T, { k: "wait" }); ui.tut(null); G.after(1.0, () => { T.e = nearEnemy(240, 560, T.e) || T.e; if (T.e.dead || G.run.state !== "play") return end(1); G.tut = T; T.draw(); }); } else { G.tut = Object.assign({}, T, { k: "wait" }); ui.tut(null); G.after(1.3, () => { if (G.run.state !== "play") return end(1); G.tut = { n, k: "any", next: () => { end(1); if (G.run.state === "play") { ui.tut({ text: "t1c", pill: true, y: 150 }); G.after(3, () => ui.tut(null), "tut"); } } }; ui.tut({ text: "t1b", por: true, spot: { x: 47, y: 118, r: 43 }, y: 172 }); }); } }; T.draw(); }
    else if (n === 2) { const T = G.tut = { n, k: "fire", p: { x: 180, y: cy(373) } }; T.draw = () => ui.tut({ text: "t2", spot: { x: 180, y: cy(373), r: 45 }, y: cy(446), hand: { x: 182, y: cy(377) } }); T.fired = () => end(2); T.draw(); }
    else if (n === 3) tileTut(n, "radar", "t3"); else if (n === 6) tileTut(n, "heli", "t6"); else if (n === 8) tileTut(n, "drone", "t8");
  }
  function tileTut(n, id, text) { const by = { radar: 108, heli: 44, drone: 44 }[id], x = id === "drone" ? 307 : 52, y = ui.H - by; st().free[id] = 1; G.tut = { n, k: "tile", id }; ui.tut({ text, spot: { x, y, r: 45 }, x0: id === "drone" ? 40 : 30, x1: id === "drone" ? 332 : 330, y: y - 138, hand: { x: x + 2, y: y + 2 } }); }
  function end(n) { st().tut[n] = 1; save.save(); G.tut = null; ui.tut(null); }

  // ---------- firing ----------
  function reject() { if (G.rejAt && G.time - G.rejAt < 0.35) return; G.rejAt = G.time; sc.reject = 0; A.reject(); }
  const tan = (x, y) => ({ tx: (x / W * 2 - 1) * S.VIEW.tf * W / H, ty: (1 - y / H * 2) * S.VIEW.tf });
  const live = () => G.mode === "play" && !G.hold && !ui.pop && !ui.shopFrom;
  function turn(x, y, sn) { const t = tan(x, y), h = G.sim.pick(t.tx, t.ty), d = S.viewDir(t.tx, t.ty), a = S.aim(h ? h.p : { x: S.VIEW.pos.x + d.x * 70, y: S.VIEW.pos.y + d.y * 70, z: S.VIEW.pos.z + d.z * 70 }); sc.aimAt(a.yaw, a.pitch, sn); return h; }
  function shoot(x, y) { // a tap in stage pixels
    const r = G.run; if (!live() || r.state === "over") return false; if (G.target === "heli") { const t = tan(x, y), h = G.sim.pick(t.tx, t.ty); if (h && h.body.kind !== "ground" && G.boost.target(h)) { ui.ring(x / ui.k, y / ui.k); A.confirm(); ui.prompt(null); G.target = "busy"; if (G.tut) end(G.tut.n); } else A.locked(); return false; }
    if (G.target || G.boost.busy) { reject(); return false; } const T = G.tut; if (T) { if (T.k === "any") { T.next(); return false; } if (T.k !== "fire" || Math.hypot(x / ui.k - T.p.x, y / ui.k - T.p.y) > 47) return false; }
    if (r.state === "won") return false; if (r.shells <= 0) { reject(); return false; } const t = tan(x, y); const h = turn(x, y, !G.fast); if (!h) return false; const q = G.sim.tap(t.tx, t.ty); if (!q) return false; r.shells--; r.fired++; r.last = G.sim.t; ui.shells(r.shells, true); if (!G.fast) { ui.ring(x / ui.k, y / ui.k); } vib(12); if (T) T.fired(); return true;
  }
  G.shoot = shoot;
  function bindInput(cv) {
    let d = null; C.bindInput(cv, {
      onDown(p) { if (!(p.event && p.event.isPrimary === false)) { d = { x: p.x, y: p.y, top: p.y, lens: false, t: G.time }; const r = G.run; if (!live() || !r) { d = null; return; } if (r.radar && sc.lens.on && Math.hypot(p.x - sc.lens.x, p.y - sc.lens.y) < R.lens * ui.k) d.lens = true; if (G.target || G.tut || r.state !== "play") return; if (!G.fast && !d.lens) turn(p.x, p.y); } },
      onMove(p) { if (!d || !live()) return; d.top = Math.min(d.top, p.y); if (d.lens && (p.moved || d.drag)) { d.drag = true; lensAt(sc.lens.x + p.dx, sc.lens.y + p.dy); return; } if (!d.lens && p.moved && !G.target && !G.tut && G.run.state === "play") { d.aim = true; turn(p.x, p.y); const c = cancel(p); ui.aim(c ? null : { x: p.x / ui.k, y: p.y / ui.k }); } },
      onUp(p) { const q = d; d = null; ui.aim(null); if (!q || q.drag || (p.event && p.event.type === "pointercancel")) return; if (q.aim && cancel(p, q)) return; shoot(p.x, p.y); }
    }, { get logicalWidth() { return W; }, get logicalHeight() { return H; }, dragThreshold: 7 });
    const cancel = (p, q) => p.y > H * (1 - R.cancel) && p.y - ((q || d || { top: p.y }).top) >= 10;
  }

  // ---------- boosters ----------
  function onBoost(k, v) { if (k === "rotor") A.loop("rotor", v); else if (k === "drone") A.loop("drone", v); else if (k === "missile") A.missile(); else if (k === "boom") { A.boom(v); vib(30); } }
  function spend(id) { const s = st(); if (s.free[id]) { delete s.free[id]; } else s.boost[id]--; save.save(); ui.badge(id, s.boost[id], true); }
  function lensAt(x, y) { const L = sc.lens; L.x = C.clamp(x, 30 * ui.k, W - 30 * ui.k); L.y = C.clamp(y, 120 * ui.k, H - 60 * ui.k); ui.lens(true, L.x / ui.k, L.y / ui.k); }
  function lensOpen(on) { sc.lens.on = on; G.lensT = on ? 1 : 0; if (on) lensAt(180 * ui.k, (340 + ui.dy) * ui.k); ui.lens(on, sc.lens.x / ui.k, sc.lens.y / ui.k); if (on) A.radar(); else A.close(); }
  function boost(id) {
    const r = G.run; if (!live() || r.state !== "play") return; const T = G.tut; if (T && !(T.k === "tile" && T.id === id)) return; const s = st(), tile = ui.$("#t-" + id);
    if (G.target === id) { if (id === "heli" && !G.boost.heli.target) { G.boost.cancelHeli(); s.boost.heli++; save.save(); ui.badge(id, s.boost.heli, true); stopTarget(); A.close(); } else if (id === "drone") { stopTarget(); lensOpen(false); if (r.radar) lensOpen(true); } return; }
    if (G.target || G.boost.busy) { ui.shake(tile); A.locked(); return; }
    if (id === "radar" && r.used.radar) { r.radar = !r.radar; lensOpen(r.radar); return; }
    if (s.boost[id] <= 0 && !s.free[id]) { refill(id); return; }
    A.confirm(); if (id === "radar") { spend(id); r.used.radar = r.radar = true; lensOpen(true); if (T) end(T.n); }
    else if (id === "heli") { spend(id); G.target = "heli"; G.boost.callHeli(); ui.dim(true); if (T) { ui.tut(null); G.tut = null; G.after(1.7, () => { if (G.target !== "heli") return; const e = nearEnemy(200, 505); const q = dp(mid(e)); G.tut = { n: T.n, k: "aimHeli" }; ui.tut({ text: "t6b", noDim: true, spot: { x: q.x, y: q.y, r: 45 }, x0: 56, x1: 302, y: ui.H - 150, hand: q }); }); } else ui.prompt("t6b"); }
    else { G.target = "drone"; ui.dim(true); lensOpen(true); const al = G.sim.enemies.filter((e) => !e.dead); al.sort((a, b) => (seen(a) ? 1 : 0) - (seen(b) ? 1 : 0)); G.marks = al.slice(0, 4); lensAt(180 * ui.k, (400 + ui.dy) * ui.k); if (T) { G.tut = { n: T.n, k: "aimDrone" }; const q = dp(mid(G.marks[0])); ui.tut({ text: "t8b", noDim: true, x0: 40, x1: 262, y: ui.H - 104, hand: q }); } else ui.prompt("t8b"); }
  }
  function stopTarget() { G.target = null; G.marks = null; ui.dim(false); ui.prompt(null); ui.targets(null); if (G.tut && /^aim/.test(G.tut.k)) { G.tut = null; ui.tut(null); } }
  function droneGo(i) { const e = G.marks && G.marks[i]; if (!e || e.dead || G.target !== "drone") return; spend("drone"); A.confirm(); if (G.tut) end(G.tut.n); stopTarget(); lensOpen(false); if (G.run.radar) { sc.lens.on = true; lensAt(sc.lens.x, sc.lens.y); } G.boost.sendDrone(e); G.target = "busy"; }
  function refill(id) { A.open(); res("coin"); ui.popup("refill", { id, price: R.boost[id].price }); }

  // ---------- simulation step ----------
  function onEvent(e) {
    const r = G.run; if (!G.fast) { sc.event(e); sound(e); }
    if (e.t === "death") { r.quiet = 0; r.chain = G.sim.t - r.lastKill <= R.chain ? r.chain + 1 : 1; r.lastKill = G.sim.t; if (!G.fast) { ui.kills(G.sim.kills, G.sim.total); if (r.chain >= 3 && G.sim.kills < G.sim.total + 1) { ui.callout(r.chain); A.call(r.chain); } } if (e.e.boss) ui.boss(0); }
    else if (e.t === "hurt" && e.e.boss) ui.boss(bossK()); else if (e.t === "win") won(); else if (e.t === "fail") failed(e.why);
  }
  function sound(e) { if (e.t === "fire") A.fire(); else if (e.t === "impact") { A.hit(e.on); vib(18); } else if (e.t === "fracture") { if (e.n > 3) A.rumble(Math.min(0.7, e.n / 26)); } else if (e.t === "crash") { A.crash(e.m || 1, e.mt); A.rumble(0.25); } else if (e.t === "bump") A.bump((e.v || 1) * 4, e.mt); else if (e.t === "smoke") A.rumble(1); else if (e.t === "joint" || e.t === "rope") A.creak(); else if (e.t === "death") A.death(); else if (e.t === "hurt") A.hurt(); else if (e.t === "pop") A.pop(); else if (e.t === "switch") A.clank(); else if (e.t === "shield") A.shield(); else if (e.t === "flak") A.flak(); else if (e.t === "ignite") A.ignite(); else if (e.t === "launch") A.launch(); else if (e.t === "shipHit") A.shipHit(); else if (e.t === "boom") { A.boom(e.small ? 0.5 : 1); vib(30); } else if (e.t === "hostHurt") A.hurt(); }
  function step(dt) {
    G.time += dt; if (G.hook) G.hook(); if (G.tasks.length) { const due = G.tasks.filter((k) => k.at <= G.time + 1e-9); if (due.length) { G.tasks = G.tasks.filter((k) => k.at > G.time + 1e-9); for (const k of due) k.f(); } }
    const i = G.intro; if (i && i.z < 1) { i.z = Math.min(1, i.z + dt); const e = C.ease.inOutCubic ? C.ease.inOutCubic(i.z) : i.z * i.z * (3 - 2 * i.z), v = closeUp(); v.k = e; v.fov = 47.9 - 17.9 * e; if (i.z < 1) v.win = null; sc.setView(v); } if (i && i.out) { i.t += dt; const k = Math.min(1, i.t / 0.5), e = 1 - Math.pow(1 - k, 3); sc.setView({ fov: 30 + 17.9 * e, k: 1 - e, win: null }); if (k >= 1) { G.intro = null; G.hold = false; sc.setView({ fov: 47.9, k: 0, look: null, dist: 0, win: null }); ui.boss(bossK(), true); } }
    if (G.mode !== "play" || !G.sim || ((G.hold || ui.pop || ui.shopFrom))) return; const s = G.sim, r = G.run; G.boost.step(dt); s.step(); const ev = s.events; if (ev.length) { s.events = []; for (const e of ev) onEvent(e); } if (!G.fast && s.mx && s.tick % 6 === 0) { const ml = s.missileLeft(); ui.mtimer(r.state === "play" ? ml : null); if (ml !== null && ml <= 5 && Math.ceil(ml) !== r.tickS) { r.tickS = Math.ceil(ml); A.tick(1); } if (s.mx.hostages.length) ui.hostages(s.hostagesAlive()); }
    if (G.laters.length) { const due = G.laters.filter((k) => k.at <= s.t); if (due.length) { G.laters = G.laters.filter((k) => k.at > s.t); for (const k of due) k.f(); } }
    if (G.target === "busy" && !G.boost.busy) { stopTarget(); r.last = Math.max(r.last, s.t - 1); }
    if (r.state === "play" && r.shells === 0 && !G.boost.busy && !G.target && s.kills < s.total) { const w = s.t - r.last; if (s.tick % 6 === 0) r.quiet = s.maxSpeed() < R.still ? r.quiet + 0.12 : 0; if (w >= R.settleMax || (w >= R.settleMin && r.quiet >= R.quiet)) out(); }
  }
  // LevelFailureEvent: a hostage died or the timed missile reached the cannon — the level is lost at once, no extra shells offered
  function failed(why) { const r = G.run; if (r.state !== "play") return; r.state = "over"; r.why = "fail"; G.target = null; ui.dim(false); ui.prompt(null); ui.targets(null); if (sc.lens.on) lensOpen(false); if (!G.fast) { A.defeat(); vib([60, 40, 60]); } G.after(G.fast ? 0.1 : 1.4, () => { if (G.run !== r) return; res("pop"); ui.popup("lose", { fail: why }); }); }
  G.failed = failed;
  // ---------- win ----------
  function won() {
    const r = G.run, n = r.n; if (r.state !== "play") return; r.state = "won"; r.gain = R.winBy[diff(n)] || R.win; const before = st().coins;
    save.claimOnce("win:" + r.id, (s) => { s.coins += r.gain; if (!full()) s.done = Math.max(s.done, n); s.fail = { n: 0, c: 0 }; const k = Object.keys(s.__claimed); if (k.length > 60) for (const q of k.slice(0, k.length - 40)) delete s.__claimed[q]; }); G.coinsNow = before; r.before = before;
    G.target = null; ui.dim(false); ui.prompt(null); ui.targets(null); ui.tut(null); if (G.tut) end(G.tut.n); if (sc.lens.on) lensOpen(false); if (!G.fast) { fx.burst(); fx.works(); A.win(); vib([20, 40, 30]); }
    G.later(1.5, () => { const b = R.bars.findIndex((q) => n >= q[0] && n <= q[1]), q = R.bars[b]; r.res = true; res("coin"); ui.boss(0, false); ui.results({ n, gain: r.gain, boss: hasBoss(n) && bossKind(n), bounty: bounty(n), two: n >= 5, bar: q ? { i: b, k: barEl(b), a: n - q[0] + 1, b: q[1] - q[0] + 1 } : null }); if (!G.fast) { A.success(); G.after(0.75, A.bar); } });
  }
  // the element a progress bar leads to: radar's heli, drone, glass, rope, then each FirstElement in order
  function barEl(b) { const q = R.bars[b]; return q ? IX(q[1] + 1)[8] || ["heli", "drone", "glass", "rope"][b] : null; }
  // BossBountyConfig: listed up to 150, then 1600 + 10 per 5 levels; the poster prints it x 10000 (decoration only)
  const BOUNTY = [[5, 10], [10, 20], [15, 25], [20, 100], [25, 130]]; function bounty(n) { if (n >= 155) return (((n - 155) / 5 | 0) * 10 + 1600) * 10000; if (n >= 30) return (150 + ((n - 30) / 5) * 60) * 10000; const r = BOUNTY.find((x) => x[0] === n); return r ? r[1] * 10000 : 0; }
  function collect(two) {
    const r = G.run; if (!r || !r.res || r.taken) return; r.taken = true; ui.resBusy(); A.confirm(); const go = () => {
      if (two) save.claimOnce("x2:" + r.id, (s) => { s.coins += r.gain; }); const a = r.before, b = st().coins, N = 10, id = r.id; if (!G.fast) { ui.fly({ from: ui.$(two ? "#x2 .ic" : '[data-a="collect"] .ic'), to: ui.coinEl(), n: N, icon: "coin", each: (i) => { if (G.run && G.run.id === id && G.coinsNow !== undefined) { coinsTo(Math.round(a + (b - a) * (i + 1) / N)); A.coin(i); ui.pulse(ui.$("#top .res")); } } }); }
      G.after(1.2, () => { G.coinsNow = undefined; const n = r.n; if (full()) home(); else if (n <= 15) { swap(() => startLevel(n + 1)); } else home(n < R.levels ? n + 1 : 0); });
    }; if (two) { ui.toast("test"); G.after(R.adWait, go); } else go();
  }
  function swap(f) { ui.veil(true); G.after(0.14, () => { G.tasks = []; f(); ui.veil(false); G.after(0.14, () => ui.veil(false)); }); }
  // ---------- fail ----------
  function out() { const r = G.run; r.state = "over"; A.defeat(); res("pop"); const i = Math.min(r.rev, 2); r.offer = { n: R.revShells[i], price: r.rev === 0 && st().freeRevive > 0 ? 0 : R.revPrice[i] }; ui.popup("revive", r.offer); G.after(0.8, () => { if (ui.pop === "revive") ui.packIn(); }); }
  function revive(freeOf) {
    const r = G.run, s = st(), o = r.offer; if (r.state !== "over") return; if (!freeOf) { if (o.price === 0) s.freeRevive--; else { if (s.coins < o.price) { openShop("pop"); return; } s.coins -= o.price; } } r.rev++; save.save(); A.confirm(); res("no"); ui.closePop(); r.state = "play"; r.last = G.sim.t; r.quiet = 0; const from = r.shells; r.shells += o.n; if (G.fast) ui.shells(r.shells); else ui.fly({ from: { x: 180, y: 265 + ui.dy }, to: ui.$("#shp .ic"), n: Math.min(16, o.n), gap: 70, ms: 480, icon: "bomb", each: (i) => { A.shell(i); ui.shells(Math.min(r.shells, from + i + 1), true); } });
  }
  function lost(where) { const r = G.run, s = st(); if (r.fired >= LV()[r.n - 1].ammo / 2) s.fail = { n: r.n, c: (s.fail.n === r.n ? s.fail.c : 0) + 1 }; loseLife(); A.life(); if (where === "restart" && (lives() > 0 || endless() > 0)) swap(() => startLevel(r.n)); else home(); }
  // ---------- home ----------
  function home(hop) {
    const f = () => { G.mode = "home"; G.run = null; G.tut = null; G.target = null; if (G.sim) { G.sim.destroy(); G.sim = null; sc.sim = null; } A.loop("rotor", 0); A.loop("drone", 0); G.boost = null; fx.clear(); G.coinsNow = undefined; ui.closePop(); ui.results(null); ui.newEl(null); ui.showHud(false); ui.lens(false); sc.lens.on = false; ui.aim(null); ui.prompt(null); ui.targets(null); ui.tut(null); ui.hard(false); if (ui.shopFrom) ui.shop(false); homeDraw(); ui.showHome(true); res("map"); if (hop) ui.hop(hop); }; if (G.mode === "loading") f(); else swap(f);
  }
  function homeDraw() { const n = next(); ui.home({ done: st().done, cur: n, next: n, full: full() }); }
  function play(n) { if (!full() && endless() <= 0 && lives() <= 0) { livesPop(); return; } A.confirm(); swap(() => startLevel(n)); }
  function livesPop() { A.open(); res("pop"); ui.popup("lives", { lives: lives(), endless: endless() > 0, timer: lifeT() }); }
  function openShop(from) { A.tab(); G.shopBack = ui.pop; ui.shop(true, from); res("shop"); }
  function shopX() { const f = ui.shopFrom; A.tab(); ui.shop(false); res(f === "home" ? "map" : ui.pop === "refill" ? "coin" : "pop"); if (ui.pop === "pause") res("no"); }
  function applyOpts() { const o = opts.state; A.setSound(o.sound); A.setMusic(o.music); X.lang = o.lang; document.documentElement.lang = o.lang; sc.setQuality(o.hq ? 1 : 0); }
  const pickO = () => { const cur = full() ? st().cur || 1 : 0; if (G.pickPage === undefined) G.pickPage = Math.max(0, Math.floor((Math.max(1, cur || st().done + 1) - 1) / PER)); return { full: full(), cur, ammo: opts.state.ammo || 0, page: G.pickPage, per: PER, pages: Math.ceil(R.levels / PER), boss: hasBoss, diff }; }; const PER = 25; // level select page
  const setO = () => Object.assign({ full: full() }, opts.state, { full: full() });
  function setFull(on, stay) { if (on === full()) return; save.setMode(on ? "sandbox" : "campaign"); opts.state.full = on; opts.save(); if (!stay) { homeDraw(); ui.showHome(true); } res(); ui.toast(on ? "fullOn" : "fullOff"); }
  G.setFull = setFull;
  function buyCoins(c, el, extra) { const s = st(); s.coins += c; if (extra) { for (const k of ["radar", "heli", "drone"]) s.boost[k]++; s.endless = Math.max(s.endless, now()) + extra * 60000; } save.save(); G.coinsNow = s.coins - c; A.chest(); ui.toast("got"); const b = s.coins, a = b - c; ui.fly({ from: el, to: ui.coinEl(), n: 10, icon: "coin", each: (i) => { A.coin(i); coinsTo(Math.round(a + (b - a) * (i + 1) / 10)); if (i === 9) { G.coinsNow = undefined; res(); } } }); if (G.run && extra) for (const k of ["radar", "heli", "drone"]) ui.badge(k, s.boost[k]); }

  // ---------- every tap on a button ----------
  function act(a, v, el) {
    A.unlock && A.unlock(); const p = ui.pop, r = G.run; if (G.tut && G.tut.k === "any" && a !== "outside") { G.tut.next(); return; }
    if (a === "boost") return boost(v); if (a === "tgt") return droneGo(+v); if (a === "introTap") return introTap();
    if (a === "gear") { if (G.mode === "home") { A.open(); ui.popup("settings", setO()); } else if (G.mode === "play" && !G.hold && !G.target && (!G.tut || /^(fire|wait|tile)$/.test(G.tut.k)) && !p && (!r || !r.res) && r.state !== "over") { A.open(); ui.popup("pause", setO()); } return; }
    if (a === "bulb") { if (live() && !G.tut && r.state === "play") { A.open(); ui.popup("guide", { ks: guideOf(r.n) }); } return; }
    if (a === "tog") { const o = opts.state; o[v] = !o[v]; opts.save(); applyOpts(); A.toggle(o[v]); if (v === "vib" && o.vib) vib(30); ui.popup(p, setO(), true); return; }
    if (a === "hq") { opts.state.hq = !opts.state.hq; opts.save(); applyOpts(); A.toggle(opts.state.hq); ui.popup(p, setO(), true); return; }
    if (a === "lang") { opts.state.lang = opts.state.lang === "en" ? "tr" : "en"; opts.save(); applyOpts(); A.tap(); homeDraw(); ui.popup(p, setO(), true); return; }
    if (a === "full") { A.toggle(!full()); setFull(!full(), G.mode !== "home"); ui.popup(p, p === "pick" ? pickO() : setO(), true); return; }
    if (a === "pickOpen") { if (p !== "pick") G.pickBack = p; A.open(); ui.popup("pick", pickO(), true); return; }
    if (a === "ammo") { opts.state.ammo = +v; opts.save(); A.toggle(true); ui.popup(p, pickO(), true); return; }
    if (a === "pick") { const n = +v; if (!full()) setFull(true, true); ui.closePop(); A.confirm(); swap(() => startLevel(n)); return; }
    if (a === "outside") { if (p === "pause" || p === "settings" || p === "guide" || p === "pick") a = "close"; else return; }
    if (a === "close") { A.close(); if (p === "pick" && G.pickBack) { ui.popup(G.pickBack, setO(), true); G.pickBack = null; } else if (p === "revive") { r.offer.packOn = true; r.why = "revive"; ui.popup("lose", { pack: true }, true); } else if (p === "lose") { if (r.why === "revive" || r.why === "fail") lost("home"); else ui.closePop(); } else { ui.closePop(); res(G.mode === "home" ? "map" : "no"); } return; }
    if (a === "home" || a === "restart") { A.tap(); if (r.fired === 0 && !Object.keys(r.used).length) { if (a === "home") home(); else swap(() => startLevel(r.n)); } else { r.why = a; res("pop"); ui.popup("lose", {}, true); } return; }
    if (a === "store") return openShop("pop"); if (a === "give") { lost(r.why === "restart" || r.why === "fail" ? "restart" : "home"); return; } if (a === "stay") { if (r.why === "revive") { A.tap(); ui.popup("revive", r.offer, true); } else { A.close(); ui.closePop(); res("no"); } return; }
    if (a === "revive") return revive(); if (a === "contPack") { const s = st(); s.coins += R.pack.coins; for (const k of ["radar", "heli", "drone"]) { s.boost[k]++; ui.badge(k, s.boost[k]); } addLife(1); s.endless = Math.max(s.endless, now()) + R.pack.min * 60000; A.chest(); ui.toast("got"); return revive(true); }
    if (a === "buy") { const s = st(), c = R.boost[v].price; if (s.coins < c) return openShop("pop"); s.coins -= c; s.boost[v]++; save.save(); A.confirm(); res(); ui.fly({ from: ui.$("#rfi"), to: ui.$("#t-" + v), n: 1, icon: "plus", ms: 420, each: () => ui.badge(v, st().boost[v], true) }); G.after(0.16, () => { ui.closePop(); res("no"); }); ui.badge(v, s.boost[v]); return; }
    if (a === "refillLives") { const s = st(); if (s.coins < R.refill) return openShop("pop"); s.coins -= R.refill; s.lives = R.lives; s.lifeAt = 0; save.save(); A.confirm(); res(); livesUp(); return; } if (a === "freeLife") { el.classList.add("dis"); ui.toast("test"); G.after(R.adWait, () => { addLife(1); save.save(); A.confirm(); res(); livesUp(); }); return; }
    if (a === "collect") return collect(false); if (a === "x2") return collect(true); if (a === "newOk") { A.confirm(); if (G.afterEl) { const f = G.afterEl; G.afterEl = null; f(); } return; }
    if (a === "play") return play(next()); if (a === "pin") { const n = +v; if (full() ? n <= R.levels : n === next()) play(n); else { A.locked(); ui.shake(el); if (n > st().done) ui.toast(n > R.levels ? "soon" : "unlock"); } return; }
    if (a === "page") { G.pickPage = Math.max(0, Math.min(Math.ceil(R.levels / PER) - 1, (G.pickPage || 0) + +v)); A.tab(); ui.popup("pick", pickO(), true); return; }
    if (a === "tab") { if (v === "shop") { if (ui.shopFrom !== "home") openShop("home"); } else if (v === "map") { if (ui.shopFrom === "home") shopX(); } else { A.locked(); ui.shake(el); ui.toast("soon"); } return; }
    if (a === "coinPlus") { if (ui.shopFrom || (r && r.res)) return; return openShop(G.mode === "home" && !p ? "home" : "pop"); } if (a === "lifePlus") { if (G.mode === "home" && !ui.shopFrom && p !== "lives") livesPop(); return; } if (a === "shopX") return shopX(); if (a === "pack") return buyCoins(+v, el); if (a === "starter") return buyCoins(R.starter.coins, el, R.starter.min);
  }
  G.act = act;
  function livesUp() { if (ui.pop === "lives") { ui.popup("lives", { lives: lives(), endless: endless() > 0, timer: lifeT() }, true); if (lives() >= R.lives) G.after(0.5, () => { if (ui.pop === "lives") { ui.closePop(); res("map"); } }); } }

  // ---------- frame ----------
  let lastT = 0, sec = 0;
  function render(al) {
    const t = performance.now() / 1000, dt = Math.min(0.05, lastT ? t - lastT : 0.016); lastT = t; if (G.mode === "loading") return; const paused = G.mode === "play" && (ui.pop || ui.shopFrom); const L = sc.lens, want = L.on ? R.lens * ui.k : 0; L.r = L.r + (want - L.r) * Math.min(1, dt * 16); if (!L.on && L.r < 3) L.r = 0;
    if (G.mode === "play" && G.sim) { if (G.tut && G.tut.draw) G.tut.draw(); if (G.target === "drone" && G.marks) { G.marks = G.marks.map((e) => e); ui.targets(G.marks.map((e) => { const q = dp(mid(e)); q.off = e.dead; return q; })); if (G.tut && G.tut.k === "aimDrone") { const q = dp(mid(G.marks[0])), h = ui.$("#hand"); if (h) { h.style.left = q.x + "px"; h.style.top = q.y + "px"; } } } sc.frame(paused ? 0 : dt, G.fast ? 1 : al); }
    fx.frame(paused ? 0 : dt); A.frame(dt); sec += dt; if (sec > 0.25) { sec = 0; if (G.mode === "home" || ui.pop) { res(); ui.timer(lifeT()); } }
  }
  function resize() { const s = $("#stage"); W = s.clientWidth; H = s.clientHeight; ui.resize(W, H); sc.resize(W, H); fx.resize(W, H, Math.min(2, g.devicePixelRatio || 1)); if (G.mode === "home") homeDraw(); if (G.lensT && sc.lens.on) lensAt(sc.lens.x, sc.lens.y); }
  G.resize = resize;
  async function boot() {
    ui = G.ui = new g.BDUI.UI($("#stage"), act); X.lang = opts.state.lang; W = $("#stage").clientWidth; H = $("#stage").clientHeight; ui.resize(W, H); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    ui.progress(0.05);
    if (opts.state.full && !G.qa) save.setMode("sandbox");
    const first = st().done === 0 && !full();
    const level = lvLoad(next()).catch(() => null);
    const font = document.fonts.load("20px Baloo").catch(() => []);
    const icons = ["icons", "element-icons2", ...(first
      ? ["booster-icons", "hand", "reticle"]
      : ["tab-icons", "map-pins", "map-islands", "chest"])];
    const artwork = Promise.all(icons.map((name) => {
      const image = new Image();
      image.src = "ui/" + name + ".webp";
      return image.decode().catch(() => 0);
    }));
    const physics = S.init(g.BDJoltInit);
    sc = G.scene = new g.BDScene.Scene($("#gl"));
    ui.progress(0.4);
    await Promise.all([
      physics, sc.load(),
      Promise.race([font, wait(1500)]),
      Promise.race([artwork, wait(4000)]),
      // Home can open while its next level is still downloading.
      first ? Promise.race([level, wait(8000)]) : undefined,
    ]);
    ui.progress(0.9);
    fx = G.fx = new g.BDConfetti($("#fx")); fx.onBoom = () => A.fw(); applyOpts(); resize();
    clock = G.clock = C.createClock({ dt: S.DT, maxFrameDt: 0.06, onStep: step, onRender: render }); bindInput($("#gl")); g.addEventListener("resize", resize); g.addEventListener("pointerdown", () => A.wake(), { capture: true }); document.addEventListener("visibilitychange", () => { if (document.hidden && G.mode === "play" && !G.qa && !ui.pop && !G.hold && G.run && G.run.state === "play" && !G.tut) act("gear"); });
    if (first && LV()[0]) startLevel(1); else home();
    sc.frame(0.001, 1); clock.start(); ui.progress(1);
    await new Promise(requestAnimationFrame); ui.loading(false); G.ready = true;
  }
  G.boot = boot; G.home = home; G.fresh = fresh; G.res = res; G.seen = seen; G.mid = mid; G.dp = dp; G.introTap = introTap; G.size = () => ({ W, H }); G.setStress = (o) => { G.stress = o; }; G.bossHud = (k) => ui.boss(bossK(), k); G.lensOpen = lensOpen; g.BDGame = G;
})(window);
