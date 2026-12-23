/* Voxel mesher (face-culled, vertex-coloured) + procedural voxel tank models.
   Tanks are VoxModelAsset in the rip (no export) -> built here from the BT7 / Panzer card art as reference. */
(function (global) {
  "use strict";
  const T = global.THREE;

  const FACES = [
    { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], shade: 0.86 },
    { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], shade: 0.86 },
    { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0 },
    { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.62 },
    { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], shade: 0.93 },
    { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], shade: 0.93 },
  ];
  function hash3(x, y, z) {
    let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  const tmpC = new T.Color();

  /** Generic mesher. range = [x0,x1,y0,y1,z0,z1] (exclusive ends), solid(x,y,z), color(x,y,z) -> hex int. */
  function meshVoxels(range, solid, color, size, origin, jitter) {
    const pos = [], nor = [], col = [], idx = [];
    const [x0, x1, y0, y1, z0, z1] = range;
    const ox = origin[0], oy = origin[1], oz = origin[2];
    const jit = jitter == null ? 0.05 : jitter;
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) {
      if (!solid(x, y, z)) continue;
      const hex = color(x, y, z);
      tmpC.setHex(hex);
      const j = 1 + (hash3(x, y, z) - 0.5) * 2 * jit;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f];
        if (solid(x + F.n[0], y + F.n[1], z + F.n[2])) continue;
        const base = pos.length / 3;
        const s = F.shade * j;
        for (let k = 0; k < 4; k++) {
          const c = F.c[k];
          pos.push(ox + (x + c[0]) * size, oy + (y + c[1]) * size, oz + (z + c[2]) * size);
          nor.push(F.n[0], F.n[1], F.n[2]);
          col.push(Math.min(1, tmpC.r * s), Math.min(1, tmpC.g * s), Math.min(1, tmpC.b * s));
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  /** Dense small grid used for tank parts. */
  class Grid {
    constructor(nx, ny, nz) { this.nx = nx; this.ny = ny; this.nz = nz; this.d = new Uint32Array(nx * ny * nz); }
    i(x, y, z) { return x + this.nx * (y + this.ny * z); }
    in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz; }
    get(x, y, z) { return this.in(x, y, z) ? this.d[this.i(x, y, z)] : 0; }
    set(x, y, z, c) { if (this.in(x, y, z)) this.d[this.i(x, y, z)] = c; }
    box(xa, ya, za, xb, yb, zb, c) { for (let x = xa; x < xb; x++) for (let y = ya; y < yb; y++) for (let z = za; z < zb; z++) this.set(x, y, z, c); }
    count() { let n = 0; for (let k = 0; k < this.d.length; k++) if (this.d[k]) n++; return n; }
    geometry(size, origin, jit) {
      return meshVoxels([0, this.nx, 0, this.ny, 0, this.nz], (x, y, z) => this.get(x, y, z) !== 0, (x, y, z) => this.get(x, y, z) & 0xffffff, size, origin, jit == null ? 0.06 : jit);
    }
    /** Remove voxels in a sphere (grid units). Returns removed voxel colours for debris. */
    carve(cx, cy, cz, r) {
      const out = [];
      for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) {
        if (!this.in(x, y, z)) continue;
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dz = z + 0.5 - cz;
        if (dx * dx + dy * dy + dz * dz > r * r) continue;
        const c = this.get(x, y, z);
        if (c) { out.push(c); this.set(x, y, z, 0); }
      }
      return out;
    }
  }

  const VS = 0.1; // tank voxel size (m)
  const PALETTES = {
    // sampled from the rip cards (cards/BT7.png khaki-olive, cards/Panzer.png blue-grey) and battle clips (D4)
    bt7: { body: 0x7b7459, light: 0x8f876a, dark: 0x645e49, track: 0x4d493d, trackDark: 0x302e28, wheel: 0x45423a, hub: 0x8a8370, barrel: 0x37352f, stripe: 0xf2efe6, grille: 0x4c4839 },
    panzer: { body: 0x626a6d, light: 0x777f82, dark: 0x4f5659, track: 0x45474a, trackDark: 0x2b2c2e, wheel: 0x4d5053, hub: 0x878d90, barrel: 0x2e3032, stripe: 0xd83a3a, grille: 0x45494c },
    target: { body: 0x8c8f99, light: 0xa5a8b2, dark: 0x6f727c, track: 0x55585f, trackDark: 0x3a3c41, wheel: 0x606369, hub: 0xb0b3bb, barrel: 0x3a3b3f, stripe: 0xffffff, grille: 0x55585f },
  };

  // ---- D3 detail pass: playable tanks are built at FS = 0.05 m (2x finer than the old 0.1 m blocks) with the parts the
  // reference cards show: linked track belts, tyred road wheels, thin fenders with stowage (toolbox, spare links, jerry
  // cans, shovel), louvred engine deck, exhausts + tow hooks on the rear plate, headlights, driver hatch, rivets, and a
  // ribbed turret band. Outer dimensions, pivots and hit zones are unchanged (hull 2.6 x 3.4 m, turret ring at 1.0 m).
  const FS = 0.05;
  function trackSide(y, z, style) {
    const yc = y + 0.5, zc = z + 0.5;
    const inRR = (z0, z1, y0, y1, R) => {
      if (zc < z0 || zc > z1 || yc < y0 || yc > y1) return false;
      const cz = zc < z0 + R ? z0 + R : zc > z1 - R ? z1 - R : zc, cy = yc < y0 + R ? y0 + R : yc > y1 - R ? y1 - R : yc;
      return Math.hypot(zc - cz, yc - cy) <= R;
    };
    if (!inRR(1, 67, 0, 14, 6)) return null;
    const belt = !inRR(3, 65, 2, 12, 4);
    const wheels = style === "bt7" ? [[9.5, 6.5], [21, 6.5], [32.5, 6.5], [44, 6.5], [55.5, 6.5]] : [[10, 5.5], [19.6, 5.5], [29.2, 5.5], [38.8, 5.5], [48.4, 5.5], [58, 5.5]];
    const WR = style === "bt7" ? 5.3 : 4.2;
    let wheel = null;
    for (const [wz, wy] of wheels) { const d = Math.hypot(zc - wz, yc - wy); if (d <= WR) { wheel = { d, a: Math.atan2(yc - wy, zc - wz), R: WR }; break; } }
    if (!wheel && style !== "bt7") for (const rz of [18, 34, 50]) { const d = Math.hypot(zc - rz, yc - 11); if (d <= 1.5) wheel = { d, a: 0, R: 1.5, roller: true }; }
    const straight = zc > 7 && zc < 61;
    const link = straight ? Math.floor(z / 2) % 2 : Math.floor(y / 2) % 2;
    return { belt, wheel, link };
  }
  function buildHull(p, style) {
    const W = 52, H = 26, L = 68;
    const g = new Grid(W, H, L);
    const RUB = 0x2b2a26;
    // track belts + running gear (left x 0..11, right x 40..51; outer faces x 0 / 51)
    for (let z = 0; z < L; z++) for (let y = 0; y < 15; y++) {
      const t = trackSide(y, z, style); if (!t) continue;
      for (let x = 0; x < 12; x++) for (const side of [0, 1]) {
        const xx = side ? W - 1 - x : x, outer = x === 0, second = x === 1;
        let c = 0;
        if (t.belt) c = t.link ? p.track : p.trackDark;
        else if (t.wheel && (outer || second)) {
          const w = t.wheel;
          if (w.roller) c = outer ? p.wheel : p.trackDark;
          else if (w.d > w.R - 1.2) c = RUB;
          else if (w.d < 1.4) c = outer ? p.hub : p.wheel;
          else { const hole = w.d > 2.4 && w.d < 3.6 && Math.floor(((w.a + Math.PI) / (Math.PI * 2)) * 10) % 2 === 0; c = hole && outer ? p.trackDark : outer ? p.dark : p.wheel; }
        } else if (!outer) c = p.trackDark;
        if (c) {
          // link pins catch the light on the outer edge of the belt
          if (t.belt && outer && !t.link && (z + y) % 4 === 0) c = p.hub;
          g.set(xx, y, z, c);
        }
      }
    }
    // lower hull core between the tracks
    g.box(12, 2, 3, 40, 15, 65, p.dark);
    // fenders: one 5 cm plate over each track, mudguards bend down at both ends
    for (const [xa, xb] of [[0, 12], [40, 52]]) {
      g.box(xa, 14, 3, xb, 15, 64, p.body);
      g.box(xa, 13, 64, xb, 14, 66, p.body); g.box(xa, 12, 66, xb, 13, 67, p.body);
      g.box(xa, 13, 1, xb, 14, 3, p.body);
      const ex = xa === 0 ? 0 : 51; for (let z = 3; z < 64; z++) g.set(ex, 14, z, p.light);
    }
    // superstructure + glacis
    for (let z = 4; z < 67; z++) {
      const top = z < 56 ? 19 : Math.round(19 - (z - 56) * 0.75);
      const bot = z < 60 ? 15 : Math.min(top, 15);
      for (let x = 8; x < 44; x++) for (let y = bot; y < top; y++) g.set(x, y, z, y === top - 1 && z < 56 ? p.body : p.body);
      if (z >= 56) { const nb = 2 + Math.max(0, Math.round((z - 60) * 1.3)); for (let x = 12; x < 40; x++) for (let y = nb; y < Math.max(top, 15); y++) g.set(x, y, z, z >= 64 ? p.dark : p.body); }
    }
    // deck plate and edge highlight
    g.box(10, 19, 6, 42, 20, 55, p.body);
    for (let z = 6; z < 55; z++) { g.set(10, 19, z, p.light); g.set(41, 19, z, p.light); }
    // louvred engine deck (rear = -z)
    g.box(12, 20, 6, 40, 21, 26, p.body);
    for (let z = 7; z < 25; z++) for (let x = 14; x < 38; x++) g.set(x, 20, z, z % 2 ? p.light : p.grille);
    g.box(25, 20, 7, 27, 21, 25, p.body);
    // rear plate, exhausts, tow hooks
    g.box(10, 5, 2, 42, 19, 4, p.body);
    for (const ex of [17, 35]) for (let z = 0; z < 4; z++) for (let x = ex - 2; x <= ex + 2; x++) for (let y = 12; y <= 16; y++) {
      const d = Math.hypot(x + 0.5 - (ex + 0.5), y + 0.5 - 14.5); if (d <= 2.4) g.set(x, y, z, z === 0 && d < 1.2 ? 0x151411 : p.barrel);
    }
    for (const hx of [12, 38]) g.box(hx, 5, 0, hx + 2, 8, 2, p.barrel);
    // headlights on the glacis wings + driver hatch with vision slit
    for (const hx of [9, 39]) {
      g.box(hx, 19, 56, hx + 4, 22, 59, p.dark);
      g.box(hx + 1, 20, 59, hx + 3, 21, 60, 0xece3b0);
    }
    for (let z = 58; z < 64; z++) { const top = Math.round(19 - (z - 56) * 0.75); for (let x = 20; x < 32; x++) g.set(x, top, z, z === 61 && x > 22 && x < 29 ? 0x1c1c18 : p.dark); }
    g.box(34, Math.round(19 - (60 - 56) * 0.75), 60, 36, Math.round(19 - (60 - 56) * 0.75) + 1, 62, p.barrel); // bow MG
    // rivets along the superstructure sides
    for (let z = 8; z < 56; z += 6) { g.set(8, 17, z, p.light); g.set(43, 17, z, p.light); }
    // stowage on the exposed fender strips (x 0..7 / 44..51)
    g.box(1, 15, 34, 8, 19, 50, p.light); for (let z = 34; z < 50; z++) g.set(1, 17, z, p.dark); g.box(4, 19, 40, 6, 20, 44, p.dark); // toolbox + latch
    for (let z = 38; z < 56; z++) for (let x = 44; x < 51; x++) g.set(x, 15, z, Math.floor(z / 2) % 2 ? p.track : p.trackDark); // spare track links
    for (const jz of [8, 15]) { g.box(44, 15, jz, 51, 21, jz + 6, 0x585c40); g.box(46, 21, jz + 2, 49, 22, jz + 4, p.light); g.box(44, 18, jz, 51, 19, jz + 6, 0x4a4d36); } // jerry cans
    g.box(2, 15, 8, 4, 16, 26, 0x8a6a45); g.box(1, 15, 26, 6, 16, 31, p.hub); // shovel
    if (style !== "bt7") { g.box(10, 21, 30, 16, 22, 54, p.dark); g.box(36, 21, 30, 42, 22, 54, p.dark); } // Panzer side boxes on the deck edge
    return g;
  }
  function buildTurret(p, style) {
    const g = new Grid(36, 17, 38), c = 18;
    const shade = 0xd6d2c4;
    for (let x = 0; x < 36; x++) for (let z = 0; z < 38; z++) for (let y = 0; y < 13; y++) {
      const dx = x + 0.5 - c, dz = z + 0.5 - c;
      if (style === "panzer") {
        const inset = y >= 10 ? 1 : 0, front = dz > 0 ? dz * 0.12 : 0;
        if (y >= 2 && Math.abs(dx) <= 12.5 - inset - front && dz >= -12 + inset && dz <= 13 - inset) g.set(x, y, z, y === 7 ? p.stripe : y >= 11 ? p.light : p.body);
        else if (y < 2 && Math.hypot(dx, dz) <= 12) g.set(x, y, z, p.dark);
      } else {
        const r = y < 2 ? 14 : y >= 11 ? 13.6 : 15.2;
        const d = Math.hypot(dx, dz); if (d > r) continue;
        let col = y < 2 ? p.dark : y >= 11 ? p.light : p.body;
        if (y >= 6 && y <= 10) col = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (Math.PI * 2)) * 56) % 2 ? p.stripe : shade; // ribbed band
        g.set(x, y, z, col);
      }
    }
    if (style === "panzer") {
      g.box(10, 3, 2, 26, 11, 6, p.body); g.box(10, 7, 2, 26, 8, 6, p.dark); // rear stowage bin
      for (const sx of [6, 29]) g.box(sx, 4, 16, sx + 1, 10, 23, p.dark); // side hatches
      for (let x = 0; x < 36; x++) for (let z = 0; z < 38; z++) for (let y = 13; y < 16; y++) { const d = Math.hypot(x + 0.5 - 18, z + 0.5 - 10); if (d <= 4.5) g.set(x, y, z, y === 14 && Math.floor(((Math.atan2(z - 10, x - 18) + Math.PI) / (Math.PI * 2)) * 8) % 2 ? 0x1e1f20 : d > 3.2 ? p.body : p.dark); }
    } else {
      g.box(9, 3, 1, 27, 10, 5, p.body); g.box(9, 6, 1, 27, 7, 5, p.dark); // rear bustle
      for (let x = 0; x < 36; x++) for (let z = 0; z < 38; z++) { const d = Math.hypot((x + 0.5 - 13) / 1.2, z + 0.5 - 14); if (d <= 4.2) g.set(x, 13, z, d > 3 ? p.body : p.dark); }
      g.box(12, 14, 13, 15, 15, 15, p.hub); // hatch handle
      g.box(22, 13, 12, 26, 14, 17, p.dark);
      g.box(24, 13, 22, 26, 16, 24, p.barrel); g.set(24, 15, 23, 0x9fc6d6); // periscope + glass
    }
    return g;
  }
  function buildBarrel(p, style) {
    const len = style === "panzer" ? 48 : 44;
    const g = new Grid(10, 10, len);
    const tube = (z0, z1, r, col) => { for (let z = z0; z < z1; z++) for (let x = 0; x < 10; x++) for (let y = 0; y < 10; y++) if (Math.hypot(x + 0.5 - 5, y + 0.5 - 5) <= r) g.set(x, y, z, col); };
    g.box(0, 1, 0, 10, 9, 6, p.dark); g.box(1, 0, 0, 9, 10, 6, p.dark); // mantlet
    tube(6, 10, 3.3, p.dark); tube(10, len - 2, 2.3, p.barrel);
    if (style === "panzer") { g.box(1, 1, len - 6, 9, 9, len, p.barrel); g.box(1, 4, len - 4, 9, 6, len - 2, 0x1e201d); }
    else tube(len - 2, len, 2.8, p.barrel);
    g.set(4, 4, len - 1, 0x141412); g.set(5, 4, len - 1, 0x141412); g.set(4, 5, len - 1, 0x141412); g.set(5, 5, len - 1, 0x141412); // bore
    return { g, len };
  }
  function buildBullseye() {
    const g = new Grid(17, 17, 1);
    for (let x = 0; x < 17; x++) for (let y = 0; y < 17; y++) {
      const d = Math.hypot(x - 8, y - 8);
      if (d > 8.4) continue;
      const ring = Math.floor(d / 2.1);
      g.set(x, y, 0, ring % 2 === 0 ? 0xe23b3b : 0xffffff);
    }
    return g;
  }

  const MAT_CACHE = {};
  function mat() { return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04 }); }

  /** Creates a tank model. kind: 'bt7' | 'panzer' | 'target'. Model forward = +Z, origin at ground centre. */
  function makeTank(kind) {
    if (typeof kind === "string" && kind.startsWith("r:")) return makeRosterTank(kind.slice(2));
    const style = kind === "bt7" ? "bt7" : "panzer";
    const p = PALETTES[kind] || PALETTES.panzer;
    const root = new T.Group();
    const body = new T.Group(); root.add(body); // body tilts/bobs
    const material = mat();
    const hullG = buildHull(p, style);
    const hullOrigin = [-26 * FS, 0, -34 * FS];
    const hull = new T.Mesh(hullG.geometry(FS, hullOrigin, 0.03), material);
    hull.castShadow = true; hull.receiveShadow = true;
    body.add(hull);
    const turretPivot = new T.Group(); turretPivot.position.set(0, 1.0, -0.2); body.add(turretPivot);
    const turG = buildTurret(p, style);
    const turOrigin = [-18 * FS, 0, -18 * FS];
    const turret = new T.Mesh(turG.geometry(FS, turOrigin, 0.03), material);
    turret.castShadow = true; turret.receiveShadow = true;
    turretPivot.add(turret);
    const barrelPivot = new T.Group(); barrelPivot.position.set(0, 0.3, 0.62); turretPivot.add(barrelPivot);
    const bb = buildBarrel(p, style);
    const barOrigin = [-5 * FS, -5 * FS, 0];
    const barrel = new T.Mesh(bb.g.geometry(FS, barOrigin, 0.03), material);
    barrel.castShadow = true;
    const recoil = new T.Group(); recoil.add(barrel); barrelPivot.add(recoil);
    const muzzle = new T.Object3D(); muzzle.position.set(0, 0, bb.len * FS); recoil.add(muzzle);
    let bull = null;
    if (kind === "target") {
      bull = new T.Mesh(buildBullseye().geometry(0.09, [-8.5 * 0.09, 0, 0]), mat());
      bull.position.set(0, 1.05, 1.55);
      bull.castShadow = true;
      body.add(bull);
      barrel.visible = false;
    }
    const parts = { hull: { grid: hullG, mesh: hull, origin: hullOrigin }, turret: { grid: turG, mesh: turret, origin: turOrigin }, barrel: { grid: bb.g, mesh: barrel, origin: barOrigin } };
    return {
      kind, root, body, turretPivot, barrelPivot, recoil, muzzle, material, parts, bull,
      // local-space zone boxes (metres): tracks Normal, hull Strong, turret Weak
      zones: [
        { zone: "turret", min: [-0.8, 1.0, -1.0], max: [0.8, 1.75, 0.6] },
        { zone: "track", min: [-1.3, 0, -1.7], max: [-0.7, 0.75, 1.7] },
        { zone: "track", min: [0.7, 0, -1.7], max: [1.3, 0.75, 1.7] },
        { zone: "hull", min: [-1.25, 0.2, -1.7], max: [1.25, 1.1, 1.7] },
      ],
      carve(partName, localPoint, r) {
        const part = parts[partName];
        if (!part) return [];
        const removed = part.grid.carve((localPoint.x - part.origin[0]) / FS, (localPoint.y - part.origin[1]) / FS, (localPoint.z - part.origin[2]) / FS, r / FS);
        if (removed.length) { part.mesh.geometry.dispose(); part.mesh.geometry = part.grid.geometry(FS, part.origin, 0.03); }
        return removed;
      },
    };
  }

  // ----------------------------------------------------------------- hangar roster silhouettes (locked tanks, A)
  // Parametric voxel tanks so every one of the 29 roster entries has its own readable shape in the carousel.
  // era: w = WW2 (open road wheels), c = cold war (partial skirts, bore evacuator), m = modern (full skirts, wedge turret, antennas)
  const SHAPES = {
    sherman: { era: "w", L: 32, W: 24, H: 10, tur: "round", tr: 7, th: 7, bl: 16 }, matilda: { era: "w", L: 30, W: 24, H: 11, tur: "box", tr: 6, th: 6, bl: 11, skirt: 1 },
    panzer4: { era: "w", L: 33, W: 24, H: 9, tur: "box", tr: 7, th: 6, bl: 20 }, t34: { era: "w", L: 33, W: 26, H: 8, tur: "hex", tr: 7, th: 6, bl: 18, slope: 1 },
    churchill: { era: "w", L: 40, W: 26, H: 11, tur: "box", tr: 6, th: 6, bl: 15, skirt: 1 }, cromwell: { era: "w", L: 33, W: 25, H: 9, tur: "box", tr: 7, th: 7, bl: 17 },
    tiger: { era: "w", L: 38, W: 30, H: 10, tur: "box", tr: 9, th: 7, bl: 26 }, chinu: { era: "w", L: 31, W: 24, H: 9, tur: "hex", tr: 7, th: 6, bl: 18 },
    kv2: { era: "w", L: 36, W: 28, H: 9, tur: "tall", tr: 9, th: 13, bl: 12, fat: 1 }, tiger2: { era: "w", L: 40, W: 30, H: 10, tur: "wedge", tr: 9, th: 7, bl: 30, slope: 1 },
    t26e5: { era: "c", L: 38, W: 30, H: 10, tur: "round", tr: 9, th: 7, bl: 26 }, is3: { era: "c", L: 38, W: 30, H: 8, tur: "dome", tr: 10, th: 6, bl: 28, slope: 1 },
    type61: { era: "c", L: 36, W: 28, H: 9, tur: "round", tr: 8, th: 7, bl: 26 }, centurion: { era: "c", L: 40, W: 30, H: 10, tur: "box", tr: 9, th: 7, bl: 28, skirt: 1 },
    m41a1: { era: "c", L: 36, W: 28, H: 9, tur: "wedge", tr: 9, th: 6, bl: 28 }, t55: { era: "c", L: 38, W: 30, H: 8, tur: "dome", tr: 10, th: 6, bl: 30 },
    leopard: { era: "c", L: 40, W: 30, H: 9, tur: "round", tr: 9, th: 6, bl: 32, skirt: 1 }, m60: { era: "c", L: 42, W: 32, H: 10, tur: "round", tr: 10, th: 7, bl: 30 },
    t72: { era: "m", L: 40, W: 32, H: 8, tur: "dome", tr: 10, th: 6, bl: 34 }, merkava: { era: "m", L: 44, W: 32, H: 10, tur: "long", tr: 9, th: 5, bl: 34 },
    mbt70: { era: "m", L: 42, W: 32, H: 8, tur: "wedge", tr: 10, th: 6, bl: 34 }, abrams: { era: "m", L: 44, W: 34, H: 9, tur: "slab", tr: 11, th: 6, bl: 34 },
    t90m: { era: "m", L: 42, W: 32, H: 8, tur: "wedge", tr: 10, th: 6, bl: 36 }, k2: { era: "m", L: 44, W: 34, H: 9, tur: "slab", tr: 11, th: 6, bl: 36 },
    leopard2: { era: "m", L: 46, W: 34, H: 9, tur: "wedge", tr: 11, th: 7, bl: 38 }, kf51: { era: "m", L: 46, W: 34, H: 10, tur: "slab", tr: 12, th: 7, bl: 38 },
    abramsx: { era: "m", L: 46, W: 34, H: 9, tur: "slab", tr: 12, th: 6, bl: 36 },
  };
  const RP = { body: 0x6d7360, light: 0x828a72, dark: 0x555a4a, track: 0x45474a, trackDark: 0x2b2c2e, wheel: 0x4d5053, hub: 0x878d90, barrel: 0x3a3c38, stripe: 0x8a8f7a, grille: 0x4a4e42 };
  function makeRosterTank(id) {
    const S = SHAPES[id] || SHAPES.sherman, p = RP, L = S.L, W = S.W, H = S.H, tw = 6;
    const g = new Grid(W, H + 2, L);
    for (const [xa, xb] of [[0, tw], [W - tw, W]]) {
      g.box(xa, 0, 1, xb, 6, L - 1, p.track); g.box(xa, 1, 0, xb, 5, L, p.track);
      for (let z = 1; z < L - 1; z += 2) for (let x = xa; x < xb; x++) g.set(x, 5, z, p.trackDark);
      const xo = xa === 0 ? 0 : xb - 1;
      if (S.era === "w" && !S.skirt) for (let wz = 4; wz < L - 3; wz += 6) for (let y = 1; y <= 4; y++) for (let z = wz - 2; z <= wz + 2; z++) { const d = Math.hypot(y - 2.5, z - wz); if (d <= 2.3) g.set(xo, y, z, d < 1 ? p.hub : p.wheel); }
    }
    const skirtH = S.era === "m" ? 2 : S.era === "c" || S.skirt ? 4 : 6;
    if (S.era !== "w" || S.skirt) { g.box(0, skirtH, 1, 1, 7, L - 2, p.dark); g.box(W - 1, skirtH, 1, W, 7, L - 2, p.dark); }
    g.box(tw, 2, 2, W - tw, H - 1, L - 2, p.dark);
    g.box(1, 6, 1, W - 1, H - 1, L - 1, p.body);
    if (S.slope || S.era === "m") for (let z = L - 7; z < L; z++) { const cut = z - (L - 7); for (let y = H - 1 - Math.ceil(cut / 2); y < H - 1; y++) for (let x = 1; x < W - 1; x++) g.set(x, y, z, 0); }
    for (let z = 3; z < 9; z += 2) g.box(tw + 2, H - 1, z, W - tw - 2, H, z + 1, p.grille);
    const hull = g;
    // turret
    const TR = S.tr, TH = S.th, TL = S.tur === "long" ? TR * 2 + 8 : TR * 2 + 2, TWd = S.tur === "slab" || S.tur === "wedge" ? TR * 2 + 4 : TR * 2 + 2;
    const tg = new Grid(TWd, TH + 3, TL);
    const cx = TWd / 2, cz = TL / 2;
    for (let x = 0; x < TWd; x++) for (let z = 0; z < TL; z++) for (let y = 0; y < TH; y++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz, u = y / TH;
      let in_ = false;
      if (S.tur === "round") in_ = Math.hypot(dx, dz) <= TR - (y >= TH - 2 ? 1.2 : 0);
      else if (S.tur === "dome") in_ = Math.hypot(dx, dz * 0.9) <= TR * Math.sqrt(Math.max(0, 1 - u * u * 0.85));
      else if (S.tur === "box" || S.tur === "tall") in_ = Math.abs(dx) <= TR - (y >= TH - 1 ? 1 : 0) && Math.abs(dz) <= TR - (y >= TH - 1 ? 1 : 0);
      else if (S.tur === "hex") in_ = Math.abs(dx) + Math.abs(dz) * 0.45 <= TR + 1 - u * 2 && Math.abs(dz) <= TR;
      else if (S.tur === "wedge") in_ = Math.abs(dx) <= TR + 1 - Math.max(0, dz) * 0.55 - u && Math.abs(dz) <= TR;
      else if (S.tur === "slab") in_ = Math.abs(dx) <= TR + 1 - Math.max(0, dz - TR * 0.3) * 0.9 && Math.abs(dz) <= TR;
      else if (S.tur === "long") in_ = Math.abs(dx) <= TR - Math.max(0, dz - TR) * 0.6 && Math.abs(dz) <= TL / 2 - 0.5;
      if (in_) tg.set(x, y, z, y === TH - 1 ? p.light : p.body);
    }
    const hx = Math.floor(cx) - 2, hz = Math.floor(cz) - 3;
    tg.box(hx, TH, hz, hx + 3, TH + 1, hz + 3, p.dark);
    if (S.era === "m") { tg.box(1, TH, 1, 2, TH + 3, 2, p.barrel); tg.box(TWd - 2, TH, 1, TWd - 1, TH + 2, 2, p.barrel); tg.box(TWd - 6, TH, TL - 6, TWd - 3, TH + 2, TL - 3, p.dark); }
    // barrel
    const bl = S.bl, bg = new Grid(5, 5, bl + 4);
    bg.box(0, 0, 0, 5, 5, 3, p.dark); bg.box(1, 1, 3, 4, 4, bl + 4, p.barrel);
    if (S.era !== "w") bg.box(0, 0, Math.floor(bl * 0.55), 5, 5, Math.floor(bl * 0.55) + 3, p.barrel); // bore evacuator / sleeve
    else bg.box(0, 0, bl + 1, 5, 5, bl + 4, p.barrel);
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const material = mat();
    const k = 36 / Math.max(36, L) * 1.0; // keep long hulls inside the turntable frame
    const sz = VS * k;
    const hullMesh = new T.Mesh(hull.geometry(sz, [-W / 2 * sz, 0, -L / 2 * sz]), material); body.add(hullMesh);
    const turretPivot = new T.Group(); turretPivot.position.set(0, (H - 1) * sz, (S.tur === "long" ? -0.35 : -0.15)); body.add(turretPivot);
    const turret = new T.Mesh(tg.geometry(sz, [-cx * sz, 0, -cz * sz]), material); turretPivot.add(turret);
    const barrelPivot = new T.Group(); barrelPivot.position.set(0, Math.min(TH - 2, 4) * sz, (cz - (S.tur === "long" ? 4 : 1)) * sz); turretPivot.add(barrelPivot);
    const barrel = new T.Mesh(bg.geometry(sz, [-2.5 * sz, -2.5 * sz, 0]), material); const recoil = new T.Group(); recoil.add(barrel); barrelPivot.add(recoil);
    const muzzle = new T.Object3D(); muzzle.position.set(0, 0, (bl + 4) * sz); recoil.add(muzzle);
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { kind: "r:" + id, root, body, turretPivot, barrelPivot, recoil, muzzle, material, parts: {}, zones: [], carve: () => [] };
  }

  /** Concrete jersey barrier (grey-blue, ref tutorial island). */
  function makeBarrier() {
    const g = new Grid(30, 10, 6);
    for (let y = 0; y < 10; y++) { const inset = y < 3 ? 0 : y < 6 ? 1 : 2; g.box(0, y, inset, 30, y + 1, 6 - inset, y % 3 === 0 ? 0x7b7f97 : 0x8f93ab); }
    g.box(4, 10 - 1, 2, 6, 10, 4, 0x55586a); g.box(24, 9, 2, 26, 10, 4, 0x55586a);
    const m = new T.Mesh(g.geometry(0.1, [-1.5, 0, -0.3]), mat());
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  global.Voxel = { meshVoxels, Grid, makeTank, makeBarrier, hash3, VS, PALETTES };
})(window);
