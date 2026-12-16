import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// All geometry is code: boxes, cylinders and cones merged into one vertex-coloured mesh per model. +z is forward.
export class Builder {
  constructor() { this.parts = []; }
  add(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.computeVertexNormals();
    this.parts.push(g); return this;
  }
  // o: tx/tz taper the top, sz shifts the top along z
  box(w, h, d, color, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * (o.tx ?? 1)); p.setZ(i, p.getZ(i) * (o.tz ?? 1) + (o.sz ?? 0));
    }
    return this.add(g, color, x, y, z, o.rx, o.ry, o.rz);
  }
  cyl(r0, r1, h, color, x, y, z, rx = 0, rz = 0, seg = 10) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, x, y, z, rx, 0, rz); }
  cone(r, h, color, x, y, z, rx = 0, rz = 0, seg = 6) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y, z, rx, 0, rz); }
  rock(r, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
    const g = new THREE.DodecahedronGeometry(r, 0); g.scale(sx, sy, sz); return this.add(g, color, x, y, z, 0, ry);
  }
  pair(fn) { fn(1); fn(-1); return this; }
  build() { return mergeGeometries(this.parts); }
}

export const baseMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.72, metalness: 0.12 });
const HP = Math.PI / 2, DARK = 0x24252b, STEEL = 0x8d949e, GLASS = 0x1b2733, TYRE = 0x1c1a1c, RUST = 0x8a4a26;

const wheelCache = {};
function wheelGeo(r, w) {
  const k = r + '_' + w; if (wheelCache[k]) return wheelCache[k];
  const b = new Builder();
  b.cyl(r, r, w, TYRE, 0, 0, 0, 0, HP, 12);
  b.cyl(r * 0.55, r * 0.55, w + 0.04, 0xa8a39a, 0, 0, 0, 0, HP, 6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(w * 1.02, 0.09, 0.14, 0x2f2b2c, 0, Math.cos(a) * r, Math.sin(a) * r, { rx: a }); }
  return (wheelCache[k] = b.build());
}

function cabin(b, w, h, d, color, y, z, o = {}) {
  b.box(w, h, d, GLASS, 0, y + h / 2, z, { tx: 0.78, tz: 0.68 });
  b.box(w * 0.8, 0.08, d * 0.7, color, 0, y + h + 0.03, z);
  b.pair((s) => { b.box(0.1, h, 0.1, color, s * w * 0.44, y + h / 2, z - d * 0.4, { rx: 0.22, rz: s * 0.22 }); b.box(0.1, h, 0.1, color, s * w * 0.44, y + h / 2, z + d * 0.4, { rx: -0.22, rz: s * 0.22 }); });
}
const tail = (b, w, y, z) => b.pair((s) => b.box(0.24, 0.13, 0.06, 0xff2a1a, s * w, y, z));

const DEFS = {
  player() {
    const b = new Builder(), W = 0xf6f1e6, B = 0x2168d8;
    b.box(1.2, 0.3, 2.9, DARK, 0, 0.5, 0);
    b.box(1.36, 0.46, 2.3, W, 0, 0.8, -0.05, { tx: 0.92, tz: 0.94 });
    b.box(1.02, 0.28, 0.95, W, 0, 1.08, 0.82, { tx: 0.8, tz: 0.7, sz: -0.12 });
    b.box(1.1, 0.34, 0.75, W, 0, 1.12, -0.92, { tx: 0.78, tz: 0.6, sz: 0.12 });
    cabin(b, 1.22, 0.56, 1.35, W, 1.0, -0.12);
    b.pair((s) => {
      b.box(0.16, 0.05, 0.9, B, s * 0.16, 1.63, -0.12); b.box(0.15, 0.05, 0.62, B, s * 0.15, 1.24, 0.78); b.box(0.15, 0.06, 0.4, B, s * 0.15, 1.3, -0.86);
      b.box(0.46, 0.12, 0.95, B, s * 0.74, 0.98, 1.0, { tx: 0.8, tz: 0.6 }); b.box(0.5, 0.12, 1.05, B, s * 0.76, 1.1, -0.95, { tx: 0.8, tz: 0.6 });
      b.cyl(0.08, 0.1, 0.75, STEEL, s * 0.34, 1.0, -1.5, -0.95); b.cyl(0.07, 0.07, 1.5, STEEL, s * 0.66, 0.62, 0.02, HP);
      b.cyl(0.12, 0.12, 0.1, 0xffe9a0, s * 0.3, 1.78, 0.32, HP);
    });
    b.box(0.75, 0.36, 0.42, 0x55585f, 0, 0.82, -1.42); b.box(0.5, 0.2, 0.3, 0xd0392b, 0, 1.06, -1.4);
    b.box(1.35, 0.1, 0.1, STEEL, 0, 0.56, -1.68); tail(b, 0.52, 0.86, -1.24);
    b.box(0.95, 0.08, 0.1, DARK, 0, 1.72, 0.32);
    // the ram: hazard-striped plow with teeth
    for (let i = 0; i < 6; i++) b.box(0.34, 0.6, 0.2, i % 2 ? 0x24252b : 0xffc21a, -0.85 + i * 0.34, 0.55, 1.72, { rx: -0.25 });
    b.box(2.1, 0.12, 0.26, STEEL, 0, 0.86, 1.64); b.box(2.1, 0.12, 0.3, STEEL, 0, 0.25, 1.82);
    for (let i = 0; i < 5; i++) b.cone(0.12, 0.45, 0xd9dee4, -0.8 + i * 0.4, 0.5, 2.0, HP);
    b.pair((s) => b.box(0.1, 0.14, 0.6, STEEL, s * 0.45, 0.55, 1.4));
    return { geo: b.build(), wheels: [[0.78, 0.4, 1.0, 0.4, 0.32], [0.82, 0.48, -0.95, 0.48, 0.4]] };
  },
  swift() {
    const b = new Builder(), K = 0xe9c21c;
    b.box(0.8, 0.22, 2.2, DARK, 0, 0.42, 0); b.box(0.72, 0.3, 1.2, K, 0, 0.64, 0.4, { tx: 0.8, tz: 0.8 });
    b.box(0.6, 0.35, 0.5, DARK, 0, 0.72, -0.4); b.box(0.75, 0.3, 0.4, 0x5d6068, 0, 0.66, -0.95);
    b.pair((s) => { b.cyl(0.05, 0.05, 0.75, K, s * 0.36, 0.98, -0.55, 0, s * 0.15); b.cyl(0.05, 0.05, 0.9, K, s * 0.34, 1.12, 0.1, 1.1); b.box(0.3, 0.07, 0.5, K, s * 0.62, 0.78, -0.8); });
    b.box(0.95, 0.08, 0.32, K, 0, 1.36, -0.6, { rx: 0.2 }); b.box(0.36, 0.36, 0.3, 0x3b2d22, 0, 1.0, -0.1); tail(b, 0.3, 0.68, -1.17);
    return { geo: b.build(), wheels: [[0.6, 0.32, 0.8, 0.32, 0.2], [0.64, 0.38, -0.75, 0.38, 0.28]], turret: [0, 1.4, -0.45, 0.6] };
  },
  gunner() {
    const b = new Builder(), R = 0xc22a22;
    b.box(1.3, 0.3, 3.1, DARK, 0, 0.5, 0); b.box(1.42, 0.44, 3.0, R, 0, 0.82, 0, { tx: 0.93, tz: 0.95 });
    cabin(b, 1.22, 0.5, 1.2, R, 1.04, 0.35); b.box(0.24, 0.04, 1.0, 0xf1e8da, 0.22, 1.06, 1.0); b.box(0.24, 0.04, 1.0, 0xf1e8da, -0.22, 1.06, 1.0);
    b.box(1.2, 0.2, 1.05, 0x3a2723, 0, 1.06, -0.9); b.box(1.5, 0.2, 0.14, STEEL, 0, 0.5, -1.6);
    b.pair((s) => { b.box(0.42, 0.13, 0.9, RUST, s * 0.74, 1.0, -0.95, { tx: 0.8, tz: 0.7 }); b.cone(0.09, 0.3, STEEL, s * 0.5, 0.5, 1.75, HP); });
    tail(b, 0.5, 0.84, -1.53);
    return { geo: b.build(), wheels: [[0.74, 0.38, 1.0, 0.38, 0.28], [0.76, 0.43, -0.95, 0.43, 0.34]], turret: [0, 1.2, -0.85, 1] };
  },
  rocket() {
    const b = new Builder(), G = 0x5f7a2c;
    b.box(1.4, 0.32, 3.5, DARK, 0, 0.55, 0); b.box(1.5, 0.5, 1.5, G, 0, 0.95, 0.95, { tx: 0.92 }); cabin(b, 1.35, 0.5, 1.0, G, 1.2, 0.75);
    b.box(1.6, 0.18, 1.9, 0x43522a, 0, 0.84, -0.8); b.pair((s) => b.box(0.1, 0.3, 1.9, G, s * 0.78, 1.0, -0.8));
    b.box(1.55, 0.18, 0.12, STEEL, 0, 0.5, -1.82); tail(b, 0.6, 0.78, -1.78);
    return { geo: b.build(), wheels: [[0.8, 0.42, 1.1, 0.42, 0.3], [0.8, 0.42, -1.0, 0.42, 0.34]], turret: [0, 1.15, -0.8, 1, 'pod'] };
  },
  miner() {
    const b = new Builder(), K = 0x3f6f8f;
    b.box(1.4, 0.32, 3.5, DARK, 0, 0.55, 0); b.box(1.5, 0.5, 1.4, K, 0, 0.95, 1.0, { tx: 0.92 }); cabin(b, 1.35, 0.5, 1.0, K, 1.2, 0.8);
    b.box(1.6, 0.16, 2.0, 0x5a4432, 0, 0.82, -0.8); b.pair((s) => { b.cyl(0.05, 0.05, 2.0, STEEL, s * 0.76, 1.3, -0.8, HP); b.cyl(0.05, 0.05, 0.6, STEEL, s * 0.76, 1.05, -1.7); });
    for (let i = 0; i < 2; i++) b.pair((s) => { b.cyl(0.32, 0.32, 0.75, 0xd3301f, s * 0.36, 1.28, -0.3 - i * 0.72); b.cyl(0.335, 0.335, 0.12, 0xf3d23b, s * 0.36, 1.3, -0.3 - i * 0.72); });
    b.box(1.4, 0.08, 0.6, STEEL, 0, 0.6, -2.0, { rx: -0.5 }); tail(b, 0.65, 0.72, -1.8);
    return { geo: b.build(), wheels: [[0.8, 0.42, 1.1, 0.42, 0.3], [0.8, 0.42, -1.0, 0.42, 0.34]] };
  },
  spiker() {
    const b = new Builder(), K = 0x4b4f5a;
    b.box(1.45, 0.32, 3.1, DARK, 0, 0.5, 0.05); b.box(1.55, 0.5, 2.9, K, 0, 0.86, 0.1, { tx: 0.88, tz: 0.94 }); cabin(b, 1.28, 0.46, 1.2, 0xb02a20, 1.1, 0.3);
    b.box(1.95, 0.95, 0.16, 0x6b717c, 0, 0.82, -1.55, { rx: 0.12 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) b.cone(0.13, 0.62, 0xff3b25, -0.69 + i * 0.46, 0.58 + j * 0.45, -1.9, -HP);
    return { geo: b.build(), wheels: [[0.8, 0.4, 1.0, 0.4, 0.3], [0.8, 0.4, -0.9, 0.4, 0.3]], turret: [0, 1.62, 0.25, 0.85] };
  },
  heavy() {
    const b = new Builder(), K = 0x55303a;
    b.box(1.8, 0.4, 4.5, DARK, 0, 0.65, 0); b.box(2.0, 0.75, 1.5, K, 0, 1.2, 1.35, { tx: 0.92 }); cabin(b, 1.7, 0.6, 1.2, K, 1.55, 1.2);
    b.box(2.1, 1.2, 2.7, 0x6c5147, 0, 1.45, -0.85); for (let i = 0; i < 4; i++) b.box(2.18, 1.26, 0.12, STEEL, 0, 1.45, -2.1 + i * 0.83);
    b.box(1.3, 0.8, 0.08, 0xffc21a, 0, 1.45, -2.22); b.box(1.0, 0.14, 0.1, DARK, 0, 1.45, -2.25, { rz: 0.6 }); b.box(1.0, 0.14, 0.1, DARK, 0, 1.45, -2.25, { rz: -0.6 });
    b.box(2.1, 0.24, 0.18, STEEL, 0, 0.55, -2.3); tail(b, 0.85, 0.85, -2.28); b.pair((s) => b.cyl(0.1, 0.1, 1.2, STEEL, s * 0.95, 2.1, 0.6));
    return { geo: b.build(), wheels: [[1.02, 0.52, 1.35, 0.52, 0.36], [1.02, 0.52, -0.6, 0.52, 0.36], [1.02, 0.52, -1.65, 0.52, 0.36]], turret: [0, 2.1, -0.9, 1.35] };
  },
  boss() {
    const b = new Builder(), K = 0xa3201c, I = 0xf1e8da;
    b.box(2.2, 0.5, 8.2, DARK, 0, 0.8, 0); b.box(2.5, 1.3, 2.4, K, 0, 1.6, 2.7, { tx: 0.9, tz: 0.94 }); cabin(b, 2.2, 0.8, 1.6, K, 2.25, 2.5);
    b.box(2.8, 1.9, 5.0, 0x5a3a36, 0, 2.0, -1.4); for (let i = 0; i < 5; i++) b.box(2.9, 1.96, 0.18, i % 2 ? K : I, 0, 2.0, -3.7 + i * 1.15);
    b.box(2.2, 1.4, 0.1, 0x2b2c33, 0, 1.95, -3.95); // engine hatch: the weak spot
    b.pair((s) => { b.box(0.5, 0.95, 0.12, 0xffc21a, s * 0.52, 1.95, -4.02, { rz: s * 0.5 }); b.cyl(0.14, 0.14, 2.2, STEEL, s * 1.2, 3.2, 1.5); b.cone(0.2, 0.7, 0xd9dee4, s * 1.5, 1.4, -3.4, 0, -s * HP); b.cone(0.2, 0.7, 0xd9dee4, s * 1.5, 1.4, -0.8, 0, -s * HP); });
    b.box(2.7, 0.3, 0.24, STEEL, 0, 0.7, -4.15); tail(b, 1.15, 1.1, -4.05);
    return { geo: b.build(), wheels: [[1.28, 0.68, 2.9, 0.68, 0.5], [1.28, 0.68, -0.6, 0.68, 0.5], [1.28, 0.68, -2.9, 0.68, 0.5]], turret: [0, 3.0, -1.6, 2] };
  },
  truck() { // parked roadblock truck
    const b = new Builder(), K = 0x4d545f;
    b.box(1.2, 0.3, 3.0, DARK, 0, 0.5, 0); b.box(1.3, 0.6, 1.0, K, 0, 0.95, 0.9); cabin(b, 1.2, 0.45, 0.8, K, 1.22, 0.85);
    b.box(1.36, 0.9, 1.8, 0x3a4049, 0, 1.15, -0.55); b.box(1.2, 0.14, 0.1, 0xffc21a, 0, 0.62, -1.52); tail(b, 0.45, 0.85, -1.48);
    return { geo: b.build(), wheels: [[0.6, 0.38, 0.9, 0.38, 0.24], [0.6, 0.38, -0.8, 0.38, 0.24]] };
  },
};

function turretGeo(kind) {
  const b = new Builder(); // barrels point to -z: back at you
  b.cyl(0.3, 0.26, 0.22, DARK, 0, 0.1, 0);
  if (kind === 'pod') {
    b.box(1.0, 0.6, 0.95, 0x6d7a45, 0, 0.5, 0, { rx: 0.35 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) b.cyl(0.12, 0.12, 0.2, 0xd8361f, -0.3 + i * 0.3, 0.52 + j * 0.25, -0.5 + j * 0.06, HP + 0.35);
  } else {
    b.box(0.4, 0.3, 0.5, 0x565b66, 0, 0.34, 0); b.box(0.72, 0.5, 0.07, STEEL, 0, 0.42, -0.26, { tx: 0.75 });
    b.pair((s) => b.cyl(0.055, 0.055, 0.95, 0x17181c, s * 0.1, 0.38, -0.65, HP, 0, 8)); b.box(0.3, 0.22, 0.3, 0x707a3a, 0.32, 0.3, 0.05);
  }
  return b.build();
}

const cache = {};
// Returns a Group with .body (tilts), .wheels (spin), .turret, .mat (own material for hit flashes)
export function makeCar(kind) {
  const d = (cache[kind] ||= (() => { const r = DEFS[kind](); if (r.turret) r.tg = turretGeo(r.turret[4]); return r; })());
  const g = new THREE.Group(), body = new THREE.Group(), mat = baseMat.clone();
  const mesh = (geo, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  mesh(d.geo, body); g.add(body);
  const wheels = [];
  for (const [x, y, z, r, w] of d.wheels) for (const s of [1, -1]) { const m = mesh(wheelGeo(r, w), g); m.position.set(s * x, y, z); m.userData.r = r; wheels.push(m); }
  let turret = null;
  if (d.turret) { turret = mesh(d.tg, body); turret.position.set(d.turret[0], d.turret[1], d.turret[2]); turret.scale.setScalar(d.turret[3]); }
  return Object.assign(g, { body, wheels, turret, mat });
}

export function barrelGeo() {
  const b = new Builder(); b.cyl(0.42, 0.42, 1.05, 0xd3301f, 0, 0, 0, 0, HP, 12);
  for (const x of [-0.35, 0, 0.35]) b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.09, 12), x ? 0x7d1a12 : 0xf3d23b, x, 0, 0, 0, 0, HP);
  return b.build();
}
export function barricadeGeo() {
  const b = new Builder();
  b.box(3.0, 1.25, 1.1, 0x2d6f86, 0, 0.66, 0); for (let i = 0; i < 9; i++) b.box(0.1, 1.2, 1.18, 0x24596c, -1.32 + i * 0.33, 0.66, 0);
  for (let i = 0; i < 6; i++) b.box(0.5, 0.26, 0.06, i % 2 ? 0xf6f1e6 : 0xe0301f, -1.25 + i * 0.5, 1.0, -0.62);
  b.pair((s) => b.cyl(0.14, 0.14, 0.2, 0xffb02a, s * 1.3, 1.4, -0.3)); return b.build();
}
export function rocketGeo() {
  const b = new Builder(); b.cyl(0.14, 0.14, 0.8, 0xe8e2d4, 0, 0, 0, HP); b.cone(0.15, 0.34, 0xe0301f, 0, 0, 0.56, HP, 0, 8);
  b.box(0.5, 0.04, 0.24, 0xe0301f, 0, 0, -0.34); b.box(0.04, 0.5, 0.24, 0xe0301f, 0, 0, -0.34); return b.build();
}
