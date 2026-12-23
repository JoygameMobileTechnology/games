// Base Demolish · start-up, plus the ?sonarQA=1 test interface. The tests press the real canvas and buttons and step the real clock.
(function (g) {
  "use strict";
  const G = g.BDGame, S = g.BDSim, qa = new URLSearchParams(location.search).get("sonarQA") === "1"; G.qa = qa;
  const start = () => G.boot().then(() => { if (qa) install(); }).catch((e) => { console.error(e); const p = document.querySelector("#load .pc"); if (p) p.textContent = "WebGL / WebAssembly?"; });
  const idle = (ms) => new Promise((r) => setTimeout(r, ms));
  let pid = 100;
  // a real finger: pointer events on the 3D canvas at stage pixels
  function press(x, y) { const c = document.querySelector("#gl"), r = c.getBoundingClientRect(), id = ++pid; const o = (b) => ({ pointerId: id, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, button: 0, buttons: b }); c.dispatchEvent(new PointerEvent("pointerdown", o(1))); c.dispatchEvent(new PointerEvent("pointerup", o(0))); }
  const click = (a) => { const b = [...document.querySelectorAll(`[data-a="${a}"]`)].find((e) => e.checkVisibility({ visibilityProperty: true })); if (b) b.click(); return !!b; };
  function pressTan(tx, ty) { const { W, H } = G.size(); press((tx / (S.VIEW.tf * W / H) + 1) / 2 * W, (1 - ty / S.VIEW.tf) / 2 * H); }
  const run = async (sec, stop) => { let left = sec; while (left > 0 && !stop()) { const d = Math.min(left, 8); G.clock.fastForward(d, stop); left -= d; await idle(0); } }; // yields so the page stays responsive
  function fast(on) { G.fast = on; g.BDAudio.silent = on; on ? G.clock.stop() : G.clock.start(); document.querySelector("#ui").classList.toggle("inst", on); }
  function clean() { G.save.setMode("campaign"); G.save.reset("campaign"); G.hook = null; G.stress = null; }
  const over = () => G.run && (G.run.state === "won" || G.run.state === "over");
  // plays the level on screen: guided steps first, then the recorded taps (or the scripted player when a tutorial changed the start)
  async function level(code) {
    const n = G.run.n, id = G.run.id, sim = G.sim, rec = g.BD_REPLAY[n], mem = {}; let i = 0, next = 20, T0 = G.time, guided = false, wait = 0, off = 0;
    G.hook = () => {
      if (!G.run || G.run.id !== id || over()) return; if (document.querySelector("#newel.on")) { if (G.time > wait) { wait = G.time + 0.5; click("newOk"); } return; } if (G.intro) { G.introTap(); return; } if (G.hold) return; const T = G.tut, k = G.ui.k;
      if (T) { guided = true; if (G.time < wait) return; wait = G.time + 0.3; if (T.k === "fire") press(T.p.x * k, T.p.y * k); else if (T.k === "any") press(180 * k, 420 * k); else if (T.k === "tile") click("boost:" + T.id); else if (T.k === "aimHeli") { const e = sim.enemies.find((q) => !q.dead && G.seen(q)); if (e) { const t = S.viewTan(G.mid(e)); pressTan(t.tx, t.ty); } } else if (T.k === "aimDrone") click("tgt:0"); next = sim.tick + 40; return; }
      if (G.target || G.boost.busy) { next = sim.tick + 40; return; }
      if (guided && !sim.fired && !sim.kills && !off) { off = Math.ceil((sim.tick + 1) / 50) * 50; guided = false; } // a guide without a shot only delays the same run
      if (!guided && !code) { while (i < rec.length && rec[i][0] + off === sim.tick) { pressTan(rec[i][1] / 4096, rec[i][2] / 4096); i++; } if (i < rec.length || sim.tick < rec[rec.length - 1][0] + off + 250) return; next = Math.max(next, sim.tick); }
      if (sim.tick >= next && G.run.shells > 0) { const b = g.BDBot.next(sim, mem, code || 0); next = sim.tick + (code ? 60 + code * 7 : 60); if (b) { const t = S.viewTan(b.p); pressTan(t.tx, t.ty); } }
    };
    await run(240, over); G.hook = null; void T0; return G.run.state === "won";
  }
  // Fast-forward tests switch levels synchronously, ahead of normal prefetch.
  const loadTestLevels = () => Promise.all(Array.from({ length: 20 }, (_, i) => G.lvLoad(i + 1)));
  const impl = {
    async afk() { await G.lvLoad(1); clean(); fast(true); G.noTut = false; G.startLevel(1); const t = G.time; await run(90, over); const won = G.run.state === "won", ms = Math.round((G.time - t) * 1000); fast(false); return { won, elapsedMs: ms }; },
    async noFire() {
      await loadTestLevels();
      clean(); fast(true); G.noTut = true; let overlaps = 0, first = "", levels = 0; const L = 20; // the slice checked for overlaps: the first-session levels
      for (let n = 1; n <= L; n++) { G.startLevel(n, { noDamage: true }); G.hold = false; G.intro = null; G.tasks = []; G.afterEl = null; const seen = new Set(); let k = 0; await run(8, () => { if (k++ % 10) return false; const E = G.sim.enemies; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const a = E[i], b = E[j], w = (a.half.x + b.half.x) * 0.9; if (Math.abs(a.p.x - b.p.x) < w && Math.abs(a.p.z - b.p.z) < w && a.p.y < b.p.y + b.height * 0.9 && b.p.y < a.p.y + a.height * 0.9) { const q = i + "/" + j; if (!seen.has(q)) { seen.add(q); overlaps++; if (!first) first = `L${n} t=${G.sim.t.toFixed(1)} enemies ${q}`; } } } return false; }); if (G.sim.aliveCount() === G.sim.total) levels++; else if (!first) first = `L${n} lost an enemy without a shot`; }
      G.noTut = false; G.home(); await run(0.4, () => false); fast(false); return { levels, overlaps, first };
    },
    async campaign() {
      await loadTestLevels();
      clean(); fast(true); G.noTut = false; const s = G.save.state, startedClean = s.done === 0 && s.coins === G.R.startCoins && s.lives === 5 && !Object.keys(s.__claimed || {}).length; let cleared = 0; const log = []; G.startLevel(1);
      for (let n = 1; n <= 20; n++) { let ok = false; for (let c = 0; c < 6 && !ok; c++) { ok = await level(c); log.push(`L${n}:${ok ? "win" : G.sim.kills + "/" + G.sim.total} ${G.run.fired} shells`); if (!ok) G.startLevel(n); } if (!ok || G.save.state.done !== n) break; cleared = n; await run(3, () => G.run && G.run.res); click("collect"); await run(3, () => (n <= 15 ? G.run && G.run.n === n + 1 : G.mode === "home")); if (n > 15 && n < 20) { click("play"); await run(2, () => G.mode === "play"); } }
      fast(false); return { cleared, startedClean, coins: G.save.state.coins, log };
    },
    async pause() {
      await G.lvLoad(1);
      clean(); fast(true); G.startLevel(1); const c0 = G.save.state.coins; await level(0); await run(0.4, () => false); click("gear"); const paused = G.ui.pop === "pause"; await run(3, () => false); const held = !G.run.res; click("close"); await run(3, () => G.run.res); const mid = G.save.reload().coins; click("collect"); click("collect"); await run(3, () => G.run && G.run.n === 2); const s = G.save.reload(); const grants = (s.coins - c0) / G.R.win, rewardPersisted = mid - c0 === G.R.win && s.done === 1; G.home(); await run(0.5, () => false); fast(false); return { grants, rewardPersisted, paused, held };
    },
    async sandbox() {
      await loadTestLevels();
      G.save.setMode("campaign"); const a = G.save.snapshot("campaign"); if (G.mode !== "home") { G.home(); await idle(500); } click("gear"); await idle(300); click("full"); await idle(200); const s = G.save.state, allUnlocked = G.save.mode === "sandbox" && s.done === G.R.levels && ["radar", "heli", "drone"].every((k) => s.boost[k] >= 1); click("close"); await idle(250); click("pin:14"); await idle(700); const lv = G.run && G.run.n === 14; click("boost:radar"); await idle(500); const lens = G.scene.lens.on, r0 = s.boost.radar; press(G.size().W * 0.5, G.size().H * 0.42); await idle(600); click("gear"); await idle(300); click("home"); await idle(300); if (!click("give")) void 0; await idle(700); click("gear"); await idle(300); click("full"); await idle(200); click("close"); await idle(200); const back = G.save.mode === "campaign"; return { allUnlocked: allUnlocked && lv && lens && r0 > 0, campaignUnchanged: back && G.save.snapshot("campaign") === a };
    },
    async dense() { await G.lvLoad(13); clean(); fast(false); G.noTut = true; let mem = {}, at = 0, id = null; const go = () => { G.save.state.seen = { glass: 1, rope: 1 }; G.save.state.tut = { 1: 1, 2: 1, 3: 1, 6: 1, 8: 1 }; G.startLevel(13); mem = {}; id = G.run.id; }; go(); G.hook = () => { if (!G.run || G.run.id !== id) { G.tasks = []; go(); return; } if (over()) { if (!at || G.time > at + 3) at = G.time; else if (G.time > at + 1.3) { at = 0; G.ui.closePop(); go(); } return; } if (G.time < at) return; at = G.time + 0.45; const b = g.BDBot.next(G.sim, mem, 0); if (b) { const t = S.viewTan(b.p); pressTan(t.tx, t.ty); } }; },
    async show(id, stress) {
      await loadTestLevels();
      const ui = G.ui, long = !!stress; G.hook = null; G.tasks = []; clean(); fast(false); g.BDAudio.silent = true; G.opts.state.lang = long ? "tr" : "en"; g.BDText.lang = G.opts.state.lang; if (long) { G.stress = { coins: 9999999999 }; } const s = G.save.state; s.done = 9; s.seen = { glass: 1, rope: 1 }; s.lives = long ? 4 : 5; s.lifeAt = long ? Date.now() + 583000 : 0; G.save.save(); ui.loading(false);
      const lv = (n, tut) => { G.noTut = !tut; if (tut) s.tut = {}; else s.tut = { 1: 1, 2: 1, 3: 1, 6: 1, 8: 1 }; G.startLevel(n); }; const skip = () => { G.tasks = []; G.intro = null; G.hold = false; ui.hard(false); ui.intro(null); G.scene.setView({ fov: 47.9, k: 0, look: null, dist: 0, win: null }); G.bossHud(true); };
      const open = async (a, done) => { for (let i = 0; i < 60 && !done(); i++) { click(a); if (!done()) await idle(100); } }, pop = (k) => () => ui.pop === k; // a busy machine may still be in the entry move: press again until it opens
      if (id === "loading") { ui.progress(0.72); ui.loading(true); } else if (id === "home") G.home(); else if (id === "settings") { G.home(); await idle(350); await open("gear", pop("settings")); } else if (id === "lives") { s.lives = 4; s.lifeAt = Date.now() + 583000; G.home(); await idle(350); await open("lifePlus", pop("lives")); } else if (id === "shop") { G.home(); await idle(350); await open("tab:shop", () => !!ui.shopFrom || document.querySelector("#shop.on")); }
      else if (id === "countdown") { lv(20); await idle(500); G.tasks = []; } else if (id === "tutorial") lv(1, true); else if (id === "hud") lv(long ? 12 : 5); else if (id === "boss-intro") { lv(10); await idle(600); } else if (id === "booster-target") { lv(6); await idle(500); await open("boost:heli", () => G.target || G.boost.busy); await idle(1700); } else if (id === "pause") { lv(4); await idle(450); await open("gear", pop("pause")); } else if (id === "lose-life") { lv(4); await idle(450); { const b = g.BDBot.next(G.sim, {}, 0), t = S.viewTan(b.p); pressTan(t.tx, t.ty); } await idle(700); await open("gear", pop("pause")); await idle(300); await open("home", pop("lose")); }
      else if (id === "revive") { lv(4); await idle(450); G.run.shells = 0; ui.shells(0); G.run.last = -9; await idle(1600); } else if (id === "results") { lv(long ? 10 : 7); if (long) skip(); await idle(400); for (const e of G.sim.enemies) { G.sim.attacked = true; G.sim.kill(e, "fall", { x: 0, y: 1, z: 0 }); } await idle(2900); } else if (id === "new-element") { s.seen = {}; lv(long ? 16 : 11); } else if (id === "level-guide") { lv(11); await idle(450); await open("bulb", pop("guide")); } else if (id === "booster-refill") { s.boost.heli = 0; lv(8); await idle(450); await open("boost:heli", pop("refill")); } else throw new Error("Unknown screen " + id);
      await document.fonts.ready; await idle(1000);
    }
  };
  // Start any level directly, optionally with few shells: ?sonarQA=1&level=10&shells=3 or sonarQA.start(10, { shells: 3 }). Test only; real rules from there on.
  async function begin(n, o) { clean(); fast(false); G.noTut = true; const s = G.save.state; s.done = n - 1; s.seen = {}; for (const k of G.ELS) s.seen[k] = 1; if (!g.BD_LEVELS.levels[n - 1]) await G.lvLoad(n); s.tut = { 1: 1, 2: 1, 3: 1, 6: 1, 8: 1 }; G.save.save(); G.ui.loading(false); G.startLevel(n); if (o && o.shells > 0) { G.run.shells = o.shells; G.ui.shells(o.shells); } await idle(400); return { level: n, shells: G.run.shells }; }
  // Winnability probe for levels 21-600 (no recorded taps there): the scripted player tries up to `tries` styles on a clean start of level n.
  async function solve(n, tries) { clean(); fast(true); G.noTut = true; const s = G.save.state; s.done = n - 1; s.seen = {}; for (const k of G.ELS) s.seen[k] = 1; s.tut = { 1: 1, 2: 1, 3: 1, 6: 1, 8: 1 }; if (!g.BD_LEVELS.levels[n - 1]) await G.lvLoad(n); const log = [];
    for (let c = 1; c <= (tries || 3); c++) { G.startLevel(n); let ok = await level(c), rv = ""; if (!ok && G.ui.pop === "revive" && G.run.offer && G.run.offer.price === 0) { click("revive"); await run(1, () => G.run.state === "play"); rv = " +rev"; ok = await level(c); } log.push((ok ? `win ${G.run.fired}` : `${G.sim.kills}/${G.sim.total}${G.sim.failWhy ? " " + G.sim.failWhy : ""}`) + rv); if (ok) break; } G.noTut = false; G.home(); fast(false); return { n, won: /^win/.test(log[log.length - 1]), log }; }
  function install() { g.SonarCore.installQA(impl); g.sonarQA.start = begin; g.sonarQA.solve = solve; const q = new URLSearchParams(location.search), n = +q.get("level"); if (n >= 1 && n <= G.R.levels) begin(n, { shells: +q.get("shells") }); }
  G.qaPress = press; start();
})(window);
