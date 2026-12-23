// Base Demolish · new 3D models (cannon, ninjas, bosses, shell, helicopter, missile, drone).
// Same builders are used in the game and by the offline art renderer that produced art/ and ui/.
(function (g) {
  "use strict";
  const PI = Math.PI, B = g.THREE;
  // triangle budget per model (art-layout-manifest detailBudget): segment counts scale with Q while a model is built
  let Q = 1; const LOD = { ninja: 0.62, warlock: 0.9, mummy: 0.62, cannon: 0.66, helicopter: 0.6, missile: 0.5, drone: 0.68 }, seg = (n, lo) => Math.max(Math.min(n, lo), Math.round(n * Q)), own = (k, f) => Object.defineProperty(T, k, { value: f });
  const T = Object.create(B); own("SphereGeometry", function (r, a, b, ...o) { return new B.SphereGeometry(r, seg(a, 7), seg(b, 5), ...o); }); own("LatheGeometry", function (p, n) { return new B.LatheGeometry(p, seg(n, 10)); }); own("RoundedBoxGeometry", function (w, h, d, s, r) { return new B.RoundedBoxGeometry(w, h, d, Q >= 1 ? s : Q > 0.8 ? Math.min(s, 2) : 1, r); }); own("TubeGeometry", function (c, n, r, k) { return new B.TubeGeometry(c, seg(n, 6), r, seg(k, 5)); }); own("TorusGeometry", function (r, t, a, b) { return new B.TorusGeometry(r, t, seg(a, 5), seg(b, 12)); }); own("CylinderGeometry", function (a, b, h, n) { return new B.CylinderGeometry(a, b, h, seg(n, 8)); }); own("CapsuleGeometry", function (r, l, a, b) { return new B.CapsuleGeometry(r, l, seg(a, 3), seg(b, 8)); });
  const lod = (k, f) => function () { Q = api.full ? 1 : LOD[k]; try { return f.apply(null, arguments); } finally { Q = 1; } };
  const C = { red: 0xe3241f, redDark: 0xb01512, hood: 0x212227, hoodHi: 0x2b2d35, steel: 0x4c5c70, gold: 0xf6a916, goldDark: 0xc77a08, wood: 0xa9682c, woodDark: 0x7b4519, navy: 0x1c2b52 };
  // soft two-step toon ramp: lit 1.0, half tone, shade never black
  let ramp = null;
  function gradient() {
    if (ramp) return ramp; const n = 64, d = new Uint8Array(n * 4), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, v = 0.1 + 0.42 * ss(-0.15, 0.25, x) + 0.48 * ss(0.3, 0.85, x); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(v * 255); d[i * 4 + 3] = 255; }
    ramp = new T.DataTexture(d, n, 1); ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true; return ramp;
  }
  const toon = (color, o) => new T.MeshToonMaterial(Object.assign({ color, gradientMap: gradient() }, o || {}));
  const gloss = (color, o) => new T.MeshPhongMaterial(Object.assign({ color, shininess: 60, specular: 0x555a66 }, o || {}));
  const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; return m; };
  const lathe = (pts, seg) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg || 32);
  const rbox = (w, h, d, r, s) => new T.RoundedBoxGeometry(w, h, d, s || 3, r === undefined ? Math.min(w, h, d) * 0.2 : r);
  const smooth = (pts, n) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0))).getPoints(n || pts.length * 5).map((p) => [Math.max(0, p.x), p.y]);
  const tube = (pts, r, n, rs) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n || 16, r, rs || 8);
  const merge = (list) => T.BufferGeometryUtils.mergeGeometries(list.map((x) => { const q = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k); return q; }));
  const at = (geo, x, y, z, rx, ry, rz, sx, sy, sz) => { const m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); geo.applyMatrix4(m); return geo; };
  // a patch on a sphere between two latitude curves (used for eye bands and cloth)
  function band(r, a0, a1, lo, hi, n, thick) {
    const p = [], ix = [], N = n || 28, M = 5; for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u, l = lo(u), h = hi(u); for (let j = 0; j <= M; j++) { const v = j / M, t = l + (h - l) * v, rr = r + (thick || 0) * Math.sin(PI * v) * Math.min(1, Math.sin(PI * u) * 4); p.push(rr * Math.cos(t) * Math.sin(a), rr * Math.sin(t), rr * Math.cos(t) * Math.cos(a)); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setAttribute("uv", new T.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); q.setIndex(ix); q.computeVertexNormals(); return q;
  }
  // ---------- ninja ----------
  let NG = null;
  function ninjaGeo() {
    if (NG) return NG;
    const torso = lathe(smooth([[0, 0.17], [0.13, 0.17], [0.185, 0.24], [0.19, 0.36], [0.165, 0.5], [0.12, 0.6], [0.07, 0.64], [0, 0.645]], 26), 20); torso.scale(1, 1, 0.82);
    const arm = new T.CapsuleGeometry(0.058, 0.2, 5, 12); arm.translate(0, -0.13, 0); const hand = new T.SphereGeometry(0.07, 12, 9); hand.translate(0, -0.27, 0);
    const leg = new T.CapsuleGeometry(0.078, 0.1, 5, 12); leg.translate(0, -0.09, 0); const foot = new T.SphereGeometry(0.088, 14, 9); foot.scale(0.95, 0.62, 1.35); foot.translate(0, -0.168, 0.035);
    const head = new T.SphereGeometry(0.375, 32, 24); head.scale(1, 0.98, 0.98);
    const mask = band(0.379, -1.5, 1.5, () => -1.1, (u) => -0.2 + 0.1 * Math.cos((u - 0.5) * PI) - 0.02, 26, 0.012);
    const knot = merge([at(new T.SphereGeometry(0.062, 10, 8), 0.365, -0.03, -0.1), at(new T.ConeGeometry(0.075, 0.2, 8), 0.45, 0.03, -0.13, 0, 0.3, 1.9, 1, 1, 0.55), at(new T.ConeGeometry(0.07, 0.2, 8), 0.43, -0.13, -0.13, 0, 0.3, 0.95, 1, 1, 0.55)]);
    const eyes = band(0.386, -1.22, 1.22, (u) => -0.12 + 0.05 * Math.cos((u - 0.5) * PI * 2), (u) => 0.12 + 0.2 * Math.pow(Math.abs(u - 0.5) * 2, 1.4), 30, 0.006);
    NG = { torso, arm: merge([arm, hand]), leg: merge([leg, foot]), head: merge([head, mask, knot]), eyes }; return NG;
  }
  function ninja() {
    const G = ninjaGeo(), root = new T.Group(), body = new T.Group(), hip = new T.Group();
    const red = toon(C.red), hood = gloss(C.hood, { specular: 0x4c5058, shininess: 26 }), eye = toon(0xf0271e);
    root.add(body); body.add(hip);
    const torso = mesh(G.torso, red); hip.add(torso);
    const mk = (geo, x, y, z) => { const j = new T.Group(); j.position.set(x, y, z); j.add(mesh(geo, red)); hip.add(j); return j; };
    const armL = mk(G.arm, -0.165, 0.52, 0), armR = mk(G.arm, 0.165, 0.52, 0);
    const legs = new T.Group(); body.add(legs); const lk = (x) => { const j = new T.Group(); j.position.set(x, 0.225, 0); j.add(mesh(G.leg, red)); legs.add(j); return j; }; const legL = lk(-0.09), legR = lk(0.09);
    const head = new T.Group(); head.position.set(0, 0.68, 0); const h = mesh(G.head, hood, 0, 0.32, 0), e = mesh(G.eyes, eye, 0, 0.32, 0); e.castShadow = false; head.add(h, e); hip.add(head);
    return { root, body, hip, head, armL, armR, legL, legR, mats: [red, hood, eye], base: [C.red, C.hood, 0xf0271e], kind: "ninja" };
  }
  // ---------- shared boss body ----------
  function bossRig(P) { // P: parts
    const root = new T.Group(), body = new T.Group(), hip = new T.Group(); root.add(body); body.add(hip); const legs = new T.Group(); body.add(legs);
    const J = (parent, x, y, z, kids) => { const j = new T.Group(); j.position.set(x, y, z); for (const k of kids) j.add(k); parent.add(j); return j; };
    for (const k of P.torso) hip.add(k);
    return { root, body, hip, armL: J(hip, -0.25, 0.6, 0.02, P.armL), armR: J(hip, 0.25, 0.6, 0.02, P.armR), legL: J(legs, -0.12, 0.25, 0, P.legL), legR: J(legs, 0.12, 0.25, 0, P.legR), head: J(hip, 0, 0.7, 0, P.head), mats: P.mats, base: P.mats.map((m) => m.color.getHex()), kind: "boss" };
  }
  function warlock() {
    const robe = toon(0x15151b), robeIn = toon(0x232027, { side: T.DoubleSide }), red = toon(0xc4201a), gold = gloss(0xf0a63a, { specular: 0xffe0a0, shininess: 30 }), glow = new T.MeshBasicMaterial({ color: 0xff7a1a }), gem = gloss(0xe8261b, { specular: 0xffc0b0, shininess: 80 }), face = new T.MeshBasicMaterial({ color: 0x060507 });
    const tunic = lathe(smooth([[0.3, 0.13], [0.31, 0.2], [0.265, 0.36], [0.235, 0.5], [0.2, 0.6], [0.1, 0.68], [0, 0.69]], 26), 24); tunic.scale(1, 1, 0.86);
    const hem = at(new T.TorusGeometry(0.305, 0.022, 8, 32), 0, 0.15, 0, PI / 2); hem.scale(1, 1, 0.86);
    const belt = lathe([[0.262, 0.33], [0.28, 0.345], [0.275, 0.41], [0.25, 0.42]], 24); belt.scale(1, 1, 0.88);
    const cape = band(0.36, 1.75, 4.53, () => -1.0, () => 0.5, 26, 0.02); cape.scale(1.08, 1.35, 0.95); cape.translate(0, 0.42, -0.02);
    const capeHem = tube(Array.from({ length: 12 }, (_, i) => { const a = 1.75 + 2.78 * i / 11, r = 0.36 * Math.cos(-1.0); return [r * Math.sin(a) * 1.08, 0.42 - 0.36 * Math.sin(1.0) * 1.35, r * Math.cos(a) * 0.95 - 0.02]; }), 0.016, 30);
    const tabard = rbox(0.15, 0.27, 0.03, 0.012), tabTrim = rbox(0.18, 0.025, 0.04, 0.01);
    const dia = (x, y, z, s) => { const o = mesh(new T.OctahedronGeometry(s, 0), gem, x, y, z); o.scale.z = 0.5; return o; };
    const collar = band(0.27, -2.4, 2.4, () => -0.42, () => 0.12, 30, 0.05); collar.scale(1, 0.75, 0.92); collar.translate(0, 0.62, 0);
    const collarTrim = tube(Array.from({ length: 16 }, (_, i) => { const a = -2.4 + 4.8 * i / 15, r = 0.27 * Math.cos(-0.42) + 0.012; return [r * Math.sin(a), 0.62 - 0.27 * Math.sin(0.42) * 0.75, r * Math.cos(a) * 0.92]; }), 0.017, 40);
    const hoodG = new T.SphereGeometry(0.33, 30, 24); { const p = hoodG.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.max(0, y / 0.33); x *= 1 - 0.55 * t * t; z = z * (1 - 0.35 * t * t) - 0.13 * t * t * t; y += 0.17 * t * t; p.setXYZ(i, x, y, z); } hoodG.computeVertexNormals(); }
    const faceG = band(0.334, -0.86, 0.86, (u) => -0.62 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) * 2, 2))) - 0.02, (u) => 0.62 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 1.6)), 0.7), 30, 0.004);
    const rimPts = []; for (let i = 0; i <= 26; i++) { const k = i / 26 * 2 * PI, a = 0.86 * Math.cos(k), u = (a / 0.86 + 1) / 2, s = Math.sin(k), t = s > 0 ? 0.62 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 1.6)), 0.7) : -0.62 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) * 2, 2))); const r = 0.343; rimPts.push([r * Math.cos(t) * Math.sin(a), r * Math.sin(t), r * Math.cos(t) * Math.cos(a)]); }
    const eye = (s) => { const sh = new T.Shape(); sh.moveTo(-0.07, 0.035); sh.quadraticCurveTo(0, 0.02, 0.06, -0.03); sh.quadraticCurveTo(0, -0.05, -0.045, -0.02); sh.closePath(); const m = mesh(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), glow, 0.115 * s, 0.03, 0.315); m.scale.x = -s; m.rotation.y = 0.36 * s; m.castShadow = false; return m; };
    const sleeve = () => { const s = lathe(smooth([[0, 0.05], [0.09, 0.03], [0.1, -0.08], [0.135, -0.24], [0.12, -0.25], [0, -0.22]], 18), 16); return mesh(s, robe); }, cuff = () => mesh(at(new T.TorusGeometry(0.128, 0.018, 8, 20), 0, -0.24, 0, PI / 2), gold), fist = () => mesh(new T.SphereGeometry(0.09, 16, 12), red, 0, -0.31, 0.01);
    const staff = new T.Group(); staff.add(mesh(new T.CylinderGeometry(0.022, 0.026, 1.25, 10), gloss(0x6b3f1c), 0, 0.05, 0)); for (const y of [-0.5, 0.35, 0.6]) staff.add(mesh(new T.CylinderGeometry(0.038, 0.038, 0.05, 12), gold, 0, y, 0));
    for (const s of [-1, 1]) { const c = tube([[0, 0.62, 0], [0.13 * s, 0.68, 0], [0.18 * s, 0.82, 0], [0.09 * s, 0.98, 0]], 0.034, 18); staff.add(mesh(c, gold)); const tip = mesh(new T.ConeGeometry(0.034, 0.1, 8), gold, 0.075 * s, 1.015, 0); tip.rotation.z = 0.6 * s; staff.add(tip); } const orb = mesh(new T.SphereGeometry(0.085, 18, 14), gem, 0, 0.8, 0); staff.add(orb); staff.position.set(0.07, -0.3, 0.13); staff.rotation.set(0.1, 0, -0.27);
    const leg = () => [mesh(new T.CapsuleGeometry(0.1, 0.06, 5, 12), red, 0, -0.07, 0), (() => { const f = mesh(new T.SphereGeometry(0.115, 16, 10), robe, 0, -0.175, 0.045); f.scale.set(0.95, 0.62, 1.35); return f; })()];
    return bossRig({ mats: [robe, red, gold, robeIn], legL: leg(), legR: leg(),
      torso: [mesh(tunic, red), mesh(hem, gold), mesh(belt, robe), mesh(rbox(0.1, 0.1, 0.04, 0.02), gold, 0, 0.375, 0.245), dia(0, 0.375, 0.27, 0.03), mesh(tabard, robe, 0, 0.225, 0.262), mesh(tabTrim, gold, 0, 0.1, 0.268), dia(0, 0.225, 0.283, 0.032), dia(0.1, 0.49, 0.215, 0.028), dia(-0.1, 0.49, 0.215, 0.028), mesh(cape, robeIn), mesh(capeHem, gold), mesh(collar, robe), mesh(collarTrim, gold)],
      armL: [sleeve(), cuff(), fist()], armR: [sleeve(), cuff(), fist(), staff],
      head: [mesh(hoodG, robe, 0, 0.27, 0), mesh(faceG, face, 0, 0.27, 0), mesh(tube(rimPts, 0.024, 60), gold, 0, 0.27, 0), ...[-1, 1].map((s) => { const e = eye(s); e.position.y += 0.27; return e; })] });
  }
  function skullBadge(r, mat, dark) { const s = new T.Group(); const c = mesh(new T.SphereGeometry(r, 16, 12), mat, 0, r * 0.15, 0); c.scale.z = 0.5; const j = mesh(rbox(r * 1.05, r * 0.7, r * 0.6, r * 0.15), mat, 0, -r * 0.65, 0); s.add(c, j); for (const x of [-1, 1]) { const e = mesh(new T.SphereGeometry(r * 0.3, 10, 8), dark, x * r * 0.4, r * 0.1, r * 0.42); e.scale.z = 0.4; s.add(e); } for (const x of [-0.25, 0.02, 0.29]) s.add(mesh(new T.BoxGeometry(r * 0.07, r * 0.36, r * 0.1), dark, x * r * 1.05 - r * 0.02, -r * 0.78, r * 0.29)); return s; }
  function mummy() {
    const cloth = toon(0xe9d3a6), cloth2 = toon(0xcfae79), leather = toon(0x4a2c1b), leather2 = toon(0x6b3f22), gold = gloss(0xcf8a2c, { specular: 0xffd890, shininess: 26 }), dark = new T.MeshBasicMaterial({ color: 0x0c0908 }), glow = new T.MeshBasicMaterial({ color: 0xffd21c }), steel = gloss(0xd6d0c4, { specular: 0xffffff, shininess: 60 }), cord = toon(0xa25c1f);
    const coat = lathe(smooth([[0.3, 0.12], [0.3, 0.2], [0.26, 0.36], [0.235, 0.5], [0.2, 0.6], [0.1, 0.68], [0, 0.69]], 26), 22); coat.scale(1, 1, 0.86);
    const strips = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, s = mesh(rbox(0.13, 0.17, 0.03, 0.012), i % 2 ? leather : leather2, 0.285 * Math.sin(a), 0.19, 0.245 * Math.cos(a)); s.rotation.y = a; s.rotation.x = -0.12; strips.push(s); }
    const headBase = new T.SphereGeometry(0.33, 28, 20); headBase.scale(1, 1.02, 0.97);
    const wraps = []; const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 13; i++) { if (i > 3 && i < 8) continue; const y = -0.27 + i * 0.049, r = Math.sqrt(Math.max(0.01, 0.34 * 0.34 - y * y)); const w = new T.TorusGeometry(r, 0.03, 8, 34); const m = mesh(w, i % 3 === 1 ? cloth2 : cloth, 0, y, 0); m.rotation.set(PI / 2 + (rnd(i) - 0.5) * 0.34, (rnd(i + 9) - 0.5) * 0.3, 0); m.scale.set(1.0, 0.97, 1.35); wraps.push(m); }
    const top = mesh(new T.SphereGeometry(0.2, 18, 12), cloth, 0.01, 0.3, -0.02); top.scale.set(1, 0.55, 1); wraps.push(top); const crown = mesh(new T.TorusGeometry(0.315, 0.026, 8, 30), cord, 0, 0.13, 0); crown.rotation.set(PI / 2 - 0.18, 0.1, 0); wraps.push(crown);
    const faceG = band(0.336, -0.95, 0.95, (u) => -0.32 + 0.1 * Math.cos((u - 0.5) * PI), (u) => 0.18 + 0.08 * Math.cos((u - 0.5) * PI), 26, 0.004);
    const eye = (s) => { const sh = new T.Shape(); sh.moveTo(-0.065, 0.045); sh.quadraticCurveTo(0, 0.035, 0.06, -0.018); sh.quadraticCurveTo(0, -0.05, -0.05, -0.02); sh.closePath(); const m = mesh(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), glow, 0.115 * s, 0.0, 0.313); m.scale.x = -s; m.rotation.y = 0.36 * s; m.castShadow = false; return m; };
    const tailS = (pts, w) => { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), sh = new T.Shape(); sh.moveTo(-w, -0.008); sh.lineTo(w, -0.008); sh.lineTo(w, 0.008); sh.lineTo(-w, 0.008); return mesh(new T.ExtrudeGeometry(sh, { steps: 14, extrudePath: c, bevelEnabled: false }), cloth); };
    const headG = [mesh(headBase, cloth2), mesh(faceG, dark), eye(-1), eye(1), ...wraps, tailS([[-0.28, 0.12, -0.12], [-0.42, 0.18, -0.16], [-0.5, 0.1, -0.15], [-0.62, 0.14, -0.13]], 0.05), tailS([[-0.28, 0.08, -0.12], [-0.4, 0.02, -0.18], [-0.48, -0.06, -0.15], [-0.58, -0.05, -0.12]], 0.04)]; for (const m of headG) m.position.y += 0.27;
    const scarf = mesh(new T.TorusGeometry(0.22, 0.062, 10, 26), cloth, 0, 0.62, 0); scarf.rotation.x = PI / 2; scarf.scale.z = 1; const scarf2 = mesh(new T.TorusGeometry(0.205, 0.05, 10, 26), cloth2, 0, 0.68, 0.01); scarf2.rotation.x = PI / 2 + 0.12;
    const arm = () => [mesh(new T.CapsuleGeometry(0.088, 0.16, 5, 12), leather, 0, -0.1, 0), mesh(at(new T.TorusGeometry(0.09, 0.025, 8, 18), 0, -0.2, 0, PI / 2), gold), mesh(new T.SphereGeometry(0.095, 14, 10), leather2, 0, -0.29, 0.01), (() => { const s = mesh(new T.SphereGeometry(0.115, 14, 10), leather2, 0, 0.0, 0); s.scale.y = 0.75; return s; })()];
    const shield = new T.Group(); const disc = mesh(lathe(smooth([[0, 0.09], [0.12, 0.085], [0.22, 0.05], [0.29, 0.0], [0.29, -0.03], [0, -0.02]], 20), 34), leather2); disc.rotation.x = PI / 2; const rim = mesh(new T.TorusGeometry(0.285, 0.035, 10, 36), gold); shield.add(disc, rim); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; shield.add(mesh(new T.SphereGeometry(0.028, 8, 6), gold, 0.21 * Math.cos(a), 0.21 * Math.sin(a), 0.055)); } const sk = skullBadge(0.095, gold, dark); sk.position.set(0, 0.02, 0.1); shield.add(sk); shield.position.set(-0.07, -0.18, 0.2); shield.rotation.set(0, -0.35, 0);
    const bl = new T.Shape(); bl.moveTo(-0.03, 0); bl.quadraticCurveTo(0.02, 0.3, -0.16, 0.62); bl.quadraticCurveTo(0.16, 0.42, 0.075, 0); bl.closePath(); const blade = mesh(new T.ExtrudeGeometry(bl, { depth: 0.014, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }), steel, -0.01, 0.12, -0.007); const sword = new T.Group(); sword.add(blade, mesh(new T.CylinderGeometry(0.024, 0.024, 0.22, 10), leather, 0.015, 0, 0), mesh(rbox(0.16, 0.035, 0.06, 0.012), gold, 0.015, 0.115, 0), mesh(new T.SphereGeometry(0.036, 10, 8), gold, 0.015, -0.12, 0)); sword.position.set(0.02, -0.29, 0.06); sword.rotation.set(0.5, 0, -0.25);
    const leg = () => [mesh(new T.CapsuleGeometry(0.1, 0.06, 5, 12), leather, 0, -0.07, 0), mesh(at(new T.TorusGeometry(0.1, 0.028, 8, 18), 0, -0.1, 0, PI / 2), cloth), (() => { const f = mesh(new T.SphereGeometry(0.115, 14, 10), leather2, 0, -0.175, 0.045); f.scale.set(0.95, 0.62, 1.35); return f; })()];
    const belt = lathe([[0.268, 0.31], [0.288, 0.325], [0.28, 0.4], [0.255, 0.41]], 24); belt.scale(1, 1, 0.88); const bsk = skullBadge(0.06, gold, dark); bsk.position.set(0, 0.37, 0.255); const strap = mesh(rbox(0.07, 0.52, 0.03, 0.01), leather2, 0.0, 0.48, 0.2); strap.rotation.set(-0.12, 0, 0.62);
    return bossRig({ mats: [cloth, cloth2, leather, leather2, gold], torso: [mesh(coat, leather), ...strips, mesh(belt, cord), bsk, strap, scarf, scarf2], armL: [...arm(), shield], armR: [...arm(), sword], legL: leg(), legR: leg(), head: headG });
  }
  // ---------- cannon (barrel along +z, pivot at origin) ----------
  let woodTex = null;
  function grain() { if (woodTex) return woodTex; const n = 128, d = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, line = Array.from({ length: n }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const w = Math.sin(y * 0.05 + Math.sin(y * 0.11) * 1.4) * 3, u = (x + w + n * 2) % n, a = line[Math.floor(u)], b = line[(Math.floor(u) + 1) % n], k = u % 1, g0 = a + (b - a) * k, v = 0.8 + 0.2 * g0 - (g0 < 0.12 ? 0.12 : 0), i = (y * n + x) * 4; d[i] = 255 * v; d[i + 1] = 252 * v; d[i + 2] = 245 * v; d[i + 3] = 255; } woodTex = new T.DataTexture(d, n, n); woodTex.wrapS = woodTex.wrapT = T.RepeatWrapping; woodTex.magFilter = T.LinearFilter; woodTex.minFilter = T.LinearMipmapLinearFilter; woodTex.generateMipmaps = true; woodTex.colorSpace = T.SRGBColorSpace; woodTex.needsUpdate = true; return woodTex; }
  function cannon() {
    const root = new T.Group(), yaw = new T.Group(), barrel = new T.Group(), squash = new T.Group(); root.add(yaw); yaw.add(barrel); barrel.add(squash);
    const steel = gloss(0x4f6076, { specular: 0x9fb2cc, shininess: 24 }), gold = gloss(0xffae12, { specular: 0xfff0b0, shininess: 34 }), bore = new T.MeshBasicMaterial({ color: 0x0d1118 });
    const prof = smooth([[0, -0.5], [0.12, -0.485], [0.215, -0.41], [0.272, -0.25], [0.274, -0.06], [0.248, 0.16], [0.207, 0.45], [0.178, 0.72], [0.172, 0.84], [0.185, 0.96], [0.206, 1.06]], 60); prof.push([0.2, 1.09], [0.145, 1.09], [0.135, 1.02]);
    const b = lathe(prof, 48); b.rotateX(PI / 2); const G = new T.Group(); G.position.y = 0.193; squash.add(G); G.add(mesh(b, steel));
    const hole = mesh(new T.CircleGeometry(0.145, 28), bore, 0, 0, 1.02); G.add(hole);
    const ring = (z, r, t, w) => { const q = lathe([[r - 0.02, -w], [r + t * 0.8, -w], [r + t, -w * 0.55], [r + t, w * 0.55], [r + t * 0.8, w], [r - 0.02, w]], 48); q.rotateX(PI / 2); G.add(mesh(q, gold, 0, 0, z)); };
    ring(1.055, 0.205, 0.026, 0.045); ring(0.8, 0.174, 0.02, 0.024); ring(0.14, 0.25, 0.02, 0.03); ring(-0.46, 0.13, 0.04, 0.026);
    G.add(mesh(new T.SphereGeometry(0.09, 22, 16), gold, 0, 0, -0.575)); G.add(mesh(new T.CylinderGeometry(0.045, 0.06, 0.1, 14).rotateX(PI / 2), gold, 0, 0, -0.51));
    const fuse = mesh(tube([[0, 0.25, -0.24], [0.01, 0.3, -0.26], [0.03, 0.32, -0.31]], 0.013, 10), toon(0xd9b98a)); G.add(fuse);
    for (const s of [-1, 1]) G.add(mesh(new T.CylinderGeometry(0.06, 0.06, 0.12, 18).rotateZ(PI / 2), gold, s * 0.29, -0.02, 0));
    const wood = toon(0xd08a45, { map: grain() }), woodD = toon(0x9d6130, { map: grain() }), iron = gloss(0x3a4352);
    for (const s of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(-0.95, -0.75); sh.lineTo(0.62, -0.75); sh.lineTo(0.62, -0.1); sh.quadraticCurveTo(0.6, 0.12, 0.42, 0.13); sh.lineTo(0.12, 0.13); sh.quadraticCurveTo(0.08, -0.04, 0, -0.04); sh.quadraticCurveTo(-0.08, -0.04, -0.12, 0.08); sh.lineTo(-0.38, 0.02); sh.lineTo(-0.42, -0.16); sh.lineTo(-0.68, -0.2); sh.lineTo(-0.72, -0.4); sh.lineTo(-0.95, -0.45); sh.closePath();
      const q = new T.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2 }); q.rotateY(-PI / 2); q.translate(s * 0.35 + 0.03, 0.08, 0); yaw.add(mesh(q, wood));
      const cap = mesh(rbox(0.1, 0.03, 0.34, 0.012), woodD, s * 0.35, 0.225, 0.27); yaw.add(cap); for (const z of [0.3, -0.25]) { const w = mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateZ(PI / 2), iron, s * 0.395, -0.05, z); yaw.add(w); }
      for (const z of [0.4, -0.7]) { const wh = mesh(new T.CylinderGeometry(0.17, 0.17, 0.1, 22).rotateZ(PI / 2), woodD, s * 0.46, -0.66, z); yaw.add(wh); yaw.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.13, 14).rotateZ(PI / 2), iron, s * 0.47, -0.66, z)); } }
    for (const z of [0.42, -0.72]) yaw.add(mesh(rbox(0.7, 0.12, 0.16, 0.03), woodD, 0, -0.47, z));
    return { root, yaw, barrel, squash, inner: G, steel };
  }
  // ---------- shell ----------
  let SG = null;
  function shell(r) {
    if (!SG) SG = { ball: new T.SphereGeometry(1, 28, 20), cap: lathe([[0.36, 0.86], [0.4, 0.9], [0.4, 1.1], [0.35, 1.16], [0, 1.16]], 20), fuse: tube([[0, 1.12, 0], [0.04, 1.32, 0], [0.2, 1.45, 0.02]], 0.1, 10), m: gloss(0x24262f, { specular: 0x9a9fb4, shininess: 42 }), g: gloss(0x40434f, { specular: 0x9a9fb4 }), f: toon(0xf5b32a) };
    const o = new T.Group(); o.add(mesh(SG.ball, SG.m), mesh(SG.cap, SG.g), mesh(SG.fuse, SG.f)); o.scale.setScalar(r || 1); return o;
  }
  // ---------- helicopter: nose towards +z ----------
  function helicopter() {
    const root = new T.Group(), body = new T.Group(); root.add(body); const blue = gloss(0x3f7fd0, { specular: 0x9fc4ff, shininess: 30 }), blueD = gloss(0x2857a4, { specular: 0x6f9be0 }), glass = gloss(0x7fd3ff, { specular: 0xffffff, shininess: 90 }), dark = toon(0x2a3242), yel = gloss(0xffc21a, { specular: 0xfff0b0 }), grey = toon(0x6d7a8c);
    const hullG = new T.SphereGeometry(1, 34, 26); { const p = hullG.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); x = Math.sign(x) * Math.pow(Math.abs(x), 0.78); y = Math.sign(y) * Math.pow(Math.abs(y), 0.8); const k = z > 0 ? 1 - 0.28 * z * z : 1 - 0.18 * z * z; p.setXYZ(i, x * 0.72 * k, y * (y > 0 ? 0.78 : 0.62) * k - (z > 0.4 ? (z - 0.4) * 0.28 : 0), z * 1.45); } hullG.computeVertexNormals(); } body.add(mesh(hullG, blue));
    const wind = band(1, -0.95, 0.95, () => 0.12, () => 0.92, 24, 0); { const p = wind.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); x = Math.sign(x) * Math.pow(Math.abs(x), 0.78); y = Math.sign(y) * Math.pow(Math.abs(y), 0.8); const k = z > 0 ? 1 - 0.28 * z * z : 1; p.setXYZ(i, x * 0.73 * k, y * 0.79 * k - (z > 0.4 ? (z - 0.4) * 0.28 : 0), z * 1.47); } wind.computeVertexNormals(); } body.add(mesh(wind, glass)); body.add(mesh(rbox(0.05, 0.66, 0.1, 0.02), blue, 0, 0.36, 1.13)); body.children[2].rotation.x = -0.72;
    for (const s of [-1, 1]) { const w = mesh(rbox(0.04, 0.42, 0.55, 0.02), glass, s * 0.7, 0.22, 0.1); body.add(w); body.add(mesh(rbox(0.03, 0.95, 0.72, 0.03), blueD, s * 0.685, 0.02, 0.1)); }
    const boom = lathe([[0.34, 0], [0.2, 0.9], [0.13, 1.9], [0, 1.95]], 18); boom.rotateX(-PI / 2); body.add(mesh(boom, blue, 0, 0.2, -1.0)); const fin = mesh(rbox(0.08, 0.9, 0.42, 0.04), blueD, 0, 0.62, -2.85); fin.rotation.x = -0.35; body.add(fin); body.add(mesh(rbox(1.0, 0.06, 0.3, 0.03), blueD, 0, 0.25, -2.55));
    body.add(mesh(rbox(0.62, 0.32, 1.1, 0.12), blueD, 0, 0.82, -0.25)); body.add(mesh(new T.CylinderGeometry(0.07, 0.09, 0.4, 12), dark, 0, 1.1, -0.15));
    const rotor = new T.Group(); rotor.position.set(0, 1.3, -0.15); rotor.add(mesh(new T.CylinderGeometry(0.16, 0.2, 0.14, 16), dark)); for (let i = 0; i < 4; i++) { const h = new T.Group(); h.rotation.y = i * PI / 2; h.add(mesh(rbox(2.5, 0.045, 0.24, 0.02), blueD, 1.3, 0.03, 0)); h.add(mesh(rbox(0.3, 0.05, 0.25, 0.02), yel, 2.4, 0.03, 0)); rotor.add(h); } body.add(rotor);
    const tail = new T.Group(); tail.position.set(0.12, 0.85, -2.95); for (let i = 0; i < 3; i++) { const h = new T.Group(); h.rotation.x = i * 2 * PI / 3; h.add(mesh(rbox(0.03, 0.46, 0.1, 0.01), dark, 0, 0.24, 0)); tail.add(h); } body.add(tail);
    for (const s of [-1, 1]) { body.add(mesh(tube([[s * 0.55, -0.92, 1.05], [s * 0.55, -1.0, 0.7], [s * 0.55, -1.0, -0.8]], 0.05, 18), grey)); for (const z of [0.5, -0.5]) body.add(mesh(tube([[s * 0.4, -0.5, z], [s * 0.55, -1.0, z]], 0.04, 4), grey)); body.add(mesh(rbox(0.6, 0.07, 0.3, 0.03), blueD, s * 0.85, -0.28, 0.05)); const pod = new T.Group(); const m = missile(); m.scale.setScalar(0.62); pod.add(m); pod.position.set(s * 1.05, -0.5, 0.1); body.add(pod); }
    return { root, body, rotor, tail };
  }
  // ---------- missile: nose towards +z ----------
  function missile() {
    const o = new T.Group(), blue = gloss(0x2f66c4, { specular: 0x9fc4ff }), yel = gloss(0xffc21a, { specular: 0xfff0b0 }), b = lathe(smooth([[0, -0.75], [0.14, -0.74], [0.2, -0.45], [0.235, 0], [0.22, 0.38], [0.19, 0.5]], 16), 24), n = lathe(smooth([[0.192, 0.5], [0.165, 0.66], [0.09, 0.82], [0, 0.88]], 10), 24); b.rotateX(PI / 2); n.rotateX(PI / 2); o.add(mesh(b, blue), mesh(n, yel));
    const r = lathe([[0.2, -0.05], [0.246, -0.05], [0.246, 0.05], [0.2, 0.05]], 24); r.rotateX(PI / 2); o.add(mesh(r, yel, 0, 0, 0.28)); for (let i = 0; i < 4; i++) { const s = new T.Shape(); s.moveTo(0.12, -0.38); s.lineTo(0.42, -0.72); s.lineTo(0.42, -0.95); s.lineTo(0.12, -0.72); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }); q.translate(0, 0, -0.02); q.rotateX(PI / 2); const h = new T.Group(); h.rotation.z = i * PI / 2 + PI / 4; h.add(mesh(q, yel)); o.add(h); } return o;
  }
  // ---------- drone: nose towards +z ----------
  function drone() {
    const root = new T.Group(), body = new T.Group(); root.add(body); const yel = gloss(0xffc21a, { specular: 0xfff0b0, shininess: 40 }), dark = gloss(0x3a4353, { specular: 0x8a96aa }), blue = gloss(0x2f66c4, { specular: 0x9fc4ff }), lens = gloss(0x7fd3ff, { specular: 0xffffff, shininess: 90 });
    const h = new T.SphereGeometry(1, 28, 18); h.scale(0.42, 0.24, 0.72); body.add(mesh(h, yel)); const k = new T.SphereGeometry(1, 24, 14); k.scale(0.3, 0.16, 0.46); body.add(mesh(k, blue, 0, 0.14, -0.02)); body.add(mesh(new T.SphereGeometry(0.15, 18, 14), dark, 0, -0.1, 0.6), mesh(new T.SphereGeometry(0.09, 16, 12), lens, 0, -0.1, 0.69)); body.add(mesh(rbox(0.16, 0.16, 0.5, 0.05), dark, 0, -0.27, 0.02));
    const props = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { body.add(mesh(tube([[sx * 0.28, 0.02, sz * 0.25], [sx * 0.62, 0.1, sz * 0.52], [sx * 0.88, 0.1, sz * 0.72]], 0.055, 8), dark)); body.add(mesh(new T.CylinderGeometry(0.09, 0.11, 0.2, 14), dark, sx * 0.88, 0.13, sz * 0.72)); const p = new T.Group(); p.position.set(sx * 0.88, 0.27, sz * 0.72); for (const q of [0, 1]) { const b = mesh(rbox(0.46, 0.025, 0.09, 0.01), blue, 0.24, 0, 0), w = new T.Group(); w.rotation.y = q * PI; w.add(b); p.add(w); } p.add(mesh(new T.SphereGeometry(0.05, 10, 8), yel)); body.add(p); props.push(p); }
    for (const s of [-1, 1]) body.add(mesh(tube([[s * 0.25, -0.12, 0.35], [s * 0.38, -0.42, 0.35], [s * 0.38, -0.42, -0.35], [s * 0.25, -0.12, -0.35]], 0.03, 18), dark)); return { root, body, props };
  }
  const api = g.BDModels = { full: false, C, toon, gloss, gradient, mesh, lathe, rbox, smooth, tube, merge, at, band, grain, ninja: lod("ninja", ninja), warlock: lod("warlock", warlock), mummy: lod("mummy", mummy), cannon: lod("cannon", cannon), shell, helicopter: lod("helicopter", helicopter), missile: lod("missile", missile), drone: lod("drone", drone), skullBadge };
})(window);
