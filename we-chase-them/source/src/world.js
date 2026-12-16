import * as THREE from 'three';
import { Builder, baseMat } from './models.js';
import { C } from './config.js';

const LEN = 60, COUNT = 5, VARIANTS = 5;
const SKY_LOW = 0xffcf7d, SKY_HIGH = 0xf08a2c, SAND = 0xf29a1c;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function roadTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'), r = rng(7);
  g.fillStyle = '#4a4654'; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 240; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,240,255,.022)' : 'rgba(10,5,25,.06)'; const x = r() * 512; g.fillRect(x, r() * 1024 - 100, 3 + r() * 16, 120 + r() * 500); }
  for (const x of [130, 200, 312, 382]) { const q = g.createLinearGradient(x - 24, 0, x + 24, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(12,8,24,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - 24, 0, 48, 1024); }
  g.strokeStyle = 'rgba(20,14,30,.5)'; for (let i = 0; i < 9; i++) { g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += r() * 40; g.lineTo(x, y); } g.stroke(); }
  // broken twin centre lines
  g.fillStyle = '#f08a0c';
  for (const x of [236, 264]) for (let y = 0; y < 1024; y += 32) { if (r() < 0.1) continue; const a = r() * 5, b = r() * 5; g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + 13 - b, y); g.lineTo(x + 13 - r() * 4, y + 33); g.lineTo(x + r() * 4, y + 33); g.fill(); }
  // sand creeping in from the edges
  for (let i = 0; i < 260; i++) { const left = r() > 0.5, d = r() * r() * 46; g.fillStyle = `rgba(235,150,40,${0.1 + r() * 0.18})`; g.beginPath(); g.ellipse(left ? d : 512 - d, r() * 1024, 6 + r() * 16, 10 + r() * 40, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, LEN / 20); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function chunkGeo(seed) {
  const b = new Builder(), r = rng(seed * 991 + 3), H = C.road.half, wood = 0x3a2a26;
  b.pair((s) => {
    for (let z = 0; z < LEN; z += 6) {
      const j = (r() - 0.5) * 0.1; b.box(0.5, 0.75 + j, 5.9, r() > 0.5 ? 0x8f7a64 : 0x9b856c, s * (H + 0.3), 0.36, z + 3, { tx: 0.62 });
      b.box(0.14, 0.5, 0.2, 0x4a4650, s * (H + 0.3), 0.92, z + 0.3); if (r() > 0.18) b.box(0.07, 0.17, 5.9, 0x77737c, s * (H + 0.24), 1.02, z + 3, { rz: (r() - 0.5) * 0.12 });
    }
    b.box(3.4, 0.5, LEN, 0xe38a14, s * (H + 2.2), -0.2, LEN / 2, { tx: 0.6 });
    // dunes, rocks, cacti, dead trees, wrecks
    for (let i = 0; i < 4; i++) b.rock(3 + r() * 4, r() > 0.5 ? 0xf7a52c : 0xe78c15, s * (13 + r() * 34), -0.9, r() * LEN, 1.8, 0.34, 1.4, r() * 6);
    for (let i = 0; i < 7; i++) b.rock(0.25 + r() * 0.6, r() > 0.5 ? 0xb4552a : 0x8f3f24, s * (6.6 + r() * 16), 0.1, r() * LEN, 1, 0.8, 1.2, r() * 6);
    for (let i = 0; i < 4; i++) { const x = s * (7.4 + r() * 17), z = r() * LEN, h = 1.4 + r() * 1.6, g = r() > 0.5 ? 0x4c7a2c : 0x3d6a2c;
      b.cyl(0.26, 0.22, h, g, x, h / 2, z, 0, 0, 7); const a = r() > 0.5 ? 1 : -1; b.cyl(0.13, 0.13, 0.7, g, x + a * 0.42, h * 0.5, z, 0, HPI, 6); b.cyl(0.14, 0.11, 0.8, g, x + a * 0.72, h * 0.5 + 0.34, z, 0, 0, 6); }
    if (r() > 0.25) { const x = s * (8 + r() * 12), z = r() * LEN; b.cyl(0.3, 0.14, 4, wood, x, 2, z, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, 6);
      for (let k = 0; k < 5; k++) { const a = r() * 6.28, l = 1.4 + r() * 1.4; b.cyl(0.11, 0.03, l, wood, x + Math.cos(a) * l * 0.36, 2.4 + k * 0.4, z + Math.sin(a) * l * 0.36, Math.sin(a) * 0.95, -Math.cos(a) * 0.95, 5); } }
    if (r() > 0.45) { const x = s * (27 + r() * 22), z = r() * LEN, w = 5 + r() * 6, h = 8 + r() * 12; b.box(w, h * 0.55, w, 0xa6452a, x, h * 0.25, z, { tx: 0.82, tz: 0.82, ry: r() }); b.box(w * 0.78, h * 0.5, w * 0.78, 0xc05a30, x, h * 0.72, z, { tx: 0.86, tz: 0.86, ry: r() }); }
    if (r() > 0.5) { const x = s * (7.5 + r() * 6), z = r() * LEN, a = r() * 3; b.box(1.5, 0.5, 3, 0x7a4a2c, x, 0.35, z, { ry: a, rz: 0.15 }); b.box(1.2, 0.5, 1.3, 0x3b2c28, x, 0.8, z, { ry: a, rz: 0.15, tx: 0.75, tz: 0.7 }); }
  });
  return b.build();
}
const HPI = Math.PI / 2;

export class World {
  constructor(canvas, appEl) {
    this.appEl = appEl;
    const R = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
    this.pr = Math.min(window.devicePixelRatio || 1, 2); R.setPixelRatio(this.pr);
    const S = this.scene = new THREE.Scene(); S.fog = new THREE.Fog(SKY_LOW, 55, 170);
    this.camera = new THREE.PerspectiveCamera(C.camera.fov, 9 / 16, 0.3, 500);
    S.add(new THREE.HemisphereLight(0xfff0dc, 0xc9772a, 1.55));
    const sun = this.sun = new THREE.DirectionalLight(0xfff0d2, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 44, bottom: -14, near: 1, far: 80 }); sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0006;
    S.add(sun, sun.target);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { a: { value: new THREE.Color(SKY_LOW) }, b: { value: new THREE.Color(SKY_HIGH) } },
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(.02,.6,normalize(p).y)),1.);\n#include <colorspace_fragment>\n}' }));
    this.sky.renderOrder = -5; S.add(this.sky);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-HPI), new THREE.MeshStandardMaterial({ color: SAND, roughness: 1 })); this.ground.position.y = -0.12; this.ground.receiveShadow = true; S.add(this.ground);
    const roadGeo = new THREE.PlaneGeometry(C.road.half * 2 + 0.3, LEN).rotateX(-HPI), roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.95 });
    const geos = Array.from({ length: VARIANTS }, (_, i) => chunkGeo(i + 1));
    this.chunks = Array.from({ length: COUNT }, (_, i) => {
      const g = new THREE.Group(), road = new THREE.Mesh(roadGeo, roadMat), side = new THREE.Mesh(geos[i], baseMat);
      road.position.z = LEN / 2; road.receiveShadow = true; side.receiveShadow = true; side.castShadow = true; g.add(road, side); S.add(g); return g;
    });
    this.shake = 0; this.cam = new THREE.Vector3(0, 8, -9); this.look = new THREE.Vector3(); this.fovKick = 0; this.t = 0; this.camT = 0;
    this.slow = 0; window.addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const ww = innerWidth, wh = innerHeight; let w = ww, h = wh; if (ww / wh > 9 / 16) w = Math.round(wh * 9 / 16);
    this.w = w; this.h = h; this.appEl.style.width = w + 'px'; this.appEl.style.height = h + 'px'; this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.fov = C.camera.fov * Math.min(1.25, Math.max(1, 9 / 16 / this.camera.aspect));
  }
  quality(dt) { // step the resolution down if a phone cannot hold ~45 fps
    this.slow = dt > 1 / 45 ? this.slow + dt : Math.max(0, this.slow - dt); if (this.slow > 2.5 && this.pr > 1) { this.pr = Math.max(1, this.pr - 0.4); this.renderer.setPixelRatio(this.pr); this.resize(); this.slow = 0; }
  }
  addShake(v) { this.shake = Math.min(1, Math.max(this.shake, v)); }
  // menu 0..1 swings the camera to a 3/4 view of the car
  update(dt, p, menu, nitro, snap) {
    this.t += dt; const K = C.camera, base = Math.floor((p.z - 25) / LEN);
    this.chunks.forEach((c, i) => { const k = base + ((i - base) % COUNT + COUNT) % COUNT; c.position.z = k * LEN; });
    this.ground.position.z = p.z; this.sky.position.z = p.z; this.sun.position.set(9, 22, p.z - 4); this.sun.target.position.set(0, 0, p.z + 8);
    this.fovKick += ((nitro ? 13 : 0) - this.fovKick) * Math.min(1, dt * 6); this.camT += (menu - this.camT) * (snap ? 1 : Math.min(1, dt * 3.2));
    const m = this.camT, fx = p.x * K.followX, lag = this.fovKick * 0.06, k = snap ? 1 : 1 - Math.exp(-8 * dt);
    this.cam.x += (fx - this.cam.x) * k; this.look.x += (fx - this.look.x) * k;
    const L = (a, b) => a + (b - a) * m, s = this.shake ** 2, n = (q) => Math.sin(this.t * 61 + q) * Math.sin(this.t * 37 + q * 2);
    const a = this.t * 0.25;
    this.camera.position.set(L(this.cam.x, Math.sin(a) * 1.6 + 4.6) + n(1) * s * 0.6, L(K.height, 3.3) + n(4) * s * 0.4, p.z + L(-K.back - lag, 8.2));
    this.camera.lookAt(L(this.look.x, 0) + n(2) * s * 0.3, L(0.6, 0.9), p.z + L(K.ahead, 0)); this.camera.fov = L(this.fov, 48) + this.fovKick; this.camera.updateProjectionMatrix();
    this.shake = Math.max(0, this.shake - dt * 2.1);
  }
  project(x, y, z) { v.set(x, y, z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, ok: v.z < 1 }; }
  render() { this.renderer.render(this.scene, this.camera); }
}
const v = new THREE.Vector3();
