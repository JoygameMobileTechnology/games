// Aim search used by sonarQA campaign replays. It only presses the same inputs a player has: an angle, then release.
(function (G) {
  "use strict";
  const Sim = G.RB_Sim;
  function value(s, w) { let v = 0; for (const it of s.items) if (it.breakable) { const left = it.alive ? it.hp : 0; v += (it.max - left) * (it.type === Sim.VAULT ? 1.6 : it.type === Sim.LOG ? 2 : 1); if (!it.alive) v += w; } if (s.over === "win") v += 1e4; return v; }
  function settle(s, max) { let n = Math.round((max || 14) / Sim.DT); while (n-- > 0 && (s.balls.length || s.burst) && s.over !== "win") s.step(); }
  /** Best angle for the current state, by running the real simulation ahead. */
  function best(sim, n, jitter) {
    const base = value(sim, 1.5); let pick = null;
    for (let i = 0; i < n; i++) {
      const a = -52 + (104 * (i + (jitter || 0.5))) / n; if (!sim.aim(a).valid) continue;
      const s = sim.clone(); if (!s.shoot(a)) continue; settle(s); const v = value(s, 1.5) - base; if (!pick || v > pick.v) pick = { a, v };
    }
    return pick;
  }
  G.RB_Bot = { best, settle, value };
})(typeof window !== "undefined" ? window : globalThis);
