// The home city and its build mode: one scene, two sets of buttons that slide in and out.
(function (W) {
  'use strict';
  const A = W.App, K = W.Kit, Snd = W.Sound, Sv = W.Save, $ = id => document.getElementById(id), t = A.t;
  let home = null, bar = null, mode = 'home', shownArea = '', busy = false, tick = 0, tut = null, arrow = null; const C = () => A.city;
  const q = n => home.q(n), icon = (n, s) => K.img(q(n).querySelector('[data-n=img_icon]'), s);
  function buildUi() {
    const L = A.L; L.home.innerHTML = L.build.innerHTML = ''; home = K.build('MainPanel'); L.home.appendChild(home); bar = K.build('MetaUpgradePanel'); L.build.appendChild(bar);
    const tops = [q('pnl_top')], bots = [home.q('pnl_bottom')]; tops.forEach(e => { e._tf = 'translate(0,143px)'; A.set(e, { y: 0 }); }); bots.forEach(e => { e._tf = 'translate(0,-98px)'; A.set(e, { y: 0 }); }); bar.q('pnl_top')._tf = 'translate(0,143px)'; bar.q('pnl_bottom')._tf = 'translate(0,-98px)'; A.set(bar.q('pnl_top'), { y: -420 }); A.set(bar.q('pnl_bottom'), { y: 700 });
    q('pnl_events').hidden = true; icon('HexaBlockBar', 'dynamic_reward_main_menu_topbar_hexa'); icon('CoinBar', 'dynamic_reward_main_menu_topbar_coin'); icon('HealthCurrencyDisplayView', 'dynamic_reward_main_menu_topbar_life'); q('txt_life').hidden = false;
    A.tap(q('ProfileDisplayView'), () => { endTut(); W.Pages.profile(); }); A.tap(q('CoinBar'), () => W.Pages.shop()); A.tap(q('HealthCurrencyDisplayView'), () => { Sv.tickLives(); if (Sv.st.lives < Sv.FULL || Sv.unlimited()) W.Popups.refill({}); else A.anim(q('HealthCurrencyDisplayView'), { s: 1 }, 0.2, { from: { s: 1.08 } }); }); A.tap(q('SettingsButton'), () => W.Pages.settings());
    A.tap(q('ShowLeaderboardMenuView'), () => W.Pages.leaderboard()); A.tap(q('ShowShopMenuView'), () => W.Pages.shop()); A.tap(q('ShowAreasTabMenuView'), () => W.Pages.areas()); A.tap(q('ShowMetaUpgradeMenuView'), () => { endTut(); toBuild(); }); A.tap(q('btn_play'), playNext, { snd: 'open' });
    A.tap(bar.q('CloseButton'), () => toHome(), { snd: 'close' }); K.img(bar.q('HexaBlockBar').querySelector('[data-n=img_icon]'), 'dynamic_reward_hexa'); refresh(); K.fitAll(home);
  }
  // numbers and badges from the save
  function refresh(o = {}) {
    if (!home) return; const s = Sv.st; Sv.tickLives(); const v = (n, e, k) => { const el = q(n).querySelector('[data-n=txt_amount]'); if (o[k] === undefined) { if (el._v !== s[k]) { el._v = s[k]; K.text(el, K.num(s[k])); } } else { el._v = o[k]; K.text(el, K.num(o[k])); } }; v('CoinBar', 0, 'coins'); v('HexaBlockBar', 0, 'hexes');
    K.text(q('btn_play').querySelector('[data-n=ButtonText]'), t('level_number', s.level)); lives(); K.img(q('AvatarImage'), 'avatar_0' + s.avatar); const d = Sv.done(), a = Sv.area();
    ['ShowLeaderboardMenuView'].forEach(n => { q(n).querySelector('[data-n=pnl_notification]').hidden = true; }); const h = q('ShowMetaUpgradeMenuView'), can = a.cost.some((c, i) => Sv.price(i) && Sv.price(i) <= s.hexes); h.querySelector('[data-n=pnl_notification]').hidden = !can; K.text(h.querySelector('[data-n=pnl_area_progress]').querySelector('[data-n=txt_amount]'), `${d}/${a.steps}`);
    if (o.hexes === undefined) cards(); const hb = bar.q('HexaBlockBar').querySelector('[data-n=txt_amount]'); if (o.hexes === undefined && hb._v !== s.hexes) { hb._v = s.hexes; K.text(hb, K.num(s.hexes)); }
  }
  function lives() { const s = Sv.st, inf = Sv.unlimited(); K.text(q('txt_life'), String(s.lives)); q('txt_life').hidden = !!inf; q('img_infinite_life').hidden = !inf; const str = inf || s.lives < Sv.FULL ? W.Popups.clock() : t('full'), el = q('TimerTextView'); if (el._v !== str) { el._v = str; K.text(el, str); } }
  function progress(anim) {
    const a = Sv.area(), d = Sv.done(), f = bar.q('img_objective_fill'), sl = bar.q('pnl_objective_fill'), W0 = 521, u = d / a.steps, gifts = Object.keys(a.gifts); f.style.left = '0'; f.style.bottom = '0'; f.style.height = '100%'; const o = { w: f._w === undefined || !anim ? u : f._w }; f._w = u; const put = () => { f.style.width = Math.max(0, o.w * W0) + 'px'; f.querySelectorAll(':scope>i.pic').forEach(x => { x.style.visibility = o.w > 0.01 ? '' : 'hidden'; }); }; put(); if (anim) A.tw.to(o, { w: u }, 0.4, { ease: 'outCubic', onUpdate: put }); bar.q('img_objective_fill_start').hidden = d === 0;
    K.text(bar.q('txt_progress_amount'), `${d}/${a.steps}`); sl.querySelector('[data-n=Substeps]'); ['MetaSubstepRewardItemViewLeft', 'MetaSubstepRewardItemViewRight'].forEach((n, i) => { const e = bar.q(n), g = gifts[i]; e.hidden = !g; if (!g) return; const it = W.Popups.items(a.gifts[g])[0], got = d >= +g; e.style.left = g / a.steps * W0 - 50 + 'px'; const r = e.querySelector('[data-n=img_reward]'); K.img(r, it[0], { asp: 1 }); r.hidden = got; const tk = e.querySelector('[data-n=img_tick]'); K.img(tk, 'ui_meta_card_icon_done', { c: got ? '#ffffff' : '#ffffff00', asp: 1 }); K.text(e.querySelector('[data-n=RewardAmount]'), it[1]); });
  }
  function cards(anim) {
    const a = Sv.area(), st = Sv.states(), first = !Sv.st.seen.buildDone; bar.q('UpgradeButtonHolder').style.gap = a.cost.length < 4 ? '45px' : '5px'; for (let i = 0; i < 5; i++) {
      const c = bar.q('MetaUpgradeItemView_' + i), n = st[i]; c.hidden = i >= a.cost.length; if (c.hidden) continue; const g = m => c.querySelector(`[data-n=${m}]`), done = n >= 3, lock = first && i > 0;
      K.img(g('img_building'), `card_${a.id}_${i * 3 + Math.min(2, n)}`, { asp: 1 }); K.img(g('img_bg'), done ? 'ui_meta_card_bg_done' : 'ui_meta_card_bg'); K.img(g('img_progress_bg'), done ? 'ui_meta_card_progress_bg_full' : 'ui_meta_card_progress_bg'); ['left', 'middle', 'right'].forEach((s, k) => { const e = g('img_progress_fill_' + s), on = n > k && !done; if (s === 'middle') { e.style.background = on ? 'linear-gradient(#58ff46,#5bff47 22%,#00ff12 24%,#01fd11 80%,#0fe00b)' : ''; } else K.img(e, 'ui_meta_card_progress_fill_' + s, { c: on ? '#ffffff' : '#ffffff00' }); if (anim === i && k === n - 1) A.anim(e, { s: 1 }, 0.3, { from: { s: 0.2 }, ease: 'outBack' }); });
      g('card_price').hidden = done || lock; g('card_done').hidden = !done; g('img_overlay').hidden = !lock; if (!done) { K.img(g('img_hexa_block_icon'), 'dynamic_reward_hexa', { asp: 1 }); K.text(g('txt_price'), String(a.cost[i][n])); }
      A.tap(c, () => build(i), { press: g('ItemViewContent'), snd: 0 });
    }
  }
  async function showArea(force) { const a = Sv.area(); if (shownArea !== a.id || force) { shownArea = a.id; await C().load(a.id, Sv.states().slice()); } else Sv.states().forEach((n, i) => { const b = C().buildings[i]; if (b && b.n !== n) C().setState(i, n, false); }); }

  // ---- home <-> build
  function toBuild(instant) { mode = 'build'; const d = 0.32; A.lock(d); progress(); cards(); K.fitAll(bar); A.anim(q('pnl_top'), { y: -460 }, d, { ease: 'inOutQuad' }); A.anim(home.q('pnl_bottom'), { y: 760 }, d, { ease: 'inOutQuad' }); A.anim(bar.q('pnl_top'), { y: 0 }, d, { from: { y: -420 }, ease: 'outCubic' }); A.anim(bar.q('pnl_bottom'), { y: 0 }, d, { from: { y: 700 }, ease: 'outCubic' }); if (!Sv.st.seen.buildDone) A.after(d, () => pointAt()); }
  function pointAt() { if (arrow || mode !== 'build') return; const c = A.at(bar.q('MetaUpgradeItemView_0')); arrow = K.build(K.sub('MainMenuTutorialPopup', 'TutorialArrow')); arrow.style.cssText = `position:absolute;width:138px;height:175px;left:${c.x / A.k - 69}px;top:${(c.y - c.h / 2) / A.k - 230}px`; A.L.build.appendChild(arrow); bob(arrow); }
  function bob(e) { const up = () => { if (!e.isConnected) return; A.anim(e, { y: -34 }, 0.45, { ease: 'inOutQuad', done: () => A.anim(e, { y: 0 }, 0.4, { ease: 'inQuad', done: up }) }); }; up(); }
  function toHome() { if (busy) return; mode = 'home'; const d = 0.32; A.lock(d); if (arrow) { arrow.remove(); arrow = null; } refresh(); A.anim(q('pnl_top'), { y: 0 }, d, { ease: 'outCubic' }); A.anim(home.q('pnl_bottom'), { y: 0 }, d, { ease: 'outCubic' }); A.anim(bar.q('pnl_top'), { y: -420 }, d, { ease: 'inOutQuad' }); A.anim(bar.q('pnl_bottom'), { y: 700 }, d, { ease: 'inOutQuad' }); }

  // ---- one build step: pay, three hammers and dust, new stage, flash, prizes
  function build(i) {
    if (busy) return; const card = bar.q('MetaUpgradeItemView_' + i), s = Sv.st; if (!s.seen.buildDone && i > 0) { A.shake(card); return; } if (Sv.states()[i] >= 3) { Snd.play('tap'); return; }
    if (s.hexes < Sv.price(i)) { A.shake(card); A.after(0.3, () => W.Popups.needHexes({ play: playNext })); return; }
    Snd.play('tap'); const before = s.hexes, areaIdx = s.area, area = Sv.AREAS[areaIdx], r = Sv.build(i); s.seen.buildDone = 1; s.seen.build = 1; Sv.write(); busy = true; if (arrow) { arrow.remove(); arrow = null; } const p = C().point(i), u = A.unit();
    A.anim(card, { s: 1 }, 0.3, { from: { s: 0.93 }, ease: 'outBack' });
    A.after(0.16, () => pound(i, p, u));
    A.after(1.02, () => { const d = r.next === undefined ? Sv.states() : s.built[areaIdx]; C().setState(i, d[i], true); const e = bar.q('HexaBlockBar').querySelector('[data-n=txt_amount]'); e._v = s.hexes; A.count(e, before, s.hexes, 0.35); Snd.play('hexes', { volume: 0.6 }); if (r.next === undefined && !r.full) cards(i); });
    A.after(1.5, () => { const h = A.at(bar.q('img_hammer_icon')); A.fx.fly({ img: 'vfx_smooth_circle', c: '#fffbe0', x: p.x, y: p.y, tx: h.x, ty: h.y, bx: -A.w * 0.04, size: 0.2, life: 0.42, trail: '#fff3a8', s1: 0.9, add: false }); });
    A.after(1.28, () => { A.fx.burst({ img: 'vfx_light_ray', c: '#ffe14a', x: p.x, y: p.y, n: 16, even: true, align: true, r0: 0.5, v0: 1, v1: 1.8, size: 0.26, life: 0.5, stretch: 1.8 }); A.fx.add({ img: 'vfx_smooth_circle', c: '#fff08a', x: p.x, y: p.y, s: u * 3.4, life: 0.35, s0: 0.5, s1: 1.2, a: 0.85, stretch: 0.7 }); A.fx.burst({ img: ['vfx_star_01', 'vfx_star_03'], c: ['#ffe14a', '#ffffff'], x: p.x, y: p.y, n: 18, v0: 1, v1: 2.8, g: 2, size: 0.18, sizeV: 0.12, life: 0.7, drag: 1.5 }); });
    A.after(1.94, () => {
      const hm = bar.q('img_hammer_icon'); hm.style.filter = 'brightness(1.9)'; A.after(0.14, () => { hm.style.filter = ''; }); A.anim(hm, { s: 1 }, 0.3, { from: { s: 1.3 }, ease: 'outBack' }); Snd.play('coin', { volume: 0.4, pitch: 1.2 });
      const end = () => { busy = false; refresh(); };
      if (r.next !== undefined || r.full) { barDone(area, area.steps); W.Popups.areaDone(t(area.key), r.gift, () => W.Popups.newArea(r.next === undefined ? null : Sv.AREAS[r.next], () => { if (r.next === undefined) { end(); toHome(); return; } A.fade(async () => { await showArea(true); C().intro(); progress(); cards(); K.fitAll(bar); Snd.play('newarea'); }, 0.5); A.after(0.6, end); })); return; }
      progress(true); const pt = bar.q('pnl_pointer'); A.anim(pt, { s: 1 }, 0.3, { from: { s: 1.25 }, ease: 'outBack' });
      if (r.gift) A.after(0.35, () => W.Popups.gift(r.gift, (from, img) => { A.fly(img, from, { x: A.w * 0.5, y: A.h * 0.06 }, 5, { size: 34 }); Snd.play(r.gift.coins ? 'coin' : 'take'); A.after(0.5, end); })); else end();
    });
  }
  function barDone(area) { const f = bar.q('img_objective_fill'); f.style.width = '521px'; K.text(bar.q('txt_progress_amount'), `${area.steps}/${area.steps}`); }
  // three hammers inside the plot, all pounding for 0.8 s above a veil of thin white dust; places and pace from the recording
  function pound(i, p, u) {
    const F = A.under, g = C().buildings[i].ph.PlaceHolderSize, k = Math.max(0.72, g.x / 2.22), R = F.rnd, HW = 0.59 * u, beat = 0.25;
    [[-0.36, -0.42, 'left', 0, 0.78], [0.66, -0.1, 'right', 0.06, 0.98], [-0.2, 0.52, 'left', 0.1, 0.92]].forEach(([dx, dy, side, t0, end], n) => { const sg = side === 'left' ? 1 : -1;
      F.add({ img: 'vfx_building_upgrade_hammer_' + side, top: true, solid: true, x: p.x + dx * k * u, y: p.y + dy * k * u, s: HW, life: end, delay: t0 * 0.6, pv: [side === 'left' ? 0.43 : 0.57, 0.76], stretch: 1, pose(e, t) { const c = (t / beat + n * 0.12) % 1, s = c < 0.62 ? Math.sin(c / 0.62 * Math.PI / 2) : 1 - Math.pow((c - 0.62) / 0.38, 2) * 1; e.r = sg * (0.38 - 0.95 * s); e.s = HW * Math.min(1, t / 0.09, (end - t) / 0.08 + 0.05); } }); });
    for (let n = 0; n < 4; n++) A.after(0.12 + n * beat, () => { Snd.play(n % 2 ? 'hammer2' : 'hammer1', { volume: 0.65 }); Snd.vibrate(Sv.st.set.vib, 10); });
    for (let n = 0; n < 120; n++) { const a = R() - 0.5, b = R() - 0.5, x = (a + b) * 0.59 * g.x * 1.2, y = (a - b) * 0.355 * g.y * 1.2 + 0.05; F.add({ img: 'vfx_smoke_01', x: p.x + x * u, y: p.y + y * u, vx: x * u * 0.22, vy: (y * 0.2 - 0.06) * u, r: R() * 6.283, vr: (R() - 0.5) * 0.8, s: u * (0.72 + R() * 0.5), s0: 0.55, s1: 1.2, a: 0.42, life: 0.5 + R() * 0.32, delay: n / 120 * 0.66, stretch: 1 }); }
  }

  function playNext() { if (busy) return; endTut(); if (!Sv.canPlay()) { W.Popups.refill({ then: ok => { if (ok) playNext(); } }); return; } A.cancel(); A.lock(1); W.Play.warm(); /* as recorded: home stays on screen while the level loads, then one cut to the dimmed board */ A.after(0.72, () => A.enter(W.Play, { cut: true })); }

  // ---- one-time pointers: everything dark except one button. The build one has a message; the profile one (level 8) only an arrow from below, like the game's prefab
  function tutorial(kind = 'build') {
    const build = kind === 'build', k = A.k; if (build) Sv.st.seen.build = 1; else { Sv.st.seen.profileTut = 1; Sv.write(); } const h = q(build ? 'ShowMetaUpgradeMenuView' : 'ProfileDisplayView'), r = A.at(h), p = tut = A.popup('MainMenuTutorialPopup', { snd: 0, spring: 'pnl_message', init(p) { K.text(p.q('GenericText'), t('meta_button_intro')); } }); p.kind = kind; const home0 = { par: h.parentElement, next: h.nextSibling, css: h.style.cssText };
    h.style.cssText += `;left:${(r.x - r.w / 2) / k}px;top:${(r.y - r.h / 2) / k}px;bottom:auto;transform:none;width:${r.w / k}px;height:${r.h / k}px`; A.set(h, { x: 0, y: 0, s: 1, a: 1 }); p.box.appendChild(h); p.back = () => { h.style.cssText = home0.css; A.set(h, { x: 0, y: 0, s: 1, a: 1 }); home0.par.insertBefore(h, home0.next); };
    const a = p.q('TutorialArrow'), m = p.q('pnl_message'); a.style.left = r.x / k - 69 + 'px'; a.style.bottom = 'auto'; if (build) { a.style.top = (r.y - r.h / 2) / k - 205 + 'px'; m.style.bottom = 'auto'; m.style.top = (r.y - r.h / 2) / k - 470 + 'px'; } else { m.hidden = true; a.style.top = r.y / k + 250 - 87 + 'px'; a._tf = 'rotate(180deg)'; const im = a.querySelector('[data-n*=hadow]'); if (im) im.style.transform = 'translate(0,-25px)'; } bob(a);
  }
  const due = () => Sv.st.level === 8 && !Sv.st.seen.profileTut;
  function endTut() { if (!tut) return; const p = tut; tut = null; p.back(); p.close(); }

  W.Home = {
    refresh: () => { if (home && A.scene === W.Home) { refresh(); } }, get mode() { return mode; }, get busy() { return busy; }, get tut() { return tut ? tut.kind : ''; }, build, toBuild, toHome, playNext, get ui() { return home; }, get bar() { return bar; }, showArea,
    async enter(o = {}) {
      mode = 'home'; busy = false; tut = null; arrow = null; W.Popups.closeAll(); A.L.home.hidden = A.L.build.hidden = false; A.L.hud.hidden = true; $('city').style.display = ''; $('board').style.display = $('bg').style.display = 'none'; A.fx.clear(); A.under.clear(); buildUi(); await showArea(); Snd.music('menu'); A.after(1.8, () => { if (A.scene === W.Home) W.Play.warm(); });
      const pay = o.pay, s = Sv.st; if (pay) {
        refresh({ coins: s.coins - pay.coins, hexes: s.hexes - pay.hexes }); A.lock(1.2); const to = n => A.at(q(n).querySelector('[data-n=img_icon]')), mid = { x: A.w / 2, y: A.h * 0.52 };
        A.after(0.2, () => { const c = to('CoinBar'), h = to('HexaBlockBar'), l = to('ShowLeaderboardMenuView'); A.fly('dynamic_reward_coin', { x: mid.x - A.w * 0.12, y: mid.y }, c, 5, { size: 26 }); A.fly('dynamic_reward_hexa', { x: mid.x + A.w * 0.12, y: mid.y }, h, 8, { size: 28 }); A.fly('leaderboard_crown_gold', mid, l, 1, { size: 34, life: 0.7 }); });
        const up = (n, k) => { const e = q(n).querySelector('[data-n=txt_amount]'); A.count(e, s[k] - pay[k], s[k], 0.4); const i = q(n).querySelector('[data-n=img_icon]'); A.anim(i, { s: 1 }, 0.3, { from: { s: 1.25 }, ease: 'outBack' }); }; A.after(0.78, () => { up('CoinBar', 'coins'); Snd.play('coin'); }); A.after(0.84, () => { up('HexaBlockBar', 'hexes'); Snd.play('hexes'); }); A.after(0.9, () => { Snd.play('crown'); A.anim(q('ShowLeaderboardMenuView'), { s: 1 }, 0.3, { from: { s: 1.12 }, ease: 'outBack' }); });
        A.after(1.3, () => { if (A.scene !== W.Home) return; refresh(); if (!s.seen.build && mode === 'home') tutorial(); else if (due() && mode === 'home') tutorial('profile'); else if (o.from >= Sv.LAST && s.ended === 1) { s.ended = 2; Sv.write(); W.Popups.message({ title: t('coming_soon'), text: t('coming_soon_info') }); } });
      } else if (!s.seen.build && s.level > 1) A.after(0.4, () => { if (A.scene === W.Home) tutorial(); }); else if (due()) A.after(0.4, () => { if (A.scene === W.Home && !A.pages.length && !A.popups.length && mode === 'home') tutorial('profile'); });
    },
    leave() { if (tut) { tut = null; } A.under.clear(); A.L.home.hidden = A.L.build.hidden = true; $('city').style.display = 'none'; },
    step(dt) { C().step(dt); A.fx.update(dt); A.under.update(dt); tick += dt; if (tick > 0.5) { tick = 0; if (home) { Sv.tickLives(); lives(); } } }, render() { C().render(); },
    down(x, y) { this.p = { x, y }; }, move() {}, up(x, y, cancel) { if (cancel || mode !== 'build' || busy) return; const i = C().at(x, y); if (i >= 0) build(i); }, back() { if (mode === 'build') toHome(); }
  };
})(window.WTH);
