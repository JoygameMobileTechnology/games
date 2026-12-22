// Full pages (shop, leaderboard, area map, level list) and the settings and profile popups. All purchases and rivals are local mocks.
(function (W) {
  'use strict';
  const A = W.App, K = W.Kit, Snd = W.Sound, Sv = W.Save, t = A.t;
  const find = (e, n) => e.querySelector(`[data-n="${n}"]`);
  const put = (host, el, x, y, w, h) => { el.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px;bottom:auto;right:auto`; host.appendChild(el); return el; };
  const make = (prefab, w, h) => K.build(prefab, { size: [w, h] });
  const cut = (prefab, node, w, h) => K.build(K.sub(prefab, node), { size: [w, h] });
  // a clean scrolling list in place of the prefab's layout group
  function listIn(view, insetTop) { view.innerHTML = ''; view.style.overflow = 'hidden'; const l = document.createElement('div'); l.className = 'n'; l.style.cssText = 'left:0;top:0;width:100%'; view.appendChild(l); return l; }

  // ---- shop (prices as recorded, in TRY; buying only hands out the goods)
  const COINS = [[100, '89.99', 100], [500, '334.99', 500], [1000, '659.99', 1000], [2500, '1,299.99', 2500], [6000, '2,889.99', 5000], [12000, '5,249.99', 10000]];
  const BUNDLES = [['explorer', 300, 2, 2, 1, '314.99'], ['adventurer', 750, 4, 4, 2, '629.99'], ['challenger', 2000, 10, 10, 6, '1,309.99'], ['champion', 4000, 20, 20, 18, '2,619.99'], ['legends', 8000, 50, 50, 48, '5,249.99']];
  function shop(o = {}) {
    if (A.pages.some(p => p.name === 'ShopPopup')) return null; let more = !!o.more, sc = null, page = null;
    const sold = (goods, card) => { const s = Sv.st, before = s.coins; Sv.give(goods); Sv.write(); const c = page.q('CoinBar'), from = A.at(card), to = A.at(find(c, 'img_icon')); Snd.play('reward'); if (goods.coins) { A.fly('dynamic_reward_coin', from, to, 8, { size: 28, spread: 90 }); A.after(0.55, () => Snd.play('coin')); A.count(find(c, 'txt_amount'), before, s.coins, 0.5, 0.6); } else Snd.play('take'); W.Home.refresh(); W.Play.refreshHud(); A.toast(t('done')); };
    const buyBtn = (e, price, goods) => { K.text(K.one(find(e, 'PriceText')), 'TRY ' + price); A.tap(find(e, 'btn_buy'), () => sold(goods, e)); };
    const bundle = b => { const e = make('BundleOfferView', 1134, 520), n = b[0]; K.img(find(e, 'img_bg'), n + '_pack_bg'); K.img(find(e, 'upper_part'), n + '_pack_inner_bg'); K.img(find(e, 'img_button_bg'), n + '_pack_button'); const am = e.querySelectorAll('[data-n=amount_text]'); [b[1], b[2], b[3]].forEach((v, i) => K.text(am[i], 'x' + v)); K.text(am[3], b[4] + t('hour_short')); K.text(find(e, 'txt_bundle_name'), n === 'legends' ? 'Legends Pack' : t(n + '_pack')); const g = find(e, 'img_great_deal'); g.hidden = n !== 'legends'; K.text(find(g, 'great_deal_text'), t('best_value_10000').replace(' ', '\n')); buyBtn(e, b[5], { coins: b[1], wand: b[2], refresh: b[3], life: b[4] * 3600 }); return e; };
    const pack = c => { const e = make('PackOfferView', 377, 522); K.img(find(e, 'img_bg'), 'shop_currency_bg_' + c[2]); find(e, 'ribbon_popular').hidden = c[0] !== 500; find(e, 'ribbon_best_value').hidden = c[0] !== 12000; K.text(find(e, 'ribbon_popular'), t('popular_500')); K.text(find(e, 'ribbon_best_value'), t('best_value_10000')); K.text(find(e, 'GoldGainAmountText'), String(c[0])); buyBtn(e, c[1], { coins: c[0] }); return e; };
    page = A.page('ShopPopup', -1, { init(p) {
      const q = p.q, coin = q('CoinBar'); find(coin, 'img_plus').hidden = true; K.img(find(coin, 'img_icon'), 'dynamic_reward_coin'); K.text(find(coin, 'txt_amount'), K.num(Sv.st.coins)); K.text(q('txt_header'), t('shop')); const view = q('Viewport'), btn = q('more_offers_button'); btn.remove(); btn.hidden = false; view.style.top = '0'; const list = listIn(view), W0 = K.width, x3 = (W0 - 380 * 3) / 2 + 1.5, top = 4;
      const fill = anim => {
        list.innerHTML = ''; let y = top; const all = []; (more ? BUNDLES : BUNDLES.slice(0, 2)).forEach(b => { all.push(put(list, bundle(b), (W0 - 1134) / 2, y, 1134, 520)); y += 530; }); y += more ? 66 : 6; (more ? COINS : COINS.slice(0, 3)).forEach((c, i) => { all.push(put(list, pack(c), x3 + (i % 3) * 380, y + Math.floor(i / 3) * 540, 377, 522)); }); y += more ? 1080 : 540;
        if (more) { const e = make('NoAdsOfferView', 1118, 393); K.text(find(e, 'txt_bundle_name'), t('no_ads')); K.text(find(e, 'LifeTime_Text'), t('lifetime')); K.text(find(e, 'txt_bundle_description'), t('remove_ads_info_text_shop')); K.text(K.one(find(e, 'PriceText')), 'TRY 429.99'); A.tap(find(e, 'btn_buy'), () => { Snd.play('take'); A.toast(t('done')); }); all.push(put(list, e, (W0 - 1118) / 2, y + 40, 1118, 393)); y += 480; }
        else { K.text(find(btn, 'PriceText'), t('more_offers')); put(list, btn, (W0 - 680) / 2, y + 14, 680, 213); A.tap(btn, () => { more = true; fill(true); if (sc) { sc.measure(); } }); y += 260; }
        list.style.height = y + 60 + 'px'; K.fitAll(list); if (anim) all.forEach((e, i) => { if (i > 1) A.anim(e, { s: 1, a: 1 }, 0.25, { delay: (i - 2) * 0.03, from: { s: 0.85, a: 0 }, ease: 'outBack' }); });
      }; fill(); sc = p.sc = A.scroller(view, list); A.tap(p.x, () => p.close(), { snd: 'close' });
    }, onclose() { W.Home.refresh(); W.Play.refreshHud(); if (o.then) o.then(); } }); return page;
  }

  // ---- leaderboard (invented rivals; scores of the first seven as recorded)
  const NAMES = ['Sunny', 'Mapleleaf', 'Hexhopper', 'Player204417', 'Kiwi', 'Bluebird', 'Pebble', 'Tango', 'Player731906', 'Clover', 'Ziggy', 'Moonlit', 'Player550281', 'Biscuit', 'Nimbus', 'Pickle', 'Comet', 'Player118093', 'Juniper', 'Waffles'];
  const TOP = { monthly: [[3, 1652], [5, 1650], [6, 1640], [2, 1637], [4, 1617], [1, 1603], [3, 1600]], all_time: [[2, 53848], [5, 53266], [2, 52908], [2, 52705], [1, 52214], [6, 51920], [6, 51749]], weekly: [[4, 212], [2, 208], [6, 201], [3, 197], [1, 190], [5, 188], [2, 184]] };
  function row(r, own) {
    const e = make('LeaderboardPlayerView', 1100, 223.5), look = own ? 'player' : r.rank <= 3 ? 'ranked' : 'regular'; K.img(find(e, 'background_image'), 'leaderboard_player_view_base_' + look); K.img(find(e, 'img_drawer'), 'leaderboard_player_view_drawer_' + look); K.img(find(e, 'score_reward_image'), 'leaderboard_crown_' + (own ? 'player' : 'regular'));
    const b = find(e, 'rank_background_image'), n = find(e, 'txt_rank'); b.hidden = !(r.rank <= 3 && !own); n.hidden = !b.hidden; if (!b.hidden) { K.img(b, 'leaderboard_badge_' + ['first', 'second', 'third'][r.rank - 1]); K.text(find(b, 'RankText'), String(r.rank)); } else K.text(n, String(r.rank)); K.text(find(e, 'txt_name'), r.name); K.text(find(e, 'txt_score'), K.num(r.score)); K.img(find(e, 'AvatarImage'), 'avatar_0' + r.av); K.img(find(e, 'avatar_frame_image'), own ? 'green-frame' : 'blue-frame'); find(e, 'reward_container').hidden = true; if (r.rank <= 3 && !own) { find(e, 'shine_image').hidden = false; const o = K.texts(find(b, 'RankText'))[0].firstElementChild.style; o.color = o.webkitTextStrokeColor = ['#e06300', '#4a8fbd', '#d8401c'][r.rank - 1]; } K.texts(e).forEach(x => { if (/^#000000/.test(x._t.c || '')) x.style.opacity = 0.34; }); return e;
  }
  function leaderboard() {
    let cur = 'monthly', busy = false; const T = ['weekly', 'monthly', 'all_time'], btn = { weekly: 'weekly_button', monthly: 'monthly_button', all_time: 'alltime_button' };
    return A.page('LeaderboardPopup', -1, { init(p) {
      const q = p.q, open = Sv.st.level >= 8, views = {}; K.text(q('HeaderText'), t('leaderboard')); q('scroll_parent').querySelectorAll(':scope>[data-n=weekly_leaderboard_parent],:scope>[data-n=monthly_leaderboard_parent],:scope>[data-n=all_time_leaderboard_parent],:scope>[data-n=alltime_leaderboard_parent]').forEach(e => e.remove()); [...q('scroll_parent').children].forEach(e => { if (e.dataset && /leaderboard_parent$/.test(e.dataset.n || '')) e.remove(); }); const host = q('scroll_parent'), x = (K.width - 1100) / 2;
      T.forEach((id, k) => {
        const v = document.createElement('div'); v.className = 'n'; v.style.cssText = 'left:0;top:0;width:100%;height:100%;overflow:hidden'; host.insertBefore(v, host.firstChild); const list = listIn(v), n = 40; let s = 0; for (let i = 0; i < n; i++) { const d = TOP[id][i]; s = d ? d[1] : Math.max(1, s - (id === 'all_time' ? 90 + (i * 37) % 160 : 2 + (i * 7) % 9)); put(list, row({ rank: i + 1, name: NAMES[(i + k * 7) % 20], av: d ? d[0] : (i * 5 + k) % 6 + 1, score: s }), x, i * 236.5, 1100, 223.5); }
        list.style.height = n * 236.5 + 270 + 'px'; views[id] = v; v._list = list; A.set(v, { x: 0 }); v.hidden = id !== cur;
      });
      const old = q('PlayerView'); if (old) old.remove(); const own = put(q('main').parentElement, row({ rank: '999+', name: Sv.st.name, av: Sv.st.avatar, score: Sv.st.crowns }, true), x, 0, 1100, 223.5); own.style.top = 'auto'; own.style.bottom = '37px'; q('main').parentElement.insertBefore(own, q('pnl_top')); p.own = own;
      const look = () => T.forEach(id => { const b = q(btn[id]), on = id === cur, lk = id === 'weekly' && !open, g = find(b, 'img_button'); g._size = [345, on ? 142 : 117]; g.style.height = g._size[1] + 'px'; K.img(g, on ? 'leaderboard_tab_active' : 'leaderboard_tab_non_active'); A.set(find(b, 'ButtonText'), { y: lk ? 0 : -8 }); const tx = find(b, 'ButtonText'); K.texts(tx).forEach(e => { e._t = Object.assign({}, e._t, { fs: on ? 52 : 37.5 }); }); K.text(tx, t(id)); b.style.zIndex = on ? 1 : 0; const l = find(b, 'pnl_locked'), tm = find(b, 'pnl_timer'); if (l) { l.hidden = !lk; K.text(find(l, 'GenericText'), t('level_number', 8)); K.texts(find(l, 'GenericText')).forEach(e => { e.firstElementChild.style.whiteSpace = 'nowrap'; }); } if (tm) tm.hidden = true; }); look(); p.look = look; q('img_horizontal_line').style.zIndex = 2;
      p.go = id => { if (busy || id === cur) return; const d = T.indexOf(id) > T.indexOf(cur) ? 1 : -1, a = views[cur], b = views[id], w = K.width; cur = id; busy = true; look(); b.hidden = false; if (b._list._sc) b._list._sc.measure(); A.lock(0.32); A.anim(a, { x: -d * w }, 0.32, { ease: 'inOutQuad', done: () => { a.hidden = true; busy = false; } }); A.anim(b, { x: 0 }, 0.32, { from: { x: d * w }, ease: 'inOutQuad' }); b._sc.measure(); A.anim(q(btn[id]), { s: 1 }, 0.25, { from: { s: 0.93 }, ease: 'outBack' }); };
      T.forEach(id => { A.tap(q(btn[id]), () => { if (id === 'weekly' && !open) { A.shake(q(btn.weekly)); A.toast(t('level_number', 8)); return; } p.go(id); }, { press: false }); A.scroller(views[id], views[id]._list); }); A.tap(p.x, () => p.close(), { snd: 'close' });
      p.cur = () => cur; p.me = () => { K.text(find(own, 'txt_name'), Sv.st.name); K.img(find(own, 'AvatarImage'), 'avatar_0' + Sv.st.avatar); };
    }, shown() { // the first visit asks for a name and a picture, once per save (config 47)
      if (Sv.st.seen.profile) return; Sv.st.seen.profile = 1; Sv.write(); A.after(0.34, () => { if (A.pages.length) profile(true); });
    } });
  }

  // ---- map of all areas, first one at the bottom
  function areas() {
    return A.page('AreasTabFullScreenPopup', 1, { init(p) {
      const q = p.q, view = q('Viewport'), list = listIn(view), H = 1080, N = Sv.AREAS.length + 1, s = Sv.st, x = (K.width - 950) / 2; list.style.height = N * H + 400 + 'px';
      for (let i = 0; i < N; i++) {
        const a = Sv.AREAS[i], e = make('AreaTabCardView', 950, 1030), d = a ? Sv.done(i) : 0, st = !a ? 'soon' : i < s.area || (d >= a.steps) ? 'done' : i === s.area ? 'active' : 'locked'; put(list, e, x, 130 + (N - 1 - i) * H, 950, 1030);
        K.img(find(e, 'area_image'), 'preview_' + (a ? a.id : 'default')); K.img(find(e, 'img_ribbon'), 'areas_tab_ribbon_' + st); const nm = K.one(find(e, 'AreaNameText')); K.text(nm, a ? `${i + 1}. ${t(a.key)}` : t('coming_soon')); if (st !== 'active') { const c = { locked: ['#8a8a8a', '#5b4a3f'], done: ['#3fd23a', '#156b12'], soon: ['#3f8dff', '#123f9c'] }[st], x = K.texts(nm); [x[0], x[1]].forEach((l, j) => { const z = l.firstElementChild.style; z.color = c[j]; z.webkitTextStrokeColor = c[j]; }); } find(e, 'pnl_lock').hidden = st !== 'locked'; find(e, 'img_completed_icon').hidden = st !== 'done'; if (st === 'locked') ['area_image', 'pnl_lock'].forEach(n => { find(e, n).style.filter = 'grayscale(1)'; }); const pb = find(e, 'ProgressBarView'); pb.hidden = !a; const ds = find(e, 'PopupDescription'); ds.hidden = !!a; if (!a) { K.text(find(ds, 'txt_description'), t('coming_soon_info')); continue; }
        const f = find(e, 'img_objective_fill'), u = d / a.steps; K.text(find(e, 'txt_progress_amount'), `${d}/${a.steps}`); f.hidden = !d; f.style.left = '10px'; f.style.width = `calc(${Math.max(0.185, u) * 100}% - 10px)`; f.style.bottom = '10px'; f.style.height = 'calc(100% - 20px)';
      }
      const sc = p.sc = A.scroller(view, list); A.after(0, () => { sc.measure(); sc.to(-((N - 1 - s.area) * H + 130 - (view.clientHeight - 1030 - 250))); }); A.tap(p.x, () => p.close(), { snd: 'close' });
    } });
  }

  // ---- all levels, for Full Power only
  function levels() {
    return A.page('ShopPopup', 1, { init(p) {
      const q = p.q; q('CoinBar').hidden = true; K.text(q('txt_header'), A.lang === 'tr' ? 'Bölümler' : 'Levels'); const b0 = q('more_offers_button'); b0.remove(); const view = q('Viewport'), list = listIn(view), C = 5, w = (K.width - 40) / C, h = 176; for (let i = 0; i < Sv.LAST; i++) { const b = cut('ProfilePopup', 'ButtonSave', 200, 150); put(list, b, 20 + (i % C) * w + (w - 200) / 2, 30 + Math.floor(i / C) * h, 200, 150); b.dataset.level = i + 1; const tx = find(b, 'txt_continue'); tx.style.cssText += ';left:10px;right:10px;width:auto;top:0;bottom:14px;height:auto'; K.text(tx, String(i + 1)); A.tap(b, () => { p.close(() => { W.Popups.closeAll(); A.fade(() => A.enter(W.Play, { n: i + 1 }), 0.3); }); }, { snd: 'open' }); }
      list.style.height = Math.ceil(Sv.LAST / C) * h + 120 + 'px'; p.sc = A.scroller(view, list); A.tap(p.x, () => p.close(), { snd: 'close' });
    } });
  }

  // ---- settings
  function settings() {
    return A.popup('SettingsPopup', { spring: 'pnl_settings', init(p) {
      const q = p.q, S = Sv.st.set; [['MusicButton', 'music', 'music'], ['SoundButton', 'sound', 'sound'], ['VibrationButton', 'vib', 'vibration']].forEach(([n, k, key]) => {
        const e = q(n), sl = find(e, 'img_slider'), on = find(e, 'txt_on'), off = find(e, 'txt_off'), base = sl.style.left; K.text(find(e, 'InGameOptionsText'), t(key)); [on, off].forEach(z => A.set(z, { y: 51 })); const x = v => v ? 0 : -120.7; const look = anim => { const v = S[k]; on.hidden = !v; off.hidden = !!v; K.img(sl, v ? 'ui_settings_switch_on' : 'ui_settings_switch_off'); if (anim) A.anim(sl, { x: x(v) }, 0.16, { ease: 'outBack' }); else A.set(sl, { x: x(v) }); }; sl.style.left = `calc(50% + ${60.37 - 86.5}px)`; look();
        A.tap(find(e, 'btn_base'), () => { S[k] = S[k] ? 0 : 1; Sv.write(); Snd.set(S); look(true); if (k === 'vib' && S.vib) Snd.vibrate(1, 40); }, { press: false });
      });
      const sp = q('btn_save_progress'); K.img(find(sp, 'img_bg'), 'settings_button_blue_deactive_bg'); K.img(find(sp, 'img_base'), 'settings_button_blue_deactive_base'); K.img(find(sp, 'img_icon'), 'settings_icon_save_your_progress_deactive'); K.text(find(sp, 'EventText'), t('save_your_progress')); { const z = K.texts(find(sp, 'EventText'))[0].firstElementChild.style; z.color = z.webkitTextStrokeColor = '#6f6f6f'; } K.text(find(q('btn_customer_support'), 'EventText'), t('customer_support'));
      A.tap(sp, () => A.toast(t('no_connection'))); A.tap(q('btn_customer_support'), () => A.toast(t('no_connection'))); [['btn_restore_purchase', 'restore_purchases'], ['btn_terms_of_use', 'terms_of_use'], ['btn_privacy_policy', 'privacy_policy'], ['btn_delete_account', 'delete_account']].forEach(([n, k]) => { const e = q(n), b = find(e, 'InGameOptionsText'); K.text(b, t(k)); A.tap(e, () => { if (k !== 'delete_account') { A.toast(t('no_connection')); return; } W.Popups.message({ title: t('delete_account'), text: t('delete_account_info_text'), yes: () => { Sv.store.reset(); Sv.write(); Snd.set(Sv.st.set); p.close(); W.Home.showArea(true).then(() => A.enter(W.Home, {})); } }); }); });
      // our own extra row: the isolated Full Power save and its level list
      const src = q('btn_terms_of_use'), host = src.parentElement, power = Sv.mode === 'sandbox', add = (name, label, sprite, w, dx, fn) => { const e = K.build(K.sub('SettingsPopup', 'btn_terms_of_use'), { keep: true }); e.dataset.n = name; host.appendChild(e); e.style.width = w + 'px'; e.style.left = `calc(50% + ${dx - w / 2}px)`; e.style.bottom = `calc(${src.style.bottom.replace(/^calc\((.*)\)$/, '$1')} - 112px)`; K.img(find(e, 'img_icon'), sprite); K.text(find(e, 'InGameOptionsText'), label); A.tap(e, fn, { snd: 'open' }); p[name] = e; };
      const swap = m => { p.close(() => A.fade(async () => { setMode(m); await W.Home.showArea(true); await A.enter(W.Home, {}); if (m === 'sandbox') A.after(0.4, levels); }, 0.4)); };
      if (power) { add('btn_levels', A.lang === 'tr' ? 'Bölümler' : 'All Levels', 'settings_icon_terms_of_use', 380, -215, () => p.close(levels)); add('btn_power', A.lang === 'tr' ? 'Maceraya Dön' : 'Back to Campaign', 'settings_icon_restore_purchase', 430, 200, () => swap('campaign')); } else { add('btn_power', 'Full Power / Tam Güç', 'settings_icon_save_your_progress', 520, 0, () => swap('sandbox')); K.img(find(p.btn_power, 'img_icon'), 'settings_icon_save_your_progress', { c: '#e7734b' }); }
    } });
  }
  function setMode(m) { Sv.setMode(m); Snd.set(Sv.st.set); }

  // ---- profile
  // forced = opened by the game itself: a tap beside it does not close it
  function profile(forced) {
    let pick = Sv.st.avatar; return A.popup('ProfilePopup', { dimTap: !forced, init(p) { p.q('pnl_base').classList.add('hit');
      const q = p.q, grid = q('IconContainer'), show = q('UserNameText'), ta = q('Text Area'); K.text(q('PopupHeader'), t('profile')); K.text(find(q('ButtonSave'), 'txt_continue'), t('save')); [...ta.children].forEach(e => { if (e !== show) e.hidden = true; }); if (show.parentElement !== ta) show.hidden = false; show.hidden = false; K.text(show, Sv.st.name);
      const inp = document.createElement('input'); inp.id = 'name'; inp.maxLength = 16; inp.value = Sv.st.name; inp.autocomplete = 'off'; inp.spellcheck = false; inp.style.color = 'transparent'; inp.style.caretColor = '#1272e8'; q('NameInputField').appendChild(inp); inp.addEventListener('input', () => K.text(show, inp.value)); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); }); A.tap(q('InputFieldImage'), () => inp.focus()); p.input = inp;
      grid.innerHTML = ''; grid.style.gridTemplateColumns = 'repeat(3,230px)'; const mark = () => cells.forEach((c, i) => { const on = i + 1 === pick; K.img(c.fr, (on ? 'green' : 'blue') + '-frame'); c.ck.hidden = !on; }); const cells = [1, 2, 3, 4, 5, 6].map(i => { const c = document.createElement('div'); c.className = 'n'; c.style.cssText = 'position:relative;width:230px;height:240px'; const pic = (s, cs) => { const e = document.createElement('div'); e.className = 'n'; e.style.cssText = `background:url(art/${s}.png) center/100% 100% no-repeat;${cs}`; c.appendChild(e); return e; }; pic('frame-leaderboard-shadow', 'left:-22px;top:0;width:274px;height:266px'); pic('avatar_0' + i, 'left:11px;top:16px;width:208px;height:208px;border-radius:64px'); c.fr = document.createElement('div'); c.fr.className = 'n'; c.fr.style.cssText = 'left:-13px;top:-4px;width:256px;height:248px'; c.appendChild(c.fr); K.paint(c.fr, { s: 'blue-frame', r: [186, 183], b: [83, 83, 83, 83], ty: 'sliced' }); c.ck = pic('tick', 'left:164px;top:173px;width:86px;height:79px'); grid.appendChild(c); A.tap(c, () => { pick = i; mark(); A.anim(c.ck, { s: 1 }, 0.25, { from: { s: 0 }, ease: 'outBack' }); }); return c; }); mark();
      A.tap(q('ButtonSave'), () => { const v = inp.value.trim().slice(0, 16); if (v) Sv.st.name = v; Sv.st.avatar = pick; Sv.st.seen.profile = Sv.st.seen.profileTut = 1; Sv.write(); p.close(() => { W.Home.refresh(); const g = A.pages[A.pages.length - 1]; if (g && g.me) g.me(); }); });
    }, onclose() { if (document.activeElement && document.activeElement.id === 'name') document.activeElement.blur(); } });
  }
  W.Pages = { shop, leaderboard, areas, levels, settings, profile, setMode };
})(window.WTH);
