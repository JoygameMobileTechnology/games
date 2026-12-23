// Base Demolish · scripted player used by sonarQA.play("campaign") and the offline winnability check.
// It only returns taps (a world point under the finger); the game handles them like any other tap.
(function (g) {
  "use strict";
  const CAM = { x: 0, y: 13.43, z: -45.1 };
  const len = (a) => Math.hypot(a.x, a.y, a.z), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  function eye(sim, p) { const d = sub(p, CAM), k = 1.6; return sim.raycast(CAM, { x: d.x * k, y: d.y * k, z: d.z * k }); }
  // what a tap at p really does: the finger ray picks a point, the shell flies there and hits the first thing on its way
  function tap(sim, p) { const h = eye(sim, p); if (!h) return null; const a = g.BDSim.aim(h.p), q = sim.path(a.muzzle, a.v); return q ? { tap: h.p, body: q.body, p: q.p, seen: h.body } : null; }
  // bits 0-2 = habits, the rest = a seed for small deterministic changes of mind
  function next(sim, mem, code) {
    const mode = code & 7, seed = code >> 3; if (mem.r === undefined) { mem.r = seed * 7907 + 13; mem.n = {}; } const rnd = () => { mem.r = (mem.r * 1103515245 + 12345) & 0x7fffffff; return mem.r / 0x7fffffff; };
    const alive = sim.enemies.filter((e) => !e.dead); if (!alive.length) return null; let best = null; const HZ = (p) => !!sim.mx && sim.mx.hostages.some((h) => !h.dead && len(sub(h.p, p)) < 2.4), cen = (e) => ({ x: e.p.x, y: e.p.y + e.height * 0.5, z: e.p.z });
    for (const e of alive) {
      const c = cen(e), n = mem.n[e.i] || 0, w = e.half.x * 0.7, hh = e.height; const F = [[0, 0], [0, hh * 0.3], [0, -hh * 0.25], [w, 0], [-w, 0], [w, hh * 0.3], [-w, hh * 0.3], [0, hh * 0.45], [0, -hh * 0.6], [w * 2, 0], [-w * 2, 0], [0, hh * 0.9], [w * 2.4, hh * 0.5], [-w * 2.4, hh * 0.5]];
      for (let i = 0; i < F.length; i++) {
        const t = tap(sim, { x: c.x + F[i][0], y: c.y + F[i][1], z: c.z }); if (!t) continue; if (t.body.kind === "hostage") continue; const isE = t.body.kind === "enemy" && !t.body.dead; let s = isE ? 12 : 0; if (HZ(t.p)) s -= 20; // never aim near a hostage
        for (const o of alive) { const d = Math.max(0, len(sub(cen(o), t.p)) - o.half.x); if (d < 2.6 * sim.heightMult(t.p.y)) s += (1 - d / 2.6) * (isE ? 3 : 2.2); }
        if (!isE && t.body.kind === "piece") { const d = len(sub(c, t.p)); s += 5 - Math.min(5, d) * 0.6 - n * 0.35; for (const o of alive) if (o.support === t.body) s += 2.5 + (mode & 1 ? 2 : 0); if (t.body.loose) s -= 1.2; else if (t.body.whole && t.body.P.pct) s += 0.8; }
        s -= i * 0.01; if (seed) s += rnd() * 3; if (!best || s > best.s) best = { p: t.tap, s, e, k: isE ? "direct" : "cover" };
      }
      if (mode & 2) for (const y of [0.25, 0.5]) { const t = tap(sim, { x: e.p.x, y: Math.max(0.8, e.p.y * y), z: e.p.z }); if (t && t.body.kind === "piece" && t.body.P.pct && !t.body.loose) { let up = 0; for (const o of alive) if (o.p.y > t.p.y + 1 && Math.abs(o.p.x - t.p.x) < 4) up++; const s = 4 + up * 1.6 + (mode & 4 ? 3 : 0) - n * 0.6 + (seed ? rnd() * 3 : 0); if (!best || s > best.s) best = { p: t.tap, s, e, k: "base" }; } }
    }
    const X = sim.mx; if (X) { // level elements: open gates first, then set off TNT / oil / balloons / lifts that carry enemies away
      const near = (p, R) => { let k = 0; for (const o of alive) if (len(sub(cen(o), p)) < R) k++; return k; }, safe = (p) => !X.hostages.some((h) => !h.dead && len(sub(h.p, p)) < 3.2);
      const T = []; for (const G of X.gates) if (G.t === -1 && G.btn && G.btn.alive) T.push([G.btn, 40]);
      for (const t of X.tnt) if (t.live && t.body && t.body.alive) T.push([t.body, 3 + near(t.body.p, (t.d.range || 5) + 1) * 3]);
      for (const B of X.balloons) if (B.live && B.body && B.body.alive) T.push([B.body, 4 + (B.ropes.length ? 3 : 0)]);
      for (const N of X.oil) if (N.live && N.fireAt < 0 && N.body && N.body.alive) T.push([N.body, 2 + near(N.c, 6) * 2.5]);
      for (const L of X.lifts) if (L.btn && L.btn.alive && !mem["lift" + X.lifts.indexOf(L)]) T.push([L.btn, 9, () => (mem["lift" + X.lifts.indexOf(L)] = 1)]);
      for (const A of X.ships) if (A.body && A.body.alive && !A.dead) T.push([A.body, 7]);
      for (const [b, w, done] of T) { if (w < 3 || (best && best.k === "direct" && w < best.s - 6)) continue; for (const o of [[0, 0], [0, 0.4], [0.4, 0], [-0.4, 0], [0, -0.4]]) { const t = tap(sim, { x: b.p.x + o[0], y: b.p.y + o[1], z: b.p.z }); if (!t || t.body !== b || !safe(t.p)) continue; const s = w + (seed ? rnd() * 2 : 0); if (!best || s > best.s) best = { p: t.tap, s, e: alive[0], k: "mech", done }; break; } }
    }
    if (best && best.done) best.done();
    if (best && best.k !== "direct" && best.k !== "mech") mem.n[best.e.i] = (mem.n[best.e.i] || 0) + 1; return best;
  }
  g.BDBot = { next, CAM };
})(typeof window !== "undefined" ? window : globalThis);
