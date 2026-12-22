// Level string parser. The legend is spec/gdd.md section 6; the strings come straight from the game's level files.
(function (W) {
  'use strict';
  const LETTERS = 'rgbypciozs';
  const COLORS = ['Red', 'Green', 'Blue', 'Yellow', 'Purple', 'Cyan', 'Pink', 'Oil', 'Bronze', 'Silver'];
  const OB = { L: 'lock', $: 'coin', W: 'well', T: 'curtain', K: 'crate', H: 'chicken', G: 'gen', I: 'ice', F: 'firework', M: 'wood' };
  const GOALS = { 0: 'hex', 1: 'crate', 4: 'egg', 9: 'ice', 12: 'wood' };

  function parseStack(s) {
    const out = [];
    s.replace(/([a-z])(\d+)/g, (_, c, n) => { for (let i = 0; i < +n; i++) out.push(LETTERS.indexOf(c)); });
    return out;
  }
  function parseObstacle(s) {
    const type = OB[s[0]], v = s.slice(1).split('.');
    if (type === 'gen') return { type, dir: +v[0], n: +v[1], color: LETTERS.indexOf(v[2]) };
    if (type === 'wood') return { type, id: +v[0], order: +v[1], dir: +v[2], n: +v[3] };
    return { type, n: v[0] === '' ? 0 : +v[0] };
  }
  function parse(str, number) {
    const p = str.split(';').map(s => s.trim());
    const [w, h] = p[0].split('x').map(Number);
    const cells = [], at = {};
    p[1].split('|').forEach((col, x) => col.trim().split(/\s+/).forEach((tok, y) => {
      if (tok === '.') return;
      const parts = tok.replace(/^[~^]/, '').split('!');
      const c = { x, y, i: cells.length, s: parseStack(parts[0]), ob: null, well: null, curtain: 0 };
      parts.slice(1).forEach(o => { const ob = parseObstacle(o); if (ob.type === 'curtain') c.curtain = ob.n; else if (ob.type === 'well') c.well = { last: -1, combo: 0 }; else c.ob = ob; });
      at[x + ',' + y] = c; cells.push(c);
    }));
    // neighbour slots: 0 up, 1 upper right, 2 lower right, 3 down, 4 lower left, 5 upper left
    cells.forEach(c => {
      const o = c.x & 1;
      c.nb = [[0, 1], [1, o], [1, o - 1], [0, -1], [-1, o - 1], [-1, o]].map(d => { const n = at[(c.x + d[0]) + ',' + (c.y + d[1])]; return n ? n.i : -1; });
    });
    // the head of a wood machine carries the value for the whole machine
    const heads = {};
    cells.forEach(c => { if (c.ob && c.ob.type === 'wood') { const m = heads[c.ob.id] = heads[c.ob.id] || { n: 0, parts: [] }; m.n = Math.max(m.n, c.ob.n); m.parts.push(c.i); } });
    Object.values(heads).forEach(m => m.parts.sort((a, b) => cells[a].ob.order - cells[b].ob.order));
    let mz = 0;
    const pos = cells.map(c => { const z = c.y * 0.907 - (h - 1) * 0.907 / 2 + (c.x & 1 ? 0.4535 : 0); mz += z; return [c.x * 0.785 - (w - 1) * 0.785 / 2, z]; });
    mz /= cells.length; pos.forEach(q => { q[1] += -mz - 0.425; });
    return {
      number, w, h, cells, pos, machines: heads,
      goals: p[2].split(/\s+/).map(g => { const [t, n] = g.split(':').map(Number); return { type: GOALS[t], total: n }; }),
      trays: p[3] ? p[3].split('/').map(t => t.trim().split(/\s+/)) : [],
      groups: p[4].split(',').map(Number),
      mix: p[5].split(/\s+/).map(r => r.split('-').map(Number)),
      phases: p[6].split(/\s+/).map(r => { const [last, colors, layers, mix] = r.split('.').map(Number); return { last, colors, layers, mix }; })
    };
  }
  W.Level = { parse, COLORS, LETTERS, count: () => W.LEVELS.length, get: n => parse(W.LEVELS[n - 1], n) };
})(window.WTH = window.WTH || {});
