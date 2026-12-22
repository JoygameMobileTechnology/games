// Play controller: input -> simulation -> visual state. UI screens live in ui.js and talk to this through G.on*.
(function (G) {
  "use strict";
  const T = G.RB_T, Sim = G.RB_Sim, S = G.RB_Save, A = G.RB_Audio, FX = G.RB_FX, ST = T.stage, F = T.fx, C = T.cannon, B = T.ball;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D2R = Math.PI / 180, U = T.WORLD_PER_CELL;
  const outBack = (k) => { const s = F.overshoot, q = k - 1; return 1 + q * q * ((s + 1) * q + s); }, inOut = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)), outC = (k) => 1 - Math.pow(1 - k, 3);
  const curve = (c, t) => { for (let i = 1; i < c.length; i++) if (t <= c[i][0]) { const a = c[i - 1], b = c[i], k = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * clamp(k, 0, 1); } return c[c.length - 1][1]; };
  const P = { sim: null, level: 0, state: "idle", frozen: false, now: 0, V: null, run: "", paid: 0, demo: false, noFire: false, target: null, speed: 1, hooks: {} };
  const hook = (k, ...a) => { if (P.hooks[k]) P.hooks[k](...a); };

  // ---- scheduler: drives every timed beat so real time and fast replays share one path ----
  const jobs = [], tw = []; P.time = 0;
  P.later = (t, f, tag) => { const j = { at: P.time + t, f, tag }; jobs.push(j); return j; };
  P.wait = (t, tag) => new Promise((ok) => P.later(t, ok, tag));
  P.tween = (d, f, done, delay, tag) => { const o = { t: -(delay || 0), d, f, done, tag }; tw.push(o); if (!delay) f(0); return o; };
  P.cancel = (tag) => { for (const l of [jobs, tw]) for (let i = l.length - 1; i >= 0; i--) if (l[i].tag === tag) l.splice(i, 1); };
  function runJobs(dt) {
    P.time += dt;
    for (let i = 0; i < jobs.length; i++) if (jobs[i].at <= P.time) { const j = jobs.splice(i--, 1)[0]; j.f(); }
    for (let i = 0; i < tw.length; i++) { const o = tw[i]; o.t += dt; if (o.t < 0) continue; const k = Math.min(1, o.t / o.d); o.f(k); if (k >= 1) { const at = tw.indexOf(o); if (at >= 0) { tw.splice(at, 1); i = Math.min(i, at) - 1; } if (o.done) o.done(); } }
  }

  // ---- level ------------------------------------------------------------
  const can = { angle: 0, from: 0, back: 1, recoil: 9, kick: 1, pop: 1, t: 0 };
  P.start = (n, o) => {
    o = o || {}; P.cancel("play"); FX.clear(); P.level = n; P.paid = 0; P.run = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    const sim = (P.sim = new Sim(G.RB_LEVELS[n - 1])); P.target = null; P.aim = null; P.dimTo = 0; P.dim = 0; P.balls = new Map(); P.sinks = []; P.outlines = []; P.shake = null; P.slow = 9; P.frozen = false; P.winT = 0; P.guide = null; P.tut = null; P.fly = null; P.freeze = 0; P.actor = null; P.shadeTo = 0; P.shadeV = 0;
    can.angle = 0; can.back = 1; can.recoil = 9; const items = new Map(); let r0 = 99, r1 = -1, c0 = 99, c1 = -1;
    for (const it of sim.items) { r0 = Math.min(r0, it.r0); c0 = Math.min(c0, it.c0); r1 = Math.max(r1, it.r0 + it.h - 1); c1 = Math.max(c1, it.c0 + it.w - 1); }
    let top = 0;
    for (const it of sim.items) { const ring = it.type === Sim.CORNER ? 0 : Math.min(it.r0 - r0, it.c0 - c0, r1 - (it.r0 + it.h - 1), c1 - (it.c0 + it.w - 1)); top = Math.max(top, ring); items.set(it.id, { pop: 0, punch: 1, glow: 0, dx: 0, dy: 0, num: it.hp, numS: 1, tilt: 0, px: 0, py: 0, die: 1, len: Math.max(it.w, it.h), saw: 0, ring, hit: 9, big: 0, nx: 0, ny: 0, dead: 0, rip: 9, rx: 0, ry: 0, rev: 9, lh: 0 }); }
    P.V = { sim, blocks: [], items, balls: [], aim: null, sel: null, dim: 0, cannon: { pop: 1, breathe: 0, angle: 0, recoil: 0, sx: 0, sy: 0 }, shake: [0, 0], particles: (fx, dt) => FX.draw(fx, dt) };
    P.reserveShown = sim.reserve; P.R.setLevel(sim); P.R.clearTrails(); P.state = "intro"; P.introT = o.instant ? 9 : -(o.delay || 0); P.introEnd = top * F.ring + F.pop; P.rung = -1; if (!o.instant) can.t = 0;
    stepView(0); hook("reserve", P.reserveShown, false); hook("level", n);
  };
  P.stop = () => { P.cancel("play"); P.state = "idle"; P.target = null; P.aim = null; };
  P.save = () => { if (!P.demo) S.save(); };

  // ---- aiming -----------------------------------------------------------
  P.angleTo = (x, y) => Math.atan2(x - ST.pivotX, ST.pivotY - y) / D2R;
  P.canPlay = () => P.state === "play" && !P.frozen && !P.actor;
  P.down = (x, y) => {
    if (!P.canPlay()) return false; if (P.guide && P.guide.lock) return false;
    if (P.target && P.target.kind !== "unlimited") { if (y < ST.top || y > ST.bottom) return false; P.target.held = true; pick(x, y); return true; }
    P.aim = { live: true, a: 0, ok: false, tick: 0 }; P.move(x, y); hook("aimStart"); return true;
  };
  P.move = (x, y) => {
    if (P.target && P.target.held) return pick(x, y); const m = P.aim; if (!m || !m.live) return;
    const a = P.angleTo(x, y); m.in = Math.abs(a) <= C.aimLimit; const c = clamp(a, -C.aimLimit, C.aimLimit); can.angle = c; can.back = 1; m.a = c;
    const r = m.in ? P.sim.aim(c) : { valid: false, pts: [] }; m.ok = r.valid; const k = Math.round(c / C.tickStep); if (k !== m.tick) { m.tick = k; A.play("aim"); A.vibrate(10); }
  };
  P.up = (x, y) => {
    if (P.target && P.target.held) { P.target.held = false; if (y < ST.top - 60 || y > ST.bottom + 60) { P.target.cell = null; return false; } pick(x, y); return strike(); }
    const m = P.aim; P.aim = null; if (!m || !m.live) return false; if (x !== undefined) { P.aim = m; P.move(x, y); P.aim = null; }
    if (!m.ok || P.noFire) { cancelAim(); return false; }
    if (!P.sim.canShoot()) return false; const ok = P.sim.shoot(m.a); if (ok) { events(); hook("shot"); } return ok;
  };
  P.cancelAim = () => { if (P.aim) { P.aim = null; cancelAim(); } if (P.target) P.target.held = false; };
  function cancelAim() { can.from = can.angle; can.back = 0; }
  function pick(x, y) { const L = P.sim.L, c = clamp(Math.floor(L.x(x)), 0, P.sim.W - 1), r = clamp(Math.floor(L.y(y)), 0, P.sim.H - 1), t = P.target; if (!t.cell || t.cell[0] !== r || t.cell[1] !== c) { t.cell = [r, c]; t.cells = P.sim.boosterCells(t.kind, r, c); A.play("aim"); A.vibrate(10); } }

  // ---- boosters ---------------------------------------------------------
  P.charges = (k) => S.s.boosters[k] || 0;
  P.arm = (kind) => {
    if (!P.canPlay() || P.target || P.sim.over || P.sim.unlimited > 0 || P.charges(kind) < 1) return false;
    P.cancelAim(); P.target = { kind, cell: null, cells: null, held: false }; if (kind === "unlimited") P.sim.unlimitedArmed = true; else P.dimTo = 1; A.play("open"); hook("target", P.target); return true;
  };
  P.disarm = () => { const t = P.target; if (!t || P.actor || (t.kind === "unlimited" && P.sim.unlimited > 0)) return false; P.sim.unlimitedArmed = false; P.target = null; P.dimTo = 0; A.play("close"); hook("target", null); return true; };
  function spend(kind) { if (!P.demo) { S.s.boosters[kind]--; S.save(); } hook("charge", kind); }
  function strike() {
    const t = P.target, sim = P.sim, L = sim.L; if (!t || !t.cell) return false; const k = t.kind, [r, c] = t.cell; let cells, hold, len; spend(k);
    if (k === "drill") { const d = F.drill, a = d.enter + d.windup; cells = t.cells.map(([y, x]) => [y, x, a + (sim.H - 1 - y + 0.5) / sim.H * d.drill]); hold = a + d.drill; len = hold + d.exit; }
    else if (k === "glove") { const d = F.glove; cells = t.cells.map(([y, x]) => [y, x, d.enter + (x + 0.5) / sim.W * d.hit]); hold = d.enter + d.hit + d.wall; len = hold + d.exit; }
    else { const d = F.tnt; cells = t.cells.map(([y, x]) => [y, x, d.drop + Math.max(Math.abs(y - r), Math.abs(x - c)) * 0.02]); hold = d.drop + 0.4; len = hold; }
    sim.strike(cells, hold); P.actor = { k, t: 0, r, c, len, L, x: L.X(c + 0.5), y: L.Y(r + 0.5), done: {} }; hook("strike", k); A.play(k === "drill" ? "drill" : "whoosh"); return true;
  }
  P.revive = (n) => { const sim = P.sim; sim.addBalls(n); hook("revive", n); };

  // ---- simulation events -> feedback --------------------------------------
  const rnd = Math.random, col = (id) => P.R.color(id);
  const ORB = [[1, 0.23, 0.16], [0.21, 0.76, 0.18], [1, 0.79, 0.17], [0.23, 0.65, 1]], PUR = [0.52, 0.2, 0.93], GOLD = [1, 0.72, 0.1], WOOD = [0.8, 0.5, 0.22], NAVY = [0.2, 0.22, 0.48], CYAN = [0.27, 0.77, 1];
  function burst(it, x, y) {
    const L = P.sim.L, cw = L.cw, z = cw / 96.3;
    const sh = (n, c, s, o) => { for (let i = 0; i < n; i++) P.R.shard(x + (rnd() - 0.5) * (it.x1 - it.x) * cw * 0.8, y + (rnd() - 0.5) * (it.y1 - it.y) * L.ch * 0.8, s * z, c, o); };
    if (it.type === Sim.FLEUR || it.type === Sim.NUMBER) { FX.cell(x, y, cw, L.ch); sh(6, col(it.color), 25); sh(4, P.R.face(it.color), 20); A.play("break"); }
    else if (it.type === Sim.CHEST) { FX.boom(x, y, cw * 1.6); sh(18, PUR, 38, { v: 420, life: 1.05 }); sh(12, GOLD, 30, { v: 460, life: 1.1 }); P.outlines.push({ x, y, w: 2 * cw, h: 2 * L.ch, t: 0 }); shake(F.bigShake); A.play("chest"); P.freeze = 0.03; }
    else if (it.type === Sim.VAULT) { FX.boom(x, y, cw * 1.8); sh(20, NAVY, 40, { v: 430, life: 1 }); sh(12, CYAN, 32, { v: 460, life: 1 }); P.outlines.push({ x, y, w: (it.x1 - it.x) * cw, h: (it.y1 - it.y) * L.ch, t: 0 }); shake(F.bigShake); A.play("big"); }
    else if (it.type === Sim.LOG) { FX.boom(x, y, cw); sh(8, [0.88, 0.12, 0.13], 30); sh(8, [0.27, 0.77, 1], 24); FX.chips(x, y, 10); A.play("wood"); A.play("break"); }
    A.vibrate(20);
  }
  const shake = (d) => { P.shake = { t: 0, d: d[0], a: d[1] / U * 96.3, r: d[2], hz: d[3] || 32 }; };
  function events() {
    const sim = P.sim, L = sim.L, ev = sim.events; if (!ev.length) return; const list = ev.splice(0);
    for (const e of list) {
      hook("sim", e, sim);
      const s = e.id !== undefined && P.V.items.get(e.id);
      if (e.e === "shot") { if (!e.free) { hook("reserve", (P.reserveShown = sim.reserve), true); } A.vibrate(20); }
      else if (e.e === "ball") { P.balls.set(e.id, { t: 0, rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, q: 9, spin: 9, dir: 0 }); can.recoil = 0; can.kick = e.n ? 0.6 : 1; const a = e.a * D2R; FX.muzzle(ST.pivotX + Math.sin(a) * ST.muzzle, ST.pivotY - Math.cos(a) * ST.muzzle, a, !e.n); A.play("fire", e.n); }
      else if (e.e === "bounce") { const b = P.balls.get(e.id); if (b) { b.q = 0; b.spin = 0; } if (e.wall) { FX.spark(L.X(e.x), L.Y(e.y), e.nx, e.ny, null, 2); A.play("wall"); } }
      else if (e.e === "hit") {
        const it = sim.items[e.id]; s.nx = e.nx; s.ny = e.ny; s.hit = 0; const x = L.X(e.x), y = L.Y(e.y);
        if (it.breakable) { if (e.hp > 0 || e.strike) s.num = e.hp; if (!e.strike) { FX.spark(x, y, e.nx, e.ny, null, 3); A.play("hit"); A.vibrate(20); } }
        if (it.type === Sim.CHEST && e.hp > 0) { const i = 3 - e.hp; if (i >= 0) { const ox = L.X((it.x + it.x1) / 2 + (i % 2 ? 0.4 : -0.4)), oy = L.Y((it.y + it.y1) / 2 + (i < 2 ? -0.45 : 0.35)) - 14; FX.splash(ox, oy, ORB[i], 10); } else { FX.splash(L.X((it.x + it.x1) / 2), L.Y((it.y + it.y1) / 2), GOLD, 9); P.R.shard(L.X((it.x + it.x1) / 2), L.Y((it.y + it.y1) / 2), 46, PUR, { v: 300 }); P.R.shard(L.X((it.x + it.x1) / 2), L.Y((it.y + it.y1) / 2), 46, PUR, { v: 300 }); } A.play("break"); }
        if (it.type === Sim.LOG && e.hp > 0) { s.lh = 0; const hx = it.vert ? (it.x + it.x1) / 2 : it.headLow ? it.x + 0.9 : it.x1 - 0.9, hy = it.vert ? (it.headLow ? it.y + 0.9 : it.y1 - 0.9) : (it.y + it.y1) / 2; FX.chips(L.X(hx), L.Y(hy), 8); A.play("wood"); }
        if (it.type === Sim.BARRIER || it.type === Sim.ROTATOR) { s.off = it.vert ? e.y - (it.y + it.y1) / 2 : e.x - (it.x + it.x1) / 2; FX.spark(x, y, e.nx, e.ny, [1, 0.85, 0.4], 3); A.play("metal"); }
        if (it.type === Sim.CORNER || it.type === Sim.PEDESTAL) { FX.spark(x, y, e.nx, e.ny, null, 2); A.play("wall"); }
      } else if (e.e === "break") { const it = sim.items[e.id]; s.dead = 0.0001; s.num = 0; burst(it, L.X(e.x), L.Y(e.y)); if (it.type === Sim.VAULT) for (const q of sim.items) if (P.wasCovered.has(q.id) && q.cover < 0) { P.V.items.get(q.id).rev = 0; P.wasCovered.delete(q.id); } hook("goal"); }
      else if (e.e === "sink") { const b = P.balls.get(e.id); P.balls.delete(e.id); P.sinks.push(Object.assign(b || { rx: 0, ry: 0, rz: 0 }, { t: 0, x: L.X(e.x), y: L.Y(e.y), dx: e.dx })); FX.lava(L.X(e.x), L.Y(e.y) + 14); A.play("sink"); }
      else if (e.e === "low") { if (!P.demo) { P.slow = 0; hook("low"); A.play("low"); } }
      else if (e.e === "unlimitedStart") { spend("unlimited"); hook("unlimited", true); A.play("unlimited"); }
      else if (e.e === "unlimitedEnd") { P.target = null; hook("target", null); hook("unlimited", false); }
      else if (e.e === "win") win(); else if (e.e === "lose") lose();
    }
  }
  function win() {
    P.state = "win"; P.aim = null; P.target = null; P.dimTo = 0; if (P.guide) hook("guideEnd");
    P.granted = P.demo ? false : S.win(P.level, P.run); hook("win", P.level);
  }
  function lose() { P.state = "lose"; P.aim = null; P.later(0.25, () => hook("lose"), "play"); }

  // ---- visual state -------------------------------------------------------
  P.step = (dt) => {
    runJobs(dt); if (!P.sim || P.state === "idle") return; if (P.frozen) return;
    if (P.freeze > 0) { P.freeze -= dt; return; }
    if (P.state === "intro") {
      P.introT += dt; const r = Math.floor(P.introT / F.ring); if (P.introT >= 0 && r > P.rung && r * F.ring < P.introEnd - F.pop + 0.01) { P.rung = r; A.play("ring", r); }
      if (P.introT >= P.introEnd) { P.state = "play"; hook("ready"); }
    }
    let n = 1; P.slow += dt; if (P.slow < T.lowBall.slowTime) { P.acc = (P.acc || 0) + T.lowBall.slow; n = P.acc >= 1 ? 1 : 0; if (n) P.acc -= 1; }
    if (n && P.state !== "intro") { P.wasCovered = P.wasCovered || new Set(); P.sim.step(); events(); }
    stepView(dt * (P.slow < T.lowBall.slowTime ? Math.max(T.lowBall.slow, 0.2) : 1));
  };
  function stepView(dt) {
    const sim = P.sim, V = P.V, L = sim.L, cw = L.cw; const bl = (V.blocks.length = 0, V.blocks); if (!P.cov || P.cov !== sim) { P.cov = sim; P.wasCovered = new Set(sim.items.filter((i) => i.cover >= 0).map((i) => i.id)); }
    for (const it of sim.items) {
      const s = V.items.get(it.id); s.hit += dt; s.rip += dt; s.rev += dt; s.lh += dt;
      if (P.state === "intro") { const k = (P.introT - s.ring * F.ring) / F.pop; s.pop = k <= 0 ? 0 : k >= 1 ? 1 : Math.max(0, outBack(k)); } else s.pop = 1;
      if (it.cover >= 0) s.pop = 0; else if (s.rev < 0.2) s.pop = Math.max(0.1, outBack(Math.min(1, s.rev / 0.2)));
      if (s.dead) { s.dead += dt; s.die = Math.max(0, 1 - s.dead / F.destroy); s.glow = 0.75; }
      else { s.punch = s.hit < 0.15 && it.breakable ? curve(F.mesh, s.hit) : 1; s.numS = s.hit < 0.17 ? curve(F.number, s.hit) : 1; s.glow = s.hit < 0.25 && it.breakable ? curve(F.glow, s.hit) * F.glowMax : 0; }
      const nd = it.type === Sim.BARRIER || it.type === Sim.ROTATOR || it.type === Sim.CORNER || it.type === Sim.PEDESTAL ? 0 : s.hit < F.nudgeOut ? s.hit / F.nudgeOut : s.hit < F.nudgeOut + F.nudgeBack ? 1 - outC((s.hit - F.nudgeOut) / F.nudgeBack) : 0;
      s.dx = -s.nx * F.nudge * cw * nd; s.dy = -s.ny * F.nudge * cw * nd;
      if (s.rip < 0.4) { const q = F.tnt, k = s.rip < q.out ? s.rip / q.out : s.rip < q.out + q.back ? 1 - outC((s.rip - q.out) / q.back) : 0; if (s.rip > 0) { s.dx += s.rx * q.recoil * cw * k; s.dy += s.ry * q.recoil * cw * k; } }
      if (it.type === Sim.BARRIER) { const w = T.barrier, k = s.hit < w.wobble ? 1 - s.hit / w.wobble : 0, o = Math.sin(s.hit * w.freq * 6.283); const half = Math.max(it.w, it.h) / 2; s.tilt = -clamp((s.off || 0) / half, -1, 1) * w.tilt * D2R * k * Math.cos(s.hit * w.freq * 3) * (s.hit < w.wobble ? 1 : 0); s.px = -s.nx * w.push * cw * k * k * Math.abs(Math.cos(s.hit * 9)); s.py = -s.ny * w.push * cw * k * k * Math.abs(Math.cos(s.hit * 9)) + 0 * o; }
      if (it.type === Sim.ROTATOR) { const t = s.hit; s.punch = t < 0.267 ? (t < 0.05 ? 1 - 0.10 * t / 0.05 : t < 0.14 ? 0.90 + 0.18 * (t - 0.05) / 0.09 : 1.08 - 0.08 * (t - 0.14) / 0.127) : 1; }
      if (it.type === Sim.LOG) { const full = it.vert ? it.y1 - it.y : it.x1 - it.x; s.len = s.lh < T.log.feed ? full + (1 - s.lh / T.log.feed) * (it.hp < it.max ? 1 : 0) : full; s.saw = s.lh < 0.25 && it.hp < it.max ? Math.sin(s.lh * 150) * 0.035 * (1 - s.lh / 0.25) : 0; }
      if ((it.type === Sim.FLEUR || it.type === Sim.NUMBER) && (it.alive || s.die > 0)) bl.push(it);
    }
    // balls
    const out = (V.balls.length = 0, V.balls), roll = Math.min(B.maxRoll * D2R, 26);
    for (const b of sim.balls) {
      let q = P.balls.get(b.id); if (!q) P.balls.set(b.id, (q = { t: 1, rx: 0, ry: 0, rz: 0, q: 9, spin: 9 })); q.t += dt; q.q += dt; q.spin += dt; q.rx += b.dy * roll * dt; q.ry += b.dx * roll * dt; if (q.spin < B.hitSpinTime) q.rz += B.hitSpin * D2R * (1 - q.spin / B.hitSpinTime) * dt;
      out.push({ id: b.id, x: L.X(b.x), y: L.Y(b.y), r: B.radius * cw, s: Math.min(1, 0.6 + q.t * 8), z: 24, dir: Math.atan2(-b.dy, b.dx), st: q.q < B.squashTime ? B.squash - 1 : B.stretch - 1, rx: q.rx, ry: q.ry, rz: q.rz });
    }
    for (let i = P.sinks.length - 1; i >= 0; i--) { const b = P.sinks[i]; b.t += dt; const k = b.t / 0.42; if (b.t > B.sinkTime) { P.sinks.splice(i, 1); continue; } if (k < 1) out.push({ x: b.x + b.dx * B.sinkSlide * cw * outC(k), y: b.y + 26 * k, r: B.radius * cw, s: 1 - 0.55 * k, z: 6, rx: b.rx + k * 3, ry: b.ry, rz: b.rz, a: k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65, tint: 1 - k * 0.3, noShadow: true }); }
    if (P.fly) for (const b of P.fly) if (b.s > 0) out.push(b);
    // cannon
    can.t += dt; can.recoil += dt; if (can.back < 1) { can.back = Math.min(1, can.back + dt / C.returnTime); can.angle = can.from * (1 - outC(can.back)); }
    const rk = can.recoil / C.recoilTime, rec = rk < 1 ? (rk < 0.25 ? rk / 0.25 : 1 - outC((rk - 0.25) / 0.75)) * can.kick : 0, cn = V.cannon; cn.angle = can.angle; cn.recoil = rec * C.recoilDistance / U * 96.3; cn.sx = rec * C.recoilScale; cn.sy = rec * C.recoilScale; cn.breathe = 0.008 * Math.sin(P.time * 2.1); cn.pop = P.state === "intro" ? clamp(outBack(clamp((P.introT + 0.1) / 0.35, 0, 1)), 0, 1.2) : 1;
    // aim dots
    if (P.tut && P.state === "play") { can.angle = P.tut.a; can.back = 1; }
    P.shadeV = (P.shadeV || 0) + clamp((P.shadeTo || 0) - (P.shadeV || 0), -dt / 0.35, dt / 0.35); V.shade = P.shadeV;
    const m = P.aim || (P.tut && P.tut.show ? { live: true, in: true, ok: true, a: P.tut.a } : null); if (m && m.live && m.in && P.state === "play") {
      const r = sim.aim(m.a), dots = [], sp = C.dotSpacing / U; P.dotT = ((P.dotT || 0) + dt * C.dotSpeed / U) % sp; let d = P.dotT, acc = 0, tot = 0; for (let i = 1; i < r.pts.length; i++) tot += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
      for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); while (d <= acc + l) { const k = (d - acc) / (l || 1), left = (tot - d) / sp, e = clamp(left / C.dotFade, 0, 1); dots.push({ x: L.X(p[0] + (q[0] - p[0]) * k), y: L.Y(p[1] + (q[1] - p[1]) * k), s: 17 * (C.dotMinScale + (1 - C.dotMinScale) * e), a: (m.ok ? 1 : 0.4) * Math.min(1, 0.35 + e) }); d += sp; if (dots.length > 70) break; } acc += l; if (dots.length > 70) break; }
      V.aim = { dots };
    } else V.aim = null;
    // booster tint
    P.dim += clamp(P.dimTo - P.dim, -dt / F.dimTime, dt / F.dimTime); V.dim = P.dim; V.sel = P.target && P.target.cells ? P.target.cells : P.guide && P.guide.cells ? P.guide.cells : P.dim > 0 ? V.sel : null; actor(dt);
    for (let i = P.outlines.length - 1; i >= 0; i--) { const o = P.outlines[i]; o.t += dt; if (o.t > 0.32) P.outlines.splice(i, 1); }
    const k = P.shake; if (k) { k.t += dt; if (k.t > k.d) { P.shake = null; V.shake[0] = V.shake[1] = 0; } else { const e = k.a * (1 - k.t / k.d); V.shake[0] = Math.sin(k.t * k.hz * 6.283) * e; V.shake[1] = Math.cos(k.t * k.hz * 5.1) * e; } }
  }
  function actor(dt) {
    const o = P.actor, X = P.R.actors; for (const n in X) X[n].visible = false; if (!o) return; o.t += dt; const t = o.t, L = o.L, cw = L.cw, sim = P.sim;
    const put = (m, x, y, z, s, rot) => { m.visible = true; m.position.set(x, -y, z); m.scale.setScalar(s); m.rotation.set(0, 0, rot || 0); };
    if (o.k === "drill") {
      const d = F.drill, y0 = ST.bottom + 70, y1 = ST.top - 90, a = d.enter + d.windup; let y = y0, s = cw * 1.25;
      if (t < d.enter) s *= outBack(t / d.enter); else if (t < a) { const k = (t - d.enter) / d.windup; y = y0 + 34 * Math.sin(k * Math.PI / 2) + Math.sin(t * 90) * 3; } else if (t < a + d.drill) { const k = (t - a) / d.drill; y = L.Y(sim.H * (1 - k)) + 20; if (!o.sh) { o.sh = 1; shake([d.drill, F.drillShake[0], F.drillShake[1], F.drillShake[2]]); } if (rnd() < 0.5) FX.add({ x: o.x + (rnd() - 0.5) * 50, y: y + 60, vy: 120, s0: 30, s1: 80, cell: FX.C.SMOKE, a: 0.6, life: 0.35 }); } else { const k = (t - a - d.drill) / d.exit; y = L.Y(0) + 20 - 160 * k; s *= 1 - clamp(k, 0, 1); }
      if (t < a + d.drill + d.exit) { put(X.drill, o.x, y, 60, s); X.drill.rotation.y = t * (t < a ? 10 + t * 20 : 34); }
    } else if (o.k === "glove") {
      const d = F.glove, x0 = ST.left - 34, y = o.y; let bx = x0, gx; const kIn = clamp(t / d.enter, 0, 1), th = clamp((t - d.enter) / d.hit, 0, 1), hold = d.enter + d.hit + d.wall, kout = clamp((t - hold) / d.exit, 0, 1); bx = x0 - 190 * (1 - outBack(kIn)) - 230 * kout; const tip = kout > 0 ? 1 - kout * 1.05 : th; gx = bx + 40 + Math.max(0, tip) * (ST.right - x0 - 95);
      if (th > 0 && !o.done.w) { o.done.w = 1; A.play("glove"); } if (th >= 1 && !o.done.s) { o.done.s = 1; shake([d.wall, 0.055, 0.35, 32]); FX.spark(ST.right, y, -1, 0, null, 8); A.play("big"); }
      put(X.glovebox, bx, y, 40, cw); put(X.glove, gx, y, 62, cw * (1.05 + 0.08 * Math.sin(th * Math.PI))); const w = Math.max(2, gx - bx - 20); X.arm.visible = w > 24; X.arm.position.set(bx + 20 + w / 2, -y, 30); X.arm.scale.set(w, cw, cw * 0.6); X.arm.rotation.set(0, 0, 0);
    } else {
      const d = F.tnt, k = clamp(t / d.drop, 0, 1); if (k < 1) { const e = k * k; put(X.tnt, o.x, o.y - d.height * L.ch * (1 - e), 90, cw * (d.scale + (1.15 - d.scale) * e), Math.sin(k * 7) * 0.3 * (1 - k)); }
      else if (!o.done.b) { o.done.b = 1; FX.boom(o.x, o.y, cw * 2.6); FX.boom(o.x, o.y, cw * 1.6); shake([F.tntShake, 0.12, 1, 32]); A.play("big"); A.vibrate(40); for (const it of sim.items) { const x = (it.x + it.x1) / 2 - o.c - 0.5, y = (it.y + it.y1) / 2 - o.r - 0.5, l = Math.hypot(x, y); if (it.alive && l > 0.5 && l < 6 && it.type !== Sim.BARRIER) { const s = P.V.items.get(it.id); s.rx = x / l; s.ry = y / l; s.rip = -l * d.perCell; } } }
    }
    if (t >= o.len && !sim.strikes.length) { P.actor = null; P.target = null; P.dimTo = 0; P.V.sel = null; for (const n in X) X[n].visible = false; hook("target", null); }
  }
  P.render = (dt) => { if (P.state === "idle" || !P.sim) return; for (const o of P.outlines) { const k = o.t / 0.32, s = 1 + 0.18 * outC(k); FX.add({ x: o.x, y: o.y, s0: o.w * s, s1: o.w * s, h: o.h / o.w, cell: FX.C.SQUARE, a: 1 - k, life: 0.03, t: 0.0001 }); } P.R.lava(P.time); P.R.draw(P.V, P.frozen ? 0 : dt); };
  G.RB_Play = P;
})(window);
