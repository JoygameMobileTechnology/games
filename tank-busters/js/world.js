/* 3D world: destructible voxel islands baked from the rip scenes (maps/*.js), instanced rip props, animated water with
   flooding foam, sky dome, particle/debris FX, aim trajectory ribbons and the camera rig. Rendering only — rules live in battle.js. */
(function (global) {
  "use strict";
  const T = global.THREE;
  const V = global.Voxel;

  // ---------------------------------------------------------------- helpers
  function rng(seed) {
    let s = seed >>> 0 || 1;
    const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (a, b) => a + (b - a) * f();
    f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  }

  // ---------------------------------------------------------------- terrain
  // Destructible voxel heightfield baked from the rip island scenes (maps/*.js, .work/bake.py). 0.25 m voxels.
  const CH = 32;
  const DIRT = [0x7b4a2b, 0x6b3e22, 0x875536, 0x5e361d];
  function rld(b64, n) {
    const bin = atob(b64), out = new Uint8Array(n);
    let o = 0;
    for (let i = 0; i < bin.length; i += 2) { const len = bin.charCodeAt(i), v = bin.charCodeAt(i + 1); out.fill(v, o, o + len); o += len; }
    return out;
  }
  const lin = new T.Color();
  /** D4 calm look: lift the crushed darks of the rip palette and pull saturation slightly toward luma (ref terrain reads soft). */
  function soften(hex) {
    let r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255;
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    r = r * 0.92 + l * 0.08; g = g * 0.92 + l * 0.08; b = b * 0.92 + l * 0.08;
    const f = (v) => Math.round(255 * (0.14 + 0.86 * v / 255));
    return (f(r) << 16) | (f(g) << 8) | f(b);
  }
  class Terrain {
    constructor(scene) {
      this.scene = scene;
      this.group = new T.Group(); scene.add(this.group);
      this.material = new T.MeshLambertMaterial({ vertexColors: true });
      this.chunks = new Map();
      this.dirty = new Set();
      this.vx = 0.25; this.nx = 1; this.nz = 1; this.x0 = 0; this.z0 = 0; this.ymin = -12;
      this.h = new Int16Array(1); this.top = new Uint8Array(1); this.side = new Uint8Array(1); this.carved = new Uint8Array(1);
      this.maskData = new Uint8Array(4);
      this.maskTex = new T.DataTexture(this.maskData, 1, 1, T.RGBAFormat);
      this.buf = { p: new Float32Array(1 << 18), n: new Int8Array(1 << 18), c: new Uint8Array(1 << 18) };
      this.version = 0;
    }
    load(m) {
      this.clear();
      const n = m.nx * m.nz;
      Object.assign(this, { vx: m.vx, nx: m.nx, nz: m.nz, x0: m.x0, z0: m.z0, ymin: m.ymin });
      const hb = rld(m.h, n);
      this.h = new Int16Array(n); for (let i = 0; i < n; i++) this.h[i] = hb[i] + m.ymin;
      this.top = rld(m.t, n); this.side = rld(m.s, n); this.carved = new Uint8Array(n);
      const pal = m.pal.concat(DIRT);
      this.dirt0 = m.pal.length; this.palHex = pal;
      this.pal = new Uint8Array(pal.length * 3);
      pal.forEach((hex, i) => { lin.setHex(soften(hex)); this.pal[i * 3] = Math.round(lin.r * 255); this.pal[i * 3 + 1] = Math.round(lin.g * 255); this.pal[i * 3 + 2] = Math.round(lin.b * 255); });
      // grass-topped columns get a green lip on their cliff side (ref ModulRock textures)
      this.grassy = new Uint8Array(pal.length);
      pal.forEach((hex, i) => { const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255; this.grassy[i] = g > r * 1.08 && g > b * 1.25 ? 1 : 0; });
      this.maskData = new Uint8Array(n * 4);
      this.maskTex.dispose();
      this.maskTex = new T.DataTexture(this.maskData, this.nx, this.nz, T.RGBAFormat);
      this.maskTex.magFilter = T.LinearFilter; this.maskTex.minFilter = T.LinearFilter;
      this.rebuildAll();
    }
    idx(x, z) { return x + z * this.nx; }
    colOf(wx, wz) { return [Math.floor((wx - this.x0) / this.vx), Math.floor((wz - this.z0) / this.vx)]; }
    topAt(x, z) { if (x < 0 || z < 0 || x >= this.nx || z >= this.nz) return this.ymin; return this.h[x + z * this.nx]; }
    heightAt(wx, wz) { const [x, z] = this.colOf(wx, wz); return this.topAt(x, z) * this.vx; }
    /** Highest of the nearby columns (tanks rest on the highest support under their contact point). */
    supportAt(wx, wz) {
      const [x, z] = this.colOf(wx - this.vx / 2, wz - this.vx / 2);
      return Math.max(this.topAt(x, z), this.topAt(x + 1, z), this.topAt(x, z + 1), this.topAt(x + 1, z + 1)) * this.vx;
    }
    clear() {
      for (const m of this.chunks.values()) { this.group.remove(m); m.geometry.dispose(); }
      this.chunks.clear(); this.dirty.clear();
    }
    rebuildAll() {
      for (let cx = 0; cx < Math.ceil(this.nx / CH); cx++) for (let cz = 0; cz < Math.ceil(this.nz / CH); cz++) this.dirty.add(cx + cz * 1024);
      this.flush();
    }
    markDirty(x, z) {
      for (const [dx, dz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const cx = Math.floor((x + dx) / CH), cz = Math.floor((z + dz) / CH);
        if (cx >= 0 && cz >= 0) this.dirty.add(cx + cz * 1024);
      }
    }
    flush() {
      if (!this.dirty.size) return;
      for (const key of this.dirty) {
        const cx = key % 1024, cz = Math.floor(key / 1024);
        if (cx * CH >= this.nx || cz * CH >= this.nz) continue;
        const old = this.chunks.get(key);
        if (old) { this.group.remove(old); old.geometry.dispose(); this.chunks.delete(key); }
        const g = this.meshChunk(cx, cz);
        if (!g) continue;
        const mesh = new T.Mesh(g, this.material);
        mesh.receiveShadow = true; mesh.castShadow = true; mesh.matrixAutoUpdate = false;
        this.group.add(mesh);
        this.chunks.set(key, mesh);
      }
      this.dirty.clear();
      this.version++;
    }
    grow(need) {
      const b = this.buf;
      if (b.p.length >= need * 3) return;
      let len = b.p.length; while (len < need * 3) len *= 2;
      const p = new Float32Array(len), n = new Int8Array(len), c = new Uint8Array(len);
      p.set(b.p); n.set(b.n); c.set(b.c);
      this.buf = { p, n, c };
    }
    /** Column mesher: top quad per column + side runs down to the lower neighbour. Per-voxel colour on top/lip, 2-voxel strata below. */
    meshChunk(cx, cz) {
      const { nx, nz, vx, x0, z0, ymin, h, top, side, carved, pal, grassy, dirt0 } = this;
      const xa = cx * CH, xb = Math.min(nx, xa + CH), za = cz * CH, zb = Math.min(nz, za + CH);
      let v = 0;
      const self = this;
      let P = this.buf.p, N = this.buf.n, C = this.buf.c;
      function quad(ax, ay, az, bx, by, bz, cx_, cy, cz_, dx, dy, dz, nxx, nyy, nzz, r, g, b) {
        if ((v + 6) * 3 > P.length) { self.grow(v + 6 + 4096); P = self.buf.p; N = self.buf.n; C = self.buf.c; }
        const pts = [ax, ay, az, bx, by, bz, cx_, cy, cz_, ax, ay, az, cx_, cy, cz_, dx, dy, dz];
        for (let k = 0; k < 6; k++) {
          const o = (v + k) * 3;
          P[o] = pts[k * 3]; P[o + 1] = pts[k * 3 + 1]; P[o + 2] = pts[k * 3 + 2];
          N[o] = nxx; N[o + 1] = nyy; N[o + 2] = nzz;
          C[o] = r; C[o + 1] = g; C[o + 2] = b;
        }
        v += 6;
      }
      const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let z = za; z < zb; z++) for (let x = xa; x < xb; x++) {
        const i = x + z * nx, hh = h[i];
        if (hh <= ymin) continue;
        const cv = carved[i];
        const hs = V.hash3(x, hh, z);
        const ti = cv ? dirt0 + ((hs * 4) | 0) : top[i];
        const si = cv ? dirt0 + (((hs * 7) | 0) % 4) : side[i];
        const jit = 1 + (hs - 0.5) * 0.05, chk = ((x + z) & 1) ? 1 : 0.975;
        let r = pal[ti * 3], g = pal[ti * 3 + 1], b = pal[ti * 3 + 2];
        const k = jit * chk;
        const X0 = x0 + x * vx, X1 = X0 + vx, Z0 = z0 + z * vx, Z1 = Z0 + vx, Y = hh * vx;
        quad(X0, Y, Z1, X1, Y, Z1, X1, Y, Z0, X0, Y, Z0, 0, 127, 0, Math.min(255, r * k), Math.min(255, g * k), Math.min(255, b * k));
        const lip = !cv && grassy[ti];
        for (let d = 0; d < 4; d++) {
          const ddx = DIRS[d][0], ddz = DIRS[d][1];
          const xn = x + ddx, zn = z + ddz;
          const nh = (xn < 0 || zn < 0 || xn >= nx || zn >= nz) ? ymin : h[xn + zn * nx];
          if (nh >= hh) continue;
          const lo = Math.max(nh, ymin);
          const fs = ddx ? 0.9 : 0.95;
          let y = hh - 1;
          while (y >= lo) {
            const band = hh - y <= 3 ? 1 : 2;
            const yb = Math.max(lo, y - band + 1);
            let cr, cg, cb;
            if (y === hh - 1 && lip) { cr = r * 0.88; cg = g * 0.88; cb = b * 0.88; }
            else {
              const s = fs * (1 - ((y >> 1) & 1) * 0.04) * (1 + (V.hash3(x * 3 + d, y, z) - 0.5) * 0.05) * (y * vx < 0.15 ? 0.86 : 1);
              cr = pal[si * 3] * s; cg = pal[si * 3 + 1] * s; cb = pal[si * 3 + 2] * s;
            }
            cr = Math.min(255, cr); cg = Math.min(255, cg); cb = Math.min(255, cb);
            const Ya = yb * vx, Yb = (y + 1) * vx;
            if (ddx === 1) quad(X1, Ya, Z1, X1, Ya, Z0, X1, Yb, Z0, X1, Yb, Z1, 127, 0, 0, cr, cg, cb);
            else if (ddx === -1) quad(X0, Ya, Z0, X0, Ya, Z1, X0, Yb, Z1, X0, Yb, Z0, -127, 0, 0, cr, cg, cb);
            else if (ddz === 1) quad(X0, Ya, Z1, X1, Ya, Z1, X1, Yb, Z1, X0, Yb, Z1, 0, 0, 127, cr, cg, cb);
            else quad(X1, Ya, Z0, X0, Ya, Z0, X0, Yb, Z0, X1, Yb, Z0, 0, 0, -127, cr, cg, cb);
            y = yb - 1;
          }
        }
      }
      if (!v) return null;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(P.slice(0, v * 3), 3));
      g.setAttribute("normal", new T.BufferAttribute(N.slice(0, v * 3), 3, true));
      g.setAttribute("color", new T.BufferAttribute(C.slice(0, v * 3), 3, true));
      g.computeBoundingSphere();
      return g;
    }
    updateMask() {
      // land mask blurred -> shoreline foam + shallow tint in the water shader
      const { nx, nz, h, vx } = this, n = nx * nz;
      const a = new Float32Array(n), b = new Float32Array(n);
      for (let i = 0; i < n; i++) { const y = h[i] * vx; a[i] = y > -0.25 ? 1 : y > -1.2 ? 0.45 : 0; }
      const R = 4;
      for (let pass = 0; pass < 2; pass++) {
        for (let z = 0; z < nz; z++) { let s = 0; const row = z * nx; for (let x = -R; x <= R; x++) s += a[row + Math.min(nx - 1, Math.max(0, x))]; for (let x = 0; x < nx; x++) { b[row + x] = s / (2 * R + 1); s += a[row + Math.min(nx - 1, x + R + 1)] - a[row + Math.max(0, x - R)]; } }
        for (let x = 0; x < nx; x++) { let s = 0; for (let z = -R; z <= R; z++) s += b[Math.min(nz - 1, Math.max(0, z)) * nx + x]; for (let z = 0; z < nz; z++) { a[z * nx + x] = s / (2 * R + 1); s += b[Math.min(nz - 1, z + R + 1) * nx + x] - b[Math.max(0, z - R) * nx + x]; } }
      }
      const m = this.maskData;
      for (let i = 0; i < n; i++) { m[i * 4] = Math.round(a[i] * 255); m[i * 4 + 1] = h[i] * vx > -0.25 ? 255 : 0; m[i * 4 + 3] = 255; }
      this.maskTex.needsUpdate = true;
    }
    /** Spherical crater. Returns removed voxel colours (for debris). Voxels never return. */
    crater(wx, wy, wz, r) {
      const removed = [];
      const { vx, nx, nz, ymin, h, pal } = this;
      const [cx, cz] = this.colOf(wx, wz);
      const rc = Math.ceil(r / vx) + 1;
      let shore = false;
      for (let x = cx - rc; x <= cx + rc; x++) for (let z = cz - rc; z <= cz + rc; z++) {
        if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
        const px = this.x0 + (x + 0.5) * vx, pz = this.z0 + (z + 0.5) * vx;
        const d2 = (px - wx) ** 2 + (pz - wz) ** 2;
        if (d2 > r * r) continue;
        const depth = Math.sqrt(r * r - d2);
        const bottom = Math.max(ymin, Math.floor((wy - depth) / vx + 0.5));
        const i = x + z * nx;
        if (h[i] <= bottom) continue;
        if (h[i] * vx > wy + depth + 2.5) continue; // impact far below a tall wall top: notch only the face
        const ti = this.carved[i] ? this.dirt0 : this.top[i], si = this.side[i];
        for (let y = bottom; y < h[i] && removed.length < 160; y += 2) {
          if (V.hash3(x, y, z) > 0.6) continue;
          const ci = y >= h[i] - 1 ? ti : si;
          removed.push({ c: this.palHex[ci], x: px, y: (y + 0.5) * vx, z: pz });
        }
        h[i] = bottom;
        this.carved[i] = 1;
        if (bottom * vx < 0.5) shore = true;
        this.markDirty(x, z);
      }
      this.flush();
      if (shore) this.updateMask();
      return removed;
    }
    /** Segment vs heightfield (marching). Returns {t, point} or null. */
    raySegment(a, b) {
      const steps = Math.ceil(a.distanceTo(b) / (this.vx * 0.6)) + 1;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
        if (y < this.heightAt(x, z)) return { t, point: new T.Vector3(x, y, z) };
      }
      return null;
    }
  }

  // ---------------------------------------------------------------- particles
  const PVERT = `attribute float size; attribute vec4 pcolor; varying vec4 vC; uniform float scale;
    void main(){ vC = pcolor; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
  const PFRAG = `varying vec4 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.18, r); if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, vC.a * a); }`;
  class Particles {
    constructor(scene, cap, additive) {
      this.cap = cap; this.n = 0;
      this.p = []; // particle objects
      const g = new T.BufferGeometry();
      this.pos = new Float32Array(cap * 3); this.col = new Float32Array(cap * 4); this.size = new Float32Array(cap);
      g.setAttribute("position", new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute("pcolor", new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage));
      g.setAttribute("size", new T.BufferAttribute(this.size, 1).setUsage(T.DynamicDrawUsage));
      this.mat = new T.ShaderMaterial({ uniforms: { scale: { value: 400 } }, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending });
      this.points = new T.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = additive ? 12 : 11;
      scene.add(this.points);
    }
    add(o) {
      if (this.p.length >= this.cap) this.p.shift();
      this.p.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: 0, max: o.life || 1, s0: o.s0 || 1, s1: o.s1 ?? o.s0 ?? 1, c0: o.c0 || [1, 1, 1], c1: o.c1 || o.c0 || [1, 1, 1], a0: o.a0 ?? 1, a1: o.a1 ?? 0, g: o.g || 0, drag: o.drag || 0 });
    }
    update(dt) {
      const arr = this.p;
      let w = 0;
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        q.life += dt;
        if (q.life >= q.max) continue;
        q.vy -= q.g * dt;
        const dr = Math.max(0, 1 - q.drag * dt);
        q.vx *= dr; q.vy *= dr; q.vz *= dr;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        arr[w++] = q;
      }
      arr.length = w;
    }
    sync() {
      const arr = this.p;
      const n = Math.min(arr.length, this.cap);
      for (let i = 0; i < n; i++) {
        const q = arr[i], u = q.life / q.max;
        this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z;
        this.col[i * 4] = q.c0[0] + (q.c1[0] - q.c0[0]) * u; this.col[i * 4 + 1] = q.c0[1] + (q.c1[1] - q.c0[1]) * u; this.col[i * 4 + 2] = q.c0[2] + (q.c1[2] - q.c0[2]) * u;
        this.col[i * 4 + 3] = q.a0 + (q.a1 - q.a0) * u;
        this.size[i] = q.s0 + (q.s1 - q.s0) * u;
      }
      const g = this.points.geometry;
      g.setDrawRange(0, n);
      g.attributes.position.needsUpdate = true; g.attributes.pcolor.needsUpdate = true; g.attributes.size.needsUpdate = true;
    }
    clear() { this.p.length = 0; }
  }

  class Debris {
    constructor(scene, cap) {
      this.cap = cap; this.items = [];
      this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.9 }), cap);
      this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.mesh.castShadow = true; this.mesh.frustumCulled = false;
      this.mesh.count = 0;
      scene.add(this.mesh);
      this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.s = new T.Vector3(); this.p = new T.Vector3(); this.c = new T.Color();
    }
    add(o) {
      if (this.items.length >= this.cap) this.items.shift();
      this.items.push({ x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 14, size: o.size || 0.25, c: o.c, life: 0, max: o.life || 2.2 });
    }
    update(dt, groundFn) {
      let w = 0;
      for (const d of this.items) {
        d.life += dt;
        if (d.life > d.max) continue;
        d.vy -= 16 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        d.rx += d.wx * dt; d.ry += d.wy * dt;
        const gy = Math.max(groundFn(d.x, d.z), -0.05);
        if (d.y < gy + d.size / 2) { d.y = gy + d.size / 2; d.vy = Math.abs(d.vy) * 0.3; d.vx *= 0.6; d.vz *= 0.6; d.wx *= 0.6; d.wy *= 0.6; }
        this.items[w++] = d;
      }
      this.items.length = w;
    }
    sync() {
      let i = 0;
      for (const d of this.items) {
        const k = d.life > d.max - 0.5 ? Math.max(0.01, (d.max - d.life) / 0.5) : 1;
        this.e.set(d.rx, d.ry, 0); this.q.setFromEuler(this.e); this.s.setScalar(d.size * k); this.p.set(d.x, d.y, d.z);
        this.m.compose(this.p, this.q, this.s);
        this.mesh.setMatrixAt(i, this.m);
        this.c.setHex(d.c); this.mesh.setColorAt(i, this.c);
        i++;
      }
      this.mesh.count = i;
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
    clear() { this.items.length = 0; }
  }

  // ---------------------------------------------------------------- water + sky
  function makeWater(terrain) {
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        time: { value: 0 }, mask: { value: terrain.maskTex },
        gridMin: { value: new T.Vector2() }, gridSize: { value: new T.Vector2(1, 1) },
        shallow: { value: new T.Color(0x3fd6e4) }, deep: { value: new T.Color(0x1a7fb0) }, haze: { value: new T.Color(0xc4e8f7) },
        camPos: { value: new T.Vector3() },
      },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float time; uniform sampler2D mask; uniform vec2 gridMin; uniform vec2 gridSize; uniform vec3 shallow; uniform vec3 deep; uniform vec3 haze; uniform vec3 camPos; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec2 uv = (vW.xz - gridMin) / gridSize;
          float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
          vec4 m = texture2D(mask, clamp(uv, 0.0, 1.0)) * inside;
          float land = m.r;
          float dist = length(vW.xz - camPos.xz);
          vec3 col = mix(deep, shallow, clamp(land * 1.6 + 0.15, 0.0, 1.0));
          float rip = n(vW.xz * 0.9 + vec2(time * 0.35, time * 0.2)) * n(vW.xz * 1.7 - vec2(time * 0.25, -time * 0.3));
          col += vec3(0.10, 0.14, 0.14) * smoothstep(0.32, 0.55, rip);
          float band = smoothstep(0.18, 0.34, land) * (1.0 - smoothstep(0.52, 0.72, land));
          float fn = n(vW.xz * 2.4 + vec2(time * 0.6, time * 0.4));
          float foam = band * smoothstep(0.35, 0.65, fn + 0.25 * sin(time * 2.2 + land * 18.0));
          col = mix(col, vec3(1.0), clamp(foam, 0.0, 0.9));
          float fogF = clamp((dist - 35.0) / 290.0, 0.0, 1.0) * 0.8;
          col = mix(col, haze, fogF);
          float alpha = mix(0.86, 0.95, 1.0 - land) ;
          gl_FragColor = vec4(col, alpha);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(500, 500, 1, 1), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0; mesh.renderOrder = 5;
    return mesh;
  }
  function makeSky() {
    // sky band 0..60 deg elevation, tiled 3x around (same px/deg on both axes) so cumulus read at the narrow aim FOV
    const W = 2048, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#3a94e0"); grd.addColorStop(0.45, "#55aae8"); grd.addColorStop(0.78, "#88c8f0"); grd.addColorStop(0.95, "#bde4f7"); grd.addColorStop(1, "#c8eaf8");
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // ref sky (D4): soft, flattened fair-weather clouds with a faint blue underside — low contrast so the playfield stays
    // the focus. Painted unfiltered on a layer, then composited with a single blur pass (cheap at boot).
    const r = rng(77);
    const layer = document.createElement("canvas"); layer.width = W; layer.height = H;
    const cg = layer.getContext("2d");
    const soft = (x, y, rx, ry, col, a) => {
      for (const ox of [-W, 0, W]) {
        cg.save(); cg.translate(x + ox, y); cg.scale(1, ry / rx);
        const rg = cg.createRadialGradient(0, 0, 0, 0, 0, rx);
        rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.55, `rgba(${col},${a * 0.6})`); rg.addColorStop(1, `rgba(${col},0)`);
        cg.fillStyle = rg; cg.beginPath(); cg.arc(0, 0, rx, 0, Math.PI * 2); cg.fill(); cg.restore();
      }
    };
    for (let k = 0; k < 60; k++) {
      const el = 2 + Math.pow(r(), 0.8) * 44, y = H * (1 - el / 60), sc = 0.45 + (el / 30) * 0.9;
      const cx = r() * W, w = (170 + r() * 300) * sc;
      for (let j = 0; j < 9; j++) {
        const u = (r() - 0.5) * 2, rx = w * (0.16 + r() * 0.14), ry = rx * (0.32 + r() * 0.18);
        soft(cx + u * w * 0.5, y + ry * 0.35, rx * 1.05, ry * 0.9, "176,206,232", 0.32);
        soft(cx + u * w * 0.5 - rx * 0.05, y - ry * 0.15, rx, ry, "255,255,255", 0.8);
      }
    }
    for (let k = 0; k < 14; k++) soft(r() * W, H * (1 - (14 + r() * 40) / 60), 160 + r() * 260, 10 + r() * 14, "255,255,255", 0.35); // high streaks
    g.filter = "blur(5px)"; g.drawImage(layer, 0, 0); g.filter = "none";
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(3, 1);
    // sampled by view direction (exact elevation mapping, no sphere-UV distortion)
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { map: { value: t }, color: { value: new T.Color(1, 1, 1) } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 color; varying vec3 vDir;
        void main(){ vec3 d = normalize(vDir); float u = atan(d.z, d.x) / 6.2831853 * 3.0; float v = clamp(asin(clamp(d.y, -1.0, 1.0)) / 1.0471976, 0.0, 1.0);
          gl_FragColor = vec4(texture2D(map, vec2(u, v)).rgb * color, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    t.repeat.set(1, 1); t.generateMipmaps = false; t.minFilter = T.LinearFilter;
    const m = new T.Mesh(new T.SphereGeometry(700, 32, 16), mat);
    m.renderOrder = -10;
    return m;
  }

  // ---------------------------------------------------------------- props (rip meshes, instanced)
  // Placement = rip scene transforms (bake.py). One InstancedMesh per mesh/texture pair; destroying a group zeroes its slots.
  const ripGeo = {}, ripMat = {};
  function b64f32(s) { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Float32Array(u8.buffer); }
  function ripGeometry(file) {
    if (ripGeo[file]) return ripGeo[file];
    const a = global.TB_MAP_ASSETS.meshes[file];
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(b64f32(a.p), 3));
    g.setAttribute("uv", new T.BufferAttribute(b64f32(a.u), 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const nm = g.attributes.normal.array; for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; // Unity winding -> computed normals point inward
    return (ripGeo[file] = g);
  }
  function ripMaterial(texFile, card) {
    const key = texFile + (card ? "|card" : "");
    if (ripMat[key]) return ripMat[key];
    const src = global.TB_MAP_ASSETS.texs[texFile];
    let map = null;
    if (src) { map = new T.TextureLoader().load(src); map.colorSpace = T.SRGBColorSpace; map.magFilter = T.NearestFilter; map.minFilter = card ? T.NearestFilter : T.NearestMipmapLinearFilter; map.generateMipmaps = !card; }
    const m = new T.MeshLambertMaterial({ map, color: map ? 0xffffff : 0x9a9a9a, alphaTest: card ? 0.45 : 0, side: card ? T.DoubleSide : T.FrontSide });
    return (ripMat[key] = m);
  }
  const ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const SOLID = { barrier: 1, container: 1, crate: 1, barrel: 1, pallet: 0, palm: 1, misc: 1 };
  const DEBRIS = { palm: [0x7a5a3a, 0x4f9a35, 0x3f7f2b, 0x8a6a45], container: [0x8a5a3a, 0x4f7a3a, 0x6b6b6b], crate: [0xb98a52, 0x8f6236, 0xd4a46a], barrel: [0x8d9298, 0x5f6368], barrier: [0x9aa0b4, 0x7b7f97], pallet: [0xb98a52, 0x8f6236], grass: [0x5fae44, 0x4c9a35], misc: [0x999999] };

  // ---------------------------------------------------------------- aim trajectory ribbons
  // PlayerTrajectoryPreviewView: Current / Previous / Reference LineRenderers with the Trajectory2 dash texture.
  const RIB_N = 90;
  class Ribbon {
    constructor(scene, tex, color, width, order) {
      const n = RIB_N;
      const g = new T.BufferGeometry();
      this.pos = new Float32Array(n * 2 * 3); this.tan = new Float32Array(n * 2 * 3); this.dist = new Float32Array(n * 2);
      const side = new Float32Array(n * 2), idx = [];
      for (let i = 0; i < n; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      g.setAttribute("position", new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute("tangent3", new T.BufferAttribute(this.tan, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute("dist", new T.BufferAttribute(this.dist, 1).setUsage(T.DynamicDrawUsage));
      g.setAttribute("side", new T.BufferAttribute(side, 1));
      g.setIndex(idx);
      this.mat = new T.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: true,
        uniforms: { map: { value: tex }, color: { value: new T.Color(color) }, width: { value: width }, period: { value: 1.05 }, len: { value: 50 }, fade: { value: 0.42 }, alpha: { value: 1 }, scroll: { value: 0 } },
        vertexShader: `attribute vec3 tangent3; attribute float dist; attribute float side; uniform float width; varying float vD; varying float vS;
          void main(){ vec3 p = (modelMatrix * vec4(position,1.0)).xyz; vec3 vd = normalize(cameraPosition - p); vec3 s = normalize(cross(tangent3, vd));
            float w = width * (0.04 + 0.0072 * length(cameraPosition - p)); p += s * side * w * 0.5; vD = dist; vS = side * 0.5 + 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0); }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 color; uniform float period; uniform float len; uniform float fade; uniform float alpha; uniform float scroll; varying float vD; varying float vS;
          void main(){ float u = fract((vD - scroll) / period) * 1.6; if (u > 1.0) discard; vec4 t = texture2D(map, vec2(u, vS));
            float f = 1.0 - smoothstep(len * (1.0 - fade), len, vD); f *= smoothstep(0.0, 0.6, vD);
            float a = t.a * f * alpha; if (a < 0.02) discard; vec3 c = mix(color, vec3(1.0), 0.22 * (1.0 - abs(vS - 0.5) * 2.0));
            gl_FragColor = vec4(c, a);
            #include <colorspace_fragment>
          }`,
      });
      this.mesh = new T.Mesh(g, this.mat);
      this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false;
      scene.add(this.mesh);
    }
    /** pts: array of Vector3 along the path. */
    set(pts) {
      const n = Math.min(RIB_N, pts.length);
      if (n < 2) { this.mesh.visible = false; return; }
      let d = 0;
      for (let i = 0; i < RIB_N; i++) {
        const k = Math.min(i, n - 1), p = pts[k];
        const q = pts[Math.min(n - 1, k + 1)], o = pts[Math.max(0, k - 1)];
        const tx = q.x - o.x, ty = q.y - o.y, tz = q.z - o.z, tl = Math.hypot(tx, ty, tz) || 1;
        if (i > 0 && i < n) d += Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y, p.z - pts[k - 1].z);
        for (let s = 0; s < 2; s++) {
          const j = i * 2 + s;
          this.pos[j * 3] = p.x; this.pos[j * 3 + 1] = p.y; this.pos[j * 3 + 2] = p.z;
          this.tan[j * 3] = tx / tl; this.tan[j * 3 + 1] = ty / tl; this.tan[j * 3 + 2] = tz / tl;
          this.dist[j] = d;
        }
      }
      const g = this.mesh.geometry;
      g.attributes.position.needsUpdate = true; g.attributes.tangent3.needsUpdate = true; g.attributes.dist.needsUpdate = true;
      this.mesh.visible = true;
    }
    hide() { this.mesh.visible = false; }
  }

  // ---------------------------------------------------------------- world
  // Mission maps follow LevelsProgressionConfig (tutorial_islands x2, island_2..island_9) = rip scenes Level_*_islands.
  const MAP_IDS = ["tutorial", "island_2", "island_3", "island_4", "island_5", "island_6", "island_7", "island_8", "island_9"];
  const AIM_HFOV = 38; // ref aim camera: tank ~55-60 % of the width, enemy ~8 % (wide vertical FOV in portrait)
  class World {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.1;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      const scene = (this.scene = new T.Scene());
      // aerial haze (ref: distant islands wash out toward the horizon colour, the playfield stays crisp)
      scene.fog = new T.Fog(0xc4e8f7, 35, 360);
      this.camera = new T.PerspectiveCamera(66, 360 / 740, 0.15, 1500);
      this.hemi = new T.HemisphereLight(0xdaf0ff, 0x9a9a7a, 1.45); scene.add(this.hemi);
      this.sun = new T.DirectionalLight(0xfff3e2, 2.05);
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
      const sc = this.sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 260;
      this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04; this.sun.shadow.intensity = 0.62; // soft light shadows
      scene.add(this.sun); scene.add(this.sun.target);
      // rip DirectionalLight rot (55.3, -37.1): sun high, from front-left of the player
      this.sun.target.position.set(0, 0, -40);
      this.sun.position.set(-60, 120, 30);
      this.sky = makeSky(); scene.add(this.sky);
      this.terrain = new Terrain(scene);
      this.water = makeWater(this.terrain); this.water.geometry.dispose(); this.water.geometry = new T.PlaneGeometry(1600, 1600, 1, 1); scene.add(this.water);
      this.bed = new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.MeshLambertMaterial({ color: 0x2a9fb5 }));
      this.bed.rotation.x = -Math.PI / 2; this.bed.position.y = -3.01; scene.add(this.bed);
      this.props = []; this.decks = []; this.propGroup = new T.Group(); scene.add(this.propGroup);
      this.inst = [];
      this.fxAdd = new Particles(scene, 1600, true);
      this.fxSmoke = new Particles(scene, 1600, false);
      this.debris = new Debris(scene, 600);
      this.flash = new T.PointLight(0xffb060, 0, 30, 1.5); scene.add(this.flash);
      this.domes = [];
      this.rain = null; this.weather = "clear";
      this.time = 0;
      this.shake = 0;
      this.cam = { pos: new T.Vector3(0, 4, 8), look: new T.Vector3(0, 1, -30), tPos: new T.Vector3(0, 4, 8), tLook: new T.Vector3(0, 1, -30), k: 6 };
      this.tanks = [];
      this.shadowDirty = 2;
      const dash = new T.TextureLoader().load(global.TB_MAP_ASSETS.texs["Trajectory2-f286bece.png"]);
      dash.colorSpace = T.SRGBColorSpace;
      this.aim = {
        previous: new Ribbon(scene, dash, 0xffffff, 0.85, 20),
        reference: new Ribbon(scene, dash, 0x5cf02a, 1.05, 21),
        current: new Ribbon(scene, dash, 0x5cc6ff, 1, 22),
      };
      this.aim.previous.mat.uniforms.alpha.value = 0.38;
      this.quality = 1;
      this.resize();
    }
    resize() {
      const r = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2) * this.quality);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      // keep the horizontal field of view of the reference portrait camera (CinemachineAspectRatioFitter)
      this.camera.fov = Math.max(40, Math.min(74, 2 * Math.atan(Math.tan((AIM_HFOV / 2) * Math.PI / 180) / this.camera.aspect) * 180 / Math.PI));
      this.camera.updateProjectionMatrix();
      this.w = w; this.h = h;
      this.fxAdd.mat.uniforms.scale.value = h * 0.55; this.fxSmoke.mat.uniforms.scale.value = h * 0.55;
    }
    /** Adaptive resolution: drop the pixel ratio when frames run slow (mobile), restore when fast. */
    adapt(frameMs) {
      this.fAvg = this.fAvg == null ? frameMs : this.fAvg * 0.95 + frameMs * 0.05;
      this.fN = (this.fN || 0) + 1;
      if (this.fN < 90) return;
      let q = this.quality;
      if (this.fAvg > 24 && q > 0.6) q = Math.max(0.6, q - 0.15);
      else if (this.fAvg < 14 && q < 1) q = Math.min(1, q + 0.1);
      if (q !== this.quality) { this.quality = q; this.fN = 0; this.resize(); }
    }
    // --- map build
    buildMap(mapId) {
      const m = (global.TB_MAPS || {})[mapId] || global.TB_MAPS.tutorial;
      this.fxAdd.clear(); this.fxSmoke.clear(); this.debris.clear();
      for (const d of this.domes) this.scene.remove(d.mesh);
      this.domes = [];
      if (this.mapId !== mapId || this.terrain.version === 0 || this.mapDirty) {
        this.terrain.load(m);
        this.terrain.updateMask();
        const u = this.water.material.uniforms;
        u.mask.value = this.terrain.maskTex;
        u.gridMin.value.set(this.terrain.x0, this.terrain.z0);
        u.gridSize.value.set(this.terrain.nx * this.terrain.vx, this.terrain.nz * this.terrain.vx);
        this.buildProps(m);
        this.mapId = mapId;
      }
      this.mapDirty = false;
      this.shadowDirty = 2;
      for (const k in this.aim) this.aim[k].hide();
      this.mapCfg = m;
      const t = this.terrain;
      return {
        playerPos: new T.Vector3(m.player[0], this.groundAt(m.player[0], m.player[2], m.player[1], 0.3), m.player[2]),
        enemyPos: new T.Vector3(m.enemy[0], this.groundAt(m.enemy[0], m.enemy[2], m.enemy[1], 0.3), m.enemy[2]),
      };
    }
    /** Map was damaged (craters / props destroyed) — rebuild from the baked data next time it is entered. */
    markDamaged() { this.mapDirty = true; }
    buildProps(m) {
      for (const im of this.inst) { this.propGroup.remove(im); im.dispose(); }
      this.inst = []; this.props = []; this.decks = [];
      const buckets = new Map();
      const push = (rec, group) => {
        const mesh = m.meshes[rec[0]], tex = m.texs[rec[1]];
        const key = mesh + "|" + tex;
        if (!buckets.has(key)) buckets.set(key, { mesh, tex, list: [] });
        const b = buckets.get(key);
        b.list.push({ rec, group, slot: b.list.length });
      };
      for (const g of m.groups) {
        const bb = g.bb;
        const kind = g.k;
        const hx = (bb[3] - bb[0]) / 2, hy = (bb[4] - bb[1]) / 2, hz = (bb[5] - bb[2]) / 2;
        const cx = (bb[0] + bb[3]) / 2, cz = (bb[2] + bb[5]) / 2;
        const sup = this.terrain.supportAt(cx, cz);
        const solid = SOLID[kind];
        const half = kind === "grass" || kind === "bush" ? null : kind === "palm" ? [0.3, hy, 0.3] : [hx, hy, hz];
        // road / bridge decks (Road*, RoadBridgeFull*, Road_Bridge_Column) are walkable floors, not obstacles
        const deck = kind === "misc" && /^Road/.test(g.n) && !/Fence/.test(g.n) && hy * 2 < 0.8;
        // rip ExplosiveObject instances: Mine (objectType 1) and Barrel_Explosion / BarrelExplosive(_Interactive) (objectType 0)
        const explosive = /^Mine(?!field)/.test(g.n) ? "mine" : /^(Barrel_?Explosi|BarrelExplosive)/.test(g.n) ? "barrel" : null;
        const p = { kind, position: new T.Vector3(cx, bb[1], cz), userData: { kind, half, cy: hy, solid: !!solid && !deck && explosive !== "mine", deck, top: bb[4], stacked: !deck && bb[1] > sup + 0.12, explosive }, slots: [], name: g.n };
        if (deck) this.decks.push(p);
        if (kind === "palm") { // trunk base: lowest instance origin
          let best = null;
          for (const r of g.inst) if (!best || r[12] < best[12]) best = r;
          if (best) p.position.set(best[11], bb[1], best[13]);
        }
        this.props.push(p);
        for (const r of g.inst) push(r, p);
      }
      for (const r of m.back) push(r, null);
      const mat4 = new T.Matrix4();
      for (const b of buckets.values()) {
        const card = /GrassPlane|Bush_/.test(b.mesh);
        const im = new T.InstancedMesh(ripGeometry(b.mesh), ripMaterial(b.tex, card), b.list.length);
        im.castShadow = !card; im.receiveShadow = true;
        b.list.forEach((e, i) => {
          const r = e.rec;
          mat4.set(r[2], r[5], r[8], r[11], r[3], r[6], r[9], r[12], r[4], r[7], r[10], r[13], 0, 0, 0, 1);
          im.setMatrixAt(i, mat4);
          if (e.group) e.group.slots.push([im, i]);
        });
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        this.propGroup.add(im); this.inst.push(im);
      }
    }
    removeProp(p) {
      for (const [im, i] of p.slots) { im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true; }
      this.props = this.props.filter((q) => q !== p);
      this.shadowDirty = 2; this.mapDirty = true;
      return DEBRIS[p.kind] || DEBRIS.misc;
    }
    /** Floor height at (x,z): voxel terrain or a road/bridge deck at most `reach` above yRef. */
    groundAt(x, z, yRef, reach) {
      let g = this.terrain.supportAt(x, z);
      const lim = (yRef == null ? 1e9 : yRef) + (reach == null ? 0.7 : reach);
      for (const p of this.decks) {
        const u = p.userData;
        if (u.top > g && u.top <= lim && Math.abs(x - p.position.x) < u.half[0] && Math.abs(z - p.position.z) < u.half[2]) g = u.top;
      }
      return g;
    }
    /** Solid prop footprint test for driving (tank half-extent ~1.3 x 1.7 m). */
    blockedAt(x, z, y) {
      for (const p of this.props) {
        const u = p.userData; if (!u.solid || !u.half || u.deck) continue;
        if (Math.abs(p.position.x - x) < u.half[0] + 1.2 && Math.abs(p.position.z - z) < u.half[2] + 1.2 && y + 1 > p.position.y && y < p.position.y + u.half[1] * 2) return true;
      }
      return false;
    }
    setWeather(kind) {
      this.weather = kind;
      if (this.rain) { this.scene.remove(this.rain); this.rain = null; }
      const dark = kind === "downpour" ? 0.55 : kind === "rain" ? 0.75 : 1;
      this.sun.intensity = 2.05 * dark; this.hemi.intensity = 1.45 * (0.7 + 0.3 * dark);
      this.scene.fog.color.setHex(kind === "clear" ? 0xc4e8f7 : 0x8aa6b8); this.water.material.uniforms.haze.value.setHex(kind === "clear" ? 0xc4e8f7 : 0x8aa6b8);
      this.sky.material.uniforms.color.value.setScalar(kind === "clear" ? 1 : dark + 0.15);
      if (kind === "clear") return;
      const n = kind === "downpour" ? 1800 : 900;
      const pos = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 40, y = Math.random() * 20, z = -Math.random() * 50 + 8; pos.set([x, y, z, x + 0.05, y - 0.6, z], i * 6); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
      this.rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xd8e8f5, transparent: true, opacity: 0.45 }));
      this.rain.frustumCulled = false;
      this.scene.add(this.rain);
    }
    // --- tanks
    addTank(model) { this.scene.add(model.root); this.tanks.push(model); return model; }
    removeTank(model) { this.scene.remove(model.root); this.tanks = this.tanks.filter((t) => t !== model); }
    // --- fx
    muzzleFlash(pos, dir) {
      for (let i = 0; i < 14; i++) {
        const s = Math.random();
        this.fxAdd.add({ x: pos.x + dir.x * s * 1.2, y: pos.y + dir.y * s * 1.2, z: pos.z + dir.z * s * 1.2, vx: dir.x * (6 + s * 8) + (Math.random() - 0.5) * 3, vy: dir.y * 8 + (Math.random() - 0.5) * 3, vz: dir.z * (6 + s * 8) + (Math.random() - 0.5) * 3, life: 0.22 + Math.random() * 0.12, s0: 2.2 + s * 1.6, s1: 3.6, c0: [1, 0.97, 0.85], c1: [1, 0.45, 0.1], a0: 1, a1: 0, drag: 5 });
      }
      for (let i = 0; i < 10; i++) this.fxSmoke.add({ x: pos.x + dir.x, y: pos.y, z: pos.z + dir.z, vx: dir.x * 3 + (Math.random() - 0.5) * 2, vy: 0.8 + Math.random(), vz: dir.z * 3 + (Math.random() - 0.5) * 2, life: 1.1 + Math.random() * 0.6, s0: 1.2, s1: 3.4, c0: [0.85, 0.85, 0.85], c1: [0.7, 0.7, 0.7], a0: 0.6, a1: 0, drag: 2.5 });
      this.flash.position.copy(pos); this.flash.intensity = 60; this.flash.color.setHex(0xffc070);
    }
    trail(pos) { this.fxSmoke.add({ x: pos.x, y: pos.y, z: pos.z, vx: (Math.random() - 0.5) * 0.3, vy: 0.2, vz: (Math.random() - 0.5) * 0.3, life: 0.9, s0: 0.5, s1: 1.4, c0: [1, 1, 1], c1: [0.9, 0.9, 0.9], a0: 0.75, a1: 0 }); }
    explosion(pos, big) {
      const k = big ? 1.4 : 1;
      for (let i = 0; i < 26 * k; i++) {
        const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = 3 + Math.random() * 7;
        const vx = Math.cos(a) * Math.sqrt(1 - u * u) * sp, vz = Math.sin(a) * Math.sqrt(1 - u * u) * sp, vy = Math.abs(u) * sp + 1;
        this.fxAdd.add({ x: pos.x, y: pos.y, z: pos.z, vx, vy, vz, life: 0.35 + Math.random() * 0.25, s0: 3.2 * k, s1: 1.2, c0: [1, 0.95, 0.7], c1: [1, 0.35, 0.05], a0: 1, a1: 0, drag: 3 });
      }
      for (let i = 0; i < 16; i++) { // ember sparks with smoke trails
        const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 8;
        this.fxAdd.add({ x: pos.x, y: pos.y + 0.3, z: pos.z, vx: Math.cos(a) * sp, vy: 5 + Math.random() * 8, vz: Math.sin(a) * sp, life: 0.8 + Math.random() * 0.5, s0: 0.45, s1: 0.2, c0: [1, 0.8, 0.3], c1: [1, 0.3, 0.05], a0: 1, a1: 0.2, g: 14, drag: 0.6 });
      }
      for (let i = 0; i < 18 * k; i++) this.fxSmoke.add({ x: pos.x + (Math.random() - 0.5) * 1.5, y: pos.y + Math.random(), z: pos.z + (Math.random() - 0.5) * 1.5, vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 3, life: 1.6 + Math.random() * 1.2, s0: 2, s1: 5.5 * k, c0: [0.36, 0.3, 0.26], c1: [0.55, 0.52, 0.5], a0: 0.75, a1: 0, drag: 1.4 });
      this.fxAdd.add({ x: pos.x, y: pos.y + 0.6, z: pos.z, life: 0.16, s0: 14 * k, s1: 20 * k, c0: [1, 1, 1], c1: [1, 0.9, 0.7], a0: 1, a1: 0 });
      this.flash.position.copy(pos).y += 1.5; this.flash.intensity = 120 * k; this.flash.color.setHex(0xffa040);
      this.shake = Math.max(this.shake, big ? 1 : 0.6);
    }
    splash(pos) {
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * Math.PI * 2, sp = Math.random() * 2.2;
        this.fxSmoke.add({ x: pos.x, y: 0.1, z: pos.z, vx: Math.cos(a) * sp, vy: 7 + Math.random() * 7, vz: Math.sin(a) * sp, life: 1 + Math.random() * 0.5, s0: 1, s1: 1.8, c0: [1, 1, 1], c1: [0.85, 0.95, 1], a0: 0.95, a1: 0, g: 14 });
      }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; this.fxSmoke.add({ x: pos.x, y: 0.15, z: pos.z, vx: Math.cos(a) * 4, vy: 0.3, vz: Math.sin(a) * 4, life: 0.9, s0: 1, s1: 2.2, c0: [1, 1, 1], a0: 0.8, a1: 0, drag: 2 }); }
    }
    wake(pos) { this.fxSmoke.add({ x: pos.x + (Math.random() - 0.5) * 2.4, y: 0.12, z: pos.z + (Math.random() - 0.5) * 2.4, vx: (Math.random() - 0.5) * 2, vy: 0.6, vz: (Math.random() - 0.5) * 2, life: 0.8, s0: 0.8, s1: 2, c0: [1, 1, 1], a0: 0.85, a1: 0, drag: 2 }); }
    dust(pos, n) { for (let i = 0; i < (n || 3); i++) this.fxSmoke.add({ x: pos.x + (Math.random() - 0.5) * 2.2, y: pos.y + 0.15, z: pos.z + (Math.random() - 0.5) * 2, vx: (Math.random() - 0.5) * 1.2, vy: 0.5 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 1.2, life: 0.9, s0: 0.6, s1: 1.8, c0: [0.85, 0.78, 0.6], a0: 0.5, a1: 0, drag: 1.5 }); }
    fire(pos) {
      this.fxAdd.add({ x: pos.x + (Math.random() - 0.5) * 1.2, y: pos.y + 0.6, z: pos.z + (Math.random() - 0.5) * 1.2, vx: 0, vy: 2 + Math.random() * 1.5, vz: 0, life: 0.55, s0: 1.8, s1: 0.4, c0: [1, 0.8, 0.3], c1: [1, 0.25, 0.02], a0: 0.95, a1: 0 });
      if (Math.random() < 0.5) this.fxSmoke.add({ x: pos.x, y: pos.y + 1.4, z: pos.z, vx: (Math.random() - 0.5) * 0.6, vy: 1.6, vz: (Math.random() - 0.5) * 0.6, life: 2.2, s0: 1.4, s1: 4.4, c0: [0.25, 0.22, 0.2], c1: [0.45, 0.43, 0.42], a0: 0.6, a1: 0 });
    }
    spray(list, origin, power) {
      for (const v of list) {
        const dx = v.x - origin.x, dz = v.z - origin.z, l = Math.hypot(dx, dz) || 1;
        const p = power || 1;
        this.debris.add({ x: v.x, y: v.y + 0.2, z: v.z, vx: dx / l * (2 + Math.random() * 4) * p, vy: (5 + Math.random() * 6) * p, vz: dz / l * (2 + Math.random() * 4) * p, c: v.c, size: v.size || 0.22 + Math.random() * 0.16, life: 1.6 + Math.random() * 1.2 });
      }
    }
    dome(pos) {
      const m = new T.Mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { a: { value: 1 } },
        vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
        fragmentShader: "uniform float a; varying vec3 vN; varying vec3 vV; void main(){ float r = 1.0 - abs(dot(vN, vV)); gl_FragColor = vec4(mix(vec3(1.0,0.9,0.7), vec3(1.0,0.5,0.15), r), (0.12 + r*0.75)*a); }",
      }));
      m.position.copy(pos); m.renderOrder = 13;
      this.scene.add(m);
      this.domes.push({ mesh: m, t: 0 });
    }
    // --- camera
    setCam(pos, look, k, cut) {
      this.cam.tPos.copy(pos); this.cam.tLook.copy(look); this.cam.k = k || 6;
      if (cut) { this.cam.pos.copy(pos); this.cam.look.copy(look); }
    }
    project(v) {
      const p = v.clone().project(this.camera);
      return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, behind: p.z > 1 };
    }
    update(dt) {
      this.time += dt;
      this.fxAdd.update(dt); this.fxSmoke.update(dt);
      this.debris.update(dt, (x, z) => this.terrain.heightAt(x, z));
      this.flash.intensity *= Math.exp(-dt * 12);
      for (const d of this.domes) { d.t += dt; const s = 1 + d.t * 9; d.mesh.scale.setScalar(s); d.mesh.material.uniforms.a.value = Math.max(0, 1 - d.t / 0.7); }
      this.domes = this.domes.filter((d) => { if (d.t > 0.7) { this.scene.remove(d.mesh); return false; } return true; });
      const c = this.cam, k = 1 - Math.exp(-dt * c.k);
      c.pos.lerp(c.tPos, k); c.look.lerp(c.tLook, k);
      this.shake = Math.max(0, this.shake - dt * 2.2);
    }
    render() {
      const c = this.cam;
      this.camera.position.copy(c.pos);
      if (this.shake > 0) { const s = this.shake * this.shake * 0.22; this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s; }
      this.camera.lookAt(c.look);
      this.sky.position.copy(this.camera.position);
      this.water.material.uniforms.time.value = this.time;
      this.water.material.uniforms.camPos.value.copy(this.camera.position);
      if (this.rain) { this.rain.position.set(this.camera.position.x, this.camera.position.y - 6 - ((this.time * 26) % 6), this.camera.position.z - 14); }
      this.fxAdd.sync(); this.fxSmoke.sync(); this.debris.sync();
      // shadow map only re-renders when a caster moved (tanks, debris, destroyed props, craters)
      let sig = this.terrain.version * 7.13 + this.debris.items.length;
      for (const t of this.tanks) sig += t.root.position.x * 1.7 + t.root.position.y * 3.1 + t.root.position.z * 0.7 + t.root.rotation.y + t.body.rotation.x * 5 + t.body.rotation.z * 3 + t.body.position.y * 11 + t.turretPivot.rotation.y * 13 + t.barrelPivot.rotation.x * 17 + t.recoil.position.z * 19;
      if (sig !== this.shadowSig || this.shadowDirty > 0 || this.debris.items.length) { this.renderer.shadowMap.needsUpdate = true; this.shadowSig = sig; this.shadowDirty = Math.max(0, this.shadowDirty - 1); }
      this.renderer.render(this.scene, this.camera);
    }
  }


  /** Small standalone renderer for the hangar tank turntable (same voxel model, own lights). */
  function makePreview(canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(30, 1.4, 0.1, 100);
    cam.position.set(4.9, 3.3, 5.7); cam.lookAt(0, 0.75, 0);
    scene.add(new T.HemisphereLight(0xdfe8ff, 0x5a3fb0, 1.3));
    const key = new T.DirectionalLight(0xfff4e0, 2.4); key.position.set(-4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4; scene.add(key);
    const shadowPlane = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: 0.28 }));
    shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.receiveShadow = true; scene.add(shadowPlane);
    let model = null, kind = null, mode = null, spin = -0.6, scan = 0, outgoing = null, slide = null;
    const scanMesh = new T.Mesh(new T.BoxGeometry(3.4, 0.08, 4.2), new T.MeshBasicMaterial({ color: 0x46f0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    scene.add(scanMesh);
    // Locked tanks: dark navy model with diagonal screen-space hatching (reference hangar, new recording 3-21 s)
    const hatch = new T.MeshStandardMaterial({ color: 0x3a4466, roughness: 0.75, metalness: 0.1 });
    hatch.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n float hs = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 22.0)); diffuseColor.rgb *= mix(0.62, 1.12, hs);");
    };
    const dimMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04, color: 0x55608f });
    function build(k, m) {
      const md = V.makeTank(k);
      md.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (m === "locked") o.material = hatch; else if (m === "dim") o.material = dimMat; } });
      return md;
    }
    function ease(u) { return 1 - Math.pow(1 - u, 3); }
    let thumbR = null;
    return {
      setKind(k, dim) {
        const m = dim === "locked" ? "locked" : dim ? "dim" : "own";
        if (k === kind && m === mode) return;
        if (model) scene.remove(model.root);
        if (outgoing) { scene.remove(outgoing.root); outgoing = null; slide = null; }
        model = k ? build(k, m) : null; kind = k; mode = m;
        if (model) scene.add(model.root);
      },
      /** Carousel swap (clip vmxzxqd60b84a5f: the model slides in from the side, ~0.35 s; fast taps ~0.15 s). */
      swap(k, dim, dir) {
        const m = dim === "locked" ? "locked" : dim ? "dim" : "own";
        if (outgoing) scene.remove(outgoing.root);
        outgoing = model; model = k ? build(k, m) : null; kind = k; mode = m;
        if (model) { scene.add(model.root); model.root.rotation.y = spin; }
        slide = { t: 0, dur: 0.32, dir: dir || 1 };
      },
      scan() { scan = 0.01; },
      resize() { const b = canvas.getBoundingClientRect(); r.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2)); r.setSize(Math.max(1, b.width), Math.max(1, b.height), false); cam.aspect = Math.max(0.1, b.width / Math.max(1, b.height)); cam.updateProjectionMatrix(); },
      render(dt) {
        spin += dt * 0.25;
        const off = 7.5;
        const side = new T.Vector3(1, 0, -1).normalize(); // screen-right in this camera's frame
        if (slide) {
          slide.t += dt; const u = Math.min(1, slide.t / slide.dur), e = ease(u);
          if (model) model.root.position.copy(side).multiplyScalar(slide.dir * off * (1 - e));
          if (outgoing) outgoing.root.position.copy(side).multiplyScalar(-slide.dir * off * e);
          if (u >= 1) { if (outgoing) scene.remove(outgoing.root); outgoing = null; slide = null; if (model) model.root.position.set(0, 0, 0); }
        }
        if (model) model.root.rotation.y = spin;
        if (outgoing) outgoing.root.rotation.y = spin;
        if (scan > 0) { scan += dt; const u = scan / 0.6; scanMesh.position.y = u * 2.2; scanMesh.material.opacity = u < 1 ? 0.7 * (1 - u) : 0; if (u > 1) scan = 0; }
        r.render(scene, cam);
      },
      /** Small still render of a roster tank for the TANKS grid (rendered once, cached as a data URL). */
      thumb(k, dim) {
        const key = k + "|" + dim;
        thumbCache[key] = thumbCache[key] || (() => {
          if (!thumbR) { const c = document.createElement("canvas"); c.width = 192; c.height = 132; thumbR = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.outputColorSpace = T.SRGBColorSpace; thumbR.toneMapping = T.ACESFilmicToneMapping; thumbR.toneMappingExposure = 1.15; }
          const ts = new T.Scene(); ts.add(new T.HemisphereLight(0xdfe8ff, 0x5a3fb0, 1.3)); const kl = new T.DirectionalLight(0xfff4e0, 2.4); kl.position.set(-4, 8, 6); ts.add(kl);
          const md = build(k, dim === "locked" ? "locked" : dim ? "dim" : "own"); md.root.rotation.y = -0.6; ts.add(md.root);
          const tc = new T.PerspectiveCamera(30, 192 / 132, 0.1, 100); tc.position.set(4.9, 3.3, 5.7); tc.lookAt(0, 0.75, 0);
          thumbR.render(ts, tc);
          return thumbR.domElement.toDataURL("image/png");
        })();
        return thumbCache[key];
      },
    };
  }
  const thumbCache = {};

  global.World = World;
  global.WorldUtil = { rng, makePreview, MAP_IDS };
})(window);
