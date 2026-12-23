// Base Demolish · helicopter and drone sequences. Runs on simulation ticks; the scene only draws what is stored here.
(function (g) {
  "use strict";
  const V = (x, y, z) => ({ x, y, z }), lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
  const io = (t) => t * t * (3 - 2 * t), out = (t) => 1 - Math.pow(1 - t, 3), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const HELI = { entry: 1.6, hover: 0.35, turn: 0.65, exit: 1.6, missiles: 2, speed: 25, interval: 0.3, spread: 0.6 }; // rows heli-strike, heli-motion
  const DRONE = { flight: 2.075, strike: 28 };                                                                            // row drone-strike
  const IN = V(13, 21, -22), HOV = V(3.1, 19.6, -20), OUT = V(-15, 24, -14);
  class Boost {
    constructor(sim, on) { this.sim = sim; this.on = on || (() => {}); this.heli = null; this.missiles = []; this.drones = []; }
    get busy() { return !!this.heli || this.missiles.length > 0 || this.drones.length > 0; }
    callHeli() { this.heli = { st: "in", t: 0, p: { ...IN }, yaw: -Math.PI / 2, lean: 0.2, bank: 0, shots: 0, target: null, age: 0 }; this.on("rotor", 1); }
    target(hit) { const h = this.heli; if (!h || h.target) return false; h.target = hit; return true; }
    cancelHeli() { const h = this.heli; if (h && !h.target && h.st !== "out") { h.st = "out"; h.t = 0; h.from = { ...h.p }; h.y0 = h.yaw; } }
    sendDrone(e) { this.drones.push({ e, t: 0, p: V(-2.4, 9.4, -34), p0: V(-2.4, 9.4, -34), yaw: 0, lean: 0, done: false }); this.on("drone", 1); }
    step(dt) {
      const h = this.heli;
      if (h) {
        h.t += dt; h.age += dt; const bob = Math.sin(h.age * 2.4) * 0.16;
        if (h.st === "in") { const k = Math.min(1, h.t / HELI.entry), e = out(k); h.p = mix(IN, HOV, e); h.p.y += bob * e; h.lean = 0.24 * (1 - e); h.yaw = -Math.PI / 2 + 0.5 * io(k); if (k >= 1) { h.st = "hover"; h.t = 0; } }
        else if (h.st === "hover") { h.p = { ...HOV }; h.p.y += bob; h.bank = Math.sin(h.age * 1.7) * 0.05; if (h.target && h.t >= HELI.hover) { h.st = "turn"; h.t = 0; h.y0 = h.yaw; } }
        else if (h.st === "turn") { const k = Math.min(1, h.t / HELI.turn), y1 = Math.atan2(h.target.p.x - HOV.x, h.target.p.z - HOV.z); h.p = { ...HOV }; h.p.y += bob; h.yaw = lerp(h.y0, y1, io(k)); h.bank = Math.sin(k * Math.PI) * 0.28; h.lean = 0.12 * k; if (k >= 1) { h.st = "fire"; h.t = HELI.interval; } }
        else if (h.st === "fire") { h.p = { ...HOV }; h.p.y += bob; if (h.t >= HELI.interval && h.shots < HELI.missiles) { h.t = 0; const s = h.shots++ ? -1 : 1, T = h.target.p, r = () => (this.sim.rnd() - 0.5) * 2 * HELI.spread; const c = Math.cos(h.yaw), n = Math.sin(h.yaw); const p = V(h.p.x + c * s * 1.3 + n, h.p.y - 0.7, h.p.z - n * s * 1.3 + c); this.missiles.push({ p, aim: V(T.x + (h.shots > 1 ? r() : 0), T.y + (h.shots > 1 ? r() : 0), T.z), t: 0 }); h.lean = -0.1; this.on("missile", 1); } if (h.shots >= HELI.missiles && h.t > 0.35) { h.st = "out"; h.t = 0; h.from = { ...h.p }; h.y0 = h.yaw; } }
        else { const k = Math.min(1, h.t / HELI.exit), e = k * k; h.p = mix(h.from, OUT, e); h.yaw = lerp(h.y0, -Math.PI / 2, io(Math.min(1, k * 2))); h.lean = 0.28 * Math.min(1, k * 3); h.bank = 0.2 * Math.sin(k * Math.PI); if (k >= 1) { this.heli = null; this.on("rotor", 0); } }
      }
      for (const m of this.missiles) {
        m.t += dt; const d = dist(m.p, m.aim) || 1, st = HELI.speed * dt, k = 1 / d; m.d = V((m.aim.x - m.p.x) * k, (m.aim.y - m.p.y) * k, (m.aim.z - m.p.z) * k);
        const hit = this.sim.raycast(m.p, V(m.d.x * (st + 0.35), m.d.y * (st + 0.35), m.d.z * (st + 0.35)));
        if (hit) { this.sim.rocket(hit); m.done = true; } else if (d <= st || m.t > 4) { this.sim.rocket({ p: { ...m.aim }, body: { kind: "ground" } }); m.done = true; } else m.p = V(m.p.x + m.d.x * st, m.p.y + m.d.y * st, m.p.z + m.d.z * st);
        if (m.done) this.on("boom", 1);
      }
      this.missiles = this.missiles.filter((m) => !m.done);
      for (const d of this.drones) {
        d.t += dt; const e = d.e, c = V(e.p.x, e.p.y + e.height * 0.55, e.p.z), T1 = DRONE.flight * 0.72, up = V(c.x * 0.55, c.y + 3.6, c.z - 11), o = { ...d.p };
        if (d.t < T1) { const k = io(d.t / T1), a = mix(d.p0, V(d.p0.x * 1.3, d.p0.y + 5, d.p0.z + 6), k), b = mix(V(d.p0.x * 1.3, d.p0.y + 5, d.p0.z + 6), up, k); d.p = mix(a, b, k); d.up = d.p; d.lean = 0.25 * Math.sin(k * Math.PI) + 0.05; }
        else { const k = Math.min(1, (d.t - T1) / (DRONE.flight - T1)); d.p = mix(d.up, c, k * k * (0.4 + 0.6 * k)); d.lean = 0.5; if (k >= 1) { const n = dist(d.up, c) || 1; this.sim.drone(e, V((c.x - d.up.x) / n, 0, (c.z - d.up.z) / n)); d.done = true; this.on("boom", 0.6); } }
        d.yaw = Math.atan2(d.p.x - o.x, d.p.z - o.z + 0.02);
      }
      if (this.drones.some((d) => d.done)) { this.drones = this.drones.filter((d) => !d.done); this.on("drone", this.drones.length ? 1 : 0); }
    }
  }
  g.BDBoost = { Boost, HELI, DRONE };
})(typeof window !== "undefined" ? window : globalThis);
