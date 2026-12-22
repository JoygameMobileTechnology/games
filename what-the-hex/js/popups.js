// Every popup of the game, filled from its own prefab.
(function (W) {
  'use strict';
  const A = W.App, K = W.Kit, Snd = W.Sound, Sv = W.Save, t = A.t;
  const cap = (p, n, s) => K.text(p.q(n), s), btn = (el, s, fn, o) => { K.text(el.querySelector('[data-n^=txt_]') || el, s); A.tap(el, fn, o); return el; };
  const short = () => A.toast(t('no_connection'));
  // coins missing: the shop opens over the paused level or over home
  const pay = (n, ok, box) => { if (Sv.pay(n)) { ok(); return; } if (box) A.shake(box); A.after(0.25, () => W.Pages.shop()); };
  const PP = W.Popups = {
    pay, closeAll() { A.popups.slice().forEach(p => { p.open = false; p.box.remove(); }); A.popups.length = 0; },
    goals(list) { return A.popup('LevelIntroPopup', { dim: 'rgba(3,5,53,.62)', snd: 0, noClose: true, init(p) { p.q('PopupHeaderText').hidden = p.q('DescriptionText').hidden = true; cap(p, 'SubHeaderText', t('goals')); ['GameplayIntroRewardItemView', 'GameplayIntroRewardItemView (1)', 'GameplayIntroRewardItemView (2)'].forEach((n, i) => { const e = p.q(n), g = list[i]; e.hidden = !g; if (g) { K.img(e.querySelector('[data-n=img_icon]'), g.icon, { asp: 1 }); const a = e.querySelector('[data-n=txt_amount]'); a.style.cssText += ';left:10px;width:130px;bottom:2px;height:60px'; K.one(a); K.text(a, String(g.n)); } }); } }); },
    outOfSpace(o) {
      return A.popup('LevelFailedPopup', { dim: 'rgba(0,0,0,.4)', snd: 0, noClose: true, d: 0.3, springs: p => [p.q('out_of_space_text'), p.q('btn_play_on'), p.q('btn_quit')], init(p) { p.q('btn_rewarded').hidden = true; p.q('pnl_main').style.bottom = '50px'; cap(p, 'out_of_space_text', t('out_of_space')); const b = p.q('btn_play_on'); A.set(b, { x: 0 }); btn(b, t('play_on') + ' <sprite=1> 100', () => pay(100, () => p.close(o.play), b)); K.text(b.querySelector('[data-n=txt_destroy_amount]'), 'x' + o.count); b.querySelector('[data-n=txt_extra_destroy_amount]').hidden = true; A.tap(p.q('btn_quit'), () => p.close(o.quit)); } });
    },
    sure(o) {
      return A.popup('AreYouSurePopup', { d: 0.3, x: p => p.close(o.back), init(p) {
        p.q('regular_content').hidden = false; cap(p, 'PopupHeader', t('are_you_sure')); p.q('pnl_base').querySelectorAll(':scope > [data-n=pnl_drawer]').forEach(x => x); const r = p.q('regular_content'); K.text(r.querySelector('[data-n=PopupDescription]'), t(Sv.unlimited() ? 'are_you_sure_infinite_life_info_text' : 'are_you_sure_info_text')); const am = r.querySelector('[data-n=txt_amount]'); if (am) am.hidden = true;
        const g = p.q('btn_play_on'), q = p.q('btn_retry'); q.hidden = false; btn(q, o.quit, () => p.close(o.yes)); if (o.play) { g.hidden = false; btn(g, t('play_on') + ' <sprite=1> 100', () => pay(100, () => p.close(o.onPlay), g)); K.text(g.querySelector('[data-n=img_destroy_amount_icon]'), 'x' + o.count); q._tf = 'translate(0,262px)'; A.set(q, { x: 0 }); }
      } });
    },
    failed(o) {
      return A.popup('TryAgainPopup', { d: 0.3, x: p => p.close(o.close), init(p) {
        cap(p, 'PopupHeader', t('level_failed')); cap(p, 'PopupDescription', t('try_again_info_text', '<sprite=2>')); ['TryAgainLoseItem', 'TryAgainLoseItem (1)', 'TryAgainLoseItem (2)'].forEach((n, i) => { const e = p.q(n), g = o.goals[i]; e.hidden = !g; if (g) { K.img(e.querySelector('[data-n=img_icon]'), g.icon, { asp: 1 }); K.img(e.querySelector('[data-n=img_check_mark]'), g.ok ? 'ingame_objective_check_mark' : 'ingame_objective_cross', { asp: 1 }); } });
        btn(p.q('PopupButtonGreen'), t('try_again'), () => p.close(o.again));
      } });
    },
    refill(o = {}) {
      let live = true; const P = A.popup('RefillLivesPopup', { d: 0.3, x: p => p.close(() => o.then && o.then(false)), onclose: () => { live = false; }, init(p) {
        const S = Sv.st, q = p.q, inf = Sv.unlimited(); cap(p, 'PopupHeader', t(inf ? 'infinite_lives' : 'refill_lives')); q('RewardedButton').hidden = true; const reg = q('pnl_regen'), un = q('pnl_unlimited'); reg.hidden = !!inf; un.hidden = !inf;
        K.text(reg.querySelector('[data-n=PopupDescription]'), t('refill_lives_info_text')); const show = () => { if (!live) return; Sv.tickLives(); const full = S.lives >= Sv.FULL; for (let i = 1; i <= 5; i++) q('FullHearts').querySelector(`[data-n=img_heart_0${i}]`).hidden = i > S.lives; q('RefillState').hidden = full; q('FullState').hidden = !full; const c = PP.clock(); K.text(p.el.querySelectorAll('[data-n=txt_timer]')[0], c); if (inf) K.text(un.querySelector('[data-n=txt_timer]'), c); A.after(0.5, show); }; show();
        p.el.querySelectorAll('[data-n=txt_clock]').forEach(e => K.text(e, '<sprite=0>')); const go = ok => () => p.close(() => o.then && o.then(ok)); if (inf) { q('SkeletonGraphic (Unlimited Life )').innerHTML = ''; const h = q('SkeletonGraphic (Unlimited Life )'); K.img(h, 'dynamic_reward_unlimited_life', { asp: 1, r: null }); btn(q('ContinueButton'), t('continue'), go(true)); } btn(q('ButtonContinue'), t('continue'), go(true)); cap(p, 'LivesFullText', t('lives_full'));
        btn(q('RefillButton'), t('refill') + ' <sprite=1> 100', () => pay(100, () => { S.lives = Sv.FULL; S.lifeAt = 0; Sv.write(); W.Home.refresh(); for (let i = 1; i <= 5; i++) { const h = q('FullHearts').querySelector(`[data-n=img_heart_0${i}]`); h.hidden = false; A.anim(h, { s: 1 }, 0.25, { delay: i * 0.05, from: { s: 0 }, ease: 'outBack' }); } Snd.play('take'); A.lock(0.7); A.after(0.7, go(true)); }, q('RefillButton')));
      } }); return P;
    },
    clock() { const u = Sv.unlimited(), s = Sv.st, ms = u || Math.max(0, s.lifeAt - Date.now()), x = Math.ceil(ms / 1000), z = n => String(n).padStart(2, '0'); if (u > 86400000 * 99) return '99' + t('day_short'); if (u > 86400000) return Math.floor(x / 86400) + t('day_short') + ' ' + Math.floor(x % 86400 / 3600) + t('hour_short'); return x >= 3600 ? `${Math.floor(x / 3600)}:${z(Math.floor(x % 3600 / 60))}:${z(x % 60)}` : `${z(Math.floor(x / 60))}:${z(x % 60)}`; },
    buy(o) {
      return A.popup('InGameBuyPopup', { init(p) { const q = p.q; q('RewardedButton').hidden = true; cap(p, 'PopupHeader', o.title); cap(p, 'PopupDescription', o.text); ['img_booster_icon_magic_wand', 'img_booster_icon_regeneration', 'img_booster_icon_bonus_cell'].forEach(n => { q(n).hidden = n !== o.art; }); const c = q(o.art).querySelector('[data-n=txt_amount]'); if (c && o.count) K.text(c, o.count); const b = q('BuyButton'); btn(b, `${t('buy')} <sprite=1> ${o.price}`, () => pay(o.price, () => { Snd.play('coin'); p.close(o.ok); }, b)); } });
    },
    unlock(o) {
      return A.popup('BoosterTutorialPopup', { d: 0.35, noClose: true, snd: 'obstacle', init(p) { const q = p.q; cap(p, 'PopupHeader', t('unlocked')); cap(p, 'booster_name_text', o.name); cap(p, 'PopupDescription', o.text); ['img_booster_icon_magic_wand', 'img_booster_icon_regeneration'].forEach(n => { q(n).hidden = n !== o.art; }); A.rays(q('pnl_artworks'), 560); btn(q('ClaimButton'), t('claim'), () => { const from = A.at(q(o.art)); p.close(() => o.ok(from)); }); } });
    },
    obstacle(o) {
      return A.popup('ObstacleInfoPopup', { d: 0.35, snd: 'obstacle', init(p) { const q = p.q; const b = K.build(K.sub('BoosterTutorialPopup', 'ClaimButton'), { keep: true }); b.dataset.n = 'ok'; q('pnl_base').appendChild(b); b.style.bottom = '-150px'; K.warp(q('HeaderText'), o.name, 14); cap(p, 'SubHeaderText', t('new_item_unlocked')); K.text(q('DescriptionText'), o.text); const i = q('img_obstacle_info'); i.style.cssText += ';left:0;right:0;top:0;bottom:0;width:auto;height:auto'; i._size = [750, 750]; K.img(i, o.art, { asp: 1, r: W.SPR[o.art] ? W.SPR[o.art].r : null }); A.rays(q('pnl_artworks'), 1050); btn(b, t('continue'), () => p.close(o.ok, 0.2)); p.ok = b; } });
    },
    message(o) {
      return A.popup('MessageBoxPopup', { x: p => p.close(o.no), init(p) { const q = p.q, two = !!o.yes; cap(p, 'PopupHeader', o.title); q('pnl_artwork_description').hidden = true; const d = q('pnl_text_description'); d.hidden = false; K.text(d, o.text); q('pnl_single_button').hidden = two; q('pnl_double_buttons').hidden = !two; if (two) { btn(q('FirstButton'), t('yes'), () => p.close(o.yes)); const n = btn(q('SecondButton'), t('no'), () => p.close(o.no)); K.img(n.querySelector('[data-n=img_btn_bg]'), 'ui_popup_generic_button_red_bg'); K.img(n.querySelector('[data-n=img_btn_base]'), 'ui_popup_generic_button_red_base'); } else btn(q('PopupButtonGreen'), o.button || t('continue'), () => p.close(o.no)); } });
    },
    needHexes(o) {
      return A.popup('MetaCurrencyPopup', { init(p) { cap(p, 'PopupHeader', t('get_hex_tiles')); cap(p, 'PopupDescription', t('get_hex_tiles_meta_info')); const h = p.q('SkeletonGraphic (WhattheHex - Get Hexa Blocks)'); h._size = [420, 360]; h.style.cssText += ';width:420px;height:360px;left:calc(50% - 210px);bottom:calc(50% - 180px)'; K.img(h, 'dynamic_reward_hexa', { asp: 1 }); A.rays(p.q('pnl_artwork'), 520); const loop = () => { if (!p.open) return; A.anim(h, { y: -14 }, 0.8, { ease: 'inOutQuad', done: () => A.anim(h, { y: 0 }, 0.8, { ease: 'inOutQuad', done: loop }) }); }; A.after(0.3, loop); btn(p.q('ButtonPlay'), t('play_next_level'), () => p.close(o.play)); } });
    },
    // a gift at a build step: one item, tap to claim
    gift(g, done) {
      const it = PP.items(g)[0]; return A.popup('MetaSubstepRewardPopup', { d: 0.35, snd: 'reward', noClose: true, spring: 'pnl_main', init(p) { K.warp(p.q('Headline'), t('rewards'), 22); cap(p, 'tap_to_open_text', t('tap_to_claim')); const i = p.q('img_coin'); K.img(i, it[0], { asp: 1 }); i._size = [211, 220]; K.img(i, it[0], { asp: 1 }); K.text(p.q('RewardAmountText'), it[1]); const r = p.q('RewardItem'); r._tf = 'scale(1.7)'; A.set(r, { s: 1 }); A.rays(p.q('pnl_main'), 1100); A.tap(p.dim, () => { const f = A.at(i); Snd.play('take'); p.close(() => done(f, it[0])); }, { press: false, snd: 0 }); } });
    },
    items: g => [g.coins && ['dynamic_reward_coin', 'x' + g.coins], g.wand && ['dynamic_reward_booster_magic_wand', 'x' + g.wand], g.refresh && ['dynamic_reward_booster_refresh', 'x' + g.refresh], g.life && ['dynamic_reward_unlimited_life', g.life >= 3600 ? g.life / 3600 + t('hour_short') : g.life / 60 + t('minute_short')]].filter(Boolean),
    areaDone(name, g, done) {
      A.popup('AreaCompletedPopup', { dim: 'rgba(3,5,53,.45)', d: 0.35, snd: 'area', noClose: true, spring: 'pnl_main', init(p) { K.warp(p.q('PopupWarpText'), t('area_complete'), 20); cap(p, 'AreaText', name); cap(p, 'txt_tap_to_continue', t('tap_to_continue')); A.rays(p.q('pnl_main'), 1500); W.Play.confetti({ y: 0.4 }); A.tap(p.q('btn_continue'), () => { p.close(() => PP.gifts(g, done)); }, { press: false }); } });
    },
    gifts(g, done) {
      const its = PP.items(g); A.popup('RewardPopup', { d: 0.35, snd: 'reward', noClose: true, spring: 'pnl_main', init(p) { K.warp(p.q('RewardsWarpText'), t('rewards'), 22); cap(p, 'tap_to_open_text', t('tap_to_claim')); p.q('spine').hidden = true; p.q('RewardGridParent').hidden = true; const m = p.q('pnl_main'); A.rays(m, 1300); const row = document.createElement('div'); row.className = 'n'; row.style.cssText = 'left:0;right:0;top:calc(50% - 170px);height:340px;display:flex;justify-content:center;gap:24px'; m.appendChild(row); its.forEach((it, i) => { const r = K.build(K.sub('MetaSubstepRewardPopup', 'RewardItem')); r.style.cssText += ';position:relative;inset:auto;width:211px;height:348px;flex:none'; r._size = [211, 348]; row.appendChild(r); const c = r.querySelector('[data-n=img_coin]'); c._size = [211, 220]; K.img(c, it[0], { asp: 1 }); K.text(r.querySelector('[data-n=RewardAmountText]'), it[1]); A.anim(r, { s: 1 }, 0.3, { delay: 0.2 + i * 0.1, from: { s: 0 }, ease: 'outBack' }); }); A.tap(p.q('OpenRewardButton'), () => { Snd.play('take'); p.close(done); }, { press: false, snd: 0 }); } });
    },
    newArea(next, done) {
      A.popup('NewAreaPopup', { d: 0.35, snd: 'newarea', noClose: true, spring: 'pnl_main', init(p) { const q = p.q, soon = !next; q('NewCoordinatesWarpText').hidden = soon; q('ComingSoonWarpText').hidden = !soon; K.warp(q(soon ? 'ComingSoonWarpText' : 'NewCoordinatesWarpText'), t(soon ? 'coming_soon' : 'new_coordinates'), 20); if (soon) A.set(q('ComingSoonWarpText'), { y: -165 }); cap(p, 'AreaText', soon ? t('coming_soon_info') : t(next.key)); const tv = q('spine_tv'); tv.innerHTML = ''; tv.style.cssText += ';width:780px;height:700px;left:calc(50% - 390px);bottom:calc(50% - 330px)'; const im = document.createElement('div'); im.style.cssText = `position:absolute;inset:0;border-radius:70px;border:26px solid #ffe7c9;box-shadow:0 16px 0 #e98d3a,0 30px 40px rgba(0,0,0,.4);background:url(art/preview_${soon ? 'default' : next.id}.png) center/cover`; tv.appendChild(im); q('ButtonLetsGo').hidden = soon; q('ButtonBackToMenu').hidden = !soon; btn(q('ButtonLetsGo'), t('lets_go'), () => p.close(done)); btn(q('ButtonBackToMenu'), t('back_to_menu'), () => p.close(done)); } });
    },
    note: short
  };
})(window.WTH);
