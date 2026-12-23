// Base Demolish · level elements of levels 21-600 (gates, TNT, patrols, balloons, parachutes, shields, fans, jetpacks, airships,
// anti-air turrets, lifts, hostages, timed missiles, oil pipes, cliffs and static scenery). Plugs into js/sim.js through its mech* hooks.
// Numbers come from the level records (data/lv, decoded from the original components); each block names its source component.
// Rows marked "inferred" are behaviour read from decompiled code without a runtime recording; "authored" fills a gap the data leaves open.
(function (g) {
  "use strict";
  const S = g.BDSim, Sim = S.Sim, DT = S.DT, LY = S.LAYER, V = (x, y, z) => ({ x, y, z });
  let J = null, TV = null, TW = null, TR = null, TQ = null;
  const tmp = () => { if (J) return; J = S.J; TV = new J.Vec3(); TW = new J.Vec3(); TR = new J.RVec3(); TQ = new J.Quat(0, 0, 0, 1); };
  // ---------- 4x4 row-major matrices ----------
  const M16 = (a) => [a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1];
  function mul(A, B) { const o = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + A[r * 4 + 3] * B[12 + c]; return o; }
  const tr = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
  function rotAx(ax, a) { const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, 0, t * x * y + s * z, t * y * y + c, t * y * z - s * x, 0, t * x * z - s * y, t * y * z + s * x, t * z * z + c, 0, 0, 0, 0, 1]; }
  function fromPQ(p, q) { const { x, y, z, w } = q; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), p.x, 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), p.y, 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), p.z, 0, 0, 0, 1]; }
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  function toPQ(M) { // rigid part of an affine matrix (scale and mirroring stay in the shape)
    const X = nrm([M[0], M[4], M[8]]); let Y = [M[1], M[5], M[9]]; const d = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2]; Y = nrm([Y[0] - X[0] * d, Y[1] - X[1] * d, Y[2] - X[2] * d]); const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    const m00 = X[0], m01 = Y[0], m02 = Z[0], m10 = X[1], m11 = Y[1], m12 = Z[1], m20 = X[2], m21 = Y[2], m22 = Z[2], tr0 = m00 + m11 + m22; let q;
    if (tr0 > 0) { const s = Math.sqrt(tr0 + 1) * 2; q = { w: s / 4, x: (m21 - m12) / s, y: (m02 - m20) / s, z: (m10 - m01) / s }; } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = { w: (m21 - m12) / s, x: s / 4, y: (m01 + m10) / s, z: (m02 + m20) / s }; } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = { w: (m02 - m20) / s, x: (m01 + m10) / s, y: s / 4, z: (m12 + m21) / s }; } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = { w: (m10 - m01) / s, x: (m02 + m20) / s, y: (m12 + m21) / s, z: s / 4 }; }
    return { p: V(M[3], M[7], M[11]), q };
  }
  function rigidInv(p, q) { const R = fromPQ(V(0, 0, 0), q), o = [R[0], R[4], R[8], 0, R[1], R[5], R[9], 0, R[2], R[6], R[10], 0, 0, 0, 0, 1]; o[3] = -(o[0] * p.x + o[1] * p.y + o[2] * p.z); o[7] = -(o[4] * p.x + o[5] * p.y + o[6] * p.z); o[11] = -(o[8] * p.x + o[9] * p.y + o[10] * p.z); return o; }
  function inv4(M) { // affine inverse
    const a = M[0], b = M[1], c = M[2], d = M[4], e = M[5], f = M[6], g2 = M[8], h = M[9], i = M[10], A = e * i - f * h, B = -(d * i - f * g2), C = d * h - e * g2, det = a * A + b * B + c * C || 1e-9, k = 1 / det;
    const R = [A * k, -(b * i - c * h) * k, (b * f - c * e) * k, 0, B * k, (a * i - c * g2) * k, -(a * f - c * d) * k, 0, C * k, -(a * h - b * g2) * k, (a * e - b * d) * k, 0, 0, 0, 0, 1];
    R[3] = -(R[0] * M[3] + R[1] * M[7] + R[2] * M[11]); R[7] = -(R[4] * M[3] + R[5] * M[7] + R[6] * M[11]); R[11] = -(R[8] * M[3] + R[9] * M[7] + R[10] * M[11]); return R;
  }
  const pt = (M, l) => V(M[0] * l[0] + M[1] * l[1] + M[2] * l[2] + M[3], M[4] * l[0] + M[5] * l[1] + M[6] * l[2] + M[7], M[8] * l[0] + M[9] * l[1] + M[10] * l[2] + M[11]);
  const dir = (M, l) => nrm([M[0] * l[0] + M[1] * l[1] + M[2] * l[2], M[4] * l[0] + M[5] * l[1] + M[6] * l[2], M[8] * l[0] + M[9] * l[1] + M[10] * l[2]]);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const yawQ = (a) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });

  // ---------- a node tree from the level record: [parent, name, m12, [[mesh, mat]...], active] ----------
  class Prop {
    constructor(type, d, nodes) { this.type = type; this.d = d; this.nodes = nodes || d.nodes; this.L = this.nodes.map((n) => M16(n[2])); this.X = []; this.Y = []; this.R = []; this.A = []; this.hide = new Set(); this.alpha = 1; this.gone = false; this.bodies = []; }
    W(i) { if (this.A[i]) return this.A[i]; const n = this.nodes[i], L = this.Y[i] ? mul(this.Y[i], this.L[i]) : this.L[i]; let M = n[0] < 0 ? this.R[i] || L : mul(this.W(n[0]), L); if (this.X[i]) M = mul(M, this.X[i]); return M; } // Y: offset in the parent frame (localPosition), X: in the node frame
    kids(i) { const out = []; const walk = (k) => { for (let j = 0; j < this.nodes.length; j++) if (this.nodes[j][0] === k) { out.push(j); walk(j); } }; walk(i); return out; }
  }

  // one rigid body whose shape is the meshes of `ids`, in the frame of node `f`
  Sim.prototype._mBody = function (P, f, ids, o) {
    tmp(); o = o || {}; const F = P.W(f), fr = toPQ(F), inv = rigidInv(fr.p, fr.q), cs = new J.StaticCompoundShapeSettings(); let n = 0; TQ.Set(0, 0, 0, 1);
    for (const j of ids) for (const v of P.nodes[j][3]) { const m = mul(inv, P.W(j)).slice(0, 12), h = S.hull(v[0], m, o.dens || 1); TV.Set(h.c[0], h.c[1], h.c[2]); cs.AddShapeShape(TV, TQ, h.shape, j); n++; }
    if (o.box) { const b = new J.BoxShapeSettings(new J.Vec3(o.box[0], o.box[1], o.box[2]), 0.02); b.mDensity = o.dens || 1; const bs = b.Create().Get(); bs.AddRef(); TV.Set(o.boxC ? o.boxC[0] : 0, o.boxC ? o.boxC[1] : 0, o.boxC ? o.boxC[2] : 0); cs.AddShapeShape(TV, TQ, bs, 0); n++; J.destroy(b); }
    if (!n) { J.destroy(cs); return null; }
    const shape = cs.Create().Get(); shape.AddRef(); J.destroy(cs);
    const mot = o.dyn ? J.EMotionType_Dynamic : o.kin ? J.EMotionType_Kinematic : J.EMotionType_Static, layer = o.layer !== undefined ? o.layer : o.dyn || o.kin ? LY.BUILD : LY.STATIC;
    TR.Set(fr.p.x, fr.p.y, fr.p.z); TQ.Set(fr.q.x, fr.q.y, fr.q.z, fr.q.w); const bc = new J.BodyCreationSettings(shape, TR, TQ, mot, layer);
    bc.mFriction = o.f || 0.6; bc.mRestitution = 0.1; bc.mUserData = this.byIdx.length; if (o.mass) { bc.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bc.mMassPropertiesOverride.mMass = o.mass; } bc.mAngularDamping = 0.2;
    const jb = this.bi.CreateBody(bc); J.destroy(bc); jb.SetUserData(this.byIdx.length);
    const rec = { kind: "mech", prop: P, node: f, ids, idx: this.byIdx.length, jb, id: jb.GetID(), alive: true, shape, sh: [], kin: !o.dyn, dyn: !!o.dyn, born: this.t, p: { ...fr.p }, q: { ...fr.q }, pp: { ...fr.p }, pq: { ...fr.q }, v: V(0, 0, 0), w: V(0, 0, 0), mass: o.dyn ? 1 / jb.GetMotionProperties().GetInverseMass() : 1e6, role: o.role, ref: o.ref, off: mul(inv, F) };
    P.bodies.push(rec); this.byIdx.push(rec); this.bodies.push(rec); this.bi.AddBody(rec.id, o.dyn && o.asleep ? J.EActivation_DontActivate : mot === J.EMotionType_Static ? J.EActivation_DontActivate : J.EActivation_Activate); return rec;
  };
  // kinematic body follows its node; dynamic body drives its node
  Sim.prototype._mFollow = function (b) { if (!b.alive) return; const fr = toPQ(b.prop.W(b.node)); TR.Set(fr.p.x, fr.p.y, fr.p.z); TQ.Set(fr.q.x, fr.q.y, fr.q.z, fr.q.w); this.bi.MoveKinematic(b.id, TR, TQ, DT); };
  Sim.prototype._mDrive = function (b) { const P = b.prop, n = P.nodes[b.node], W = mul(fromPQ(b.p, b.q), b.off); if (n[0] < 0) P.R[b.node] = W; else if (n[0] === 0) P.R[0] = mul(W, inv4(P.L[b.node])); };
  // a prop fixed to a building piece (fan mount shard, oil node host) moves with that piece; when the piece is gone it falls as one body
  Sim.prototype._attach = function (P, pi) {
    const Pc = this.pieces[pi]; if (pi === undefined || pi < 0 || !Pc) return; const b = Pc.body, root = pt(P.W(0), [0, 0, 0]); let k = Pc.sh[0].k, bd = 1e9; for (const s of Pc.sh) { const d = dist(this.shardWorld(b, s.k), root); if (d < bd) { bd = d; k = s.k; } }
    P.host = { Pc, k, b, rel: mul(rigidInv(b.p, b.q), P.R[0] || P.L[0]) };
  };
  Sim.prototype._hostFollow = function (P) {
    const H = P.host; let b = H.b; if (!b.alive || !b.sh.includes(H.k)) { b = this.bodies.find((x) => x.alive && x.kind === "piece" && x.P === H.Pc && x.sh.includes(H.k)); if (!b) { this._mFall(P); return; } H.rel = mul(rigidInv(b.p, b.q), P.R[0] || P.L[0]); H.b = b; }
    if (!b.jb || !b.jb.IsActive()) return; if (b.loose) { this._mFall(P); return; } P.R[0] = mul(fromPQ(b.p, b.q), H.rel); for (const x of P.bodies) if (x.alive && x.kin && !x.static) this._mFollow(x);
  };
  Sim.prototype._mFall = function (P) {
    P.host = null; if (P.fell || P.gone) return; P.fell = true; if (P.onFall) P.onFall(); const W0 = P.W(0), ids = []; for (let i = 0; i < P.nodes.length; i++) if (P.nodes[i][3].length && !P.hide.has(i)) ids.push(i);
    for (const x of P.bodies) this._mKill(x); P.R[0] = W0; const r = ids.length ? this._mBody(P, 0, ids, { dyn: true, dens: 0.6, role: "debris" }) : P.boxSpec ? this._mBody(P, P.boxSpec[0], [], { dyn: true, dens: 0.6, box: P.boxSpec[1], role: "debris" }) : null; if (r) { r.fadeAt = this.t + 4; this.mx.debris.push(r); this.bi.ActivateBody(r.id); }
  };
  Sim.prototype._mKill = function (b) { if (b && b.alive) this._remove(b); };
  Sim.prototype._mAdd = function (P) { this.props.push(P); return P; };

  // ---------- build ----------
  Sim.prototype.mechBuild = function () {
    tmp(); const L = this.level, M = L.mech || {}; this.props = []; this.later = []; this.mx = { debris: [], gates: [], tnt: [], balloons: [], fans: [], ships: [], turrets: [], lifts: [], hostages: [], missiles: [], oil: [], walkers: [], flyers: [] }; this.failWhy = null;
    const cliff = /xuanya/i.test(L.bg || ""); this.cliff = cliff;
    if (cliff) { TR.Set(0, -40, 0); this.bi.SetPosition(this.byIdx[0].jb.GetID(), TR, J.EActivation_DontActivate); } // the rock stands over a drop: no floor at y 0
    // static scenery and cliff rocks (MeshCollider/BoxCollider on plain scene objects)
    for (const s of M.static || []) { const P = this._mAdd(new Prop("static", { s }, [[-1, s[0], s[1], s[2], 1]])); if (s[3]) this._mBody(P, 0, [0], { role: "static" }); }
    // enemy behaviours (TrainingDummyPatrol / FlyingPatrol / Parachute / Shield; _ignoreFallDamage)
    for (const e of this.enemies) { const d = e.e; e.nf = !!d.nf; e.tint = d.tint || "red"; e.gear = d.gear || [];
      if (d.patrol) { const P = d.patrol; e.patrol = { kind: P.kind, pts: P.pts.map((q) => V(q[0], q[1], q[2])), i: P.pts.length > 1 ? 1 : 0, dir: 1, wait: 0, speed: P.speed, acc: P.acc, hold: P.wait, lean: P.lean || 0 }; this.bi.ActivateBody(e.id); if (P.kind === "fly") { e.flying = true; this.bi.SetGravityFactor(e.id, 0); this.mx.flyers.push(e); } else this.mx.walkers.push(e); }
      if (d.chute) { e.chute = d.chute; e.chuteK = 0; e.ref = e.p.y; }
      if (d.shield) { e.shield = { left: d.shield.stages, th: d.shield.th, stages: d.shield.stages }; }
    }
    for (const d of M.gates || []) this._gate(d); for (const d of M.tnt || []) this._tnt(d); for (const d of M.balloons || []) this._balloon(d); for (const d of M.fans || []) this._fan(d);
    for (const d of M.airships || []) this._ship(d); for (const d of M.turrets || []) this._turret(d); for (const d of M.lifts || []) this._lift(d); for (const d of M.hostages || []) this._hostage(d);
    for (const d of M.missiles || []) this._missile(d); if (M.oil) this._oil(M.oil, M.oilNet || {});
  };

  // ---------- LevelGate: a shell on the switch (impulse >= 50) presses it in 0.18 s, then both doors slide 6.4 apart in 3.58 s ----------
  Sim.prototype._gate = function (d) {
    const P = this._mAdd(new Prop("gate", d)), G = { P, d, t: -1, doors: [] };
    const doorIds = new Set([d.l, d.r, ...P.kids(d.l), ...P.kids(d.r)]), btnIds = new Set([d.btn, ...P.kids(d.btn)]);
    for (let i = 0; i < P.nodes.length; i++) if (P.nodes[i][3].length && !doorIds.has(i) && !btnIds.has(i)) this._mBody(P, i, [i], { role: "frame" });
    for (const k of [d.l, d.r]) { const b = this._mBody(P, k, [k, ...P.kids(k)], { kin: true, role: "door" }); if (b) G.doors.push(b); }
    G.btn = this._mBody(P, d.btn, [d.btn, ...P.kids(d.btn)], { kin: true, role: "switch", ref: G }); this.mx.gates.push(G);
  };
  Sim.prototype._gateStep = function (G) {
    if (G.t < 0) return; G.t += DT; const d = G.d, P = G.P, b = ss(G.t / d.bt), o = ss((G.t - d.bt) / d.open) * d.travel;
    P.Y[d.btn] = tr(d.push[0] * b, d.push[1] * b, d.push[2] * b); P.Y[d.l] = tr(o, 0, 0); P.Y[d.r] = tr(-o, 0, 0); // Unity Vector3.left / right, X mirrored
    for (const k of G.doors) this._mFollow(k); this._mFollow(G.btn); if (G.t > d.bt + d.open + 0.1) G.t = -2;
  };

  // ---------- LevelTnt: a hit or a blast in reach sets it off; it explodes like a shell (range x1) and throws fragments at 10 m/s, 6 up, spin 9 ----------
  Sim.prototype._tnt = function (d) { const P = this._mAdd(new Prop("tnt", d)), T = { P, d, live: true }; T.body = this._mBody(P, 0, [0], { dyn: true, dens: 0.7, asleep: true, role: "tnt", ref: T }); this.mx.tnt.push(T); };
  Sim.prototype._boom = function (p, o) { // TNT, missile and oil blasts: same blast code as a shell
    const R = S.BLAST * (o.range || 1); this.beginAttack(); this.events.push({ t: "boom", p: { ...p }, small: o.small }); const vic = this._blastSet(p, R);
    for (const b of this.bodies) { if (!b.alive || (b.kind !== "piece" && b.kind !== "enemy" && b.kind !== "corpse" && !(b.kind === "mech" && b.dyn))) continue; const dd = dist(b.p, p); if (dd > R + 2) continue; const f = Math.max(o.edge || 0.35, 1 - dd / (R + 2)), n = dd || 1, k = (o.speed || 10) * f / Math.max(1, Math.sqrt(b.mass || 1) * 0.5); this.bi.ActivateBody(b.id); TV.Set((b.p.x - p.x) / n * k, (b.p.y - p.y) / n * k + (o.up || 6) * f, (b.p.z - p.z) / n * k); if (o.spin && b.kind === "piece") TW.Set((this.rnd() - 0.5) * o.spin, (this.rnd() - 0.5) * o.spin, (this.rnd() - 0.5) * o.spin); else TW.Set(0, 0, 0); this.bi.AddLinearAndAngularVelocity(b.id, TV, TW); }
    this.blast(p, R, o.dmg || S.BLAST_DMG, null, vic, false);
  };
  Sim.prototype._tntGo = function (T) { if (!T.live) return; T.live = false; const p = T.body && T.body.alive ? { ...T.body.p } : pt(T.P.W(0), [0, 0, 0]); this._mKill(T.body); T.P.gone = true; this.later.push([this.t + 0.06, () => this._boom(p, { range: T.d.range, speed: T.d.speed, up: T.d.up, spin: T.d.spin, edge: T.d.edge })]); };

  // ---------- LevelBalloon: holds its cargo up by ropes; a hit pops it, losing the cargo makes it rise away (1.5 m/s, acc 1) ----------
  Sim.prototype._balloon = function (d) {
    const P = this._mAdd(new Prop("balloon", d)), B = { P, d, t: this.rnd() * 3, live: true, rise: 0, vy: 0, y0: P.L[0][7] }; P.R[0] = P.L[0].slice();
    B.body = this._mBody(P, d.body, [d.body], { kin: true, role: "balloon", ref: B }); B.ropes = (d.ropes || []).map((i) => this.ropes[i]).filter(Boolean); for (const r of B.ropes) { r.balloon = B; r.a.w0 = { ...r.a.w }; } this.mx.balloons.push(B);
  };
  Sim.prototype._pop = function (B) { if (!B.live) return; B.live = false; this._mKill(B.body); B.P.hide.add(B.d.body); this.events.push({ t: "pop", p: pt(B.P.W(B.d.body), [0, 0, 0]) }); for (const r of B.ropes) if (r.alive) this._loosen(r, "a"); };
  Sim.prototype._balloonStep = function (B) {
    B.t += DT; const d = B.d, bob = Math.sin(B.t / d.period * Math.PI * 2) * d.bob; if (B.live && B.ropes.length && B.ropes.every((r) => !r.alive && r.loose === "b")) B.free = true;
    if (B.free) { B.vy = Math.min(d.rise, B.vy + d.racc * DT); B.rise += B.vy * DT; if (B.rise > 30) { B.P.gone = true; this._mKill(B.body); } }
    const R = B.P.R[0]; R[7] = B.y0 + bob + B.rise; for (const r of B.ropes) r.a.w = V(r.a.w0.x, r.a.w0.y + bob + B.rise, r.a.w0.z); if (B.body && B.body.alive) this._mFollow(B.body);
  };

  // ---------- LevelFan: rotor spins on its hinge (motor 60, force 2000); a blade that is hit breaks off (0.35 kg, kick 2) ----------
  Sim.prototype._fan = function (d) {
    const P = this._mAdd(new Prop("fan", d)), F = { P, d, a: 0, on: d.rotor >= 0, blades: [] }; d.blades = d.blades.filter((i) => i >= 0); P.R[0] = P.L[0].slice(); const host = d.mount >= 0 && this.pieces[d.mount], kin = !!host;
    const rot = d.rotor >= 0 ? new Set([d.rotor, ...P.kids(d.rotor)]) : new Set(), hub = [...rot].filter((i) => P.nodes[i][3].length && !d.blades.includes(i)), house = []; for (let i = 0; i < P.nodes.length; i++) if (P.nodes[i][3].length && !rot.has(i) && !d.blades.includes(i)) house.push(i);
    const layer = kin ? LY.MECH : undefined; for (const i of house) this._mBody(P, i, [i], { kin, layer, role: "fanPost" }); if (hub.length) F.hub = this._mBody(P, d.rotor, hub, { kin: true, layer, role: "fanHub" });
    for (const k of d.blades) { const b = this._mBody(P, k, [k], { kin: true, layer, role: "blade", ref: F }); if (b) F.blades.push(b); } if (host) this._attach(P, d.mount); P.onFall = () => { F.on = false; }; this.mx.fans.push(F);
  };
  Sim.prototype._fanStep = function (F) { if (!F.on) return; F.a += F.d.speed * Math.PI / 180 * DT * 6; F.P.X[F.d.rotor] = rotAx(F.d.axis, F.a); for (const b of F.blades) this._mFollow(b); if (F.hub) this._mFollow(F.hub); }; // _speed is the hinge motor target (deg/s x 6: rpm, inferred)
  Sim.prototype._blade = function (F, b) { if (!b.alive) return; const P = F.P, k = b.node, W = P.W(k); this._mKill(b); F.blades = F.blades.filter((x) => x !== b); P.hide.add(k); const sub = new Prop("debris", null, [[-1, P.nodes[k][1], W.slice(0, 12), P.nodes[k][3], 1]]); this._mAdd(sub); const r = this._mBody(sub, 0, [0], { dyn: true, mass: F.d.fmass, role: "debris" }); if (r) { TV.Set((this.rnd() - 0.5) * F.d.kick * 2, F.d.kick, (this.rnd() - 0.5) * F.d.kick); this.bi.SetLinearVelocity(r.id, TV); r.fadeAt = this.t + 3; this.mx.debris.push(r); } if (!F.blades.length) F.on = false; };

  // ---------- LevelAirship: flies its landing route at route height, drops one crew member by parachute onto every free landing point; 3 hits bring it down ----------
  Sim.prototype._ship = function (d) {
    const P = this._mAdd(new Prop("airship", d)), A = { P, d, t: 0, hits: 0, leg: 0, legT: 0, crash: null, crew: [], occ: d.pts.map(() => null) }; P.R[0] = P.L[0].slice();
    const top = Math.max(...d.pts.map((q) => q[1])); A.y = top + d.h * 0.45; A.start = toPQ(P.L[0]); A.pos = { ...A.start.p }; A.yaw = Math.atan2(P.L[0][2], P.L[0][0]); // inferred: cruise a little above the roofs, inside the view
    A.body = this._mBody(P, 0, [0, ...P.kids(0)].filter((i) => !d.props.includes(i)), { kin: true, role: "ship", ref: A });
    for (const i of d.crewE || []) { const e = this.enemies[i]; if (!e) continue; e.aboard = A; this.bi.SetGravityFactor(e.id, 0); this.bi.SetObjectLayer(e.id, LY.CORPSE); if (A.body) this.noPair.add(Math.min(e.idx, A.body.idx) * 65536 + Math.max(e.idx, A.body.idx)); A.crew.push(e); }
    const per = d.loop / Math.max(1, d.pts.length); A.per = per; this.mx.ships.push(A);
  };
  Sim.prototype._shipStep = function (A) {
    const d = A.d, P = A.P; A.t += DT; for (const k of d.props) P.X[k] = rotAx([0, 0, 1], A.t * d.pspeed * Math.PI / 180);
    if (A.crash) { const c = A.crash; c.v += 9 * DT; A.pos.y -= c.v * DT; c.r += DT * 0.9; if (A.pos.y < 0.5 || A.pos.y < -20) { if (!c.done) { c.done = true; this._boom(V(A.pos.x, Math.max(0.5, A.pos.y), A.pos.z), { range: 1.4 }); P.gone = true; this._mKill(A.body); } } }
    else if (A.t < d.entry) { const k = ss(A.t / d.entry), q = d.pts[0]; A.pos = V(A.start.p.x + (q[0] - A.start.p.x) * k, A.start.p.y + (A.y - A.start.p.y) * k, A.start.p.z + (q[2] - A.start.p.z) * k); }
    else { const n = d.pts.length, a = d.pts[A.leg % n], b = d.pts[(A.leg + 1) % n]; A.legT += DT / A.per; const k = ss(A.legT); A.pos = V(a[0] + (b[0] - a[0]) * k, A.y, a[2] + (b[2] - a[2]) * k); const want = Math.atan2(b[2] - a[2], b[0] - a[0]); let dy = want - A.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; A.yaw += dy * Math.min(1, DT * 2.5);
      if (A.legT >= 1) { A.legT = 0; A.leg++; } if (A.legT > 0.45 && A.legT - DT / A.per <= 0.45) this._shipDrop(A, (A.leg + 1) % n); }
    const c = Math.cos(A.yaw), s = Math.sin(A.yaw), cr = A.crash ? A.crash.r : 0, sway = A.hits ? Math.sin(A.t * 3) * 0.04 * A.hits : 0; let R = [c, 0, -s, A.pos.x, 0, 1, 0, A.pos.y, s, 0, c, A.pos.z, 0, 0, 0, 1]; if (cr || sway) R = mul(R, rotAx([1, 0, 0], cr * 0.6 + sway)); const k0 = Math.hypot(P.L[0][0], P.L[0][4], P.L[0][8]); P.R[0] = mul(R, [k0, 0, 0, 0, 0, k0, 0, 0, 0, 0, k0, 0, 0, 0, 0, 1]);
    if (A.body && A.body.alive) this._mFollow(A.body);
    for (const e of A.crew) if (!e.dead && e.aboard === A) { const p = pt(P.W(0), [d.cabin[0] + (A.crew.indexOf(e) - 0.5) * 0.9, d.cabin[1], d.cabin[2]]); TR.Set(p.x, p.y, p.z); this.bi.SetPosition(e.id, TR, J.EActivation_Activate); TV.Set(0, 0, 0); this.bi.SetLinearVelocity(e.id, TV); e.p = p; e.pp = p; }
  };
  Sim.prototype._shipDrop = function (A, i) { // VisitPoint: a free landing point gets the next waiting crew member
    if (A.crash) return; const o = A.occ[i]; if (o && !o.dead) return; const e = A.crew.find((x) => x.aboard === A && !x.dead); if (!e) return; e.aboard = null; A.occ[i] = e; const ex = pt(A.P.W(0), A.d.exit); TR.Set(ex.x, ex.y, ex.z); this.bi.SetPosition(e.id, TR, J.EActivation_Activate); this.bi.SetObjectLayer(e.id, LY.ENEMY); this.bi.SetGravityFactor(e.id, 1); const q = A.d.pts[i]; e.land = V(q[0], q[1], q[2]); e.ref = ex.y + 1; this.events.push({ t: "drop", e });
  };
  Sim.prototype._shipHit = function (A) { if (A.crash || A.hits >= 3) return; A.hits++; this.events.push({ t: "shipHit", p: { ...A.pos }, n: A.hits }); if (A.hits === 3) { A.crash = { v: 0, r: 0 }; for (const e of A.crew) if (e.aboard === A && !e.dead) { e.aboard = null; this.bi.SetObjectLayer(e.id, LY.ENEMY); this.bi.SetGravityFactor(e.id, 1); this.attacked = true; this.kill(e, "blast", V(0, 2, 0)); } } };

  // ---------- LevelAntiAirTurret: every 10 s it is awake for 7 s (after 5 s at start); a shell entering its 6 m range sphere is shot down ----------
  Sim.prototype._turret = function (d) {
    const P = this._mAdd(new Prop("turret", d)), T = { P, d, live: true, yaw: 0, fire: 0 }; P.X[d.pivot] = tr(0, 0, 0); if (d.vis !== undefined) P.hide.add(d.vis);
    T.at = d.rangeAt ? V(d.rangeAt[0], d.rangeAt[1], d.rangeAt[2]) : pt(P.W(0), [0, 0, 0]); T.body = this._mBody(P, 0, d.parts, { kin: true, role: "turret", ref: T }); this.mx.turrets.push(T);
  };
  Sim.prototype._turretOn = function (T) { const d = T.d, t = this.t - d.delay; if (t < 0) return false; return t % d.cycle < d.active; };
  Sim.prototype._turretStep = function (T) {
    if (!T.live) return; const d = T.d, on = this._turretOn(T); T.on = on; T.fire = Math.max(0, T.fire - DT); let tgt = null;
    if (on) for (const s of this.shells) if (s.alive && !s.hit && dist(s.p, T.at) < d.range) { tgt = s; break; }
    const W0 = T.P.W(0), base = pt(W0, [0, 0, 0]), want = tgt ? Math.atan2(-(tgt.p.x - base.x), tgt.p.z - base.z) : on ? Math.sin(this.t * d.scan * Math.PI / 180 * 0.05) * 0.9 : T.yaw; let dy = want - T.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; const mx = d.aim * Math.PI / 180 * DT; T.yaw += Math.max(-mx, Math.min(mx, dy));
    T.P.X[d.pivot] = rotAx([0, 1, 0], T.yaw); if (T.body && T.body.alive) this._mFollow(T.body);
    if (tgt) { T.fire = d.shot * 4; const m = pt(T.P.W(d.muzzle), [0, 0, 0]); this.events.push({ t: "flak", from: m, to: { ...tgt.p } }); tgt.hit = true; tgt.hitAt = this.t; this.events.push({ t: "boom", p: { ...tgt.p }, small: 1 }); this._remove(tgt); }
  };
  Sim.prototype._turretBreak = function (T) { if (!T.live) return; T.live = false; this._mKill(T.body); const p = pt(T.P.W(0), [0, 1, 0]); T.P.gone = true; this._boom(p, { range: 0.8, small: 1, speed: 4, up: 3 }); };

  // ---------- LevelLift: a hit on its button (impulse >= 50) sends the platform to the other stop at 2.5 m/s; riders keep their fall height ----------
  Sim.prototype._lift = function (d) {
    const P = this._mAdd(new Prop("lift", d)), Lf = { P, d, at: d.top ? 1 : 0, go: -1, btnT: -1, y: 0 };
    const plat = [d.plat, ...P.kids(d.plat)], btn = [d.btn, ...P.kids(d.btn)], rest = []; for (let i = 0; i < P.nodes.length; i++) if (P.nodes[i][3].length && !plat.includes(i) && !btn.includes(i)) rest.push(i);
    const y0 = P.L[d.plat][7]; Lf.lo = P.L[d.lo][7] - y0; Lf.hi = P.L[d.hi][7] - y0; const Wp = P.nodes[d.plat][0] >= 0 ? P.W(P.nodes[d.plat][0]) : [1, 0, 0, 0, 0, 1]; Lf.k = Math.hypot(Wp[1], Wp[5], Wp[9]) || 1; Lf.y = d.top ? Lf.hi : Lf.lo; P.Y[d.plat] = tr(0, Lf.y, 0);
    for (const i of rest) this._mBody(P, i, [i], { role: "liftFrame" }); Lf.body = this._mBody(P, d.plat, plat, { kin: true, role: "lift", ref: Lf }); Lf.btn = this._mBody(P, d.btn, btn, { kin: true, role: "liftBtn", ref: Lf }); this.mx.lifts.push(Lf);
  };
  Sim.prototype._liftStep = function (Lf) {
    const d = Lf.d, P = Lf.P; if (Lf.btnT >= 0) { Lf.btnT += DT; const b = ss(Lf.btnT / d.bt) * (Lf.btnT < d.bt * 3 ? 1 : Math.max(0, 1 - (Lf.btnT - d.bt * 3) / d.bt)); P.Y[d.btn] = tr(0, 0, 0.3 * b); if (Lf.btnT > d.bt * 4) Lf.btnT = -1; this._mFollow(Lf.btn); }
    if (Lf.go < 0) return; const to = Lf.go ? Lf.hi : Lf.lo, step = d.speed / Lf.k * DT, y0 = Lf.y; Lf.y = Math.abs(to - Lf.y) <= step ? to : Lf.y + Math.sign(to - Lf.y) * step; P.Y[d.plat] = tr(0, Lf.y, 0); this._mFollow(Lf.body);
    const dy = (Lf.y - y0) * Lf.k; for (const e of this.enemies) if (!e.dead && e.support === Lf.body) e.carried += dy; if (Lf.y === to) { Lf.at = Lf.go; Lf.go = -1; }
  };
  Sim.prototype._liftPress = function (Lf) { if (Lf.go >= 0 || Lf.btnT >= 0) return; Lf.btnT = 0; Lf.go = Lf.at ? 0 : 1; this.events.push({ t: "switch", p: { ...Lf.btn.p } }); };

  // ---------- LevelHostage + HostageProtectionObjective: a dead hostage fails the level ----------
  // hp 60; a shell that touches it kills it; blasts hurt; a building piece (>= 0.25 kg) hitting it at >= 1.5 m/s deals 3 x speed;
  // a fall of >= 3 m landing at >= 8 m/s, or a drop of 20 m below its start, kills it; 80 N of crushing for 1.5 s kills it.
  Sim.prototype._hostage = function (d) {
    const P = this._mAdd(new Prop("hostage", d)); for (let i = 0; i < P.nodes.length; i++) P.hide.add(i); const s = d.s, half = V(d.bs[0] * s / 2, d.bs[1] * s / 2, d.bs[2] * s / 2);
    const bs = new J.BoxShapeSettings(new J.Vec3(half.x, half.y, half.z), 0.03), sh = S.offsetShape(V(d.bc[0] * s, d.bc[1] * s, d.bc[2] * s), bs);
    const rec = { kind: "hostage", d, P, hp: d.hp, maxHp: d.hp, half, height: d.bs[1] * s, sh: [], dead: false, peak: d.p[1], start: d.p[1], crushT: 0, touched: new Map(), hurtAt: -9 };
    tmp(); TR.Set(d.p[0], d.p[1], d.p[2]); TQ.Set(d.q[0], d.q[1], d.q[2], d.q[3]); const bc = new J.BodyCreationSettings(sh, TR, TQ, J.EMotionType_Dynamic, LY.ENEMY); bc.mFriction = 0.6; bc.mUserData = this.byIdx.length; bc.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bc.mMassPropertiesOverride.mMass = 5; bc.mAllowedDOFs = J.EAllowedDOFs_TranslationX | J.EAllowedDOFs_TranslationY | J.EAllowedDOFs_TranslationZ;
    const jb = this.bi.CreateBody(bc); J.destroy(bc); jb.SetUserData(this.byIdx.length); Object.assign(rec, { idx: this.byIdx.length, jb, id: jb.GetID(), alive: true, p: V(d.p[0], d.p[1], d.p[2]), q: { x: d.q[0], y: d.q[1], z: d.q[2], w: d.q[3] }, born: this.t, v: V(0, 0, 0), w: V(0, 0, 0), mass: 5 }); rec.pp = { ...rec.p }; rec.pq = { ...rec.q };
    this.byIdx.push(rec); this.bodies.push(rec); this.bi.AddBody(rec.id, J.EActivation_DontActivate); this.mx.hostages.push(rec);
  };
  Sim.prototype.hostHurt = function (h, dmg, why) { if (h.dead || !this.attacked || !this.enemyDamage || dmg <= 0) return; h.hp -= dmg; h.hurtAt = this.t; this.events.push({ t: "hostHurt", h, d: dmg }); if (h.hp <= 0.001) this._hostDie(h, why); };
  Sim.prototype._hostDie = function (h, why) { if (h.dead) return; h.dead = true; h.hp = 0; h.why = why; h.diedAt = this.t; this.events.push({ t: "hostDeath", h, why }); this.fail("hostage"); };
  Sim.prototype._hostStep = function (h) {
    if (h.dead || !this.attacked) return; const y = h.p.y; h.peak = Math.max(h.peak, y); const d = h.d, vy = h.v.y;
    if (h.landed && Math.abs(vy) < 0.3) { if (h.peak - y >= d.fall && h.lastVy <= -d.land) { this._hostDie(h, "fall"); return; } h.peak = y; } h.landed = false; h.lastVy = vy;
    if (h.start - y > d.maxFall) this._hostDie(h, "fall");
    if (h.crush > d.crush) { h.crushT += DT; if (h.crushT >= d.crushT) this._hostDie(h, "crush"); } else h.crushT = 0; h.crush = 0;
  };

  // ---------- LevelTimedMissile: counts down 20 s once play starts, then flies a 3 s spiral into the cannon: level failed ----------
  Sim.prototype._missile = function (d) {
    const P = this._mAdd(new Prop("missile", d)), Mi = { P, d, left: d.count, fly: -1, live: true }; P.R[0] = P.L[0].slice(); Mi.body = this._mBody(P, d.body, [d.body], { kin: true, role: "missile", ref: Mi }); this._mBody(P, d.base, [d.base, ...P.kids(d.base)], { role: "missileBase" }); Mi.p0 = pt(P.W(d.body), [0, 0, 0]); const Wb = P.W(d.body); Mi.sc = Math.hypot(Wb[0], Wb[4], Wb[8]); this.mx.missiles.push(Mi);
  };
  Sim.prototype._missileStep = function (Mi) {
    if (!Mi.live) return; const d = Mi.d; if (Mi.fly < 0) { Mi.left = Math.max(0, Mi.left - DT); if (Mi.left <= 0) { Mi.fly = 0; Mi.from = pt(Mi.P.W(d.body), [0, 0, 0]); this.events.push({ t: "launch", p: Mi.from }); } return; }
    Mi.fly += DT; const k = Math.min(1, Mi.fly / d.flight), C = S.CANNON.pos, a = Mi.from, e = 1 - Math.pow(1 - k, 2), sp = d.spiral * Math.sin(k * Math.PI) * (1 - k * 0.3), an = k * d.turns * Math.PI * 2;
    const p = V(a.x + (C.x - a.x) * e + Math.cos(an) * sp, a.y + (C.y - a.y) * e + Math.sin(k * Math.PI) * 6 + Math.sin(an) * sp, a.z + (C.z - a.z) * e), prev = Mi.pos || a, dv = V(p.x - prev.x, p.y - prev.y, p.z - prev.z), n = Math.hypot(dv.x, dv.y, dv.z) || 1; Mi.pos = p; Mi.dir = V(dv.x / n, dv.y / n, dv.z / n);
    const yaw = Math.atan2(Mi.dir.x, Mi.dir.z), pit = -Math.asin(Math.max(-1, Math.min(1, Mi.dir.y))); const R = mul(mul(tr(p.x, p.y, p.z), rotAx([0, 1, 0], yaw)), rotAx([1, 0, 0], pit - Math.PI / 2)); const sc = Mi.sc; Mi.P.A[d.body] = mul(R, [sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, 1]);
    if (Mi.body && Mi.body.alive) this._mFollow(Mi.body);
    if (this.tick % 2 === 0) for (const v of this._blastSet(p, d.ram)) { const b = v.b; if (b.rammed === Mi) continue; b.rammed = Mi; this.bi.ActivateBody(b.id); TV.Set(Mi.dir.x * d.ramV * 0.5, Mi.dir.y * d.ramV * 0.5 + 1, Mi.dir.z * d.ramV * 0.5); this.bi.AddLinearVelocity(b.id, TV); this.damageBody(b, 8, v.k, p, false); } // RamBuildings: pieces within _ramRadius are shoved once at about half _ramSpeed (inferred)
    if (k >= 1) { Mi.live = false; this._mKill(Mi.body); Mi.P.gone = true; this.events.push({ t: "boom", p: { ...C } }); this.events.push({ t: "cannonHit" }); this.fail("missile_hit_cannon"); }
  };
  Sim.prototype._missileGo = function (Mi) { if (!Mi.live) return; Mi.live = false; const p = Mi.body && Mi.body.alive ? { ...Mi.body.p } : Mi.pos || Mi.p0; this._mKill(Mi.body); Mi.P.hide.add(Mi.d.body); this._boom(p, { range: 1, speed: 10, up: 6, spin: 9 }); };

  // ---------- LevelOilNode / OilPipeNetwork: a hit tank or pipe catches fire, fire runs 0.3 s per joint; each node bursts 1.5 s after
  // catching (radius 1.6, 25 damage, 8 % fracture) and burns 4 s, hurting enemies within 6 m at 45/s ----------
  Sim.prototype._oil = function (list, net) {
    const nodes = list.map((d) => { const P = this._mAdd(new Prop(d.tank ? "tank" : "pipe", d)), W = P.W(0); const N = { P, d, ports: d.ports.map((q) => pt(W, q)), c: pt(W, d.fire), fireAt: -1, burstAt: -1, burnEnd: -1, live: true, nb: [] };
      const ids = [0, ...P.kids(0)].filter((i) => P.nodes[i][3].length); const kin = d.host >= 0 && !!this.pieces[d.host]; P.R[0] = P.L[0].slice(); N.body = ids.length ? this._mBody(P, 0, ids, { kin, layer: kin ? LY.MECH : undefined, role: "oil", ref: N }) : null;
      if (!d.tank) { // pipe meshes are not in the rip: a plain pipe from the centre to each port (authored stand-in)
        const r = 0.22 * Math.hypot(W[0], W[4], W[8]); N.pipe = N.ports.map((q) => [N.c, q, r]); const L = N.ports.length === 2 ? [N.ports[0], N.ports[1]] : null; if (!N.body) { const a = L ? L[0] : N.c, b = L ? L[1] : N.ports[0], len = dist(a, b) / 2 + r, m = V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); N.body = this._oilBox(P, m, len, r, N, kin); } }
      if (kin) this._attach(P, d.host);
      return N; });
    const tol = net._pipeConnectionTolerance || 1; for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { let c = false; for (const a of nodes[i].ports) for (const b of nodes[j].ports) if (dist(a, b) <= tol) c = true; if (c) { nodes[i].nb.push(nodes[j]); nodes[j].nb.push(nodes[i]); } }
    this.mx.oil = nodes; this.oilNet = { per: net._secondsPerConnection || 0.3, burst: net._burstDelay || 1.5, burn: net._burnSeconds || 4, fireR: net._fireRadius || 6, dps: net._fireDamagePerSecond || 45, R: net._blastRadius || 1.6, dmg: net._blastDamage || 25, imp: net._blastImpulse || 2.5, pct: net._fracturePercent || 8 };
  };
  Sim.prototype._oilBox = function (P, m, len, r, N, kin) { // box collider along a 2-port pipe
    const a = N.ports[0], b = N.ports[1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1, ax = [dx / l, dy / l, dz / l]; const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], X = nrm([up[1] * ax[2] - up[2] * ax[1], up[2] * ax[0] - up[0] * ax[2], up[0] * ax[1] - up[1] * ax[0]]), Z = [X[1] * ax[2] - X[2] * ax[1], X[2] * ax[0] - X[0] * ax[2], X[0] * ax[1] - X[1] * ax[0]];
    const Wr = P.W(0), Bm = [X[0], ax[0], Z[0], m.x, X[1], ax[1], Z[1], m.y, X[2], ax[2], Z[2], m.z, 0, 0, 0, 1]; const fr = toPQ(Wr), rel = mul(rigidInv(fr.p, fr.q), Bm), sc = Math.hypot(Wr[0], Wr[4], Wr[8]) || 1; // box frame as a child of the node root
    P.nodes.push([0, "pipeBox", mul([1 / sc, 0, 0, 0, 0, 1 / sc, 0, 0, 0, 0, 1 / sc, 0, 0, 0, 0, 1], rel).slice(0, 12), [], 1]); P.L.push(M16(P.nodes[P.nodes.length - 1][2])); P.boxSpec = [P.nodes.length - 1, [r, len, r]]; return this._mBody(P, P.nodes.length - 1, [], { box: [r, len, r], kin, layer: kin ? LY.MECH : undefined, role: "oil", ref: N });
  };
  Sim.prototype._ignite = function (N, at) { if (!N.live || N.fireAt >= 0) return; N.fireAt = at; N.burstAt = at + this.oilNet.burst; N.burnEnd = N.burstAt + this.oilNet.burn; this.events.push({ t: "ignite", p: { ...N.c }, at }); for (const m of N.nb) this._ignite(m, at + this.oilNet.per); };
  Sim.prototype._oilStep = function () {
    const O = this.oilNet; if (!O) return; for (const N of this.mx.oil) { if (N.fireAt < 0 || this.t < N.fireAt) continue; N.burning = this.t < N.burnEnd;
      if (N.live && this.t >= N.burstAt) { N.live = false; this._mKill(N.body); N.P.hide.add(0); N.P.burnt = true; this.events.push({ t: "boom", p: { ...N.c }, small: !N.d.tank }); const vic = this._blastSet(N.c, O.R); for (const v of vic) this.damageBody(v.b, O.pct, v.k, N.c, false); for (const e of this.enemies) if (!e.dead && dist(e.p, N.c) < O.R + 0.6) this.hurt(e, O.dmg, "blast", V(e.p.x - N.c.x, 2, e.p.z - N.c.z)); for (const h of this.mx.hostages) if (!h.dead && dist(h.p, N.c) < O.R + 0.6) this.hostHurt(h, O.dmg, "blast"); for (const b of this.bodies) if (b.alive && b.kind === "piece" && dist(b.p, N.c) < O.R + 1) { const n = dist(b.p, N.c) || 1; this.bi.ActivateBody(b.id); TV.Set((b.p.x - N.c.x) / n * O.imp, (b.p.y - N.c.y) / n * O.imp + 1, (b.p.z - N.c.z) / n * O.imp); this.bi.AddLinearVelocity(b.id, TV); } }
      if (N.burning && this.t >= N.burstAt && this.tick % 5 === 0) { for (const e of this.enemies) if (!e.dead && dist(e.p, N.c) < O.fireR * 0.5) this.hurt(e, O.dps * DT * 5, "blast"); for (const h of this.mx.hostages) if (!h.dead && dist(h.p, N.c) < O.fireR * 0.5) this.hostHurt(h, O.dps * DT * 5, "fire"); } } // inferred: _fireRadius read as diameter
  };

  // ---------- enemies: patrols, jetpacks, parachutes, shields ----------
  Sim.prototype._walk = function (e) { // TrainingDummyPatrol: 1.3 m/s between its points, 0.35 s pause, back and forth
    const P = e.patrol; if (e.dead) return; const sup = e.support || e.onGround === this.tick; if (!sup || e.v.y < -1.5 || (this.t - (e.lastHurt || -9)) < 0.6) return; if (P.wait > 0) { P.wait -= DT; this._vel(e, 0, 0, P.acc); return; }
    const q = P.pts[P.i], dx = q.x - e.p.x, dz = q.z - e.p.z, d = Math.hypot(dx, dz); if (d < 0.08) { P.wait = P.hold; if (P.i + P.dir >= P.pts.length || P.i + P.dir < 0) P.dir = -P.dir; P.i += P.dir; return; }
    const sp = Math.min(P.speed, d / DT); this._vel(e, dx / d * sp, dz / d * sp, P.acc); this._face(e, Math.atan2(dx, dz));
  };
  Sim.prototype._fly = function (e) { // TrainingDummyFlyingPatrol: 1.6 m/s through its points in the air
    const P = e.patrol; if (e.dead || !e.flying) return; if (P.wait > 0) { P.wait -= DT; this._vel3(e, V(0, 0, 0), P.acc); return; } const q = P.pts[P.i], dv = V(q.x - e.p.x, q.y - e.p.y, q.z - e.p.z), d = Math.hypot(dv.x, dv.y, dv.z);
    if (d < 0.12) { P.wait = P.hold; if (P.i + P.dir >= P.pts.length || P.i + P.dir < 0) P.dir = -P.dir; P.i += P.dir; return; } const sp = Math.min(P.speed, d / DT); this._vel3(e, V(dv.x / d * sp, dv.y / d * sp, dv.z / d * sp), P.acc); if (Math.hypot(dv.x, dv.z) > 0.05) this._face(e, Math.atan2(dv.x, dv.z));
  };
  Sim.prototype._vel = function (e, vx, vz, acc) { const v = e.v, mx = acc * DT, ax = Math.max(-mx, Math.min(mx, vx - v.x)), az = Math.max(-mx, Math.min(mx, vz - v.z)); TV.Set(v.x + ax, v.y, v.z + az); this.bi.SetLinearVelocity(e.id, TV); e.v = V(v.x + ax, v.y, v.z + az); };
  Sim.prototype._vel3 = function (e, t, acc) { const v = e.v, mx = acc * DT, c = (a, b) => a + Math.max(-mx, Math.min(mx, b - a)); const n = V(c(v.x, t.x), c(v.y, t.y), c(v.z, t.z)); TV.Set(n.x, n.y, n.z); this.bi.SetLinearVelocity(e.id, TV); e.v = n; };
  Sim.prototype._face = function (e, a) { const q = yawQ(a + Math.PI), cur = e.q, dot = cur.x * q.x + cur.y * q.y + cur.z * q.z + cur.w * q.w; if (Math.abs(dot) > 0.9995) return; const k = Math.min(1, DT * 10), s = dot < 0 ? -1 : 1, n = { x: cur.x + (q.x * s - cur.x) * k, y: cur.y + (q.y * s - cur.y) * k, z: cur.z + (q.z * s - cur.z) * k, w: cur.w + (q.w * s - cur.w) * k }, l = Math.hypot(n.x, n.y, n.z, n.w); TQ.Set(n.x / l, n.y / l, n.z / l, n.w / l); this.bi.SetRotation(e.id, TQ, J.EActivation_Activate); };
  Sim.prototype._chuteStep = function (e) { // TrainingDummyParachute: opens after a 0.4 m drop, caps the fall at 2.2 m/s
    const c = e.chute; if (e.dead) { e.chuteK = Math.max(0, e.chuteK - DT / c.close); return; } if (e.aboard) return; const sup = e.support || e.onGround === this.tick;
    if (sup && Math.abs(e.v.y) < c.land + 0.5) { e.ref = e.p.y; if (e.chuteOn) { e.chuteOn = false; this.events.push({ t: "landed", e }); } e.chuteK = Math.max(0, e.chuteK - DT / c.close); return; }
    if (!e.chuteOn && e.ref - e.p.y >= c.drop && e.v.y < 0) { e.chuteOn = true; this.events.push({ t: "chute", e }); }
    if (e.chuteOn) { e.chuteK = Math.min(1, e.chuteK + DT / c.open); if (e.v.y < -c.vmax) { const nv = Math.max(e.v.y, -c.vmax) * e.chuteK + e.v.y * (1 - e.chuteK); TV.Set(e.v.x * 0.96, nv, e.v.z * 0.96); this.bi.SetLinearVelocity(e.id, TV); e.v = V(e.v.x * 0.96, nv, e.v.z * 0.96); }
      if (e.land) { const dx = e.land.x - e.p.x, dz = e.land.z - e.p.z, dd = Math.hypot(dx, dz); if (dd > 0.1) this._vel(e, dx / dd * Math.min(1.5, dd), dz / dd * Math.min(1.5, dd), 3); } }
  };
  // TrainingDummyShield.TryBlockProjectile: while a stage is left, a direct hit or a blast of >= 10 breaks one stage and does nothing else
  Sim.prototype.shieldBlock = function (e, dmg, direct) { const s = e.shield; if (!s || s.left <= 0) return false; if (!direct && dmg < s.th) return false; s.left--; e.lastHurt = this.t; this.events.push({ t: "shield", e, left: s.left, p: V(e.p.x, e.p.y + e.height * 0.5, e.p.z) }); return true; };

  // ---------- hooks ----------
  Sim.prototype.fail = function (why) { if (this.failWhy || this.kills >= this.total) return; this.failWhy = why; this.events.push({ t: "fail", why }); };
  Sim.prototype.mechPre = function () {
    const X = this.mx; for (const e of X.walkers) this._walk(e); for (const e of X.flyers) this._fly(e); for (const e of this.enemies) if (e.chute) this._chuteStep(e);
    for (const G of X.gates) this._gateStep(G); for (const B of X.balloons) this._balloonStep(B); for (const F of X.fans) this._fanStep(F); for (const A of X.ships) this._shipStep(A); for (const T of X.turrets) this._turretStep(T); for (const Lf of X.lifts) this._liftStep(Lf);
    for (const Mi of X.missiles) this._missileStep(Mi); for (const P of this.props) if (P.host) this._hostFollow(P);
    if (this.later && this.later.length) { const due = this.later.filter((q) => q[0] <= this.t); if (due.length) { this.later = this.later.filter((q) => q[0] > this.t); for (const q of due) q[1](); } }
  };
  Sim.prototype.mechPost = function () {
    for (const b of this.bodies) if (b.kind === "mech" && b.dyn && b.alive) this._mDrive(b);
    for (const T of this.mx.tnt) if (T.live && T.body && T.body.alive && T.body.p.y < -15) this._tntGo(T);
    for (const h of this.mx.hostages) this._hostStep(h); this._oilStep();
    for (const r of this.mx.debris) if (r.alive && this.t > r.fadeAt) { r.prop.gone = true; this._remove(r); }
    for (const e of this.mx.flyers) if (!e.dead && e.flying && (e.lastHurt || -9) > this.t - DT * 1.5 && e.hp < e.maxHp * 0.5) { e.flying = false; this.bi.SetGravityFactor(e.id, 1); } // inferred: a badly hurt jetpack stalls
  };
  // a shell or rocket landed on an element body
  Sim.prototype.mechHit = function (b, sh, p) {
    if (b.kind === "hostage") { this.hostHurt(b, 1e9, "direct"); return; } if (b.kind !== "mech") return; const r = b.ref;
    if (b.role === "switch") { if (r.t === -1) { r.t = 0; this.events.push({ t: "switch", p: { ...b.p } }); } }
    else if (b.role === "liftBtn") this._liftPress(r); else if (b.role === "tnt") this._tntGo(r); else if (b.role === "balloon") this._pop(r); else if (b.role === "blade") this._blade(r, b);
    else if (b.role === "ship") this._shipHit(r); else if (b.role === "turret") { if (!r.on) this._turretBreak(r); } else if (b.role === "missile") this._missileGo(r); else if (b.role === "oil") this._ignite(r, this.t);
  };
  Sim.prototype.mechBlast = function (p, R, dmg) {
    const X = this.mx; for (const T of X.tnt) if (T.live && T.body && dist(T.body.p, p) < R * 0.75) this._tntGo(T);
    for (const B of X.balloons) if (B.live && B.body && dist(B.body.p, p) < R * 0.6) this._pop(B);
    for (const Mi of X.missiles) if (Mi.live && Mi.body && dist(Mi.body.p, p) < R * 0.7) this._missileGo(Mi);
    for (const N of X.oil) if (N.live && N.fireAt < 0 && dist(N.c, p) < R * 0.6) this._ignite(N, this.t + 0.05);
    for (const G of X.gates) if (G.t === -1 && G.btn && dist(G.btn.p, p) < R * 0.4) { G.t = 0; this.events.push({ t: "switch", p: { ...G.btn.p } }); }
    for (const h of X.hostages) { if (h.dead) continue; const c = V(h.p.x, h.p.y + h.height / 2, h.p.z), d = Math.hypot(Math.max(0, Math.abs(p.x - c.x) - h.half.x), Math.max(0, Math.abs(p.y - c.y) - h.half.y), Math.max(0, Math.abs(p.z - c.z) - h.half.z)); if (d < R) this.hostHurt(h, dmg * (1 - d / R), "blast"); }
  };
  Sim.prototype.mechContact = function (a, b, pm, added) {
    const h = a.kind === "hostage" ? a : b.kind === "hostage" ? b : null; if (h) { const o = h === a ? b : a; const M = J.wrapPointer(pm, J.ContactManifold), n = M.mWorldSpaceNormal;
      if (o.kind === "shell") return false; if (o.kind === "ground" || (o.kind === "mech" && !o.dyn)) { h.landed = true; return true; }
      if (o.kind === "piece") { if (n.GetY() * (h === a ? -1 : 1) > 0.5) h.landed = true; if (added && this.attacked) { const vn = Math.abs((o.v.x - h.v.x) * n.GetX() + (o.v.y - h.v.y) * n.GetY() + (o.v.z - h.v.z) * n.GetZ()); if (vn >= h.d.minV && o.mass >= h.d.minM && this.t >= (h.nextHit || 0)) { h.nextHit = this.t + 0.5; this.hostHurt(h, vn * h.d.dps, "debris"); } }
        if (!added && o.p.y > h.p.y + h.height * 0.6) h.crush = (h.crush || 0) + o.mass * S.GRAV; return true; } return true; }
    const m = a.kind === "mech" ? a : b, o = m === a ? b : a; if (o.kind === "shell") return false;
    if (o.kind === "enemy") { const M = J.wrapPointer(pm, J.ContactManifold), ny = M.mWorldSpaceNormal.GetY() * (o === a ? -1 : 1); if (ny > 0.5) o.supNew = m; if (o.kind === "enemy" && m.dyn && added && this.attacked) { const vn = Math.hypot(m.v.x - o.v.x, m.v.y - o.v.y, m.v.z - o.v.z); if (vn > 1.5) this.hurt(o, vn * 3, "debris"); } return true; }
    if (m.role === "balloon" && o.kind === "piece" && added && this.attacked && Math.hypot(o.v.x, o.v.y, o.v.z) >= m.ref.d.minv) { const B = m.ref; this.later.push([this.t, () => this._pop(B)]); } // bodies cannot be removed inside a Jolt contact callback
    if (m.role === "tnt" && added && this.attacked && o.kind === "piece" && Math.hypot(o.v.x - m.v.x, o.v.y - m.v.y, o.v.z - m.v.z) > 7) { const T = m.ref; this.later.push([this.t, () => this._tntGo(T)]); } // authored: a hard knock sets TNT off
    return o.kind === "ground" ? (m.dyn && m.role === "debris") : false;
  };
  // time before the missile flies, for the HUD
  Sim.prototype.missileLeft = function () { let m = null; for (const Mi of this.mx.missiles) if (Mi.live && Mi.fly < 0 && (m === null || Mi.left < m)) m = Mi.left; return m; };
  Sim.prototype.hostagesAlive = function () { return this.mx.hostages.filter((h) => !h.dead).length; };
  g.BDMech = { Prop, mul, toPQ, fromPQ, pt };
})(typeof window !== "undefined" ? window : globalThis);
