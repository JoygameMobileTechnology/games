// Base Demolish · 3D scene: building, enemies, cannon, shells, effects, boosters. Reads the simulation, never changes it.
(function (g) {
  "use strict";
  const T = g.THREE, M = g.BDModels, S = g.BDSim, PI = Math.PI, deg = PI / 180;
  const XRAY_WEAPON_LAYER = 1;
  const CAM = { pos: [0, 13.43, -45.1], pitch: 3.47, fov: 47.9 };
  const BG = { T_BG_shamo: "bg-desert", T_BG_chengshi: "bg-city-site", T_BG_chengshi1: "bg-city-plaza", T_BG_chengshi2: "bg-city-clear", T_BGchengshi2: "bg-city-clear", T_BG_chengshi3: "bg-city-dusk", T_BG_BingChuan: "bg-glacier", T_BG_XuanYa: "bg-cliff", T_BG_xuanya: "bg-cliff", T_BG_HangMu: "bg-carrier" };
  const MATS = { // material index in level data -> textures (assets/materials.json)
    0: { map: "woodA", k: [1.34, 1.12, 0.84] }, 1: { map: "woodB", n: "woodBn", k: [1.06, 0.93, 0.75] }, 2: { map: "stone", n: "stoneN", c: 0xffffff }, 3: { map: "stone", n: "stoneN", c: 0xffffff }, 4: { map: "concrete", c: 0xb9c0c8 }, 5: { map: "concrete", c: 0xffffff }, 6: { map: "steelA", c: 0xffffff, steel: 1 }, 7: { map: "glass", glass: 1 }, 8: { map: "glass", glass: 1 }, 9: { map: "crate", k: [1.15, 1.1, 1.0] }, 10: { map: "concrete", c: 0xffffff }, 11: { map: "steelB", n: "steelN", c: 0xffffff, steel: 1 },
    // levels 21-600 (data/textures2.js; balloons and missiles carry only a matcap in the rip, so they get solid colours)
    12: { c: 0x3b3430 }, 13: { c: 0xe8342c, shiny: 1 }, 14: { map: "gate2" }, 15: { map: "stripe" }, 16: { map: "gate" }, 17: { map: "yellowConc" }, 18: { map: "window" }, 19: { map: "glass2", glass: 1 },
    20: { map: "brickH" }, 21: { map: "brickV" }, 22: { map: "stoneL" }, 23: { map: "brick" }, 24: { map: "paint" }, 25: { map: "glass3", glass: 1 }, 26: { c: 0x2f7fe8, shiny: 1 }, 27: { map: "rope" },
    28: { c: 0xf5c518, shiny: 1 }, 29: { c: 0x3fbf4a, shiny: 1 }, 30: { map: "ice", ice: 1 }, 31: { map: "rock" }, 32: { map: "rope" }, 33: { map: "tin", steel: 1 }, 34: { map: "tin", steel: 1 }, 35: { map: "tin", steel: 1 },
    36: { map: "airship" }, 37: { map: "airship" }, 38: { c: 0xe9ecef, shiny: 1 }, 39: { map: "turret" }, 40: { map: "turret" }, 41: { map: "btnG" }, 42: { map: "btnR" }, 43: { c: 0xfff1a8, lit: 1 },
    44: { map: "hostage" }, 45: { map: "rope" }, 46: { map: "hostage" }, 47: { c: 0xd8322a, shiny: 1 }, 48: { map: "brushed", steel: 1 }, 49: { map: "tank" }, 50: { c: 0x6d7378, steel: 1 }, 51: { map: "paint" }
  };
  const DROP = 0.36; // the reference cannon sits this much lower in the frame than its launch point
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3), back = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  // ---------- idle poses: [bodyY, lean x, lean z, turn y, head x, head y, head z, armL x, armL z, armR x, armR z, legL x, legR x, sit] ----------
  const P0 = [0, 0, 0, 0, 0, 0, 0, 0, -0.16, 0, 0.16, 0, 0, 0], s = Math.sin, ab = Math.abs;
  const POSE = {
    Idle2: (t) => [0, 0, s(t * 1.7) * 0.05, 0, 0, s(t * 0.9) * 0.45, 0, s(t * 1.7) * 0.15, -0.2, -s(t * 1.7) * 0.15, 0.2, 0, 0, 0],
    Cheering: (t) => [ab(s(t * 6)) * 0.07, 0, 0, 0, -0.12, 0, s(t * 6) * 0.08, 0, -2.6 + s(t * 12) * 0.25, 0, 2.6 - s(t * 12) * 0.25, 0, 0, 0],
    Dancing: (t) => [ab(s(t * 5)) * 0.05, 0, s(t * 5) * 0.2, s(t * 2.5) * 0.5, 0, 0, -s(t * 5) * 0.2, s(t * 5) * 1.1, -0.9, -s(t * 5) * 1.1, 0.9, s(t * 5) * 0.4, -s(t * 5) * 0.4, 0],
    Dodging: (t) => [-0.03, 0.12, s(t * 3.2) * 0.42, 0, 0, 0, -s(t * 3.2) * 0.15, -0.6, -0.7, -0.6, 0.7, 0, 0, 0],
    Cold: (t) => [0, 0.16, s(t * 34) * 0.018, 0, 0.18, s(t * 1.1) * 0.2, 0, -1.25, 0.55, -1.25, -0.55, 0, 0, 0],
    Drunk: (t) => [0, s(t * 1.9) * 0.16, s(t * 1.35) * 0.28, s(t * 0.8) * 0.5, s(t * 2.1) * 0.2, 0, s(t * 1.35 + 1) * 0.3, s(t * 1.6) * 0.5, -0.55, s(t * 1.9) * 0.5, 0.55, s(t * 1.35) * 0.18, -s(t * 1.35) * 0.18, 0],
    Sleep: (t) => [-0.16, 0.2, 0, 0, 0.42 + s(t * 1.5) * 0.06, 0, 0.18, -0.35, -0.12, -0.35, 0.12, -1.45, -1.45, 1],
    Taunt: (t) => [ab(s(t * 4)) * 0.03, -0.1, 0, 0, -0.1, s(t * 8) * 0.16, 0, 0, -0.95, -2.2 + s(t * 9) * 0.35, 0.35, 0, 0, 0],
    Yawn: (t) => { const k = 0.5 - 0.5 * Math.cos(t * 1.3); return [k * 0.02, -0.2 * k, 0, 0, -0.42 * k, 0, 0, 0, -0.2 - 2.35 * k, -1.9 * k, 0.25, 0, 0, 0]; },
    Jump: (t) => { const k = Math.max(0, s(t * 5)); return [k * 0.3, 0, 0, 0, 0, 0, 0, 0, -0.3 - k * 1.7, 0, 0.3 + k * 1.7, k * 0.35, k * 0.35, 0]; },
    Fall: (t) => [0, 0, s(t * 9) * 0.2, 0, -0.35, 0, 0, s(t * 17) * 0.7, -2.4, -s(t * 17) * 0.7, 2.4, s(t * 15) * 0.7, -s(t * 15) * 0.7, 0]
  };
  const KEYS = ["Idle2", "Cheering", "Dancing", "Dodging", "Cold", "Drunk", "Sleep", "Taunt", "Yawn", "Jump"];

  // Unity stores normal maps as x = alpha, y = green
  const unpack = (m, k) => { m.normalScale.set(k, k); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "vec4 nT=texture2D(normalMap,vNormalMapUv);vec3 mapN=vec3(nT.a*2.-1.,nT.g*2.-1.,0.);mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=normalize(tbn*mapN);"); }; m.customProgramCacheKey = () => "bdn"; };
  class Scene {
    constructor(canvas) {
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false; r.setClearColor(0x68bbfe, 1);
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(CAM.fov, 0.45, 0.5, 400); this.t = 0; this.shake = 0; this.quality = 0; this.view = { fov: CAM.fov, look: null, k: 0, dist: 0, win: null };
      const key = this.key = new T.DirectionalLight(0xffffff, PI * 0.78); key.position.set(-26.8 * 1.3, 38.9 * 1.3 + 8, -16.5 * 1.3); key.target.position.set(0, 9, 2); key.castShadow = true; const c = key.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -22; c.near = 5; c.far = 120; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.05; key.shadow.intensity = 0.62; key.shadow.radius = 3; this.scene.add(key, key.target);
      const fill = new T.DirectionalLight(0xe4e4e4, PI * 0.4); fill.position.set(-23.8, 27.3, -34.4); this.scene.add(fill); this.scene.add(new T.AmbientLight(0xffffff, PI * 0.36));
      this.tex = {}; this._ground(); this._cannon(); this._fx(); this._chips(); this.level = new T.Group(); this.scene.add(this.level); this.dyn = new T.Group(); this.scene.add(this.dyn); this._lensInit(); this.setQuality(0);
    }
    setQuality(hi) { this.quality = hi ? 1 : 0; const n = hi ? 2048 : 1024; if (this.key.shadow.mapSize.x !== n) { this.key.shadow.mapSize.set(n, n); if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; } } if (this.w) this.resize(this.w, this.h); }
    resize(w, h) { this.w = w; this.h = h; this.dpr = Math.min(g.devicePixelRatio || 1, this.quality ? 3 : 2); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this._camera(); const need = Math.tan(25 * deg) * 497 / 1024, have = Math.tan(CAM.fov / 2 * deg) * w / h; const k = Math.max(1.035, have * 1.05 / need); this.plate.scale.set(k, k, 1); }
    load() { const TX = Object.assign({}, g.BD_TEX, g.BD_TEX2 || {}); return Promise.all(Object.keys(TX).map((k) => new Promise((ok) => { const im = new Image(); im.onload = () => { const t = new T.Texture(im); t.colorSpace = /N$|n$/.test(k) && k !== "wooden" && /^(woodBn|stoneN|steelN|ropeN)$/.test(k) ? T.NoColorSpace : T.SRGBColorSpace; if (!/^bg|vfx/.test(k)) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; } else t.generateMipmaps = !/^bg/.test(k), t.minFilter = /^bg/.test(k) ? T.LinearFilter : T.LinearMipmapLinearFilter; t.needsUpdate = true; this.tex[k] = t; ok(); }; im.onerror = () => ok(); im.src = TX[k]; }))).then(() => { this.fx.mat.uniforms.map.value = this.tex.vfx; g.BD_TEX = {}; g.BD_TEX2 = {}; }); }
    // ---------- backdrop, ground shadow ----------
    _ground() {
      const D = 170, H = 2 * D * Math.tan(25 * deg); this.plate = new T.Mesh(new T.PlaneGeometry(H * 497 / 1024, H), new T.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, fog: false })); const p = CAM.pitch * deg; this.plate.position.set(0, CAM.pos[1] - Math.sin(p) * D, CAM.pos[2] + Math.cos(p) * D); this.plate.rotation.set(0, PI, 0); this.plate.rotation.order = "YXZ"; this.plate.rotation.x = p; this.plate.renderOrder = -10; this.scene.add(this.plate);
      const sh = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ color: 0x1b2433, opacity: 0.62 })); sh.rotation.x = -PI / 2; sh.position.y = 0.0; sh.receiveShadow = true; sh.renderOrder = -5; this.scene.add(sh); this.floor = sh;
      const cg = document.createElement("canvas"); cg.width = cg.height = 64; const x = cg.getContext("2d"), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(10,14,24,.62)"); q.addColorStop(0.55, "rgba(10,14,24,.28)"); q.addColorStop(1, "rgba(10,14,24,0)"); x.fillStyle = q; x.fillRect(0, 0, 64, 64); this.blobTex = new T.CanvasTexture(cg);
    }
    // ---------- cannon ----------
    _cannon() { const c = this.cannon = M.cannon(); c.root.position.set(0, 9.6 - DROP, -37.3); c.root.scale.setScalar(1.6); this.scene.add(c.root); this.aimY = 0; this.aimP = -2; this.tgtY = 0; this.tgtP = -2; this.recoil = -1; this.reject = -1; c.root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.layers.enable(XRAY_WEAPON_LAYER); } }); this._pose(0); }
    aimAt(yaw, pitch, now) { this.tgtY = yaw; this.tgtP = pitch; if (now) { this.aimY = yaw; this.aimP = pitch; } }
    _pose(dt) {
      const c = this.cannon, k = 1 - Math.pow(0.0000001, dt * 1.4 + 1e-9); this.aimY = lerp(this.aimY, this.tgtY, dt ? k : 1); this.aimP = lerp(this.aimP, this.tgtP, dt ? k : 1); c.yaw.rotation.y = this.aimY * deg; c.barrel.rotation.x = -this.aimP * deg;
      let z = 1, xy = 1, bk = 0; if (this.recoil >= 0) { this.recoil += dt; const t = this.recoil; let a = t < 0.06 ? easeOut(t / 0.06) : t < 0.39 ? 1 - back(clamp((t - 0.06) / 0.33, 0, 1)) : 0; z = 1 - 0.17 * a; xy = 1 + 0.09 * a; bk = -0.17 * a; if (t > 0.4) this.recoil = -1; }
      let sx = 0; if (this.reject >= 0) { this.reject += dt; const t = this.reject; sx = t < 0.055 ? t / 0.055 : t < 0.11 ? 1 - 2 * (t - 0.055) / 0.055 : t < 0.22 ? -1 + (t - 0.11) / 0.11 : 0; if (t > 0.22) this.reject = -1; }
      c.squash.scale.set(xy, xy, z); c.squash.position.z = bk; c.yaw.position.x = sx * 0.05;
    }
    // ---------- effects: one instanced billboard batch ----------
    _fx() {
      const N = 220, q = new T.PlaneGeometry(1, 1), geo = new T.InstancedBufferGeometry(); geo.index = q.index; geo.attributes.position = q.attributes.position; geo.attributes.uv = q.attributes.uv; const A = (n) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(T.DynamicDrawUsage); return a; }; geo.setAttribute("aP", A(4)); geo.setAttribute("aR", A(3)); geo.setAttribute("aC", A(4)); geo.instanceCount = 0;
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: null } }, vertexShader: "attribute vec4 aP;attribute vec3 aR;attribute vec4 aC;varying vec2 vU;varying vec4 vC;varying float vA;void main(){float c=cos(aR.x),s=sin(aR.x);vec4 m=viewMatrix*vec4(aP.xyz,1.);m.xy+=mat2(c,s,-s,c)*position.xy*aP.w;gl_Position=projectionMatrix*m;gl_Position.z-=.0006*gl_Position.w;float col=mod(aR.y,4.),row=floor(aR.y/4.);vU=vec2((col+uv.x)/4.,1.-(row+1.-uv.y)/4.);vC=aC;vA=aR.z;}", fragmentShader: "uniform sampler2D map;varying vec2 vU;varying vec4 vC;varying float vA;void main(){vec4 t=texture2D(map,vU);t.rgb*=vC.rgb;float a=t.a*vC.a;if(a<.004)discard;gl_FragColor=vec4(t.rgb*a,a*(1.-vA));\n#include <colorspace_fragment>\n}" });
      mat.fragmentShader = mat.fragmentShader.replace("\n#include <colorspace_fragment>\n", "gl_FragColor.rgb=linearToOutputTexel(vec4(t.rgb,1.)).rgb*a;"); const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 30; this.scene.add(m); this.fx = { N, geo, mat, m, list: [] };
    }
    // cell: 0,1 puff 2 dust 3 muzzle 4 fire 5 glow 6 star 7 ghost 8 ring 9 glint 10 smoke 12 stone puff
    spawn(cell, p, o) { const L = this.fx.list; if (L.length >= this.fx.N) L.shift(); const e = Object.assign({ cell, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 0.5, t: 0, s0: 1, s1: 1.5, r: Math.random() * 6.28, vr: 0, c: [1, 1, 1], a: 1, add: 0, fin: 0.08 }, o); L.push(e); return e; }
    _fxStep(dt) {
      const F = this.fx, L = F.list, P = F.geo.attributes.aP.array, R = F.geo.attributes.aR.array, C = F.geo.attributes.aC.array; let n = 0;
      for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; e.t += dt; if (e.t < 0) continue; if (e.t >= e.life) { L.splice(i, 1); continue; } const d = Math.pow(1 - Math.min(0.99, e.drag), dt * 10); e.vx *= d; e.vy = e.vy * d - e.g * dt; e.vz *= d; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.r += e.vr * dt; if (e.each) e.each(e); }
      for (const e of L) { if (e.t < 0) continue; const k = e.t / e.life, sz = lerp(e.s0, e.s1, easeOut(k)), a = e.a * Math.min(1, e.t / e.fin + 0.3) * (e.hold ? clamp((1 - k) / (1 - e.hold), 0, 1) : 1 - k * k); P.set([e.x, e.y, e.z, sz], n * 4); R.set([e.r, e.cell, e.add], n * 3); C.set([e.c[0], e.c[1], e.c[2], a], n * 4); n++; }
      F.geo.instanceCount = n; for (const k of ["aP", "aR", "aC"]) F.geo.attributes[k].needsUpdate = true;
    }
    _chips() { const N = 90, geo = new T.BoxGeometry(1, 1, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setY(i, p.getY(i) * 0.45); geo.computeVertexNormals(); } const m = new T.InstancedMesh(geo, M.toon(0xffffff), N); m.frustumCulled = false; m.count = N; m.instanceMatrix.setUsage(T.DynamicDrawUsage); const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { m.setMatrixAt(i, z); m.setColorAt(i, new T.Color(1, 1, 1)); } this.scene.add(m); this.chips = { m, N, i: 0, l: new Array(N).fill(null) }; }
    chip(p, col, n, sp, size) { const c = this.chips, C = new T.Color(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = rnd(0.2, 1), k = c.i++ % c.N; c.l[k] = { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * sp * u, vy: rnd(0.3, 1.1) * sp, vz: -Math.abs(Math.sin(a)) * sp * u * 0.9, s: size * rnd(0.6, 1.4), t: 0, L: rnd(0.55, 1.05), ax: new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), w: rnd(6, 16) }; C.set(col).multiplyScalar(rnd(0.8, 1.1)); c.m.setColorAt(k, C); } c.m.instanceColor.needsUpdate = true; }
    _chipStep(dt) { const c = this.chips, m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(); for (let i = 0; i < c.N; i++) { const e = c.l[i]; if (!e) continue; e.t += dt; if (e.t > e.L) { c.l[i] = null; c.m.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; } e.vy -= 13 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.y < 0.05) { e.y = 0.05; e.vy *= -0.35; e.vx *= 0.6; e.vz *= 0.6; } const k = e.s * Math.min(1, (e.L - e.t) * 5); c.m.setMatrixAt(i, m.compose(v.set(e.x, e.y, e.z), q.setFromAxisAngle(e.ax, e.t * e.w), sc.set(k * 1.5, k * 0.7, k))); } c.m.instanceMatrix.needsUpdate = true; }
    // ---------- level ----------
    material(i) {
      if (!this.mats) this.mats = {}; if (this.mats[i]) return this.mats[i]; const d = MATS[i], t = this.tex; let m;
      if (d.ice) m = new T.MeshPhongMaterial({ color: 0xdff3ff, map: t[d.map], transparent: true, opacity: 0.82, shininess: 70, specular: 0xffffff });
      else if (d.shiny) m = new T.MeshPhongMaterial({ color: d.c, shininess: 60, specular: 0x666666 });
      else if (d.lit) m = new T.MeshBasicMaterial({ color: d.c });
      else if (d.glass) m = new T.MeshPhongMaterial({ color: 0x9fc4ff, map: t[d.map], transparent: true, opacity: 0.58, shininess: 90, specular: 0xbcd8ff, depthWrite: false, side: T.DoubleSide });
      else m = d.steel ? new T.MeshPhongMaterial({ color: d.c, map: t[d.map], normalMap: d.n ? t[d.n] : null, shininess: 26, specular: 0x3a4250 }) : new T.MeshToonMaterial({ color: d.c || 0xffffff, map: t[d.map], normalMap: d.n ? t[d.n] : null, gradientMap: M.gradient() });
      if (d.k) m.color.setRGB(...d.k); if (m.normalMap) unpack(m, 0.7); m.shadowSide = T.FrontSide; this.mats[i] = m; return m;
    }
    clear() { for (const c of [...this.level.children]) { this.level.remove(c); if (c.isBatchedMesh) c.dispose(); } for (const c of [...this.dyn.children]) this.dyn.remove(c); this.batches = []; this.actors = []; this.shellMap = new Map(); this.ropeM = []; this.fx.list.length = 0; this.chips.l.fill(null); const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.chips.N; i++) this.chips.m.setMatrixAt(i, z); this.boost = null; this.bo = { heli: null, mis: new Map(), dro: new Map() }; this.emo = null; this.mark = null; }
    build(sim, animate) {
      this.clear(); this.sim = sim; const L = sim.level, geo = S.geo(), byMat = new Map(); this.sims = sim; this.plate.material.map = this.tex[BG[L.bg] || "bg-desert"]; this.plate.material.needsUpdate = true;
      const add = (mat, mesh) => { let b = byMat.get(mat); if (!b) byMat.set(mat, b = { mat, meshes: new Map(), n: 0 }); b.meshes.set(mesh, -1); b.n++; };
      for (const p of L.pieces) { for (const v of p.iv) add(v[1], v[0]); for (const v of p.sh) add(v[1], v[0]); }
      for (const b of byMat.values()) { let nv = 0, ni = 0; for (const k of b.meshes.keys()) { nv += geo[k].nv; ni += geo[k].ix.length; } const bm = new T.BatchedMesh(b.n, nv, ni, this.material(b.mat)); bm.perObjectFrustumCulled = false; bm.sortObjects = false; bm.frustumCulled = false; bm.castShadow = !MATS[b.mat].glass; bm.receiveShadow = true; bm.userData.glass = !!MATS[b.mat].glass; if (bm.userData.glass) bm.renderOrder = 10;
        for (const k of b.meshes.keys()) { const q = geo[k], G = new T.BufferGeometry(), ib = new T.InterleavedBuffer(q.v, 8); const f = (o, n) => { const a = new Float32Array(q.nv * n); for (let i = 0; i < q.nv; i++) for (let j = 0; j < n; j++) a[i * n + j] = q.v[i * 8 + o + j]; return new T.BufferAttribute(a, n); }; void ib; G.setAttribute("position", f(0, 3)); G.setAttribute("normal", f(3, 3)); G.setAttribute("uv", f(6, 2)); G.setIndex(new T.BufferAttribute(q.ix, 1)); b.meshes.set(k, bm.addGeometry(G)); } b.bm = bm; this.level.add(bm); this.batches.push(bm); }
      const white = new T.Color(1, 1, 1), M4 = (a) => new T.Matrix4().set(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1);
      this.pv = sim.pieces.map((P) => { const p = P.src, mk = (v) => { const b = byMat.get(v[1]), id = b.bm.addInstance(b.meshes.get(v[0])); b.bm.setColorAt(id, white); return { bm: b.bm, id, m: M4(v.slice(2)) }; }; const iv = p.iv.map(mk), sh = p.sh.map(mk); if (iv.length) for (const x of sh) x.bm.setVisibleAt(x.id, false); return { P, iv, sh, whole: true, seen: new Map(), stat: false }; });
      for (const e of sim.enemies) { const a = e.boss ? ((L.n / 10) % 2 ? M.warlock() : M.mummy()) : M.ninja(); /* boss looks alternate: warlock on 10, 30, 50..., mummy on 20, 40, 60... */ a.e = e; a.scale = e.s; a.root.scale.setScalar(e.s * (e.boss ? 1.28 : 1)); a.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.level.add(a.root); a.pose = P0.slice(); a.from = P0.slice(); a.st = "Idle2"; a.k = 1; a.next = rnd(1, 8); a.stT = rnd(0, 5); a.ph = rnd(0, 6); a.flash = 0; a.pop = animate ? -0.25 - this.actors.length * 0.035 : 1; a.blob = new T.Mesh(this.blobGeo || (this.blobGeo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)), new T.MeshBasicMaterial({ map: this.blobTex, transparent: true, depthWrite: false })); a.blob.renderOrder = 2; this.level.add(a.blob); this.actors.push(a); }
      this._ropeBuild(sim); this.enter = animate ? 0 : 1; this.tauntAt = 0; this._sync(1, true); this._camera();
    }
    _ropeBuild(sim) {
      if (!sim.ropes.length) return; const mat = new T.MeshToonMaterial({ map: this.tex.rope, normalMap: this.tex.ropeN, gradientMap: M.gradient() }); mat.color.setRGB(3.0, 2.0, 0.95); unpack(mat, 0.8); this.ropeM = sim.ropes.map((r) => { const R = Math.max(0.09, (r.d || 0.2) / 2), n = 10, G = new T.CylinderGeometry(R, R, 1, 7, n, true); const uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * r.len / (R * 5)); const m = new T.Mesh(G, mat); m.frustumCulled = false; m.castShadow = true; this.level.add(m); return { r, m, R, n, pts: null, base: null }; });
    }
    _ropeStep(dt) { // taut = straight; a loose end hangs as a small verlet string
      for (const o of this.ropeM) { const r = o.r, a = this._end(r.a), b = this._end(r.b), n = o.n; const pos = o.m.geometry.attributes.position; let P;
        if (r.alive) { const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), sag = Math.min(1.5, Math.sqrt(Math.max(0, r.len * r.len - d * d)) * 0.5); P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - sag * 4 * u * (1 - u), z: lerp(a.z, b.z, u) }); } o.pts = P.map((p) => ({ ...p, px: p.x, py: p.y, pz: p.z })); }
        else { P = o.pts; if (!P) continue; const fix = r.loose === "a" ? n : 0, F = fix ? b : a, seg = r.len / n, k = Math.min(dt, 0.033); for (const p of P) { const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985, vz = (p.z - p.pz) * 0.985; p.px = p.x; p.py = p.y; p.pz = p.z; p.x += vx; p.y += vy - 13 * k * k; p.z += vz; if (p.y < 0.1) p.y = 0.1; } for (let it = 0; it < 8; it++) { P[fix].x = F.x; P[fix].y = F.y; P[fix].z = F.z; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz) || 1e-6, e = (d - seg) / d / 2; p.x += dx * e; p.y += dy * e; p.z += dz * e; q.x -= dx * e; q.y -= dy * e; q.z -= dz * e; } } }
        for (let i = 0; i <= n; i++) { const p = P[n - i], A = P[Math.min(n, n - i + 1)], B = P[Math.max(0, n - i - 1)]; let tx = A.x - B.x, ty = A.y - B.y, tz = A.z - B.z; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let ux = -tz, uz = tx; const m = Math.hypot(ux, uz); if (m < 0.01) { ux = 1; uz = 0; } else { ux /= m; uz /= m; } const vx = ty * uz, vy = tz * ux - tx * uz, vz = -ty * ux; for (let j = 0; j <= 7; j++) { const w = j / 7 * 2 * PI, c = Math.cos(w) * o.R, sn = Math.sin(w) * o.R, id = i * 8 + j; pos.setXYZ(id, p.x + ux * c + vx * sn, p.y + vy * sn, p.z + uz * c + vz * sn); } } pos.needsUpdate = true; o.m.geometry.computeVertexNormals(); }
    }
    _end(e) { return this.sim.ropeEnd(e); }
    // copy body motion into the batches; alpha interpolates between the last two physics steps
    _sync(al, all) {
      const m = this._m || (this._m = new T.Matrix4()), m2 = this._m2 || (this._m2 = new T.Matrix4()), v = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), one = new T.Vector3(1, 1, 1), sc = new T.Vector3(); const sim = this.sim, t = sim.t - (1 - al) * S.DT;
      const en = this.enter < 1 ? 0.94 + 0.06 * easeOut(this.enter) : 1, ey = this.enter < 1 ? -(1 - easeOut(this.enter)) * 0.8 : 0; const pre = en !== 1 ? new T.Matrix4().compose(new T.Vector3(0, ey, 0), new T.Quaternion(), new T.Vector3(en, en, en)) : null; const force = all || !!pre || this._pre; this._pre = !!pre;
      const mat = (b) => { v.set(lerp(b.pp.x, b.p.x, al), lerp(b.pp.y, b.p.y, al), lerp(b.pp.z, b.p.z, al)); q.set(b.pq.x, b.pq.y, b.pq.z, b.pq.w); q2.set(b.q.x, b.q.y, b.q.z, b.q.w); q.slerp(q2, al); m.compose(v, q, one); if (pre) m.premultiply(pre); return m; };
      for (const pv of this.pv) { const P = pv.P;
        if (P.intact) { const b = P.body; if (!b.alive) { if (!pv.gone) { pv.gone = true; for (const x of pv.iv.concat(pv.sh)) x.bm.setVisibleAt(x.id, false); } continue; } if (!force && !b.moving && pv.stat && !b.shrinkAt) continue; pv.stat = !b.moving && b.pp === b.p; mat(b); if (b.shrinkAt) { const k = clamp(1 - (t - b.shrinkAt), 0.001, 1); m.scale(sc.set(k, k, k)); } for (const x of pv.iv.length ? pv.iv : pv.sh) x.bm.setMatrixAt(x.id, m2.multiplyMatrices(m, x.m)); continue; }
        if (pv.whole) { pv.whole = false; for (const x of pv.iv) x.bm.setVisibleAt(x.id, false); for (const x of pv.sh) x.bm.setVisibleAt(x.id, true); pv.st = new Array(pv.sh.length).fill(null); }
        let last = null; for (let k = 0; k < pv.sh.length; k++) { const b = P.bodyOf[k], x = pv.sh[k]; if (!b || !b.alive) { if (pv.st[k] !== 0) { pv.st[k] = 0; x.bm.setVisibleAt(x.id, false); } continue; } if (!force && pv.st[k] === b && !b.moving && !b.shrinkAt && b.still) continue; const first = pv.st[k] !== b; pv.st[k] = b; if (last !== b) { mat(b); last = b; if (b.shrinkAt) { const u = clamp(1 - (t - b.shrinkAt), 0.001, 1); m.scale(sc.set(u, u, u)); } } 
          if (b.single) { const s = P.sh[k], f = 0.93; m2.copy(x.m); const e = m2.elements; e[12] = -s.h.c[0]; e[13] = -s.h.c[1]; e[14] = -s.h.c[2]; m2.premultiply(this._sm || (this._sm = new T.Matrix4().makeScale(f, f, f))).premultiply(m); if (first) x.bm.setColorAt(x.id, this._shade || (this._shade = new T.Color(0.86, 0.86, 0.87))); } else m2.multiplyMatrices(m, x.m); x.bm.setMatrixAt(x.id, m2); }
      }
      for (const b of sim.bodies) if (b.kind === "piece") b.still = !b.moving && b.pp === b.p;
      this.pre = pre;
    }
    // ---------- actors ----------
    _actors(dt, al) {
      const sim = this.sim, v = new T.Vector3(); let alive = 0; for (const a of this.actors) if (!a.e.dead) alive++;
      for (const a of this.actors) { const e = a.e; a.stT += dt; a.next -= dt; a.flash = Math.max(0, a.flash - dt); if (a.pop < 1) { a.pop += dt / 0.22; }
        const pk = a.pop < 0 ? 0.001 : a.pop < 1 ? Math.max(0.001, back(a.pop)) : 1; const S0 = a.scale * (e.boss ? 1.28 : 1) * pk; let br = 1 + Math.sin(this.t * 5.2 + a.ph) * 0.022;
        if (!e.dead) {
          const falling = sim.attacked && e.v.y < -2.2; if (falling && a.st !== "Fall") this._state(a, "Fall"); else if (!falling && a.st === "Fall") this._state(a, "Idle2"), a.next = rnd(0.5, 2); else if (a.next <= 0) { const idle = a.st === "Idle2"; this._state(a, idle ? KEYS[1 + Math.floor(Math.random() * 9)] : "Idle2"); a.next = idle ? rnd(4, 8) : rnd(1, 8); }
          a.k = Math.min(1, a.k + dt / 0.15); const t = POSE[a.st](a.stT); for (let i = 0; i < 14; i++) a.pose[i] = lerp(a.from[i], t[i], a.k);
          v.set(lerp(e.pp.x, e.p.x, al), lerp(e.pp.y, e.p.y, al), lerp(e.pp.z, e.p.z, al)); if (this.pre) v.applyMatrix4(this.pre); a.root.position.copy(v); a.root.quaternion.set(e.q.x, e.q.y, e.q.z, e.q.w); a.root.scale.set(S0 / Math.sqrt(br), S0 * br, S0 / Math.sqrt(br));
          a.blob.visible = e.support || e.onGround || !sim.attacked; a.blob.position.set(v.x, v.y + 0.03, v.z); a.blob.scale.setScalar(S0 * 0.85); a.blob.material.opacity = 0.9 * pk;
        } else { const c = e.corpse; a.blob.visible = false; const age = sim.t - e.diedAt; if (!a.died) { a.died = true; a.flash = 0.11; a.k = 1; } if (c && c.alive) { v.set(lerp(c.pp.x, c.p.x, al), lerp(c.pp.y, c.p.y, al), lerp(c.pp.z, c.p.z, al)); a.root.position.copy(v); a.root.quaternion.set(c.q.x, c.q.y, c.q.z, c.q.w); const w = Math.min(1, Math.hypot(c.w.x, c.w.y, c.w.z) / 5 + Math.abs(c.v.y) / 9), tt = age * 14; const P = [0, 0.1, 0, 0, 0.35 * s(tt * 0.6) * w + 0.2, 0, 0.4 * s(tt * 0.7) * w, s(tt) * 1.3 * w, -0.9 - w * 0.9, -s(tt * 1.1) * 1.3 * w, 0.9 + w * 0.9, s(tt * 0.9) * 0.9 * w, -s(tt * 0.8) * 0.9 * w, 0]; for (let i = 0; i < 14; i++) a.pose[i] = lerp(a.pose[i], P[i], Math.min(1, dt * 18)); const sq = age < 0.12 ? 1 + 0.16 * Math.sin(age / 0.12 * PI) : 1, sh = clamp((1.65 - age) / 0.4, 0.001, 1); a.root.scale.set(S0 * sq * sh, S0 / sq * sh, S0 * sq * sh); a.last = v.clone(); } else a.root.visible = false; }
        this._apply(a); const f = a.flash > 0 ? 1 : 0; if (a.lit !== f) { a.lit = f; a.mats.forEach((m, i) => { m.emissive && m.emissive.setHex(f ? 0xffffff : 0); if (m.emissive) m.emissiveIntensity = 0.75; }); }
      }
      if (alive === 1 && sim.fired && this.t - this.tauntAt > 6) { const a = this.actors.find((x) => !x.e.dead); if (a) { this.tauntAt = this.t; this._state(a, "Taunt"); a.next = 3; } }
    }
    _state(a, st) { a.from = a.pose.slice(); a.k = 0; a.st = st; a.stT = rnd(0, 0.4); }
    _apply(a) { const p = a.pose, b = a.body; b.position.y = p[0]; a.hip.rotation.set(p[1], p[3], p[2]); a.head.rotation.set(p[4], p[5], p[6]); a.armL.rotation.set(p[7], 0, p[8]); a.armR.rotation.set(p[9], 0, p[10]); a.legL.rotation.x = p[11]; a.legR.rotation.x = p[12]; }
    // ---------- shells ----------
    _shells(dt, al) {
      const seen = new Set(); for (const b of this.sim.shells) { seen.add(b); let o = this.shellMap.get(b); if (!o) { o = { m: M.shell(S.SHELL_R), last: 0, r: rnd(4, 12), a: 0 }; o.m.traverse((x) => { x.castShadow = true; x.layers.enable(XRAY_WEAPON_LAYER); }); this.dyn.add(o.m); this.shellMap.set(b, o); } const x = lerp(b.pp.x, b.p.x, al), y = lerp(b.pp.y, b.p.y, al), z = lerp(b.pp.z, b.p.z, al); o.m.position.set(x, y, z); o.a += dt * (b.hit ? Math.hypot(b.v.x, b.v.z) * 2 : o.r); if (b.hit) o.m.quaternion.set(b.q.x, b.q.y, b.q.z, b.q.w); else o.m.rotation.set(o.a, 0.4, 0.3); const k = b.hit ? clamp((2.5 - (this.sim.t - b.hitAt)) / 0.5, 0.001, 1) : 1; o.m.scale.setScalar(S.SHELL_R * k);
        if (!b.hit) { o.last -= dt; if (o.last <= 0) { o.last = 0.028; this.spawn(Math.random() < 0.5 ? 0 : 1, { x, y, z }, { life: 0.34, s0: 0.42, s1: 0.75, a: 0.6, vy: 0.4 }); } } }
      for (const [b, o] of this.shellMap) if (!seen.has(b)) { this.dyn.remove(o.m); this.shellMap.delete(b); }
    }
    // ---------- helicopter, rockets, drone (state lives in js/boosters.js) ----------
    _boosters(dt) {
      const B = this.boost, o = this.bo; if (!B) return; const sun = (r) => r.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.frustumCulled = false; } });
      if (B.heli) { if (!o.heli) { o.heli = M.helicopter(); o.heli.root.scale.setScalar(1.05); sun(o.heli.root); this.dyn.add(o.heli.root); } const h = B.heli, m = o.heli; m.root.position.set(h.p.x, h.p.y, h.p.z); m.root.rotation.order = "YXZ"; m.root.rotation.set(h.lean, h.yaw, h.bank); m.rotor.rotation.y += dt * 34; m.tail.rotation.x += dt * 40; } else if (o.heli) { this.dyn.remove(o.heli.root); o.heli = null; }
      const v = new T.Vector3(); for (const m of B.missiles) { let q = o.mis.get(m); if (!q) { q = M.missile(); q.scale.setScalar(0.78); sun(q); this.dyn.add(q); o.mis.set(m, q); this.spawn(5, m.p, { life: 0.16, s0: 2, s1: 2.6, add: 1 }); } q.position.set(m.p.x, m.p.y, m.p.z); if (m.d) { q.lookAt(v.set(m.p.x + m.d.x, m.p.y + m.d.y, m.p.z + m.d.z)); q.rotateZ(m.t * 5); const b = { x: m.p.x - m.d.x * 0.8, y: m.p.y - m.d.y * 0.8, z: m.p.z - m.d.z * 0.8 }; this.spawn(5, b, { life: 0.08, s0: 1, s1: 0.4, add: 1, c: [1, 0.75, 0.3] }); this.spawn(Math.random() < 0.5 ? 0 : 1, b, { life: 0.5, s0: 0.4, s1: 1.1, a: 0.55, vy: 0.3 }); } }
      for (const [m, q] of o.mis) if (!B.missiles.includes(m)) { this.dyn.remove(q); o.mis.delete(m); }
      for (const d of B.drones) { let q = o.dro.get(d); if (!q) { q = M.drone(); q.root.scale.setScalar(0.95); sun(q.root); this.dyn.add(q.root); o.dro.set(d, q); } q.root.position.set(d.p.x, d.p.y + Math.sin(this.t * 9) * 0.04, d.p.z); q.root.rotation.order = "YXZ"; q.root.rotation.set(d.lean, d.yaw, Math.sin(this.t * 5) * 0.06); for (const p of q.props) p.rotation.y += dt * 45; this.mark = d.e; }
      for (const [d, q] of o.dro) if (!B.drones.includes(d)) { this.dyn.remove(q.root); o.dro.delete(d); this.mark = null; }
      for (const a of this.actors) { const on = this.mark === a.e && !a.e.dead ? 1 : 0; if (a.glow !== on) { a.glow = on; a.mats.forEach((m) => { if (m.emissive) { m.emissive.setHex(on ? 0xffc400 : 0); m.emissiveIntensity = 0.6; } }); } }
    }
    // the last survivor gloats with a yellow face over his head
    _emoji(dt) {
      let last = null, n = 0; for (const a of this.actors) if (!a.e.dead) { n++; last = a; } const want = n === 1 && this.sim.fired && !last.e.boss && this.view.k === 0;
      if (want && !this.emo) { const g0 = new T.Group(), y = M.toon(0xffcf24), k = M.toon(0x2a1c10), r = M.toon(0xe0352b); g0.add(M.mesh(new T.SphereGeometry(0.46, 22, 16), y)); for (const x of [-0.16, 0.16]) { const e = M.mesh(new T.SphereGeometry(0.075, 10, 8), k, x, 0.1, -0.42); e.scale.y = 1.5; g0.add(e); } const m = M.mesh(new T.SphereGeometry(0.2, 16, 10, 0, 6.29, 1.57, 1.57), k, 0, -0.06, -0.33); m.scale.set(1.15, 1, 0.7); g0.add(m); const t = M.mesh(new T.SphereGeometry(0.11, 12, 8), r, 0, -0.2, -0.42); t.scale.set(1, 1.15, 0.5); g0.add(t); g0.traverse((o) => { o.castShadow = false; }); this.dyn.add(g0); this.emo = { g: g0, t: 0 }; }
      if (!this.emo) return; const e = this.emo; e.t += want ? dt : 0; if (!want) { e.k = (e.k === undefined ? 1 : e.k) - dt * 6; if (e.k <= 0) { this.dyn.remove(e.g); this.emo = null; return; } } else e.k = Math.min(1, e.t / 0.25);
      if (last && want) e.a = last; if (e.a) { const p = e.a.root.position, s1 = e.a.scale; e.g.position.set(p.x - 0.7 * s1, p.y + 2.35 * s1 + Math.abs(Math.sin(e.t * 5)) * 0.18, p.z - 0.2); e.g.rotation.z = Math.sin(e.t * 6) * 0.22; } e.g.scale.setScalar(Math.max(0.001, back(clamp(e.k, 0, 1))) * 0.95);
    }
    // ---------- events from the simulation ----------
    event(e) {
      const D = { wood: 0xc8955c, stone: 0xa9a9a6, steel: 0x8b97a8, glass: 0xbfdcff };
      if (e.t === "fire") { const p = e.b.start, m = this.cannon.muzzleP || p; this.recoil = 0; const d = { x: e.b.v.x, y: e.b.v.y, z: e.b.v.z }, n = Math.hypot(d.x, d.y, d.z); const f = { x: m.x + d.x / n * 0.5, y: m.y + d.y / n * 0.5, z: m.z + d.z / n * 0.5 }; this.spawn(3, f, { life: 0.11, s0: 1.9, s1: 2.7, a: 1, add: 0.4 }); this.spawn(5, f, { life: 0.14, s0: 3.2, s1: 4.2, a: 0.8, add: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; this.spawn(i & 1, f, { t: -0.02 * (i % 3), life: rnd(0.25, 0.42), s0: 0.4, s1: rnd(0.75, 1.1), vx: Math.cos(a) * 1.7 + d.x * 0.05, vy: Math.sin(a) * 1.5 + 0.6, vz: d.z * 0.05, drag: 0.35, a: 0.6 }); } for (let i = 0; i < 6; i++) this.spawn(5, f, { life: rnd(0.2, 0.4), s0: 0.22, s1: 0.05, vx: rnd(-5, 5), vy: rnd(-2, 5), vz: rnd(2, 8), g: 9, c: [1, 0.7, 0.25], add: 1 }); }
      else if (e.t === "impact") { const c = D[e.on] || 0xc9b79a, st = e.on === "stone" || e.on === "steel", p = { x: e.p.x, y: e.p.y, z: e.p.z - 0.4 }; this.shake = 0.32; for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28); this.spawn(e.on === "wood" ? 2 : st ? 12 : i & 1, p, { t: -0.015 * i, life: rnd(0.35, 0.6), s0: 0.7, s1: rnd(1.6, 2.5), vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.0 + 0.8, vz: -1, drag: 0.4, a: 0.85 }); } this.spawn(8, p, { life: 0.2, s0: 0.5, s1: 2.6, a: 0.8, r: 0 }); this.spawn(5, p, { life: 0.12, s0: 2.4, s1: 1.6, add: 1, a: 0.9 }); this.chip(p, c, e.on === "ground" ? 6 : 12, 5.2, e.on === "glass" ? 0.2 : 0.17); if (e.on === "glass") for (let i = 0; i < 6; i++) this.spawn(9, { x: p.x + rnd(-0.8, 0.8), y: p.y + rnd(-0.8, 0.8), z: p.z }, { t: -rnd(0, 0.15), life: 0.3, s0: 0.3, s1: 0.8, r: rnd(-0.3, 0.3), vr: 2, add: 0.6 }); if (e.on === "ground") this.dust(e.p, 5, 1.5); }
      else if (e.t === "hurt") { const a = this.actors[e.e.i]; if (a) a.flash = 0.075; }
      else if (e.t === "death") { const p = { x: e.e.p.x, y: e.e.p.y + e.e.height * 0.6, z: e.e.p.z - 0.4 }; for (let i = 0; i < 5; i++) this.spawn(9, { x: p.x + rnd(-0.6, 0.6), y: p.y + rnd(-0.6, 0.6), z: p.z - 0.3 }, { t: -i * 0.03, life: 0.32, s0: 0.5, s1: 1.1, r: rnd(-0.3, 0.3), add: 0.5 }); const a = this.actors[e.e.i]; for (let i = 0; i < 3; i++) this.spawn(6, p, { life: 1.7, t: -0.12, s0: 0.42 * a.scale, s1: 0.42 * a.scale, r: 0, vr: 1.5, hold: 0.8, each: (o) => { const c = e.e.corpse, L = a.last; if (!L) return; let hx = L.x, hy = L.y + 1.3, hz = L.z; if (c && c.alive) { const h = S.qrot(c.q, { x: 0, y: 1.05 * a.scale, z: 0 }); hx = c.p.x + h.x; hy = c.p.y + h.y; hz = c.p.z + h.z; } const w = o.t * 5 + i * 2.094; o.x = hx + Math.cos(w) * 0.62 * a.scale; o.z = hz + Math.sin(w) * 0.62 * a.scale; o.y = hy + 0.42 * a.scale; } });
        this.spawn(7, p, { t: -0.35, life: 1.7, s0: 0.7, s1: 1.25, r: 0, vy: 1.7, hold: 0.72, fin: 0.15, a: 0.92, x0: p.x, each: (o) => { o.x = p.x + Math.sin(o.t * 4) * 0.35; o.r = Math.sin(o.t * 4) * 0.16; } }); }
      else if (e.t === "crash") { this.dust(e.p, clamp(2 + e.m * 0.12, 3, 8), clamp(1.1 + e.m * 0.02, 1.2, 2.8)); this.chip({ x: e.p.x, y: 0.3, z: e.p.z }, D[e.mt] || 0xaaaaaa, Math.min(8, 3 + (e.n >> 1)), 4, 0.2); }
      else if (e.t === "land") { if (Math.random() < 0.5) this.dust(e.p, 1, 0.9); }
      else if (e.t === "smoke") { this.shake = Math.max(this.shake, 0.4); for (let i = 0; i < 12; i++) this.spawn(2, { x: rnd(-9, 9), y: rnd(0.4, 2.5), z: rnd(-6, 2) }, { t: -rnd(0, 0.3), life: rnd(1.3, 2.2), s0: 2, s1: rnd(5, 7.5), vx: rnd(-1.4, 1.4), vy: rnd(0.4, 1.4), a: 0.5, drag: 0.1 }); }
      else if (e.t === "rope") this.spawn(1, e.p, { life: 0.35, s0: 0.5, s1: 1.4 }); else if (e.t === "joint") { this.spawn(12, e.p, { life: 0.35, s0: 0.5, s1: 1.4, a: 0.7 }); }
      else if (e.t === "boom") { this.shake = e.small ? 0.25 : 0.5; for (let i = 0; i < (e.small ? 1 : 4); i++) this.spawn(4, { x: e.p.x + rnd(-0.5, 0.5), y: e.p.y + rnd(-0.4, 0.6), z: e.p.z - 0.5 }, { t: -i * 0.045, life: rnd(0.4, 0.62), s0: 1.1, s1: rnd(2.6, 3.9), vy: 1.2, vr: rnd(-1.5, 1.5) }); this.spawn(5, e.p, { life: 0.2, s0: 6, s1: 4, add: 1 }); this.spawn(8, e.p, { life: 0.28, s0: 1, s1: 5.4, a: 0.7, c: [1, 0.85, 0.6] }); for (let i = 0; i < 6; i++) this.spawn(10, e.p, { t: -0.12 - rnd(0, 0.2), life: rnd(0.7, 1.1), s0: 1.2, s1: rnd(2.6, 4), vx: rnd(-2, 2), vy: rnd(0.8, 2.6), a: 0.6, drag: 0.2 }); this.chip(e.p, 0x4a4a50, 10, 7, 0.2); }
    }
    dust(p, n, s1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.spawn(2, { x: p.x + rnd(-0.6, 0.6), y: Math.max(0.3, p.y * 0.4), z: p.z + rnd(-0.6, 0.2) }, { t: -rnd(0, 0.08), life: rnd(0.55, 1.0), s0: 0.6, s1: rnd(1.2, 1.9) * s1, vx: Math.cos(a) * 2.6, vy: rnd(0.4, 1.4), vz: Math.sin(a) * 1.4, drag: 0.35, a: 0.62 }); } }
    // ---------- camera ----------
    setView(v) { Object.assign(this.view, v); }
    _camera() { const c = this.cam, v = this.view, a = deg; let sx = 0, sy = 0; if (this.shake > 0) { const k = this.shake * 0.25 * a * 3, w = this.t * 12.5 * 2 * PI; sx = Math.sin(w) * k * Math.min(1, this.shake * 3); sy = Math.cos(w * 0.83) * k * Math.min(1, this.shake * 3); } c.position.set(...CAM.pos); c.rotation.order = "YXZ"; let yaw = PI, pitch = -CAM.pitch * a; if (v.look && v.k > 0) { const dx = v.look.x - CAM.pos[0], dy = v.look.y - CAM.pos[1], dz = v.look.z - CAM.pos[2]; yaw = lerp(yaw, PI + Math.atan2(dx, dz), v.k); pitch = lerp(pitch, Math.atan2(dy, Math.hypot(dx, dz)), v.k); if (v.dist) { const n = 1 - v.dist / Math.hypot(dx, dy, dz); c.position.set(CAM.pos[0] + dx * n * v.k, CAM.pos[1] + dy * n * v.k, CAM.pos[2] + dz * n * v.k); } } c.rotation.set(pitch + sy * 0.33, yaw + sx * 0.33, 0); c.fov = v.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    ray(px, py) { const n = new T.Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return { o: { x: this.cam.position.x, y: this.cam.position.y, z: this.cam.position.z }, d: { x: n.x, y: n.y, z: n.z } }; }
    project(p) { const v = new T.Vector3(p.x, p.y, p.z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, z: v.z }; }
    // ---------- X-ray lens ----------
    _lensInit() {
      this.lens = { on: false, x: 0, y: 0, r: 0 }; const u = this.lensU = { uC: { value: new T.Vector3() } };
      const vs = (b) => "varying vec3 vN;varying vec3 vV;\n#include <common>\n" + (b ? "#include <batching_pars_vertex>\n" : "") + "void main(){vec3 transformed=position;vec3 n=normal;vec4 q=vec4(transformed,1.);" + (b ? "\n#include <batching_vertex>\nq=batchingMatrix*q;n=mat3(batchingMatrix)*n;" : "") + "vec4 mv=modelViewMatrix*q;vN=normalize(n);vV=mv.xyz;gl_Position=projectionMatrix*mv;}";
      const clip = "uniform vec3 uC;varying vec3 vN;varying vec3 vV;void main(){float d=distance(gl_FragCoord.xy,uC.xy);if(d>uC.z)discard;";
      this.lensB = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: vs(1), fragmentShader: clip + "vec3 fx=fwidth(vN);float e=smoothstep(.08,.5,fx.x+fx.y+fx.z);float z=fwidth(vV.z);e=max(e,smoothstep(.35,1.6,z));vec3 c=mix(vec3(.035,.062,.05),vec3(.10,.66,.30),e*.72);gl_FragColor=vec4(c,1.);}" });
      this.lensE = new T.ShaderMaterial({ uniforms: u, vertexShader: vs(0), fragmentShader: clip + "vec3 c=mix(vec3(.10,.86,.42),vec3(.62,1.,.74),clamp(vN.y*.5+.5,0.,1.));gl_FragColor=vec4(c,1.);}" });
      this.lensWeapon = new T.ShaderMaterial({
        uniforms: u, vertexShader: "varying vec3 vN; varying vec3 vV; void main(){vN=normalMatrix*normal; vV=(modelViewMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*vec4(vV,1.);}",
        fragmentShader: clip + `
          vec3 n = normalize(vN);
          float shade = 0.5 + 0.5 * dot(n, normalize(vec3(-0.4, 0.8, 0.45)));
          vec3 gold = mix(vec3(0.62, 0.20, 0.025), vec3(1.0, 0.89, 0.31), shade);
          float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.0);
          gl_FragColor = vec4(mix(gold, vec3(1.0, 0.98, 0.76), rim), 1.0);
        }`
      });
      this.lensBg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "uniform vec3 uC;void main(){vec2 p=gl_FragCoord.xy-uC.xy;float d=length(p);if(d>uC.z)discard;vec2 g=abs(fract(p/(uC.z*.111))-.5);float l=smoothstep(.485,.5,max(g.x,g.y));gl_FragColor=vec4(mix(vec3(.06,.075,.085),vec3(.16,.22,.22),l),.90);}" })); this.lensBg.frustumCulled = false; this.lensScene = new T.Scene(); this.lensScene.add(this.lensBg);
    }
    _lensDraw() { const L = this.lens, d = this.dpr; if (!L.on || L.r < 2) return; this.lensU.uC.value.set(L.x * d, (this.h - L.y) * d, (L.r - 3) * d); const r = this.r, sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setScissor(L.x - L.r, this.h - L.y - L.r, L.r * 2, L.r * 2); r.render(this.lensScene, this.cam); r.clearDepth();
      // The building shader requires BatchedMesh attributes. Ordinary props
      // must neither enter that pass nor glow like enemies in the second one.
      const hidden = new Set(), buildings = [], cameraMask = this.cam.layers.mask;
      try {
        for (const child of this.scene.children) {
          if (child !== this.level && child.visible) {
            hidden.add(child);
            child.visible = false;
          }
        }
        for (const child of this.level.children) {
          if (!child.visible) continue;
          if (child.isBatchedMesh && !child.userData.glass) buildings.push(child);
          else {
            hidden.add(child);
            child.visible = false;
          }
        }
        this.scene.overrideMaterial = this.lensB;
        r.render(this.scene, this.cam);
        r.clearDepth();
        for (const building of buildings) building.visible = false;
        for (const actor of this.actors) {
          if (!actor.e.dead && hidden.has(actor.root)) actor.root.visible = true;
        }
        this.scene.overrideMaterial = this.lensE;
        r.render(this.scene, this.cam);

        // Draw only the cannon and shells over the scan, leaving other effects out.
        if (hidden.has(this.cannon.root)) this.cannon.root.visible = true;
        if (hidden.has(this.dyn)) this.dyn.visible = true;
        this.cam.layers.set(XRAY_WEAPON_LAYER);
        this.scene.overrideMaterial = this.lensWeapon;
        r.clearDepth();
        r.render(this.scene, this.cam);
      } finally {
        this.cam.layers.mask = cameraMask;
        this.scene.overrideMaterial = null;
        for (const child of hidden) child.visible = true;
        for (const building of buildings) building.visible = true;
        r.setScissorTest(false);
        r.shadowMap.autoUpdate = sm;
      }
    }
    // boss close-up: inside the round window the boss is drawn over a ghosted building
    _introDraw() { const v = this.view; if (!v.win || v.k < 0.98) return; const a = this.actors.find((x) => x.e.boss); if (!a) return; const L = v.win, d = this.dpr, r = this.r, sm = r.shadowMap.autoUpdate, vis = a.root.visible; if (!this.winScene) { const m = this.lensBg.clone(); m.material = this.lensBg.material.clone(); m.material.uniforms = { uC: { value: new T.Vector3() } }; m.material.fragmentShader = m.material.fragmentShader.replace("mix(vec3(.06,.075,.085),vec3(.16,.22,.22),l),.90", "mix(vec3(.085,.095,.11),vec3(.32,.35,.37),l*.5),.66"); this.winScene = new T.Scene(); this.winScene.add(m); this.winU = m.material.uniforms.uC.value; }
      this.winU.set(L.x * d, (this.h - L.y) * d, L.r * d); r.shadowMap.autoUpdate = false; r.render(this.winScene, this.cam); r.clearDepth(); const hide = []; for (const c of this.scene.children) if (c !== this.level && c.visible && !c.isLight) { hide.push(c); c.visible = false; } for (const c of this.level.children) if (c !== a.root && c.visible) { hide.push(c); c.visible = false; } a.root.visible = vis; r.setScissorTest(true); r.setScissor(L.x - L.r, this.h - L.y - L.r, L.r * 2, L.r * 2); r.render(this.scene, this.cam); r.setScissorTest(false); for (const c of hide) c.visible = true; r.shadowMap.autoUpdate = sm; }
    // ---------- frame ----------
    frame(dt, al) { this.t += dt; if (this.shake > 0) this.shake = Math.max(0, this.shake - dt); if (this.enter < 1) { this.enter = Math.min(1, this.enter + dt / 0.4); if (this.enter >= 1 && !this.dusted) { this.dusted = true; } } this._pose(dt); const mz = S.muzzle(this.aimY, this.aimP); mz.y -= DROP; this.cannon.muzzleP = mz; if (this.sim) { this._sync(al); this._actors(dt, al); this._shells(dt, al); this._boosters(dt); this._emoji(dt); if (this.ropeM.length) this._ropeStep(dt); } this._fxStep(dt); this._chipStep(dt); this._camera(); this.r.setScissorTest(false); this.r.clear(); this.r.render(this.scene, this.cam); this._lensDraw(); this._introDraw(); }
  }
  g.BDScene = { Scene, CAM, KEYS, POSE };
})(window);
