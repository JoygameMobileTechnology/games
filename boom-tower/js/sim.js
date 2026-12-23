// Base Demolish · simulation (no rendering, no DOM). Runs the same in the browser and in Node.
// Rigid bodies: Jolt. Rules and numbers: ../spec/data/*.json (see comments for row ids).
(function (g) {
  "use strict";
  // Collision substeps. 1 is the original's own step (spec world-solver) and is what lets L9 come down as in the reference clip; the other
  // levels need 4 here, because with this engine several of them would otherwise fall without being hit. Tuning value, not game data.
  const ENV_SUB = +((typeof process !== "undefined" && process.env && process.env.SUB) || 0), LEVEL_SUB = { 9: 1 };
  let SUB = ENV_SUB || 4; // substeps of the live simulation
  const DT = 0.02, GRAV = 13;                                   // world-step, world-gravity
  const L_STATIC = 0, L_BUILD = 1, L_SHELL = 2, L_ENEMY = 3, L_CORPSE = 4, L_MECH = 5; // MECH: element parts fixed to a building (fans, oil pipes): shells and enemies only
  const SHELL_R = 0.35, SHELL_MASS = 4;                          // shell-mass; radius = SphereCollider 0.14 x prefab scale 2.5 (sharedassets0:782)
  const BLAST = 2.6, BLAST_DMG = 31, NEAR = 0.5, PCT_NEAR = 15, PCT_FAR = 5, FREED_SCALE = 0.93, KICK = +((typeof process !== "undefined" && process.env && process.env.KICK) || 1);
  const MAT = {                                                 // RayFire material presets: density, friction, bounce
    4: { d: 3, f: 0.81, r: 0.15, name: "stone" }, 5: { d: 2.3, f: 0.76, r: 0.13, name: "wood" },
    2: { d: 4, f: 0.88, r: 0.14, name: "steel" }, 6: { d: 1.8, f: 0.53, r: 0.2, name: "glass" },
    9: { d: 0.7, f: 0.75, r: 0.13, name: "wood" }
  };
  // ---------- mesh data ----------
  let GEO = null;
  function geo() {
    if (GEO) return GEO;
    const M = g.BD_MESH, bin = typeof atob === "function" ? atob(M.b64) : Buffer.from(M.b64, "base64").toString("binary");
    const u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    GEO = M.tab.map(([key, nv, ni, off, u32]) => {
      const v = new Float32Array(u.buffer, off, nv * 8), ix = new (u32 ? Uint32Array : Uint16Array)(u.buffer, off + nv * 32, ni), seen = new Set(), pts = [];
      for (let i = 0; i < nv; i++) { const k = v[i * 8].toFixed(4) + v[i * 8 + 1].toFixed(4) + v[i * 8 + 2].toFixed(4); if (!seen.has(k)) { seen.add(k); pts.push(v[i * 8], v[i * 8 + 1], v[i * 8 + 2]); } }
      return { key, v, ix, nv, pts };
    });
    M.b64 = null; return GEO;
  }
  // ---------- small math ----------
  const V = (x, y, z) => ({ x, y, z });
  const qrot = (q, v) => { const { x, y, z, w } = q, tx = 2 * (y * v.z - z * v.y), ty = 2 * (z * v.x - x * v.z), tz = 2 * (x * v.y - y * v.x); return { x: v.x + w * tx + y * tz - z * ty, y: v.y + w * ty + z * tx - x * tz, z: v.z + w * tz + x * ty - y * tx }; };
  const qinv = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
  const roundEven = (x) => { const f = Math.floor(x), d = x - f; return d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 ? f + 1 : f); };

  let J = null; const shapeCache = new Map(); let T = null;
  async function init(joltFactory) {
    if (J) return; J = await joltFactory();
    T = { v: new J.Vec3(), v2: new J.Vec3(), v3: new J.Vec3(), r: new J.RVec3(), q: new J.Quat(0, 0, 0, 1), r2: new J.RVec3(), q2: new J.Quat(0, 0, 0, 1) };
  }
  function hull(mesh, m, dens) { // convex hull of a transformed shard, recentred on its centroid
    const key = mesh + "|" + m[0] + "," + m[1] + "," + m[2] + "," + m[4] + "," + m[5] + "," + m[6] + "," + m[8] + "," + m[9] + "," + m[10] + "|" + dens;
    let h = shapeCache.get(key); if (h) return h;
    const P = geo()[mesh].pts, n = P.length / 3, W = new Float32Array(P.length); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let k = 0; k < 3; k++) { const a = m[k * 4] * x + m[k * 4 + 1] * y + m[k * 4 + 2] * z; W[i * 3 + k] = a; if (a < lo[k]) lo[k] = a; if (a > hi[k]) hi[k] = a; } }
    const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], ext = Math.min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    const make = (sc) => {
      const st = new J.ConvexHullShapeSettings(); st.mDensity = dens; st.mMaxConvexRadius = Math.min(0.02, ext * 0.1); st.mHullTolerance = 0.002;
      for (let i = 0; i < n; i++) { T.v.Set((W[i * 3] - c[0]) * sc, (W[i * 3 + 1] - c[1]) * sc, (W[i * 3 + 2] - c[2]) * sc); st.mPoints.push_back(T.v); }
      const res = st.Create(); let s;
      if (res.HasError()) { const b = new J.BoxShapeSettings(new J.Vec3(Math.max(0.02, (hi[0] - lo[0]) / 2 * sc), Math.max(0.02, (hi[1] - lo[1]) / 2 * sc), Math.max(0.02, (hi[2] - lo[2]) / 2 * sc)), 0.01); b.mDensity = dens; s = b.Create().Get(); }
      else s = res.Get();
      s.AddRef(); J.destroy(st); return s;
    };
    h = { shape: make(1), c, vol: 0, small: null, make, half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2] };
    h.vol = h.shape.GetVolume(); shapeCache.set(key, h); return h;
  }

  function offsetShape(o, inner) { const st = new J.RotatedTranslatedShapeSettings(new J.Vec3(o.x, o.y, o.z), new J.Quat(0, 0, 0, 1), inner), s = st.Create().Get(); s.AddRef(); J.destroy(st); return s; }
  class Sim {
    constructor(level, opts) {
      const o = opts || {}; this.level = level; this.sub = SUB = ENV_SUB || LEVEL_SUB[level.n] || 4; this.power = o.power || 1; this.t = 0; this.tick = 0; this.events = []; this.fired = 0; this.enemyDamage = !o.noDamage;
      this.bodies = []; this.byIdx = []; this.shells = []; this.enemies = []; this.ropes = []; this.joints = []; this.queue = []; this.groundQ = []; this.rubble = []; this.attacked = false; this.stats = { freed: 0, groundBreaks: 0 };
      this.fragWindow = []; this.lastSmoke = -99; this.seed = level.n * 7919 + 17;
      this._world(); this._build(); this.maxY = 0; this.minY = 1e9;
      for (const b of this.bodies) if (b.kind === "piece") for (const s of b.sh) { const p = this.shardWorld(b, s); this.maxY = Math.max(this.maxY, p.y); this.minY = Math.min(this.minY, p.y); }
    }
    rnd() { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
    _world() {
      const s = new J.JoltSettings(); s.mMaxBodies = 4096; s.mMaxBodyPairs = 16384; s.mMaxContactConstraints = 16384; s.mMaxWorkerThreads = 0;
      const f = new J.ObjectLayerPairFilterTable(6);
      const en = (a, b) => f.EnableCollision(a, b);
      en(L_STATIC, L_BUILD); en(L_STATIC, L_SHELL); en(L_STATIC, L_ENEMY); en(L_STATIC, L_CORPSE); en(L_BUILD, L_BUILD); en(L_BUILD, L_SHELL); en(L_BUILD, L_ENEMY); en(L_BUILD, L_CORPSE); en(L_SHELL, L_ENEMY); en(L_ENEMY, L_ENEMY); en(L_MECH, L_SHELL); en(L_MECH, L_ENEMY);
      const b0 = new J.BroadPhaseLayer(0), b1 = new J.BroadPhaseLayer(1), bp = new J.BroadPhaseLayerInterfaceTable(6, 2);
      bp.MapObjectToBroadPhaseLayer(0, b0); for (let i = 1; i < 6; i++) bp.MapObjectToBroadPhaseLayer(i, b1);
      s.mObjectLayerPairFilter = f; s.mBroadPhaseLayerInterface = bp; s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 2, f, 6);
      this.jolt = new J.JoltInterface(s); J.destroy(s); this.ps = this.jolt.GetPhysicsSystem(); this.bi = this.ps.GetBodyInterface();
      T.v.Set(0, -GRAV, 0); this.ps.SetGravity(T.v);
      const st = this.ps.GetPhysicsSettings(); const E = (typeof process !== "undefined" && process.env) || {}; st.mNumVelocitySteps = +(E.VS || 16); st.mNumPositionSteps = +(E.PS || 4); st.mTimeBeforeSleep = 0.5; st.mPointVelocitySleepThreshold = 0.06; st.mSpeculativeContactDistance = 0.02; st.mPenetrationSlop = +(E.SL || 0.02); st.mBaumgarte = +(E.BG || 0.15); this.ps.SetPhysicsSettings(st);
      this.objFilter = { build: new J.ObjectLayerFilterJS(), all: new J.ObjectLayerFilterJS() };
      this.objFilter.build.ShouldCollide = (l) => l === L_BUILD; this.objFilter.all.ShouldCollide = (l) => l !== L_CORPSE && l !== L_SHELL;
      this.bpFilter = new J.BroadPhaseLayerFilter(); this.bodyFilter = new J.BodyFilter(); this.shapeFilter = new J.ShapeFilter();
      const lis = new J.ContactListenerJS();
      this.noPair = new Set(); // jointed neighbours do not collide with each other (Unity joint default)
      lis.OnContactValidate = (pa, pb) => { if (this.noPair.size) { const a = J.wrapPointer(pa, J.Body).GetUserData(), b = J.wrapPointer(pb, J.Body).GetUserData(); if (this.noPair.has(a < b ? a * 65536 + b : b * 65536 + a)) return J.ValidateResult_RejectAllContactsForThisBodyPair; } return J.ValidateResult_AcceptAllContactsForThisBodyPair; };
      lis.OnContactAdded = (a, b, m) => this._contact(a, b, m, true);
      lis.OnContactPersisted = (a, b, m) => this._contact(a, b, m, false); lis.OnContactRemoved = () => {};
      this.listener = lis; this.ps.SetContactListener(lis);
      const box = new J.BoxShape(new J.Vec3(300, 5, 300), 0.02), bc = new J.BodyCreationSettings(box, new J.RVec3(0, -5, 0), new J.Quat(0, 0, 0, 1), J.EMotionType_Static, L_STATIC);
      bc.mFriction = 0.6; bc.mUserData = 0; const gb = this.bi.CreateBody(bc); this.bi.AddBody(gb.GetID(), J.EActivation_DontActivate); J.destroy(bc);
      this.byIdx.push({ idx: 0, kind: "ground", jb: gb, alive: true, sh: [] });
    }
    _add(rec, shape, pos, rot, o) {
      T.r.Set(pos.x, pos.y, pos.z); T.q.Set(rot.x, rot.y, rot.z, rot.w);
      const bc = new J.BodyCreationSettings(shape, T.r, T.q, J.EMotionType_Dynamic, o.layer);
      bc.mFriction = o.f; bc.mRestitution = o.r; bc.mLinearDamping = o.ld || 0; bc.mAngularDamping = o.ad === undefined ? 0.05 : o.ad; bc.mUserData = this.byIdx.length; bc.mMaxLinearVelocity = 200; bc.mMaxAngularVelocity = 30;
      if (o.mass) { bc.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bc.mMassPropertiesOverride.mMass = o.mass; }
      if (o.dofs) bc.mAllowedDOFs = o.dofs;
      if (o.ccd) bc.mMotionQuality = J.EMotionQuality_LinearCast;
      const jb = this.bi.CreateBody(bc); J.destroy(bc); jb.SetUserData(this.byIdx.length);
      rec.idx = this.byIdx.length; rec.jb = jb; rec.id = jb.GetID(); rec.alive = true; rec.mass = 1 / jb.GetMotionProperties().GetInverseMass(); rec.born = this.t; rec.p = { ...pos }; rec.q = { ...rot }; rec.pp = { ...pos }; rec.pq = { ...rot }; rec.v = V(0, 0, 0); rec.w = V(0, 0, 0);
      this.byIdx.push(rec); this.bodies.push(rec);
      this.bi.AddBody(rec.id, o.asleep ? J.EActivation_DontActivate : J.EActivation_Activate); return rec;
    }
    _build() {
      const L = this.level;
      this.pieces = L.pieces.map((p, i) => {
        const m = MAT[p.mt] || MAT[4], sh = p.sh.map((s, k) => { const mm = s.slice(2), h = hull(s[0], mm, m.d); return { k, mesh: s[0], mat: s[1], m: mm, h, c: V(h.c[0] + mm[3], h.c[1] + mm[7], h.c[2] + mm[11]), vol: h.vol }; });
        const nb = sh.map(() => []); for (let e = 0; e < p.adj.length; e += 2) { nb[p.adj[e]].push(p.adj[e + 1]); nb[p.adj[e + 1]].push(p.adj[e]); }
        return { i, src: p, mat: m, mt: p.mt, pct: p.pct, sh, nb, bodyOf: new Array(sh.length).fill(null), intact: true };
      });
      for (const P of this.pieces) {
        const p = P.src; const b = this._cluster(P, P.sh.map((s) => s.k), V(p.p[0], p.p[1], p.p[2]), { x: p.q[0], y: p.q[1], z: p.q[2], w: p.q[3] }, true);
        b.init = P.sh.length; b.acc = 0; b.whole = true; b.p0 = { ...b.p };
        P.body = b;
      }
      // pieces resting on the ground before the first shot never shatter on ground contact
      for (const P of this.pieces) { const b = P.body; let lo = 1e9; for (const k of b.sh) lo = Math.min(lo, this._lowest(b, P.sh[k])); b.groundImmune = lo < 0.12 || !!P.src.gi; } // gi = GroundDestructionImmune
      for (const [a, b, bf, bt] of L.joints) this._joint(this.pieces[a].body, b >= 0 ? this.pieces[b].body : this.byIdx[0], bf, bt);
      if (L.ropes.length) this._ropes();
      L.enemies.forEach((e, i) => {
        const s = e.s, half = V(e.bs[0] * s / 2, e.bs[1] * s / 2, e.bs[2] * s / 2), bs = new J.BoxShapeSettings(new J.Vec3(half.x, half.y, half.z), 0.03);
        const sh = offsetShape(V(e.bc[0] * s, e.bc[1] * s, e.bc[2] * s), bs);
        const boss = (L.n % 10 === 0) && e.n === L.boss;
        const hp = boss ? 76 : e.hp;
        const rec = { kind: "enemy", i, e, boss, hp, maxHp: hp, half, s, height: e.bs[1] * s, start: e.p[1], carried: 0, steps: 0, nextHit: 0, support: null, touched: new Map(), dead: false, sh: [], boxShape: sh };
        const pos = V(e.p[0], e.p[1], e.p[2]); 
        this._add(rec, sh, pos, { x: e.q[0], y: e.q[1], z: e.q[2], w: e.q[3] }, { layer: L_ENEMY, f: 0.6, r: 0, mass: 5, asleep: true, dofs: J.EAllowedDOFs_TranslationX | J.EAllowedDOFs_TranslationY | J.EAllowedDOFs_TranslationZ });
        rec.groundStart = e.p[1] < 0.25; rec.peak = e.p[1]; rec.fallDone = 0; rec.p0 = { ...rec.p };
        this.enemies.push(rec);
      });
      this.total = this.enemies.length; this.kills = 0;
      if (this.mechBuild) this.mechBuild(); // js/mech.js: levels 21-600 elements
    }
    _lowest(b, s) { const p = s.h, c = this.shardWorld(b, s.k); const q = b.q, h = p.half; let e = 0; for (const [ax, k] of [[V(1, 0, 0), 0], [V(0, 1, 0), 1], [V(0, 0, 1), 2]]) e += Math.abs(qrot(q, ax).y) * h[k]; return c.y - e; }
    shardWorld(b, k) { const s = b.P.sh[k], c = qrot(b.q, b.single ? V(0, 0, 0) : s.c); return V(b.p.x + c.x, b.p.y + c.y, b.p.z + c.z); }
    // one rigid body made of a set of shards; body frame = piece frame
    _cluster(P, ks, pos, rot, asleep, keep) {
      const cs = new J.StaticCompoundShapeSettings(); T.q.Set(0, 0, 0, 1);
      for (const k of ks) { const s = P.sh[k]; T.v.Set(s.c.x, s.c.y, s.c.z); cs.AddShapeShape(T.v, T.q, s.h.shape, k); }
      const r = cs.Create(); let shape = r.Get(); shape.AddRef(); J.destroy(cs);
      const rec = { kind: "piece", P, sh: ks.slice(), single: false, shape };
      this._add(rec, shape, pos, rot, { layer: L_BUILD, f: P.mat.f, r: P.mat.r, asleep, ld: keep && keep.ld, ad: keep && keep.ad, mass: P.src.ms && ks.length === P.sh.length ? P.src.ms : 0 });
      for (const k of ks) P.bodyOf[k] = rec;
      return rec;
    }
    _loose(P, k, from) { // freed shard: own body, scaled 0.93, inherits the motion of the piece
      const s = P.sh[k]; if (!s.h.small) s.h.small = s.h.make(FREED_SCALE);
      const c = qrot(from.q, from.single ? V(0, 0, 0) : s.c), pos = V(from.p.x + c.x, from.p.y + c.y, from.p.z + c.z);
      const rec = { kind: "piece", P, sh: [k], single: true, loose: true, init: 1, acc: 0 };
      this._add(rec, s.h.small, pos, from.q, { layer: L_BUILD, f: P.mat.f, r: P.mat.r, ccd: s.vol > 0.02 });
      this._inherit(rec, from, c); P.bodyOf[k] = rec; rec.freedAt = this.t; this.rubble.push(rec); this.stats.freed++; this.fragWindow.push(this.t);
      return rec;
    }
    _inherit(rec, from, off) {
      const v = from.v, w = from.w; T.v.Set(v.x + w.y * off.z - w.z * off.y, v.y + w.z * off.x - w.x * off.z, v.z + w.x * off.y - w.y * off.x); T.v2.Set(w.x, w.y, w.z);
      this.bi.SetLinearAndAngularVelocity(rec.id, T.v, T.v2); rec.v = V(T.v.GetX(), T.v.GetY(), T.v.GetZ()); rec.w = { ...w };
    }
    _remove(b) { if (!b.alive) return; b.alive = false; this._wakeNear(b); this.bi.RemoveBody(b.id); this.bi.DestroyBody(b.id); b.jb = null; if (b.shape) { b.shape.Release(); b.shape = null; } this.dirty = true; }
    _drop(b) { if (!b.alive) return; for (const r of this.ropes) if (r.alive) for (const n of ["a", "b"]) if (r[n].P && r[n].body === b) { this._loosen(r, n); break; } for (const j of this.joints) if (j.alive && (j.a === b || j.b === b)) this._breakJoint(j); this._remove(b); } // a faded body lets go of its ropes and joints
    _wakeNear(b) { const r = 3 + (b.sh.length > 1 ? 4 : 0); this.wakeBox(b.p, r); }
    wakeBox(p, r) { const box = new J.AABox(new J.Vec3(p.x - r, p.y - r, p.z - r), new J.Vec3(p.x + r, p.y + r, p.z + r)); this.bi.ActivateBodiesInAABox(box, this.bpFilter, this.objFilter.all); J.destroy(box); }
    // ---------- joints and ropes ----------
    _joint(A, B, bf, bt) {
      const s = new J.SixDOFConstraintSettings(); s.mSpace = J.EConstraintSpace_WorldSpace; const p = V((A.p.x + (B.p ? B.p.x : A.p.x)) / 2, (A.p.y + (B.p ? B.p.y : A.p.y)) / 2, (A.p.z + (B.p ? B.p.z : A.p.z)) / 2);
      T.r.Set(p.x, p.y, p.z); s.mPosition1 = T.r; s.mPosition2 = T.r;
      for (const a of [J.SixDOFConstraintSettings_EAxis_TranslationX, J.SixDOFConstraintSettings_EAxis_TranslationY, J.SixDOFConstraintSettings_EAxis_TranslationZ, J.SixDOFConstraintSettings_EAxis_RotationX, J.SixDOFConstraintSettings_EAxis_RotationY, J.SixDOFConstraintSettings_EAxis_RotationZ]) s.MakeFixedAxis(a);
      const c = J.castObject(s.Create(A.jb, B.jb), J.SixDOFConstraint); this.ps.AddConstraint(c); J.destroy(s);
      const rec = { a: A, b: B, c, bf: bf || Infinity, bt: bt || Infinity, alive: true, PA: A.P, PB: B.P, anchor: p }; this.joints.push(rec); if (B.idx) rec.key = A.idx < B.idx ? A.idx * 65536 + B.idx : B.idx * 65536 + A.idx, this.noPair.add(rec.key); return rec;
    }
    _breakJoint(j) { if (!j.alive) return; j.alive = false; this.ps.RemoveConstraint(j.c); this.events.push({ t: "joint", p: j.anchor }); }
    _ropes() {
      const rs = this.level.rs; this.rs = rs;
      for (const R of this.level.ropes) {
        const end = (e) => { if (e.pc < 0) return { body: this.byIdx[0], w: V(...e.w), fixed: true }; const P = this.pieces[e.pc], w = V(...e.w); let k = 0, bd = 1e9; for (const s of P.sh) { const c = this.shardWorld(P.body, s.k), d = (c.x - w.x) ** 2 + (c.y - w.y) ** 2 + (c.z - w.z) ** 2; if (d < bd) { bd = d; k = s.k; } } return { P, k, body: P.body, w, over: 0 }; };
        const a = end(R.a), b = end(R.b), len = Math.hypot(a.w.x - b.w.x, a.w.y - b.w.y, a.w.z - b.w.z), rope = { a, b, len, d: R.d, alive: true, c: null, loose: null };
        this.ropes.push(rope); for (const e of [a, b]) if (e.P) { e.l = this._toShard(e, e.w); e.body.roped = true; }
        this._tie(rope);
      }
      this._ropeDrag();
    }
    _toShard(e, w) { const b = e.body, s = e.P.sh[e.k]; const l = qrot(qinv(b.q), V(w.x - b.p.x, w.y - b.p.y, w.z - b.p.z)); return b.single ? l : V(l.x - s.c.x, l.y - s.c.y, l.z - s.c.z); }
    ropeEnd(e) { if (!e.P) return e.w; const b = e.body; if (!b || !b.alive) return e.lw || e.w; const s = e.P.sh[e.k], l = b.single ? e.l : V(e.l.x + s.c.x, e.l.y + s.c.y, e.l.z + s.c.z), r = qrot(b.q, l); return (e.lw = V(b.p.x + r.x, b.p.y + r.y, b.p.z + r.z)); }
    _tie(r) {
      const s = new J.DistanceConstraintSettings(), a = this.ropeEnd(r.a), b = this.ropeEnd(r.b); s.mSpace = J.EConstraintSpace_WorldSpace;
      T.r.Set(a.x, a.y, a.z); s.mPoint1 = T.r; T.r2.Set(b.x, b.y, b.z); s.mPoint2 = T.r2; s.mMinDistance = 0; s.mMaxDistance = r.len;
      if (r.a.body === r.b.body) return; const c = J.castObject(s.Create(r.a.body.jb, r.b.body.jb), J.DistanceConstraint); this.ps.AddConstraint(c); J.destroy(s); r.c = c;
    }
    _ropeDrag() { for (const r of this.ropes) if (r.alive) for (const e of [r.a, r.b]) if (e.P && e.body.alive) { const mp = e.body.jb.GetMotionProperties(); if (mp.GetLinearDamping() < this.rs.minimumSupportDrag) mp.SetLinearDamping(this.rs.minimumSupportDrag); if (mp.GetAngularDamping() < this.rs.minimumSupportAngularDrag) mp.SetAngularDamping(this.rs.minimumSupportAngularDrag); } }
    _untie(r) { if (r.c) { this.ps.RemoveConstraint(r.c); r.c = null; } }
    _loosen(r, end) { this._untie(r); r.alive = false; r.loose = end; r.looseAt = this.t; this.events.push({ t: "rope", p: this.ropeEnd(r[end]) }); for (const e of [r.a, r.b]) if (e.P && e.body.alive) this.bi.ActivateBody(e.body.id); }
    // before a body is replaced: remember constraints on it
    _detachConstraints(b) {
      const js = this.joints.filter((j) => j.alive && (j.a === b || j.b === b)), rs = this.ropes.filter((r) => r.alive && ((r.a.P && r.a.body === b) || (r.b.P && r.b.body === b)));
      for (const j of js) this.ps.RemoveConstraint(j.c); for (const r of rs) this._untie(r); return { js, rs };
    }
    _reattach(saved, old, groups) {
      for (const j of saved.js) { // joint follows the largest remaining group near its anchor
        j.alive = false; const big = groups[0]; if (!big) continue; const A = j.a === old ? big : j.a, B = j.b === old ? big : j.b; if (!A.alive || !B.alive || A === B || big.sh.length < old.sh.length * 0.35) { this.events.push({ t: "joint", p: j.anchor }); continue; }
        this._joint(A, B, j.bf, j.bt);
      }
      for (const r of saved.rs) {
        for (const n of ["a", "b"]) { const e = r[n]; if (e.P && e.body === old) { const nb = e.P.bodyOf[e.k]; if (!nb || !nb.alive) { e.lw = this.ropeEnd(e); this._loosen(r, n); break; } e.body = nb; e.over = 0; } }
        if (r.alive) this._tie(r);
      }
      if (saved.rs.length) this._ropeDrag();
    }
    // ---------- fracture ----------
    // free `n` shards of body b nearest to point (hit shard first); returns {loose, groups}
    _fracture(b, n, hitK, pt, allLoose) {
      const P = b.P; if (b.loose || n <= 0) return null; this._sync(b);
      const order = b.sh.map((k) => { const c = this.shardWorld(b, k); const hh = P.sh[k].h.half; const d = Math.max(0, Math.hypot(c.x - pt.x, c.y - pt.y, c.z - pt.z) - Math.min(hh[0], hh[1], hh[2])); return { k, d: k === hitK ? -1 : d }; }).sort((x, y) => x.d - y.d || x.k - y.k);
      const free = order.slice(0, n).map((x) => x.k), rest = new Set(order.slice(n).map((x) => x.k)); const saved = this._detachConstraints(b);
      const groups = []; const seen = new Set();
      for (const k of rest) { if (seen.has(k)) continue; const st = [k], grp = []; seen.add(k); while (st.length) { const c = st.pop(); grp.push(c); for (const m of P.nb[c]) if (rest.has(m) && !seen.has(m)) { seen.add(m); st.push(m); } } groups.push(grp); }
      groups.sort((x, y) => y.length - x.length || x[0] - y[0]);
      const frame = { p: { ...b.p }, q: { ...b.q }, v: { ...b.v }, w: { ...b.w }, single: b.single };
      const mp = b.jb.GetMotionProperties(), keep = { ld: mp.GetLinearDamping(), ad: mp.GetAngularDamping() };
      const old = { ...b }; this._remove(b); P.intact = false;
      const loose = free.map((k) => this._loose(P, k, frame));
      const gb = groups.map((grp, i) => {
        let r;
        if (grp.length === 1 && !b.whole && b.sh.length === 1) r = this._loose(P, grp[0], frame);
        else { r = this._cluster(P, grp, frame.p, frame.q, false, keep); r.v = { ...frame.v }; r.w = { ...frame.w };
          const com = r.jb.GetCenterOfMassPosition(), off = V(com.GetX() - frame.p.x, com.GetY() - frame.p.y, com.GetZ() - frame.p.z);
          T.v.Set(frame.v.x + frame.w.y * off.z - frame.w.z * off.y, frame.v.y + frame.w.z * off.x - frame.w.x * off.z, frame.v.z + frame.w.x * off.y - frame.w.y * off.x); T.v2.Set(frame.w.x, frame.w.y, frame.w.z); this.bi.SetLinearAndAngularVelocity(r.id, T.v, T.v2); }
        if (i === 0) { r.init = old.init; r.acc = old.acc; } else { r.init = grp.length; r.acc = 0; }
        r.groundImmune = (old.groundImmune && this._touchesGround(r)) || !!P.src.gi; r.roped = old.roped; return r;
      });
      this._reattach(saved, b, gb);
      this.events.push({ t: "fracture", p: { ...pt }, mt: P.mat.name, mat: P.sh[free[0]].mat, n: free.length, piece: P.i });
      return { loose, groups: gb };
    }
    _touchesGround(b) { for (const k of b.sh) if (this._lowest(b, b.P.sh[k]) < 0.15) return true; return false; }
    damageBody(b, pct, hitK, pt, direct) {
      if (!b.alive || b.loose || !b.P.pct || b.sh.length < 1) return null;
      b.acc = Math.min(100, (b.acc || 0) + pct); const freed = b.init - b.sh.length; let n = Math.min(b.sh.length, Math.max(0, roundEven(b.init * b.acc / 100) - freed)); if (direct) n = Math.max(1, n);
      if (!n) return null; if (b.sh.length === 1 && b.whole) n = 1;
      return this._fracture(b, n, hitK, pt);
    }
    // ---------- shooting ----------
    // cannon solves its own velocity (js/cannon math), the sim only launches
    fire(from, vel, spin) {
      this.fired++; this.beginAttack();
      const rec = { kind: "shell", sh: [], hit: false, dist: 0, start: { ...from } };
      if (!this.shellShape) { this.shellShape = new J.SphereShape(SHELL_R); this.shellShape.AddRef(); }
      this._add(rec, this.shellShape, from, { x: 0, y: 0, z: 0, w: 1 }, { layer: L_SHELL, f: 0.6, r: 0.1, mass: SHELL_MASS * this.level.mm, ccd: true, ad: 0 });
      T.v.Set(vel.x, vel.y, vel.z); T.v2.Set(spin ? spin.x : 6, spin ? spin.y : 0, spin ? spin.z : 0); this.bi.SetLinearAndAngularVelocity(rec.id, T.v, T.v2); rec.v = { ...vel };
      this.shells.push(rec); this.events.push({ t: "fire", b: rec }); return rec;
    }
    beginAttack() { if (this.attacked) return; this.attacked = true; for (const b of this.bodies) if (b.alive && !this.level.hold) this.bi.ActivateBody(b.id); if (this.level.hold) for (const b of this.bodies) if (b.alive) this.bi.ActivateBody(b.id); }
    raycast(o, d, layerAll) { // returns {p, body, k, dist}
      const ray = new J.RRayCast(); ray.mOrigin = (T.r.Set(o.x, o.y, o.z), T.r); T.v.Set(d.x, d.y, d.z); ray.mDirection = T.v;
      const set = this._rcs || (this._rcs = new J.RayCastSettings()), col = new J.CastRayClosestHitCollisionCollector();
      this.ps.GetNarrowPhaseQuery().CastRay(ray, set, col, this.bpFilter, layerAll === false ? this.objFilter.build : this.objFilter.all, this.bodyFilter, this.shapeFilter);
      let out = null; if (col.HadHit()) { const f = col.mHit.mFraction, jb = this.ps.GetBodyLockInterfaceNoLock().TryGetBody(col.mHit.mBodyID), b = this.byIdx[jb.GetUserData()]; out = { p: V(o.x + d.x * f, o.y + d.y * f, o.z + d.z * f), body: b, k: this._subK(b, col.mHit.mSubShapeID2), dist: f }; }
      J.destroy(col); J.destroy(ray); return out;
    }
    _subK(b, id) { if (!b || b.kind !== "piece") return -1; if (b.single) return b.sh[0]; return b.jb.GetShape().GetSubShapeUserData(id); }
    _sweep(b) { // first solid on the shell path in this step
      const v = b.v, m = J.RMat44.prototype.sTranslation(T.r.Set(b.p.x, b.p.y, b.p.z) || T.r); T.v.Set(v.x * DT, (v.y - GRAV * DT) * DT, v.z * DT); T.v3.Set(1, 1, 1);
      const sc = new J.RShapeCast(this.shellShape, T.v3, m, T.v), set = this._scs || (this._scs = new J.ShapeCastSettings()), col = new J.CastShapeClosestHitCollisionCollector(); T.r2.Set(0, 0, 0);
      this.ps.GetNarrowPhaseQuery().CastShape(sc, set, T.r2, col, this.bpFilter, this.objFilter.all, this.bodyFilter, this.shapeFilter);
      let out = null; if (col.HadHit()) { const h = col.mHit, jb = this.ps.GetBodyLockInterfaceNoLock().TryGetBody(h.mBodyID2), o = this.byIdx[jb.GetUserData()], cp = h.mContactPointOn2; out = { body: o, k: this._subK(o, h.mSubShapeID2), p: V(cp.GetX(), cp.GetY(), cp.GetZ()), f: h.mFraction }; }
      J.destroy(col); J.destroy(sc); return out;
    }
    path(from, vel) { // where a shell launched now would hit first (used by the scripted player)
      if (!this.shellShape) { this.shellShape = new J.SphereShape(SHELL_R); this.shellShape.AddRef(); }
      const b = { p: { ...from }, v: { ...vel } }; for (let i = 0; i < 90; i++) { const h = this._sweep(b); if (h) return h; b.p = V(b.p.x + b.v.x * DT, b.p.y + b.v.y * DT - 0.5 * GRAV * DT * (DT + DT / SUB), b.p.z + b.v.z * DT); b.v.y -= GRAV * DT; } return null;
    }
    heightMult(y) { const mid = (this.minY + this.maxY) / 2; if (y >= mid) return 1; return 0.5 + 0.5 * Math.max(0, Math.min(1, (y - this.minY) / Math.max(0.01, mid - this.minY))); } // blast-height-mult
    explode(sh, hit) {
      const pt = hit.p, hm = this.heightMult(pt.y), mul = this.power * hm; sh.hit = true; sh.hitAt = this.t;
      const mat = hit.body.kind === "piece" ? hit.body.P.mat.name : hit.body.kind; this.events.push({ t: "impact", p: { ...pt }, v: { ...sh.v }, on: mat, mat: hit.body.P ? hit.body.P.sh[0].mat : -1, body: hit.body, shell: sh });
      let directGroup = null;
      if (hit.body.kind === "enemy") this._directHit(hit.body, sh); else if (this.mechHit) this.mechHit(hit.body, sh, pt);
      this._kick(pt, BLAST * mul, KICK * this.power);
      const victims = this._blastSet(pt, BLAST * mul);
      if (hit.body.kind === "piece" && hit.body.alive) { const r = this.damageBody(hit.body, hit.body.P.pct * this.power, hit.k, pt, true); directGroup = r && r.groups; }
      this.blast(pt, BLAST * mul, BLAST_DMG * mul, hit.body, victims, false);
      if (hit.body.kind === "ground") this.events.push({ t: "dust", p: { ...pt } });
      void directGroup;
    }
    // The shell carries a RayFire bomb with strength 0.1 and forceByMass off (RayfireBomb.SetForce): every body in range gets a
    // velocity change of 0.1 x 10 x (1 - d / range) away from the blast, whatever its mass, so whole floors move too.
    // d = blast to the nearest shard's world box, direction = blast to the body's pivot.
    _kick(pt, R, s) {
      for (const b of this.bodies) {
        if (!b.alive || (b.kind !== "piece" && b.kind !== "enemy" && b.kind !== "corpse")) continue; let d = 1e9, pv = b.p;
        if (b.kind === "piece") { if (Math.hypot(b.p.x - pt.x, b.p.y - pt.y, b.p.z - pt.z) > R + 40) continue; for (const k of b.sh) d = Math.min(d, this._boxDist(b, k, pt)); if (b.single) { const h = b.P.sh[b.sh[0]], o = qrot(b.q, V((h.m[3] - h.c.x) * FREED_SCALE, (h.m[7] - h.c.y) * FREED_SCALE, (h.m[11] - h.c.z) * FREED_SCALE)); pv = V(b.p.x + o.x, b.p.y + o.y, b.p.z + o.z); } }
        else { const H = b.half || b.e.half, h = H.y * 2; d = Math.hypot(Math.max(0, Math.abs(pt.x - b.p.x) - H.x), Math.max(0, b.p.y - pt.y, pt.y - b.p.y - h), Math.max(0, Math.abs(pt.z - b.p.z) - H.z)); }
        const f = 1 - d / R; if (f < 0.01) continue; const x = pv.x - pt.x, y = pv.y - pt.y, z = pv.z - pt.z, n = Math.hypot(x, y, z), k = f * s / (n > 1e-5 ? n : 1);
        if (n <= 1e-5) continue; this.bi.ActivateBody(b.id); T.v.Set(x * k, y * k, z * k); this.bi.AddLinearVelocity(b.id, T.v);
      }
    }
    _boxDist(b, k, pt) { const c = this.shardWorld(b, k), h = b.P.sh[k].h.half, X = qrot(b.q, V(1, 0, 0)), Y = qrot(b.q, V(0, 1, 0)), Z = qrot(b.q, V(0, 0, 1)); const e = (a) => Math.abs(X[a]) * h[0] + Math.abs(Y[a]) * h[1] + Math.abs(Z[a]) * h[2]; return Math.hypot(Math.max(0, Math.abs(pt.x - c.x) - e("x")), Math.max(0, Math.abs(pt.y - c.y) - e("y")), Math.max(0, Math.abs(pt.z - c.z) - e("z"))); }
    _blastSet(pt, R) { // pieces with their closest shard distance, before anything breaks
      const out = []; for (const b of this.bodies) { if (!b.alive || b.kind !== "piece" || b.loose) continue; let d = 1e9, bk = -1; for (const k of b.sh) { const e = this._shardDist(b, k, pt); if (e < d) { d = e; bk = k; } } if (d < R) out.push({ b, d, k: bk }); } return out;
    }
    _shardDist(b, k, pt) { const s = b.P.sh[k], c = this.shardWorld(b, k), l = qrot(qinv(b.q), V(pt.x - c.x, pt.y - c.y, pt.z - c.z)), h = s.h.half; return Math.hypot(Math.max(0, Math.abs(l.x) - h[0]), Math.max(0, Math.abs(l.y) - h[1]), Math.max(0, Math.abs(l.z) - h[2])); }
    blast(pt, R, dmg, direct, victims, strong) {
      for (const e of this.enemies) { if (e.dead) continue; const c = V(e.p.x, e.p.y + e.height / 2, e.p.z), dx = Math.max(0, Math.abs(pt.x - c.x) - e.half.x), dy = Math.max(0, Math.abs(pt.y - c.y) - e.half.y), dz = Math.max(0, Math.abs(pt.z - c.z) - e.half.z), d = Math.hypot(dx, dy, dz); if (d >= R) continue; const f = 1 - d / R; if (f < 0.01) continue;
        const dir = V(c.x - pt.x, c.y - pt.y, c.z - pt.z), hit = this.raycast(V(pt.x + dir.x * 0.03, pt.y + dir.y * 0.03, pt.z + dir.z * 0.03), V(dir.x * 0.94, dir.y * 0.94, dir.z * 0.94), false); if (hit && hit.body !== direct && !hit.body.loose) continue;
        this.hurt(e, e.boss ? Math.min(e.maxHp * 0.5, dmg * f) : dmg * f, "blast", V(dir.x, dir.y + 1, dir.z)); }
      for (const v of victims || this._blastSet(pt, R)) { if (v.b === direct || !v.b.alive) continue; this.damageBody(v.b, strong ? v.b.P.pct : (v.d <= R * NEAR ? PCT_NEAR : PCT_FAR) * this.power, v.k, pt, !!strong); }
      if (this.mechBlast) this.mechBlast(pt, R, dmg, direct);
    }
    // ---------- enemies ----------
    _directHit(e, sh) { if (e.dead || !this.enemyDamage) return; if (e.shield && this.shieldBlock(e, 1e9, true)) return; this.hurt(e, e.boss ? e.maxHp : 1e9, "direct", V(sh.v.x, Math.abs(sh.v.y) + 3, sh.v.z)); }
    hurt(e, d, why, dir) { if (e.dead || !this.attacked || !this.enemyDamage || d <= 0) return; if (why === "blast" && e.shield && this.shieldBlock(e, d, false)) return; e.hp -= d; e.lastHurt = this.t; this.events.push({ t: "hurt", e, d, why }); if (e.hp <= 0.001) this.kill(e, why, dir); }
    kill(e, why, dir) {
      if (e.dead) return; e.dead = true; e.hp = 0; e.why = why; e.diedAt = this.t; this.kills++; this._sync(e);
      const v = e.v, pos = V(e.p.x, e.p.y, e.p.z), q = e.q; this.wakeBox(e.p, 2.5); this.bi.RemoveBody(e.id); this.bi.DestroyBody(e.id); e.alive = false;
      const bs = new J.BoxShapeSettings(new J.Vec3(e.half.x * 0.8, e.half.y * 0.9, e.half.z * 0.9), 0.03), sh = offsetShape(V(0, e.half.y, 0), bs), c = { kind: "corpse", e, sh: [] };
      this._add(c, sh, pos, q, { layer: L_CORPSE, f: 0.5, r: 0.1, mass: 1, ld: 0.1, ad: 0.6 }); e.corpse = c;
      const n = dir ? Math.hypot(dir.x, dir.y, dir.z) || 1 : 1, k = why === "direct" ? 7 : why === "blast" ? 5 : 1.8, D = dir || V(this.rnd() - 0.5, 0.6, this.rnd() - 0.5);
      T.v.Set(v.x * 0.25 + D.x / n * k, v.y * 0.25 + D.y / n * k, v.z * 0.25 + D.z / n * k); T.v2.Set((this.rnd() - 0.5) * 9 + 2, (this.rnd() - 0.5) * 6, (this.rnd() - 0.5) * 9); this.bi.SetLinearAndAngularVelocity(c.id, T.v, T.v2);
      this.events.push({ t: "death", e, why }); if (this.kills === this.total) { this.wonAt = this.t; this.events.push({ t: "win" }); }
    }
    _contact(pa, pb, pm, added) {
      const A = J.wrapPointer(pa, J.Body), B = J.wrapPointer(pb, J.Body), a = this.byIdx[A.GetUserData()], b = this.byIdx[B.GetUserData()]; if (!a || !b) return;
      if (this.mechContact && (a.kind === "mech" || b.kind === "mech" || a.kind === "hostage" || b.kind === "hostage") && this.mechContact(a, b, pm, added)) return;
      const en = a.kind === "enemy" ? a : b.kind === "enemy" ? b : null, ot = en === a ? b : a, gr = a.kind === "ground" ? b : b.kind === "ground" ? a : null;
      if (en) { const M = J.wrapPointer(pm, J.ContactManifold), n = M.mWorldSpaceNormal, s = en === a ? -1 : 1, ny = n.GetY() * s; // normal towards the enemy
        if (ot.kind === "ground") this.queue.push([1, en]);
        else if (ot.kind === "piece") { if (ny > 0.5) en.supNew = ot; if (added && this.attacked && !en.touched.has(ot.idx)) { en.touched.set(ot.idx, this.t); const ev = en.v, ov = ot.v, vn = Math.abs((ot.cv ? 0 : 0) + (ov.x - ev.x) * n.GetX() + (ov.y - ev.y) * n.GetY() + (ov.z - ev.z) * n.GetZ()); this.queue.push([2, en, ot, vn]); } }
        else if (ot.kind === "shell" && !ot.hit) this.queue.push([3, ot, en]);
      } else if (gr) { if (gr.kind === "piece" && this.attacked && !gr.groundImmune && !gr.loose && !gr.gq && this.t - gr.born > 0.03) { gr.gq = true; this.groundQ.push(gr); } else if (gr.kind === "shell" && !gr.hit) this.queue.push([4, gr]); if (gr.loose && added && !gr.landed) { gr.landed = true; this.queue.push([5, gr]); } }
      else { const sh = a.kind === "shell" ? a : b.kind === "shell" ? b : null; if (sh && !sh.hit) this.queue.push([3, sh, sh === a ? b : a]); else if (added && a.kind === "piece" && b.kind === "piece" && this.attacked) { const vv = Math.hypot(a.v.x - b.v.x, a.v.y - b.v.y, a.v.z - b.v.z); if (vv > 3) this.queue.push([6, a, b, vv]); } }
    }
    _sync(b) { if (!b.alive) return; this.bi.GetPositionAndRotation(b.id, T.r2, T.q2); this.bi.GetLinearAndAngularVelocity(b.id, T.v, T.v2);
      b.p = V(T.r2.GetX(), T.r2.GetY(), T.r2.GetZ()); b.q = { x: T.q2.GetX(), y: T.q2.GetY(), z: T.q2.GetZ(), w: T.q2.GetW() }; const w = V(T.v2.GetX(), T.v2.GetY(), T.v2.GetZ()); b.w = w; let v = V(T.v.GetX(), T.v.GetY(), T.v.GetZ());
      if (b.kind === "piece" && !b.single) { const c = b.jb.GetCenterOfMassPosition(), o = V(b.p.x - c.GetX(), b.p.y - c.GetY(), b.p.z - c.GetZ()); v = V(v.x + w.y * o.z - w.z * o.y, v.y + w.z * o.x - w.x * o.z, v.z + w.x * o.y - w.y * o.x); } b.v = v; } // v = velocity at the body origin
    // ---------- step ----------
    step() {
      this.t += DT; this.tick++;
      // the shell first pushes the whole piece it hits (OnCollisionEnter runs after the solver), then the piece breaks and its shards keep that motion
      const hits = []; for (const s of this.shells) if (s.alive && !s.hit) { const h = this._sweep(s); if (!h) continue; if (h.body.kind === "enemy") { this.explode(s, h); s.halve = true; } else hits.push([s, h, { ...s.v }]); }
      if (this.mechPre) this.mechPre();
      SUB = this.sub; this.jolt.Step(DT, SUB);
      for (const b of this.bodies) { if (!b.alive) continue; b.pp = b.p; b.pq = b.q; if (b.jb.IsActive()) { this._sync(b); b.moving = true; } else if (b.moving) { this._sync(b); b.moving = false; } }
      for (const [s, h, v] of hits) if (s.alive && !s.hit) { if (!h.body.alive) h.body = this.byIdx[0]; s.v = v; this.explode(s, h); s.halve = true; }
      const q = this.queue; this.queue = [];
      for (const e of q) {
        if (e[0] === 1) { const en = e[1]; en.onGround = this.tick; }
        else if (e[0] === 2) { const [, en, ot, vn] = e; if (!en.dead && ot.alive && ot.P.mt !== 6 && vn >= 0.75 && (!ot.loose || ot.mass > 0.25) && this.t >= en.nextHit) { en.nextHit = this.t + 0.5; this.hurt(en, vn * 3, "debris"); } }
        else if (e[0] === 3) { const s = e[1], o = e[2]; if (s.alive && !s.hit && o.alive) { this.explode(s, { body: o, p: { ...s.p }, k: o.kind === "piece" ? o.sh[0] : -1 }); s.halve = true; } }
        else if (e[0] === 4) { const s = e[1]; if (s.alive && !s.hit) { this.explode(s, { body: this.byIdx[0], p: V(s.p.x, 0, s.p.z), k: -1 }); s.halve = true; } }
        else if (e[0] === 5) { if (e[1].alive && e[1].mass > 0.4) this.events.push({ t: "land", p: { ...e[1].p }, m: e[1].mass }); }
        else if (e[0] === 6) this.events.push({ t: "bump", p: { ...e[1].p }, v: e[3], m: Math.min(e[1].mass, e[2].mass), mt: e[1].P.mat.name });
      }
      for (const s of this.shells) if (s.alive) {
        if (s.halve) { s.halve = false; this._sync(s); const k = 0.5; let v = V(s.v.x * k, s.v.y * k, s.v.z * k); const sp = Math.hypot(v.x, v.y, v.z); if (sp > 6) { const f = 6 / sp; v = V(v.x * f, v.y * f, v.z * f); } T.v.Set(v.x, v.y, v.z); this.bi.SetLinearVelocity(s.id, T.v); }
        if ((s.hit && this.t - s.hitAt > 2.5) || (!s.hit && this.t - s.born > 15) || s.p.z > 140 || s.p.y < -30) this._remove(s);
      }
      this._ground(); this._enemyStep(); this._constraintLoads(); this._rubble(); if (this.mechPost) this.mechPost();
      if (this.dirty) { this.dirty = false; this.bodies = this.bodies.filter((b) => b.alive); this.shells = this.shells.filter((b) => b.alive); this.rubble = this.rubble.filter((b) => b.alive); this.joints = this.joints.filter((j) => j.alive); }
    }
    _ground() { // GroundDestructionTrigger: whatever falls to the ground after the first shot breaks into all its shards (max 4 per frame), then fades after 3 s
      let n = 0; while (this.groundQ.length && n < 4) { const b = this.groundQ.shift(); if (!b.alive) continue; n++; this._sync(b); let low = null, ly = 1e9; for (const k of b.sh) { const c = this.shardWorld(b, k); if (c.y < ly) { ly = c.y; low = c; } }
        if (!b.P.pct) { b.fadeAt = this.t + 3; this.events.push({ t: "crash", p: low, m: b.mass, n: 1, mt: b.P.mat.name }); this.rubble.push(b); b.forced = true; continue; }
        const r = this._fracture(b, b.sh.length, -1, low); if (r) { for (const l of r.loose) { l.fadeAt = this.t + 3; l.forced = true; } this.stats.groundBreaks++; this.events.push({ t: "crash", p: low, m: b.mass, n: r.loose.length, mt: b.P.mat.name }); } }
      while (this.fragWindow.length && this.fragWindow[0] < this.t - 2) this.fragWindow.shift(); if (this.fragWindow.length > 100 && this.t - this.lastSmoke > 4) { this.lastSmoke = this.t; this.events.push({ t: "smoke" }); }
    }
    _enemyStep() {
      for (const e of this.enemies) { if (e.dead) continue;
        const sup = e.supNew && e.supNew.alive ? e.supNew : null; e.support = sup; /* carried height counts only on lifts (LiftSupport), none in levels 1-20 */ if (e.jb.IsActive()) e.supNew = null;
        if (!this.attacked) continue; const on = e.onGround === this.tick || (e.onGround && !e.jb.IsActive() && e.p.y < 0.1); if (!on && e.onGround) e.groundStart = e.groundStart && e.p.y < 0.12; 
        if (on && e.chuteOn) e.groundStart = true; // a paratrooper under an open canopy lands safely
        if (on && !e.groundStart && !e.boss) { this.hurt(e, 1e9, "ground"); if (e.dead) continue; }
        if (e.chuteOn || e.flying || e.aboard || e.nf) { e.start = e.p.y - e.carried; e.steps = 0; } // canopy, jetpack, airship deck: no step damage
        if (e.boss) { const y = e.p.y - e.carried; e.peak = Math.max(e.peak, y); const dn = e.peak - y; if (dn > e.height * 0.01) { const w = e.maxHp * 0.6666667 * Math.min(1, dn / (e.height * 6)), d = Math.max(0, w - e.fallDone); e.fallDone = Math.max(e.fallDone, w); if (d > 0) this.hurt(e, d, "fall"); } if (Math.abs(e.v.y) < e.height * 0.1 && (sup || on)) { e.settle = (e.settle || 0) + DT; if (e.settle > 0.2) { e.peak = y; e.fallDone = 0; } } else e.settle = 0; }
        else { const st = Math.floor(Math.max(0, e.start + e.carried - e.p.y) / e.height); if (st > e.steps) { const d = (st - e.steps) * 15; e.steps = st; this.hurt(e, d, "fall"); } }
        if (!e.dead && !e.aboard && !e.flying && !e.chuteOn && this.tick % 25 === 0 && this.offscreen && this.offscreen(e)) this.hurt(e, 1e9, "off");
        if (this.tick % 10 === 0) for (const [k, at] of e.touched) { const b = this.byIdx[k]; if (!b.alive || (this.t - at > 0.6 && Math.hypot(b.p.x - e.p.x, b.p.y - e.p.y, b.p.z - e.p.z) > 6)) e.touched.delete(k); }
      }
      for (const e of this.enemies) if (e.corpse && e.corpse.alive && this.t - e.diedAt > 1.65) this._remove(e.corpse); // 1.25 s ragdoll + 0.4 s shrink
    }
    _constraintLoads() {
      for (const j of this.joints) if (j.alive && (j.a.jb && j.a.jb.IsActive())) { const f = j.c.GetTotalLambdaPosition(), F = Math.hypot(f.GetX(), f.GetY(), f.GetZ()) / DT * SUB, m = j.c.GetTotalLambdaRotation(), M = Math.hypot(m.GetX(), m.GetY(), m.GetZ()) / DT * SUB; if (F > j.bf || M > j.bt) this._breakJoint(j); }
      for (const r of this.ropes) if (r.alive && r.c) { const F = Math.abs(r.c.GetTotalLambdaPosition()) / DT * SUB; r.load = F; for (const n of ["a", "b"]) { const e = r[n]; if (!e.P) continue; if (!e.body.alive) { this._loosen(r, n); break; } const cap = e.body.mass * GRAV * this.rs.endpointLoadMultiplier; e.over = F > cap ? (e.over || 0) + DT : 0; if (e.over >= this.rs.endpointOverloadDuration) { this._loosen(r, n); break; } } }
    }
    _rubble() { // debris-cleanup: start at 10 loose shards, at most 50 fading, keep 3 s, shrink 1 s; forced 3 s after ground impact
      if (this.tick % 5) return; let fading = 0, free = 0; for (const b of this.rubble) if (b.alive) { if (b.shrinkAt) fading++; else free++; }
      for (const b of this.rubble) { if (!b.alive) continue;
        if (!b.shrinkAt) { if ((b.fadeAt && this.t >= b.fadeAt) || (!b.forced && free > 10 && fading < 50 && this.t - b.freedAt > 3 && !b.jb.IsActive())) { b.shrinkAt = this.t; fading++; free--; } else if (b.p.z > 60 || b.p.z < -34 || Math.abs(b.p.x) > 45 || b.p.y < -20) b.shrinkAt = this.t - 0.7; }
        else if (this.t - b.shrinkAt >= 1) this._drop(b); }
    }
    aliveCount() { let n = 0; for (const e of this.enemies) if (!e.dead) n++; return n; }
    maxSpeed() { let m = 0; for (const b of this.bodies) if (b.alive && b.kind !== "corpse" && b.kind !== "shell" && !b.kin && !(b.kind === "enemy" && (b.flying || b.patrol)) && b.jb.IsActive()) m = Math.max(m, Math.hypot(b.v.x, b.v.y, b.v.z)); return m; }
    destroy() { if (this.dead) return; this.dead = true; for (const j of this.joints) if (j.alive) this.ps.RemoveConstraint(j.c); for (const r of this.ropes) this._untie(r); for (const b of this.byIdx) if (b.alive && b.jb) { this.bi.RemoveBody(b.jb.GetID()); this.bi.DestroyBody(b.jb.GetID()); b.alive = false; if (b.shape) b.shape.Release(); } J.destroy(this.jolt); }
  }
  // ---------- cannon ballistics (spec row shell-arc) ----------
  const deg = Math.PI / 180, CANNON = { pos: V(0, 9.6, -37.3), scale: 1.6, muzzle: V(0, 0.193, 1.063) };
  function aim(target) { // yaw/pitch of the barrel, muzzle position and launch velocity that lands on `target`
    const P = CANNON.pos; let yaw = 0, pitch = 0, m = V(P.x, P.y, P.z), v = null, tf = 0.4;
    for (let it = 0; it < 4; it++) {
      const dx = target.x - m.x, dz = target.z - m.z, d = Math.hypot(dx, dz), h = target.y - m.y, th = Math.atan2(h, d) + 3.3 * deg;
      let t2 = 2 * (d * Math.tan(th) - h) / GRAV; tf = Math.sqrt(Math.max(t2, 0.0025)) / 1.5; tf = Math.max(1, Math.round(tf / DT)) * DT;
      v = V(dx / tf, (h + 0.5 * GRAV * tf * (tf + DT / SUB)) / tf, dz / tf); // semi-implicit Euler lands exactly on the point
      yaw = Math.max(-60, Math.min(60, Math.atan2(v.x, v.z) / deg)); pitch = Math.max(-30, Math.min(60, Math.atan2(v.y, Math.hypot(v.x, v.z)) / deg)); m = muzzle(yaw, pitch);
    }
    return { yaw, pitch, muzzle: m, v, tf };
  }
  function muzzle(yaw, pitch) { const cy = Math.cos(yaw * deg), sy = Math.sin(yaw * deg), cp = Math.cos(pitch * deg), sp = Math.sin(pitch * deg), s = CANNON.scale, l = V(0, CANNON.muzzle.y * cp + CANNON.muzzle.z * sp, CANNON.muzzle.z * cp - CANNON.muzzle.y * sp); return V(CANNON.pos.x + s * l.z * sy, CANNON.pos.y + s * l.y, CANNON.pos.z + s * l.z * cy); }
  // ---------- fixed play view: finger position <-> world (rows camera-main, enemy off-screen death) ----------
  // tx, ty = tangent of the view angle (0,0 = screen centre), so a tap means the same on every screen shape
  const VIEW = { pos: V(0, 13.43, -45.1), sp: Math.sin(3.47 * deg), cp: Math.cos(3.47 * deg), tf: Math.tan(23.95 * deg), asp: 0.45, Q: 4096 };
  const viewDir = (tx, ty) => V(-tx, ty * VIEW.cp - VIEW.sp, ty * VIEW.sp + VIEW.cp);
  const viewTan = (p) => { const x = p.x - VIEW.pos.x, y = p.y - VIEW.pos.y, z = p.z - VIEW.pos.z, d = z * VIEW.cp - y * VIEW.sp; return { tx: -x / d, ty: (y * VIEW.cp + z * VIEW.sp) / d }; };
  const snap = (v) => Math.round(v * VIEW.Q) / VIEW.Q;
  Sim.prototype.pick = function (tx, ty) { const d = viewDir(snap(tx), snap(ty)); return this.raycast(VIEW.pos, V(d.x * 150, d.y * 150, d.z * 150)); };
  Sim.prototype.tap = function (tx, ty) { const h = this.pick(tx, ty); if (!h) return null; const a = aim(h.p); this.fire(a.muzzle, a.v); return { hit: h, aim: a }; };
  Sim.prototype.offscreen = function (e) { const t = viewTan(V(e.p.x, e.p.y + e.height * 0.5, e.p.z)); return Math.abs(t.tx) > VIEW.tf * VIEW.asp * 1.12 || t.ty < -VIEW.tf * 1.05; };
  // rocket from the helicopter: 62 damage, 1.5 m, breaks every touched piece like a direct hit, pushes with impulse 15
  Sim.prototype.rocket = function (hit) {
    const pt = hit.p, R = 1.5; this.beginAttack(); if (hit.body.kind === "enemy" && !hit.body.dead) this.hurt(hit.body, hit.body.boss ? hit.body.maxHp * 0.5 : 1e9, "blast", V(0, 2, 3)); const vic = this._blastSet(pt, R);
    this.blast(pt, R, 62, null, vic, true); for (const b of this.bodies) { if (!b.alive || b.kind !== "piece") continue; const d = Math.hypot(b.p.x - pt.x, b.p.y - pt.y, b.p.z - pt.z); let near = d < R + 1; if (!near) for (const v of vic) if (v.b === b) near = true; if (!near) continue; const n = d || 1, k = 15 / Math.max(b.mass || 1, 2.5); this.bi.ActivateBody(b.id); this._sync(b); T.v.Set(b.v.x + (b.p.x - pt.x) / n * k, b.v.y + (b.p.y - pt.y) / n * k + k * 0.3, b.v.z + ((b.p.z - pt.z) / n + 0.6) * k); this.bi.SetLinearVelocity(b.id, T.v); }
    this.events.push({ t: "boom", p: { ...pt } });
  };
  Sim.prototype.drone = function (e, dir) { this.beginAttack(); if (e.dead) return; this.kill(e, "direct", V(dir.x * 8, 5, dir.z * 8)); this.events.push({ t: "boom", p: V(e.p.x, e.p.y + e.height * 0.5, e.p.z), small: 1 }); };
  g.BDSim = { init, Sim, aim, VIEW, viewDir, viewTan, snap, muzzle, geo, CANNON, DT, MAT, SHELL_R, qrot, qinv, hull, offsetShape, GRAV, BLAST, BLAST_DMG, PCT_NEAR, PCT_FAR, LAYER: { STATIC: L_STATIC, BUILD: L_BUILD, SHELL: L_SHELL, ENEMY: L_ENEMY, CORPSE: L_CORPSE, MECH: L_MECH }, get J() { return J; } };
})(typeof window !== "undefined" ? window : globalThis);
