'use strict';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  rad = Math.PI / 180;
const rules = {
  rate: 120,
  speed: 17,
  count: 5,
  spacing: 9.6,
  reload: 57,
  range: 53,
  prepare: 90,
  ascent: 82,
  recovery: 29,
  stall: 960,
  drain: 13,
  origin: 14.4,
  shower: 360,
  cost: [0, 900],
  extra: 5,
};
function angleAt(x, y) {
  if (y >= 584 || Math.hypot(x - 180, y - 584) < 10) return null;
  return clamp(Math.atan2(x - 180, 584 - y) / rad, -rules.range, rules.range);
}
function ray(a) {
  return { x: 4.5, y: rules.origin, vx: Math.sin(a * rad), vy: -Math.cos(a * rad) };
}
class Court {
  constructor(level, emit = () => {}) {
    this.board = boards[level - 1];
    this.emit = emit;
    this.level = level;
    this.t = 0;
    this.volley = this.board.volleys;
    this.goals = this.board.goalObjects;
    this.cells = [...this.board.grid.join('')].map((kind, i) => ({
      kind,
      i,
      c: i % 9,
      r: Math.floor(i / 9),
      size: kind === 'C' ? 2 : 1,
      x: (i % 9) + (kind === 'C' ? 1 : 0.5),
      y: Math.floor(i / 9) + (kind === 'C' ? 1 : 0.5),
      hp: hitPoints(kind),
      hit: -100,
    }));
    this.barHits = this.board.bars.map(() => -100);
    this.balls = [];
    this.afterglow = [];
    this.pending = [];
    this.future = [];
    this.last = -100;
    this.angle = 0;
    this.armed = '';
    this.until = 0;
    this.shower = this.board.showerCharges;
    this.beam = this.board.beamCharges;
    this.row = Number(level >= 12);
    this.blast = Number(level >= 17);
    this.offers = 0;
    this.warned = false;
    this.end = '';
    this.strike = null;
  }
  get running() {
    return this.t < this.until;
  }
  get ready() {
    return !this.end && !this.strike && this.t - this.last >= rules.reload;
  }
  get busy() {
    return !!(this.balls.length || this.future.length || this.pending.length || this.strike);
  }
  lesson(n) {
    if (this.level === n) this.emit('lesson', n);
  }
  arm(name) {
    if (this.armed === name) {
      this.armed = '';
      return true;
    }
    if (!this.ready || !this[name] || this.running || this.armed || !this.volley) return false;
    this.armed = name;
    return true;
  }
  occupied(col) {
    return this.cells.some((c) => c.c <= col && c.c + c.size > col && c.hp && isFinite(c.hp));
  }
  get targeting() {
    return ['beam', 'row', 'blast'].includes(this.armed);
  }
  zone(key, col, row) {
    const radius = key === 'blast' ? 1 : 0;
    return this.cells.filter(
      (c) =>
        c.hp &&
        isFinite(c.hp) &&
        (key === 'row' || (c.c <= col + radius && c.c + c.size > col - radius)) &&
        c.r <= row + radius &&
        c.r + c.size > row - radius,
    );
  }
  target(col, row) {
    if (this.armed === 'beam') return this.sweep(col);
    if (!this.targeting || col < 0 || row < 0 || col >= 9 || row >= 13) return false;
    const key = this.armed;
    if (!this.zone(key, col, row).length) return false;
    this[key]--;
    this.armed = '';
    this.strike = { key, col, row, start: this.t };
    this.emit('windup', col);
    this.lesson(key === 'row' ? 12 : 17);
    return true;
  }
  sweep(col) {
    if (this.armed !== 'beam' || !this.occupied(col)) return false;
    this.beam--;
    this.armed = '';
    this.strike = { col, start: this.t, row: 12 };
    this.emit('windup', col);
    this.lesson(8);
    return true;
  }
  release(a) {
    if (!Number.isFinite(a) || !this.ready || !this.volley || this.targeting) return false;
    if (this.armed === 'shower') {
      this.shower--;
      this.armed = '';
      this.until = this.t + rules.shower;
      this.emit('rush');
      this.lesson(5);
    }
    if (!this.running) {
      this.volley--;
      if (this.volley === 5 && !this.warned) {
        this.warned = true;
        this.emit('warning');
      }
    }
    this.last = this.t;
    this.angle = clamp(a, -rules.range, rules.range);
    this.lesson(1);
    this.lesson(4);
    this.lesson(6);
    this.emit('launch');
    for (let i = 0; i < rules.count; i++) this.future.push({ at: this.t + i * rules.spacing, a: this.angle });
    this.spawn();
    return true;
  }
  spawn() {
    while (this.future.length && this.future[0].at <= this.t) {
      const { a } = this.future.shift();
      const b = { ...ray(a), age: 0, speed: rules.speed, trail: [] };
      this.balls.push(b);
      this.emit('pop', b);
    }
  }
  // A kinematic bumper traverses its own empty lane. Split casts at each turn.
  barAt(t = this.t, bar = this.board.bars[0]) {
    const { min, travel, offset } = bar;
    const phase = (t / 80 + offset) % (2 * travel);
    return min + Math.min(phase, 2 * travel - phase);
  }
  drillY() {
    const u = clamp((this.t - this.strike.start - rules.prepare) / rules.ascent);
    return 13 - 15 * (0.46 * u + 0.54 * u * u);
  }
  // Common slab query for guide and live balls. Only accept an entering face.
  cast({ x, y, vx, vy, speed = rules.speed }, limit = 100, start = this.t) {
    // The outer strip belongs to the muzzle. Only an incoming ball may occupy that apron.
    if (vy > 0 && y >= rules.drain) return { d: 0, x, y: rules.drain, nx: 0, ny: 0, type: 'drip' };
    let best = null,
      t = limit + 1e-10;
    const indices = this.board.solidIndices;
    const cells = this.cells;
    const sx = Math.sign(vx),
      sy = Math.sign(vy);
    const invVx = sx ? 1 / vx : 0,
      invVy = sy ? 1 / vy : 0;
    for (let idx = 0; idx < indices.length; idx++) {
      const c = cells[indices[idx]];
      if (!c.hp) continue;
      let dx = c.x - x,
        dy = c.y - y;
      const extent = c.size * 0.5 + 0.16;
      const bound = limit + extent + 0.00001;
      if (dx > bound || dx < -bound || dy > bound || dy < -bound) continue;
      if ((!sx && Math.abs(dx) > extent) || (!sy && Math.abs(dy) > extent)) continue;
      const ax = sx ? (dx - sx * extent) * invVx : -Infinity,
        ay = sy ? (dy - sy * extent) * invVy : -Infinity;
      let entry = ax > ay ? ax : ay;
      if (entry > t + 1e-9) continue;
      const exitX = sx ? (dx + sx * extent) * invVx : Infinity,
        exitY = sy ? (dy + sy * extent) * invVy : Infinity;
      const exit = exitX < exitY ? exitX : exitY;
      if (entry > exit + 1e-10) continue;
      let nx = ax >= ay - 1e-10 ? -sx : 0,
        ny = ay >= ax - 1e-10 ? -sy : 0;
      if (c.hp === Infinity && c.kind !== 'E') {
        // Clip the expanded slab to the hypotenuse. Normal points into free space.
        const rx = c.kind === '1' || c.kind === '4' ? 1 : -1,
          ry = c.kind === '1' || c.kind === '2' ? 1 : -1;
        const dot = rx * vx + ry * vy,
          dist = dx * rx + dy * ry + Math.SQRT2 * 0.2;
        if (dot < 0 && dist / dot > entry) {
          entry = dist / dot;
          nx = rx * Math.SQRT1_2;
          ny = ry * Math.SQRT1_2;
        } else if (dot >= 0 && entry * dot > dist) continue;
        if (entry > exit + 1e-10) continue;
      }
      if (entry < -1e-9 || entry > limit + 1e-10 || entry > t + 1e-9) continue;
      if (best && Math.abs(entry - t) <= 1e-9) {
        if (best.type === 'tile' && isFinite(c.hp) && isFinite(best.cell.hp)) {
          (best.tiles ??= [best.cell]).push(c);
          best.nx ||= nx;
          best.ny ||= ny;
        }
        continue;
      }
      t = entry > 0 ? entry : 0;
      best = { d: t, nx, ny, cell: c, type: 'tile', x: x + vx * t, y: y + vy * t };
    }
    const bars = this.board.bars;
    for (let bi = 0; bi < bars.length; bi++) {
      const bar = bars[bi];
      // Project into moving and fixed axes to share the same sweep on vertical tracks.
      const vertical = bar.vertical,
        u = vertical ? y : x,
        v = vertical ? x : y,
        du = vertical ? vy : vx,
        dv = vertical ? vx : vy;
      const travel = bar.travel,
        dy = bar.fixed - v;
      let from = 0;
      while (from < Math.min(t, limit)) {
        const tick = start + (from * 120) / speed,
          phase = (tick / 80 + bar.offset) % (travel * 2),
          dir = phase < travel ? 1 : -1;
        const until = from + Math.max(1e-7, (((dir > 0 ? travel : travel * 2) - phase) * 80 * speed) / 120);
        const dx = this.barAt(tick, bar) - u - du * from,
          rel = du - (dir * 1.5) / speed;
        const bsx = Math.sign(rel),
          bsy = Math.sign(dv);
        const ax = bsx ? from + (dx - bsx * 1.55) / rel : Math.abs(dx) <= 1.55 ? -Infinity : Infinity;
        const ay = bsy ? (dy - bsy * 0.43) / dv : Math.abs(dy) <= 0.43 ? -Infinity : Infinity;
        const entry = ax > ay ? ax : ay;
        if (
          entry >= from - 1e-9 &&
          entry <= until &&
          (!bsx || entry <= from + (dx + bsx * 1.55) / rel) &&
          (!bsy || entry <= (dy + bsy * 0.43) / dv)
        ) {
          if (entry >= -1e-9 && entry <= limit + 1e-10 && entry <= t + 1e-9) {
            if (!(best && Math.abs(entry - t) <= 1e-9)) {
              const nu = ax >= ay ? -bsx : 0,
                nv = ay > ax ? -bsy : 0;
              t = entry > 0 ? entry : 0;
              best = {
                d: t,
                nx: vertical ? nv : nu,
                ny: vertical ? nu : nv,
                cell: null,
                type: 'bar',
                bar,
                x: x + vx * t,
                y: y + vy * t,
              };
            }
          }
        }
        from = until;
      }
    }
    let side = vx ? ((vx < 0 ? 0.2 : 8.8) - x) / vx : Infinity;
    let top = vy < 0 ? (0.2 - y) / vy : Infinity;
    let wallD = top < side ? top : side;
    if (wallD < Infinity && wallD >= -1e-9 && wallD <= limit + 1e-10 && wallD <= t + 1e-9) {
      if (!(best && Math.abs(wallD - t) <= 1e-9)) {
        t = wallD > 0 ? wallD : 0;
        best = {
          d: t,
          nx: side <= top + 1e-10 ? -sx : 0,
          ny: top <= side + 1e-10 ? 1 : 0,
          cell: null,
          type: 'bank',
          x: x + vx * t,
          y: y + vy * t,
        };
      }
    }
    if (vy > 0) {
      const dripD = (rules.drain - y) / vy;
      if (dripD >= -1e-9 && dripD <= limit + 1e-10 && dripD <= t + 1e-9) {
        t = dripD > 0 ? dripD : 0;
        best = { d: t, nx: 0, ny: 0, cell: null, type: 'drip', x: x + vx * t, y: y + vy * t };
      }
    }
    return best;
  }
  reflect(b, h) {
    b.x = h.x + h.nx * 0.00001;
    b.y = h.y + h.ny * 0.00001;
    if (h.cell?.hp === Infinity && Math.abs(h.nx) === Math.SQRT1_2) {
      const dot = b.vx * h.nx + b.vy * h.ny;
      b.vx -= 2 * dot * h.nx;
      b.vy -= 2 * dot * h.ny;
    } else if (h.bar) {
      const along = h.bar.vertical ? 'vy' : 'vx',
        across = h.bar.vertical ? 'vx' : 'vy';
      const normal = h.bar.vertical ? h.ny : h.nx;
      if (normal) {
        b[along] = normal * Math.max(0.19, Math.abs(b[along]));
        b[across] = Math.sign(b[across]) * Math.sqrt(Math.max(0, 1 - b[along] ** 2));
      } else b[across] *= -1;
    } else {
      if (h.nx) b.vx *= -1;
      if (h.ny) b.vy *= -1;
    }
  }
  guide(a) {
    let b = { ...ray(a), speed: rules.speed },
      path = [{ ...b }],
      tick = this.t;
    for (let i = 0; i < 2; i++) {
      let h = this.cast(b, 100, tick);
      if (!h) break;
      path.push(h);
      tick += (h.d * 120) / b.speed;
      b.speed = Math.min(19, b.speed + 0.1);
      if (h.type === 'drip') break;
      this.reflect(b, h);
    }
    return path;
  }
  damage(c, n = 1, ball = null) {
    if (!c.hp || !isFinite(c.hp)) return;
    if (c.kind === 'C') {
      this.lesson(7);
      // Keep the collision body until the last queued socket empties.
      if (c.empty && ball) return;
      if (n === 1 && ball && c.hp < 5) {
        if ((c.queued || 0) < c.hp) {
          c.queued = (c.queued || 0) + 1;
          c.next = Math.max(this.t, c.next);
          this.pending.push({ at: c.next, kind: 'gem', i: c.i });
          c.next += 18;
        }
        return;
      }
      if (c.hp === 5) c.next = this.t + 39;
    }
    const old = c.hp;
    c.hp = Math.max(0, c.hp - n);
    c.hit = this.t;
    if (c.kind === 'C' && old === 5) c.openedAt = this.t;
    const hit = { ...c, old, dx: ball?.vx ?? 0, dy: ball?.vy ?? -1 };
    if (c.kind === 'V' && old > 5 && c.hp <= 5) {
      this.emit('peel', hit);

    }
    if (c.kind !== 'C' || !c.hp) this.emit(c.hp ? 'chip' : 'crack', hit);
    if (c.kind === 'C' && c.hp) this.emit(old === 5 ? 'openChest' : 'jewel', hit);
    if (c.hp) return;
    this.goals--;
    if (c.kind === 'a') this.lesson(3);
    if (c.kind === 'B') {
      this.pending.push({ at: this.t + 22, kind: 'echo', i: c.i });
      this.emit('ring', c);

    }
  }
  resolveImpacts() {
    const events = this.pending;
    this.pending = [];
    for (const e of events) {
      if (e.at > this.t) {
        this.pending.push(e);
        continue;
      }
      const c = this.cells[e.i];
      if (e.kind === 'echo') {
        for (const n of this.cells)
          if (n.r <= c.r + 1 && n.r + n.size >= c.r && n.c <= c.c + 1 && n.c + n.size >= c.c)
            this.damage(n, 3);
      } else if (e.kind === 'gem' && c.hp && !c.empty) {
        c.queued--;
        if (c.hp === 1) {
          // Hold the empty velvet insert briefly before the frame breaks.
          c.empty = true;
          this.emit('jewel', { ...c, old: 1, hp: 0 });
          this.pending.push({ at: this.t + 20, kind: 'frame', i: c.i });
        } else this.damage(c);
      } else if (e.kind === 'frame') this.damage(c);
    }
  }
  move(b) {
    b.speed ??= rules.speed;
    let remaining = 1;
    const drain = (hit) => {
      if (!this.end) this.emit('drip', hit);
      return false;
    };
    const trail = b.trail;
    if (trail.length >= 10) {
      const pt = trail.pop();
      pt.x = b.x;
      pt.y = b.y;
      trail.unshift(pt);
    } else trail.unshift({ x: b.x, y: b.y });
    for (let i = 0; remaining > 1e-9 && i < 6; i++) {
      const left = (remaining * b.speed) / 120;
      let h = this.cast(b, left, this.t - remaining);
      if (!h) {
        b.x += b.vx * left;
        b.y += b.vy * left;
        break;
      }
      this.onContact?.(b, h);
      if (h.type === 'drip') return drain(h);
      remaining -= (h.d * 120) / b.speed;
      b.speed = Math.min(19, (b.speed || rules.speed) + 0.1);
      b.contact = this.t;
      if (this.end) {
        this.reflect(b, h);
        continue;
      }
      if (h.type === 'bar') {
        this.barHits[this.board.bars.indexOf(h.bar)] = this.t;

        this.emit('wood', h);
      } else if (h.cell && isFinite(h.cell.hp)) {
        for (const cell of h.tiles || [h.cell]) this.damage(cell, 1, b);
        b.progress = b.age;
        b.deviated = false;
      } else {
        if (h.cell) h.cell.hit = this.t;
        this.emit(h.cell ? 'wood' : 'bank', h);
        if (h.nx) this.lesson(2);
      }
      this.reflect(b, h);
    }
    // A reflection can cross the drain exactly as this tick ends.
    if (b.y >= rules.drain && b.vy > 0) {
      const hit = this.cast(b, 0);
      this.onContact?.(b, hit);
      return drain(hit);
    }
    if (++b.age - (b.progress || 0) >= rules.stall) {
      if (b.deviated) {
        if (!this.end) this.emit('bank', b);
        return false;
      }
      b.progress = b.age;
      b.deviated = true;
      b.vx = (b.x < 4.5 ? 1 : -1) * 0.32;
      b.vy = Math.sqrt(1 - b.vx * b.vx);
    }
    return true;
  }
  tick() {
    if (this.end) return;
    this.t++;
    if (this.pending.length) this.resolveImpacts();
    let s = this.strike;
    if (s?.key) {
      const age = this.t - s.start;
      if (age === 40) this.emit(s.key === 'row' ? 'punch' : 'boom', s.col);
      if (age >= 40 && age <= 88) {
        for (const cell of this.zone(s.key, s.col, s.row)) {
          const delay =
            s.key === 'row' ? 6 * cell.c : 4 * Math.max(Math.abs(cell.c - s.col), Math.abs(cell.r - s.row));
          if (age === 40 + delay) this.damage(cell, 999);
        }
      }
      if (age >= (s.key === 'row' ? 112 : 86)) {
        this.strike = null;
        this.emit('stocked');
      }
    } else if (s) {
      const age = this.t - s.start;
      if (age === rules.prepare) this.emit('sweep', s.col);
      while (age >= rules.prepare && s.row >= 0 && this.drillY() <= s.row + 1) {
        for (const c of this.cells)
          if (c.r + c.size - 1 === s.row && s.col >= c.c && s.col < c.c + c.size) this.damage(c, 999);
        s.row--;
      }
      if (age >= rules.prepare + rules.ascent + rules.recovery) {
        this.strike = null;
        this.emit('stocked');
      }
    }
    let write = 0;
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (this.move(b)) this.balls[write++] = b;
    }
    this.balls.length = write;
    this.spawn();
    if (!this.goals && !this.strike && !this.pending.length) {
      this.end = 'win';
      this.afterglow = this.balls;
      this.balls = [];
      this.future = [];
    } else if (!this.busy && !this.volley && !this.running)
      this.end = this.offers < rules.cost.length ? 'out' : 'failed';
    if (this.end) {
      this.armed = '';
      this.emit(this.end);
    }
  }
  revive(wallet) {
    const cost = rules.cost[this.offers];
    if (this.end !== 'out' || wallet.dew < cost) return false;
    wallet.dew -= cost;
    this.offers++;
    this.volley = rules.extra;
    this.end = '';
    return true;
  }
}
