// Frame, clock, motion, touch, popups and full pages. Scenes (home, level) plug into this.
(function (W) {
  'use strict';
  const K = W.Kit, SC = window.SonarCore, Snd = W.Sound, Sv = W.Save, $ = id => document.getElementById(id);
  const tw = SC.createTweens(), ease = SC.ease; let now = 0, lockT = 0; const timers = [], L = {};
  const A = W.App = { L, tw, scene: null, name: '', lang: 'en', popups: [], pages: [], w: 1, h: 1, k: 1, dpr: 1, get now() { return now; } };
  A.t = (key, ...a) => { const s = (W.LOC[A.lang] || W.LOC.en)[key] || W.LOC.en[key] || key; return s.replace(/\{(\d)\}/g, (m, i) => a[i] === undefined ? '' : a[i]); };

  // ---- motion on the game clock; el._a holds the live values
  const put = el => { const a = el._a; el.style.transform = `translate(${a.x.toFixed(2)}px,${a.y.toFixed(2)}px) ${el._tf || ''} rotate(${a.r.toFixed(2)}deg) scale(${a.s.toFixed(4)})`; el.style.opacity = a.a >= 0.999 ? '' : Math.max(0, a.a); };
  const st = el => el._a || (el._a = { x: 0, y: 0, s: 1, r: 0, a: 1 });
  A.set = (el, p) => { if (!el) return el; stop(el, p); Object.assign(st(el), p); put(el); return el; };
  function stop(el, p) { (el._m || []).forEach(m => { if (!m.end && Object.keys(p).some(k => k in m.p)) { m.end = true; m.h.cancel(); } }); el._m = (el._m || []).filter(m => !m.end); }
  A.anim = (el, p, d, o = {}) => {
    if (!el) return; st(el); if (o.from) { Object.assign(el._a, o.from); put(el); }
    const go = () => { stop(el, p); const m = { p, end: false }; m.h = tw.to(el._a, p, d, { ease: o.ease || 'outCubic', onUpdate: () => put(el), onDone: () => { m.end = true; if (o.done) o.done(); } }); el._m.push(m); };
    if (o.delay) A.after(o.delay, go); else go();
  };
  A.after = (t, f, keep) => { const o = { t: now + t, f, keep }; timers.push(o); return { cancel() { o.f = null; } }; };
  A.lock = s => { lockT = Math.max(lockT, now + s); }; A.locked = () => now < lockT;
  A.count = (el, from, to, d, delay = 0) => { el._v = to; K.text(el, K.num(from)); if (from === to) return; const o = { v: from }; A.after(delay, () => tw.to(o, { v: to }, d, { ease: 'outQuad', onUpdate: () => { if (el._v === to) K.raw(el, K.num(o.v)); }, onDone: () => { if (el._v === to) K.text(el, K.num(to)); } })); };

  // ---- layers and size
  function layer(name, ui = true) { const d = document.createElement('div'); d.className = ui ? 'ui' : 'layer'; $('frame').insertBefore(d, $(name === 'home' || name === 'build' || name === 'hud' ? 'fx' : 'fade')); return L[name] = d; }
  A.size = () => {
    const H = window.innerHeight, W0 = window.innerWidth, wide = W0 > 620 && W0 / H > 0.62; const w = Math.round(wide ? H * 0.5 : Math.min(W0, H * 0.62)), h = H, f = $('frame');
    A.w = w; A.h = h; A.dpr = Math.min(3, window.devicePixelRatio || 1); A.left = Math.round((W0 - w) / 2); f.style.cssText = `left:${A.left}px;top:0;width:${w}px;height:${h}px`;
    const k = Math.min(h / 2532, w / 1086); A.k = K.scale = k; K.width = w / k; K.HU = h / k;
    Object.values(L).forEach(d => { if (d.className === 'ui') { d.style.width = K.width + 'px'; d.style.height = K.HU + 'px'; d.style.transform = `scale(${k})`; } });
    A.fx.resize(w, h, A.dpr); A.under.resize(w, h, A.dpr); A.stage.resize(w, h, A.dpr); A.city.resize(w, h, Math.min(2.5, A.dpr)); if (A.onsize) A.onsize();
  };
  A.unit = () => A.h / 9.98;
  // centre of an element in frame pixels
  A.at = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - A.left, y: r.top + r.height / 2, w: r.width, h: r.height }; };

  // ---- touch: one finger at a time, the same path for players and for the QA driver
  let act = null;
  A.tap = (el, fn, o = {}) => { if (!el) return el; el.classList.add('hit'); el._on = fn; el._o = o; return el; };
  A.press = (el, on) => { const t = (el._o && el._o.press) || el; if (el._o && el._o.press === false) return; A.anim(t, { s: on ? 0.93 : 1 }, on ? 0.06 : 0.16, { ease: on ? 'outQuad' : 'outBack' }); };
  A.down = (x, y) => {
    if (act) A.up(x, y, true); if (A.locked()) { act = { dead: true }; return; }
    const top = document.elementFromPoint(x + A.left, y), hit = top && top.closest('.hit'), view = top && top.closest('.view'); act = { x, y, x0: x, y0: y, hit, view: view && view._sc ? view._sc : null, t: now };
    if (act.view) { act.view.v = 0; act.view.hold = true; act.o0 = act.view.o; }
    if (hit && hit._on) A.press(hit, true); if (!hit && !act.view && !(top && top.closest('input')) && A.scene && A.scene.down) { act.scene = true; A.scene.down(x, y); } if (A.onany) A.onany();
  };
  A.move = (x, y) => {
    if (!act || act.dead) return; const dx = x - act.x0, dy = y - act.y0, d = Math.hypot(dx, dy); if (act.scene) { A.scene.move(x, y); act.x = x; act.y = y; return; }
    if (act.view && (act.drag || d > 7)) { const s = act.view, ax = s.h ? 'x' : 'y'; if (!act.drag) { act.drag = true; if (act.hit && act.hit._on) A.press(act.hit, false); act.hit = null; } const p = act[ax]; s.v = 0.6 * s.v + 0.4 * ((ax === 'x' ? x : y) - p) / A.k * 60; s.to(act.o0 + (ax === 'x' ? dx : dy) / A.k, true); }
    else if (d > 26 && act.hit && act.hit._on && !act.off) { act.off = true; A.press(act.hit, false); }
    act.x = x; act.y = y;
  };
  A.up = (x, y, cancel) => {
    const a = act; act = null; if (!a || a.dead) return; if (a.scene) { A.scene.up(x, y, cancel); return; } if (a.view) a.view.hold = false;
    if (a.hit && a.hit._on && !a.off && !a.drag) { A.press(a.hit, false); if (!cancel && document.contains(a.hit)) { const o = a.hit._o || {}; if (o.snd !== 0) { Snd.play(o.snd || 'tap'); Snd.vibrate(Sv.st.set.vib, 10); } a.hit._on(a.hit); } }
  };
  A.cancel = () => { if (act) A.up(act.x || 0, act.y || 0, true); };
  A.tapEl = el => { const p = A.at(el); A.down(p.x, p.y); A.up(p.x, p.y); };
  function listen() {
    const f = $('frame'); let id = null; const P = e => [e.clientX - A.left, e.clientY];
    f.addEventListener('pointerdown', e => { if (id !== null || (e.button || 0) > 0) return; if (e.target.tagName !== 'INPUT') e.preventDefault(); id = e.pointerId; try { f.setPointerCapture(id); } catch (x) { /* synthetic */ } A.down(...P(e)); });
    f.addEventListener('pointermove', e => { if (e.pointerId === id) A.move(...P(e)); });
    f.addEventListener('pointerup', e => { if (e.pointerId === id) { id = null; A.up(...P(e)); } }); f.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; A.up(...P(e), true); } });
    f.addEventListener('wheel', e => { const v = document.elementFromPoint(e.clientX, e.clientY), s = v && v.closest('.view'); if (s && s._sc) s._sc.to(s._sc.o - (e.deltaY || e.deltaX) / A.k); }, { passive: true });
    window.addEventListener('contextmenu', e => e.preventDefault()); window.addEventListener('keydown', e => { if (e.key === 'Escape') A.back(); }); window.addEventListener('blur', A.cancel);
  }
  A.back = () => { if (A.locked()) return; const p = A.popups[A.popups.length - 1], top = A.pages[A.pages.length - 1]; if (top && top.over) { A.tapEl(top.x); return; } if (p) { if (p.x) A.tapEl(p.x); return; } const g = A.pages[A.pages.length - 1]; if (g) { A.tapEl(g.x); return; } if (A.scene && A.scene.back) A.scene.back(); };

  // ---- lists that scroll by finger, with a soft end
  const views = new Set();
  A.scroller = (view, list, o = {}) => {
    const s = { view, list, o: 0, v: 0, hold: false, h: !!o.h, min: 0 }; view.classList.add('view'); view._sc = s; views.add(s);
    s.measure = () => { s.min = Math.min(0, s.h ? view.clientWidth - list.scrollWidth : view.clientHeight - list.offsetHeight); };
    s.to = (v, soft) => { s.o = v > 0 ? (soft ? v * 0.35 : 0) : v < s.min ? (soft ? s.min + (v - s.min) * 0.35 : s.min) : v; A.set(list, s.h ? { x: s.o } : { y: s.o }); }; s.measure(); return s;
  };
  function scrollStep(dt) { views.forEach(s => { if (!s.view.isConnected) { views.delete(s); return; } if (s.hold) return; if (s.o > 0.5 || s.o < s.min - 0.5) { const t = s.o > 0 ? 0 : s.min; s.v = 0; s.o += (t - s.o) * (1 - Math.exp(-dt * 14)); A.set(s.list, s.h ? { x: s.o } : { y: s.o }); } else if (Math.abs(s.v) > 20) { s.o += s.v * dt; s.v *= Math.exp(-dt * 3.2); if (s.o > 0) { s.o = 0; s.v = 0; } if (s.o < s.min) { s.o = s.min; s.v = 0; } A.set(s.list, s.h ? { x: s.o } : { y: s.o }); } }); }

  // ---- popups: dim, spring, close arc. name = prefab
  A.popup = (name, o = {}) => {
    const p = { name, o, open: true }, box = document.createElement('div'); box.className = 'n'; box.style.inset = '0'; L.popups.appendChild(box); p.box = box;
    const dim = p.dim = document.createElement('div'); dim.className = 'dim hit'; dim.style.background = o.dim || 'rgba(3,5,53,.86)'; dim.style.inset = '-400px'; box.appendChild(dim); if (o.dimTap) A.tap(dim, () => p.close(), { press: false, snd: 0 });
    const el = p.el = K.build(name); box.appendChild(el); const q = p.q = el.q, arc = q('HideButtonView') || q('PopupCloseButtonView'); p.main = o.spring ? q(o.spring) : q('pnl_base') || q('pnl_main') || el;
    p.x = q('btn_close'); if (o.noClose && arc) { arc.hidden = true; p.x = null; }
    if (o.init) o.init(p); K.fitAll(el);
    p.close = (then, d = 0.15) => { if (!p.open) return; p.open = false; A.lock(d); A.popups.splice(A.popups.indexOf(p), 1); (o.springs ? o.springs(p) : [p.main]).forEach(e => A.anim(e, { s: 0.6, a: 0 }, d, { ease: 'inQuad' })); if (arc) A.anim(arc, { y: 260 }, d, { ease: 'inQuad' }); A.anim(dim, { a: 0 }, d, { ease: 'linear', done: () => { box.remove(); if (then) then(); } }); if (o.onclose) o.onclose(); };
    if (p.x) A.tap(p.x, () => { if (o.x) o.x(p); else p.close(); }, { snd: 'close' });
    const d = o.d || 0.22; A.anim(dim, { a: 1 }, d * 0.8, { from: { a: 0 }, ease: 'linear' }); (o.springs ? o.springs(p) : [p.main]).forEach(e => A.anim(e, { s: 1, a: 1 }, d, { from: { s: 0.6, a: 0 }, ease: 'outBack' })); if (arc) A.anim(arc, { y: 0 }, d, { from: { y: 260 } });
    A.lock(d * 0.8); if (o.snd !== 0) Snd.play(o.snd || 'open'); A.popups.push(p); return p;
  };
  // full pages slide in sideways; dir -1 = from the left, 1 = from the right
  A.page = (name, dir, o = {}) => {
    const p = { name, open: true }, box = p.box = document.createElement('div'); box.className = 'n hit'; box.style.cssText = 'inset:0;overflow:hidden'; p.over = A.popups.length > 0; (p.over ? L.popups : L.pages).appendChild(box); const el = p.el = K.build(name); box.appendChild(el); p.q = el.q;
    p.x = A.tap(p.q('CloseButton'), () => p.close(), { snd: 'close' }); if (o.init) o.init(p); K.fitAll(el); const w = K.width + 20;
    p.close = then => { if (!p.open) return; p.open = false; A.pages.splice(A.pages.indexOf(p), 1); A.lock(0.32); A.cover(false); A.anim(box, { x: dir * w }, 0.32, { ease: 'inOutQuad', done: () => { box.remove(); if (then) then(); if (o.onclose) o.onclose(); } }); };
    A.anim(box, { x: 0 }, 0.32, { from: { x: dir * w }, done: () => A.cover(true) }); A.lock(0.32); Snd.play('open'); A.pages.push(p); if (o.shown) o.shown(p); return p;
  };
  let covered = false; A.cover = v => { covered = v && A.pages.length > 0; };
  A.toast = str => { if (A.toastEl) A.toastEl.remove(); const t = A.toastEl = K.build('ToastText'); t.style.cssText = 'left:0;width:100%;top:44%;height:260px'; L.toast.appendChild(t); const q = t.q('txt_toast'); q.style.cssText += ';left:60px;right:60px;width:auto;top:0;bottom:0;height:auto'; K.texts(q).forEach(x => { x._one = false; x._t = Object.assign({}, x._t, { fs: 60 }); x.firstElementChild.style.whiteSpace = 'pre-line'; x.style.left = 0; x.style.width = '100%'; }); K.text(q, str); A.anim(t, { a: 1, y: 0 }, 0.18, { from: { a: 0, y: 40 } }); A.after(1.7, () => A.anim(t, { a: 0, y: -40 }, 0.25, { done: () => { if (A.toastEl === t) A.toastEl = null; t.remove(); } }), true); };
  A.shake = el => { const o = { t: 0 }; Snd.play('cancel'); tw.to(o, { t: 1 }, 0.32, { ease: 'linear', onUpdate: () => A.set(el, { x: Math.sin(o.t * Math.PI * 5) * 14 * (1 - o.t) }), onDone: () => A.set(el, { x: 0 }) }); };
  // scenes change behind the game's own loading page: navy pattern with three hex stacks
  A.fade = (mid, d = 0.3, hold = 0.3) => {
    const f = $('fade'); f.innerHTML = ''; const u = document.createElement('div'); u.className = 'ui'; u.style.cssText = `width:${K.width}px;height:${K.HU}px;transform:scale(${A.k})`; const p = K.build('LoadingBackgroundObject'); u.appendChild(p); f.appendChild(u); f.style.pointerEvents = 'auto'; A.lock(d + hold);
    const g = p.q('ForegroundImage'); A.anim(g, { s: 1 }, 0.22, { from: { s: 0.8 }, ease: 'outBack' });
    A.anim(f, { a: 1 }, d / 2, { from: { a: 0 }, ease: 'linear', done: () => { const t0 = now; A.loading++; Promise.resolve(mid()).then(() => { A.loading--; A.after(Math.max(0, hold - (now - t0)), () => { f.style.pointerEvents = ''; A.anim(f, { a: 0 }, d / 2, { ease: 'linear', done: () => { f.innerHTML = ''; } }); }, true); }); } });
  };
  // little pictures that jump out and fly to a counter
  A.fly = (img, from, to, n, o = {}) => { const u = A.unit(); for (let i = 0; i < n; i++) A.fx.fly({ img, x: from.x + (A.fx.rnd() - 0.5) * (o.spread || 60) * A.w / 360, y: from.y + (A.fx.rnd() - 0.5) * (o.spread || 40) * A.w / 360, tx: to.x, ty: to.y, bx: (A.fx.rnd() - 0.5) * A.w * 0.35, by: A.h * 0.04, size: (o.size || 26) * A.w / 360 / u, life: (o.life || 0.6) + i * 0.02, delay: (o.delay || 0) + i * 0.045, s0: 1, s1: 0.8 }); return (o.delay || 0) + (o.life || 0.6); };
  // turning light behind prizes
  A.rays = (host, size, y = 0) => { const r = document.createElement('div'); r.className = 'n rays'; r.style.cssText = `width:${size}px;height:${size}px;left:calc(50% - ${size / 2}px);top:calc(50% - ${size / 2 - y}px);background:url(art/vfx_glow_04.png) center/100% 100% no-repeat;opacity:.9`; for (let i = 0; i < 10; i++) { const b = document.createElement('i'); b.style.cssText = `position:absolute;left:50%;top:50%;width:${size * 0.12}px;height:${size * 0.5}px;margin-left:${-size * 0.06}px;transform-origin:50% 0;transform:rotate(${i * 36}deg);background:url(art/vfx_light_ray.png) center/100% 100% no-repeat;opacity:.55`; r.appendChild(b); } host.insertBefore(r, host.firstChild); r.style.background = `radial-gradient(closest-side,rgba(255,240,170,.75),rgba(255,240,170,0))`; spin.add(r); return r; };
  const spin = new Set();

  // ---- the one game loop
  function step(dt) {
    now += dt; tw.update(dt); for (let i = 0; i < timers.length; i++) if (timers[i].t <= now) { const f = timers[i].f; timers.splice(i--, 1); if (f) f(); }
    scrollStep(dt); spin.forEach(r => { if (!r.isConnected) spin.delete(r); else { r._r = ((r._r || 0) + dt * 24) % 360; r.style.transform = `rotate(${r._r}deg)`; } });
    if (A.scene && !covered && !(A.scene.pauses && A.pages.length)) A.scene.step(dt); else if (A.pages.length) A.fx.update(dt); if (A.onstep) A.onstep(dt);
  }
  function render() { if (A.scene && !covered) A.scene.render(); A.fx.draw(); A.under.draw(); }
  A.clock = SC.createClock({ onStep: step, onRender: render });
  A.enter = (scene, arg) => { A.cancel(); if (A.scene && A.scene.leave) A.scene.leave(); for (let i = timers.length - 1; i >= 0; i--) if (!timers[i].keep) timers.splice(i, 1); A.scene = scene; const r = scene.enter(arg); if (r && r.then) { A.loading++; const d = () => { A.loading--; }; r.then(d, d); } return r; };
  A.loading = 0;
  A.boot = () => {
    A.stage = W.Gfx.createStage($('board')); A.fx = W.Fx.create($('fx'), A.unit); A.under = W.Fx.create($('fx0'), A.unit); A.city = W.City.create($('city')); ['home', 'build', 'hud', 'pages', 'popups', 'toast'].forEach(n => layer(n)); listen(); A.size(); let rs = 0; window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(A.size, 60); });
    Snd.set(Sv.st.set);
  };
})(window.WTH);
