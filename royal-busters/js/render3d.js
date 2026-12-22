// Live 3D board. Stage pixels are world units (x right, y up = -stage y, z toward the viewer).
// Oblique view: screenY = y + z * K, which keeps every cell the same size and shows the front lip like the reference.
(function (G) {
  "use strict";
  const THREE = G.THREE, T = G.RB_T, S = G.RB_Sim, K = 0.24, FL = T.stage;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  // Light from the upper left. Shade squares the base colour, so gold falls to orange and red to maroon instead of going grey.
  const COMMON = `
    vec3 shadeIt(vec3 c, vec3 n, float gloss){
      n = normalize(n);
      float l = dot(n.xy, vec2(-.42,.82)), up = max(l,0.), dn = max(-l,0.);
      float side = (1.-abs(n.z))*(1.-abs(l));
      vec3 deep = c*c*vec3(.64,.50,.62);
      vec3 k = mix(c, deep, clamp(dn*.95 + side*.20, 0., 1.));
      k = mix(k, min(c*1.22+vec3(.10,.09,.06), vec3(1.)), up*.72);
      vec3 h = normalize(vec3(-.40,.62,.95)); float s = max(dot(n,h),0.), curved = step(.02, 1.-n.z);
      return k + ((smoothstep(.955,.995,s)*.42 + pow(s,40.)*.22)*curved + pow(s,7.)*.15*curved)*vec3(1.,.97,.90)*gloss;
    }`;
  const proj = `gl_Position = projectionMatrix * viewMatrix * vec4(w.x, w.y + w.z*${K}, w.z, 1.);`;
  function b64(s, A) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); }
  const geoCache = {};
  function geo(name) {
    if (geoCache[name]) return geoCache[name];
    const m = G.RB_MODELS[name], q = b64(m.p, Int16Array), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 32767 * m.s;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(b64(m.n, Int8Array), 3, true));
    // The trunk is stretched along x, and its packed normals lean toward the ends. Drop that lean, or the whole log shades as one long gradient.
    if (name === "logbar") { const a = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], z = p[i + 2] - 0.36, l = Math.hypot(y, z) || 1; a[i + 1] = y / l; a[i + 2] = z / l; } g.setAttribute("normal", new THREE.BufferAttribute(a, 3)); }
    g.setAttribute("color", new THREE.BufferAttribute(b64(m.c, Uint8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(b64(m.i, Uint16Array), 1)); return (geoCache[name] = g);
  }
  function pieceMat() {
    return new THREE.ShaderMaterial({
      uniforms: { glow: { value: 0 }, tint: { value: 1 }, alpha: { value: 1 }, mul: { value: new THREE.Vector3(1, 1, 1) }, fall: { value: new THREE.Vector2(0, 0) } }, transparent: true,
      vertexShader: `attribute vec3 color; uniform vec2 fall; varying vec3 c; varying vec3 n; varying float v; void main(){ v=(position.y-fall.x)*fall.y; c=color; n=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); ${proj} }`,
      fragmentShader: `precision highp float; uniform float glow,tint,alpha; uniform vec3 mul; varying vec3 c; varying vec3 n; varying float v; ${COMMON} void main(){ vec3 b=c*mul; float q=v*smoothstep(.85,1.,normalize(n).z); b=q>0.?mix(b,min(b*1.16+.05,vec3(1.)),q):mix(b,b*b*vec3(.90,.84,.90),-q*.32); vec3 k=shadeIt(b,n,1.); k=mix(k,vec3(1.),glow)*tint; gl_FragColor=vec4(k*alpha,alpha); }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
  }
  /** Moulded slab: rounded-rect rings. prof = [inset, z, color|null]; colour belongs to the band that ends at that ring. */
  function slab(w, h, r, prof, seg, partMode) {
    seg = seg || 4; const pos = [], nor = [], col = [], part = [], idx = [];
    const ring = (inset) => { const o = [], x = w / 2 - inset, y = h / 2 - inset, q = Math.max(r - inset, partMode && inset > 0.14 ? 0.05 : 0.012); for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= seg; i++) { const a = (a0 + 90 * i / seg) * Math.PI / 180; o.push([sx * (x - q) + q * Math.cos(a), sy * (y - q) + q * Math.sin(a), Math.cos(a), Math.sin(a)]); } return o; };
    const push = (p, z, n, c, k) => { pos.push(p[0], p[1], z); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); part.push(k); };
    for (let k = 1; k < prof.length; k++) {
      const A = prof[k - 1], B = prof[k], a = ring(A[0]), b = ring(B[0]), di = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(di, dz) || 1, N = a.length, base = pos.length / 3, c = B[2] || [1, 1, 1];
      const sm = (k0, k1) => { const P = prof[k0], Q = prof[k1]; if (!P || !Q) return null; const i = Q[0] - P[0], z = Q[1] - P[1], m = Math.hypot(i, z) || 1; return [z / m, i / m]; };
      const me = [dz / l, di / l], near = (o) => (o && o[0] * me[0] + o[1] * me[1] > 0.55 ? [(o[0] + me[0]) / 2, (o[1] + me[1]) / 2] : me), n0 = near(sm(k - 2, k - 1)), n1 = near(sm(k, k + 1));
      for (let i = 0; i < N; i++) { push(a[i], A[1], [a[i][2] * n0[0], a[i][3] * n0[0], n0[1]], c, B[3] || 0); push(b[i], B[1], [b[i][2] * n1[0], b[i][3] * n1[0], n1[1]], c, B[3] || 0); }
      for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = base + i * 2, q = base + j * 2; idx.push(p, q, q + 1, p, q + 1, p + 1); }
    }
    const L = prof[prof.length - 1], e = ring(L[0]), base = pos.length / 3; push([0, 0], L[1], [0, 0, 1], L[2] || [1, 1, 1], L[3] || 0); e.forEach((p) => push(p, L[1], [0, 0, 1], L[2] || [1, 1, 1], L[3] || 0));
    for (let i = 0; i < e.length; i++) idx.push(base, base + 1 + i, base + 1 + ((i + 1) % e.length));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    if (partMode) g.setAttribute("part", new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); return g;
  }
  const GLYPH = `
    float px(float d, vec2 u){ vec2 c=vec2(mod(d,4.),floor(d/4.+.001)); return 0.; }
    vec2 cellAt(sampler2D t, float d, vec2 u){ if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec2(0.); vec2 c=vec2(mod(d,4.),floor(d/4.+.001)); vec2 q=(c+clamp(u,.01,.99))/4.; return texture2D(t,vec2(q.x,1.-q.y)).rg; }
    vec2 num(sampler2D t, float v, vec2 p, float s){ // p centred, y up; s = glyph cell size
      float n = v>=100.?3.: v>=10.?2.:1.; float adv=s*.56; float x=p.x+adv*(n-1.)*.5; vec2 r=vec2(0.);
      for(int i=0;i<3;i++){ if(float(i)>=n) break; float e=n-1.-float(i); float d=mod(floor(v/pow(10.,e)+.0001),10.); r=max(r,cellAt(t,d,vec2((x-adv*float(i))/s+.5,.5-p.y/s))); } return r; }`;

  // Raised faces sit on their cell and the front lip hangs below it, as in the captures.
  const LIP = 15;
  function Renderer(canvas, lavaCanvas) {
    const R = { K, K3: K }, W0 = 1440, off = -180; let zoom = 1;
    const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.setClearColor(0, 0); gl.sortObjects = true;
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(off, off + W0, 0, -FL.H, -2000, 2000); cam.position.z = 0;
    const tex = (d) => { const i = new Image(), t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; R.wait.push(new Promise((ok) => { i.onload = () => { t.needsUpdate = true; ok(); }; i.onerror = ok; })); i.src = d; return t; };
    R.wait = []; const faces = tex(G.RB_TEX.faces), fxT = tex(G.RB_TEX.fx);

    // ---- sprite batches (premultiplied; add=1 makes them additive) ----
    function Batch(cap, depth, order, maxBlend) {
      const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv);
      const A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), C = new Float32Array(cap * 4), D = new Float32Array(cap * 2), at = (n, a, k) => { const b = new THREE.InstancedBufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
      const bufs = [at("ia", A, 4), at("ib", B, 4), at("ic", C, 4), at("id", D, 2)];
      const m = new THREE.ShaderMaterial({ uniforms: { t: { value: fxT }, f: { value: faces } }, transparent: true, depthTest: depth, depthWrite: false,
        vertexShader: `attribute vec4 ia,ib,ic; attribute vec2 id; varying vec4 c; varying vec2 u; varying vec2 k; varying vec2 sz; void main(){ c=ic; u=uv; k=id; sz=ib.xy; float s=sin(ib.z),o=cos(ib.z); vec2 p=position.xy*ib.xy; p=vec2(p.x*o-p.y*s,p.x*s+p.y*o); vec3 w=vec3(ia.xy+p,ia.z); ${proj} }`,
        fragmentShader: `precision highp float; uniform sampler2D t,f; varying vec4 c; varying vec2 u; varying vec2 k; varying vec2 sz; ${GLYPH} void main(){ float a; vec3 col=c.rgb;
          if(k.x>99.){ vec2 g=num(f,k.x-100.,(u-.5)*sz/sz.y,1.); float z=max(g.r,g.g); a=z; col=mix(vec3(.10,.11,.26),c.rgb,smoothstep(.35,.65,g.r)); a=smoothstep(.3,.6,z); }
          else if(k.x>15.5){ vec2 q=abs(u-.5)*sz; float r=min(min(sz.x,sz.y)*.5,id_r(sz)); vec2 e=max(q-sz*.5+r+c.a*0.,0.); float d=length(e)-r; a=k.x>17.5?1.:k.x>16.5?1.-smoothstep(-1.5,.5,d):smoothstep(0.,1.,clamp(-d/(r*.95),0.,1.)); }
          else { vec2 e=vec2(mod(k.x,4.),floor(k.x/4.+.001)); vec2 q=(e+vec2(u.x,1.-u.y))/4.; a=texture2D(t,vec2(q.x,1.-q.y)).a; }
          a*=c.a; if(a<.003) discard; gl_FragColor=vec4(col*a,a*(1.-k.y)); }`.replace("precision highp float;", "precision highp float; float id_r(vec2 s){ return 34.; }"),
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: maxBlend ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendEquation: maxBlend ? THREE.MaxEquation : THREE.AddEquation });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); let n = 0;
      return { begin() { n = 0; }, add(x, y, z, w, h, rot, cell, col, a, addv) { if (n >= cap) return; A.set([x, -y, z, 0], n * 4); B.set([w, h, rot, 0], n * 4); C.set([col[0], col[1], col[2], a], n * 4); D.set([cell, addv || 0], n * 2); n++; }, end() { g.instanceCount = n; mesh.visible = n > 0; for (const b of bufs) { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } } };
    }
    const shadow = Batch(420, false, 1, true), under = Batch(80, false, 0), dots = Batch(80, false, 2), nums = Batch(24, false, 60), fx = Batch(1600, false, 80); R.fx = fx;

    // ---- numbered / fleur blocks ----
    const prof = [[0.02, 0, null, 0], [0.012, 0.70, null, 0], [0.024, 0.79, null, 0], [0.06, 0.83, null, 0], [0.165, 0.83, null, 0], [0.188, 0.775, null, 0.5], [0.205, 0.775, null, 1]];
    const bg = slab(1, 1, 0.085, prof, 3, true), CAP = 220, ig = new THREE.InstancedBufferGeometry(); ig.index = bg.index; for (const k of ["position", "normal", "part"]) ig.setAttribute(k, bg.attributes[k]);
    const IA = {}, ia = (n, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * k), k); b.setUsage(THREE.DynamicDrawUsage); ig.setAttribute(n, b); IA[n] = b; }; ia("iP", 4); ia("iS", 4); ia("iR", 3); ia("iF", 3); ia("iE", 3);
    const blockMat = new THREE.ShaderMaterial({ transparent: true, uniforms: { f: { value: faces } },
      vertexShader: `attribute float part; attribute vec4 iP,iS; attribute vec3 iR,iF,iE; varying vec3 r,f1,e,n; varying float k; varying vec2 q; varying vec3 s; varying float z0; void main(){ r=iR; f1=iF; e=iE; k=part; q=position.xy; z0=position.z; s=vec3(iP.w,iS.zw); n=normal; vec3 w=vec3(iP.xy+position.xy*iS.xy, iP.z+position.z*iS.x); ${proj} }`,
      fragmentShader: `precision highp float; uniform sampler2D f; varying vec3 r,f1,e,n; varying float k; varying vec2 q; varying vec3 s; varying float z0; ${COMMON} ${GLYPH} void main(){
        vec3 c=mix(r,f1,smoothstep(.25,.9,k)); vec3 b=shadeIt(c,n,.55);
        if(n.y<-.6){ b*=.86; if(abs(q.x)<.20&&abs(z0-.36)<.10) b*=.80; }
        if(k>.9){ b*=1.+.10*(q.y-.0)+.05; if(s.x<0.){ vec2 g=cellAt(f,10.,q*vec2(1.09,-1.43)+.5); b=mix(b,e*.80,smoothstep(.25,.8,g.g)); b=mix(b,e,smoothstep(.35,.65,g.r)); }
          else { vec2 g=num(f,s.x,q,.60); b=mix(b,vec3(.13,.13,.27),smoothstep(.30,.62,g.g)*.92); b=mix(b,vec3(1.),smoothstep(.35,.65,g.r)); } }
        b=mix(b,vec3(1.),s.y)*s.z; gl_FragColor=vec4(b,1.); }` });
    const blocks = new THREE.Mesh(ig, blockMat); blocks.frustumCulled = false; blocks.renderOrder = 10; scene.add(blocks);

    // ---- shards ----
    const SC = 460, sg = new THREE.InstancedBufferGeometry(), g0 = geo("shard"); sg.index = g0.index; sg.setAttribute("position", g0.attributes.position); sg.setAttribute("normal", g0.attributes.normal); const SA = {};
    for (const [n, k] of [["iP", 4], ["iQ", 4], ["iC", 4]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(SC * k), k); b.setUsage(THREE.DynamicDrawUsage); sg.setAttribute(n, b); SA[n] = b; }
    const shardMesh = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iP,iQ,iC; varying vec3 n; varying vec4 c; vec3 rt(vec3 v){ return v+2.*cross(iQ.xyz,cross(iQ.xyz,v)+iQ.w*v); } void main(){ n=rt(normal); c=iC; vec3 w=iP.xyz+rt(position)*iP.w; ${proj} }`,
      fragmentShader: `precision highp float; varying vec3 n; varying vec4 c; ${COMMON} void main(){ if(n.z<-.15) discard; gl_FragColor=vec4(shadeIt(c.rgb,n,.7)*c.a,c.a); }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); shardMesh.frustumCulled = false; shardMesh.renderOrder = 70; scene.add(shardMesh);
    const shards = []; const q4 = new THREE.Quaternion(), e3 = new THREE.Euler();
    R.shard = (x, y, size, col, o) => { if (shards.length >= SC) shards.shift(); const r = Math.random, a = (o && o.a !== undefined) ? o.a : r() * 6.283, v = (o && o.v) || 160 + r() * 340; shards.push({ x, y, z: 30 + r() * 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v - ((o && o.up) || 170), rx: r() * 6, ry: r() * 6, rz: r() * 6, wx: (r() - 0.5) * 14, wy: (r() - 0.5) * 14, wz: (r() - 0.5) * 16, s: size * (0.6 + r() * 0.7), col, t: 0, life: (o && o.life) || 0.6 + r() * 0.35, g: 1500 }); };

    // ---- trails ----
    const TB = 48, TN = 9, tp = new Float32Array(TB * TN * 2 * 3), ta = new Float32Array(TB * TN * 2), ti = []; for (let b = 0; b < TB; b++) for (let i = 0; i < TN - 1; i++) { const p = (b * TN + i) * 2; ti.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute("a", new THREE.BufferAttribute(ta, 1).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ti);
    const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, vertexShader: `attribute float a; varying float v; void main(){ v=a; vec3 w=position; ${proj} }`, fragmentShader: `precision highp float; varying float v; void main(){ gl_FragColor=vec4(vec3(1.,.95,.86)*v,v); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); trail.frustumCulled = false; trail.renderOrder = 28; scene.add(trail);

    // ---- pieces ----
    function mesh(g, order, ownMat) { const m = new THREE.Mesh(typeof g === "string" ? geo(g) : g, ownMat || pieceMat()); m.frustumCulled = false; m.renderOrder = order || 12; return m; }
    /** Turns on the top-to-bottom falloff for a piece that never spins. */
    function topLit(m) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; m.material.uniforms.fall.value.set((b.max.y + b.min.y) / 2, 2 / (b.max.y - b.min.y)); return m; }
    function setU(o, k, v) { o.traverse((m) => { if (m.material && m.material.uniforms) m.material.uniforms[k].value = v; }); }
    R.setU = setU; const slabs = {}; const P = { navy: hex("#2f2f63"), dn: hex("#22224a"), cy: hex("#45c6ff"), dc: hex("#2b93dd"), gold: hex("#ffbe1a"), dg: hex("#e8920c"), red: hex("#e3141c"), dr: hex("#a30b12"), st: hex("#efdcb8"), ds: hex("#cbb189"), wd: hex("#c9803a") };
    const mk = (key, f) => slabs[key] || (slabs[key] = f());
    function build(it, L) {
      const g = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; }; g.userData = { it };
      if (it.type === S.CORNER) { const m = add(mesh("corner")); m.material.uniforms.mul.value.set(0.97, 0.88, 0.79); m.rotation.z = [0, -Math.PI / 2, Math.PI, Math.PI / 2][it.color]; }
      else if (it.type === S.PEDESTAL) add(topLit(mesh("pedestal")));
      else if (it.type === S.BARRIER) {
        const w = it.w, h = it.h, body = g.userData.body = new THREE.Group(); g.add(body); const ar = mk("arrow", () => { const a = slab(0.15, 0.15, 0.02, [[0, 0, P.gold], [0, 0.05, P.gold], [0.02, 0.07, P.gold]], 2); a.rotateZ(Math.PI / 4); a.scale(0.8, 1.25, 1); return a; });
        const s = mk("bar" + w + "x" + h, () => slab(w - 0.05, h - 0.06, 0.2, [[0, 0.02, P.dg], [0, 0.26, P.gold], [0.03, 0.34, P.gold], [0.09, 0.38, P.gold], [0.17, 0.38, P.gold], [0.19, 0.33, P.dr], [0.21, 0.33, P.dr], [0.225, 0.42, P.red], [0.26, 0.45, P.red]], 5)); body.add(topLit(mesh(s)));
        for (const k of [-1, 1]) { const m = mesh(ar); m.position.set(it.vert ? 0 : k * (w / 2 - 0.42), it.vert ? k * (h / 2 - 0.42) : 0, 0.43); body.add(m); }
      } else if (it.type === S.CHEST) { g.userData.closed = new THREE.Group(); g.userData.open = new THREE.Group(); g.add(g.userData.closed, g.userData.open); g.userData.closed.add(topLit(mesh("chest_body")), topLit(mesh("chest_lid", 13))); g.userData.open.add(topLit(mesh("chest_tray"))); g.userData.orbs = [];
        [["#ff3a2a", -0.4, 0.4], ["#35c22d", 0.4, 0.4], ["#ffc92b", -0.4, -0.4], ["#3aa5ff", 0.4, -0.4]].forEach(([c, x, y]) => { const m = mesh("orb", 14); m.material.uniforms.mul.value.set(...hex(c)); m.position.set(x, y, 0.86); m.userData.col = hex(c); g.userData.open.add(m); g.userData.orbs.push(m); }); g.userData.open.visible = false;
      } else if (it.type === S.ROTATOR) { const a = g.userData.arms = new THREE.Group(); g.add(a); for (let i = 0; i < it.arms / 2; i++) { const m = mesh("rotor_arm"); m.rotation.z = i * Math.PI / 2; a.add(m); } add(mesh("rotor_hub", 13)); }
      else if (it.type === S.VAULT) {
        const w = it.w, h = it.h; add(topLit(mesh(mk("v" + w + "x" + h, () => slab(w - 0.02, h - 0.02, 0.16, [[0, 0, P.dn], [0, 0.74, P.navy], [0.02, 0.82, P.navy], [0.06, 0.85, P.navy], [0.14, 0.85, P.navy], [0.16, 0.80, P.dc], [0.19, 0.80, P.cy], [0.2, 0.80, P.cy]], 4)), 14)));
        const sl = mk("slat" + w, () => slab(w - 0.56, 0.035, 0.012, [[0, 0, P.dc], [0, 0.015, P.dc], [0.004, 0.02, P.dc]], 1)); for (let i = 1; i < h * 2; i++) if (Math.abs(i / 2 - h / 2) > 0.3) add(mesh(sl, 15), 0, h / 2 - i * 0.5, 0.80);
        for (const x of [-1, 1]) for (const y of [-1, 1]) add(mesh("bolt", 15), x * (w / 2 - 0.34), y * (h / 2 - 0.34), 0.05); add(topLit(mesh("vault_plate", 16)), 0, 0, 0.05);
      } else if (it.type === S.LOG) { g.userData.trunk = mesh("logbar"); g.userData.cap = mesh("logcap", 13); g.userData.cap.scale.x = 2.4; g.userData.cap.material.uniforms.mul.value.set(0.74, 0.64, 0.56); g.userData.head = mesh("logmachine", 13); g.userData.spin = new THREE.Group(); g.userData.spin.add(g.userData.trunk, g.userData.cap, g.userData.head); g.add(g.userData.spin); }
      g.traverse((m) => { if (m.isMesh) m.renderOrder += 0; }); return g;
    }
    const board = new THREE.Group(); scene.add(board); R.board = board; const pieces = new Map(); R.pieces = pieces;
    R.setLevel = (sim) => {
      for (const p of pieces.values()) { board.remove(p); p.traverse((m) => m.material && m.material.dispose()); } pieces.clear(); shards.length = 0; for (const b of ballPool) b.visible = false; trails.clear();
      R.sim = sim; for (const it of sim.items) if (it.type !== S.FLEUR && it.type !== S.NUMBER) { const p = build(it, sim.L); pieces.set(it.id, p); board.add(p); }
    };
    // ---- cannon ----
    const cannon = new THREE.Group(), barrel = new THREE.Group(); cannon.add(topLit(mesh("cannon_base", 32)), barrel); barrel.add(mesh("cannon_barrel", 34)); cannon.scale.setScalar(98); barrel.children[0].position.z = 0; scene.add(cannon); R.cannon = cannon; R.barrel = barrel;
    // ---- balls ----
    const ballPool = [], trails = new Map(); R.ballAt = (i) => { while (ballPool.length <= i) { const g = new THREE.Group(), s = new THREE.Group(); s.add(mesh("ball", 30), mesh("ballband", 30)); g.add(s); g.userData.s = s; scene.add(g); ballPool.push(g); } return ballPool[i]; };
    // ---- booster actors ----
    R.actors = {}; for (const [n, l] of [["drill", ["drill"]], ["glove", ["glove"]], ["glovebox", ["glovebox"]], ["tnt", ["tnt"]]]) { const g = new THREE.Group(); l.forEach((k) => g.add(mesh(k, 74))); g.visible = false; scene.add(g); R.actors[n] = g; }
    R.actors.drill.children[0].position.z = -0.62; // spin around the drill's own axis
    { const arm = mesh(slab(1, 0.24, 0.1, [[0, 0.3, P.dg], [0, 0.42, P.gold], [0.04, 0.5, P.gold]], 3), 73); R.actors.arm = arm; arm.visible = false; scene.add(arm); }

    const v = { rim: [], face: [], emb: [] }; for (const k in T.fleur) { const c = T.fleur[k]; v.rim[k] = hex(c[0]); v.face[k] = hex(c[1]); v.emb[k] = hex(c[2]); }
    R.color = (id) => v.rim[id] || v.rim[0]; R.face = (id) => v.face[id] || v.face[0]; R.hex = hex;
    const BLK = [0.05, 0.02, 0.02], SHD = [0.20, 0.07, 0.03], WHT = [1, 1, 1];
    /** view: { sim, items:Map id->{pop,punch,glow,dx,dy,num,tilt,shake}, balls:[...], aim, sel, dim, cannon, t, shake } */
    R.draw = (V, dt) => {
      const sim = V.sim, L = sim && sim.L; shadow.begin(); under.begin(); dots.begin(); nums.begin(); fx.begin(); const sx = V.shake ? V.shake[0] : 0, sy = V.shake ? V.shake[1] : 0; cam.position.x = -sx; cam.position.y = sy + LIP;
      const dim = V.dim || 0, SH = 1 - 0.5 * (V.shade || 0), D = (1 - dim * (1 - T.fx.dim)) * SH, sel = V.sel;
      if (L) {
        const cw = L.cw, ch = L.ch, inSel = (r, c) => sel && sel.some((q) => q[0] === r && q[1] === c);
        if (dim > 0.001) { // darken the floor around the picked cells
          const a = dim * (1 - T.fx.dim), rect = (x0, y0, x1, y1) => { if (x1 > x0 && y1 > y0) under.add((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, 0, 18, BLK, a); };
          if (sel && sel.length) { const rs = sel.map((q) => q[0]), cs = sel.map((q) => q[1]), y0 = L.Y(Math.min(...rs)), y1 = L.Y(Math.max(...rs) + 1), x0 = L.X(Math.min(...cs)), x1 = L.X(Math.max(...cs) + 1); rect(FL.left, FL.top - LIP, FL.right, y0); rect(FL.left, y1, FL.right, FL.bottom - LIP); rect(FL.left, y0, x0, y1); rect(x1, y0, FL.right, y1); under.add((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, 0, 18, [1, 0.95, 0.75], 0.06 * dim, 1); } else rect(FL.left, FL.top - LIP, FL.right, FL.bottom - LIP);
        }
        let n = 0; const list = V.blocks;
        for (const it of list) {
          const s = V.items.get(it.id), pop = s.pop * (it.alive ? 1 : s.die); if (pop <= 0.01) continue; if (n >= CAP) break; const lit = dim <= 0 || inSel(it.r0, it.c0), cx = L.X(it.c0 + 0.5) + s.dx, cy = L.Y(it.r0 + 0.5) + s.dy, k = pop * s.punch;
          IA.iP.array.set([cx, -cy, k > 1.001 ? 6 : 0, it.type === S.FLEUR ? -1 : s.num], n * 4); IA.iS.array.set([cw * k, ch * k, s.glow, lit ? SH : D], n * 4); IA.iR.array.set(v.rim[it.color] || v.rim[0], n * 3); IA.iF.array.set(v.face[it.color] || v.face[0], n * 3); IA.iE.array.set(v.emb[it.color] || v.emb[0], n * 3); n++;
          shadow.add(cx + 5, cy + 16, 0, cw * pop + 34, ch * pop + 36, 0, 16, SHD, 0.42);
        }
        ig.instanceCount = n; blocks.visible = n > 0; for (const k in IA) { IA[k].clearUpdateRanges(); IA[k].addUpdateRange(0, n * IA[k].itemSize); IA[k].needsUpdate = true; }
        for (const [id, p] of pieces) {
          const it = p.userData.it, s = V.items.get(id), u = p.userData, pop = s.pop * (it.alive ? 1 : 0); p.visible = pop > 0.01; if (!p.visible) continue;
          const k = cw * pop * s.punch, x = L.X((it.x + it.x1) / 2) + s.dx, y = L.Y((it.y + it.y1) / 2) + s.dy; p.position.set(x, -y, 0); p.scale.set(k, k * ch / cw, k); let lit = dim <= 0 || (sel && it.cells.some((c) => inSel(c[0], c[1]))) ? SH : D; setU(p, "tint", lit); setU(p, "glow", s.glow);
          if (it.type === S.BARRIER) { u.body.rotation.z = s.tilt; u.body.position.set(s.px / cw, -s.py / cw, 0); }
          if (it.type === S.ROTATOR) u.arms.rotation.z = -it.ang * Math.PI / 180;
          if (it.type === S.CHEST) { const open = it.hp < it.max; if (open !== u.open.visible) { u.open.visible = open; u.closed.visible = !open; } if (open) u.orbs.forEach((o, i) => { o.visible = i >= 4 - it.hp; }); }
          if (it.type === S.VAULT && !(it.hp <= 0)) nums.add(x, y - 0.88 * k * K, 0, 1.6 * 62 * s.numS, 62 * s.numS, 0, 100 + it.hp, WHT, lit * pop);
          if (it.type === S.LOG) { const len = s.len, sp = u.spin, a = it.vert ? (it.headLow ? -Math.PI / 2 : Math.PI / 2) : it.headLow ? 0 : Math.PI, full = Math.max(it.w, it.h); sp.rotation.z = a; const hx = -(it.vert ? it.y1 - it.y : it.x1 - it.x) / 2; u.head.position.x = hx + 0.5 + s.saw; u.trunk.scale.x = Math.max(0.01, len - 0.6); u.trunk.position.x = hx + 0.6 + (len - 0.6) / 2; u.cap.position.x = hx + len - 0.07; }
          if (it.type !== S.ROTATOR && it.type !== S.CORNER) shadow.add(x + 5, y + 14, 0, (it.x1 - it.x) * cw * pop + 32, (it.y1 - it.y) * ch * pop + 32, 0, 16, SHD, 0.42); else if (it.type === S.ROTATOR) shadow.add(x + 5, y + 14, 0, cw * 0.95 * pop, ch * 0.95 * pop, 0, 16, SHD, 0.3); else shadow.add(x, y + 6, 0, cw * pop, ch * pop, 0, 16, SHD, 0.34);
        }
        if (V.aim && V.aim.dots) for (const d of V.aim.dots) { dots.add(d.x + 2, d.y + 4, 0, d.s + 4, d.s + 4, 0, 17, BLK, 0.16 * d.a); dots.add(d.x, d.y, 0, d.s, d.s, 0, 17, WHT, d.a); }
      }
      // cannon
      const cn = V.cannon, z = 0.95 * 98 * K, br = cn.pop * (1 + cn.breathe); cannon.visible = cn.pop > 0.01; cannon.position.set(FL.pivotX, -FL.pivotY - z + 4 + LIP, 0); cannon.scale.setScalar(98 * br); cannon.children[0].position.y = 0.0; barrel.rotation.z = -cn.angle * Math.PI / 180; const kick = cn.recoil / 98; barrel.children[0].position.set(0, -kick, 0); barrel.scale.set(1 + cn.sx, 1 - cn.sy, 1 + cn.sx); shadow.add(FL.pivotX + 6, FL.pivotY + 34 - LIP, 0, 262 * cn.pop, 262 * cn.pop, 0, 16, SHD, 0.30); setU(cannon, "tint", SH);
      // balls + trails
      let i = 0; const seen = new Set();
      for (const b of V.balls) {
        const g = R.ballAt(i++); g.visible = true; g.position.set(b.x, -b.y, b.z === undefined ? 24 : b.z); const sz = b.r / 0.27 * b.s, st = b.st || 0; g.rotation.z = b.dir || 0; g.scale.set(sz * (1 + st), sz * (1 - st * 0.8), sz); g.userData.s.rotation.set(b.rx || 0, b.ry || 0, (b.rz || 0) - (b.dir || 0)); setU(g, "alpha", b.a === undefined ? 1 : b.a); setU(g, "tint", b.tint === undefined ? 1 : b.tint);
        if (!b.noShadow) shadow.add(b.x + 7, b.y + 13, 0, b.r * 2.5 * b.s, b.r * 2.3 * b.s, 0, 0, SHD, 0.42);
        if (b.id !== undefined) { seen.add(b.id); let h = trails.get(b.id); if (!h) trails.set(b.id, (h = [])); h.unshift([b.x, b.y]); if (h.length > TN * 2) h.length = TN * 2; h.r = b.r * b.s; h.fade = 1; }
      }
      for (; i < ballPool.length; i++) ballPool[i].visible = false;
      ta.fill(0); let ti2 = 0; for (const [id, h] of trails) { if (!seen.has(id)) { h.fade -= dt * 7; if (h.fade <= 0) { trails.delete(id); continue; } } if (ti2 >= TB) continue; for (let j = 0; j < TN; j++) { const p = h[Math.min(h.length - 1, j)], q = h[Math.min(h.length - 1, j + 1)] || p, o = h[Math.max(0, Math.min(h.length - 1, j - 1))]; let dx = o[0] - q[0], dy = o[1] - q[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const w = h.r * 0.86 * (1 - j / (TN - 1)), k = (ti2 * TN + j) * 2; tp.set([p[0] - dy * w, -(p[1] + dx * w), 20, p[0] + dy * w, -(p[1] - dx * w), 20], k * 3); ta[k] = ta[k + 1] = l < 0.5 ? 0 : 0.42 * (1 - j / (TN - 1)) * h.fade; } ti2++; }
      tg.attributes.position.needsUpdate = tg.attributes.a.needsUpdate = true; trail.visible = trails.size > 0;
      // shards
      let sn = 0; for (let j = shards.length - 1; j >= 0; j--) { const s = shards[j]; s.t += dt; if (s.t >= s.life) { shards.splice(j, 1); continue; } s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt; const a = Math.min(1, (1 - s.t / s.life) / 0.4), k = s.s * (0.55 + 0.45 * a) * Math.min(1, s.t * 22 + 0.4); q4.setFromEuler(e3.set(s.rx * 0.6, s.ry * 0.6, s.rz)); SA.iP.array.set([s.x, -s.y, s.z, k], sn * 4); SA.iQ.array.set([q4.x, q4.y, q4.z, q4.w], sn * 4); SA.iC.array.set([s.col[0], s.col[1], s.col[2], a], sn * 4); sn++; }
      sg.instanceCount = sn; shardMesh.visible = sn > 0; for (const k in SA) { SA[k].clearUpdateRanges(); SA[k].addUpdateRange(0, sn * 4); SA[k].needsUpdate = true; }
      if (V.particles) V.particles(fx, dt);
      shadow.end(); under.end(); dots.end(); nums.end(); fx.end(); gl.render(scene, cam);
    };
    R.resize = (cssH, dpr) => { zoom = Math.min(cssH * dpr, 2000) / FL.H; gl.setSize(Math.round(W0 * zoom), Math.round(FL.H * zoom), false); };
    R.info = () => gl.info.render; R.clearTrails = () => trails.clear();

    // ---- lava strip ----
    const lg = lavaCanvas.getContext("webgl", { alpha: false, antialias: false }); lavaCanvas.width = 720; lavaCanvas.height = 160; if (lg) lg.viewport(0, 0, 720, 160);
    if (lg) {
      const sh = (t, s) => { const o = lg.createShader(t); lg.shaderSource(o, s); lg.compileShader(o); return o; }, pr = lg.createProgram();
      lg.attachShader(pr, sh(lg.VERTEX_SHADER, "attribute vec2 p; varying vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }"));
      lg.attachShader(pr, sh(lg.FRAGMENT_SHADER, `precision highp float; varying vec2 u; uniform sampler2D t; uniform float s; void main(){ vec2 p=vec2(u.x*1.45,(1.-u.y)*.64);
        vec3 w=texture2D(t,p*.6+vec2(s*.010,-s*.006)).rgb; vec2 q=p+(w.gb-.5)*.16; vec3 a=texture2D(t,q+vec2(-s*.016,s*.004)).rgb, b=texture2D(t,q*1.35+vec2(s*.012,.37+s*.007)).rgb;
        float body=clamp(a.g*.65+b.g*.55-.08,0.,1.), vein=clamp(a.r+b.r*.7,0.,1.); vec3 c=mix(vec3(.90,.22,.0),vec3(1.,.50,.03),smoothstep(.15,.75,body)); c=mix(c,vec3(1.,.72,.12),smoothstep(.6,1.,body)*.8); c=mix(c,vec3(1.,.93,.50),vein*(.75+.25*sin(s*1.3+q.x*9.))); c*=1.-.35*smoothstep(.75,1.,u.y); gl_FragColor=vec4(c,1.); }`));
      lg.linkProgram(pr); lg.useProgram(pr); lg.bindBuffer(lg.ARRAY_BUFFER, lg.createBuffer()); lg.bufferData(lg.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), lg.STATIC_DRAW); const loc = lg.getAttribLocation(pr, "p"); lg.enableVertexAttribArray(loc); lg.vertexAttribPointer(loc, 2, lg.FLOAT, false, 0, 0); const us = lg.getUniformLocation(pr, "s"); let ready = false;
      const im = new Image(); R.wait.push(new Promise((ok) => { im.onload = () => { lg.bindTexture(lg.TEXTURE_2D, lg.createTexture()); lg.pixelStorei(lg.UNPACK_COLORSPACE_CONVERSION_WEBGL, 0); lg.texImage2D(lg.TEXTURE_2D, 0, lg.RGB, lg.RGB, lg.UNSIGNED_BYTE, im); lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_MIN_FILTER, lg.LINEAR); lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_WRAP_S, lg.REPEAT); lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_WRAP_T, lg.REPEAT); ready = true; ok(); }; im.onerror = ok; })); im.src = G.RB_TEX.lava;
      R.lava = (t) => { if (!ready) return; lg.uniform1f(us, t % 1000); lg.drawArrays(lg.TRIANGLES, 0, 3); };
    } else R.lava = () => {};
    return R;
  }
  G.RB_Renderer = Renderer;
})(window);
