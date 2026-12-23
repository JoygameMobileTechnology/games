/* Battle simulation — implements spec/core-rules.json literally on fixed ticks.
   rule_turn_based_duel, rule_drag_axis_aim_release_fire, rule_move_buttons_fuel (refuted: fuel carries over),
   rule_ballistic_shell_voxel_craters, rule_damage_zones, rule_water_kill_zone, rule_win_enemy_hp_zero,
   rule_lose_own_hp_zero_no_revive, rule_tutorial_missions. */
(function (global) {
  "use strict";
  const T = global.THREE;
  const D = global.TB_DATA;
  const C = D.combat;
  const DEG = Math.PI / 180;
  const PX_PER_DEG_PITCH = 3.2, PX_PER_DEG_YAW = 4.5, AXIS_LOCK_PX = 6;
  // ShootingConfig: PreviewMaxDistance 100 Unity units (= 50 m at our 0.5 scale), sampled densely for a smooth ribbon.
  const CAM_BACK = 8.6, CAM_UP = 4.5, CAM_MIN_BACK = 6.5, CAM_MIN_UP = 2.8; // aim camera rig (m)
  const PREVIEW_LEN = 50, PREVIEW_DT = 0.02;
  const SHELL_GEO = new T.SphereGeometry(0.16, 10, 8), SHELL_MAT = new T.MeshLambertMaterial({ color: 0x22252a });

  const v3 = () => new T.Vector3();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Tank suspension spring (A, D5 "tank-like"): body pitch/roll respond to acceleration and blasts, ~1.9 Hz, damping ratio ~0.4.
  const SUSP_K = 140, SUSP_D = 10, SUSP_G = 0.8;

  class Battle {
    constructor(world, o) {
      this.world = world;
      this.o = o;
      this.mission = o.mission;
      this.rng = global.WorldUtil.rng(o.seed || 1);
      this.events = [];
      const map = world.buildMap(o.mission.map, o.mission.n);
      if (o.mission.advance) { // sandbox Shore Drill: park the player on the beach, facing the enemy
        const to = map.enemyPos.clone().sub(map.playerPos).setY(0).normalize();
        map.playerPos.addScaledVector(to, o.mission.advance).add(new T.Vector3(-to.z, 0, to.x).multiplyScalar(o.mission.side || 0)); // middle of the island_5 spit
        map.playerPos.y = world.groundAt(map.playerPos.x, map.playerPos.z, map.playerPos.y + 2, 0.3);
      }
      world.setWeather(o.weather || "clear");
      this.time = 0;
      this.phase = "intro"; this.pt = 0;
      this.turn = 0; this.enemyShots = 0;
      this.shots = 0; this.hits = 0;
      this.player = this.makeSide("player", o.player.kind, map.playerPos, o.player.hp, o.player.fuel, o.player.shotDmg);
      this.enemy = this.makeSide("enemy", o.mission.pool === "Tutorial" ? "target" : o.enemy.kind, map.enemyPos, o.mission.hp, 0, o.mission.dmg);
      this.player.name = "You"; this.enemy.name = o.enemy.name;
      this.faceEach();
      this.player.pitch = 0; this.player.yaw = 0;
      this.enemy.pitch = 12; this.enemy.yaw = 0;
      this.drag = null; this.moveHeld = 0;
      this.detQueue = []; this.lastDet = -1; this.action = null;
      this.shell = null;
      this.outcome = null; this.resultAt = 0; this.ended = false;
      this.tutorial = o.mission.n === 1 ? "aim" : o.mission.n === 2 && !o.moveTutDone ? "move" : null;
      this.handVisible = !!this.tutorial;
      this.noFire = !!o.noFire;
      this.lastHitInfo = null;
      this.prevAim = null; this.refSol = null; this.pv = {};
      if (this.tutorial === "aim") this.refSol = this.solve(this.player, this.enemy.pos.clone().add(new T.Vector3(0, 0.9, 0)));
      this.restCam(true);
    }
    emit(type, data) { this.events.push({ type, data: data || {} }); }
    makeSide(team, kind, pos, hp, fuel, shotDmg) {
      const model = global.Voxel.makeTank(kind);
      this.world.addTank(model);
      const s = { team, kind, model, pos: pos.clone(), y: pos.y, vy: 0, heading: 0, hp, maxHp: hp, fuel, maxFuel: fuel, shotDmg, pitch: 0, yaw: 0, alive: true, sinking: 0, flash: 0, recoil: 0, bob: 0, tilt: 0, roll: 0, dead: null, drive: 0,
        input: 0, vel: 0, kv: 0, bp: 0, bpv: 0, rp: 0, rpv: 0, tread: 0 };
      return s;
    }
    faceEach() {
      const p = this.player, e = this.enemy;
      p.heading = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
      e.heading = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
      this.placeModel(p); this.placeModel(e);
    }
    forward(s) { return new T.Vector3(Math.sin(s.heading), 0, Math.cos(s.heading)); }
    // ------------------------------------------------------------- input (same path for touch and QA)
    canAct() { return this.phase === "aim" && this.player.alive && !this.outcome; }
    /** D5: driving is allowed on the player turn AND from the moment the enemy shell leaves its barrel until it resolves,
        so the player can roll out of the incoming arc. Aiming / firing stay locked to the player turn. */
    canDrive() {
      if (!this.player.alive || this.outcome) return false;
      if (this.phase === "aim") return true;
      if (!C.dodgeWindow) return false;
      return (this.phase === "fly" && this.shell && this.shell.owner === "enemy") || (this.phase === "impact" && this.impactOwner === "enemy");
    }
    get move() { return this.canDrive() ? this.moveHeld : 0; }
    set move(v) { this.moveHeld = v; }
    dodging() { return this.canDrive() && this.phase !== "aim"; }
    aimStart(x, y) {
      if (!this.canAct()) return false;
      this.drag = { x0: x, y0: y, axis: null, p0: this.player.pitch, y0v: this.player.yaw };
      this.handVisible = false;
      this.emit("aimStart");
      return true;
    }
    aimMove(x, y) {
      const d = this.drag;
      if (!d || !this.canAct()) return;
      const dx = x - d.x0, dy = y - d.y0;
      if (!d.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= AXIS_LOCK_PX) d.axis = C.aimFree2Axis ? "free" : Math.abs(dy) >= Math.abs(dx) ? "v" : "h";
      const p = this.player;
      // D5 user revision: while held, the drag steers pitch (vertical) and yaw (horizontal) together — no single-axis lock.
      if (d.axis === "v" || d.axis === "free") p.pitch = clamp(d.p0 - dy / PX_PER_DEG_PITCH, C.pitchMin, C.pitchMax);
      if (d.axis === "h" || d.axis === "free") p.yaw = clamp(d.y0v + dx / PX_PER_DEG_YAW, -C.yawMax, C.yawMax);
    }
    aimEnd() {
      const d = this.drag;
      this.drag = null;
      if (!d || !this.canAct()) return false;
      if (this.noFire) return false;
      this.fire(this.player);
      return true;
    }
    aimCancel() { this.drag = null; }
    /** Raw button state is kept even while driving is locked, so a button held through the enemy's aim reacts the instant its shell is out. */
    setMove(dir) { this.moveHeld = this.player.alive && !this.outcome ? dir : 0; if (dir && this.canDrive() && this.tutorial === "move") { this.handVisible = false; this.moveTutSeen = true; } }
    // ------------------------------------------------------------- ballistics
    muzzleOf(s) {
      s.model.root.updateMatrixWorld(true);
      const pos = new T.Vector3(); s.model.muzzle.getWorldPosition(pos);
      return pos;
    }
    dirOf(s) {
      const psi = s.heading - s.yaw * DEG * (s.team === "player" ? 1 : 1);
      return new T.Vector3(Math.sin(psi) * Math.cos(s.pitch * DEG), Math.sin(s.pitch * DEG), Math.cos(psi) * Math.cos(s.pitch * DEG));
    }
    /** Solve pitch/yaw so the shot from side s lands on point tgt (low arc). */
    solve(s, tgt) {
      const save = [s.pitch, s.yaw];
      let pitch = s.pitch, yaw = 0;
      for (let it = 0; it < 4; it++) {
        s.pitch = pitch; s.yaw = yaw; this.placeModel(s);
        const m = this.muzzleOf(s);
        const dx = tgt.x - m.x, dz = tgt.z - m.z, dist = Math.hypot(dx, dz), h = tgt.y - m.y;
        const v = C.shellSpeed, g = C.gravity;
        const disc = v ** 4 - g * (g * dist * dist + 2 * h * v * v);
        const th = disc < 0 ? 45 * DEG : Math.atan((v * v - Math.sqrt(disc)) / (g * dist));
        pitch = Math.max(C.pitchMin, Math.min(C.pitchMax, th / DEG));
        const want = Math.atan2(dx, dz);
        let dy = s.heading - want; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
        yaw = Math.max(-C.yawMax, Math.min(C.yawMax, dy / DEG));
      }
      s.pitch = save[0]; s.yaw = save[1]; this.placeModel(s);
      return { pitch, yaw };
    }
    /** Trajectory preview from side s at the given angles, truncated at PREVIEW_LEN metres of path or at the first ground/water contact. */
    trajectory(s, pitch, yaw, maxLen) {
      const sp = s.pitch, sy = s.yaw;
      s.pitch = pitch; s.yaw = yaw; this.placeModel(s);
      const m = this.muzzleOf(s), d = this.dirOf(s);
      s.pitch = sp; s.yaw = sy; this.placeModel(s);
      const v = C.shellSpeed, g = C.gravity, L = maxLen || PREVIEW_LEN, out = [m];
      let len = 0;
      for (let i = 1; i < 240; i++) {
        const t = i * PREVIEW_DT;
        const p = new T.Vector3(m.x + d.x * v * t, m.y + d.y * v * t - 0.5 * g * t * t, m.z + d.z * v * t);
        const q = out[out.length - 1], seg = p.distanceTo(q);
        if (len + seg >= L) { out.push(q.clone().lerp(p, (L - len) / seg)); break; }
        len += seg; out.push(p);
        if (p.y < 0 || p.y < this.world.terrain.heightAt(p.x, p.z)) break;
      }
      return out;
    }
    previewPath(s) { return this.trajectory(s, s.pitch, s.yaw); }
    /** PlayerTrajectoryPreviewView: current (light blue), reference (tutorial solution, green), previous shot (faded).
        HideReferenceWhenCurrentHighlighted: when the current aim matches the reference the reference line hides and current turns green. */
    aimPreview() {
      const P = this.player;
      const out = { current: null, reference: null, previous: null, highlight: false };
      if (this.phase !== "aim" || !P.alive || this.outcome) return out;
      const key = P.pos.x.toFixed(2) + "," + P.pos.z.toFixed(2) + "," + P.y.toFixed(2);
      const cached = (name, pitch, yaw) => {
        const k = key + "," + pitch.toFixed(2) + "," + yaw.toFixed(2), c = this.pv[name];
        if (c && c.k === k) return c.pts;
        const pts = this.trajectory(P, pitch, yaw);
        this.pv[name] = { k, pts };
        return pts;
      };
      if (P.pitch > 0.5 || this.drag) out.current = cached("current", P.pitch, P.yaw);
      if (this.refSol && this.tutorial === "aim") {
        out.highlight = Math.abs(P.pitch - this.refSol.pitch) < 1 && Math.abs(P.yaw - this.refSol.yaw) < 1;
        if (!out.highlight) out.reference = cached("reference", this.refSol.pitch, this.refSol.yaw);
      }
      if (this.prevAim && !(Math.abs(P.pitch - this.prevAim.pitch) < 0.05 && Math.abs(P.yaw - this.prevAim.yaw) < 0.05)) out.previous = cached("previous", this.prevAim.pitch, this.prevAim.yaw);
      return out;
    }
    fire(s) {
      const m = this.muzzleOf(s), d = this.dirOf(s);
      this.shell = { owner: s.team, p0: m.clone(), v0: d.clone().multiplyScalar(C.shellSpeed), t: 0, pos: m.clone(), prev: m.clone(), mesh: null, trailAcc: 0 };
      this.shell.mesh = new T.Mesh(SHELL_GEO, SHELL_MAT);
      if (s.team === "player") this.prevAim = { pitch: s.pitch, yaw: s.yaw };
      this.world.scene.add(this.shell.mesh);
      s.recoil = 1;
      this.world.muzzleFlash(m, d);
      this.phase = "fly"; this.pt = 0;
      if (s.team === "player") { this.shots++; this.turn++; } else this.enemyShots++;
      if (s.team === "player") this.moveHeld = 0;
      this.drag = null;
      this.action = { team: s.team, volume: 0, toasts: 0 };
      this.emit("fire", { team: s.team });
    }
    shellStep(dt) {
      const sh = this.shell;
      sh.t += dt;
      sh.prev.copy(sh.pos);
      sh.pos.set(sh.p0.x + sh.v0.x * sh.t, sh.p0.y + sh.v0.y * sh.t - 0.5 * C.gravity * sh.t * sh.t, sh.p0.z + sh.v0.z * sh.t);
      sh.mesh.position.copy(sh.pos);
      sh.trailAcc += dt;
      while (sh.trailAcc > 0.012) { sh.trailAcc -= 0.012; this.world.trail(sh.prev.clone().lerp(sh.pos, Math.random())); }
      const hit = this.collide(sh.prev, sh.pos, sh.owner);
      if (hit) { this.impact(hit); return; }
      if (sh.t > 8 || Math.abs(sh.pos.x) > 120 || sh.pos.z < -160 || sh.pos.z > 60) this.impact({ type: "lost", point: sh.pos.clone() });
    }
    collide(a, b, owner) {
      let best = null;
      const consider = (h) => { if (h && (!best || h.t < best.t)) best = h; };
      for (const s of [this.player, this.enemy]) {
        if (!s.alive && s.dead && s.dead.t > 0.5) continue;
        if (s.team === owner && this.shell.t < 0.25) continue; // leaving own barrel
        consider(this.hitTank(s, a, b));
      }
      for (const p of this.world.props) {
        const u = p.userData; if (!u.half || u.kind === "palm" && !u.solid) continue;
        const c = p.position, h = u.half;
        const hit = slab(a, b, [c.x - h[0], c.y, c.z - h[2]], [c.x + h[0], c.y + h[1] * 2, c.z + h[2]]);
        if (hit != null) consider({ type: "prop", t: hit, prop: p, point: a.clone().lerp(b, hit) });
      }
      const th = this.world.terrain.raySegment(a, b);
      if (th) consider({ type: "ground", t: th.t, point: th.point });
      if (b.y < 0 && a.y >= 0) { const t = a.y / (a.y - b.y); consider({ type: "water", t, point: a.clone().lerp(b, t) }); }
      return best;
    }
    hitTank(s, a, b) {
      const root = s.model.root; root.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(root.matrixWorld).invert();
      const la = a.clone().applyMatrix4(inv), lb = b.clone().applyMatrix4(inv);
      let best = null;
      for (const z of s.model.zones) {
        const t = slab(la, lb, z.min, z.max);
        if (t != null && (!best || t < best.t - 1e-6)) best = { t, zone: z.zone };
      }
      if (!best) return null;
      return { type: "tank", t: best.t, side: s, zone: best.zone, point: a.clone().lerp(b, best.t), local: la.clone().lerp(lb, best.t) };
    }
    impact(hit) {
      const sh = this.shell;
      this.world.scene.remove(sh.mesh);
      const shooter = sh.owner === "player" ? this.player : this.enemy;
      const pt = hit.point;
      let lethal = false, dealt = 0, hitTank = false;
      const shellDir = new T.Vector3(sh.v0.x, 0, sh.v0.z).normalize();
      if (hit.type === "water" || hit.type === "lost") {
        if (hit.type === "water") this.world.splash(pt);
        this.emit("splash", { point: pt.clone() });
      } else {
        this.world.explosion(pt, hit.type === "tank");
        if (hit.type === "tank") {
          const tgt = hit.side;
          hitTank = true;
          const zone = this.enemy === tgt && this.enemy.kind === "target" ? "track" : hit.zone;
          const mult = C.zones[zone].mult;
          dealt = Math.round(shooter.shotDmg * mult);
          tgt.hp = Math.max(0, tgt.hp - dealt);
          tgt.flash = 0.12;
          if (shooter.team === "player") this.hits++;
          const removed = tgt.model.carve(zone === "turret" ? "turret" : "hull", hit.local.clone().sub(zone === "turret" ? tgt.model.turretPivot.position : new T.Vector3()), 0.28);
          this.world.spray(removed.slice(0, 18).map((c) => ({ c, x: pt.x, y: pt.y, z: pt.z, size: 0.12 })), pt.clone().add(new T.Vector3(0, -1, 0)), 0.6);
          this.lastHitInfo = { zone, dmg: dealt, team: tgt.team };
          this.knock(tgt, pt, C.knockHit, shellDir);
          this.emit("hit", { target: tgt.team, zone, dmg: dealt, point: pt.clone(), crit: mult > 1, armor: mult < 1 });
          if (tgt.hp <= 0) { lethal = true; this.kill(tgt, "shot"); }
          else if (pt.y - this.world.terrain.heightAt(pt.x, pt.z) < 0.8) this.craterAt(pt, 1.0);
        } else {
          if (hit.type === "prop") this.destroyProp(hit.prop, pt);
          this.craterAt(pt, 1.6);
          this.blastPush(pt, C.knockNear, C.knockNearRadius, null);
          this.emit("miss", { point: pt.clone(), team: shooter.team });
        }
      }
      this.shell = null;
      this.impactPoint = pt.clone();
      this.impactHitTank = hitTank;
      if (shooter.team === "player" && !hitTank && this.mission.n === 1) this.handVisible = true; // AimRetryTutorial
      this.checkDestroyer();
      if (this.outcome) return;
      this.phase = "impact"; this.pt = 0;
      this.impactOwner = shooter.team;
      this.impactHold = (shooter.team === "player" ? C.deactivationDelay + C.shotReviewDelay : C.deactivationDelay) + (hitTank && !lethal ? C.nonLethalHitCooldown : 0);
    }
    craterAt(pt, r, parent) {
      const removed = this.world.terrain.crater(pt.x, pt.y, pt.z, r);
      if (this.action) this.action.volume += removed.length * Math.pow(this.world.terrain.vx, 3);
      this.world.spray(removed.slice(0, 40), pt, 1);
      this.world.markDamaged();
      this.emit("crater", { n: removed.length });
      // props inside the blast (or losing their support) are destroyed; road / bridge decks are structural
      for (const p of this.world.props.slice()) {
        const u = p.userData; if (u.deck) continue;
        const h = u.half || [0.4, 0.4, 0.4], c = p.position;
        const dx = Math.max(0, Math.abs(pt.x - c.x) - h[0]), dz = Math.max(0, Math.abs(pt.z - c.z) - h[2]);
        const dy = Math.max(0, c.y - pt.y, pt.y - (c.y + h[1] * 2));
        if (Math.hypot(dx, dy, dz) < r + 0.3) this.destroyProp(p, pt, parent);
      }
    }
    destroyProp(p, pt, parent) {
      if (p.userData.deck || this.world.props.indexOf(p) < 0) return;
      if (p.userData.explosive) { this.requestDetonation(p, pt, parent || null); return; }
      const cols = this.world.removeProp(p);
      const h = p.userData.half || [0.5, 0.4, 0.5], list = [];
      const n = Math.min(28, 8 + Math.round((h[0] + h[2]) * 6));
      for (let i = 0; i < n; i++) list.push({ c: cols[i % cols.length], x: p.position.x + (Math.random() - 0.5) * h[0] * 2, y: p.position.y + Math.random() * h[1] * 2, z: p.position.z + (Math.random() - 0.5) * h[2] * 2, size: 0.16 + Math.random() * 0.16 });
      this.world.spray(list, pt, 1.1);
      this.emit("propBroken", { kind: p.userData.kind });
    }
    // ------------------------------------------------------------- blasts: knockback + explosive props (D5)
    /** Push side s along its own hull axis away from the blast at pt (forward or back, as in the reference recording):
        direct hits mix in the shell's travel direction; the body rocks on its suspension toward the push. */
    knock(s, pt, strength, shellDir) {
      const f = this.forward(s), r = new T.Vector3(-f.z, 0, f.x);
      const away = new T.Vector3(s.pos.x - pt.x, 0, s.pos.z - pt.z);
      const len = away.length(); if (len > 1e-3) away.divideScalar(len);
      let along = away.dot(f), side = away.dot(r);
      if (shellDir) { along = along * 0.35 + shellDir.dot(f) * 0.65; side = side * 0.35 + shellDir.dot(r) * 0.65; }
      const sgn = along >= 0 ? 1 : -1;
      const mag = strength * (0.45 + 0.55 * Math.min(1, Math.abs(along) * 1.4));
      s.kv += sgn * mag;
      s.bpv += sgn * mag * 0.55; // pushed back -> nose lifts, pushed forward -> nose dips
      s.rpv += clamp(side, -1, 1) * mag * 0.7;
      this.emit("knock", { team: s.team, dir: sgn, mag });
    }
    /** Near-miss shove for tanks inside the blast radius (falloff with distance). */
    blastPush(pt, strength, radius, except) {
      for (const s of [this.player, this.enemy]) {
        if (s === except || !s.alive) continue;
        const d = Math.hypot(s.pos.x - pt.x, s.pos.z - pt.z, (s.y + 0.8 - pt.y) * 0.6);
        if (d < radius) this.knock(s, pt, strength * (1 - d / radius) + 0.4, null);
      }
    }
    /** ExplosiveDetonationQueue: requests are served one per 0.1 s, nearest to their source first. */
    requestDetonation(p, src, parent) {
      const u = p.userData; if (u.detReq) return;
      u.detReq = true;
      this.detQueue.push({ p, parent, src: src.clone(), d2: p.position.distanceToSquared(src) });
    }
    detStep() {
      if (!this.detQueue.length || this.time < this.lastDet + D.explosives.interval) return;
      let bi = 0; for (let i = 1; i < this.detQueue.length; i++) if (this.detQueue[i].d2 < this.detQueue[bi].d2) bi = i;
      const q = this.detQueue.splice(bi, 1)[0];
      this.lastDet = this.time;
      this.detonate(q.p, q.parent);
    }
    detonate(p, parent) {
      const W = this.world, u = p.userData, X = D.explosives[u.explosive];
      if (W.props.indexOf(p) < 0) return;
      W.removeProp(p);
      const c = p.position.clone().add(new T.Vector3(0, (u.half ? u.half[1] : 0.3), 0));
      const cols = u.explosive === "mine" ? [0x8b2b22, 0x3b3b3b, 0x6d6d6d] : [0xc8352c, 0x7a7a7a, 0xe0b23a];
      const list = []; for (let i = 0; i < 18; i++) list.push({ c: cols[i % 3], x: c.x + (Math.random() - 0.5), y: c.y + Math.random() * 0.4, z: c.z + (Math.random() - 0.5), size: 0.14 + Math.random() * 0.14 });
      W.spray(list, c.clone().add(new T.Vector3(0, -0.8, 0)), 1.3);
      W.explosion(c, true);
      this.emit("detonate", { kind: u.explosive, point: c.clone(), chain: !!parent });
      if (parent && this.action) this.toast("chain");
      this.craterAt(c, X.crater, p);
      // ExplosiveObject.healthDamage inside damageRadius (V) + push (force)
      for (const s of [this.player, this.enemy]) {
        if (!s.alive) continue;
        const d = Math.max(0, Math.hypot(s.pos.x - c.x, s.pos.z - c.z, (s.y + 0.8 - c.y) * 0.6) - 1.1); // to the hull surface
        if (d > X.radius) continue;
        s.hp = Math.max(0, s.hp - X.dmg); s.flash = 0.12;
        this.knock(s, c, 1.2 + X.force * 0.4 * (1 - d / X.radius), null);
        if (u.explosive === "barrel") this.toast("barrel");
        this.emit("hit", { target: s.team, zone: "blast", blast: u.explosive, dmg: X.dmg, point: s.pos.clone().add(new T.Vector3(0, 1.3, 0)), crit: false, armor: false });
        if (s.hp <= 0 && !this.outcome) this.kill(s, "shot");
      }
      // chain: other explosives inside the blast radius join the queue with this one as parent
      // (Physics.OverlapSphere semantics: the radius reaches the other explosive's collider, not just its pivot)
      for (const q of W.props) {
        const qu = q.userData; if (!qu.explosive || qu.detReq) continue;
        const h = qu.half || [0.3, 0.3, 0.3];
        const dx = Math.max(0, Math.abs(q.position.x - c.x) - h[0]), dz = Math.max(0, Math.abs(q.position.z - c.z) - h[2]), dy = Math.max(0, Math.abs(q.position.y + h[1] - c.y) - h[1]);
        if (Math.hypot(dx, dy, dz) < X.radius) this.requestDetonation(q, p.position, p);
      }
    }
    /** GameplayToastDestroyer: one action removed at least minimumVolume of island. */
    checkDestroyer() {
      const a = this.action;
      if (a && !a.destroyer && a.volume >= D.toasts.destroyerVolume) { a.destroyer = true; this.toast("destroyer"); }
    }
    toast(kind) {
      const a = this.action;
      if (a) { if (a.toasts >= D.toasts.maxPerAction || (a.seen || (a.seen = {}))[kind]) return; a.toasts++; a.seen[kind] = 1; }
      this.emit("toast", { kind });
    }
    kill(s, cause) {
      s.alive = false;
      s.dead = { t: 0, cause, turretLaunched: false };
      const won = s.team === "enemy";
      this.outcome = { won, cause };
      this.phase = "kill"; this.pt = 0;
      this.resultAt = this.time + C.resultDelay;
      this.emit("outcome", { won, cause });
    }
    // ------------------------------------------------------------- per-tick
    step(dt) {
      this.time += dt;
      this.pt += dt;
      const P = this.player, E = this.enemy;
      switch (this.phase) {
        case "intro":
          if (this.pt >= 0.9) { this.phase = "aim"; this.pt = 0; this.emit("turn", { team: "player", first: true }); }
          break;
        case "aim":
          break;
        case "fly":
          if (this.shell) this.shellStep(dt);
          break;
        case "impact":
          if (this.pt >= this.impactHold && !this.detQueue.length) {
            if (this.impactOwner === "player" && this.mission.dmg > 0 && E.alive) this.startEnemyTurn();
            else this.startPlayerTurn();
          }
          break;
        case "enemyAim":
          this.enemyThink(dt);
          break;
        case "kill":
          if (!this.ended && this.time >= this.resultAt) { this.ended = true; this.emit("results", { won: this.outcome.won }); }
          break;
      }
      this.detStep();
      if (this.phase === "impact" || this.phase === "kill") this.checkDestroyer();
      // drive input: player buttons (turn + D5 dodge window, fuel-limited); enemy input comes from enemyThink
      P.input = this.move && P.fuel > 0 && P.alive ? this.move : 0;
      if (this.phase !== "enemyAim" || !E.alive) E.input = 0;
      for (const s of [P, E]) { this.motion(s, dt); this.sideStep(s, dt); }
      this.cameraStep(dt);
    }
    startPlayerTurn() {
      this.phase = "aim"; this.pt = 0;
      if (C.fuelRefillsEachTurn) this.player.fuel = this.player.maxFuel;
      if (this.tutorial === "aim" && this.enemy.alive) this.refSol = this.solve(this.player, this.enemy.pos.clone().add(new T.Vector3(0, 0.9, 0)));
      this.emit("turn", { team: "player" });
    }
    startEnemyTurn() {
      const E = this.enemy, P = this.player;
      this.phase = "enemyAim"; this.pt = 0;
      const bot = D.bots[this.mission.pool] || D.bots.Easy;
      const r = this.rng;
      let longi = r.range(bot.longi[0], bot.longi[1]), lat = r.range(bot.lat[0], bot.lat[1]);
      if (bot.precise && r() < bot.preciseW) { longi = r.range(bot.precise[0], bot.precise[1]); lat = r.range(0, 1); }
      let tight = 1; for (const at of bot.tightenAt || []) if (this.enemyShots + 1 >= at) tight *= 0.6;
      const k = D.botSpreadScale * tight;
      longi *= k * (r() < 0.5 ? -1 : 1); lat *= k * (r() < 0.5 ? -1 : 1);
      const fwd = new T.Vector3(P.pos.x - E.pos.x, 0, P.pos.z - E.pos.z).normalize();
      const side = new T.Vector3(-fwd.z, 0, fwd.x);
      const tgt = P.pos.clone().add(new T.Vector3(0, 0.9, 0)).addScaledVector(fwd, longi).addScaledVector(side, lat);
      this.botPlan = { sol: this.solve(E, tgt), delay: r.range(bot.shotDelay[0], bot.shotDelay[1]), moveLeft: 0 };
      if (r() < (bot.move || 0)) {
        const back = this.forward(E).multiplyScalar(-1);
        const dist = r.range(bot.moveDist[0], bot.moveDist[1]) * D.botSpreadScale * 0.4;
        const probe = E.pos.clone().addScaledVector(back, dist + 2);
        if (this.world.groundAt(probe.x, probe.z, E.y) > 0.5 && !this.world.blockedAt(probe.x, probe.z, E.y)) this.botPlan.moveLeft = dist;
      }
      this.emit("turn", { team: "enemy" });
    }
    enemyThink(dt) {
      const E = this.enemy, plan = this.botPlan;
      if (plan.moveLeft > 0) {
        E.input = -1; plan.moveLeft -= Math.abs(E.vel) * dt;
        if (E.blocked) plan.moveLeft = 0;
        if (plan.moveLeft <= 0) { E.input = 0; plan.settle = true; }
        return;
      }
      E.input = 0;
      if (plan.settle) { if (Math.abs(E.vel) > 0.05) return; plan.settle = false; plan.sol = this.solve(E, this.player.pos.clone().add(new T.Vector3(0, 0.9, 0))); }
      const sp = (D.bots[this.mission.pool].angularSpeed || 20) * dt;
      E.pitch += Math.max(-sp, Math.min(sp, plan.sol.pitch - E.pitch));
      E.yaw += Math.max(-sp, Math.min(sp, plan.sol.yaw - E.yaw));
      const aligned = Math.abs(plan.sol.pitch - E.pitch) < 0.05 && Math.abs(plan.sol.yaw - E.yaw) < 0.05;
      if (aligned) { plan.delay -= dt; if (plan.delay <= 0) this.fire(E); }
    }
    /** Tank locomotion (D5 "faster, tank-like"): throttle accelerates toward top speed, release/empty fuel brakes hard; blast
        knockback (kv) rides on top and bleeds off. The hull rocks on a spring from the acceleration (squat on launch, dive on stop). */
    motion(s, dt) {
      const v0 = s.vel;
      if (s.input) {
        const tgt = s.input * C.driveSpeed, a = Math.sign(tgt - s.vel) === Math.sign(s.input) ? C.driveAccel : C.driveBrake;
        s.vel += clamp(tgt - s.vel, -a * dt, a * dt);
      } else s.vel -= Math.sign(s.vel) * Math.min(Math.abs(s.vel), C.driveBrake * dt);
      s.kv -= Math.sign(s.kv) * Math.min(Math.abs(s.kv), C.knockDecel * dt);
      const acc = (s.vel - v0) / dt;
      s.bpv += (-SUSP_K * s.bp - SUSP_D * s.bpv - acc * SUSP_G) * dt; s.bp += s.bpv * dt;
      s.rpv += (-SUSP_K * s.rp - SUSP_D * s.rpv) * dt; s.rp += s.rpv * dt;
      s.bp = clamp(s.bp, -0.16, 0.16); s.rp = clamp(s.rp, -0.15, 0.15);
      const v = s.vel + s.kv;
      s.blocked = false;
      if (Math.abs(v) > 1e-4) {
        if (!this.translate(s, v * dt)) {
          s.blocked = true;
          if (Math.abs(v) > 1.2) { s.bpv += Math.sign(v) * 1.6; this.emit("bump", { team: s.team }); }
          s.vel = 0; s.kv = 0;
        }
      }
      if (s.input && !s.blocked && s.team === "player") {
        s.fuel = Math.max(0, s.fuel - dt / C.fuelSecondsPerPoint);
        if (this.tutorial === "move") this.moveTutSeen = true;
      }
      s.speed = s.blocked ? 0 : v;
      s.drive = Math.abs(s.speed) > 0.3 ? Math.sign(s.speed) : 0;
      s.tread += s.speed * dt;
    }
    /** Move side s by dist metres along its hull axis; false if a wall, barrier, crate, ledge or map edge blocks it. */
    translate(s, dist) {
      const f = this.forward(s), dir = Math.sign(dist);
      const nx = s.pos.x + f.x * dist, nz = s.pos.z + f.z * dist;
      const W = this.world, t = W.terrain;
      const r = { x: -f.z, z: f.x };
      // probe the leading edge at the centre and both track corners so a diagonal step or edge can't swallow one corner
      const probe = (lat) => W.groundAt(nx + f.x * 1.7 * dir + r.x * lat, nz + f.z * 1.7 * dir + r.z * lat, s.y);
      const front = probe(0), fl = probe(-0.95), fr = probe(0.95);
      const hi = Math.max(front, fl, fr), lo = Math.min(front, fl, fr);
      const out = nx < t.x0 + 3 || nx > t.x0 + t.nx * t.vx - 3 || nz < t.z0 + 3 || nz > t.z0 + t.nz * t.vx - 3;
      // cliff / bridge-end ledge: refuse a > 1.2 m drop onto dry land (the hull would vanish under the deck edge and the aim
      // camera would hang over it); rolling nose-first off the shore into the sea stays possible (rule_water_kill_zone, ref clip).
      // Reversing (or being knocked backwards) never drops off a ledge: the rear is blind to the aim camera, and the audit saw
      // the hull tip backwards off the M1 platform edge and sink out of view.
      const ledge = dir > 0 ? (s.y - lo > 1.2 && lo > 0.2) : s.y - lo > 1.2;
      if (hi - s.y > 0.6 || ledge || out || W.blockedAt(nx + f.x * 0.6 * dir, nz + f.z * 0.6 * dir, s.y)) return false;
      s.pos.x = nx; s.pos.z = nz;
      // ExplosiveObject VehicleEntry: rolling onto a mine sets it off
      for (const p of W.props) {
        const u = p.userData;
        if (u.explosive === "mine" && !u.detReq && Math.abs(p.position.x - nx) < 1.25 && Math.abs(p.position.z - nz) < 1.6 && Math.abs(p.position.y - s.y) < 1) {
          if (!this.action) this.action = { team: s.team === "player" ? "enemy" : "player", volume: 0, toasts: 0 };
          this.requestDetonation(p, p.position, null);
        }
      }
      return true;
    }
    sideStep(s, dt) {
      const W = this.world, y0 = s.y;
      const f = this.forward(s), r = new T.Vector3(-f.z, 0, f.x);
      const hF = W.groundAt(s.pos.x + f.x * 1.4, s.pos.z + f.z * 1.4, y0), hB = W.groundAt(s.pos.x - f.x * 1.4, s.pos.z - f.z * 1.4, y0);
      const hL = W.groundAt(s.pos.x - r.x * 1.0, s.pos.z - r.z * 1.0, y0), hR = W.groundAt(s.pos.x + r.x * 1.0, s.pos.z + r.z * 1.0, y0);
      // the hull rests on its centre column while that is still land (no sinking through a beach edge); past the edge it tips in
      const hC = W.groundAt(s.pos.x, s.pos.z, y0);
      const ground = Math.max((hF + hB) / 2, (hL + hR) / 2, Math.min(hF, hB, hL, hR), hC > 0.05 ? hC : -99);
      if (s.y > ground + 0.01) { s.vy -= 18 * dt; if (s.y < 0) s.vy = Math.max(s.vy, -1.4); s.y = Math.max(ground, s.y + s.vy * dt); }
      else { s.y = ground; s.vy = 0; }
      s.tilt += (clamp(Math.atan2(hF - hB, 2.8), -0.42, 0.42) - s.tilt) * Math.min(1, dt * 8);
      s.roll += (clamp(Math.atan2(hR - hL, 2.0), -0.3, 0.3) - s.roll) * Math.min(1, dt * 8);
      // water kill zone: deeper than 1 m -> 50 % max HP per second
      const depth = 0 - s.y;
      if (depth > C.waterDepth && s.alive) {
        s.hp = Math.max(0, s.hp - s.maxHp * (C.waterPctPerSec / 100) * dt);
        s.sinking += dt;
        if (Math.random() < dt * 30) this.world.wake(s.pos);
        if (s.hp <= 0 && !this.outcome) { this.world.splash(s.pos); this.emit("drown", { team: s.team }); this.kill(s, "water"); }
      } else if (s.y < 0.2 && s.alive && s.drive && Math.random() < dt * 20) this.world.wake(s.pos);
      s.flash = Math.max(0, s.flash - dt);
      s.recoil = Math.max(0, s.recoil - dt * 3.2);
      if (s.drive) { s.bob += dt * 6 * Math.PI * 2; if (Math.random() < dt * 10) this.world.dust(s.pos, 1); }
      if (s.dead) this.deathStep(s, dt);
      this.placeModel(s);
    }
    deathStep(s, dt) {
      const d = s.dead;
      d.t += dt;
      const m = s.model;
      const center = s.pos.clone().add(new T.Vector3(0, 1, 0));
      if (d.cause === "water") return;
      if (d.t < 1.2) { if (Math.random() < dt * 40) this.world.fire(s.pos); }
      if (d.t >= 1.1 && !d.dome) { d.dome = true; this.world.dome(s.pos.clone()); this.world.explosion(center, true); this.emit("boom"); }
      if (d.t >= 1.4 && !d.turretLaunched) {
        d.turretLaunched = true;
        const tp = m.turretPivot; tp.updateMatrixWorld(true);
        const wp = new T.Vector3(); tp.getWorldPosition(wp);
        const wq = new T.Quaternion(); tp.getWorldQuaternion(wq);
        m.body.remove(tp); this.world.scene.add(tp); tp.position.copy(wp); tp.quaternion.copy(wq);
        d.turret = { obj: tp, vy: 13, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, spin: 6 + Math.random() * 4 };
        const list = [], cols = [Global.palette(m.kind), 0x6b6b6b, 0x3a3a3a, 0x8a7a5a];
        for (let i = 0; i < 46; i++) list.push({ c: cols[i % cols.length], x: s.pos.x + (Math.random() - 0.5) * 2.4, y: s.y + 0.4 + Math.random() * 1.2, z: s.pos.z + (Math.random() - 0.5) * 3, size: 0.18 + Math.random() * 0.2 });
        this.world.spray(list, s.pos.clone().add(new T.Vector3(0, -0.5, 0)), 1.5);
        m.material.color.setRGB(0.22, 0.2, 0.19);
        this.emit("turretPop");
      }
      if (d.turret) {
        const tr = d.turret;
        tr.vy -= 18 * dt;
        tr.obj.position.x += tr.vx * dt; tr.obj.position.y += tr.vy * dt; tr.obj.position.z += tr.vz * dt;
        tr.obj.rotation.x += tr.spin * dt; tr.obj.rotation.z += tr.spin * 0.6 * dt;
        const gy = this.world.groundAt(tr.obj.position.x, tr.obj.position.z, tr.obj.position.y);
        if (tr.obj.position.y < Math.max(gy, -0.6)) { tr.obj.position.y = Math.max(gy, -0.6); tr.vy = 0; tr.vx *= 0.5; tr.vz *= 0.5; tr.spin *= 0.3; }
      }
      if (d.t > 1.4 && Math.random() < dt * 6) this.world.fire(s.pos.clone().add(new T.Vector3(0, -0.4, 0)));
    }
    placeModel(s) {
      const m = s.model;
      m.root.position.set(s.pos.x, s.y, s.pos.z);
      m.root.rotation.set(0, s.heading, 0);
      const bob = s.drive ? Math.sin(s.bob) * 0.015 : 0;
      m.body.position.y = bob;
      m.body.rotation.set(-s.tilt + s.bp, 0, s.roll + s.rp);
      if (!s.dead || !s.dead.turretLaunched) m.turretPivot.rotation.y = -s.yaw * DEG;
      m.barrelPivot.rotation.x = -s.pitch * DEG;
      m.recoil.position.z = -0.35 * Math.sin(Math.min(1, s.recoil) * Math.PI * 0.5) * (s.recoil > 0.85 ? 1 : s.recoil);
      m.material.emissive.setScalar(s.flash > 0 ? 0.9 : 0);
    }
    // ------------------------------------------------------------- camera choreography (feel-spec)
    /** Reference aim camera (clips tmxz7tnq62031ca / tmxz7omu15b8169 re-measured for D3/D4): ~8.6 m behind and ~0.9 m right of
        the tank, ~4.5 m up, pitched ~9.5° down — the tank sits left of centre at ~53 % of the width with its turret top visible,
        horizon at ~39 % from the top. Follows the turret yaw so the barrel stays on screen. */
    restCam(cut, k) {
      const P = this.player, psi = P.heading - P.yaw * DEG;
      const f = new T.Vector3(Math.sin(psi), 0, Math.cos(psi)), r = new T.Vector3(-f.z, 0, f.x);
      const base = new T.Vector3(P.pos.x, this.camY(P), P.pos.z);
      const pos = base.clone().addScaledVector(f, -CAM_BACK).addScaledVector(r, 0.9).add(new T.Vector3(0, CAM_UP, 0));
      const look = base.clone().addScaledVector(f, 30).addScaledVector(r, 0.9).add(new T.Vector3(0, CAM_UP - (30 + CAM_BACK) * Math.tan(9.5 * DEG), 0));
      this.world.setCam(pos, look, k || 3.5, cut);
    }
    /** Camera anchor height: the tank's own floor height on land (fixed back/up offset at any terrain level); once it slips
        into the sea the rig holds the last shore height so the hull sinks out of a steady frame (clip tmxz7omu15b8169). */
    camY(P) {
      if (P.y > 0.15 || P.landY == null) P.landY = Math.max(P.y, 0);
      return Math.max(P.y, P.landY - 0.35);
    }
    /** Rigid follow while the tank drives (forward or reverse): carry the camera with the tank's displacement so smoothing
        only acts on the offset, then clamp it behind/above the hull so it can never end up inside the tank. */
    followCam() {
      const W = this.world, P = this.player;
      const base = new T.Vector3(P.pos.x, this.camY(P), P.pos.z);
      if (this.camBase) { const d = base.clone().sub(this.camBase); W.cam.pos.add(d); W.cam.look.add(d); }
      this.camBase = base;
      const psi = P.heading - P.yaw * DEG, f = new T.Vector3(Math.sin(psi), 0, Math.cos(psi));
      const rel = W.cam.pos.clone().sub(base), along = rel.dot(f);
      if (Math.hypot(rel.x, rel.z) > 16) return; // still returning from a shot/enemy view: let the blend finish
      if (along > -CAM_MIN_BACK) W.cam.pos.addScaledVector(f, -CAM_MIN_BACK - along);
      if (rel.y < CAM_MIN_UP) W.cam.pos.y = base.y + CAM_MIN_UP;
    }
    cameraStep() {
      const W = this.world, P = this.player, E = this.enemy;
      switch (this.phase) {
        case "intro": case "aim":
          this.followCam();
          this.restCam(false, this.phase === "aim" && (P.drive || this.drag) ? 9 : 3.5);
          break;
        case "fly": {
          const sh = this.shell; if (!sh) break;
          const vel = new T.Vector3(sh.v0.x, sh.v0.y - C.gravity * sh.t, sh.v0.z);
          const flat = new T.Vector3(vel.x, 0, vel.z).normalize();
          if (sh.owner === "player") W.setCam(sh.pos.clone().addScaledVector(flat, -6.5).add(new T.Vector3(0, 2.4, 0)), sh.pos.clone().addScaledVector(flat, 6), 4.2);
          else if (this.pt > 0.35) { this.followCam(); this.restCam(false, P.drive ? 6 : 3.2); }
          break;
        }
        case "impact": {
          if (this.impactOwner === "player" && this.impactPoint) {
            const toP = new T.Vector3(P.pos.x - this.impactPoint.x, 0, P.pos.z - this.impactPoint.z).normalize();
            W.setCam(this.impactPoint.clone().addScaledVector(toP, 11).add(new T.Vector3(0, 4.6, 0)), this.impactPoint.clone().add(new T.Vector3(0, 0.6, 0)), 2.4);
          } else { this.followCam(); this.restCam(false, P.drive ? 6 : 3.5); }
          break;
        }
        case "enemyAim": {
          const toP = new T.Vector3(P.pos.x - E.pos.x, 0, P.pos.z - E.pos.z).normalize();
          const side = new T.Vector3(-toP.z, 0, toP.x);
          if (this.pt < 0.05) W.setCam(E.pos.clone().addScaledVector(toP, 8).addScaledVector(side, 3.5).add(new T.Vector3(0, 3.2, 0)), E.pos.clone().add(new T.Vector3(0, 1, 0)), 3, true);
          break;
        }
        case "kill": {
          const tgt = this.outcome.won ? E : P;
          const away = tgt === E ? new T.Vector3(P.pos.x - E.pos.x, 0, P.pos.z - E.pos.z).normalize() : this.forward(P).multiplyScalar(-1);
          const side = new T.Vector3(-away.z, 0, away.x);
          const look = new T.Vector3(tgt.pos.x, Math.max(tgt.y, -0.5) + 1.2, tgt.pos.z);
          W.setCam(look.clone().addScaledVector(away, 9).addScaledVector(side, 2.5).add(new T.Vector3(0, 3.2 + Math.min(this.pt, 4) * 0.25, 0)), look, 2.2);
          break;
        }
      }
    }
    dispose() {
      if (this.shell) { this.world.scene.remove(this.shell.mesh); this.shell = null; }
      for (const s of [this.player, this.enemy]) {
        this.world.removeTank(s.model);
        if (s.dead && s.dead.turret) this.world.scene.remove(s.dead.turret.obj);
      }
    }
  }
  const Global = { palette: (k) => (global.Voxel.PALETTES[k] || global.Voxel.PALETTES.panzer).body };

  /** Segment a->b vs AABB (min,max arrays). Returns t in [0,1] or null. */
  function slab(a, b, mn, mx) {
    let t0 = 0, t1 = 1;
    const A = [a.x, a.y, a.z], B = [b.x, b.y, b.z];
    for (let i = 0; i < 3; i++) {
      const d = B[i] - A[i];
      if (Math.abs(d) < 1e-9) { if (A[i] < mn[i] || A[i] > mx[i]) return null; continue; }
      let ta = (mn[i] - A[i]) / d, tb = (mx[i] - A[i]) / d;
      if (ta > tb) { const q = ta; ta = tb; tb = q; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) return null;
    }
    return t0;
  }

  global.Battle = Battle;
  global.BattleConst = { PX_PER_DEG_PITCH, PX_PER_DEG_YAW, AXIS_LOCK_PX, PREVIEW_LEN, slab };
})(window);
