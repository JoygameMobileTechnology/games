// Rules of one level. Pure state, no drawing: place()/next()/wand() change the state and return what happened, the view plays it.
(function (W) {
  'use strict';
  const { choose, top, run, single } = W.Decide;
  const HITTABLE = ['crate', 'ice', 'wood'];
  // help / neutral / harden percent by fails since the last win (live values of 2026-12-22)
  const odds = f => f >= 5 ? [46, 36, 18] : f >= 3 ? [43, 36, 21] : f === 2 ? [40, 36, 24] : f === 1 ? [40, 33, 27] : [37, 33, 30];
  // Play On: f = fails before this one (config 219 at the moment of losing), have = stacks that can go. Grades 3 and 5 are live values.
  const playOnCount = (f, have) => f >= 5 && have >= 8 ? 8 : f >= 3 && have > 5 ? 6 : 4;

  class Sim {
    constructor(number, opt = {}) {
      this.level = W.Level.get(number); this.number = number; this.rs = (opt.seed || 1) >>> 0; this.fails = opt.fails || 0;
      const L = this.level;
      this.cells = L.cells.map(c => ({ i: c.i, x: c.x, y: c.y, nb: c.nb, s: c.s.slice(), ob: c.ob ? { ...c.ob } : null, well: c.well ? { last: c.s.length ? top(c.s) : -1, combo: 0 } : null, curtain: c.curtain }));
      this.order = L.cells.map(c => c.i).sort((a, b) => L.cells[a].y - L.cells[b].y || L.cells[a].x - L.cells[b].x);
      this.wood = {}; Object.keys(L.machines).forEach(id => { this.wood[id] = { n: L.machines[id].n, total: L.machines[id].n, parts: L.machines[id].parts.slice(), size: L.machines[id].parts.length }; });
      this.goals = L.goals.map(g => ({ type: g.type, left: g.total, total: g.total }));
      this.tray = [null, null, null]; this.trayNo = 0; this.cancelScript = false; this.forceMix = 0;
      this.last = []; this.useLast = false; this.moves = 0; this.cleared = 0; this.ended = null;
      const n = L.phases[0].colors, bag = Array.from({ length: n }, (_, i) => i); this.jkl = [0, 1, 2].map(() => bag.length ? bag.splice(this.int(bag.length), 1)[0] : 0);
      this.cells.forEach(c => { if (c.ob && c.ob.type === 'gen') { c.ob.next = [c.ob.color, c.ob.color, c.ob.color]; } });
    }
    static from(o) { const s = Object.create(Sim.prototype); const d = JSON.parse(JSON.stringify(o)); Object.assign(s, d); s.level = W.Level.get(d.number); return s; }
    toJSON() { const o = { ...this }; delete o.level; return o; }
    clone() { return Sim.from(this.toJSON()); }

    rnd() { this.rs = (this.rs + 0x6D2B79F5) >>> 0; let t = this.rs; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    int(n) { return Math.floor(this.rnd() * n); }
    pick(list, w) { let t = 0; const ws = list.map((x, i) => { const v = w(x, i); t += v; return v; }); let r = this.rnd() * t; for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; } return list[list.length - 1]; }

    // ---- board questions
    fronts() { const s = new Set(); this.cells.forEach(c => { if (c.ob && c.ob.type === 'gen' && !c.curtain) { const f = c.nb[c.ob.dir]; if (f >= 0) s.add(f); } }); return s; }
    canPlace(i, fr) { const c = this.cells[i]; return !!c && !c.s.length && !c.ob && !c.well && !c.curtain && !(fr || this.fronts()).has(i); }
    empties() { const f = this.fronts(); return this.cells.filter(c => this.canPlace(c.i, f)).map(c => c.i); }
    movable(c) { return !c.curtain && c.s.length > 0 && !c.ob; }
    goal(t) { return this.goals.find(g => g.type === t); }
    goalsDone() { return this.goals.every(g => g.left <= 0); }
    phase() { const P = this.level.phases, t = Math.max(1, this.trayNo); return P.find(p => t <= p.last) || P[P.length - 1]; }
    colors() { return Array.from({ length: this.phase().colors }, (_, i) => i); }

    // ---- tray
    fillTray() {
      this.trayNo++;
      const script = this.level.trays[this.trayNo - 1];
      if (script && !this.cancelScript) this.tray = script.map(t => [...t].map(ch => 'jkl'.includes(ch) ? this.jkl['jkl'.indexOf(ch)] : W.Level.LETTERS.indexOf(ch)));
      else this.tray = this.generate();
      return this.tray;
    }
    singleTray() { const c = this.colors(); this.tray = [0, 1, 2].map(() => new Array(5).fill(c[this.int(c.length)])); this.cancelScript = true; return this.tray; }
    shape(ph) {
      const row = this.forceMix > 0 ? 1 : ph.mix, mix = this.level.mix[row - 1];
      const idx = this.pick([0, 1, 2].filter(i => i < ph.layers), i => mix[i]);
      return this.pick(W.GROUPS[this.level.groups[idx]], g => g[1])[0];
    }
    generate() {
      const ph = this.phase(), cols = this.colors(), o = odds(this.fails), r = this.rnd() * 100;
      const mood = r < o[0] ? 'help' : r < o[0] + o[1] ? 'neutral' : 'harden';
      const g = this.clone(); g.resolveQuiet();
      const out = [];
      for (let k = 0; k < 3; k++) {
        const shape = this.shape(ph), hard = mood === 'harden' && !(k === 2 && g.empties().length < 4);
        let layers = null, cell = -1;
        if (mood === 'help') { const h = this.helpColors(g, cols, shape.length); if (h) { layers = h.layers; cell = h.cell; } }
        else if (hard) layers = this.hardColors(g, cols, shape.length);
        if (!layers) layers = this.neutralColors(g, cols, shape.length, []);
        const st = []; shape.forEach((n, i) => { for (let q = 0; q < n; q++) st.push(layers[i]); });
        out.push(st);
        if (cell >= 0) { g.cells[cell].s = st.slice(); g.touch(cell); g.resolveQuiet(); }
      }
      if (this.forceMix > 0) this.forceMix--;
      return out;
    }
    neutralColors(g, cols, n, used) {
      const cnt = {}; cols.forEach(c => { cnt[c] = 1; }); g.cells.forEach(c => { if (g.movable(c) && cnt[top(c.s)]) cnt[top(c.s)]++; });
      const pool = cols.filter(c => !used.includes(c)), out = [];
      while (out.length < n && pool.length) { const c = this.pick(pool, x => 1 / cnt[x]); pool.splice(pool.indexOf(c), 1); out.push(c); }
      while (out.length < n) out.push(cols[(cols.indexOf(out[out.length - 1]) + 1) % cols.length]);
      return out;
    }
    helpColors(g, cols, n) {
      let best = null, bv = 0;
      for (const i of g.empties()) {
        const cnt = {}; g.cells[i].nb.forEach(j => { if (j >= 0 && g.movable(g.cells[j])) { const t = top(g.cells[j].s); cnt[t] = (cnt[t] || 0) + 1; } });
        for (const c in cnt) { const v = Math.min(3, cnt[c]) + this.rnd() * 0.5; if (v > bv) { bv = v; best = { cell: i, top: +c, others: Object.keys(cnt).map(Number).filter(x => x !== +c) }; } }
      }
      if (!best) return null;
      const under = best.others.slice(0, n - 1);
      if (under.length < n - 1) under.unshift(...this.neutralColors(g, cols, n - 1 - under.length, under.concat(best.top)));
      return { cell: best.cell, layers: under.concat(best.top) };
    }
    hardColors(g, cols, n) {
      const near = new Set(), cnt = {}; cols.forEach(c => { cnt[c] = 0; });
      const e = new Set(g.empties());
      g.cells.forEach(c => { if (!g.movable(c)) return; const t = top(c.s); cnt[t] = (cnt[t] || 0) + 1; if (c.nb.some(j => e.has(j))) near.add(t); });
      const pool = cols.map(c => [c, (near.has(c) ? 100 : 0) + cnt[c] + this.rnd() * 0.9]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      const out = [pool[0]]; const rest = pool.slice(1);
      while (out.length < n && rest.length) out.unshift(rest.splice(this.int(Math.min(3, rest.length)), 1)[0]);
      while (out.length < n) out.unshift(cols[(cols.indexOf(out[0]) + 1) % cols.length]);
      return out;
    }
    // settle a scratch copy without random obstacles, used to look at the board a new tray will meet
    resolveQuiet() { this.quiet = true; for (let k = 0; k < 40; k++) { const a = this.next(); if (a.k === 'idle' || a.k === 'win' || a.k === 'lose') break; } this.ended = null; }

    // ---- player actions
    touch(i) { this.last = [i].concat(this.last.filter(x => x !== i)).slice(0, 6); this.useLast = true; }
    place(slot, i) {
      if (this.ended || !this.tray[slot] || !this.canPlace(i) || this.goalsDone()) return null;
      const s = this.tray[slot]; this.tray[slot] = null; this.cells[i].s = s.slice(); this.touch(i); this.moves++;
      const refill = this.tray.every(t => !t); if (refill) this.fillTray();
      return { k: 'place', slot, cell: i, stack: s, refill };
    }
    refresh() { this.singleTray(); return this.tray; }
    openCoin(i) { const c = this.cells[i]; if (!c.ob || c.ob.type !== 'coin' || c.curtain) return false; c.ob = null; return true; }
    canWand(i) { const c = this.cells[i]; if (!c || c.curtain) return false; if (this.movable(c)) return true; return !!c.ob && ['crate', 'ice', 'chicken', 'firework', 'wood'].includes(c.ob.type) && !(c.ob.type === 'chicken' && !this.eggs()); }
    eggsLeft() { const g = this.goal('egg'); return g ? g.left : 0; }
    eggs() { return this.eggsLeft() > 0; }
    wand(i) {
      if (this.ended || !this.canWand(i)) return null;
      const c = this.cells[i], ev = { k: 'collect', wand: i, list: [], fx: [], opened: [] };
      if (this.movable(c)) this.takeStack(c, c.s.length, ev);
      else if (c.ob.type === 'crate') { const n = c.ob.n; for (let k = 0; k < n; k++) this.hit(i, i, ev); }
      else this.hit(i, i, ev);
      this.rockets(ev); this.counters(ev); return ev;
    }
    // The stacks Play On takes away: tallest first, plain cells first; stacks held by an obstacle only when those are too few and the cell is not closed
    markStacks(f = this.fails) {
      const tall = (a, b) => b.s.length - a.s.length, full = this.order.map(i => this.cells[i]).filter(c => c.s.length).sort(tall);
      const list = full.filter(c => !c.ob && !c.well && !c.curtain), want = f >= 5 ? 8 : f >= 3 ? 6 : 4;
      if (list.length < want) list.push(...full.filter(c => (c.ob || c.well || c.curtain) && !this.shut(c)));
      return list.slice(0, playOnCount(f, list.length)).map(c => c.i);
    }
    // every obstacle of levels 1-100 closes its cell for placing (IsPlacementLocked is true in all of their classes)
    shut(c) { return !!(c.ob || c.well || c.curtain); }
    playOn(f) {
      const list = this.markStacks(f), gone = list.map(i => { const s = this.cells[i].s; this.cells[i].s = []; return { cell: i, stack: s }; });
      this.ended = null; this.forceMix = 3; this.singleTray(); this.forceMix--; return { k: 'playon', gone, tray: this.tray };
    }

    // ---- one settled step of the chain
    next() {
      if (this.ended) return { k: this.ended };
      if (this.goalsDone()) { this.ended = 'win'; return { k: 'win' }; }
      const g = this.trigger(); if (g) return g;
      const tops = this.tray.filter(Boolean).map(t => top(t));
      const woodLeft = {}; Object.keys(this.wood).forEach(id => { woodLeft[id] = this.wood[id].n; });
      const m = choose(this.cells, this.fronts(), { order: this.order, last: this.last, useLast: this.useLast, tops, wood: woodLeft, eggs: this.eggsLeft() });
      if (m) {
        const a = this.cells[m.from], b = this.cells[m.to], n = run(a.s), color = top(a.s), before = b.s.length;
        a.s = a.s.slice(0, -n); b.s = b.s.concat(new Array(n).fill(color));
        if (this.last.length && (m.to === this.last[0] || m.from === this.last[0])) this.useLast = false;
        return { k: 'merge', from: m.from, to: m.to, n, color, before };
      }
      const full = this.order.map(i => this.cells[i]).filter(c => this.movable(c) && run(c.s) >= 10);
      if (full.length) {
        const ev = { k: 'collect', list: [], fx: [], opened: [] };
        full.forEach(c => this.takeStack(c, run(c.s), ev)); this.rockets(ev); this.counters(ev); return ev;
      }
      this.useLast = false; this.cells.forEach(c => { if (c.well) c.well.combo = 0; });
      if (!this.empties().length) { this.ended = 'lose'; return { k: 'lose' }; }
      return { k: 'idle' };
    }
    trigger() {
      for (const i of this.order) {
        const c = this.cells[i]; if (c.curtain || (!c.ob && !c.well)) continue;
        if (c.well && !c.ob && !c.s.length) {
          c.well.combo++; const no = [c.well.last];
          if (c.well.combo > 5) c.nb.forEach(j => { if (j >= 0 && this.cells[j].s.length) no.push(top(this.cells[j].s)); });
          if (this.quiet && c.well.combo > 2) continue;
          c.s = new Array(3).fill(this.freshColor(no)); c.well.last = c.s[0]; this.touch(i);
          return { k: 'well', cell: i, stack: c.s.slice() };
        }
        if (c.ob && c.ob.type === 'gen') {
          const f = this.cells[c.nb[c.ob.dir]]; if (!f || f.s.length || f.ob || f.well || f.curtain) continue;
          f.s = c.ob.next; c.ob.n--; const was = f.s[0]; this.touch(f.i);
          c.ob.next = c.ob.n > 0 ? new Array(3).fill(this.freshColor([was])) : null;
          const ev = { k: 'push', cell: i, to: f.i, stack: f.s.slice(), left: c.ob.n, nextStack: c.ob.next }; if (c.ob.n <= 0) c.ob = null; return ev;
        }
      }
      return null;
    }
    freshColor(no) { let l = this.colors().filter(c => !no.includes(c)); if (!l.length) l = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => !no.includes(c)); return l[this.int(l.length)]; }
    addGoal(type, n) { const g = this.goal(type); if (g) g.left = Math.max(0, g.left - n); return g ? g.left : 0; }

    takeStack(c, n, ev) {
      const color = top(c.s); const chips = c.s.slice(-n); c.s = c.s.slice(0, -n); this.cleared += n; ev.chips = (ev.chips || 0) + n;
      ev.list.push({ cell: c.i, n, color, chips, goal: this.addGoal('hex', n) });
      const hit = new Set();
      c.nb.forEach(j => { if (j < 0) return; const o = this.cells[j].ob; if (!o || this.cells[j].curtain) return; const id = o.type === 'wood' ? 'w' + o.id : j; if (hit.has(id)) return; hit.add(id); this.hit(j, c.i, ev); });
    }
    hit(j, by, ev) {
      const c = this.cells[j], o = c.ob; if (!o) return;
      const fx = { type: o.type, cell: j, by };
      if (o.type === 'crate' || o.type === 'ice') { o.n--; fx.left = o.n; if (o.n <= 0) { c.ob = null; fx.goal = this.addGoal(o.type, 1); } }
      else if (o.type === 'chicken') { if (!this.eggs()) return; fx.goal = this.addGoal('egg', 1); fx.asleep = fx.goal === 0; }
      else if (o.type === 'firework') { if (o.n <= 0) return; o.n--; fx.left = o.n; (ev.launch = ev.launch || []).push(j); if (o.n <= 0) c.ob = null; }
      else if (o.type === 'wood') {
        const m = this.wood[o.id]; m.n--; fx.id = o.id; fx.left = m.n; fx.goal = this.addGoal('wood', 1); fx.freed = [];
        const keep = m.n > 0 ? 1 + Math.ceil(m.n / 2) : 0; // one hit is half a log: the game moves the logs by value * 0.907 / 2
        while (m.parts.length > keep) { const p = m.parts.pop(); this.cells[p].ob = null; fx.freed.push(p); }
      } else return;
      ev.fx.push(fx);
    }
    rockets(ev) {
      if (this.quiet) { ev.launch = null; return; }
      while (ev.launch && ev.launch.length) {
        const from = ev.launch.shift(), alive = c => !c.curtain;
        let pool = this.cells.filter(c => alive(c) && c.ob && HITTABLE.includes(c.ob.type));
        if (!pool.length) pool = this.eggs() ? this.cells.filter(c => alive(c) && c.ob && c.ob.type === 'chicken') : [];
        const r = { type: 'rocket', from, cell: -1 };
        if (pool.length) { r.cell = pool[this.int(pool.length)].i; ev.fx.push(r); this.hit(r.cell, from, ev); continue; }
        pool = this.cells.filter(c => this.movable(c) && c.i !== from);
        if (pool.length) { const c = pool[this.int(pool.length)]; r.cell = c.i; r.stack = true; ev.fx.push(r); const at = ev.list.length; this.takeStack(c, c.s.length, ev); ev.list[at].late = true; continue; }
        const e = this.empties(); if (e.length) r.cell = e[this.int(e.length)]; ev.fx.push(r);
      }
      delete ev.launch;
    }
    counters(ev) {
      const n = ev.chips || 0; ev.ticks = []; if (!n) return;
      this.cells.forEach(c => {
        if (c.curtain > 0) { c.curtain = Math.max(0, c.curtain - n); ev.ticks.push({ cell: c.i, type: 'curtain', left: c.curtain }); if (!c.curtain) ev.opened.push({ cell: c.i, type: 'curtain' }); }
        else if (c.ob && c.ob.type === 'lock') { c.ob.n = Math.max(0, c.ob.n - n); ev.ticks.push({ cell: c.i, type: 'lock', left: c.ob.n }); if (!c.ob.n) { c.ob = null; ev.opened.push({ cell: c.i, type: 'lock' }); } }
      });
    }
  }
  W.Sim = Sim; W.simRules = { odds, playOnCount };
})(window.WTH);
