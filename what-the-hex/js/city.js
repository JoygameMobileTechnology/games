// The home city: the game's own Spine scenes, the shipped sea shader and the empty-lot fences. World units match the game's camera (half height 4.99).
(function (W) {
  'use strict';
  const HALF = 4.99, sp = window.spine;
  const EXTRA = { newyork: ['newyork_stadium', 'newyork_empirestate', 'newyork_statue'], carribean: ['carribean_totem', 'carribean_bungalow', 'carribean_bar', 'carribean_boat', 'carribean_lighthouse'], london: ['london_telephone', 'london_bigben', 'london_teashop', 'london_bridge', 'london_palace'], winter: ['winter_tree', 'winter_sled', 'winter_sculpture', 'winter_market', 'winter_house'], ancientgreece: ['ancientgreece_market', 'ancientgreece_fountain', 'ancientgreece_villa', 'ancientgreece_statue', 'ancientgreece_theatre'] };
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };

  function create(canvas) {
    const cx = new sp.ManagedWebGLRenderingContext(canvas, { alpha: false, antialias: false, stencil: false, preserveDrawingBuffer: false }), gl = cx.gl;
    const batch = new sp.PolygonBatcher(cx, true), shader = sp.Shader.newTwoColoredTextured(cx), sk = new sp.SkeletonRenderer(cx, true), mvp = new sp.Matrix4(); sk.premultipliedAlpha = true;
    let w = 1, h = 1, hw = 2.25, area = null, time = 0, ready = false, token = 0; const cache = {}, ph = {}; let sea = null, phReady = null;
    function resize(cw, ch, dpr) { w = cw; h = ch; canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); hw = HALF * cw / ch; mvp.ortho2d(-hw, -HALF, hw * 2, HALF * 2); }
    const tex = im => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); const t = new sp.GLTexture(cx, im, false, false); t.setFilters(9729, 9729); return t; };
    function buildSea() {
      const C = W.CITY, sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec4 a;uniform vec4 b;out highp vec4 vs_INTERP0;out highp vec4 vs_INTERP1;void main(){vs_INTERP0=vec4(a.zw,0.,0.);vs_INTERP1=vec4(1.);gl_Position=vec4((a.xy*b.xy+b.zw),0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, C.fs)); gl.linkProgram(p);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-4, -3.5, 0, 0, 4, -3.5, 1, 0, -4, 3.5, 0, 1, 4, 3.5, 1, 1]), gl.STATIC_DRAW);
      return image(C.tex).then(im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); sea = { p, buf, t }; });
    }
    function drawSea(y) {
      const C = W.CITY, u = n => gl.getUniformLocation(sea.p, n); gl.useProgram(sea.p); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, sea.buf); const a = gl.getAttribLocation(sea.p, 'a'); for (let i = 0; i < 8; i++) if (i !== a) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      for (const k in C.f) gl.uniform1f(u(k), k === '_TimeParameter' ? time : C.f[k]); for (const k in C.c) { const v = C.c[k]; if (/Tiling|Offset|Direction|Scale/.test(k)) gl.uniform2f(u(k), v[0], v[1]); else gl.uniform4f(u(k), v[0], v[1], v[2], v[3]); }
      gl.uniform4f(u('b'), 1 / hw, 1 / HALF, 0, y / HALF); gl.uniform2f(u('_GlobalMipBias'), 0, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sea.t); gl.uniform1i(u('_SeaMaps'), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.disableVertexAttribArray(a);
    }
    async function data(name) {
      if (cache[name]) return cache[name];
      if (!(W.AREA && W.AREA[name])) await loadScript(`data/area_${name}.js`);
      const A = W.AREA[name], out = { sk: {}, pos: A.pos, scale: A.scale }, png = {}; await Promise.all(Object.keys(A.png).map(async k => { png[k] = await image(A.png[k]); }));
      const key = s => s.toLowerCase().replace(/[^a-z]/g, '');
      for (const s of Object.keys(A.skel)) {
        const an = Object.keys(A.atlas).find(a => a === s + '1' || a === s) || Object.keys(A.atlas).find(a => key(a) === key(s)), atlas = new sp.TextureAtlas(A.atlas[an]);
        atlas.pages.forEach(p => p.setTexture(tex(png[p.name] || png[Object.keys(png).find(k => key(k.replace('.png', '')) === key(p.name.replace('.png', '')) && /_2/.test(k) === /_2/.test(p.name))])));
        const b = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)); b.scale = A.scale; out.sk[s] = b.readSkeletonData(bytes(A.skel[s]));
      }
      return cache[name] = out;
    }
    function actor(d) { const s = new sp.Skeleton(d), st = new sp.AnimationState(new sp.AnimationStateData(d)); return { s, st, d }; }
    function pose(a, dt) { a.st.update(dt); a.st.apply(a.s); a.s.update(dt); a.s.updateWorldTransform(sp.Physics.update); }
    function dress(b, n, animate) {
      b.n = n; if (!n) return; b.s.setSkinByName('state_' + n); b.s.setSlotsToSetupPose(); b.s.setToSetupPose(); b.st.clearTracks(); const has = x => b.d.findAnimation(x), st = `state${n}_start`, a = `state${n}_idle1`, c = `state${n}_idle2`;
      if (animate && has(st)) { b.st.setAnimation(0, st, false); if (has(a)) b.st.addAnimation(0, a, true, 0); if (has(c)) b.st.addAnimation(1, c, true, b.d.findAnimation(st).duration); }
      else { if (has(a)) b.st.setAnimation(0, a, true); else if (has(st)) { const e = b.st.setAnimation(0, st, false); e.trackTime = e.animationEnd; } if (has(c)) b.st.setAnimation(1, c, true); }
      if (animate) { b.pop = 0; } else b.pop = 1;
    }
    async function load(name, states) {
      const my = ++token; if (!phReady) phReady = Promise.all([buildSea(), ...Object.keys(W.CITY.ph).map(async k => { ph[k] = tex(await image(W.CITY.ph[k])); })]);
      await phReady; const D = await data(name); if (my !== token) return; const bg = actor(D.sk['bg_' + name]); let t = 0; bg.d.animations.forEach(a => bg.st.setAnimation(t++, a.name, true)); pose(bg, 0);
      area = { name, bg, sea: D.pos.SeaActive ? D.pos.SeaPosition.y : null, b: EXTRA[name].map((n, i) => { const a = actor(D.sk[n]), bone = bg.s.findBone('anchor_building' + i); a.x = bone ? bone.worldX : 0; a.y = bone ? bone.worldY : 0; a.ph = D.pos.PlaceholderTransformData[i]; a.in = 1; dress(a, states[i] || 0, false); return a; }) };
      area.b.forEach(b => { b.s.x = b.x; b.s.y = b.y; pose(b, 0); }); ready = true;
    }
    // a textured quad; q = [x,y] corners in world space
    const V = new Float32Array(48), I = [0, 1, 2, 2, 3, 0];
    function quad(t, P, u0, v0, u1, v1, al) { const uv = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; for (let i = 0; i < 4; i++) { const o = i * 12; V[o] = P[i][0]; V[o + 1] = P[i][1]; V[o + 2] = V[o + 3] = V[o + 4] = V[o + 5] = al; V[o + 6] = uv[i][0]; V[o + 7] = uv[i][1]; V[o + 8] = V[o + 9] = V[o + 10] = 0; V[o + 11] = 1; } batch.draw(t, Array.from(V), I); }
    function fence(b) {
      const S = 0.25, g = b.ph.PlaceHolderSize, o = b.ph.PlaceHolderLocalPosition, n = Math.SQRT1_2, k = 0.60181504, a = g.x / 0.3, c = g.y / 0.3, X = b.x + o.x, Y = b.y + o.y;
      const LB = [-c / 2 * n - a / 2 * n, (-c / 2 * n + a / 2 * n) * k], LT = [c / 2 * n - a / 2 * n, (c / 2 * n + a / 2 * n) * k], RT = [c / 2 * n + a / 2 * n, (c / 2 * n - a / 2 * n) * k], RB = [-c / 2 * n + a / 2 * n, (-c / 2 * n - a / 2 * n) * k];
      const e = b.in; const put = (key, at, rot, off, w0, h0, piv, brd, drop) => {
        const q = Math.max(0, Math.min(1, (e * 1.6 - drop) / 0.6)); if (q <= 0) return; const E = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2), r = rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), T = ph[key], im = T.getImage(), W0 = w0 || im.width / 100, H0 = h0 || im.height / 100, L = (brd ? brd[0] : 0) / 100, R = (brd ? brd[1] : 0) / 100;
        const P = (x, y) => { x = (x - piv[0] * W0) + off[0]; y = (y - piv[1] * H0) + off[1]; return [X + S * (at[0] + (x * cs - y * sn)) * 1, Y + S * (at[1] + (x * sn + y * cs) * E)]; };
        const xs = brd ? [[0, L, 0, L * 100 / im.width], [L, W0 - R, L * 100 / im.width, 1 - R * 100 / im.width], [W0 - R, W0, 1 - R * 100 / im.width, 1]] : [[0, W0, 0, 1]]; xs.forEach(z => quad(T, [P(z[0], 0), P(z[1], 0), P(z[1], H0), P(z[0], H0)], z[2], 0, z[3], 1, Math.min(1, q * 2)));
      };
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], wl = c * 0.835, wt = a * 0.835, sl = c * 0.842 + 0.95, C = [0.5, 0.5];
      const left = mid(LB, LT), right = mid(RB, RT), top = mid(LT, RT), bot = mid(LB, RB);
      put('bottom_wall_shadow', left, 30, [0.59, 0.53], sl, 0.83, [0.5, 1], [142, 82], 0.5); put('bottom_wall_shadow', right, 30, [0.5, 0.29], sl, 0.83, [0.5, 1], [142, 82], 0.5);
      put('log', LT, 0, [0, 0], 0, 0, [0.5, 0], null, 0); put('top_wall', top, -30, [-0.23, 0.57], wt, 0.98, C, [90, 14], 0.45); put('bottom_wall', left, 30, [0.22, 0.56], wl, 0.98, C, [60, 60], 0.45);
      put('log', LB, 0, [0, 0], 0, 0, [0.5, 0], null, 0.1); put('log', RT, 0, [0, 0], 0, 0, [0.5, 0], null, 0.2); put('middle', [0, 0], 0, [0, 0], 0, 0, [0.46, 0.22], null, 0.7);
      put('bottom_wall', right, 30, [0.22, 0.56], wl, 0.98, C, [60, 60], 0.5); put('top_wall', bot, -30, [-0.23, 0.57], wt, 0.98, C, [90, 14], 0.5); put('log', RB, 0, [0, 0], 0, 0, [0.5, 0], null, 0.3);
    }
    function step(dt) { time += dt; if (!ready) return; pose(area.bg, dt); area.b.forEach(b => { if (b.in < 1) b.in = Math.min(1, b.in + Math.max(0, (b.wait = Math.max(-1, (b.wait || 0) - dt)) < 0 ? dt / 0.7 : 0)); if (b.n) { pose(b, dt); if (b.pop < 1) b.pop = Math.min(1, b.pop + dt / 0.35); } }); }
    function render() {
      if (!ready) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.02, 0.42, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (area.sea !== null) drawSea(area.sea); gl.enable(gl.BLEND);
      shader.bind(); shader.setUniformi(sp.Shader.SAMPLER, 0); shader.setUniform4x4f(sp.Shader.MVP_MATRIX, mvp.values); batch.begin(shader); sk.draw(batch, area.bg.s); batch.setBlendMode(sp.BlendMode.Normal, true);
      for (let i = area.b.length - 1; i >= 0; i--) { const b = area.b[i]; if (!b.n) { fence(b); continue; } if (b.pop < 1) { const q = b.pop, e = 1 + Math.sin(q * Math.PI) * 0.06; b.s.scaleX = 1 / e; b.s.scaleY = e; } else b.s.scaleX = b.s.scaleY = 1; if (b.pop < 1 || b.dirty) { b.s.updateWorldTransform(sp.Physics.none); b.dirty = b.pop < 1; } sk.draw(batch, b.s); batch.setBlendMode(sp.BlendMode.Normal, true); }
      batch.end(); shader.unbind();
    }
    const px = (x, y) => ({ x: (x / hw + 1) / 2 * w, y: (1 - y / HALF) / 2 * h });
    return {
      resize, load, step, render, get ready() { return ready; }, get area() { return area && area.name; }, get buildings() { return area ? area.b : []; },
      setState(i, n, animate) { dress(area.b[i], n, animate); pose(area.b[i], 0); },
      intro() { area.b.forEach((b, i) => { if (!b.n) { b.in = 0; b.wait = i * 0.04; } }); },
      point(i) { const b = area.b[i], o = b.ph.PlaceHolderLocalPosition; return px(b.x + o.x, b.y + o.y + 0.1); },
      unit: () => h / (HALF * 2), at(x, y) { let best = -1, bd = 1e9; area && area.b.forEach((b, i) => { const p = this.point(i), d = Math.hypot(p.x - x, (p.y - y) * 1.4), r = (b.ph.PlaceHolderSize.x + b.ph.PlaceHolderSize.y) / 2 * 0.62 * this.unit(); if (d < r && d < bd) { bd = d; best = i; } }); return best; }
    };
  }
  W.City = { create, BUILDINGS: EXTRA };
})(window.WTH);
