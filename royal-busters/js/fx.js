// Pooled particles drawn into the renderer's sprite batch, plus a light 2D firework layer for the results screen.
(function (G) {
  "use strict";
  const P = [], CAP = 900, r = Math.random; const C = { DOT: 0, SMOKE: 1, SPARK: 2, RING: 3, SQUARE: 4, CONF: 5, BUBBLE: 6, RAY: 7, DROP: 8 };
  const add = (o) => { if (P.length >= CAP) P.shift(); P.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, s0: 30, s1: 30, h: 1, rot: 0, vr: 0, cell: 0, col: [1, 1, 1], a: 1, t: 0, life: 0.4, add: 0, drag: 0, flip: 0 }, o)); };
  const X = {
    C, add, clear() { P.length = 0; }, count: () => P.length,
    draw(b, dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t < 0) continue; const k = p.t / p.life; if (k >= 1) { P.splice(i, 1); continue; } p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)), f = p.flip ? Math.abs(Math.cos(p.t * p.flip)) * 0.85 + 0.15 : 1; b.add(p.x, p.y, 60, s, s * p.h * f, p.rot, p.cell, p.col, p.a * (k < 0.55 ? 1 : (1 - k) / 0.45), p.add); } },
    muzzle(x, y, a, first) { const dx = Math.sin(a), dy = -Math.cos(a); for (let i = 0; i < (first ? 5 : 2); i++) { const q = (r() - 0.5) * 0.9, v = 90 + r() * 170; add({ x: x + dx * 14, y: y + dy * 14, vx: (dx + q * dy) * v, vy: (dy - q * dx) * v, drag: 3, s0: 34, s1: 84 + r() * 34, rot: r() * 6, vr: (r() - 0.5) * 2, cell: C.SMOKE, a: 0.75, life: 0.34 + r() * 0.2 }); } add({ x, y, s0: 70, s1: 120, cell: C.SPARK, col: [1, 0.8, 0.35], life: 0.09, add: 0.8, rot: r() * 6 }); },
    spark(x, y, nx, ny, col, n) { for (let i = 0; i < (n || 3); i++) { const a = Math.atan2(ny, nx) + (r() - 0.5) * 2.2, v = 140 + r() * 260; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 5, s0: 22, s1: 6, cell: C.DOT, col: col || [1, 0.95, 0.7], life: 0.16 + r() * 0.12, add: 0.5 }); } add({ x, y, s0: 26, s1: 58, cell: C.SPARK, col: [1, 1, 0.9], life: 0.1, a: 0.8, add: 0.6 }); },
    cell(x, y, w, h) { add({ x, y, s0: w * 0.95, s1: w * 1.35, h: h / w, cell: C.SQUARE, col: [1, 0.98, 0.88], life: 0.24, a: 0.95, add: 0.3 }); add({ x, y, s0: w * 1.3, s1: w * 0.6, cell: C.DOT, col: [1, 1, 0.92], life: 0.1, a: 0.8, add: 0.4 }); },
    splash(x, y, col, n) { for (let i = 0; i < (n || 9); i++) { const a = r() * 6.28, v = 100 + r() * 300; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 1000, s0: 34, s1: 14, cell: C.DROP, col, life: 0.35 + r() * 0.25 }); } add({ x, y, s0: 40, s1: 130, cell: C.RING, col, life: 0.25, a: 0.8 }); },
    lava(x, y) { for (let i = 0; i < 5; i++) add({ x: x + (r() - 0.5) * 22, y, vx: (r() - 0.5) * 240, vy: -150 - r() * 230, g: 1100, s0: 24, s1: 10, cell: C.DROP, col: [1, 0.62, 0.08], life: 0.35 + r() * 0.15 }); add({ x, y: y + 6, s0: 40, s1: 130, h: 0.45, cell: C.RING, col: [1, 0.85, 0.3], life: 0.4, a: 0.9 }); for (let i = 0; i < 3; i++) add({ x: x + (i - 1) * 16 + (r() - 0.5) * 8, y: y + 6, vy: -26, s0: 8, s1: 26 + r() * 10, cell: C.BUBBLE, col: [1, 0.8, 0.25], t: -0.2 - i * 0.13, life: 0.42 }); },
    boom(x, y, w) { add({ x, y, s0: w * 0.5, s1: w * 1.7, cell: C.DOT, col: [1, 0.85, 0.4], life: 0.22, add: 0.8 }); add({ x, y, s0: w * 0.6, s1: w * 1.9, cell: C.RING, col: [1, 0.95, 0.75], life: 0.36 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + r() * 0.3, v = 200 + r() * 420; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, s0: w * 0.32, s1: w * 0.6, cell: C.SMOKE, col: i % 3 ? [1, 0.93, 0.8] : [1, 0.62, 0.2], a: 0.9, life: 0.4 + r() * 0.3, rot: r() * 6 }); } },
    chips(x, y, n) { for (let i = 0; i < (n || 7); i++) { const a = r() * 6.28, v = 90 + r() * 260; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 1200, s0: 20 + r() * 10, s1: 12, h: 0.55, rot: r() * 6, vr: (r() - 0.5) * 18, cell: C.CONF, col: r() > 0.5 ? [0.86, 0.58, 0.28] : [1, 0.88, 0.66], life: 0.45 + r() * 0.3 }); } },
  };
  // Win moment: two side cannons, then paper raining from the top edge, drawn above the dimmed board.
  X.rain = (cv) => {
    const c = cv.getContext("2d"), W = cv.width, H = cv.height, u = W / 1440, L = [], cols = ["#ff5a1f", "#ffe81a", "#8d1cff", "#cf9dff", "#1e93ff", "#17b53c", "#d8101f", "#22e4e4"]; let t = 0, a = 0, b = 0;
    const put = (x, y, vx, vy, top) => L.push({ x, y, vx, vy, top, k: Math.floor(r() * 3), s: (14 + r() * 11) * u, c: cols[Math.floor(r() * 8)], o: r() * 6.28, w: (r() - 0.5) * 7, f: r() * 6.28, q: 5 + r() * 7, z: r() * 6.28 });
    return (dt) => {
      t += dt; c.clearRect(0, 0, W, H);
      if (t > 0.3 && t < 1.5) for (a += dt * 62; a >= 1; a--) for (const s of [-1, 1]) put(W / 2 + s * 560 * u, 1240 * u, -s * (r() * 760 - 130) * u, -(900 + r() * 1900) * u, 0);
      if (t > 0.62 && t < 3) for (b += dt * (t < 1.7 ? 110 : 34); b >= 1; b--) put(r() * W, -30 * u, (r() - 0.5) * 160 * u, (150 + r() * 330) * u, 1);
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i], d = Math.exp(-1.7 * dt); p.vx *= d; p.vy = p.vy * d + (620 * dt) * u; p.x += (p.vx + Math.sin(p.z += dt * 3) * 60 * u) * dt; p.y += p.vy * dt; p.o += p.w * dt; p.f += p.q * dt; if (p.y > H + 40 * u) { L.splice(i, 1); continue; }
        const y = Math.cos(p.f), s = p.s; c.save(); c.translate(p.x, p.y); c.rotate(p.o); c.scale(1, 0.3 + 0.7 * Math.abs(y)); c.globalAlpha = Math.max(0, Math.min(1, (H * 0.86 - p.y) / (H * 0.3))); c.fillStyle = c.strokeStyle = p.c;
        if (p.k === 0) { c.lineWidth = s * 0.75; c.beginPath(); c.arc(0, s, s * 1.25, -2.5, -0.64); c.stroke(); } else if (p.k === 1) { c.beginPath(); c.moveTo(-s, -s * 0.55); c.lineTo(s * 0.75, -s * 0.8); c.lineTo(s, s * 0.55); c.lineTo(-s * 0.75, s * 0.75); c.fill(); } else { c.lineWidth = s * 0.62; c.lineJoin = "round"; c.beginPath(); c.moveTo(-s, s * 0.5); c.lineTo(-s * 0.2, -s * 0.35); c.lineTo(s * 0.35, s * 0.35); c.lineTo(s, -s * 0.5); c.stroke(); }
        c.restore();
      }
    };
  };
  // Results backdrop: bulb-tipped spokes in two rings, a bright core and a wide halo, several bursts at a time.
  X.fireworks = (cv) => {
    const c = cv.getContext("2d"), W = cv.width, u = W / 1440, B = [], cols = [[90, 235, 255], [255, 158, 226], [120, 225, 255], [205, 228, 255]]; let wait = 0, n = 0;
    const glow = cols.map((k) => { const g = document.createElement("canvas"); g.width = g.height = 128; const q = g.getContext("2d"), d = q.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, `rgba(${k},1)`); d.addColorStop(0.35, `rgba(${k},.42)`); d.addColorStop(1, `rgba(${k},0)`); q.fillStyle = d; q.fillRect(0, 0, 128, 128); return g; });
    const spot = (g, x, y, s, a) => { if (a <= 0.004) return; c.globalAlpha = Math.min(1, a); c.drawImage(g, x - s, y - s, s * 2, s * 2); };
    const born = () => { const m = 18 + Math.floor(r() * 7), R = (150 + r() * 75) * u, S = [], o = r() * 6.283; for (let i = 0; i < m * 2; i++) { const inner = i >= m; S.push({ a: o + (i % m + (inner ? 0.5 : 0)) / m * 6.283 + (r() - 0.5) * 0.12, R: R * (inner ? 0.52 + r() * 0.16 : 0.9 + r() * 0.14), s: 0.8 + r() * 0.5 }); } let x, y, k = 0; do { x = (190 + r() * 1060) * u; y = (180 + r() * 1080) * u; } while (++k < 6 && B.some((b) => b.t < 0.6 && Math.hypot(b.x - x, b.y - y) < 330 * u)); B.push({ x, y, R, S, t: 0, l: 1.15 + r() * 0.35, k: n++ % cols.length }); };
    return (dt, on) => {
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, W, cv.height); if (on && (wait -= dt) <= 0) { born(); wait = n % 3 ? 0.14 + r() * 0.2 : 0.55 + r() * 0.35; } c.globalCompositeOperation = "lighter"; c.lineCap = "round";
      for (let i = B.length - 1; i >= 0; i--) {
        const b = B[i]; b.t += dt; const k = b.t / b.l; if (k >= 1) { B.splice(i, 1); continue; } const g = glow[b.k], col = cols[b.k], e = 1 - Math.pow(1 - Math.min(1, k / 0.62), 3), fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45, drop = k * k * 46 * u;
        spot(g, b.x, b.y, b.R * 2.5, 0.42 * (1 - k)); spot(g, b.x, b.y, b.R * (0.5 + 0.5 * e), 0.95 * Math.max(0, 1 - k * 2.4));
        for (const s of b.S) {
          const x = b.x + Math.cos(s.a) * s.R * e, y = b.y + Math.sin(s.a) * s.R * e + drop, tail = Math.max(0, 1 - k * 1.35) * 0.62, x0 = b.x + Math.cos(s.a) * s.R * e * (1 - tail), y0 = b.y + Math.sin(s.a) * s.R * e * (1 - tail) + drop * 0.8, w = 6.2 * s.s * u * (0.35 + 0.65 * fade), nx = -Math.sin(s.a) * w * 0.5, ny = Math.cos(s.a) * w * 0.5;
          c.globalAlpha = 0.9 * fade; c.fillStyle = `rgb(${col.map((v) => Math.round(v + (255 - v) * 0.35))})`; if (tail > 0.02) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x + nx, y + ny); c.lineTo(x - nx, y - ny); c.fill(); }
          spot(g, x, y, w * 3.4, 0.6 * fade); c.globalAlpha = fade; c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, w * 1.12, 0, 6.283); c.fill();
        }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    };
  };
  G.RB_FX = X;
})(window);
