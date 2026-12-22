// A player for QA and the drag hint: tries every tray stack on every free cell in a copy of the level and scores the result.
(function (W) {
  'use strict';
  const { top, run } = W.Decide;
  function score(s, before) {
    const done = s.goals.reduce((a, g) => a + (g.total - g.left) / g.total, 0) - before.done;
    const e = s.empties().length; let v = done * 6000 + (e < 1 ? -9000 : Math.min(e, 14) * 60 - (e < 4 ? (4 - e) * 500 : 0));
    v += (s.cleared - before.cleared) * 14;
    for (const c of s.cells) {
      if (!s.movable(c)) continue; const t = top(c.s), r = run(c.s); v += r * r * 1.5;
      let layers = 1; for (let i = 1; i < c.s.length; i++) if (c.s[i] !== c.s[i - 1]) layers++; v -= layers * 16;
      for (const j of c.nb) if (j >= 0) { const d = s.cells[j]; if (!d.s.length) { v += 3; continue; } if (!s.movable(d)) continue; let k = d.s.length - 1; while (k >= 0 && d.s[k] === top(d.s)) k--; if (k >= 0 && d.s[k] === t) v += 14; }
    }
    return v;
  }
  function best(sim, width = 5) {
    const before = { done: sim.goals.reduce((a, g) => a + (g.total - g.left) / g.total, 0), cleared: sim.cleared };
    const tryAll = s => {
      const out = [];
      s.tray.forEach((t, slot) => { if (t) for (const i of s.empties()) { const c = s.clone(); c.cancelRefill = true; const st = c.tray[slot]; c.tray[slot] = null; c.cells[i].s = st.slice(); c.touch(i); c.quiet = true; c.resolveQuiet(); out.push({ slot, cell: i, s: c, v: c.goalsDone() ? 1e9 : score(c, before) }); } });
      return out.sort((a, b) => b.v - a.v);
    };
    const first = tryAll(sim); if (!first.length) return null; if (first[0].v >= 1e9 || width < 2) return first[0];
    let pick = first[0], pv = -Infinity;
    for (const f of first.slice(0, width)) { const n = f.s.tray.some(Boolean) ? tryAll(f.s)[0] : null, v = Math.max(n ? n.v : f.v, f.v - 200); if (v > pv) { pv = v; pick = f; } }
    return pick;
  }
  W.Bot = { best };
})(window.WTH);
