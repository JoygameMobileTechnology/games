// Base Demolish · drawing of the level elements of levels 21-600 (js/mech.js): element props, enemy colour variants and their gear,
// hostages, oil pipes and fire, anti-air range, timed missile light. Reads the simulation, never changes it.
(function (g) {
  "use strict";
  const T = g.THREE, M = g.BDModels, S = g.BDSim, SC = g.BDScene.Scene.prototype, PI = Math.PI;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // M_EnemyToonOutline_{Red,Yellow,Green,Blue,Orange}: the outfit colour tells the enemy type
  const TINT = { red: 0xe3241f, yellow: 0xf2b417, green: 0x3daa3c, blue: 0x2c6ee0, orange: 0xf27a18 };
  const M4 = (a) => new T.Matrix4().set(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1);

  SC.geom = function (k) { // shared BufferGeometry of a packed mesh
    const c = this.gcache || (this.gcache = new Map()); let G = c.get(k); if (G) return G; const q = S.geo()[k]; G = new T.BufferGeometry();
    const f = (o, n) => { const a = new Float32Array(q.nv * n); for (let i = 0; i < q.nv; i++) for (let j = 0; j < n; j++) a[i * n + j] = q.v[i * 8 + o + j]; return new T.BufferAttribute(a, n); };
    G.setAttribute("position", f(0, 3)); G.setAttribute("normal", f(3, 3)); G.setAttribute("uv", f(6, 2)); G.setIndex(new T.BufferAttribute(q.ix, 1)); G.computeBoundingSphere(); c.set(k, G); return G;
  };
  SC.visMesh = function (v) { const m = new T.Mesh(this.geom(v[0]), this.material(v[1])); m.castShadow = !this.material(v[1]).transparent; m.receiveShadow = true; m.frustumCulled = false; return m; };

  const build0 = SC.build; SC.build = function (sim, animate) {
    build0.call(this, sim, animate); const L = sim.level, ix = g.BD_LEVELS.index[L.n - 1], diff = ix ? ix[6] : 0;
    // HardLevelBackground: the "_hard" plates are the dusk/storm versions of the same place
    const pm = this.plate.material; pm.color.setRGB(1, 1, 1); if (diff === 1 || diff === 2) { if (/chengshi/i.test(L.bg)) pm.map = this.tex["bg-city-storm"]; else pm.color.setRGB(diff === 2 ? 0.72 : 0.82, diff === 2 ? 0.62 : 0.74, diff === 2 ? 0.74 : 0.84); }
    this.floor.visible = !sim.cliff; this._mech(sim);
  };
  SC._mech = function (sim) {
    this.mp = []; this.mfire = []; this.mrange = []; this.hostA = [];
    for (const P of sim.props || []) { const grp = new T.Group(), ms = []; grp.matrixAutoUpdate = false; for (let i = 0; i < P.nodes.length; i++) { const vis = P.nodes[i][3]; if (!vis.length) continue; for (const v of vis) { const m = this.visMesh(v); m.matrixAutoUpdate = false; grp.add(m); ms.push([i, m]); } } this.level.add(grp); const o = { P, grp, ms, stat: P.type === "static", done: false, fade: 1 }; this.mp.push(o); }
    for (const N of sim.mx.oil) if (!N.d.tank && !N.P.nodes.some((n) => n[3].length)) this._pipe(N); // pipe meshes are not in the rip: plain steel pipes
    for (const T0 of sim.mx.turrets) { const m = new T.Mesh(new T.SphereGeometry(T0.d.range, 32, 18), new T.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0, depthWrite: false })); m.position.set(T0.at.x, T0.at.y, T0.at.z); m.renderOrder = 12; this.level.add(m); this.mrange.push({ T: T0, m, k: 0 }); }
    for (const h of sim.mx.hostages) { const a = hostage(); a.h = h; a.root.scale.setScalar(h.d.s); this.level.add(a.root); this.hostA.push(a); }
    // enemy colour variants and gear (real rip meshes on the matching body part)
    for (const a of this.actors) { const e = a.e; if (e.boss) continue; const col = TINT[e.tint] || TINT.red; a.mats[0].color.setHex(col); a.base[0] = col; a.gear = [];
      for (const q of e.gear || []) { if (q[1] === "pCylinder1") continue; const Mx = M4(q[2]), s = 1 / (e.s || 1), grp = new T.Group(); for (const v of q[3]) grp.add(this.visMesh(v)); const k = new T.Matrix4().makeScale(s, s, s).multiply(Mx); let par = a.root, off = [0, 0, 0];
        if (/^Head/.test(q[0])) { par = a.head; off = [0, 0.68, 0]; } else if (/^Spine/.test(q[0])) par = a.hip; else if (/Hand/.test(q[0])) { const right = Mx.elements[12] > 0; par = right ? a.armR : a.armL; off = [right ? 0.165 : -0.165, 0.52, 0]; }
        k.premultiply(new T.Matrix4().makeTranslation(-off[0], -off[1], -off[2])); if (q[1] === "PF_JiangLuoSan") { grp.position.setFromMatrixPosition(k); a.chute = grp; grp.scale.setScalar(0.001); } else { k.decompose(grp.position, grp.quaternion, grp.scale); } if (q[1] === "SM_DunPai_A") a.shieldG = grp; par.add(grp); a.gear.push(grp); } }
  };
  SC._pipe = function (N) { const mat = this.pipeMat || (this.pipeMat = new T.MeshPhongMaterial({ color: 0x5d666e, shininess: 40, specular: 0x555555 })); const grp = new T.Group(); N.P.pipeG = grp; this.level.add(grp); const W = N.P.W(0), d = N.d, sc = Math.hypot(W[0], W[4], W[8]), r = 0.22 * sc;
    const loc = (l) => new T.Vector3(l[0], l[1], l[2]); for (const p of d.ports) { const a = loc(d.fire), b = loc(p), len = a.distanceTo(b) * sc; if (len < 0.01) continue; const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 12, 1), mat); m.castShadow = m.receiveShadow = true; const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a).normalize(); m.userData.l = { mid, dir }; grp.add(m); const ring = new T.Mesh(new T.CylinderGeometry(r * 1.25, r * 1.25, 0.12, 12), mat); ring.userData.l = { mid: b, dir }; grp.add(ring); }
    const ball = new T.Mesh(new T.SphereGeometry(r * 1.2, 14, 10), mat); ball.userData.l = { mid: loc(d.fire), dir: new T.Vector3(0, 1, 0) }; grp.add(ball); grp.userData.sc = sc; };

  const actors0 = SC._actors; SC._actors = function (dt, al) { actors0.call(this, dt, al); if (this.mp) this._mechStep(dt); };
  SC._mechStep = function (dt) {
    const sim = this.sim, mx = new T.Matrix4(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion();
    for (const o of this.mp) { const P = o.P; if (o.stat && o.done) continue; o.done = true;
      if (P.gone) { o.fade = Math.max(0, o.fade - dt / 0.35); if (o.fade <= 0) { o.grp.visible = false; continue; } }
      for (const [i, m] of o.ms) { m.visible = !P.hide.has(i) && o.fade > 0; if (!m.visible) continue; const W = P.W(i); m.matrix.copy(M4(W)); if (o.fade < 1) m.matrix.scale(new T.Vector3(o.fade, o.fade, o.fade)); m.matrixWorldNeedsUpdate = true; }
      if (P.pipeG) { const W = M4(P.W(0)), sc = P.pipeG.userData.sc; P.pipeG.visible = !P.burnt || o.fade > 0; for (const m of P.pipeG.children) { const l = m.userData.l, p = l.mid.clone().applyMatrix4(W), d = l.dir.clone().transformDirection(W); m.position.copy(p); m.quaternion.copy(q.setFromUnitVectors(up, d)); } if (P.burnt) P.pipeG.traverse((m) => { if (m.material && !m.material.userData.burnt) { m.material = m.material.clone(); m.material.color.setHex(0x2a2522); m.material.userData.burnt = 1; } }); void sc; } }
    // anti-air range: red dome while awake (0.8 s fade)
    for (const r of this.mrange) { const want = r.T.live && r.T.on ? 1 : r.T.live ? 0.25 : 0; r.k += clamp(want - r.k, -dt / r.T.d.trans, dt / r.T.d.trans); r.m.material.opacity = 0.13 * r.k; r.m.visible = r.k > 0.01; }
    // oil fire
    if (this.t - (this.fireT || 0) > 0.05) { this.fireT = this.t; for (const N of sim.mx.oil) { if (N.fireAt < 0 || sim.t < N.fireAt) continue; const c = N.live ? N.c : N.c; if (sim.t < N.burstAt) { this.spawn(4, { x: c.x + rnd(-0.2, 0.2), y: c.y + 0.2, z: c.z - 0.2 }, { life: 0.35, s0: 0.35, s1: 0.8, vy: 1.6, a: 0.9 }); } else if (N.burning) { this.spawn(4, { x: c.x + rnd(-0.5, 0.5), y: c.y + rnd(0, 0.4), z: c.z - 0.3 }, { life: rnd(0.45, 0.7), s0: 0.8, s1: rnd(1.6, 2.4), vy: 2.2, vr: rnd(-1, 1), a: 0.95 }); if (Math.random() < 0.4) this.spawn(10, { x: c.x, y: c.y + 1.2, z: c.z }, { life: rnd(0.9, 1.4), s0: 1, s1: 2.6, vy: 1.6, a: 0.45, drag: 0.2 }); } } }
    // timed missile: blinking light, exhaust in flight
    for (const Mi of sim.mx.missiles) { if (!Mi.live) continue; if (Mi.fly >= 0 && Mi.pos) { const b = Mi.dir ? { x: Mi.pos.x - Mi.dir.x * 1.2, y: Mi.pos.y - Mi.dir.y * 1.2, z: Mi.pos.z - Mi.dir.z * 1.2 } : Mi.pos; this.spawn(5, b, { life: 0.1, s0: 1.4, s1: 0.5, add: 1, c: [1, 0.7, 0.3] }); this.spawn(Math.random() < 0.5 ? 0 : 1, b, { life: 0.7, s0: 0.5, s1: 1.4, a: 0.6, vy: 0.3 }); } else if (Mi.left < 20 && (Math.floor(Mi.left * (Mi.left < 5 ? 6 : 2)) % 2 === 0) && this.t - (Mi.blink || 0) > 0.12) { Mi.blink = this.t; this.spawn(5, { x: Mi.p0.x, y: Mi.p0.y + 0.4, z: Mi.p0.z - 0.4 }, { life: 0.12, s0: 0.9, s1: 0.6, add: 1, c: [1, 0.15, 0.1] }); } }
    // enemy gear: parachute canopy, jetpack flame, shield
    for (const a of this.actors) { const e = a.e; if (a.chute) { const k = e.chuteK || 0, sm = k > 0 ? 1 + 0.08 * Math.sin(this.t * 4) : 1; a.chuteS = (a.chuteS || 0) + (k - (a.chuteS || 0)) * Math.min(1, dt * 12); const v = Math.max(0.001, a.chuteS); a.chute.scale.set(v * sm, v, v * sm); a.chute.visible = v > 0.01; }
      if (e.flying && !e.dead && this.t - (a.jetT || 0) > 0.05) { a.jetT = this.t; const p = a.root.position, s = a.scale; this.spawn(5, { x: p.x, y: p.y + 0.35 * s, z: p.z + 0.25 * s }, { life: 0.12, s0: 0.45 * s, s1: 0.15, add: 1, vy: -3, c: [1, 0.6, 0.2] }); if (Math.random() < 0.3) this.spawn(0, { x: p.x, y: p.y + 0.1, z: p.z + 0.25 * s }, { life: 0.5, s0: 0.25, s1: 0.7, a: 0.4, vy: -1 }); }
      if (a.shieldG && e.shield && e.shield.left <= 0 && a.shieldG.visible) a.shieldG.visible = false; }
    for (const a of this.hostA) hostStep(this, a, dt);
  };

  const event0 = SC.event; SC.event = function (e) {
    event0.call(this, e); const sim = this.sim;
    if (e.t === "pop") { this.spawn(5, e.p, { life: 0.12, s0: 2.2, s1: 3, add: 0.6 }); this.chip(e.p, 0xe8342c, 14, 5, 0.22); this.shake = Math.max(this.shake, 0.12); }
    else if (e.t === "shield") { const p = { x: e.p.x, y: e.p.y, z: e.p.z - 0.5 }; this.spawn(5, p, { life: 0.12, s0: 1.8, s1: 2.4, add: 1, c: [0.6, 0.85, 1] }); this.spawn(8, p, { life: 0.25, s0: 0.6, s1: 2.6, a: 0.8, c: [0.7, 0.9, 1] }); this.chip(p, e.left ? 0x9fc6ff : 0x3e7be6, e.left ? 6 : 16, 5, 0.18); const a = this.actors[e.e.i]; if (a) a.flash = 0.08; }
    else if (e.t === "shipHit") { this.shake = Math.max(this.shake, 0.3); this.spawn(4, e.p, { life: 0.5, s0: 1, s1: 2.6, vy: 0.6 }); for (let i = 0; i < 4; i++) this.spawn(10, e.p, { t: -0.1 * i, life: 1.2, s0: 1, s1: 2.4, vy: 1, a: 0.6 }); }
    else if (e.t === "flak") { const a = e.from, b = e.to; for (let i = 0; i <= 6; i++) { const u = i / 6; this.spawn(5, { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u }, { t: -u * 0.06, life: 0.08, s0: 0.35, s1: 0.2, add: 1, c: [1, 0.85, 0.4] }); } this.spawn(5, a, { life: 0.07, s0: 1.2, s1: 0.8, add: 1 }); }
    else if (e.t === "switch") { this.spawn(8, e.p, { life: 0.25, s0: 0.4, s1: 1.8, a: 0.8, c: [0.5, 1, 0.5] }); }
    else if (e.t === "ignite") { this.spawn(5, e.p, { life: 0.15, s0: 1.2, s1: 1.8, add: 1, c: [1, 0.6, 0.2] }); }
    else if (e.t === "launch") { this.shake = Math.max(this.shake, 0.25); for (let i = 0; i < 6; i++) this.spawn(10, e.p, { t: -0.05 * i, life: 1.2, s0: 1.2, s1: 3, vx: rnd(-2, 2), vy: rnd(0.5, 1.5), a: 0.6 }); }
    else if (e.t === "cannonHit") { this.shake = 1; this.reject = 0; }
    else if (e.t === "hostHurt") { const a = this.hostA.find((x) => x.h === e.h); if (a) a.flash = 0.1; }
    else if (e.t === "hostDeath") { const a = this.hostA.find((x) => x.h === e.h); if (a) { a.flash = 0.15; a.die = 0; } }
    else if (e.t === "chute") { const a = this.actors[e.e.i]; if (a) this.spawn(1, { x: a.root.position.x, y: a.root.position.y + 1.6, z: a.root.position.z }, { life: 0.3, s0: 0.4, s1: 1.2, a: 0.5 }); }
    void sim;
  };

  // ---------- hostage: a bound civilian (new model; the rip's hostage is a skinned mesh we do not carry) ----------
  function hostage() {
    const root = new T.Group(), body = new T.Group(); root.add(body); const shirt = M.toon(0xf1efe6), pants = M.toon(0x3a5a8c), skin = M.toon(0xf2c29b), hair = M.toon(0x3b2a1e), rope = M.toon(0xc99a55), gag = M.toon(0xffffff);
    const torso = M.mesh(new T.CapsuleGeometry(0.2, 0.32, 6, 14), shirt, 0, 0.78, 0); torso.scale.z = 0.8; body.add(torso);
    for (const x of [-0.1, 0.1]) { const l = M.mesh(new T.CapsuleGeometry(0.085, 0.38, 5, 10), pants, x, 0.3, 0); body.add(l); const sh = M.mesh(new T.SphereGeometry(0.09, 10, 8), M.toon(0x2a2a2e), x, 0.08, -0.04); sh.scale.set(1, 0.6, 1.4); body.add(sh); }
    for (const x of [-0.2, 0.2]) { const a = M.mesh(new T.CapsuleGeometry(0.065, 0.3, 5, 10), shirt, x, 0.74, 0.08); a.rotation.x = 0.35; body.add(a); }
    const head = new T.Group(); head.position.set(0, 1.18, 0); body.add(head); head.add(M.mesh(new T.SphereGeometry(0.2, 20, 16), skin)); const hr = M.mesh(new T.SphereGeometry(0.205, 20, 12, 0, PI * 2, 0, 1.25), hair, 0, 0.02, 0.02); head.add(hr);
    const g0 = M.mesh(new T.TorusGeometry(0.2, 0.035, 6, 20), gag, 0, -0.04, 0); g0.rotation.x = PI / 2; head.add(g0); for (const x of [-0.07, 0.07]) head.add(M.mesh(new T.SphereGeometry(0.03, 8, 6), M.toon(0x22201e), x, 0.04, -0.185));
    for (const y of [0.62, 0.82, 0.38]) { const r = M.mesh(new T.TorusGeometry(y < 0.5 ? 0.2 : 0.235, 0.03, 6, 22), rope, 0, y, 0); r.rotation.x = PI / 2; r.scale.y = 0.85; body.add(r); }
    root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); const mats = []; root.traverse((o) => { if (o.isMesh && !mats.includes(o.material)) mats.push(o.material); });
    return { root, body, head, mats, flash: 0, die: -1 };
  }
  function hostStep(sc, a, dt) {
    const h = a.h, sim = sc.sim; a.flash = Math.max(0, (a.flash || 0) - dt); const p = h.alive ? h.p : a.last || h.p; a.root.position.set(p.x, p.y, p.z); a.root.quaternion.set(h.q.x, h.q.y, h.q.z, h.q.w); a.last = { ...p };
    const t = sc.t; if (a.die < 0) { a.body.rotation.z = Math.sin(t * 7) * 0.06 * (h.hp < h.maxHp ? 1.6 : 1); a.head.rotation.y = Math.sin(t * 2.3) * 0.35; a.body.position.y = Math.abs(Math.sin(t * 7)) * 0.015; }
    else { a.die += dt; const k = Math.min(1, a.die / 0.45); a.body.rotation.x = -k * PI / 2 * 0.95; const f = clamp(1 - (a.die - 1.2) / 0.5, 0.001, 1); a.root.scale.setScalar(h.d.s * f); }
    const on = a.flash > 0 ? 1 : 0; if (a.lit !== on) { a.lit = on; for (const m of a.mats) if (m.emissive) { m.emissive.setHex(on ? 0xff3030 : 0); m.emissiveIntensity = 0.7; } } void sim;
  }
  g.BDSceneMech = { TINT, hostage };
})(window);
