// Port of the game's merge choice (Decision.DecisionService): look-ahead over match groups, only the first move is used.
(function (W) {
  'use strict';
  const S = { merge: 900, layered: 20, last: 5, lastSingle: 30, chip: 1000, crate: 12000, ice: 12000, wood: 12000, chicken: 11000, firework: 10000, fireworkHell: 9000, breakBonus: { crate: 50, wood: 50, firework: 50, ice: 0 }, hellCells: 5, wellStack: -105, genReady: 20000, pair: 10, noEmpty: -1000000, empty: -50, emptyHell: 100, trayTop: 6 };
  const top = s => s[s.length - 1];
  const run = s => { let n = 0; const c = s[s.length - 1]; for (let i = s.length - 1; i >= 0 && s[i] === c; i--) n++; return n; };
  const single = s => run(s) === s.length;
  const LEAF_BUDGET = 2500;

  // info: static board facts for this decision {nb, from[], to[], collect[], place[], front[], ob[]}
  function build(cells, blockedFront) {
    const lock = (c, k) => {
      if (c.curtain > 0) return true;
      return !!c.ob || (!!c.well && k === 'place');
    };
    return {
      nb: cells.map(c => c.nb),
      from: cells.map(c => !lock(c, 'from')), to: cells.map(c => !lock(c, 'to')), collect: cells.map(c => !lock(c, 'collect')),
      place: cells.map((c, i) => !lock(c, 'place') && !blockedFront.has(i)), front: blockedFront,
      ob: cells.map(c => c.curtain > 0 ? null : c.ob), wells: cells.filter(c => c.well && !c.curtain).map(c => c.i)
    };
  }
  const HIT = { crate: 1, ice: 1, wood: 1, chicken: 1, firework: 1 };

  function choose(cells, blockedFront, ctx) {
    const I = build(cells, blockedFront), B0 = cells.map(c => c.s), N = cells.length;
    let moves = [];
    for (const i of ctx.order) if (B0[i].length && I.from[i]) for (const j of I.nb[i]) if (j >= 0 && I.to[j] && B0[j].length && top(B0[j]) === top(B0[i])) moves.push([i, j]);
    if (!moves.length) return null;
    if (moves.length > 8) {
      const cnt = {}; moves.forEach(m => { const c = top(B0[m[0]]); cnt[c] = (cnt[c] || 0) + 1; });
      const cols = Object.keys(cnt).map(Number); cols.sort((a, b) => cnt[b] - cnt[a]);
      const out = []; for (const c of cols) { for (const m of moves) if (out.length < 8 && top(B0[m[0]]) === c) out.push(m); if (out.length >= 8) break; }
      moves = out;
    }
    const seen = new Set(), last = ctx.last; let best = null, bestScore = -Infinity, leaves = 0;

    const facts = B => {
      let empties = 0; for (let i = 0; i < N; i++) if (!B[i].length && I.place[i]) empties++;
      return empties;
    };
    // crowded-board mode is decided once, on the board before the move: free cells + clean stacks of 10 or more that are about to go
    const hell = (() => { let n = facts(B0); for (let i = 0; i < N; i++) if (B0[i].length && I.collect[i] && single(B0[i]) && B0[i].length >= 10) n++; return n < S.hellCells; })();
    function group(B) {
      let bestG = null, bs = 0; const vis = new Uint8Array(N);
      for (const i of ctx.order) {
        if (vis[i] || !B[i].length || !I.from[i]) continue;
        vis[i] = 1; const g = [i], c = top(B[i]);
        for (let k = 0; k < g.length; k++) for (const j of I.nb[g[k]]) if (j >= 0 && !vis[j] && B[j].length && I.to[j] && I.from[j] && top(B[j]) === c) { vis[j] = 1; g.push(j); }
        if (g.length < 2) continue;
        let sc = 0; g.forEach(k => { sc += 10 + (single(B[k]) ? 0 : 1); });
        if (sc > bs) { bs = sc; bestG = g; }
      }
      return bestG;
    }
    function gridPoint(B) {
      let p = 0; const vis = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        if (vis[i] || !B[i].length || !I.from[i]) continue;
        vis[i] = 1; const q = [i], c = top(B[i]);
        for (let k = 0; k < q.length; k++) for (const j of I.nb[q[k]]) if (j >= 0 && !vis[j] && B[j].length && I.from[j] && top(B[j]) === c) { vis[j] = 1; q.push(j); }
        p += (q.length - 1) * 20;
      }
      const e = facts(B); p += 2 * (hell ? e : -e);
      if (last.length && B[last[0]].length) p |= 1;
      return p;
    }
    function applyGroup(B, g, t) {
      const n = B.slice(), c = top(B[t]); let add = 0;
      for (const k of g) if (k !== t) { const r = run(B[k]); n[k] = B[k].slice(0, B[k].length - r); add += r; }
      n[t] = B[t].concat(new Array(add).fill(c)); return n;
    }
    const keyOf = B => B.map(s => s.join('')).join('|');
    // Final score of one line of play, in the original's order: collect first (chips leave, broken obstacles open their cells), then judge what is left.
    function leaf(B, score, first, path) {
      leaves++; let v = score, chips = 0;
      last.forEach((idx, i) => { if (B[idx].length) v += 1 / (i + 1); });
      const A = B.slice(), ob = I.ob.slice(), left = {}; let eggs = ctx.eggs;
      for (const i of ctx.order) {
        if (!B[i].length || !I.collect[i]) continue;
        const r = run(B[i]); if (r < 10) continue;
        const hitWood = {};
        for (const j of I.nb[i]) {
          if (j < 0) continue; const o = ob[j]; if (!o || !HIT[o.type]) continue;
          if (o.type === 'chicken') { if (eggs > 0) { v += S.chicken; eggs--; } continue; }
          const id = o.type === 'wood' ? 'w' + o.id : j; if (hitWood[id]) continue; hitWood[id] = 1;
          if (left[id] === undefined) left[id] = o.type === 'wood' ? ctx.wood[o.id] : o.n; if (left[id] <= 0) continue;
          v += o.type === 'firework' && hell ? S.fireworkHell : S[o.type];
          if (--left[id] <= 0) { ob[j] = null; if (!hell) v += S.breakBonus[o.type]; }
        }
        v += S.chip * r; chips += r; A[i] = B[i].slice(0, B[i].length - r);
      }
      let lifted = false; const veil = i => !lifted || cells[i].curtain > chips;
      const shut = i => cells[i].curtain > 0 ? veil(i) || !!cells[i].ob || cells[i].well : !!ob[i] || cells[i].well;
      const open = i => !A[i].length && !shut(i);
      // colour of the next tray beside the cell the first move left
      const a = first[0];
      if (A[a].length && ctx.tops.includes(top(A[a])) && I.nb[a].some(j => j >= 0 && open(j))) v += S.trayTop;
      for (const w of I.wells) if (A[w].length) v += S.wellStack;
      const front = new Set(I.front);
      for (const i of ctx.order) {
        const o = ob[i]; if (!o || o.type !== 'gen') continue; const f = I.nb[i][o.dir];
        if (f >= 0 && open(f)) { v += S.genReady; if (o.n <= 1) { ob[i] = null; front.delete(f); } }
      }
      lifted = true; for (const i of ctx.order) if (ob[i] && ob[i].type === 'lock' && ob[i].n <= chips) ob[i] = null;
      const loose = i => A[i].length > 0 && (cells[i].curtain > 0 ? !veil(i) && !cells[i].ob : !ob[i]);
      for (let i = 0; i < N; i++) if (loose(i)) for (let d = 0; d < 3; d++) { const j = I.nb[i][d]; if (j >= 0 && loose(j) && top(A[j]) === top(A[i])) v += S.pair; }
      let e = 0; for (let i = 0; i < N; i++) if (open(i) && !front.has(i)) e++;
      v += (e ? 0 : S.noEmpty) + e * (hell ? S.emptyHell : S.empty);
      if (v > bestScore) { bestScore = v; best = first; }
      path.forEach(k => seen.add(k));
    }
    function deeper(B, score, first, path) {
      const g = leaves > LEAF_BUDGET ? null : group(B); if (!g) return leaf(B, score, first, path);
      const facing = [], own = [], rest = [], cap = facts(B) ? 2 : 3;
      for (const t of g) {
        if (!I.to[t]) continue; const near = I.nb[t].filter(j => j >= 0 && I.ob[j]);
        if (near.some(j => I.ob[j].type === 'gen' && I.nb[j][I.ob[j].dir] === t)) facing.push(t);
        else if (near.some(j => HIT[I.ob[j].type] && (I.ob[j].type !== 'chicken' || ctx.eggs))) own.push(t); else if (rest.length < cap) rest.push(t);
      }
      let pick = -1, pv = -Infinity;
      for (const t of rest) { const p = gridPoint(applyGroup(B, g, t)); if (p >= pv) { pv = p; pick = t; } }
      const all = facing.concat(own); if (pick >= 0) all.push(pick);
      const sc = score + S.merge * (g.length - 1);
      // a board that was already judged is not judged again
      for (const t of all) { const n = applyGroup(B, g, t), k = keyOf(n); if (!seen.has(k)) deeper(n, sc, first, path.concat(k)); }
    }
    for (const m of moves) {
      const [a, b] = m; let sc = S.merge + (single(B0[a]) ? 0 : S.layered);
      if (ctx.useLast && last.length && b === last[0]) sc += single(B0[b]) ? S.lastSingle : S.last;
      const r = run(B0[a]), n = B0.slice(); n[a] = B0[a].slice(0, B0[a].length - r); n[b] = B0[b].concat(new Array(r).fill(top(B0[a])));
      deeper(n, sc, m, [keyOf(n)]);
    }
    return best && { from: best[0], to: best[1], score: bestScore };
  }
  W.Decide = { choose, top, run, single, build };
})(window.WTH);
