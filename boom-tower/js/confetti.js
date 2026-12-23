// Base Demolish · win celebration particles on a flat overlay canvas (paper, curls, sparkles, side fireworks)
(function (g) {
  "use strict";
  const COL = ["#ffd21a", "#2aa9e8", "#e5207c", "#7b3fd6", "#ff4a2e", "#9fe01c", "#1fc7a8"], R = (a, b) => a + Math.random() * (b - a);
  class Confetti {
    constructor(cv) { this.cv = cv; this.x = cv.getContext("2d"); this.l = []; this.q = []; this.t = 0; this.dirty = false; }
    resize(w, h, d) { this.w = w; this.h = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); }
    burst() { const k = this.w / 360; for (let i = 0; i < 96; i++) { const a = -Math.PI / 2 + R(-0.95, 0.95), v = R(330, 1000) * k; this.l.push({ k: i % 9 === 0 ? 2 : i % 5 === 0 ? 1 : 0, x: this.w * R(0.34, 0.66), y: this.h * R(0.74, 0.82), vx: Math.cos(a) * v * 0.62, vy: Math.sin(a) * v, s: R(6, 13) * k, c: COL[i % 7], r: R(0, 6.3), w: R(-5, 5), f: R(0, 6.3), fw: R(3, 9), t: -R(0, 0.16), L: R(2.4, 3.8), g: 520 * k, d: 0.55 }); } }
    works() { for (let i = 0; i < 6; i++) this.q.push([this.t + i * 0.34, i & 1 ? 0.9 : 0.1, R(0.2, 0.34)]); }
    _boom(fx, fy) { const k = this.w / 360, x = fx * this.w, y = fy * this.h; this.l.push({ k: 3, x, y, vx: 0, vy: 0, s: 58 * k, c: "#ff9a4a", t: 0, L: 0.5, g: 0, d: 1, r: 0, w: 0, f: 0, fw: 0 }); const c = [["#ff4a2e", "#ffd21a"], ["#ff5aa8", "#fff"], ["#ff8a1c", "#ffe98a"]][(Math.random() * 3) | 0]; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + R(-0.08, 0.08), v = R(90, 230) * k; this.l.push({ k: i % 3 ? 4 : 2, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: R(2.4, 4.6) * k * (i % 3 ? 1 : 1.5), c: c[i & 1], r: a, w: 0, f: 0, fw: 0, t: 0, L: R(0.6, 1.1), g: 90 * k, d: 0.12 }); } }
    clear() { this.l.length = this.q.length = 0; }
    frame(dt) {
      this.t += dt; while (this.q.length && this.q[0][0] <= this.t) { const q = this.q.shift(); this._boom(q[1], q[2]); if (this.onBoom) this.onBoom(); }
      const X = this.x; if (!this.l.length) { if (this.dirty) { X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, this.cv.width, this.cv.height); this.dirty = false; } return; } this.dirty = true;
      X.setTransform(this.d, 0, 0, this.d, 0, 0); X.clearRect(0, 0, this.w, this.h);
      for (let i = this.l.length - 1; i >= 0; i--) { const p = this.l[i]; p.t += dt; if (p.t < 0) continue; if (p.t > p.L || p.y > this.h + 40) { this.l.splice(i, 1); continue; } const d = Math.pow(p.d, dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; if (p.k < 2 && p.vy > 130) p.vy = 130; p.x += p.vx * dt + (p.k < 2 ? Math.sin(p.f) * 26 * dt : 0); p.y += p.vy * dt; p.r += p.w * dt; p.f += p.fw * dt; const a = Math.min(1, (p.L - p.t) * 2.4);
        X.save(); X.translate(p.x, p.y); X.globalAlpha = a; X.fillStyle = p.c;
        if (p.k === 0) { X.rotate(p.r); X.transform(1, 0.25, 0, Math.cos(p.f), 0, 0); if (Math.cos(p.f) < 0) X.globalAlpha = a * 0.8; X.fillRect(-p.s, -p.s * 0.55, p.s * 2, p.s * 1.1); }
        else if (p.k === 1) { X.rotate(p.r); X.strokeStyle = p.c; X.lineWidth = p.s * 0.42; X.lineCap = "round"; X.beginPath(); X.arc(0, 0, p.s * 0.8, 0.3, 2.6 + Math.sin(p.f) * 0.4); X.stroke(); }
        else if (p.k === 2) { const s = p.s * (0.7 + 0.5 * Math.sin(p.t * 14)); X.fillStyle = "#fff"; X.beginPath(); for (let j = 0; j < 8; j++) { const q = j & 1 ? s * 0.24 : s, w = j * Math.PI / 4; X.lineTo(Math.cos(w) * q, Math.sin(w) * q); } X.fill(); }
        else if (p.k === 3) { const u = p.t / p.L, G = X.createRadialGradient(0, 0, 0, 0, 0, p.s * (0.5 + u)); G.addColorStop(0, "rgba(255,240,190,.9)"); G.addColorStop(0.4, "rgba(255,160,70,.45)"); G.addColorStop(1, "rgba(255,120,40,0)"); X.fillStyle = G; X.beginPath(); X.arc(0, 0, p.s * 1.5, 0, 7); X.fill(); }
        else { X.rotate(Math.atan2(p.vy, p.vx)); X.fillRect(-p.s * 3, -p.s / 2, p.s * 4, p.s); }
        X.restore(); }
    }
  }
  g.BDConfetti = Confetti;
})(window);
