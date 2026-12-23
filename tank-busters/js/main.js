/* App controller: boot, home scene, battle lifecycle, reward queue, input routing and the sonarQA contract.
   QA drives the exact same Battle input API (aimStart/aimMove/aimEnd/setMove), Meta save and UI flows on fixed ticks. */
(function (global) {
  "use strict";
  const D = global.TB_DATA, M = global.Meta, UI = global.UI, SFX = global.SFX, T = global.THREE;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const DT = 1 / 60;

  const App = { world: null, battle: null, homeTank: null, clock: null, paused: false, auto: null, dense: false, qa: false, homeT: 0 };
  let lastRender = performance.now();

  // ------------------------------------------------------------------ boot
  function boot() {
    const stage = document.getElementById("stage");
    UI.build(stage);
    UI.bootProgress(0.3);
    App.qa = new URLSearchParams(location.search).get("sonarQA") === "1";
    setTimeout(() => {
      App.world = new global.World(document.getElementById("gl"));
      UI.bootProgress(0.7);
      try { if (localStorage.getItem("tb.mode" + (App.qa ? ".qa" : "")) === "sandbox") M.setMode("sandbox"); } catch (e) {}
      if (M.s.activeBattle) { M.s.activeBattle = null; M.commit(); } // app closed mid-battle: battle abandoned, no reward (A)
      App.enterHome({ instant: true });
      App.clock = global.SonarCore.createClock({ dt: DT, onStep, onRender });
      App.clock.start();
      global.addEventListener("resize", () => { UI.resize(); App.world.resize(); const p = UI.preview(); if (p && p.r) p.r.resize(); });
      installQA();
      UI.bootProgress(1);
      setTimeout(() => {
        UI.bootDone();
        if (M.s.pending) UI.showResults(M.s.pending, { resumed: true }); // reload during results: rewards already granted once, just re-show
        else if (M.nextQueued()) App.runQueue();
      }, 250);
    }, 30);
  }

  // ------------------------------------------------------------------ simulation + render
  function onStep(dt) {
    const b = App.battle;
    if (b) {
      if (App.auto) autoStep(dt);
      b.step(dt);
      if (!b.introDone && b.introAt != null && b.time >= b.introAt) b.introDone = true;
      handleEvents(b);
      if (App.dense && b.ended && b.time > b.resultAt + 1.5) { App.startBattle({ qaNoGrant: true, mission: 10, weather: "rain" }); App.auto = { wait: 0.4, sloppy: true }; }
    } else homeStep(dt);
    App.world.update(dt);
  }
  function onRender() {
    const now = performance.now(), rdt = Math.min(0.05, (now - lastRender) / 1000); lastRender = now;
    if (UI.worldVisible) { App.world.render(); App.world.adapt(rdt * 1000); }
    const b = App.battle;
    UI.hudFrame(b, App.world);
    UI.renderPreview(rdt);
    const eng = b && !App.paused ? Math.max(Math.abs(b.player.speed || 0), b.phase === "enemyAim" ? Math.abs(b.enemy.speed || 0) : 0) : 0;
    SFX.setEngine(eng > 0.15 && !App.qaSilent);
    if (eng > 0.15) SFX.setEngineLoad(eng / D.combat.driveSpeed);
  }

  // ------------------------------------------------------------------ home (live island scene behind the menu)
  App.enterHome = function (opts) {
    opts = opts || {};
    const W = App.world;
    if (App.battle) { App.battle.dispose(); App.battle = null; }
    App.auto = null; App.paused = false; App.dense = false;
    if (App.clock) App.clock.setPaused(false);
    if (App.homeTank) { W.removeTank(App.homeTank); App.homeTank = null; }
    const m = M.missionDef(M.s.mission);
    const map = W.buildMap(m.map, m.n);
    W.setWeather("clear");
    const tank = global.Voxel.makeTank(M.tankDef(M.s.equipped).voxel);
    W.addTank(tank);
    const p = map.playerPos.clone();
    const heading = Math.atan2(map.enemyPos.x - p.x, map.enemyPos.z - p.z);
    tank.root.position.copy(p); tank.root.rotation.y = heading;
    App.homeTank = tank;
    App.homePose = { p, f: new T.Vector3(Math.sin(heading), 0, Math.cos(heading)), heading };
    homeCam(true);
    UI.showHome(opts);
  };
  function homeCam(cut) {
    const h = App.homePose; if (!h) return;
    const side = new T.Vector3(-h.f.z, 0, h.f.x);
    // capture cmxz7b3rhd44561: same wide portrait camera as the aim view, tank centred and slightly closer
    const sway = Math.sin(App.homeT * 0.25) * 0.12;
    const pos = h.p.clone().addScaledVector(h.f, -7.2).addScaledVector(side, sway).add(new T.Vector3(0, 3.9, 0));
    const look = h.p.clone().addScaledVector(h.f, 30).add(new T.Vector3(0, 3.9 - 37.2 * Math.tan(9 * Math.PI / 180), 0));
    App.world.setCam(pos, look, 2.5, cut);
  }
  function homeStep(dt) {
    App.homeT += dt;
    const tk = App.homeTank;
    if (tk) { tk.body.position.y = Math.sin(App.homeT * 38) * 0.006; tk.turretPivot.rotation.y = Math.sin(App.homeT * 0.45) * 0.22; tk.barrelPivot.rotation.x = -0.08 - Math.sin(App.homeT * 0.3) * 0.05; }
    homeCam(false);
  }
  App.onTab = function () {};

  // ------------------------------------------------------------------ battle lifecycle
  App.startBattle = function (o) {
    o = o || {};
    const W = App.world, s = M.s;
    if (App.battle && !o.instant && !App.dense) return null;
    const real = !o.qaNoGrant;
    if (!o.instant) UI.hideHome(83);
    SFX.play("click");
    const ab = real ? M.beginBattle() : null;
    const n = o.mission || (ab ? ab.mission : s.mission);
    const def = M.missionDef(n);
    const mission = Object.assign({}, def);
    const rng = global.WorldUtil.rng(1000 + s.battleSeq * 7 + n);
    const enemyName = mission.n === 1 ? UI.t("target") : mission.n === 2 ? "WeldMaster" : rng.pick(D.opponentNames);
    const avatar = rng.int(0, 29);
    const weather = o.weather || (n === 7 || n === 9 ? "rain" : "clear");
    const eq = M.tankDef(s.equipped), st = M.tankStats(s.equipped);
    const oldPos = W.cam.pos.clone(), oldLook = W.cam.look.clone();
    if (App.battle) App.battle.dispose();
    if (App.homeTank) { W.removeTank(App.homeTank); App.homeTank = null; }
    const b = new global.Battle(W, {
      mission, seed: 77 + s.battleSeq * 13 + n, weather,
      player: { kind: eq.voxel, hp: st.armor, fuel: st.fuel, shotDmg: M.shotDamage() },
      enemy: { name: enemyName, kind: "panzer", avatar: mission.n === 1 ? 0 : avatar },
      moveTutDone: s.flags.moveTutDone, noFire: !!o.noFire,
    });
    b.o.enemy.avatar = mission.n === 1 ? 0 : avatar;
    b.real = real; b.missionNo = n; b.introDone = false; b.introAt = null;
    App.battle = b;
    if (!o.cut) { W.cam.pos.copy(oldPos); W.cam.look.copy(oldLook); W.cam.k = 3; } // camera dollies from home framing
    App.paused = false; App.clock.setPaused(false);
    UI.showHud(b);
    return b;
  };
  function handleEvents(b) {
    const W = App.world;
    for (const ev of b.events) {
      const d = ev.data;
      switch (ev.type) {
        case "aimStart": SFX.play("aim"); break;
        case "fire":
          SFX.play("cannon"); SFX.cue("whistle", 1.4); W.shake = Math.max(W.shake, d.team === "player" ? 0.45 : 0.25);
          if (d.team === "player") UI.haptic(15);
          break;
        case "hit":
          SFX.play("explosion"); W.shake = Math.max(W.shake, 1); UI.haptic(40);
          if (!App.qaSilent) UI.hitFx(b, W, ev);
          App.clock.freeze(0.07); // hitstop
          break;
        case "miss": SFX.play("explosion", { volume: 0.55 }); SFX.cue("debris"); W.shake = Math.max(W.shake, 0.55); break;
        case "splash": SFX.play("water"); break;
        case "knock": if (d.team === "player") { W.shake = Math.max(W.shake, 0.5 + d.mag * 0.12); UI.haptic(25); } break;
        case "bump": if (d.team === "player") { SFX.play("metal", { volume: 0.35 }); W.shake = Math.max(W.shake, 0.3); } break;
        case "detonate": SFX.play("explosion", { volume: d.chain ? 0.8 : 1, pitch: 0.9 + Math.random() * 0.25 }); SFX.cue("debris"); W.shake = Math.max(W.shake, 0.9); break;
        case "toast": if (!App.qaSilent) UI.toast(d.kind); break;
        case "turn":
          if (d.team === "player") { if (!App.qaSilent) UI.banner(UI.t("yourturn")); SFX.play("turn"); b.introDone = false; b.introAt = b.time + 0.85; }
          break;
        case "outcome":
          // reward is granted atomically the moment the duel is decided (claimOnce key battle:<id>)
          if (b.real) M.grantBattle(d.won, { shots: b.shots, hits: b.hits });
          if (!d.won) SFX.cue("thud");
          break;
        case "boom": SFX.play("explosion"); SFX.cue("debris"); W.shake = Math.max(W.shake, 1.3); break;
        case "turretPop": SFX.cue("debris"); break;
        case "drown": SFX.play("water"); break;
        case "results":
          if (b.real && !App.qaHold) { SFX.setEngine(false); UI.showResults(M.s.pending || fakePending(b), {}); }
          else if (!b.real && !App.dense && !App.qaHold) { App.enterHome(); }
          break;
      }
    }
    b.events.length = 0;
  }
  function fakePending(b) {
    const won = b.outcome && b.outcome.won;
    return { won, mission: b.missionNo, xpGain: won ? D.xpWin : D.xpLoss, coins: D.battleCoins(M.level(), won), levelBefore: M.level(), xpBefore: M.s.xpTotal, xpAfter: M.s.xpTotal, x2: true };
  }
  App.afterResults = async function (opts) {
    App.enterHome({ instant: true });
    await App.runQueue(opts || {});
  };
  App.runQueue = async function (opts) {
    opts = opts || {};
    const item = M.nextQueued();
    if (!item) { UI.screen = "tabs"; UI.refresh(); return; }
    const o2 = Object.assign({}, opts, { fromQueue: true });
    if (item.type === "levelup") { UI.showLevelUp(item, o2); if (opts.auto) await UI._levelup.claim(false); }
    else if (item.type === "chest") { UI.showChest(item, o2); if (opts.auto) await UI._chest.finish(); }
    else if (item.type === "adfree") { UI.openAdFree(o2); if (opts.auto) await UI._adfree.close(); }
    else { M.popQueue(); await App.runQueue(opts); }
  };

  // ------------------------------------------------------------------ input (touch → same Battle API as QA)
  const ready = () => App.battle && App.battle.introDone && !App.paused;
  App.aimStart = (x, y) => { if (ready()) App.battle.aimStart(x, y); };
  App.aimMove = (x, y) => { if (App.battle && !App.paused) App.battle.aimMove(x, y); };
  App.aimEnd = (cancel) => { if (!App.battle) return; if (cancel) App.battle.aimCancel(); else App.battle.aimEnd(); };
  // D5: the battle itself decides when the buttons drive (player turn + dodge window while the enemy shell is in the air)
  App.setMove = (dir) => { if (App.battle && (!App.paused || !dir)) App.battle.setMove(dir); };
  App.pause = function () {
    if (!App.battle || App.paused) return;
    App.paused = true; App.clock.setPaused(true); App.battle.setMove(0); App.battle.aimCancel();
    UI.openPause(() => App.resume(), () => App.quit());
  };
  App.resume = function () { App.paused = false; App.clock.setPaused(false); };
  App.quit = function () {
    const b = App.battle;
    if (b && b.real && !b.outcome) { M.s.activeBattle = null; M.commit(); } // forfeit without rewards (authored: reference has no pause)
    if (b && b.real && b.outcome && M.s.pending) { App.paused = false; App.clock.setPaused(false); UI.showResults(M.s.pending, {}); return; }
    App.enterHome();
  };
  App.setSandbox = function (on) {
    if (App.battle) { App.battle.dispose(); App.battle = null; }
    UI.clearOverlays();
    M.setMode(on ? "sandbox" : "campaign");
    try { localStorage.setItem("tb.mode" + (App.qa ? ".qa" : ""), on ? "sandbox" : "campaign"); } catch (e) {}
    App.enterHome({ instant: true });
    UI.msg(on ? UI.t("sandboxOn") : UI.t("campaign"));
  };

  // ------------------------------------------------------------------ autopilot (QA + dense): real drag gestures through Battle input
  function autoStep(dt) {
    const b = App.battle, a = App.auto;
    if (!b || !b.introDone || b.phase !== "aim" || b.outcome || App.paused) return;
    a.wait = (a.wait || 0) - dt;
    if (a.wait > 0) return;
    const P = b.player, E = b.enemy;
    if (a.move && !a.g) { // drive a little (fuel test / noFire wave)
      b.setMove(a.move.dir); a.move.t -= dt; if (a.move.t <= 0) { b.setMove(0); a.move = null; } return;
    }
    if (!a.g) {
      const err = a.sloppy ? (Math.random() - 0.5) * 3 : 0;
      const tgt = new T.Vector3(E.pos.x + err * 0.5, E.y + (a.sloppy ? 0.6 + Math.random() : 1.25), E.pos.z + err);
      const sol = b.solve(P, tgt);
      a.g = { step: 0, y0: 520, dy: (P.pitch - sol.pitch) * global.BattleConst.PX_PER_DEG_PITCH };
    }
    const g = a.g;
    if (g.step === 0) b.aimStart(180, g.y0);
    else if (g.step === 1) b.aimMove(180, g.y0 + (g.dy >= 0 ? 12 : -12));
    else if (g.step === 2) b.aimMove(180, g.y0 + g.dy);
    else if (g.step === 3) { b.aimEnd(); a.g = null; a.wait = a.sloppy ? 0.3 : 0.15; a.shots = (a.shots || 0) + 1; return; }
    g.step++;
  }

  // ------------------------------------------------------------------ sonarQA
  function resetCampaign() {
    if (App.battle) { App.battle.dispose(); App.battle = null; }
    UI.clearOverlays();
    M.setMode("campaign");
    M.save.reset("campaign");
    M.refreshDay();
    try { localStorage.setItem("tb.mode.qa", "campaign"); } catch (e) {}
  }
  function ff(seconds, stop) { return App.clock.fastForward(seconds, stop); }
  async function settle(ms) { await wait(ms || 50); }
  async function finishResultsInstant() {
    const p = M.s.pending;
    if (!p) return;
    UI.showResults(p, { instant: true, auto: true });
    await UI._results.finish();
  }
  async function playMission(maxSec) {
    const b = App.startBattle({ instant: true });
    App.auto = { wait: 0.2 };
    App.qaHold = true;
    ff(maxSec || 300, () => b.ended);
    App.qaHold = false;
    const won = !!(b.outcome && b.outcome.won), ended = b.ended;
    if (!b.outcome) { App.quit(); return { won: false, ended: false, b }; }
    await finishResultsInstant();
    return { won, ended, b };
  }
  function spendLikeAPlayer() {
    const s = M.s;
    let guard = 0;
    while (M.canUpgradeTank(s.equipped) && guard++ < 30) M.upgradeTank(s.equipped);
    if (M.canUpgradeAmmo()) { M.upgradeAmmo(); M.finishNow(); }
  }
  function overlapsNow(b) {
    const out = [];
    const tanks = [b.player, b.enemy];
    if (Math.hypot(b.player.pos.x - b.enemy.pos.x, b.player.pos.z - b.enemy.pos.z) < 3.2) out.push("tank/tank");
    for (const s of tanks) for (const p of App.world.props) {
      const h = p.userData.half; if (!h || p.userData.deck || p.userData.kind === "rock") continue;
      if (Math.abs(p.position.x - s.pos.x) < h[0] + 1.1 && Math.abs(p.position.z - s.pos.z) < h[2] + 1.5 && s.y < p.position.y + h[1] * 2) out.push(`${s.team}/${p.userData.kind}@${p.position.x.toFixed(1)},${p.position.z.toFixed(1)}`);
    }
    // static prop-vs-prop contacts are the rip scene composition (crate clusters, barrels by palms) — only moving actors are tested
    // tanks must rest on terrain, never sunk inside a voxel column
    for (const s of tanks) { const g = App.world.groundAt(s.pos.x, s.pos.z, s.y); if (s.y < g - 0.3 && s.y > 0) out.push(`${s.team}/terrain@${s.pos.x.toFixed(1)},${s.pos.z.toFixed(1)}`); }
    return out;
  }

  function installQA() {
    global.SonarCore.installQA({
      async afk() {
        App.qaSilent = true; SFX.setQuiet(true);
        resetCampaign(); App.enterHome({ instant: true });
        const b = App.startBattle({ instant: true });
        App.auto = null; App.qaHold = true;
        const el = ff(120, () => !!b.outcome);
        App.qaHold = false;
        const won = !!(b.outcome && b.outcome.won);
        if (!b.outcome) App.quit(); else await finishResultsInstant();
        App.qaSilent = false; SFX.setQuiet(false);
        return { won, elapsedMs: Math.round(el * 1000) };
      },
      async noFire() {
        App.qaSilent = true; SFX.setQuiet(true);
        let overlaps = 0, first = "", levels = 0;
        for (let n = 1; n <= D.missionCount; n++) {
          const b = App.startBattle({ instant: true, qaNoGrant: true, mission: n, noFire: true });
          App.auto = { wait: 0.2 };
          App.qaHold = true;
          for (let k = 0; k < 16; k++) {
            if (k % 4 === 1) App.auto.move = { dir: 1, t: 0.8 };
            if (k % 4 === 3) App.auto.move = { dir: -1, t: 0.8 };
            ff(1);
            const o = overlapsNow(b);
            if (o.length) { overlaps += o.length; if (!first) first = `m${n}:${o[0]}`; }
            if (!b.player.alive) { overlaps++; if (!first) first = `m${n}:early-death`; break; }
          }
          App.qaHold = false;
          levels++;
        }
        App.enterHome({ instant: true });
        App.qaSilent = false; SFX.setQuiet(false);
        return { levels, overlaps, first };
      },
      async campaign() {
        App.qaSilent = true; SFX.setQuiet(true);
        resetCampaign(); App.enterHome({ instant: true });
        const s0 = M.s;
        const startedClean = s0.mission === 1 && s0.xpTotal === 0 && s0.coins === 0 && s0.stats.battles === 0;
        let cleared = 0, attempts = 0, losses = 0;
        while (M.s.mission <= D.missionCount && attempts < 40) {
          attempts++;
          const before = M.s.mission;
          const r = await playMission(300);
          if (M.s.mission > before) cleared++; else losses++;
          spendLikeAPlayer();
        }
        App.enterHome({ instant: true });
        App.qaSilent = false; SFX.setQuiet(false);
        return { cleared, startedClean, attempts, losses, level: M.level(), coins: M.s.coins, tankUps: M.s.tanks[M.s.equipped].ups, apLevel: M.s.ammo.ap.level };
      },
      async pause() {
        App.qaSilent = true; SFX.setQuiet(true);
        resetCampaign(); App.enterHome({ instant: true });
        const xp0 = M.s.xpTotal, c0 = M.s.coins;
        const b = App.startBattle({ instant: true });
        App.auto = { wait: 0.2 }; App.qaHold = true;
        ff(200, () => !!b.outcome); // victory decided -> grant fired inside the same step
        const id = (M.s.pending && M.s.pending.id) || "";
        App.pause(); UI.clearOverlays(); // pause during the victory kill-cam
        App.resume();
        ff(6, () => b.ended);
        App.qaHold = false;
        // second grant attempt (e.g. duplicate outcome after resume) must be a no-op
        M.grantBattle(true, { shots: 0, hits: 0 });
        // reload from storage as a fresh page would
        M.save.reload();
        const s = M.s;
        const grants = Math.round((s.xpTotal - xp0) / D.xpWin);
        const rewardPersisted = !!(s.__claimed && s.__claimed["battle:" + id]) && s.coins - c0 === D.battleCoins(1, true) && s.xpTotal - xp0 === D.xpWin;
        await finishResultsInstant();
        App.enterHome({ instant: true });
        App.qaSilent = false; SFX.setQuiet(false);
        return { grants, rewardPersisted };
      },
      async sandbox() {
        App.qaSilent = true; SFX.setQuiet(true);
        if (M.mode !== "campaign") App.setSandbox(false);
        M.save.save();
        const snap = M.save.snapshot("campaign");
        App.setSandbox(true);
        const s = M.s;
        const allUnlocked = D.tanks.filter((t) => !t.locked).every((t) => s.tanks[t.id].owned) && s.ammo.ap.level === D.apMaxLevel && !!s.sandbox;
        M.equip("panzer"); const up = M.upgradeTank("panzer");
        App.enterHome({ instant: true });
        const kindOk = App.homeTank && App.homeTank.kind === "panzer";
        s.mission = D.missionCount; M.commit();
        const b = App.startBattle({ instant: true, qaNoGrant: true, mission: D.missionCount });
        App.auto = { wait: 0.2 }; App.qaHold = true; ff(20, () => !!b.outcome); App.qaHold = false;
        App.setSandbox(false);
        const campaignUnchanged = M.save.snapshot("campaign") === snap;
        App.qaSilent = false; SFX.setQuiet(false);
        return { allUnlocked: allUnlocked && up && kindOk, campaignUnchanged };
      },
      async dense() {
        UI.clearOverlays(); UI.setStress(false);
        App.dense = false;
        App.enterHome({ instant: true });
        App.startBattle({ instant: true, qaNoGrant: true, mission: 10, weather: "rain" });
        App.dense = true;
        App.auto = { wait: 0.3, sloppy: true };
        return { running: true };
      },
      async show(id, stress) {
        UI.setStress(!!stress);
        UI.clearOverlays();
        App.qaSilent = false;
        const s = M.s;
        const home = () => { if (App.battle || UI.screen !== "tabs") App.enterHome({ instant: true }); else App.enterHome({ instant: true }); };
        const battle = (sec) => { App.enterHome({ instant: true }); const b = App.startBattle({ instant: true, qaNoGrant: true, cut: true }); ff(sec); return b; };
        switch (id) {
          case "home": home(); break;
          case "hangar": case "ammo": case "shop": home(); UI.goTab(id, { instant: true }); break;
          case "countdown": UI.holdBanner = true; battle(0.92); UI.holdBanner = false; break;
          case "hud": battle(2.2); break;
          case "pause": battle(2.2); App.pause(); break;
          case "results": home(); UI.showResults({ won: true, mission: s.mission, xpGain: D.xpWin, coins: D.battleCoins(M.level(), true), levelBefore: M.level(), xpBefore: s.xpTotal, xpAfter: s.xpTotal + D.xpWin, x2: false }, { preview: true }); break;
          case "levelup": home(); UI.showLevelUp({ type: "levelup", level: Math.max(2, M.level() + 1) }, { preview: true }); break;
          case "chest_reveal": home(); UI.showChest({ type: "chest", slot: 0, chest: "bronze", day: "preview" }, { preview: true }); break;
          case "daily_wins": home(); UI.openDaily(); break;
          case "settings": home(); UI.openSettings(); break;
          case "profile": home(); UI.openProfile(); break;
          case "adfree_offer": home(); UI.openAdFree({ preview: true }); break;
          default: home();
        }
        UI.refresh();
        try { await document.fonts.ready; } catch (e) {}
        await settle(id === "chest_reveal" ? 2400 : id === "results" ? 2300 : id === "countdown" ? 120 : 700);
        UI.fit(document.getElementById("ui"));
        return { screen: id, stress: !!stress };
      },
    });
  }

  global.App = App;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})(window);
