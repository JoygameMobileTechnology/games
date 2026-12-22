// window.sonarQA: drives the real game through the same touch path, on the game's own clock run fast.
(function (W) {
  'use strict';
  const A = W.App, Sv = W.Save, K = W.Kit; const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => { const f = q.shift(); if (f) f(); }; let turns = 0; const tick = () => new Promise(r => { if (++turns % 12 === 0) setTimeout(r, 0); else { q.push(r); ch.port2.postMessage(0); } });
  // run the real clock forward until a condition holds; loads and promises get their turn in between
  async function until(fn, max = 60) { let t = 0; while (t < max) { if (fn && fn() && !A.loading) return true; if (A.loading) { A.clock.fastForward(1 / 60); await new Promise(r => setTimeout(r, 2)); continue; } t += A.clock.fastForward(Math.min(1, Math.max(1 / 60, max - t)), () => !!(fn && fn())); await tick(); } return !!(fn && fn()); }
  const wait = s => until(null, s), idle = () => !A.locked();
  const P = () => W.Play, B = () => W.Play.board;
  async function tap(el) { await until(idle, 5); if (!el) throw new Error('nothing to tap'); A.tapEl(el); await wait(0.05); }
  async function fresh() { W.Popups.closeAll(); while (A.pages.length) { A.pages.pop().box.remove(); } A.cover(false); if (Sv.mode !== 'campaign') W.Pages.setMode('campaign'); Sv.store.reset(); Sv.write(); A.lang = 'en'; const s = Sv.st; return s.level === 1 && s.coins === 200 && s.hexes === 0 && s.crowns === 0 && Sv.done() === 0; }
  // drag one tray stack onto one cell with the finger
  async function drag(slot, cell) { const a = B().slotPx(slot, 0.35), b = B().dropPx(cell); A.down(a.x, a.y); A.clock.fastForward(0.05); for (let i = 1; i <= 4; i++) { A.move(a.x + (b.x - a.x) * i / 4, a.y + (b.y - a.y) * i / 4); A.clock.fastForward(0.034); } A.up(b.x, b.y); await tick(); }
  // whatever card stands between the player and the board
  async function clearCards() { const p = A.popups[A.popups.length - 1]; if (!p) return false; const el = p.name === 'ObstacleInfoPopup' ? p.ok : p.name === 'BoosterTutorialPopup' ? p.q('ClaimButton') : null; if (!el) return false; await tap(el); await wait(0.3); return true; }
  async function untilPlay(max = 40) { for (let i = 0; i < max * 2; i++) { if (P().state === 'won' || P().state === 'lost') return; if (P().settled && !A.popups.length && B().trayReady() && !A.locked()) return; if (!await clearCards()) await wait(0.25); } }
  // finish the current level; returns won / lost
  async function playLevel(opt = {}) {
    for (let k = 0; k < 900; k++) {
      await until(() => P().state === 'won' || P().state === 'lost' || (P().settled && B().trayReady() && !A.popups.length && !A.locked()), 12); if (P().state === 'intro' || A.popups.length) await untilPlay(); if (P().state === 'won' || P().state === 'lost') return P().state;
      const f = P().hint && P().hint.force ? P().hint : null, m = f || W.Bot.best(P().sim, opt.width || 5); if (!m) { await wait(0.5); continue; } if (!P().settled) continue; const n = P().sim.moves; await drag(m.slot, m.cell); if (P().sim && P().sim.moves === n) await wait(0.6); if (opt.moves && --opt.moves <= 0) return 'stopped'; if (opt.onmove) opt.onmove(k);
    } return 'stuck';
  }
  const lap = () => { A.clock.stop(); return () => A.clock.start(); };
  async function openLevel(o) { await A.enter(W.Play, o); await untilPlay(); }

  const impl = {
    // nobody touches the screen: the tray waits, the level cannot be won
    async afk() { const go = lap(); try { await fresh(); await A.enter(W.Play, {}); const t0 = A.now; await until(() => P().state === 'won' || P().state === 'lost', 180); return { won: P().state === 'won', elapsedMs: Math.round((A.now - t0) * 1000), state: P().state }; } finally { go(); } },
    // no moves at all: opens every level and looks for boards, stacks or obstacles that overlap
    async noFire() {
      const go = lap(); let overlaps = 0, first = ''; try {
        await fresh(); for (let n = 1; n <= Sv.LAST; n++) {
          await A.enter(W.Play, { n, card: false }); A.clock.fastForward(1.2); const s = P().sim, cs = B().cells(), pos = cs.map((c, i) => B().cellPx(i, 0)), bad = m => { overlaps++; if (!first) first = `level ${n}: ${m}`; };
          for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) if (Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) < A.unit() * 0.55) bad(`cells ${i} and ${j}`);
          s.cells.forEach((c, i) => { if (c.s.length && (c.ob || c.well) && !(c.well || (c.ob && ['ice', 'lock', 'coin'].includes(c.ob.type)))) bad(`stack on ${c.ob.type} at ${i}`); }); const low = Math.max(...pos.map(p => p.y)), tray = B().slotPx(1, 0.5).y; if (low > tray) bad('board over tray'); pos.forEach((p, i) => { if (p.x < 0 || p.x > A.w) bad(`cell ${i} off screen`); });
        } return { levels: Sv.LAST, overlaps, first };
      } finally { await fresh(); go(); }
    },
    // from zero: win, collect, build, next level; `to` limits the number of levels (default: all 100)
    async campaign(to = Sv.LAST) {
      const go = lap(), log = impl.log = []; try {
        const startedClean = await fresh(); let cleared = 0; await A.enter(W.Play, {}); await untilPlay();
        while (cleared < to) {
          const n = Sv.st.level, t = A.now; let r = await playLevel(), tries = 1;
          while (r !== 'won' && tries < 25) { tries++; if (r !== 'lost') { log.push(`level ${n}: ${r}`); return { cleared, startedClean, stuck: n }; } await lostToRetry(); r = await playLevel(); }
          if (r !== 'won') return { cleared, startedClean, stuck: n }; log.push([n, tries, Math.round(A.now - t)]); const pre = Sv.st.level; cleared++; if (pre !== Math.min(n + 1, Sv.LAST)) return { cleared, startedClean, stuck: 'reward ' + n };
          await until(() => P().next, 12); if (cleared >= to) break; await tap(P().next); await until(() => A.scene === W.Home && !A.locked(), 12); await wait(1.6); await homeRound(); await tap(W.Home.ui.q('btn_play')); await until(() => A.scene === W.Play, 5); await untilPlay();
        } return { cleared, startedClean };
      } finally { go(); }
    },
    // win level 1, open the gear during the win, reload the save in the middle, try to win it again
    async pause() {
      const go = lap(); try {
        await fresh(); await A.enter(W.Play, {}); await untilPlay(); const c0 = Sv.st.coins, x0 = Sv.st.crowns, h0 = Sv.st.hexes; await playLevel(); const once = [Sv.st.coins - c0, Sv.st.crowns - x0, Sv.st.hexes - h0]; A.clock.setPaused && A.clock.setPaused(true); await tick(); A.clock.setPaused && A.clock.setPaused(false); P().openGear(); await wait(0.3); P().closeGear(); Sv.store.reload(); await wait(1); Sv.win(1); Sv.store.reload(); await until(() => P().next, 12); if (P().next) await tap(P().next); await until(() => A.scene === W.Home && !A.locked(), 12); Sv.store.reload(); const s = Sv.st, paid = s.coins - c0;
        return { grants: paid / once[0], rewardPersisted: paid === 5 && s.crowns - x0 === 1 && s.hexes - h0 === once[2] && s.level === 2, coins: s.coins, hexes: s.hexes };
      } finally { go(); }
    },
    async sandbox() {
      const go = lap(); try {
        await fresh(); await A.enter(W.Home, {}); await wait(0.6); W.Popups.closeAll(); await A.enter(W.Home, {}); const before = JSON.stringify(Sv.store.snapshot ? Sv.st : Sv.st); W.Pages.setMode('sandbox'); await W.Home.showArea(true); await A.enter(W.Home, {}); const s = Sv.st, all = s.level === Sv.LAST && s.built.every(a => a.every(b => b === 3)) && s.wand > 0 && s.refresh > 0 && Sv.canPlay();
        const list = W.Pages.levels(); await wait(0.5); const count = list.box.querySelectorAll('[data-level]').length; await tap(list.box.querySelector('[data-level="3"]')); await until(() => A.scene === W.Play, 5); await untilPlay(); await playLevel({ moves: 4 }); const w = s.wand; await until(() => P().settled || P().state !== 'play', 10); if (P().settled) { await tap(P().hud.q('BoosterMagicWand')); await wait(0.4); const i = P().sim.cells.findIndex((c, j) => P().sim.canWand(j)), p = B().spotPx(i); A.down(p.x, p.y); A.up(p.x, p.y); await wait(1.5); } const used = Sv.st.wand === w - 1;
        W.Pages.setMode('campaign'); await A.enter(W.Home, {}); await wait(0.3); const after = JSON.stringify(Sv.st); impl.log = [all, count, used, before, after]; return { allUnlocked: all && count === Sv.LAST && used, campaignUnchanged: before === after };
      } finally { go(); }
    },
    // the fullest real board: wells, crates and rockets, played by the bot in real time without end
    async dense() { W.Pages.setMode('sandbox'); const token = impl.token = {}; let n = 72; const loop = async () => { while (impl.token === token) { if (A.scene !== W.Play || P().state === 'won' || P().state === 'lost') { await A.enter(W.Play, { n, card: false }); } if (P().settled && B().trayReady() && !A.popups.length) { const m = W.Bot.best(P().sim, 2); if (m) { const a = B().slotPx(m.slot, 0.35), b = B().dropPx(m.cell); A.down(a.x, a.y); for (let i = 1; i <= 8; i++) { await new Promise(requestAnimationFrame); if (impl.token !== token) return; A.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); } A.up(b.x, b.y); } } await new Promise(r => setTimeout(r, 60)); } }; await A.enter(W.Play, { n, card: false }); await new Promise(r => setTimeout(r, 1500)); loop(); },
    async show(id, stress) {
      impl.token = null; const go = lap(); try {
        if (id === 'loading') { await fresh(); await A.enter(W.Home, {}); if (stress) A.lang = 'tr'; W.Main.loading(); await document.fonts.ready; await wait(0.2); return; }
        W.Main.unload(0); await fresh(); const s = Sv.st; Object.assign(s, { level: 2, coins: 205, crowns: 1, hexes: 30, name: 'Player117507' }); s.seen = { drag: 3, build: 1, buildDone: 1, profile: 1, profileTut: 1 }; s.built[0][0] = 1; if (stress) { A.lang = 'tr'; Object.assign(s, { coins: 9999999999, hexes: 9999999999, crowns: 9999999999, wand: 9999, refresh: 9999, level: 100, name: 'Şöğüçİığ ĞÜŞİÖÇı' }); s.seen = Object.assign(s.seen, { wand: 1, refresh: 1 }); }
        await document.fonts.ready; const home = async () => { await A.enter(W.Home, {}); await wait(0.5); }, level = async (o = {}) => { s.level = o.lv || s.level; await A.enter(W.Play, Object.assign({ card: false, seed: 7 }, o)); await wait(1.4); while (await clearCards()) await wait(0.4); };
        switch (id) {
          case 'home': await home(); break;
          case 'hud': if (stress) await level({ n: 60 }); else { s.level = 1; s.coins = 200; s.seen = {}; await level({ n: 1 }); } break;
          case 'pause': await level({ n: stress ? 60 : 2 }); await wait(0.6); P().openGear(); break;
          case 'countdown': await A.enter(W.Play, { n: stress ? 60 : 2 }); await wait(1.3); await tick(); return;
          case 'results': s.level = 1; s.coins = 200; s.seen = stress ? s.seen : {}; if (stress) { const w = Sv.winPay; Sv.winPay = () => ({ coins: 999999, crowns: 1, hexes: 9999999999 }); impl.undo = () => { Sv.winPay = w; }; } await A.enter(W.Play, { n: 1 }); await untilPlay(); await playLevel(); await until(() => P().next, 8); if (impl.undo) { impl.undo(); impl.undo = null; } break;
          case 'fail': await level({ n: 2 }); P().lose(); await wait(0.6); break;
          case 'unlock': await level({ n: 3 }); s.seen.wand = 0; W.Popups.unlock({ name: A.t('magic_wand'), art: 'img_booster_icon_magic_wand', text: A.t('magic_wand_info_text'), ok() {} }); break;
          case 'build': await home(); W.Home.toBuild(); break;
          case 'shop': await home(); W.Pages.shop({ more: stress }); break;
          case 'profile': await home(); W.Pages.profile(); break;
          case 'leaderboard': await home(); W.Pages.leaderboard(); break;
          case 'area_map': await home(); W.Pages.areas(); break;
          case 'settings': await home(); W.Pages.settings(); break;
          default: throw new Error('Unknown screen: ' + id);
        } await wait(0.9); await Promise.all([...document.images].map(i => i.decode ? i.decode().catch(() => 0) : 0)); await new Promise(r => setTimeout(r, 120));
      } finally { if (id === 'countdown' || id === 'loading') A.clock.fastForward(1 / 60); else go(); }
    }
  };
  async function lostToRetry() { await wait(1.5); for (let i = 0; i < 40 && P().state === 'lost'; i++) { const p = A.popups[A.popups.length - 1]; if (!p) { await wait(0.3); continue; } if (p.name === 'LevelFailedPopup') await tap(p.q('btn_quit')); else if (p.name === 'AreYouSurePopup') await tap(p.q('btn_retry')); else if (p.name === 'TryAgainPopup') { if (!Sv.canPlay()) { Sv.st.lifeAt = Date.now() - 1; Sv.tickLives(); } await tap(p.q('PopupButtonGreen')); } else await wait(0.3); await wait(0.3); } await untilPlay(); }
  // spend hexes the way a player does: tutorial first, then the cheapest open step
  async function homeRound() { const H = W.Home; if (H.tut === 'profile') { await tap(H.ui.q('ProfileDisplayView') || document.querySelector('[data-n=ProfileDisplayView]')); await wait(0.5); const p = A.popups[A.popups.length - 1]; if (p) await tap(p.q('ButtonSave')); await wait(0.4); } else if (H.tut) { await tap(H.ui.q('ShowMetaUpgradeMenuView') || document.querySelector('[data-n=ShowMetaUpgradeMenuView]')); await wait(0.6); } else if (Sv.area().cost.some((c, i) => Sv.price(i) && Sv.price(i) <= Sv.st.hexes)) { await tap(H.ui.q('ShowMetaUpgradeMenuView')); await wait(0.5); } if (H.mode === 'build') { for (let g = 0; g < 12; g++) { const a = Sv.area(), i = a.cost.map((c, k) => [Sv.price(k), k]).filter(x => x[0] && x[0] <= Sv.st.hexes).sort((x, y) => x[0] - y[0])[0]; if (!i) break; await tap(H.bar.q('MetaUpgradeItemView_' + i[1])); await wait(2.4); for (let q = 0; q < 14 && (H.busy || A.popups.length); q++) { const p = A.popups[A.popups.length - 1]; if (p) { const e = { MetaSubstepRewardPopup: () => p.dim, AreaCompletedPopup: () => p.q('btn_continue'), RewardPopup: () => p.q('OpenRewardButton'), NewAreaPopup: () => p.q(p.q('ButtonLetsGo').hidden ? 'ButtonBackToMenu' : 'ButtonLetsGo') }[p.name]; if (e) await tap(e()); } await wait(0.5); } if (H.mode !== 'build') break; } if (H.mode === 'build') { await tap(H.bar.q('CloseButton')); await wait(0.6); } } for (let q = 0; q < 4 && A.popups.length; q++) { const p = A.popups[A.popups.length - 1]; if (p.x) await tap(p.x); await wait(0.4); } }
  impl.homeRound = homeRound; W.QA = impl; ['afk', 'noFire', 'campaign', 'pause', 'sandbox', 'dense', 'show'].forEach(k => { const f = impl[k]; impl[k] = async (...a) => { await W.Main.booted; if (k !== 'dense' && k !== 'show') impl.token = null; return f(...a); }; }); const qa = window.SonarCore.installQA(impl); qa.campaign = impl.campaign; qa.log = () => impl.log;
})(window.WTH);
