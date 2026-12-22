// Start: loading picture, first pictures and font, then the first level or home.
(function (W) {
  'use strict';
  const A = W.App, K = W.Kit, Sv = W.Save, t = A.t; let load = null;
  const pics = ['generic_currency_bar_base', 'generic_popup_base', 'ui_popup_generic_base_01', 'ingame_objective_allcolors', 'dynamic_reward_coin', 'dynamic_reward_hexa', 'leaderboard_crown_gold', 'vfx_light_ray', 'vfx_star_01'];
  function loading() {
    load = document.createElement('div'); load.className = 'n hit'; load.style.cssText = 'inset:0;background:#06237a url(art/opening_screen_artwork.png) center/cover no-repeat;z-index:5'; A.L.toast.appendChild(load);
    const line = (str, y, fs, w) => { const e = document.createElement('div'); e.className = 'n'; e.style.cssText = `left:0;width:100%;top:${y / 800 * 100}%;text-align:center;font-size:${fs}px;color:#fff;white-space:nowrap;line-height:1;transform:translateY(-50%);-webkit-text-stroke:${w[0]}px ${w[1]};paint-order:stroke fill;text-shadow:0 ${w[2]}px 0 rgba(0,20,80,.55)`; e.textContent = str; load.appendChild(e); };
    line(t('loading'), 702, 62, [14, '#1167c9', 14]); line(t('loading_text'), 738, 36, [0, '#000', 6]);
    return load;
  }
  const wait = s => new Promise(r => A.after(s, r)), ready = im => im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; });
  async function start(qa) {
    A.boot(); W.Main.loading = loading; loading(); A.clock.start(); const fonts = document.fonts.load('40px "BoldenVan Agave"').catch(() => 0); await fonts; await Promise.all(pics.filter(n => W.SPR[n]).map(n => ready(W.Fx.img(n))));
    if (qa) { window.ready = 1; unload(0); return; }
    const first = Sv.st.level === 1 && !Sv.st.crowns && Sv.mode === 'campaign'; if (first) { await Promise.all([A.enter(W.Play, {}), wait(0.9)]); unload(0.3); } else { await Promise.all([Sv.st.run && Sv.mode === 'campaign' ? A.enter(W.Play, {}) : A.enter(W.Home, {}), wait(0.3)]); unload(0.3); }
    window.ready = 1;
  }
  function unload(d = 0.3) { const l = load; load = null; if (!l) return; A.anim(l, { a: 0 }, Math.max(0.01, d), { ease: 'linear', done: () => l.remove() }); }
  W.Main = { start(qa) { return W.Main.booted = start(qa); }, loading, unload };
})(window.WTH);
