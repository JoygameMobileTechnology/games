// Deterministic board simulation. No rendering, no DOM: the same class drives play, sonarQA and the bot.
(function (G) {
  "use strict";
  const T = G.RB_T, B = T.ball, C = T.cannon, U = T.WORLD_PER_CELL;
  const DT = 1 / 120, D2R = Math.PI / 180;
  const FLEUR = 1, PEDESTAL = 2, BARRIER = 4, CHEST = 5, LOG = 7, CORNER = 23, VAULT = 24, ROTATOR = 25, NUMBER = 26;
  const SKIN = B.skin / U, SEAM = B.seam / U, R = B.radius;
  const TRI = [ // corner stone legs 0.96 x 1.0, colour = named corner
    [[0, 0], [0.96, 0], [0, 1]], [[0.04, 0], [1, 0], [1, 1]], [[1, 0], [1, 1], [0.04, 1]], [[0, 0], [0.96, 1], [0, 1]],
  ];

  function minVertical(dx, dy, nx, ny) { // Ball.EnsureMinimumVerticalDirection
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (Math.abs(dy) >= B.minVertical) return [dx, dy];
    let s;
    if (dy === 0) s = ny === 0 ? -1 : Math.sign(ny); else s = Math.sign(dy);
    let vy = s * B.minVertical; const vx = dx >= 0 ? 0.9836666 : -0.9836666;
    if (vx * nx + vy * ny < 0) vy = -vy;
    return [vx, vy];
  }

  class Sim {
    constructor(level, opt) {
      opt = opt || {};
      this.level = level; this.W = level.width; this.H = level.height; this.L = T.layout(this.W, this.H);
      this.t = 0; this.reserve = level.config.moves; this.balls = []; this.burst = null; this.cool = 0; this.angle = 0;
      this.nextBall = 1; this.shots = 0; this.hits = 0; this.over = null; this.effects = 0; this.strikes = [];
      this.unlimited = 0; this.unlimitedArmed = false; this.events = []; this.record = opt.record !== false;
      this.lavaY = this.L.y(T.stage.lavaY);
      this.goals = {}; for (const g of level.goals) this.goals[g.type] = (this.goals[g.type] || 0) + g.count;
      this.items = level.items.map((d, i) => this.make(d, i));
      for (const v of this.items) if (v.type === VAULT) for (const it of this.items) {
        if (it !== v && it.type !== VAULT && it.cells.every((c) => v.cells.some((q) => q[0] === c[0] && q[1] === c[1]))) it.cover = v.id;
      }
      this.moving = this.items.filter((i) => i.type === BARRIER || i.type === ROTATOR);
      this.regrid();
    }
    make(d, id) {
      const cells = [[d.row, d.col]]; for (const e of d.extra_cells || []) cells.push([d.row + e[0], d.col + e[1]]);
      const rs = cells.map((c) => c[0]), cs = cells.map((c) => c[1]);
      const r0 = Math.min(...rs), c0 = Math.min(...cs), h = Math.max(...rs) - r0 + 1, w = Math.max(...cs) - c0 + 1;
      const it = { id, type: d.type, color: d.color || 0, cells, r0, c0, w, h, x: c0, y: r0, x1: c0 + w, y1: r0 + h, alive: true, cover: -1, hp: 0, max: 0, solid: true };
      if (d.type === FLEUR) it.hp = 1;
      else if (d.type === NUMBER || d.type === VAULT) it.hp = d.hp || d.f12 || 1;
      else if (d.type === CHEST) it.hp = cells.length + 1;
      else if (d.type === LOG) {
        it.hp = cells.length - 1; it.vert = h > w;
        const ex = d.extra_cells, k = it.vert ? 0 : 1;
        it.headLow = !(ex.length > 1 && ex[ex.length - 1][k] < ex[0][k]); // ascending offsets: head at anchor (left/top)
      } else if (d.type === BARRIER) {
        it.vert = h > w; const size = it.vert ? this.H : this.W, len = it.vert ? h : w;
        const lo = Math.max(0, d.f10 || 0), hi = Math.min(size - 1, d.f11 === undefined ? size - 1 : d.f11);
        it.min = lo; it.maxPos = Math.max(lo, hi + 1 - len); it.pos = it.vert ? r0 : c0; it.pos0 = it.pos;
      } else if (d.type === ROTATOR) { it.cx = c0 + 1; it.cy = r0 + 1; it.arms = it.color < 2 ? 4 : 2; it.cw = it.color % 2 === 0; it.ang = 0; }
      else if (d.type === CORNER) it.tri = TRI[it.color].map((p) => [p[0] + c0, p[1] + r0]);
      it.max = it.hp; it.breakable = it.hp > 0;
      return it;
    }
    clone() {
      const s = Object.create(Sim.prototype); Object.assign(s, this);
      s.items = this.items.map((i) => Object.assign({}, i)); s.balls = this.balls.map((b) => Object.assign({}, b));
      s.moving = s.items.filter((i) => i.type === BARRIER || i.type === ROTATOR);
      s.goals = Object.assign({}, this.goals); s.burst = this.burst && Object.assign({}, this.burst);
      s.strikes = this.strikes.map((k) => Object.assign({}, k, { hits: k.hits.slice() })); s.events = []; s.record = false; s.regrid();
      return s;
    }
    regrid() { // static colliders bucketed by cell
      const g = (this.grid = new Array(this.W * this.H));
      for (const it of this.items) {
        if (!it.alive || it.cover >= 0 || it.type === BARRIER || it.type === ROTATOR) continue;
        for (let r = Math.floor(it.y); r < Math.ceil(it.y1); r++) for (let c = Math.floor(it.x); c < Math.ceil(it.x1); c++) { const k = r * this.W + c; (g[k] || (g[k] = [])).push(it); }
      }
    }
    emit(e, d) { if (this.record) this.events.push(Object.assign({ e }, d)); }
    muzzle(a) { const s = T.stage, L = this.L; return [L.x(s.pivotX + Math.sin(a * D2R) * s.muzzle), L.y(s.pivotY - Math.cos(a * D2R) * s.muzzle)]; }
    dir(a) { const x = Math.sin(a * D2R) / this.L.cw, y = -Math.cos(a * D2R) / this.L.ch, l = Math.hypot(x, y); return [x / l, y / l]; }

    // ---- input -------------------------------------------------------------
    canShoot() { return !this.over && !this.burst && this.cool <= 0 && (this.reserve > 0 || this.unlimitedArmed || this.unlimited > 0) && !this.strikes.length; }
    shoot(a) {
      if (!this.canShoot() || Math.abs(a) > C.aimLimit + 1e-4) return false;
      this.angle = a; this.shots++;
      if (this.unlimitedArmed) { this.unlimitedArmed = false; this.unlimited = T.boosters[0].seconds; this.emit("unlimitedStart"); }
      if (this.unlimited > 0) this.emit("shot", { a, free: true });
      else { this.reserve--; this.emit("shot", { a, free: false }); if (this.reserve === T.lowBall.at) this.emit("low"); }
      this.burst = { a, left: C.ballsPerShot, wait: 0 };
      return true;
    }
    addBalls(n) { this.reserve += n; if (this.over === "lose") this.over = null; }
    /** cells: [[row,col,delay]]; damage lands `delay` seconds after now, `hold` keeps effects pending. */
    strike(cells, hold) { this.strikes.push({ t: 0, hold, hits: cells.slice() }); }

    // ---- step --------------------------------------------------------------
    step() {
      this.t += DT;
      for (const m of this.moving) this.move(m);
      if (this.cool > 0) this.cool -= DT;
      if (this.unlimited > 0) { this.unlimited -= DT; if (this.unlimited <= 0) { this.unlimited = 0; this.emit("unlimitedEnd"); } }
      const b = this.burst;
      if (b) { b.wait -= DT; if (b.wait <= 1e-9) { this.spawn(b.a, C.ballsPerShot - b.left); b.left--; b.wait += C.burstInterval; if (!b.left) { this.burst = null; this.cool = C.cooldown; } } }
      for (const ball of this.balls) this.fly(ball);
      this.pairs();
      for (let i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].dead) this.balls.splice(i, 1);
      for (let i = this.strikes.length - 1; i >= 0; i--) {
        const s = this.strikes[i]; s.t += DT;
        for (let j = s.hits.length - 1; j >= 0; j--) if (s.hits[j][2] <= s.t) { const h = s.hits.splice(j, 1)[0]; this.strikeCell(h[0], h[1]); }
        if (!s.hits.length && s.t >= s.hold) this.strikes.splice(i, 1);
      }
      this.judge();
    }
    judge() {
      if (this.over === "win" || this.strikes.length) return;
      let left = 0; for (const k in this.goals) left += this.goals[k];
      if (left <= 0) { this.over = "win"; this.emit("win"); return; }
      if (!this.over && this.reserve <= 0 && !this.burst && !this.balls.length && this.unlimited <= 0 && !this.unlimitedArmed) { this.over = "lose"; this.emit("lose"); }
    }
    goalsLeft() { let n = 0; for (const k in this.goals) n += this.goals[k]; return n; }
    move(m) {
      if (m.type === ROTATOR) { m.ang += (m.cw ? 1 : -1) * T.rotator.speed * DT; if (m.ang > 360) m.ang -= 360; if (m.ang < -360) m.ang += 360; return; }
      const span = m.maxPos - m.min; if (span <= 0) return; // starts toward column 0 / row 0
      const p = (m.pos0 - m.min - T.barrier.speed * this.t) % (2 * span), q = p < 0 ? p + 2 * span : p;
      m.pos = m.min + (q <= span ? q : 2 * span - q);
      if (m.vert) { m.y = m.pos; m.y1 = m.pos + m.h; } else { m.x = m.pos; m.x1 = m.pos + m.w; }
    }
    spawn(a, n) {
      const p = this.muzzle(a), d = this.dir(a);
      const b = { id: this.nextBall++, x: p[0], y: p[1], dx: d[0], dy: d[1], n: 0, v: B.speed0, stuck: 0, age: 0, dead: false };
      this.balls.push(b); this.emit("ball", { id: b.id, a, n });
    }
    // Swept circle against one collider. Returns hit distance + normal in this.H*.
    cast(it, ox, oy, dx, dy, max) {
      if (it.type === CORNER) return this.castPoly(it.tri, ox, oy, dx, dy, max);
      if (it.type === ROTATOR) return this.castRotor(it, ox, oy, dx, dy, max);
      const x0 = it.x, y0 = it.y, x1 = it.x1, y1 = it.y1;
      let t0 = -Infinity, t1 = Infinity, nx = 0, ny = 0;
      if (dx) { let a = (x0 - R - ox) / dx, b = (x1 + R - ox) / dx, s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; nx = s; ny = 0; } if (b < t1) t1 = b; } else if (ox <= x0 - R || ox >= x1 + R) return -1;
      if (dy) { let a = (y0 - R - oy) / dy, b = (y1 + R - oy) / dy, s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; nx = 0; ny = s; } if (b < t1) t1 = b; } else if (oy <= y0 - R || oy >= y1 + R) return -1;
      if (t0 > t1 || t1 < 0 || t0 > max) return -1;
      const px = ox + dx * Math.max(t0, 0), py = oy + dy * Math.max(t0, 0);
      const cx = px < x0 ? x0 : px > x1 ? x1 : px, cy = py < y0 ? y0 : py > y1 ? y1 : py;
      if (t0 >= 0 && (cx === px || cy === py)) { this.nx = nx; this.ny = ny; return t0; }
      if (cx === px && cy === py) return -1; // inside: resolved by push-out
      const kx = px < (x0 + x1) / 2 ? x0 : x1, ky = py < (y0 + y1) / 2 ? y0 : y1;
      return this.castPoint(kx, ky, R, ox, oy, dx, dy, max);
    }
    castPoint(px, py, rad, ox, oy, dx, dy, max) {
      const ex = ox - px, ey = oy - py, b = ex * dx + ey * dy, c = ex * ex + ey * ey - rad * rad;
      if (b >= 0) return -1; const q = b * b - c; if (q < 0) return -1;
      const t = Math.max(0, -b - Math.sqrt(q)); if (t > max) return -1;
      const hx = ex + dx * t, hy = ey + dy * t, l = Math.hypot(hx, hy) || 1; this.nx = hx / l; this.ny = hy / l; return t;
    }
    castSeg(ax, ay, bx, by, rad, ox, oy, dx, dy, max) { // capsule
      let best = -1, bnx = 0, bny = 0; const ux = bx - ax, uy = by - ay, len = Math.hypot(ux, uy), ex = ux / len, ey = uy / len;
      for (let s = -1; s <= 1; s += 2) {
        const nx = -ey * s, ny = ex * s, dn = dx * nx + dy * ny; if (dn >= 0) continue;
        let t = ((ax - ox) * nx + (ay - oy) * ny + rad) / dn; if (t < -0.02 || t > max) continue; t = Math.max(0, t);
        const k = (ox + dx * t - ax) * ex + (oy + dy * t - ay) * ey; if (k < 0 || k > len) continue;
        if (best < 0 || t < best) { best = t; bnx = nx; bny = ny; }
      }
      let t = this.castPoint(ax, ay, rad, ox, oy, dx, dy, max); if (t >= 0 && (best < 0 || t < best)) { best = t; bnx = this.nx; bny = this.ny; }
      t = this.castPoint(bx, by, rad, ox, oy, dx, dy, max); if (t >= 0 && (best < 0 || t < best)) { best = t; bnx = this.nx; bny = this.ny; }
      this.nx = bnx; this.ny = bny; return best;
    }
    castPoly(p, ox, oy, dx, dy, max) {
      let best = -1, bx = 0, by = 0;
      for (let i = 0; i < 3; i++) { const a = p[i], b = p[(i + 1) % 3], t = this.castSeg(a[0], a[1], b[0], b[1], R, ox, oy, dx, dy, max); if (t >= 0 && (best < 0 || t < best)) { best = t; bx = this.nx; by = this.ny; } }
      this.nx = bx; this.ny = by; return best;
    }
    rotorArms(it) { const out = [], q = T.rotator, n = it.arms === 4 ? 2 : 1, e = q.reach - q.thick / 2; for (let i = 0; i < n; i++) { const a = (it.ang + i * 90) * D2R; out.push([it.cx - Math.cos(a) * e, it.cy - Math.sin(a) * e, it.cx + Math.cos(a) * e, it.cy + Math.sin(a) * e]); } return out; }
    castRotor(it, ox, oy, dx, dy, max) {
      if (Math.abs(ox - it.cx) > 2 + max || Math.abs(oy - it.cy) > 2 + max) return -1;
      let best = this.castPoint(it.cx, it.cy, T.rotator.hub + R, ox, oy, dx, dy, max), bx = this.nx, by = this.ny;
      for (const s of this.rotorArms(it)) { const t = this.castSeg(s[0], s[1], s[2], s[3], R + T.rotator.thick / 2, ox, oy, dx, dy, max); if (t >= 0 && (best < 0 || t < best)) { best = t; bx = this.nx; by = this.ny; } }
      this.nx = bx; this.ny = by; return best;
    }
    // Nearest hit over walls, static grid and moving colliders
    trace(x, y, dx, dy, max) {
      let best = max, hit = null, nx = 0, ny = 0; const W = this.W;
      const wall = (t, a, b) => { if (t <= best) { best = Math.max(0, t); hit = "wall"; nx = a; ny = b; } };
      if (dx < 0) wall((R - x) / dx, 1, 0); else if (dx > 0) wall((W - R - x) / dx, -1, 0);
      if (dy < 0) wall((R - y) / dy, 0, 1);
      const ex = x + dx * best, ey = y + dy * best;
      const c0 = Math.max(0, Math.floor(Math.min(x, ex) - R)), c1 = Math.min(W - 1, Math.floor(Math.max(x, ex) + R)), r0 = Math.max(0, Math.floor(Math.min(y, ey) - R)), r1 = Math.min(this.H - 1, Math.floor(Math.max(y, ey) + R));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const g = this.grid[r * W + c]; if (g) for (const it of g) { const t = this.cast(it, x, y, dx, dy, best); if (t >= 0 && (t < best || !hit)) { best = t; hit = it; nx = this.nx; ny = this.ny; } } }
      for (const it of this.moving) { const t = this.cast(it, x, y, dx, dy, best); if (t >= 0 && (t < best || !hit)) { best = t; hit = it; nx = this.nx; ny = this.ny; } }
      this.hitT = best; this.hitN = [nx, ny]; return hit;
    }
    fly(b) {
      let left = b.v * DT; b.age += DT; b.stuck += DT; this.pushOut(b);
      for (let i = 0; i < B.maxBounces && left > 1e-5; i++) {
        const hit = this.trace(b.x, b.y, b.dx, b.dy, left);
        if (!hit) { b.x += b.dx * left; b.y += b.dy * left; break; }
        const t = this.hitT, nx = this.hitN[0], ny = this.hitN[1];
        b.x += b.dx * t + nx * SKIN * 0.1; b.y += b.dy * t + ny * SKIN * 0.1; left -= t;
        const ix = b.dx, iy = b.dy;
        if (ix * nx + iy * ny >= 0) continue;
        if (hit !== "wall") { this.contact(b, hit, nx, ny); this.seams(b, hit, ix, iy); }
        b.n++; const v = B.speed0 + (B.speed1 - B.speed0) * Math.min(1, B.gainPerHit * b.n); left *= v / b.v; b.v = v;
        const k = -2 * (ix * nx + iy * ny); let d = minVertical(ix + nx * k, iy + ny * k, nx, ny);
        if (b.stuck > B.stuckTime) { const s = B.stuckAngle * D2R, q = [d[0] * Math.cos(s) - d[1] * Math.sin(s), d[0] * Math.sin(s) + d[1] * Math.cos(s)]; if (q[0] * nx + q[1] * ny > 0) d = q; }
        b.dx = d[0]; b.dy = d[1];
        this.emit("bounce", { id: b.id, x: b.x - nx * R, y: b.y - ny * R, nx, ny, wall: hit === "wall", type: hit.type });
      }
      if (b.y > this.lavaY && b.dy > 0) { b.dead = true; this.emit("sink", { id: b.id, x: b.x, y: b.y, dx: b.dx, dy: b.dy }); }
    }
    pushOut(b) { // moving walls can overlap a ball between steps
      for (const it of this.moving) {
        if (it.type === ROTATOR) {
          if (Math.abs(b.x - it.cx) > 1.4 || Math.abs(b.y - it.cy) > 1.4) continue;
          for (const s of this.rotorArms(it)) {
            const ux = s[2] - s[0], uy = s[3] - s[1], k = Math.max(0, Math.min(1, ((b.x - s[0]) * ux + (b.y - s[1]) * uy) / (ux * ux + uy * uy)));
            const qx = b.x - s[0] - ux * k, qy = b.y - s[1] - uy * k, d = Math.hypot(qx, qy), need = R + T.rotator.thick / 2; if (d < need && d > 1e-6) this.shove(b, qx / d, qy / d, need - d, it);
          }
        } else {
          const cx = Math.max(it.x, Math.min(it.x1, b.x)), cy = Math.max(it.y, Math.min(it.y1, b.y)), qx = b.x - cx, qy = b.y - cy, d = Math.hypot(qx, qy);
          if (d >= R) continue;
          if (d > 1e-6) this.shove(b, qx / d, qy / d, R - d, it);
          else { const l = b.x - it.x, r = it.x1 - b.x, u = b.y - it.y, w = it.y1 - b.y, m = Math.min(l, r, u, w); this.shove(b, m === l ? -1 : m === r ? 1 : 0, m === u ? -1 : m === w && m !== l && m !== r ? 1 : 0, m + R, it); }
        }
      }
      if (b.x < R) b.x = R; if (b.x > this.W - R) b.x = this.W - R; if (b.y < R) b.y = R;
    }
    shove(b, nx, ny, d, it) {
      const x = b.x + nx * (d + SKIN), y = b.y + ny * (d + SKIN);
      if (!this.blocked(x, y)) { b.x = x; b.y = y; }
      if (b.dx * nx + b.dy * ny < 0) { const k = -2 * (b.dx * nx + b.dy * ny), q = minVertical(b.dx + nx * k, b.dy + ny * k, nx, ny); b.dx = q[0]; b.dy = q[1]; b.n++; b.v = B.speed0 + (B.speed1 - B.speed0) * Math.min(1, B.gainPerHit * b.n); this.emit("hit", { id: it.id, type: it.type, x: b.x, y: b.y, nx, ny, hp: 0 }); }
    }
    blocked(x, y) {
      if (x < R || x > this.W - R || y < R) return true;
      for (let r = Math.floor(y - R); r <= Math.floor(y + R); r++) for (let c = Math.floor(x - R); c <= Math.floor(x + R); c++) { const g = r >= 0 && r < this.H && c >= 0 && c < this.W && this.grid[r * this.W + c]; if (g) for (const it of g) { const qx = x - Math.max(it.x, Math.min(it.x1, x)), qy = y - Math.max(it.y, Math.min(it.y1, y)); if (it.type !== CORNER && qx * qx + qy * qy < R * R - 1e-4) return true; } }
      return false;
    }
    pairs() { // equal balls bounce off each other
      const a = this.balls;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
        const p = a[i], q = a[j], x = q.x - p.x, y = q.y - p.y, d = Math.hypot(x, y);
        if (p.dead || q.dead || d >= 2 * R || d < 1e-6 || p.y > this.H + 1 || q.y > this.H + 1) continue;
        const nx = x / d, ny = y / d, vp = p.dx * p.v * nx + p.dy * p.v * ny, vq = q.dx * q.v * nx + q.dy * q.v * ny; if (vp - vq <= 0) continue;
        const px = p.dx * p.v + nx * (vq - vp), py = p.dy * p.v + ny * (vq - vp), qx = q.dx * q.v + nx * (vp - vq), qy = q.dy * q.v + ny * (vp - vq);
        if (px * px + py * py > 1e-6) { const m = minVertical(px, py, -nx, -ny); p.dx = m[0]; p.dy = m[1]; }
        if (qx * qx + qy * qy > 1e-6) { const m = minVertical(qx, qy, nx, ny); q.dx = m[0]; q.dy = m[1]; }
        if (Math.abs(p.dx * nx + p.dy * ny) > 0.9) { let k = p.stuck; p.stuck = q.stuck; q.stuck = k; k = p.n; p.n = q.n; q.n = k; k = p.v; p.v = q.v; q.v = k; } // head-on: a full exchange
        this.emit("pair", { x: p.x + x / 2, y: p.y + y / 2 });
      }
    }
    contact(b, it, nx, ny) {
      if (it.breakable) { b.stuck = 0; this.damage(it, 1, nx, ny, b); } else this.emit("hit", { id: it.id, type: it.type, x: b.x - nx * R, y: b.y - ny * R, nx, ny, hp: 0 });
    }
    seams(b, first, dx, dy) { // Ball.HandleSeamBlockHits
      const q = R + SKIN + SEAM, seen = [first];
      for (let r = Math.floor(b.y - q); r <= Math.floor(b.y + q); r++) for (let c = Math.floor(b.x - q); c <= Math.floor(b.x + q); c++) {
        const g = r >= 0 && r < this.H && c >= 0 && c < this.W && this.grid[r * this.W + c]; if (!g) continue;
        for (const it of g.slice()) {
          if (!it.breakable || !it.alive || seen.includes(it)) continue; seen.push(it);
          const x = Math.max(it.x, Math.min(it.x1, b.x)) - b.x, y = Math.max(it.y, Math.min(it.y1, b.y)) - b.y;
          if (x * x + y * y > q * q || x * dx + y * dy <= 1e-6) continue;
          b.stuck = 0; this.damage(it, 1, -dx, -dy, b);
        }
      }
    }
    damage(it, n, nx, ny, b, strike) {
      if (!it.alive) return; this.hits += n;
      it.hp = Math.max(0, it.hp - n);
      const x = b ? b.x : (it.x + it.x1) / 2, y = b ? b.y : (it.y + it.y1) / 2;
      if (it.type === LOG && it.hp > 0) { // keeps the first hp+1 cells next to the head
        const k = it.hp + 1; if (it.vert) { if (it.headLow) it.y1 = it.y + k; else it.y = it.y1 - k; } else if (it.headLow) it.x1 = it.x + k; else it.x = it.x1 - k;
        this.regrid();
      }
      this.emit("hit", { id: it.id, type: it.type, hp: it.hp, x, y, nx: nx || 0, ny: ny || 0, strike: !!strike });
      if (it.hp > 0) return;
      it.alive = false; if (this.goals[it.type] > 0) this.goals[it.type]--;
      if (it.type === VAULT) for (const q of this.items) if (q.cover === it.id) q.cover = -1;
      this.regrid(); this.emit("break", { id: it.id, type: it.type, color: it.color, x: (it.x + it.x1) / 2, y: (it.y + it.y1) / 2, strike: !!strike });
    }
    strikeCell(r, c) { // blocks and chests die outright; vaults and logs lose 1 per covered cell
      for (const it of this.items) {
        if (!it.alive || !it.breakable || it.cover >= 0 || !(c + 0.5 > it.x && c + 0.5 < it.x1 && r + 0.5 > it.y && r + 0.5 < it.y1)) continue;
        this.damage(it, it.type === VAULT || it.type === LOG ? 1 : 999, 0, 0, null, true); if (it.type === VAULT) break;
      }
    }
    boosterCells(kind, r, c) {
      const out = [];
      if (kind === "drill") for (let i = this.H - 1; i >= 0; i--) out.push([i, c]);
      else if (kind === "glove") for (let i = 0; i < this.W; i++) out.push([r, i]);
      else for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (y >= 0 && x >= 0 && y < this.H && x < this.W) out.push([y, x]);
      return out;
    }
    /** Aim preview + validity (Cannon.BuildAimRay / ValidateAim). */
    aim(a) {
      if (Math.abs(a) > C.aimLimit + 1e-4) return { valid: false, pts: [] };
      const m = this.muzzle(a); let d = this.dir(a), x = m[0], y = m[1], left = C.maxRay / U, gone = 0, lava = false, target = false; const pts = [[x, y]];
      for (let i = 0; i <= C.maxBounces && left > 1e-4; i++) {
        const drop = d[1] > 0 && y < this.lavaY ? (this.lavaY - y) / d[1] : Infinity, hit = this.trace(x, y, d[0], d[1], left), t = this.hitT;
        if (drop < t) { pts.push([x + d[0] * drop, y + d[1] * drop]); lava = gone + drop <= C.safeRay / U; break; }
        x += d[0] * t; y += d[1] * t; gone += t; left -= t; pts.push([x, y]);
        if (!hit) break; if (hit !== "wall" && hit.breakable) target = true;
        const n = this.hitN, k = -2 * (d[0] * n[0] + d[1] * n[1]); d = minVertical(d[0] + n[0] * k, d[1] + n[1] * k, n[0], n[1]);
        if (i === 0) left = Math.max(left, C.minReflectedRay / U);
      }
      return { valid: !(lava && !target), pts, target };
    }
  }
  Object.assign(Sim, { DT, FLEUR, PEDESTAL, BARRIER, CHEST, LOG, CORNER, VAULT, ROTATOR, NUMBER });
  G.RB_Sim = Sim;
})(typeof window !== "undefined" ? window : globalThis);
