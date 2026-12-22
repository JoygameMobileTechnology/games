// Short-lived effects on a 2D canvas above the board, drawn with the game's own particle sprites.
(function (W) {
  'use strict';
  const imgs = {}, tints = {};
  function img(n) { if (!imgs[n]) { imgs[n] = new Image(); imgs[n].src = 'art/' + n + '.png'; } return imgs[n]; }
  function tinted(n, c) {
    const i = img(n); if (!i.complete || !i.naturalWidth) return null; if (!c) return i; const k = n + c; if (tints[k]) return tints[k];
    const cv = document.createElement('canvas'); cv.width = i.naturalWidth; cv.height = i.naturalHeight; const x = cv.getContext('2d');
    x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, cv.width, cv.height); return tints[k] = cv;
  }
  function create(canvas, unit) {
    const cx = canvas.getContext('2d'); let list = [], W0 = 1, H0 = 1, dpr = 1, rs = 7, dirty = true;
    const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const add = p => { if (list.length < 700) list.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, r: 0, vr: 0, a: 1, s0: 1, s1: 1, life: 0.5, delay: 0, drag: 0, stretch: 1 }, p)); };
    return {
      rnd, add, img,
      resize(w, h, d) { W0 = w; H0 = h; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); dirty = true; },
      clear() { list = []; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, canvas.width, canvas.height); },
      count: () => list.length,
      burst(o) {
        const u = unit(); for (let i = 0; i < o.n; i++) {
          const a = o.even ? i / o.n * 6.283 + (o.a0 || 0) : (o.a0 || 0) + (rnd() - 0.5) * (o.spread || 6.283), v = (o.v0 + rnd() * (o.v1 - o.v0)) * u;
          add({ img: Array.isArray(o.img) ? o.img[i % o.img.length] : o.img, c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c, x: o.x + Math.cos(a) * (o.r0 || 0) * u, y: o.y - Math.sin(a) * (o.r0 || 0) * u, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, g: (o.g || 0) * u, r: o.align ? -a + Math.PI / 2 : rnd() * 6.283, vr: o.align ? 0 : (rnd() - 0.5) * (o.vr || 0), s: (o.size + rnd() * (o.sizeV || 0)) * u, s0: o.s0 === undefined ? 1 : o.s0, s1: o.s1 === undefined ? 0 : o.s1, life: o.life * (0.75 + rnd() * 0.5), delay: (o.delay || 0) + rnd() * (o.jit || 0), drag: o.drag || 0, add: o.add, stretch: o.stretch || 1, a: o.a || 1 });
        }
      },
      // a sprite that travels to a point, used for goal sparkles and collected obstacles
      fly(o) { add({ img: o.img, c: o.c, x: o.x, y: o.y, s: o.size * unit(), life: o.life, delay: o.delay || 0, to: { x0: o.x, y0: o.y, x1: o.tx, y1: o.ty, bx: o.bx || 0, by: o.by || 0 }, s0: o.s0 || 1, s1: o.s1 === undefined ? 0.6 : o.s1, done: o.done, add: o.add, trail: o.trail, vr: o.vr || 0, stretch: 1, hold: o.hold || 0, solid: true }); },
      ring(x, y, r, c, life = 0.4) { add({ ring: r * unit(), c, x, y, life, s: 1 }); },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]; if (p.delay > 0) { p.delay -= dt; continue; } p.t += dt;
          if (p.t >= p.life) { list.splice(i, 1); if (p.done) p.done(); continue; }
          if (p.to) {
            const k = Math.max(0, (p.t - p.hold) / (p.life - p.hold)), e = k * k * (3 - 2 * k), q = 1 - e, mx = (p.to.x0 + p.to.x1) / 2 + p.to.bx, my = (p.to.y0 + p.to.y1) / 2 + p.to.by;
            p.x = q * q * p.to.x0 + 2 * q * e * mx + e * e * p.to.x1; p.y = q * q * p.to.y0 + 2 * q * e * my + e * e * p.to.y1; p.r += p.vr * dt;
            if (p.trail && rnd() < 0.5) add({ img: 'vfx_star_01', c: p.trail, x: p.x, y: p.y, s: p.s * 0.55, life: 0.3, s0: 1, s1: 0, r: rnd() * 6, stretch: 1 });
          } else { p.vy += p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
          if (p.pose) p.pose(p, p.t);
        }
      },
      // paper keeps turning over (tum), a hammer swings around its handle (pv), top pictures are drawn last
      draw() {
        if (!list.length && !dirty) return; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, canvas.width, canvas.height); dirty = list.length > 0; if (!dirty) return;
        const all = list.some(p => p.top) ? list.filter(p => !p.top).concat(list.filter(p => p.top)) : list;
        for (const p of all) {
          if (p.delay > 0) continue; const k = p.t / p.life;
          if (p.ring) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1 - k; cx.strokeStyle = p.c; cx.lineWidth = 5 * (1 - k); cx.beginPath(); cx.ellipse(p.x, p.y, p.ring * (0.4 + k), p.ring * (0.4 + k) * 0.89, 0, 0, 6.3); cx.stroke(); continue; }
          const im = tinted(p.img, p.c); if (!im) continue;
          const s = p.s * (p.s0 + (p.s1 - p.s0) * k), h = s * im.height / im.width * p.stretch * (p.tum ? 0.12 + 0.88 * Math.abs(Math.cos(p.t * p.tum + p.tp)) : 1), px = p.pv ? p.pv[0] : 0.5, py = p.pv ? p.pv[1] : 0.5; if (s <= 0) continue;
          cx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr); cx.rotate(p.r); cx.globalAlpha = p.a * (p.solid ? 1 : Math.min(1, (1 - k) * 2)); cx.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; cx.drawImage(im, -s * px, -h * py, s, h); cx.globalCompositeOperation = 'source-over';
        }
        cx.globalAlpha = 1;
      }
    };
  }
  W.Fx = { create, img };
})(window.WTH);
