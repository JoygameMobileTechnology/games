// Turns the game's own UI prefabs (data/ui.js) into DOM. Units are the game's canvas units: 2532 high, width follows the screen.
(function (W) {
  'use strict';
  const RAD = 0.2296;
  const svg = (() => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('style', 'position:absolute;width:0;height:0'); document.body.appendChild(s); return s; })();
  const tints = {};
  function tint(c) {
    const h = c.slice(1, 7).toLowerCase(); if (tints[h]) return tints[h]; const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const f = document.createElementNS('http://www.w3.org/2000/svg', 'filter'); f.id = 'tint' + h; f.setAttribute('color-interpolation-filters', 'sRGB'); f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '1'); f.setAttribute('height', '1');
    f.innerHTML = `<feColorMatrix type="matrix" values="${v[0]} 0 0 0 0 0 ${v[1]} 0 0 0 0 0 ${v[2]} 0 0 0 0 0 1 0"/>`; svg.appendChild(f); return tints[h] = `url(#tint${h})`;
  }
  const alphaOf = c => c && c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1, rgb = c => c ? c.slice(0, 7) : '#ffffff';
  const src = s => `url("art/${s}.png")`;

  // nine-slice pictures are drawn into a canvas at device resolution, so no seams show between the slices
  const ro = new ResizeObserver(es => es.forEach(e => slice(e.target)));
  function slice(cv) {
    const im = W.Fx.img(cv._sl.s); if (!im.complete || !im.naturalWidth) { im.addEventListener('load', () => slice(cv), { once: true }); return; }
    const w = cv.clientWidth, h = cv.clientHeight, q = api.scale * (window.devicePixelRatio || 1), S = cv._sl; if (!w || !h) return;
    const Wp = Math.max(1, Math.round(w * q)), Hp = Math.max(1, Math.round(h * q)); if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, Wp, Hp); g.imageSmoothingQuality = 'high';
    const axis = (n, a, b, box) => { if (a + b > n - 2) { const z = (n - 2) / (a + b); a = Math.floor(a * z); b = Math.floor(b * z); } let A = a * S.k * q, B = b * S.k * q; if (A + B > box) { const z = box / (A + B); A *= z; B *= z; } A = Math.round(A); B = Math.round(B); if (box - A - B > 0 && box - A - B < box * 0.05) { A = Math.round(box / 2); B = box - A; } /* a hair-thin middle would show as a notch */ return [[0, a, 0, A], [a, n - a - b, A, box - A - B], [n - b, b, box - B, B]]; };
    const X = axis(im.naturalWidth, S.l, S.r, Wp), Y = axis(im.naturalHeight, S.t, S.b, Hp);
    Y.forEach(y => X.forEach(x => { if (x[1] > 0 && y[1] > 0 && x[3] > 0 && y[3] > 0) g.drawImage(im, x[0], y[0], x[1], y[1], x[2], y[2], x[3], y[3]); }));
  }
  // one picture inside a node; o = {s,r,b,t,ppu,c,ty,asp,pm}
  function paint(el, i) {
    el.querySelectorAll(':scope>i.pic').forEach(x => x.remove());
    const p = document.createElement('i'); p.className = 'pic'; const st = p.style, a = alphaOf(i.c), k = 100 / (i.ppu || 100) / (i.pm || 1);
    if (!i.s) { if (!i.c || i.c.toLowerCase().startsWith('#ffffff')) return p; if (i.add) st.mixBlendMode = 'plus-lighter'; st.background = rgb(i.c); st.opacity = a; if (a === 0) return p; el.insertBefore(p, el.firstChild); return p; }
    const t = i.t, r = i.r || [100, 100];
    if (i.ty === 'sliced' && i.b && i.b.some(Boolean)) {
      let [l, b, rr, tt] = i.b; if (t) { st.left = t[0] * k + 'px'; st.bottom = t[1] * k + 'px'; st.right = (r[0] - t[0] - t[2]) * k + 'px'; st.top = (r[1] - t[1] - t[3]) * k + 'px'; l = Math.max(0, l - t[0]); b = Math.max(0, b - t[1]); rr = Math.max(0, rr - (r[0] - t[0] - t[2])); tt = Math.max(0, tt - (r[1] - t[1] - t[3])); } 
      const cv = document.createElement('canvas'); cv.className = 'cv'; p.appendChild(cv); cv._sl = { s: i.s, l, b, r: rr, t: tt, k }; ro.observe(cv);
    } else if (i.ty === 'tiled') { st.backgroundImage = src(i.s); st.backgroundSize = r[0] * k + 'px ' + r[1] * k + 'px'; st.backgroundPosition = 'left bottom'; }
    else {
      st.backgroundImage = src(i.s); st.backgroundRepeat = 'no-repeat'; st.backgroundSize = '100% 100%';
      const sz = el._size;
      if (i.asp && sz && sz[0] > 0 && sz[1] > 0) { const q = Math.min(sz[0] / r[0], sz[1] / r[1]), w = r[0] * q, h = r[1] * q, ox = (sz[0] - w) / 2, oy = (sz[1] - h) / 2, tr = t || [0, 0, r[0], r[1]]; st.right = st.top = 'auto'; st.left = ox + tr[0] * q + 'px'; st.bottom = oy + tr[1] * q + 'px'; st.width = tr[2] * q + 'px'; st.height = tr[3] * q + 'px'; }
      else if (i.asp) st.backgroundSize = 'contain', st.backgroundPosition = 'center';
      else if (t) { st.left = t[0] / r[0] * 100 + '%'; st.bottom = t[1] / r[1] * 100 + '%'; st.width = t[2] / r[0] * 100 + '%'; st.height = t[3] / r[1] * 100 + '%'; st.right = st.top = 'auto'; }
    }
    if (i.c && rgb(i.c).toLowerCase() !== '#ffffff') st.filter = rgb(i.c) === '#000000' ? 'brightness(0)' : tint(i.c); if (a < 1) st.opacity = a; if (i.add) st.mixBlendMode = 'plus-lighter';
    el.insertBefore(p, el.firstChild); el._pic = i; return p;
  }
  // the font's inline pictures: 0 clock, 1 coin, 2 broken heart, 3 check; <c=#hex>..</c> colours a word
  function rich(s, x) {
    x = String(x).replace(/\\n/g, '\n'); if (!/<(sprite|c)=/i.test(x)) { s.textContent = x.replace(/<[^>]*>/g, ''); return; }
    const deep = s.parentElement && s.parentElement._t && s.parentElement._t.dl > 0.05; s.textContent = ''; let col = null; x.split(/(<[^>]*>)/).forEach(p => { let m; if (!p) return; if ((m = /^<sprite=(\d)>/i.exec(p))) { const i = document.createElement('i'); i.className = 'ic'; i.style.backgroundPosition = -m[1] * 1.3 + 'em 0'; s.appendChild(i); } else if ((m = /^<c=([^>]+)>/.exec(p))) col = m[1]; else if (p[0] === '<') { col = null; } else if (col && !deep) { const b = document.createElement('span'); b.textContent = p; b.style.color = col; s.appendChild(b); } else s.appendChild(document.createTextNode(p)); });
  }
  function textStyle(el, t) {
    el.classList.add('tx'); const s = document.createElement('span'); el.appendChild(s); el._t = t; const st = s.style; rich(s, t.x);
    st.fontSize = t.fs + 'px'; st.letterSpacing = (t.sp || 0) / 100 + 'em'; if (t.ls) st.lineHeight = 1.12 + t.ls / 100;
    const al = t.al || 'upper left'; el.style.justifyContent = /left/.test(al) ? 'flex-start' : /right/.test(al) ? 'flex-end' : 'center'; el.style.alignItems = /upper|top/.test(al) ? 'flex-start' : /lower|bottom/.test(al) ? 'flex-end' : 'center'; st.textAlign = /left/.test(al) ? 'left' : /right/.test(al) ? 'right' : 'center';
    const col = t.c || '#ffffff', dl = t.dl || 0; st.color = col;
    if (t.g) { const top = t.g[0], bot = t.g[2]; if (dl > 0.05) { st.color = bot; st.webkitTextStroke = 2 * RAD * dl + 'em ' + bot; el.dataset.g = bot; } else { st.backgroundImage = `linear-gradient(${top},${bot})`; st.webkitBackgroundClip = 'text'; st.color = 'transparent'; } }
    else if (dl > 0.02) st.webkitTextStroke = 2 * RAD * dl + 'em ' + col; else if (dl < -0.02) st.opacity = 1;
    st.paintOrder = 'stroke fill'; st.strokeLinejoin = 'round';
    const one = el._size ? el._size[1] < t.fs * 1.95 : !/\n/.test(t.x); if (one) { st.whiteSpace = 'nowrap'; st.maxWidth = 'none'; } el._one = one;
  }
  function node(n, parent, size) {
    const el = document.createElement('div'); el.className = 'n'; el.dataset.n = n.n; const s = el.style, r = n.rt, ps = parent && parent._size;
    if (r && r.amin) {
      const a0 = r.amin, a1 = r.amax, pos = r.pos || [0, 0], sz = r.size || [0, 0], pv = r.pivot || [0.5, 0.5];
      el._size = [((a1[0] - a0[0]) * (ps ? ps[0] : 0)) + sz[0], ((a1[1] - a0[1]) * (ps ? ps[1] : 0)) + sz[1]];
      const pct = (v, px) => Math.abs(v) < 1e-5 ? px.toFixed(2) + 'px' : `calc(${(v * 100).toFixed(3)}% + ${px.toFixed(2)}px)`;
      s.left = pct(a0[0], pos[0] - pv[0] * sz[0]); s.bottom = pct(a0[1], pos[1] - pv[1] * sz[1]); s.width = pct(a1[0] - a0[0], sz[0]); s.height = pct(a1[1] - a0[1], sz[1]);
      const tf = []; if (r.rot && (Array.isArray(r.rot) ? r.rot[2] : r.rot)) tf.push(`rotate(${-(Array.isArray(r.rot) ? r.rot[2] : r.rot)}deg)`); if (r.scale) { const q = Array.isArray(r.scale) ? r.scale : [r.scale, r.scale]; if (q[0] !== 1 || q[1] !== 1) tf.push(`scale(${q[0]},${q[1]})`); }
      s.transformOrigin = `${pv[0] * 100}% ${(1 - pv[1]) * 100}%`; if (tf.length) { s.transform = tf.join(' '); el._tf = tf.join(' '); }
    } else { s.inset = '0'; el._size = ps ? ps.slice() : size; }
    if (n.off) el.hidden = true; if (n.i && n.i.en !== 0) paint(el, n.i); if (n.t) textStyle(el, n.t); if (n.m) s.overflow = 'hidden'; if (n.i && n.i.s === 'generic_circle_64px') { const c = n.i, q = c.ty === 'sliced' ? c.b[0] * 100 / (c.ppu || 100) / (c.pm || 1) : 1e4; s.borderRadius = Math.min(q, el._size[0] / 2, el._size[1] / 2) + 'px'; s.overflow = 'hidden'; }
    if (n.l) {
      const l = n.l, p = l.padding || [0, 0, 0, 0], al = l.align || 'upper left'; el.classList.add('lay');
      if (l.k === 'g') { const g = Array.isArray(l.spacing) ? l.spacing : [l.spacing || 0, l.spacing || 0]; s.display = 'grid'; s.gridTemplateColumns = `repeat(${l.constraint || 3},${l.cell[0]}px)`; s.gridAutoRows = l.cell[1] + 'px'; s.columnGap = g[0] + 'px'; s.rowGap = g[1] + 'px'; s.placeContent = 'center'; }
      else { s.display = 'flex'; s.flexDirection = l.k === 'h' ? 'row' : 'column'; s.gap = Math.max(0, l.spacing || 0) + 'px'; if (l.spacing < 0) el.dataset.neg = l.spacing; const X = /left/.test(al) ? 'flex-start' : /right/.test(al) ? 'flex-end' : 'center', Y = /upper/.test(al) ? 'flex-start' : /lower/.test(al) ? 'flex-end' : 'center'; s.justifyContent = l.k === 'h' ? X : Y; s.alignItems = l.k === 'h' ? Y : X; }
      s.boxSizing = 'border-box'; s.padding = `${p[2]}px ${p[1]}px ${p[3]}px ${p[0]}px`.replace(/--?(\d)/g, m => m.length > 1 && m[0] === '-' ? '0' : m);
    }
    el._n = n; return el;
  }
  // build(prefab) -> element with .q(name, index) lookups
  function build(name, opt = {}) {
    const list = Array.isArray(name) ? name : W.UI[name], st = []; let root = null; const W0 = opt.width || api.width;
    list.forEach((n, k) => {
      const par = n.d - list[0].d > 0 ? st[n.d - 1] : null; let m = n; if (!par && !opt.keep) m = Object.assign({}, n, { rt: null, off: 0 });
      const el = node(m, par, opt.size || [W0, api.HU]); if (par) par.appendChild(el); else root = el; st[n.d] = el;
    });
    root.q = (n, i = 0) => root.querySelectorAll(`[data-n="${CSS.escape(n)}"]`)[i] || null; root.dataset.prefab = Array.isArray(name) ? '' : name; ['left', 'right'].forEach(s => root.querySelectorAll('[data-n=img_close_base_' + s + ']').forEach(e => { e.style.width = parseFloat(e.style.width) + 4 + 'px'; if (s === 'right') e.dataset.over = 1; })); return root;
  }
  function sub(name, from) { const l = W.UI[name], i = l.findIndex(n => n.n === from), d = l[i].d; let j = i + 1; while (j < l.length && l[j].d > d) j++; return l.slice(i, j); }
  function texts(el) { return el ? [...(el._t ? [el] : []), ...el.querySelectorAll('.tx')] : []; }
  function text(el, str) { texts(el).forEach(t => { rich(t.querySelector('span'), str); }); fit(el); return el; }
  // shrink a text group until it fits its box, like the game's auto size
  function fit(el) {
    const list = texts(el).filter(t => t.tagName === 'DIV' && t.firstElementChild); if (!list.length) return;
    let k = 1; list.forEach(t => { const s = t.querySelector('span'), fs = t._t.fs; s.style.fontSize = fs + 'px'; const w = t.clientWidth, h = t.clientHeight; if (!w || !s.offsetWidth) return; if (t._one) k = Math.min(k, w / s.offsetWidth); else if (h) { let q = 1; while (q > 0.45 && (s.offsetHeight > h * 1.05 || s.scrollWidth > w + 1)) { q -= 0.05; s.style.fontSize = fs * q + 'px'; } k = Math.min(k, q); s.style.fontSize = fs + 'px'; } });
    if (k < 0.995) list.forEach(t => { t.querySelector('span').style.fontSize = t._t.fs * Math.max(0.3, k) + 'px'; });
  }
  function fitAll(root) { const seen = new Set(); root.querySelectorAll('.tx').forEach(t => { const p = t.parentElement; const g = p && [...p.children].every(c => c.classList.contains('tx') || c.classList.contains('pic')) ? p : t; if (seen.has(g)) return; seen.add(g); fit(g); }); }
  function img(el, name, extra) { const o = Object.assign({}, el._pic || (el._n && el._n.i) || {}, extra || {}); if (name !== o.s) { const m = W.SPR && W.SPR[name]; o.s = name; if (m) { o.r = m.r; o.t = m.t; if (m.b) o.b = m.b; } else { delete o.t; const im = W.Fx.img(name); o.r = im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : o.r; } } return paint(el, o); }
  // letters on an arc: used for the game's warped titles
  function warp(el, str, height) {
    texts(el).forEach(t => {
      const s = t.querySelector('span'), n = str.length, base = t._t; s.innerHTML = ''; s.style.whiteSpace = 'pre'; s.style.display = 'inline-block'; const half = Math.max(120, n * base.fs * 0.27); /* two colours laid over each other: Chrome loses letters of a clipped gradient at small angles */ s.dataset.g = s.dataset.g || s.style.backgroundImage; const cs = base.g && !(base.dl > 0.05) ? s.dataset.g.match(/rgba?\([^)]*\)|#[0-9a-f]+/gi) : null; [...str].forEach((ch, i) => { const b = document.createElement('b'); b.textContent = ch; b.style.fontWeight = 'normal'; b.style.display = 'inline-block'; const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; b.style.transform = `translateY(${(u * u * height).toFixed(1)}px) rotate(${(Math.atan(2 * height * u / half) * 57.3).toFixed(1)}deg)`; if (cs) { b.style.color = b.style.webkitTextFillColor = cs[0]; b.style.position = 'relative'; const m = document.createElement('i'); m.textContent = ch; m.style.cssText = `position:absolute;left:0;top:0;font-style:normal;color:${cs[1]};-webkit-text-fill-color:${cs[1]};-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000);padding:12px;margin:-12px`; b.appendChild(m); } b.dataset.k = i; s.appendChild(b); });
      if (base.g && !(base.dl > 0.05)) s.style.backgroundImage = 'none';
    });
  }
  const show = (el, v) => { if (el) el.hidden = !v; return el; };
  const raw = (el, str) => { texts(el).forEach(t => { t.firstElementChild.tagName === 'SPAN' ? t.firstElementChild.textContent = str : 0; }); };
  const one = el => { texts(el).forEach(t => { t._one = true; const s = t.firstElementChild.style; s.whiteSpace = 'nowrap'; s.maxWidth = 'none'; }); return el; };
  // up to seven digits as they are, larger ones short (never rounded up)
  const num = n => { n = Math.round(n); const f = (d, u) => (Math.floor(n / d * 100) / 100).toString() + u; return n < 1e7 ? String(n) : n < 1e9 ? f(1e6, 'M') : f(1e9, 'B'); };
  const api = W.Kit = { one, num, HU: 2532, raw, width: 1139.4, scale: 1, build, sub, text, texts, fit, fitAll, img, paint, show, warp, node };
})(window.WTH);
