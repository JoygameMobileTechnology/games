import * as THREE from 'three';

const MAX = 700, o = new THREE.Object3D(), col = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a);
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

class Pool { // instanced particles of one look
  constructor(scene, geo, mat, max) {
    this.m = new THREE.InstancedMesh(geo, mat, max); this.m.frustumCulled = false; this.p = []; this.max = max; scene.add(this.m);
    for (let i = 0; i < max; i++) { this.m.setMatrixAt(i, HIDE); this.m.setColorAt(i, col.set(0xffffff)); }
  }
  add(q) { if (this.p.length >= this.max) this.p.shift(); this.p.push(Object.assign({ t: 0, g: 0, drag: 0, grow: 0, rx: rnd(0, 6), ry: rnd(0, 6), spin: 0, vx: 0, vy: 0, vz: 0 }, q)); }
  update(dt) {
    let n = 0;
    for (const q of this.p) {
      q.t += dt; if (q.t >= q.life) continue;
      q.vy -= q.g * dt; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vz = q.vz0 !== undefined ? q.vz0 + (q.vz - q.vz0) * d : q.vz * d;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.g && q.y < 0.1) { q.y = 0.1; q.vy *= -0.4; q.vx *= 0.7; q.vz *= 0.7; }
      const k = q.t / q.life, s = q.size * (q.grow ? (1 + q.grow * k) * (1 - k * k) : 1 - k * k);
      o.position.set(q.x, q.y, q.z);
      if (q.streak) { o.lookAt(q.x + q.vx, q.y + q.vy, q.z + q.vz - (q.ref || 0)); o.scale.set(s, s, s * q.streak); } else { o.rotation.set(q.rx += q.spin * dt, q.ry += q.spin * dt, 0); o.scale.setScalar(s); }
      o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.m.setColorAt(n, col.set(q.c)); this.p[n++] = q;
    }
    for (let i = n; i < (this.last || 0); i++) this.m.setMatrixAt(i, HIDE);
    this.last = n; this.p.length = n; this.m.count = Math.max(1, n); if (!n) this.m.setMatrixAt(0, HIDE); this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene) {
    this.scene = scene;
    const glow = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.spark = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), glow, 420);
    this.chunk = new Pool(scene, new THREE.BoxGeometry(1, 0.6, 1.3), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), 260);
    this.smoke = new Pool(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.5, depthWrite: false, flatShading: true }), MAX - 400);
    this.rings = []; this.ringGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2); this.ballGeo = new THREE.IcosahedronGeometry(1, 2);
    this.bolts = [];
  }
  flash(x, y, z, r, c, life = 0.16, ball = true, vz = 0) {
    const m = new THREE.Mesh(ball ? this.ballGeo : this.ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(x, y, z); this.scene.add(m); this.rings.push({ m, r, life, t: 0, vz, ball }); m.scale.setScalar(0.01);
  }
  // vz: world speed of the thing that broke, so debris keeps travelling with the fight
  hit(x, y, z, vz, n = 12, c = 0xffd060) {
    for (let i = 0; i < n; i++) this.spark.add({ x, y, z, vx: rnd(-9, 9), vy: rnd(1, 8), vz: vz + rnd(-5, 8), ref: vz, g: 16, life: rnd(0.2, 0.5), size: rnd(0.05, 0.1), streak: 5, c });
    this.flash(x, y, z, 0.9, 0xfff0b0, 0.1, true, vz);
  }
  explode(x, y, z, vz, s = 1, tint = 0x8a3a26) {
    this.flash(x, y + 0.4, z, 2.6 * s, 0xffc040, 0.2, true, vz); this.flash(x, 0.12, z, 4.6 * s, 0xff9a30, 0.4, false, vz);
    for (let i = 0; i < 22 * s; i++) this.spark.add({ x, y: y + 0.4, z, vx: rnd(-13, 13), vy: rnd(3, 14), vz: vz + rnd(-11, 11), ref: vz, g: 20, life: rnd(0.35, 0.8), size: rnd(0.07, 0.15), streak: 4, c: Math.random() > 0.5 ? 0xffb030 : 0xff5a1e });
    for (let i = 0; i < 13 * s; i++) this.chunk.add({ x, y: y + 0.3, z, vx: rnd(-8, 8), vy: rnd(4, 12), vz: vz + rnd(-6, 8), g: 22, life: rnd(0.8, 1.5), size: rnd(0.14, 0.42), spin: rnd(5, 14), c: [tint, 0x24252b, 0x8d949e][i % 3] });
    for (let i = 0; i < 9 * s; i++) this.smoke.add({ x: x + rnd(-1, 1), y: y + rnd(0, 1), z: z + rnd(-1, 1), vx: rnd(-2, 2), vy: rnd(1.5, 4), vz: vz * 0.75 + rnd(-2, 2), drag: 0.6, life: rnd(0.5, 1.1), size: rnd(0.4, 0.8) * s, grow: 1.3, spin: 1, c: i < 4 * s ? 0xff8a2a : i % 2 ? 0x6a5a54 : 0x9a8270 });
  }
  dust(x, z, vz, c = 0xffd08a) { this.smoke.add({ x: x + rnd(-0.15, 0.15), y: 0.15, z, vx: rnd(-0.6, 0.6), vy: rnd(0.5, 1.3), vz: vz * 0.3, life: rnd(0.2, 0.42), size: rnd(0.07, 0.15), grow: 2, c }); }
  puff(x, y, z, vz, c, size = 0.25) { this.smoke.add({ x, y, z, vx: rnd(-0.4, 0.4), vy: rnd(1, 2.4), vz: vz * 0.85, life: rnd(0.4, 0.8), size, grow: 1.6, c }); }
  flame(x, y, z, vz) { this.spark.add({ x: x + rnd(-0.06, 0.06), y, z, vx: rnd(-0.5, 0.5), vy: rnd(-0.2, 0.6), vz: vz - rnd(8, 15), life: rnd(0.1, 0.22), size: rnd(0.16, 0.3), spin: 12, c: Math.random() > 0.45 ? 0x3fa0ff : 0xff9a30 }); }
  wind(x, z, vz) { const s = Math.random() > 0.5 ? 1 : -1; this.spark.add({ x: x + s * rnd(2, 7), y: rnd(0.5, 5), z: z + rnd(15, 35), vz: vz - 60, ref: vz, life: 0.5, size: 0.035, streak: 60, c: 0xfff0d0 }); }
  bolt(a, b, vz) { // shock between two cars
    const pts = []; for (let i = 0; i <= 7; i++) { const k = i / 7, j = i % 7 ? 0.5 : 0; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * k + rnd(-j, j), 1.1 + rnd(-j, j), a.z + (b.z - a.z) * k)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 14, 0.07, 4), new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, blending: THREE.AdditiveBlending, fog: false }));
    this.scene.add(m); this.bolts.push({ m, t: 0, vz });
  }
  update(dt) {
    this.spark.update(dt); this.chunk.update(dt); this.smoke.update(dt);
    this.rings = this.rings.filter((r) => { r.t += dt; const k = r.t / r.life; if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); return false; } r.m.position.z += r.vz * dt; r.m.scale.setScalar(r.r * (1 - (1 - k) ** 3)); r.m.material.opacity = (1 - k) * (r.ball ? 0.85 : 0.7); return true; });
    this.bolts = this.bolts.filter((b) => { b.t += dt; if (b.t > 0.18) { this.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); return false; } b.m.position.z += b.vz * dt; b.m.material.opacity = 1 - b.t / 0.18; return true; });
  }
}
