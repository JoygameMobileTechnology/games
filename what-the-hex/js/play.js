// The level scene: HUD, touch, the director that plays simulation steps one by one, and the win and lose sequences.
(function (W) {
  'use strict';
  const A = W.App, K = W.Kit, Snd = W.Sound, Sv = W.Save, $ = id => document.getElementById(id), t = A.t;
  const ICON = { hex: 'ingame_objective_allcolors', crate: 'ingame_objective_crate', egg: 'ingame_objective_chicken', ice: 'ingame_objective_ice', wood: 'ingame_objective_wood_machine' };
  const INFO = { well: ['hex_well', 'info_ChipGenerator'], coin: ['bonus_cell', 'ingame_buy_coinlock_popup_artwork'], lock: ['locked_cell', 'info_CellLock'], curtain: ['curtain', 'info_Curtain'], crate: ['crate', 'info_Crate'], chicken: ['chicken', 'info_Chicken'], gen: ['stack_generator', 'info_StackGenerator'], ice: ['ice', 'info_Ice'], firework: ['firework', 'info_Firework'], wood: ['wood_machine', 'info_WoodMachine'] };
  const BOOST = { wand: { node: 'BoosterMagicWand', level: 3, price: 75, key: 'magic_wand', art: 'img_booster_icon_magic_wand' }, refresh: { node: 'BoosterRegeneration', level: 5, price: 50, key: 'refresh', art: 'img_booster_icon_regeneration' } };
  let B = null, sim = null, state = 'off', wait = 0, dirty = false, chain = 0, n = 1, idle = 0, hud = null, gear = false, wandMode = null, drag = null, turn = null, hint = null, hover = -1, res = null, afk = false, goalPos = {}, owner = 'campaign';
  const free = () => !hint || !hint.force;

  function board() { if (!B) B = P.board = W.Board.create(A.stage, A.fx, Snd, type => goalPos[type] || null); return B; }
  const save = () => { if (sim && !sim.ended && Sv.mode === owner) { Sv.st.run = { n, sim: sim.toJSON() }; Sv.write(); } };

  // ---- HUD
  function buildHud() {
    A.L.hud.innerHTML = ''; hud = K.build('InGamePanel'); A.L.hud.appendChild(hud); const q = hud.q, top = q('pnl_top'), bot = q('pnl_bottom'); top._tf = 'translate(0,143px)'; bot._tf = 'translate(0,-98px)'; A.set(top, { y: -420 }); A.set(bot, { y: 420 });
    const coin = q('CurrencyDisplayView'); K.img(coin.querySelector('[data-n=img_icon]'), 'dynamic_reward_coin'); A.tap(coin, () => { closeGear(); if (state === 'play') W.Pages.shop(); });
    A.tap(q('btn_menu'), toggleGear); q('btn_menu').querySelectorAll('.pic').forEach(x => x);
    const S = Sv.st.set, sw = [['SettingsElementViewMusic', 'music', 'music'], ['SettingsElementViewSound', 'sound', 'sound'], ['SettingsElementViewVibration', 'vib', 'haptic'], ['SettingsElementViewReplay'], ['SettingsElementViewQuit']], label = ['music', 'sound', 'vibration', 'replay', 'exit'];
    P.sw = sw.map(([name, key, ic], i) => {
      const e = q(name), g = m => e.querySelector(`[data-n=${m}]`), look = () => { if (!key) return; const on = S[key] ? 'active' : 'passive'; K.img(g('img_menu_button_background'), 'ui_ingame_menu_button_background_' + on); K.img(g('img_menu_button_base'), 'ui_ingame_menu_button_base_' + on); K.img(g('img_menu_button_icon'), `ui_ingame_menu_icon_${ic}_${on}`); }; look(); K.text(g('txt_menu_button'), t(label[i]));
      A.tap(e, () => { if (key) { S[key] = S[key] ? 0 : 1; Snd.set(S); Sv.write(); look(); } else { closeGear(); leaveAsk(i === 4 ? 'home' : 'again'); } }, { snd: 'tap' }); A.set(e, { x: 40, a: 0 }); return e;
    }); q('pnl_menu_elements').hidden = true; q('btn_menu_overlay').hidden = true;
    const list = sim.goals.length; P.goalEl = {}; const V = ['ObjectiveView', 'ObjectiveView (1)', 'ObjectiveView (2)'];
    V.forEach((v, i) => { const e = q(v), g = sim.goals[i]; if (!g) return; e.hidden = false; K.img(e.querySelector('[data-n=img_objective_goal]'), ICON[g.type], { asp: 1 }); P.goalEl[g.type] = e; showGoal(g.type, g.left, true); });
    q('pnl_layout').querySelectorAll('[data-n=ObjectivePreviewView]').forEach(e => { e.hidden = true; }); q('pnl_layout').style.gap = list > 2 ? '30px' : '46px';
    for (const k in BOOST) A.tap(q(BOOST[k].node), () => booster(k), { press: q(BOOST[k].node).querySelector('[data-n=btn_booster]') });
    refreshHud(); K.fitAll(hud);
  }
  function refreshHud() {
    if (!hud) return; const s = Sv.st; K.text(hud.q('CurrencyDisplayView').querySelector('[data-n=txt_amount]'), K.num(s.coins));
    for (const k in BOOST) { const b = BOOST[k], e = hud.q(b.node), g = m => e.querySelector(`[data-n=${m}]`), open = s.level >= b.level && s.seen[k], c = s[k]; g('img_booster_icon').hidden = !open; g('img_booster_icon_locked').hidden = open; g('pnl_locked').hidden = open; g('pnl_amount').hidden = !(open && c > 0); g('pnl_currency').hidden = !(open && !c); g('pnl_currency_plus').hidden = true; K.text(g('RequiredLevelText'), t('in_game_booster_locked', b.level)); K.text(g('Amount'), String(c)); K.text(g('Cost'), String(b.price)); }
  }
  function showGoal(type, left, quiet) {
    const e = P.goalEl[type]; if (!e) return; const tx = e.querySelector('[data-n=txt_objective_progress]'), ck = e.querySelector('[data-n=img_check_mark]'); K.text(tx, String(left)); tx.hidden = left <= 0; const was = ck.hidden; ck.hidden = left > 0;
    if (!quiet) { const ic = e.querySelector('[data-n=img_objective_goal]'); A.anim(ic, { s: 1 }, 0.28, { from: { s: left <= 0 ? 1.4 : 1.16 }, ease: 'outBack' }); if (left <= 0 && was) { Snd.play('take', { volume: 0.6 }); A.anim(ck, { s: 1 }, 0.3, { from: { s: 0 }, ease: 'outBack' }); const p = goalPos[type]; if (p) { A.fx.ring(p.x, p.y, 0.6, '#fff6c8'); A.fx.burst({ img: 'vfx_star_01', c: ['#ffe14a', '#ffffff'], x: p.x, y: p.y, n: 10, even: true, v0: 0.6, v1: 1.5, size: 0.14, life: 0.5 }); } } }
  }
  function hudIn(d = 0.26, delay = 0) { A.anim(hud.q('pnl_top'), { y: 0 }, d, { delay, ease: 'outBack' }); A.anim(hud.q('pnl_bottom'), { y: 0 }, d, { delay, ease: 'outBack' }); A.after(delay + d + 0.05, measure); }
  function hudOut(d = 0.25) { A.anim(hud.q('pnl_top'), { y: -420 }, d, { ease: 'inBack' }); A.anim(hud.q('pnl_bottom'), { y: 420 }, d, { ease: 'inBack' }); }
  function measure() { if (!hud || !sim) return; sim.goals.forEach(g => { const e = P.goalEl[g.type]; if (e) goalPos[g.type] = A.at(e.querySelector('[data-n=img_objective_goal]')); }); }

  // ---- gear column (the game's pause)
  function toggleGear() { if (state !== 'play' && state !== 'intro') return; gear ? closeGear() : openGear(); }
  function openGear() { if (gear) return; endWand(); gear = true; const q = hud.q; q('pnl_menu_elements').hidden = false; K.fitAll(q('pnl_menu_elements')); const o = q('btn_menu_overlay'); o.hidden = false; A.tap(o, closeGear, { snd: 'back', press: false }); P.sw.forEach((e, i) => A.anim(e, { x: -250, a: 1 }, 0.17, { delay: i * 0.02, from: { x: 40, a: 0 }, ease: 'outBack' })); }
  function closeGear() { if (!gear) return; gear = false; const h = hud; h.q('btn_menu_overlay').hidden = true; P.sw.forEach((e, i) => A.anim(e, { x: 40, a: 0 }, 0.14, { delay: (4 - i) * 0.015, ease: 'inQuad' })); A.after(0.21, () => { if (!gear && hud === h) h.q('pnl_menu_elements').hidden = true; }); }
  // leaving a running level: free before the first move, otherwise it costs a life
  function leaveAsk(where) {
    const go = () => { if (where === 'home') toHome(); else again(); };
    if (!sim.moves) { Sv.st.run = null; Sv.write(); if (where === 'home') toHome(); else P.restart(); return; }
    W.Popups.sure({ play: false, quit: t(where === 'home' ? 'quit' : 'replay'), yes: () => { quitRun(); go(); } });
  }
  // walking out of a running level costs a life and nothing else
  function quitRun() { Sv.loseLife(); Sv.st.run = null; Sv.write(); }
  // Out of Space, booked once in one write: stacks for Play On by the fails so far, then the counter goes up and the life goes. Play On gives the life back.
  let lost = null;
  function bookFail() { const s = Sv.st; lost = { f: s.fails, count: sim.markStacks(s.fails).length, life: Sv.loseLife() }; s.fails++; sim.fails = s.fails; s.run = null; Sv.write(); }
  function again() { if (Sv.canPlay()) P.restart(); else W.Popups.refill({ then: ok => { if (ok) P.restart(); else toHome(); } }); }
  function toHome(arg) { state = 'off'; A.fade(() => A.enter(W.Home, arg), 0.3); }

  // ---- boosters
  function booster(k) {
    if (state !== 'play' || drag) return; const b = BOOST[k], s = Sv.st, e = hud.q(b.node); closeGear(); if (wandMode) { endWand(); if (k === 'wand') return; }
    if (!(s.level >= b.level && s.seen[k])) { A.shake(e); return; } if (!s[k]) { buy(k); return; }
    if (k === 'wand') { startWand(); return; }
    if (!B.trayReady() || sim.goalsDone()) return; s.refresh--; sim.refresh(); save(); Sv.write(); refreshHud(); unhint(); wait = Math.max(wait, 0.2); B.hideTray(0.18); A.after(0.22, () => { if (sim) B.dealTray(sim.tray, 0); }); A.anim(e, { s: 1 }, 0.3, { from: { s: 1.15 }, ease: 'outBack' });
  }
  function buy(k) { const b = BOOST[k] || { price: 50, key: 'bonus_cell' }, art = b.art || 'img_booster_icon_bonus_cell'; W.Popups.buy({ title: t(b.key), text: t(b.key + '_info_text'), price: b.price, art, count: BOOST[k] ? 'x1' : null, ok: () => { if (BOOST[k]) { Sv.st[k]++; Sv.write(); refreshHud(); } else { sim.openCoin(k); B.openLock(k); dirty = true; save(); refreshHud(); } } }); }
  function startWand() { unhint(); const p = K.build('MagicWandBoosterPopup'); A.L.hud.appendChild(p); p.q('btn_continue').hidden = true; K.text(p.q('description_text'), t('magic_wand_use_screen_text')); K.texts(p.q('PopupWarpText')).forEach(x => x); const w = t('magic_wand'); K.warp(p.q('PopupWarpText'), w, 10); K.fit(p.q('description_text')); wandMode = p; A.anim(hud.q('pnl_top'), { y: -420 }, 0.2, { ease: 'inQuad' }); A.anim(p.q('pnl_top'), { y: 0, a: 1 }, 0.28, { from: { y: -520, a: 1 }, ease: 'outBack' }); Snd.play('open'); }
  function endWand() { if (!wandMode) return; const p = wandMode; wandMode = null; A.anim(p.q('pnl_top'), { y: -620 }, 0.2, { ease: 'inQuad', done: () => p.remove() }); A.anim(hud.q('pnl_top'), { y: 0 }, 0.24, { ease: 'outBack' }); }
  function useWand(i) {
    if (wait > 0 || dirty) return; if (i < 0 || !sim.canWand(i)) { if (i < 0) endWand(); else Snd.play('cancel'); return; }
    Sv.st.wand--; const ev = sim.wand(i); save(); Sv.write(); endWand(); refreshHud(); wait = 1.2; dirty = true; B.useWand(i, () => { wait = B.collect(ev, ui); }); Snd.vibrate(Sv.st.set.vib, 20);
  }

  // ---- guide: dashed arrow and hand
  function showHint(slot, cell, force) {
    unhint(); const box = document.createElement('div'); box.className = 'n'; box.style.inset = '0'; A.L.hud.insertBefore(box, A.L.hud.firstChild); hint = { slot, cell, force, box, t: 0, parts: [] };
    const im = (s, w, h, m, sh) => { const i = document.createElement('i'); i.className = 'pic'; i.style.cssText = `left:0;top:0;right:auto;bottom:auto;width:${w}px;height:${h}px;margin:${m || `${-h / 2}px 0 0 ${-w / 2}px`};background:url(art/${s}.png) center/100% 100% no-repeat${sh ? ';filter:brightness(0);opacity:.13' : ''}`; box.appendChild(i); return i; };
    for (let i = 0; i < 7; i++) hint.parts.push({ s: im('tutorial_line_piece', 100, 20, 0, 1) }); hint.hs = im('tutorial_line_head_left', 92, 74, 0, 1); hint.parts.forEach(p => { p.e = im('tutorial_line_piece', 100, 20); }); hint.head = im('tutorial_line_head_left', 92, 74); const m = '-10px 0 0 -4px'; hint.hh = im('tutorial_hand_cursor', 228, 215, m, 1); hint.hand = im('tutorial_hand_cursor', 228, 215, m); drawHint(0);
  }
  function unhint() { if (hint) { hint.box.remove(); hint = null; } idle = 0; }
  // the curve is the recorded one: leaves the tray leaning outwards, reaches the cell at 45 degrees
  function drawHint(dt) {
    const h = hint, k = 1 / A.k; h.t += dt; const a = B.slotPx(h.slot, 0.5), b = B.cellPx(h.cell, 0.25), x0 = a.x * k, y0 = a.y * k, x3 = b.x * k, y3 = b.y * k, H = Math.max(200, Math.abs(y3 - y0)), sg = x3 > K.width * 0.72 ? -1 : 1, X = [x0, x0 + sg * 0.113 * H, x3 + sg * 0.248 * H, x3 + sg * 10], Y = [y0, y0 - 0.338 * H, y3 + 0.24 * H, y3 + 10];
    const bz = (P, u) => { const v = 1 - u; return v * v * v * P[0] + 3 * v * v * u * P[1] + 3 * v * u * u * P[2] + u * u * u * P[3]; }, L = [0], N = 40; for (let i = 1; i <= N; i++) L[i] = L[i - 1] + Math.hypot(bz(X, i / N) - bz(X, (i - 1) / N), bz(Y, i / N) - bz(Y, (i - 1) / N)); const len = L[N];
    const at = d => { d = Math.max(0, Math.min(len, d)); let i = 1; while (i < N && L[i] < d) i++; const u = (i - 1 + (d - L[i - 1]) / (L[i] - L[i - 1] || 1)) / N, e = 0.01, p = Math.max(0, u - e), q = Math.min(1, u + e); return [bz(X, u), bz(Y, u), Math.atan2(bz(Y, q) - bz(Y, p), bz(X, q) - bz(X, p)) * 57.296]; };
    const put = (e, p, r, dx = 0, dy = 0, s = '') => { e.style.transform = `translate(${(p[0] + dx).toFixed(1)}px,${(p[1] + dy).toFixed(1)}px) rotate(${r.toFixed(1)}deg)${s}`; }, end = len - 34, gap = 127, off = h.t * 70 % gap;
    h.parts.forEach((o, i) => { const d = i * gap + off, p = at(d), v = d > end - 6 ? 0 : Math.min(1, d / 40, (end - d) / 40); put(o.e, p, p[2]); put(o.s, p, p[2], -36, 8); o.e.style.opacity = v; o.s.style.opacity = v * 0.13; });
    const e = at(end); put(h.head, e, e[2] + 45); put(h.hs, e, e[2] + 45, -20, 10); const c = (h.t % 2.1) / 2.1, m = c < 0.12 ? 0 : c > 0.8 ? 1 : (c - 0.12) / 0.68, s = m * m * (3 - 2 * m), p = at(s * len), o = c > 0.9 ? (1 - c) * 10 : c < 0.06 ? c * 16 : 1, z = ` scale(${c < 0.12 ? 1.12 - c : 1})`; put(h.hand, p, 0, 34, -10, z); put(h.hh, p, 0, -24, 58, z); h.hand.style.opacity = o; h.hh.style.opacity = o * 0.13;
  }

  // ---- director
  const ui = { goal(type, left) { showGoal(type, left); } };
  function advance() {
    const ev = sim.next();
    switch (ev.k) {
      case 'merge': wait = B.merge(ev, chain++); break;
      case 'collect': chain++; wait = B.collect(ev, ui); if (ev.list.length) Snd.vibrate(Sv.st.set.vib, 18); break;
      case 'well': wait = B.grow(ev.cell, ev.stack, ev); break;
      case 'push': wait = B.push(ev); break;
      case 'win': win(); break;
      case 'lose': state = 'lost'; dirty = false; bookFail(); if (drag) { B.drop(false); drag = null; } unhint(); endWand(); closeGear(); A.after(0.35, () => { if (state === 'lost') lose(); }); break;
      default: dirty = false; chain = 0; save(); idle = 0;
    }
  }
  function placeAt(slot, cell) {
    const ev = cell >= 0 ? sim.place(slot, cell) : null; if (!ev) { B.drop(false); return false; }
    B.drop(true); wait = Math.max(wait, B.place(ev)); if (ev.refill) B.dealTray(sim.tray, 0.12); dirty = true; save(); Snd.vibrate(Sv.st.set.vib, 12); Sv.st.seen.drag = (Sv.st.seen.drag || 0) + 1; return true;
  }

  // ---- win
  function win() {
    state = 'won'; dirty = false; const pay = Sv.win(n); P.pay = pay; if (drag) { B.drop(false); drag = null; } unhint(); endWand(); closeGear(); A.cancel();
    hud.q('btn_menu').hidden = true; hud.q('btn_menu_deactive').hidden = false; W.Popups.closeAll(); Snd.music(null); A.after(0.2, () => { if (state !== 'won') return; B.winOut(); A.after(1.08, () => hudOut(0.16)); A.after(1.11, () => { if (state !== 'won') return; B.showCrown(); Snd.play('win'); confetti(); }); results(pay, 1.36); });
  }
  // one dense burst from the middle of the screen: thrown wide in an instant, braked by the air, then a slow fall
  function confetti(o = {}) {
    const col = ['#ff0f45', '#ffd400', '#00d5ff', '#5cff00', '#ff17e4'], R = A.fx.rnd, u = A.unit(), cx = A.w / 2, cy = A.h * (o.y || 0.41);
    for (let i = 0; i < 250; i++) { const a = R() * 6.283, q = Math.sqrt(R()), k = 7 + R() * 4, wide = R() < 0.12 ? 1.35 : 1, x = Math.cos(a) * q, y = Math.sin(a) * q, fall = u * (0.55 + R() * 0.8);
      A.fx.add({ img: 'vfx_level_complete_' + i % 4, c: col[(i * 7 + (i >> 2)) % 5], x: cx + x * A.w * 0.16, y: cy + y * A.w * 0.16, vx: x * A.w * 0.47 * wide * k, vy: y * A.h * 0.31 * wide * k, drag: k, g: fall * k, r: R() * 6.283, vr: (R() - 0.5) * 7, tum: 3 + R() * 6, tp: R() * 6, s: u * (0.12 + R() * 0.09), life: 4.2 + R() * 2.4, s0: 1, s1: 1, solid: true }); }
  }
  function results(pay, t0) {
    const el = res = K.build('LevelCompletedPopup'); A.L.popups.appendChild(el); const q = el.q, card = q('pnl_base'), head = q('HeaderText'), tap = q('txt_tap_to_continue'); q('pnl_weekly_progress').hidden = true; q('vfx_level_complete').hidden = true; /* the title and the hint stay in place while the card grows */ [[head, 8, 805.3, 1100, 389.4], [tap, 0, -912.4, 756.5, 186.6]].forEach(([e, x, y, w, h]) => { e.style.cssText += `;left:calc(50% + ${x - w / 2}px);bottom:calc(50% + ${y - h / 2}px);width:${w}px;height:${h}px`; e._size = [w, h]; el.appendChild(e); }); head._tf = 'translate(0,-42px)'; A.set(head, {}); K.warp(head, t('well_done'), 30); K.text(tap, t('tap_to_continue'));
    const box = q('pnl_rewards'), num = []; [['coins', 'dynamic_reward_coin'], ['hexes', 'dynamic_reward_hexa']].forEach(([k, s]) => { const r = K.build('LevelCompleteRewardView'); r.style.cssText += ';position:relative;inset:auto;width:230px;height:183.37px;flex:none'; r._size = [230, 183]; const i = r.q('img_icon'); K.img(i, s); box.appendChild(r); { const e = r.q('txt_amount'); e.style.cssText += ';left:0;width:100%;bottom:22px;height:60px'; K.one(e); K.text(e, '0'); } num.push([r.q('txt_amount'), pay ? pay[k] : 0]); });
    card.hidden = !pay; const letters = [...head.querySelectorAll('b')]; letters.forEach(b => { b._tf = b.style.transform; b.style.visibility = 'hidden'; }); A.set(card, { s: 0.01 }); A.set(tap, { a: 0 }); const N = t('well_done').length;
    for (let i = 0; i < N; i++) A.after(t0 + i / 30, () => letters.forEach(b => { if (+b.dataset.k === i) { b.style.visibility = ''; A.anim(b, { s: 1 }, 0.13, { from: { s: 0.35 }, ease: 'outBack' }); } }));
    A.anim(card, { s: 1 }, 0.25, { delay: t0 + 0.25, ease: 'outBack' }); num.forEach(([e, v]) => { A.after(t0 + 0.25, () => { A.count(e, 0, v, 0.45); if (v) Snd.play('coin', { volume: 0.5 }); }); }); A.anim(tap, { a: 1 }, 0.2, { delay: t0 + 0.5 }); let on = true; const pulse = () => { if (!on || res !== el) return; A.anim(tap, { s: 1.05 }, 0.7, { ease: 'inOutQuad', done: () => A.anim(tap, { s: 1 }, 0.7, { ease: 'inOutQuad', done: pulse }) }); }; A.after(t0 + 1, pulse);
    const cover = document.createElement('div'); cover.className = 'dim'; cover.style.inset = '-400px'; el.appendChild(cover); A.after(t0 + 0.7, () => { if (res !== el) return; P.next = cover; A.tap(cover, () => { on = false; if (state !== 'won') return; state = 'off'; toHome({ pay, from: n }); A.after(0.15, () => { el.remove(); if (res === el) res = null; }); }, { press: false }); });
  }

  // ---- lose
  function lose() {
    B.hideTray(0.2); A.anim(hud.q('pnl_bottom'), { y: 420 }, 0.25, { ease: 'inBack' }); Snd.play('lose'); Snd.music(null);
    if (!lost) bookFail(); const count = lost.count; W.Popups.outOfSpace({ count, play: resume, quit: () => W.Popups.sure({ play: true, count, quit: t('quit'), onPlay: resume, back: lose2, yes: failed }) });
  }
  const lose2 = () => { if (state === 'lost') lose(); };
  function failed() { const goals = sim.goals.map(g => ({ icon: ICON[g.type], ok: g.left <= 0 })); lost = null; W.Popups.failed({ goals, again, close: () => toHome() }); }
  function resume() { // Play On: 100 coins were paid by the popup
    const r = sim.playOn(lost.f); if (lost.life) Sv.giveLife(); lost = null; state = 'play'; save(); refreshHud(); Snd.play('resume'); Snd.music('gameplay'); wait = 1.5; dirty = true; A.anim(hud.q('pnl_bottom'), { y: 0 }, 0.3, { ease: 'outBack' });
    r.gone.forEach((g, i) => { const p = B.cellPx(g.cell, 0.3 + g.stack.length * 0.13), m = document.createElement('i'); m.className = 'pic'; m.style.cssText = `left:${p.x / A.k - 95}px;top:${p.y / A.k - 86}px;width:190px;height:172px;right:auto;bottom:auto;background:url(art/level_fail_mark.png) center/100% 100%`; A.L.hud.appendChild(m); const a = document.createElement('i'); a.className = 'pic'; a.style.cssText = `left:${p.x / A.k - 40}px;top:${p.y / A.k - 170}px;width:80px;height:166px;right:auto;bottom:auto;background:url(art/level_fail_arrow.png) center/100% 100%`; A.L.hud.appendChild(a); A.anim(m, { s: 1, a: 1 }, 0.2, { delay: i * 0.05, from: { s: 1.8, a: 0 }, ease: 'outBack' }); A.anim(a, { y: 0, a: 1 }, 0.22, { delay: 0.12 + i * 0.05, from: { y: -500, a: 0 }, ease: 'inQuad' }); A.after(0.45 + i * 0.05, () => [m, a].forEach(x => A.anim(x, { s: 0.3, a: 0 }, 0.2, { done: () => x.remove() }))); });
    const d = B.removeStacks(r.gone); wait = d; A.after(d, () => { if (sim) B.dealTray(sim.tray, 0); }); wait = d + 0.3;
  }

  // ---- start of a level
  function goalsCard(done, cut) {
    const s = W.Popups.goals(sim.goals.map(g => ({ icon: ICON[g.type], n: g.left }))), base = s.q('pnl_base'), my = sim; if (cut) A.set(s.dim, { a: 1 }); A.set(base, { s: 0.25, a: 1 }); A.anim(base, { s: 1.3 }, 0.25, { ease: 'outQuad', done: () => A.anim(base, { s: 1 }, 0.25, { ease: 'inOutQuad' }) }); Snd.play('intro'); hudIn(0.26, 0.12); A.after(0.12, () => { if (sim) B.dealTray(sim.tray, 0.1); });
    A.after(1.45, () => { A.anim(base, { s: 0.85, y: 70 }, 0.2, { ease: 'inOutQuad', done: () => { if (sim !== my || !hud) return; const g = A.at(hud.q('pnl_layout')), c = A.at(base); Snd.play('outro'); A.anim(base, { y: 70 + (g.y - c.y) / A.k, x: (g.x - c.x) / A.k, s: 0.2, a: 0 }, 0.35, { ease: 'inQuad', done: () => { s.open = false; s.box.remove(); A.popups.splice(A.popups.indexOf(s) >>> 0, 1); if (sim !== my) return; sim.goals.forEach(x => { if (x.left > 0) showGoal(x.type, x.left); }); done(); } }); A.anim(s.dim, { a: 0 }, 0.35, { ease: 'linear' }); } }); });
  }
  // new obstacles and boosters are explained once
  function news(done) {
    const seen = Sv.st.seen, list = []; for (const k in BOOST) if (n >= BOOST[k].level && !seen[k]) list.push(k);
    const types = new Set(); sim.cells.forEach(c => { if (c.ob) types.add(c.ob.type); if (c.well) types.add('well'); if (c.curtain) types.add('curtain'); }); Object.keys(INFO).forEach(k => { if (types.has(k) && !seen['o_' + k]) list.push('o_' + k); });
    const next = () => {
      const k = list.shift(); if (!k) { done(); return; }
      if (k.startsWith('o_')) { const o = INFO[k.slice(2)], name = t(o[0]); W.Popups.obstacle({ name, art: o[1], text: o[0] === 'bonus_cell' ? t('bonus_cell_info_text') : t(o[0] + '_intro', `<c=#0167DE>${name}</c>`), ok: () => { seen[k] = 1; Sv.write(); A.after(0.2, next); } }); return; }
      const b = BOOST[k]; W.Popups.unlock({ name: t(b.key), art: b.art, text: t(b.key + '_info_text'), ok: from => { Sv.st.seen[k] = 1; Sv.st[k] += 2; Sv.write(); const e = hud.q(b.node), to = A.at(e); A.fly(k === 'wand' ? 'dynamic_reward_booster_magic_wand' : 'dynamic_reward_booster_refresh', from, to, 2, { size: 46, life: 0.45 }); A.after(0.5, () => { refreshHud(); A.anim(e, { s: 1 }, 0.35, { from: { s: 1.3 }, ease: 'outBack' }); Snd.play('take'); next(); }); } });
    }; next();
  }
  function begin() { state = 'play'; dirty = true; idle = 0; if (n === 1 && !sim.moves && !Sv.st.seen.drag) { const c = sim.cells.find(x => x.x === 3 && x.y === 2); A.after(0.1, () => { if (state === 'play' && c && sim.canPlace(c.i)) showHint(2, c.i, true); }); } }

  const P = W.Play = {
    pauses: true, get sim() { return sim; }, get state() { return state; }, get settled() { return state === 'play' && !dirty && wait <= 0; }, get wait() { return wait; }, get hint() { return hint; }, placeAt, useWand, booster, buy, openGear, closeGear, lose, get gear() { return gear; }, get hud() { return hud; }, get wandMode() { return wandMode; }, refreshHud, BOOST, ICON, INFO, get number() { return n; }, results, confetti,
    // everything the next level needs is made ready while home is on screen, so the cut has nothing to wait for
    warm() {
      const m = Sv.st.level, key = m + '.' + Sv.st.area; if (P.warmed === key || sim) return; P.warmed = key; board(); W.Fx.img('levelbg_' + Sv.area().id); Object.values(ICON).forEach(W.Fx.img);
      const s = new W.Sim(m, { seed: 1, fails: 0 }); s.tray = [null, null, null]; B.load(s); B.draw(); A.stage.render(); B.clear(); A.stage.render();
    },
    enter(o = {}) {
      const s = Sv.st; owner = Sv.mode; n = o.n || s.level; board(); A.L.home.hidden = A.L.build.hidden = true; A.L.hud.hidden = false; $('city').style.display = 'none'; $('board').style.display = $('bg').style.display = ''; $('bg').style.backgroundImage = `url(art/levelbg_${Sv.area().id}.png)`;
      if (res) { res.remove(); res = null; } W.Popups.closeAll(); gear = false; P.next = null; wandMode = null; drag = turn = hint = null; wait = 0; dirty = false; chain = 0; goalPos = {}; state = 'intro'; lost = null;
      const run = s.run && s.run.n === n ? s.run : null; sim = run ? W.Sim.from(run.sim) : new W.Sim(n, { seed: o.seed || Math.floor(Math.random() * 4294967295), fails: s.fails }); if (n === 1 && !run) sim.jkl = [2, 1, 0]; if (!run) sim.fillTray(); const tray = sim.tray; sim.tray = [null, null, null]; B.load(sim); sim.tray = tray; save(); buildHud(); Snd.music('gameplay');
      if (o.card === false || n === 1) { hudIn(0.26, 0.14); B.dealTray(sim.tray, 0.25); A.after(0.9, () => news(begin)); } else if (o.cut) goalsCard(() => news(begin), true); else A.after(0.2, () => goalsCard(() => news(begin)));
      return W.Gfx.ready();
    },
    restart() { A.fade(() => A.enter(P, { n }), 0.3); },
    leave() { if (sim && state === 'play') save(); state = 'off'; unhint(); endWand(); if (B) B.clear(); A.L.hud.innerHTML = ''; hud = null; sim = null; if (res) { res.remove(); res = null; } $('board').style.display = $('bg').style.display = 'none'; A.L.hud.hidden = true; },
    step(dt) {
      if (!B || !sim) return; B.step(dt); if (wait > 0) wait -= dt; if (hint) drawHint(dt);
      if (state !== 'play') return; if (dirty && wait <= 0) advance();
      else if (!dirty && wait <= 0 && !drag && !gear && !wandMode && !A.popups.length) { idle += dt; if (!hint && n <= 10 && idle > (n === 1 && (Sv.st.seen.drag || 0) < 3 ? 1.2 : 12)) { const b = B.trayReady() && W.Bot.best(sim, 1); if (b) showHint(b.slot, b.cell, false); else idle = 0; } }
    },
    render() { if (!B || !sim) return; B.draw(); A.stage.render(); },
    down(x, y) {
      if (gear) { closeGear(); return; } if (state !== 'play') return; if (wandMode) { turn = { x, y, wand: true }; return; }
      const k = B.pick(x, y); if (k >= 0 && sim.tray[k] && (free() || hint.slot === k)) { const f = hint && hint.force ? hint : null; unhint(); drag = { k, f }; B.lift(k, x, y); hover = -1; return; }
      turn = { x, y, x0: x, y0: y, cell: B.cellAt(x, y), rot: free() && n > 1 && B.rotStart(x, y) }; idle = 0;
    },
    move(x, y) { if (drag) { const h = B.move(x, y); if (h !== hover && h >= 0) Snd.vibrate(Sv.st.set.vib, 6); hover = h; } else if (turn && turn.rot) B.rotMove(x, y); if (turn) { turn.x = x; turn.y = y; } },
    up(x, y, cancel) {
      if (drag) { const d = drag; drag = null; hover = -1; const c = cancel ? -1 : B.move(x, y); if (d.f && c !== d.f.cell) { B.drop(false); A.after(0.25, () => { if (state === 'play' && !hint) showHint(d.f.slot, d.f.cell, true); }); } else placeAt(d.k, c); idle = 0; return; }
      if (!turn) return; const r = turn; turn = null; if (r.wand) { if (!cancel) useWand(B.cellAt(x, y)); return; } if (r.rot) B.rotEnd(); if (cancel || Math.hypot(x - r.x0, y - r.y0) > 10 || r.cell < 0) return; const c = sim.cells[r.cell]; if (c.ob && c.ob.type === 'coin' && !c.curtain) { Snd.play('tap'); buy(r.cell); }
    },
    back() { toggleGear(); }
  };
})(window.WTH);
