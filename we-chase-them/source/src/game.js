import * as THREE from 'three';
import { C, ENEMIES, CARDS, metaCost, makeWaves, HINTS } from './config.js';
import { makeCar, baseMat, barrelGeo, barricadeGeo, rocketGeo } from './models.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const WRECK = { player: 0xf6f1e6, swift: 0xe9c21c, gunner: 0xc22a22, rocket: 0x5f7a2c, miner: 0x3f6f8f, spiker: 0x4b4f5a, heavy: 0x6c5147, boss: 0xa3201c, truck: 0x4d545f };
const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
const strip = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), disc = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), ring = new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2);

export class Game {
  constructor(world, fx, audio, ui, save) {
    Object.assign(this, { world, fx, audio, ui, save });
    this.scene = world.scene;
    this.car = makeCar('player'); this.scene.add(this.car);
    this.shieldMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), new THREE.MeshBasicMaterial({ color: 0x58b8ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.shieldMesh.scale.set(0.8, 0.7, 1.1); this.scene.add(this.shieldMesh);
    this.bulletMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.17, 1.0), new THREE.MeshBasicMaterial({ fog: false }), 160); this.bulletMesh.frustumCulled = false; this.scene.add(this.bulletMesh);
    this.geo = { barrel: barrelGeo(), barricade: barricadeGeo(), rocket: rocketGeo() };
    this.enemies = []; this.bullets = []; this.rockets = []; this.props = []; this.wrecks = []; this.coins = [];
    this.p = { x: 0, z: 0, v: 0 }; this.keys = {}; this.menu();
  }

  // ---------- flow ----------
  clear() {
    for (const e of this.enemies) this.drop(e); for (const w of this.wrecks) this.scene.remove(w.m); for (const r of this.rockets) this.scene.remove(r.m, r.mark, r.fill); for (const b of this.props) this.scene.remove(b.m);
    this.enemies = []; this.bullets = []; this.rockets = []; this.props = []; this.wrecks = []; this.bridge = null;
  }
  drop(e) { this.scene.remove(e.m, e.line); e.m.mat.dispose(); e.line.material.dispose(); }
  reset() {
    this.clear(); const m = this.save.meta;
    this.cards = {}; this.s = { ram: C.player.ram + m.ram * C.meta.ram, maxHp: C.player.hp + m.hp * C.meta.hp, closing: m.engine * C.meta.engine, charge: 1 + m.nitro * C.meta.nitro, taken: 1, nitroTime: C.nitro.time };
    this.p = { x: 0, z: 0, v: C.player.cruise, tx: 0, vx: 0, hp: this.s.maxHp, inv: 0, nitro: 35, nt: 0, surge: 0, shield: 0, spin: 0 };
    this.coinsRun = 0; this.kills = 0; this.xp = 0; this.lv = 1; this.hitstop = 0; this.slowT = 0; this.t = 0; this.combo = 0; this.comboT = 0; this.wasReady = false; this.bonusCard = false;
    this.car.visible = true; this.car.rotation.set(0, 0, 0); this.car.mat.emissive.set(0);
  }
  menu() { this.reset(); this.state = 'menu'; this.world.update(0, this.p, 1, false, !this.booted); this.booted = true; this.ui.menu(this); }
  start() {
    this.audio.init(); this.reset(); this.state = 'run'; this.waves = makeWaves(this.save.level); this.total = this.waves.reduce((n, w) => n + w.length, 0);
    this.wave = 0; this.waveT = 99; this.nextBar = this.save.level >= C.barricade.fromLevel ? 6 : 1e9; this.ui.run(this); this.ui.hint(HINTS[this.save.level]);
  }
  buy(id) { const n = this.save.meta[id], c = metaCost(n); if (this.save.coins < c) return; this.save.coins -= c; this.save.meta[id]++; this.save.write(); this.audio.cardPick(); this.car.body.scale.set(1.12, 0.85, 1.12); this.ui.menu(this); }
  get has() { return (id) => this.cards[id] || 0; }

  offer() {
    this.state = 'cards'; this.audio.levelUp(); const pool = CARDS.filter((c) => this.has(c.id) < c.max), out = [];
    while (out.length < 3 && pool.length) { const w = pool.map((c) => [1, 0.65, 0.35][c.rar]); let r = Math.random() * w.reduce((a, b) => a + b), i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++; out.push(pool.splice(i, 1)[0]); }
    this.ui.cards(out, this.cards, (c) => this.take(c));
  }
  take(c) {
    this.cards[c.id] = this.has(c.id) + 1; const s = this.s, p = this.p;
    if (c.id === 'ram') s.ram *= 1.3; if (c.id === 'hp') { s.maxHp += 25; p.hp += 25; } if (c.id === 'armor') s.taken *= 0.82; if (c.id === 'tank') s.charge *= 1.35; if (c.id === 'burner') s.nitroTime += 0.6; if (c.id === 'shield') p.shield = 0;
    this.audio.cardPick(); this.state = 'run'; this.p.inv = 0.8; this.input?.consumeDx();
  }

  // ---------- spawning ----------
  spawn(kind, i = 0, n = 1) {
    const d = ENEMIES[kind], L = this.save.level, boss = kind === 'boss';
    const hp = d.hp * (boss ? 1 + 0.25 * (L / 5 - 1) : 1) * (1 + C.enemy.hpGrowth * (L - 1)) * (boss ? 0.62 : 1), behind = !boss && this.wave > 1 && Math.random() < 0.35;
    const m = makeCar(kind), line = new THREE.Mesh(strip, glowMat(0xff2418, 0)); line.position.y = 0.05; this.scene.add(m, line);
    const x = n === 1 ? rnd(-1.5, 1.5) : -2.5 + 5 * i / (n - 1), e = { kind, d, m, line, hp, max: hp, x, z: this.p.z + (behind ? -13 - i * 5 : 62 + i * 6), v: behind ? C.player.cruise + 12 : C.player.cruise - 8, vx: 0, tx: x, laneT: 1, shove: 0, stun: 0, cd: 0, fireT: rnd(...d.fire) + 0.4, aim: 0, burst: 0, burn: 0, over: behind, goal: rnd(15, 26), flash: 0, yaw: 0, phase: 'attack', pt: 7, pat: 0, boss };
    this.enemies.push(e); if (boss) { this.ui.banner('WAR RIG', 'red'); this.audio.roar(); } return e;
  }

  // ---------- damage ----------
  text(x, y, z, s, cls) { this.ui.float(this.world.project(x, y, z), s, cls); }
  hurt(n, x, z, kind) {
    const p = this.p; if (this.state !== 'run' || p.inv > 0) return false;
    if (p.nt > 0) { this.fx.hit(x, 0.9, z, p.v, 5, 0x7fd0ff); return false; }
    if (this.has('shield') && p.shield <= 0) { p.shield = this.has('shield') > 1 ? 5 : 8; p.inv = 0.3; this.audio.shieldBlock(); this.fx.flash(p.x, 0.8, p.z, 3, 0x58b8ff, 0.3, true, p.v); this.text(p.x, 2, p.z, 'BLOCKED', 'blue'); return false; }
    n *= this.s.taken * (1 + C.enemy.dmgGrowth * (this.save.level - 1)); p.hp -= n; p.inv = C.player.invuln; this.hurtFlash = 1;
    this.world.addShake(kind === 'big' ? 0.75 : 0.4); this.audio.hurt(); this.fx.hit(x, 0.9, z, p.v, 10, 0xff6a3a); this.text(p.x, 2.1, p.z, '-' + Math.round(n), 'red'); this.ui.hurt();
    if (kind === 'big') { p.v *= 0.7; this.audio.impact(); }
    if (p.hp <= 0) this.die(); return true;
  }
  die() { const p = this.p; p.hp = 0; this.state = 'dead'; this.deadT = 0; this.slowT = 0.9; this.fx.explode(p.x, 0.8, p.z, p.v * 0.5, 1.6, 0xf6f1e6); this.world.addShake(1); this.audio.explode(true); this.audio.death(); navigator.vibrate?.(200); }

  damage(e, n, o = {}) {
    if (e.dead) return; if (e.boss && e.phase !== 'hot' && !o.dot) n *= 0.6;
    e.hp -= n; e.flash = 1; this.text(e.x, e.boss ? 3.6 : 2.2, e.z, Math.round(n), o.cls || ''); if (e.hp <= 0) return this.kill(e, o);
    if (e.boss && e.hp < e.max * (0.66 - 0.33 * (e.picks || 0)) && (e.picks || 0) < 2) { e.picks = (e.picks || 0) + 1; this.bonusCard = true; } // boss fights give no XP, they give cards
  }
  kill(e, o) {
    e.dead = true; this.kills++; const p = this.p, big = e.boss || e.kind === 'heavy', v = Math.max(e.v, p.v) + 6;
    this.fx.explode(e.x, 0.8, e.z, e.v, e.boss ? 2.4 : big ? 1.6 : 1, WRECK[e.kind]); this.audio.explode(big); this.world.addShake(e.boss ? 1 : big ? 0.8 : 0.55); this.hitstop = Math.max(this.hitstop, big ? 0.12 : 0.06);
    if (e.boss) this.slowT = 1.2;
    e.line.visible = false; e.m.mat.emissive.set(0); e.m.mat.color.set(0x6a5a55); // the wreck is thrown ahead, tumbling
    this.wrecks.push({ m: e.m, vx: (e.x - p.x) * 3 + rnd(-4, 4), vy: e.boss ? 7 : rnd(9, 13), vz: v + rnd(2, 8), rx: rnd(-5, -2), ry: rnd(-5, 5), rz: rnd(-6, 6), t: 0, kind: e.kind });
    for (let i = 0; i < Math.min(14, e.d.coins); i++) this.coins.push({ x: e.x, y: 1, z: e.z, vx: rnd(-5, 5), vy: rnd(5, 10), vz: e.v + rnd(-3, 6), t: -rnd(0, 0.2), val: e.d.coins / Math.min(14, e.d.coins) });
    this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3.2; if (this.combo > 1) { this.ui.combo(this.combo); this.coinsRun += Math.min(5, this.combo); }
    this.charge(C.nitro.kill); p.hp = Math.min(this.s.maxHp, p.hp + 2 + 4 * this.has('scrap')); if (this.has('surge')) p.surge = 0.6 + 0.4 * this.has('surge');
    this.xp += e.d.xp;
    if (this.has('boom') && !o.chain) { const r = 5 + this.has('boom') * 1.5; this.fx.flash(e.x, 0.2, e.z, r, 0xffa030, 0.4, false, e.v); for (const q of this.enemies) if (!q.dead && Math.hypot(q.x - e.x, q.z - e.z) < r) this.damage(q, this.s.ram * 0.45 * this.has('boom'), { chain: true, cls: 'orange' }); }
    navigator.vibrate?.(30);
  }
  charge(n) { if (this.p.nt <= 0) this.p.nitro = Math.min(100, this.p.nitro + n * this.s.charge); }
  nitro() { const p = this.p; if (this.state !== 'run' || p.nitro < 100) return; p.nitro = 0; p.nt = this.s.nitroTime; this.audio.nitro(); this.world.addShake(0.5); this.fx.flash(p.x, 0.5, p.z - 2, 1.3, 0x3fa0ff, 0.2, true, p.v); this.car.body.scale.set(0.82, 0.9, 1.3); this.wasReady = false; }

  rearRam(e, rel) {
    const p = this.p, s = this.s, boost = p.nt > 0; e.cd = 0.38;
    let k = clamp((rel + s.closing) / C.player.refRel, C.player.minRam, C.player.maxRam), n = s.ram * k * (boost ? C.nitro.dmg : 1);
    const spiked = e.d.spikes && !boost; if (spiked) { n *= 0.5; this.hurt(e.d.spikes, p.x, p.z + 1.6, 'spike'); this.text(e.x, 2.9, e.z, 'SPIKES!', 'red'); }
    this.fx.hit((p.x + e.x) / 2, 0.8, p.z + C.player.hl, p.v, boost ? 26 : 16); this.audio.ram(k / 3); this.world.addShake(0.3 + k * 0.14); this.hitstop = Math.max(this.hitstop, 0.035 + k * 0.012); this.car.body.scale.set(1.12, 1.05, 0.78);
    this.damage(e, n, { cls: boost ? 'big' : k > 1.5 ? 'orange' : '' });
    if (this.has('burn')) e.burn = 3;
    if (this.has('shock')) { let left = this.has('shock') + 1; for (const q of [...this.enemies].sort((a, b) => Math.abs(a.z - e.z) - Math.abs(b.z - e.z))) if (q !== e && !q.dead && left > 0 && Math.abs(q.z - e.z) < 22) { left--; this.fx.bolt(e, q, p.v); this.damage(q, s.ram * 0.4, { cls: 'blue' }); q.stun = 0.5; this.audio.lightning(); } }
    if (e.dead) { p.v *= boost ? 1 : 0.95; return; }
    const mass = e.d.mass || 1; e.stun = 0.55 / mass; e.aim = 0; e.v = Math.max(e.v, p.v) + 5 / mass; e.shove = (Math.sign(e.x - p.x) || pick([-1, 1])) * (2 + Math.abs(e.x - p.x) * 4) / mass; e.spin = Math.sign(e.shove) * 0.5 / mass;
    p.v = boost ? Math.max(p.v * 0.8, C.player.cruise + 4) : Math.min(p.v, C.player.cruise - C.enemy.closing - C.player.bounce);
  }
  sideRam(e) {
    const p = this.p, dir = Math.sign(e.x - p.x) || 1, hit = Math.max(0, (p.vx - e.vx) * dir), mul = 1 + this.has('doors'), mass = e.d.mass || 1;
    e.cd = 0.3; e.x += dir * 0.12; p.x -= dir * 0.05; if (hit < 1.5) { e.vx = dir * 2; e.x += dir * 0.1; return; }
    this.fx.hit((p.x + e.x) / 2, 0.7, (p.z + e.z) / 2, p.v, 12); this.audio.clank(); this.world.addShake(0.3);
    e.shove = dir * clamp(4 + hit * 0.8, 5, 13) / mass; e.stun = 0.5 / mass; e.aim = 0; this.damage(e, C.player.side * (this.s.ram / C.player.ram) * clamp(hit / 6, 0.5, 1.6) * mul);
  }

  // ---------- enemy weapons ----------
  shoot(e, vx = 0, dmg = C.bullet.dmg, rel = C.bullet.rel) {
    const t = e.d, z = e.z - t.hl - 0.4; this.bullets.push({ x: e.x, y: 1.0, z, vx, vz: C.player.cruise - rel, dmg, t: 0 }); if (this.bullets.length > 160) this.bullets.shift();
    this.audio.shot(); this.fx.flash(e.x, e.m.turret ? e.m.turret.position.y + 0.3 : 1.2, z, 0.45 * (e.boss ? 1.6 : 1), 0xffa040, 0.07, true, e.v); e.kick = 1;
  }
  lob(e, x, off) {
    const mark = new THREE.Mesh(ring, glowMat(0xff2418, 0.95)), fill = new THREE.Mesh(disc, glowMat(0xff2418, 0.3)), m = new THREE.Mesh(this.geo.rocket, baseMat); m.castShadow = true; this.scene.add(mark, fill, m);
    this.rockets.push({ x0: e.x, z0: e.z - this.p.z, x: clamp(x, -3.4, 3.4), off, t: 0, m, mark, fill }); this.audio.rocket();
  }
  barrel(e) { const m = new THREE.Mesh(this.geo.barrel, baseMat); m.castShadow = true; this.scene.add(m); this.props.push({ type: 'barrel', m, x: e.x, z: e.z - e.d.hl - 0.6, v: C.barrel.speed, hw: 0.5, hl: 0.5, y: 1.1, vy: 2 }); this.audio.whoosh(); }
  barricade() { const m = new THREE.Mesh(this.geo.barricade, baseMat.clone()); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); this.props.push({ type: 'barricade', m, x: pick([-2.4, 0, 2.4]), z: this.p.z + 125, v: 0, hw: 1.5, hl: 0.55 }); }
  fire(e) {
    const L = this.save.level, p = this.p, k = e.kind;
    if (k === 'swift') { e.burst = 2; e.gap = 0.16; } else if (k === 'gunner') { e.burst = 3 + (L > 4 ? 1 : 0); e.gap = 0.11; } else if (k === 'spiker') { e.burst = 3; e.gap = 0.14; }
    else if (k === 'heavy') { for (let i = -2; i <= 2; i++) this.shoot(e, i * 1.7); }
    else if (k === 'rocket') { this.lob(e, p.x, 0.5); if (L > 3) this.lob(e, p.x + pick([-3, 3]), 1.5); } else if (k === 'miner') this.barrel(e);
  }
  bossAI(e, dt) {
    const p = this.p; e.pt -= dt;
    if (e.phase === 'attack') {
      e.want = C.player.cruise + clamp(22 - (e.z - p.z), -6, 6); e.fireT -= dt; if (Math.random() < dt * 0.7) e.tx = rnd(-1.6, 1.6);
      if (e.fireT <= 0) { e.fireT = rnds(e.d.fire); const a = e.pat++ % 4;
        if (a === 0) { const gap = pick([-2, -1, 0, 1, 2]); for (let i = -3; i <= 3; i++) if (i !== gap && i !== gap + 1) this.shoot(e, (i * 1.15 - e.x) / 0.75, 7); }
        else if (a === 1) for (let i = 0; i < 3; i++) this.lob(e, i ? rnd(-3.2, 3.2) : p.x, i * 1.6); else if (a === 2) { e.burst = 8; e.gap = 0.1; } else this.barrel(e); }
      if (e.pt <= 0) { e.phase = 'hot'; e.pt = 5.5; e.burst = 0; this.ui.banner('OVERHEATED — RAM IT!', 'gold'); this.audio.ready(); this.charge(45); }
    } else {
      e.want = C.player.cruise - 6.5; if (Math.random() < dt * 30) this.fx.puff(e.x + rnd(-0.8, 0.8), 2.4, e.z - 3.8, e.v, pick([0x3a3434, 0xff8a2a, 0x6b5a50]), 0.45);
      if (e.pt <= 0) { e.phase = 'attack'; e.pt = 7; if (this.enemies.length < 3) { this.spawn('swift', 0, 2); this.spawn('swift', 1, 2); this.total += 2; } }
    }
  }

  // ---------- simulation ----------
  step(dt) {
    this.t += dt; const p = this.p, P = C.player, run = this.state === 'run', bridge = this.state === 'bridge', live = run || bridge;
    // player
    if (live) { const dx = this.input ? this.input.consumeDx() : 0; p.tx -= dx / this.world.w * 11; const k = (this.keys.left ? 1 : 0) - (this.keys.right ? 1 : 0); if (k) p.tx = p.x + k * 1.5; p.tx = clamp(p.tx, -C.road.xLimit, C.road.xLimit); }
    const wantVx = live ? clamp((p.tx - p.x) * P.steer, -P.maxSteer, P.maxSteer) : 0; p.vx += (wantVx - p.vx) * damp(22, dt); p.x = clamp(p.x + p.vx * dt, -C.road.xLimit, C.road.xLimit);
    p.inv -= dt; p.shield -= dt; p.surge -= dt; if (p.nt > 0) { p.nt -= dt; if (p.nt <= 0) p.inv = Math.max(p.inv, 0.35); }
    const want = this.state === 'menu' ? 14 : this.state === 'dead' || this.state === 'end' ? 0 : bridge ? (this.bridge.stop ? 0 : C.bridge.speed) : P.cruise + this.s.closing + (p.nt > 0 ? C.nitro.speed : p.surge > 0 ? 7 : 0);
    const acc = p.nt > 0 ? 70 : P.accel + (p.v > want ? 12 : 0); p.v += clamp(want - p.v, -acc * dt, acc * dt); p.z += p.v * dt;
    if (run) { this.charge(C.nitro.passive * dt); if (p.nitro >= 100 && !this.wasReady) { this.wasReady = true; this.audio.ready(); this.ui.nitroReady(); } this.comboT -= dt; this.director(dt); }
    for (const e of this.enemies) if (!e.dead) this.stepEnemy(e, dt);
    if (run) this.contacts(); this.enemies = this.enemies.filter((e) => !e.dead || (this.scene.remove(e.line), false));
    this.stepShots(dt); this.stepProps(dt); this.stepCoins(dt); if (bridge) this.stepBridge(dt);
    for (const w of this.wrecks) { w.t += dt; w.vy -= 24 * dt; const m = w.m; m.position.x += w.vx * dt; m.position.y += w.vy * dt; m.position.z += w.vz * dt; m.rotation.x += w.rx * dt; m.rotation.y += w.ry * dt; m.rotation.z += w.rz * dt;
      if (m.position.y < 0.3 && w.vy < 0) { m.position.y = 0.3; w.vy *= -0.45; w.vz *= 0.8; if (!w.hit) { w.hit = 1; this.fx.hit(m.position.x, 0.3, m.position.z, w.vz, 10); this.audio.land(true); } }
      if (Math.random() < dt * 22) this.fx.puff(m.position.x, m.position.y + 0.5, m.position.z, w.vz, pick([0x3a3434, 0xff8a2a]), 0.35); m.scale.setScalar(clamp((1.7 - w.t) * 3, 0.001, 1)); }
    this.wrecks = this.wrecks.filter((w) => w.t < 1.7 || (this.scene.remove(w.m), false));
    if (this.state === 'dead' && (this.deadT += dt) > 1.1) { this.state = 'end'; this.finish(false); }
    if (run && this.bonusCard && p.hp > 0) { this.bonusCard = false; return this.offer(); }
    if (run && this.xp >= 2 + this.lv * 2 && p.hp > 0) { this.xp -= 2 + this.lv * 2; this.lv++; this.offer(); }
  }
  director(dt) {
    const alive = this.enemies.length; this.waveT += dt;
    if (this.wave < this.waves.length && (alive === 0 ? this.waveT > 1 : alive <= 1 && this.waveT > 5 || this.waveT > C.enemy.waveTimeout && alive < 4)) {
      const w = this.waves[this.wave++]; this.waveT = 0; w.forEach((k, i) => this.spawn(k, i, w.length));
    } else if (this.wave >= this.waves.length && !alive && this.waveT > 1) return this.startBridge();
    if ((this.nextBar -= dt) <= 0 && !this.enemies.some((e) => e.boss)) { this.nextBar = C.barricade.every * rnd(0.8, 1.3); this.barricade(); }
  }
  stepEnemy(e, dt) {
    const p = this.p, d = e.d, gap = e.z - p.z, lim = C.road.half - d.hw - 0.05; e.cd -= dt; e.flash = Math.max(0, e.flash - dt * 7); e.stun -= dt;
    if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (Math.random() < dt * 25) this.fx.puff(e.x + rnd(-0.5, 0.5), 1.2, e.z - 0.8, e.v, pick([0xff8a2a, 0xffc040]), 0.22); if (e.bt <= 0) { e.bt = 0.5; this.damage(e, this.s.ram * 0.12 * this.has('burn'), { cls: 'orange', dot: true }); if (e.dead) return; } }
    if (this.state !== 'run') e.want = C.player.cruise + 8;
    else if (e.boss) { this.bossAI(e, dt); if (gap < d.hl + 0.4) e.want = p.v + 12; } // never let it fall behind: it powers back in front
    else {
      if (!e.over && gap < -3.2) { e.over = true; e.goal = rnd(13, 20); }
      if (e.over) { e.want = Math.max(C.player.cruise, p.v) + 10; e.tx = p.x > 0 ? -lim : lim; if (gap > e.goal) e.over = false; }
      else { e.want = C.player.cruise - C.enemy.closing - Math.max(0, gap - 26) * 0.6; e.laneT -= dt;
        if (e.laneT <= 0) { e.laneT = rnd(1.1, 2.6); e.tx = Math.random() < 0.6 ? p.x + rnd(-1, 1) : rnd(-lim, lim); if (gap < 11 && gap > 2 && Math.abs(e.x - p.x) < 1.7 && Math.random() < d.dodge) e.tx = e.x + (p.x > e.x ? -3 : 3) * (Math.abs(e.x) > lim - 0.8 ? -1 : 1); } }
      for (const b of this.props) if (b.type === 'barricade' && b.z > e.z && b.z - e.z < 60 && Math.abs(b.x - e.tx) < b.hw + d.hw + 0.2) e.tx = b.x > 0 || (b.x === 0 && e.x < 0) ? b.x - b.hw - d.hw - 0.3 : b.x + b.hw + d.hw + 0.3;
      for (const q of this.enemies) if (q !== e && !q.dead && Math.abs(q.z - e.z) < q.d.hl + d.hl + 0.8 && Math.abs(q.x - e.x) < q.d.hw + d.hw + 0.25) { const s = Math.sign(e.x - q.x) || (e.phase0 ||= pick([-1, 1])); e.x += s * dt * 3; if (e.z > q.z) e.v += 5 * dt; else e.v -= 4 * dt; }
    }
    e.tx = clamp(e.tx, -lim, lim); e.v += clamp(e.want - e.v, -16 * dt, (e.over ? 26 : 13) * dt); e.z += e.v * dt;
    e.shove *= Math.exp(-2.6 * dt); const vx = e.stun > 0 ? e.shove : clamp((e.tx - e.x) * 2.5, -d.steer, d.steer) + e.shove * 0.4; e.vx += (vx - e.vx) * damp(e.stun > 0 ? 20 : 7, dt); e.x += e.vx * dt;
    if (Math.abs(e.x) > lim) { const s = Math.sign(e.x); e.x = s * lim; if (Math.abs(e.shove) > 3.2 && e.shove * s > 0 && e.stun > 0) { this.fx.hit(s * C.road.half, 0.8, e.z, e.v, 18); this.audio.impact(); this.world.addShake(0.4); this.text(e.x, 3, e.z, 'WALL SLAM', 'gold'); e.shove *= -0.4; this.damage(e, this.s.ram * C.wallSlam * (1 + this.has('doors')), { cls: 'orange' }); if (e.dead) return; } e.vx *= -0.2; }
    // weapons: telegraph lane first, then fire
    if (this.state === 'run' && !e.boss && e.stun <= 0 && !e.over && e.burst <= 0) {
      if (e.aim > 0) { e.aim -= dt; if (e.aim <= 0) { this.fire(e); e.fireT = rnd(...d.fire); } }
      else if (gap > 7 && gap < 34) { e.fireT -= dt; if (e.fireT <= 0 && this.enemies.filter((q) => q.aim > 0 || q.burst > 0).length < 2 + this.save.level / 5) e.aim = 0.6; }
    }
    if (e.burst > 0 && (e.bt2 = (e.bt2 || 0) - dt) <= 0) { e.bt2 = e.gap; e.burst--; this.shoot(e, e.boss ? Math.sin(e.burst * 0.9) * 4.5 : 0, e.boss ? 6 : C.bullet.dmg); }
    const lane = e.aim > 0 && !['rocket', 'miner'].includes(e.kind) && gap > 4; e.line.visible = lane;
    if (lane) { const w = e.kind === 'heavy' ? 2.6 : 0.5, len = gap + 4; e.line.scale.set(w, 1, len); e.line.position.set(e.x, 0.05, e.z - d.hl - len / 2); e.line.material.opacity = 0.16 + 0.34 * (1 - e.aim / 0.6) + (Math.sin(this.t * 40) > 0 ? 0.1 : 0); }
    // visuals
    const m = e.m; m.position.set(e.x, 0, e.z); e.spin = (e.spin || 0) * Math.exp(-4 * dt); m.rotation.y = clamp(e.vx * 0.045, -0.5, 0.5) + e.spin; m.body.rotation.z = -e.vx * 0.02; m.body.position.y = Math.sin(this.t * 23 + e.goal * 9) * 0.018;
    for (const w of m.wheels) w.rotation.x += e.v / w.userData.r * dt * 0.6; e.kick = (e.kick || 0) * Math.exp(-12 * dt);
    if (m.turret) { m.turret.position.z = (m.turret.userData.z ??= m.turret.position.z) + e.kick * 0.18; m.turret.rotation.y = gap > 2 ? clamp(Math.atan2(e.x - p.x, gap), -0.6, 0.6) - m.rotation.y : 0; }
    m.mat.emissive.setRGB(e.flash, e.flash * 0.8, e.flash * 0.6); if (e.boss && e.phase === 'hot') m.mat.emissive.r += 0.25 + 0.2 * Math.sin(this.t * 12);
    if (e.hp < e.max * 0.5 && Math.random() < dt * 14) this.fx.puff(e.x, 1.3, e.z - 0.5, e.v, 0x4a4040, 0.25);
  }
  contacts() {
    const p = this.p, P = C.player;
    for (const e of this.enemies) { if (e.dead) continue; const dz = e.z - p.z, dx = e.x - p.x, sz = e.d.hl + P.hl, sx = e.d.hw + P.hw; if (Math.abs(dz) >= sz || Math.abs(dx) >= sx) continue;
      const rel = p.v - e.v; if (dz > sz - 1.3 && (rel > 0 || p.nt > 0)) { if (e.cd <= 0) this.rearRam(e, rel); if (!e.dead) e.z = Math.max(e.z, p.z + sz); }
      else if (dz < -sz + 1.2) e.z = p.z - sz; else { if (e.cd <= 0) this.sideRam(e); if (!e.dead) e.x = clamp(p.x + (Math.sign(dx) || 1) * sx, -C.road.half + e.d.hw, C.road.half - e.d.hw); } }
  }
  stepShots(dt) {
    const p = this.p, o = tmp; let n = 0;
    for (const b of this.bullets) {
      b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; if (b.t > 3 || b.z < p.z - 12 || Math.abs(b.x) > 5.5) continue;
      if (b.back) { const e = this.enemies.find((q) => !q.dead && Math.abs(q.x - b.x) < q.d.hw + 0.3 && Math.abs(q.z - b.z) < q.d.hl); if (e) { this.damage(e, this.s.ram * 0.3, { cls: 'blue' }); continue; } if (b.z > p.z + 60) continue; }
      else if (this.state === 'run') { const dx = Math.abs(b.x - p.x), dz = Math.abs(b.z - p.z);
        if (dx < 0.8 && dz < 1.8) { if (this.has('reflect') && p.nt <= 0 && Math.random() < 0.35 * this.has('reflect') && !b.seen) { b.back = true; b.vz = p.v + 45; b.vx = 0; this.audio.clank(); this.fx.hit(b.x, 0.9, b.z, p.v, 6, 0x7fd0ff); } else { b.seen = true; if (p.inv <= 0) this.hurt(b.dmg, b.x, b.z); else this.fx.hit(b.x, 0.9, b.z, p.v, 3); continue; } }
        else if (!b.graze && dz < 1 && dx < 1.7) { b.graze = true; this.charge(C.nitro.graze); this.audio.graze(); this.text(b.x, 1.2, p.z, 'CLOSE!', 'small'); } }
      o.position.set(b.x, b.y, b.z); o.rotation.set(0, Math.atan2(b.vx, b.vz - p.v), 0); o.updateMatrix(); this.bulletMesh.setMatrixAt(n, o.matrix); this.bulletMesh.setColorAt(n, cc.set(b.back ? 0x7fd0ff : b.t % 0.1 > 0.05 ? 0xff3018 : 0xffb060)); this.bullets[n++] = b;
    }
    this.bullets.length = n; this.bulletMesh.count = n; this.bulletMesh.instanceMatrix.needsUpdate = true; if (this.bulletMesh.instanceColor) this.bulletMesh.instanceColor.needsUpdate = true;
    this.rockets = this.rockets.filter((r) => { // markers travel with you: dodge sideways
      r.t += dt; const k = r.t / C.rocket.flight, z = p.z + r.off, R = C.rocket.radius, rz = z + (r.z0 - r.off) * (1 - k), y = 1.4 + Math.sin(k * Math.PI) * 7 - k * 1.2; r.mark.position.set(r.x, 0.07, z); r.mark.scale.setScalar(R); r.fill.position.set(r.x, 0.06, z); r.fill.scale.setScalar(R * k);
      const nx = r.x0 + (r.x - r.x0) * k; tmpV.set(nx, y, rz); r.m.lookAt(tmpV.clone().multiplyScalar(2).sub(r.m.position)); r.m.position.copy(tmpV); if (Math.random() < dt * 40) this.fx.puff(nx, y, rz, p.v, 0xcfc4b8, 0.2); if (k < 1) return true;
      this.scene.remove(r.m, r.mark, r.fill); this.fx.explode(r.x, 0.3, z, p.v * 0.7, 0.75, 0x5a5048); this.audio.explode(false); this.world.addShake(0.35); const dx = Math.abs(r.x - p.x);
      if (dx < R + 0.35) this.hurt(C.rocket.dmg, r.x, z, 'big'); else if (dx < R + 1.6 && this.state === 'run') { this.charge(C.nitro.graze * 1.5); this.text(p.x, 1.8, p.z, 'CLOSE!', 'small'); } return false;
    });
  }
  stepProps(dt) {
    const p = this.p; this.props = this.props.filter((b) => {
      b.z += b.v * dt; if (b.type === 'barrel') { b.vy -= 20 * dt; b.y += b.vy * dt; if (b.y < 0.45) { b.y = 0.45; b.vy *= -0.35; } b.m.rotation.x -= 10 * dt; b.m.position.set(b.x, b.y, b.z); } else { b.m.position.set(b.x, 0, b.z); b.m.material.emissive.setRGB(Math.sin(this.t * 14) > 0.2 ? 0.28 : 0, 0, 0); }
      const gone = () => { this.scene.remove(b.m); return false; }; if (b.z < p.z - 14) return gone();
      const smash = () => { this.fx.explode(b.x, 0.6, b.z, b.v, b.type === 'barrel' ? 0.9 : 0.8, b.type === 'barrel' ? 0xd3301f : 0x2d6f86); this.audio.explode(false); this.world.addShake(0.45); };
      if (this.state === 'run' && Math.abs(b.x - p.x) < b.hw + 0.72 && Math.abs(b.z - p.z) < b.hl + C.player.hl) { smash(); this.hurt(b.type === 'barrel' ? C.barrel.dmg : C.barricade.dmg, b.x, b.z, 'big'); return gone(); }
      if (b.type === 'barricade') for (const e of this.enemies) if (!e.dead && !e.boss && Math.abs(b.x - e.x) < b.hw + e.d.hw - 0.25 && Math.abs(b.z - e.z) < b.hl + e.d.hl) { smash(); const shoved = e.stun > 0; if (shoved) this.text(e.x, 3, e.z, 'CRASH!', 'gold'); this.damage(e, shoved ? this.s.ram * C.wallSlam * 1.5 : 10, { cls: shoved ? 'orange' : '' }); return gone(); } // only cars you shoved in take real damage
      return true;
    });
  }
  stepCoins(dt) {
    const p = this.p; this.coinMesh ||= (() => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffa61c, emissive: 0x9a4a00, roughness: 0.4 }), 120); m.frustumCulled = false; this.scene.add(m); return m; })(); let n = 0;
    for (const c of this.coins) { c.t += dt; c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < 0.3) { c.y = 0.3; c.vy *= -0.5; }
      if (c.t > 0.55) { const k = damp(6 + c.t * 9, dt); c.x += (p.x - c.x) * k; c.y += (0.9 - c.y) * k; c.z += (p.z - c.z) * k; c.vz = p.v; if (Math.abs(c.z - p.z) < 1.6 && Math.abs(c.x - p.x) < 1) { this.coinsRun += c.val; this.audio.coin(); this.ui.coinPop(); continue; } }
      if (n >= 120) continue; tmp.position.set(c.x, c.y, c.z); tmp.rotation.set(0, c.t * 9, 0); tmp.updateMatrix(); this.coinMesh.setMatrixAt(n, tmp.matrix); this.coins[n++] = c; }
    this.coins.length = n; this.coinMesh.count = n; this.coinMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- bonus: smash through the roadblock ----------
  startBridge() {
    const p = this.p, B = C.bridge, L = this.save.level; this.state = 'bridge'; p.nt = 0; this.bullets = []; for (const b of this.props) this.scene.remove(b.m); this.props = [];
    const power = Math.round(B.power + B.hpPower * p.hp / this.s.maxHp + (this.s.ram - C.player.ram) * B.ramPower); this.bridge = { power, row: 0, rows: [], z0: p.z + 75, stop: false, t: 0 };
    for (let r = 0; r < B.rows; r++) { const base = (B.cost + r * B.costStep) * (1 + (L - 1) * B.costGrowth), cheap = Math.floor(rnd(0, 5)), cars = [];
      for (let i = 0; i < 5; i++) { const cost = Math.max(2, Math.round(base * (i === cheap ? rnd(0.45, 0.7) : rnd(0.95, 1.9)))), m = makeCar('truck'), x = (i - 2) * 1.6, z = this.bridge.z0 + r * B.gap; m.position.set(x, 0, z); m.mat.color.setHSL(0.33 - 0.33 * clamp(cost / (base * 1.7), 0, 1), 0.55, 0.72); const label = number(cost); label.position.set(0, 2.5, 0); m.add(label); this.scene.add(m); cars.push({ m, x, z, cost, label }); }
      const mk = number('×' + (1 + (r + 1) * B.multStep).toFixed(1), '#ffd23a'); mk.scale.set(2.6, 1.3, 1); mk.position.set(-5.3, 2.3, this.bridge.z0 + r * B.gap); this.scene.add(mk); this.bridge.rows.push({ cars, z: cars[0].z, mk }); }
    this.ui.banner('SMASH THE ROADBLOCK!', 'gold'); this.ui.hint('Steer into the lowest numbers'); this.audio.gateDrop(); this.ui.bridge(true);
  }
  stepBridge(dt) {
    const b = this.bridge, p = this.p; b.t += dt; if (b.stop) { if ((b.stopT += dt) > 1.3 && !b.done) { b.done = true; this.state = 'end'; this.finish(true); } return; }
    const row = b.rows[b.row]; if (!row) { b.stop = true; b.stopT = -0.5; this.ui.banner('TOTAL WRECKAGE!', 'gold'); this.audio.victory(); return; }
    if (p.z + C.player.hl < row.z - 1.5) return; const c = row.cars.reduce((a, q) => Math.abs(q.x - p.x) < Math.abs(a.x - p.x) ? q : a);
    if (c.cost > b.power) { b.stop = true; b.stopT = 0; p.v = 0; p.z = row.z - 1.6 - C.player.hl; b.power = 0; this.fx.hit(p.x, 0.8, row.z - 1.5, 0, 30); this.audio.impact(); this.audio.explode(false); this.world.addShake(0.9); this.hitstop = 0.1; this.car.body.scale.set(1.2, 1.1, 0.65); return; }
    b.power -= c.cost; b.row++; c.gone = true; c.m.remove(c.label); c.label.material.map.dispose(); this.text(c.x, 2.4, c.z, '-' + c.cost, 'orange'); this.fx.explode(c.x, 0.7, c.z, p.v * 0.6, 1, WRECK.truck); this.audio.explode(false); this.audio.arch(); this.world.addShake(0.55); this.hitstop = 0.05; this.car.body.scale.set(1.1, 1.05, 0.8);
    this.wrecks.push({ m: c.m, vx: (c.x - p.x) * 5 + rnd(-5, 5), vy: rnd(9, 13), vz: p.v + rnd(6, 14), rx: rnd(-6, -3), ry: rnd(-4, 4), rz: rnd(-5, 5), t: 0 }); row.mk.scale.multiplyScalar(1.35);
    for (const q of row.cars) if (!q.gone && Math.abs(q.x - p.x) < 1.6) { q.m.rotation.y = Math.sign(q.x - c.x) * -0.5; q.m.position.x += Math.sign(q.x - c.x) * 0.55; }
  }
  finish(win) {
    const mult = win ? 1 + this.bridge.row * C.bridge.multStep : 1, base = Math.round(this.coinsRun) + (win ? 15 + this.save.level * 4 : 0), got = Math.round(base * mult), lvl = this.save.level; this.save.coins += got; if (win) this.save.level++; this.save.write();
    this.ui.end({ win, base, mult, got, level: lvl, rows: win ? this.bridge.row : 0, kills: this.kills, total: this.total }, () => { this.clearBridge(); this.menu(); }); if (win) this.audio.victory(); }
  clearBridge() { if (this.bridge) for (const r of this.bridge.rows) { this.scene.remove(r.mk); for (const c of r.cars) this.scene.remove(c.m); } }

  frame(raw) {
    const p = this.p; if (this.hitstop > 0) { this.hitstop -= raw; raw *= 0.08; } if (this.slowT > 0) this.slowT -= raw; const scale = this.state === 'cards' || this.paused ? 0 : this.slowT > 0 ? 0.35 : 1, dt = raw * scale;
    if (dt > 0) { const n = Math.ceil(dt / 0.0167); for (let i = 0; i < n && !(i && this.state === 'cards'); i++) this.step(dt / n); }
    const c = this.car, nit = p.nt > 0; c.position.set(p.x, 0, p.z); c.rotation.y = clamp(p.vx * 0.03, -0.45, 0.45); c.body.rotation.z = -p.vx * 0.013; c.body.rotation.x = nit ? -0.06 : 0; c.body.position.y = Math.sin(this.t * 26) * 0.015; c.body.scale.lerp(one, damp(10, raw));
    for (const w of c.wheels) w.rotation.x += p.v / w.userData.r * dt * 0.6; this.hurtFlash = Math.max(0, (this.hurtFlash || 0) - raw * 6); c.mat.emissive.setRGB(this.hurtFlash * 0.8, 0, nit ? 0.12 : 0); if (this.state === 'dead' || (this.state === 'end' && p.hp <= 0)) { c.mat.color.set(0x4a403c); c.rotation.z += dt * 0.4; } else c.mat.color.set(0xffffff);
    this.shieldMesh.visible = !!this.has('shield') && p.shield <= 0; this.shieldMesh.position.set(p.x, 0.8, p.z);
    if (dt > 0) { if (p.v > 8 && Math.random() < dt * 26) for (const s of [1, -1]) this.fx.dust(p.x + s * 0.8, p.z - 1.3, p.v); if (nit) { for (let i = 0; i < 2; i++) for (const s of [1, -1]) this.fx.flame(p.x + s * 0.34, 1.05, p.z - 1.9, p.v); this.fx.wind(p.x, p.z, p.v); } if (p.hp < this.s.maxHp * 0.35 && Math.random() < dt * 20) this.fx.puff(p.x, 1.2, p.z + 0.9, p.v, 0x3a3434, 0.28); this.fx.update(dt); }
    this.world.update(raw, p, this.state === 'menu' ? 1 : 0, nit); this.audio.engine(p.v, nit, !this.paused && ['run', 'bridge'].includes(this.state)); this.ui.frame(this);
  }
}
const rnds = (r) => rnd(r[0], r[1]), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Object3D(), tmpV = new THREE.Vector3(), cc = new THREE.Color();
function number(s, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.font = '50px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#20151a'; g.strokeText(s, 64, 34); g.fillStyle = color; g.fillText(s, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false, transparent: true })); m.scale.set(1.9, 0.95, 1); m.renderOrder = 5; return m;
}
