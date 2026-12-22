// WebGL layer: the game's meshes, material values and toon shaders on three.js. World numbers are the game's own (y up, z away).
(function (W) {
  'use strict';
  const T = window.THREE, M3 = W.M3;
  T.ColorManagement.enabled = false;
  const D2R = Math.PI / 180;
  const uni = { uShadow: { value: null }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 1 }, uTexel: { value: 1 / 2048 } };

  // ---- textures and meshes
  const texCache = {}, blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const pending = [];
  function tex(name) {
    if (texCache[name]) return texCache[name];
    const t = new T.Texture(); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; texCache[name] = t;
    const img = new Image(); pending.push(new Promise(r => { img.onload = () => { t.image = img; t.needsUpdate = true; r(); }; img.onerror = () => { console.error('texture', name); r(); }; }));
    img.src = W.TEX[name]; return t;
  }
  const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const geoCache = {};
  function geo(name) {
    if (geoCache[name]) return geoCache[name];
    const m = M3.mesh[name], g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(b64(m.p)), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b64(m.n)), 3));
    const n = g.attributes.position.count; g.setAttribute('uv', new T.BufferAttribute(m.u ? new Float32Array(b64(m.u)) : new Float32Array(n * 2), 2));
    const ix = new Uint16Array(b64(m.i)); for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } // the view mirrors z
    g.setIndex(new T.BufferAttribute(ix, 1)); m.g.forEach((r, i) => g.addGroup(r[0], r[1], i)); return geoCache[name] = g;
  }

  // ---- shaders, clean versions of the game's three toon shaders
  const VERT = `
    varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec4 vS; varying vec2 vO; varying vec3 vTint; uniform mat4 uShadowM;
    void main(){ mat4 m = modelMatrix; vTint = vec3(1.0,0.0,0.0);
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #endif
      vec4 w = m * vec4(position,1.0); vP = w.xyz; vO = m[3].xz; vN = normalize(mat3(m) * normal); vUv = uv; vS = uShadowM * vec4(w.xyz + vN*0.015,1.0);
      gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FRAG = `
    precision highp sampler2DShadow;
    varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec4 vS; varying vec2 vO; varying vec3 vTint;
    uniform sampler2DShadow uShadow; uniform float uShadowOn, uTexel, uFade;
    uniform sampler2D tMain, tMask, tGrad; uniform vec4 sMain, sGrad; uniform vec3 cCol, cGrad, cShadow, cShine, cContact, cBack;
    uniform vec3 dLight, dShine, dContact, dBack; uniform vec2 ssShadow, ssShine, ssContact, ssBack; uniform vec4 off; uniform float uAlpha;
    float sm(float x, vec2 e){ float t = clamp((x-e.x)/(e.y-e.x),0.0,1.0); return t*t*(3.0-2.0*t); }
    float sat(float x){ return clamp(x,0.0,1.0); }
    float shadowAt(){ vec3 p = vS.xyz*0.5+0.5; if(uShadowOn<0.5||p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0) return 1.0; p.z -= 0.0012; float s=0.0;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s += texture(uShadow, vec3(p.xy+vec2(float(i),float(j))*uTexel*2.0, p.z)); return s/9.0; }
    void main(){
      vec3 N = normalize(vN); vec4 tx = texture2D(tMain, vUv*sMain.xy+sMain.zw); float mask = texture2D(tMask, vUv).x;
      float att = shadowAt()*0.3+0.7; vec3 col;
      float s = sm(sat(dot(dLight,N)+off.x), ssShadow), shine = sm(sat(dot(dShine,N)+off.y), ssShine);
      float k = 1.0-(mask*(s-1.0)+1.0)*att;
    #ifdef CHIPS
      col = mix(cCol, tx.rgb, tx.a); col = mix(col, cShadow, k);
      col = mix(col, cContact, 1.0-sm(sat(dot(dContact,N)+off.z), ssContact));
      col = mix(col, cBack, 1.0-(mask*(sm(sat(dot(dBack,N)+off.w), ssBack)-1.0)+1.0));
      col = mix(col, cShine, mask*shine);
    #else
      float g = texture2D(tGrad, (vP.xz-vO+0.5)*sGrad.xy+sGrad.zw).x;
      vec3 base = mix(mix(cCol,cGrad,g), cCol, mask); col = base*(1.0-tx.a)+tx.rgb*tx.a;
      #ifdef CLEAR
        k = 1.0-(mask*(s-1.0)+1.0);
      #endif
      col = mix(col, col*cShadow, k) + shine*cShine*mask;
    #endif
      col = mix(col*vTint.x, vec3(1.0), vTint.y);
      gl_FragColor = vec4(col, uAlpha*uFade);
    }`;
  const matCache = {};
  const v3 = a => new T.Vector3(a ? a[0] : 0, a ? a[1] : 0, a ? a[2] : 0), v2 = a => new T.Vector2(a ? a[0] : 0, a ? a[1] : 1);
  function mat(name) {
    if (matCache[name]) return matCache[name];
    const m = M3.mats[name], c = m.c, f = m.f, t = m.t; let out;
    if (/Unlit$|Lit$/.test(m.sh)) {
      const bc = c._BaseColor || [1, 1, 1, 1];
      out = new T.MeshBasicMaterial({ map: t._BaseMap ? tex(t._BaseMap.n) : null, color: new T.Color(bc[0], bc[1], bc[2]), opacity: bc[3], transparent: true, depthWrite: false, toneMapped: false });
    } else {
      const chips = /chips/.test(m.sh), clear = /transparent/.test(m.sh);
      const st = k => t[k] ? new T.Vector4(...t[k].st) : new T.Vector4(1, 1, 0, 0);
      const gradName = t._MainGradientTex || (chips ? null : null);
      out = new T.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, defines: Object.assign({}, chips ? { CHIPS: 1 } : {}, clear ? { CLEAR: 1 } : {}), transparent: clear,
        uniforms: Object.assign({}, uni, {
          tMain: { value: t._MainTex ? tex(t._MainTex.n) : blank }, tMask: { value: t._SideMask ? tex(t._SideMask.n) : white }, tGrad: { value: gradName ? tex(gradName.n) : blank },
          sMain: { value: st('_MainTex') }, sGrad: { value: st('_MainGradientTex') },
          cCol: { value: v3(c._Color) }, cGrad: { value: v3(c._GradientColor) }, cShadow: { value: v3(c._ShadowColor) }, cShine: { value: v3(c._ShineColor) }, cContact: { value: v3(c._ContactShadowColor) }, cBack: { value: v3(c._BackShadowColor) },
          dLight: { value: v3(c._FakeLightDirection) }, dShine: { value: v3(c._FakeShineLightDirection) }, dContact: { value: v3(c._ContactShadowDirection) }, dBack: { value: v3(c._BackShadowDirection) },
          ssShadow: { value: v2(c._ShadowSmoothStep) }, ssShine: { value: v2(c._ShineSmoothStep) }, ssContact: { value: v2(c._ContactShadowSmoothStep) }, ssBack: { value: v2(c._BackShadowSmoothStep) },
          off: { value: new T.Vector4(f._ShadowOffset || 0, f._ShineOffset || 0, f._ContactShadowOffset || 0, f._BackShadowOffset || 0) }, uAlpha: { value: clear ? (f._Alpha === undefined ? 1 : f._Alpha) : 1 }, uFade: { value: 1 }
        })
      });
    }
    out.name = name; return matCache[name] = out;
  }
  // chip materials take the chip mask and top gradient the game sets at runtime
  function chipMat(color) {
    const n = 'chip_' + W.Level.COLORS[color], m = mat(n).clone();
    Object.keys(uni).forEach(k => { m.uniforms[k] = uni[k]; });
    m.uniforms.tMask.value = tex('hexagon_side_mask_chips'); return m;
  }

  // ---- sprites and numbers lying in the scene
  const hexCol = s => { s = s || '#ffffffff'; return [new T.Color(s.slice(0, 7)), s.length > 7 ? parseInt(s.slice(7, 9), 16) / 255 : 1]; };
  const quad = (() => { const g = new T.PlaneGeometry(1, 1); return g; })();
  function sprite(sp) {
    const [col, a] = hexCol(sp.c), r = sp.r, t = sp.t || [0, 0, r[0], r[1]], ppu = sp.ppu || 100, p = sp.p || [0.5, 0.5];
    const m = new T.Mesh(quad, new T.MeshBasicMaterial({ map: tex(sp.s), color: col, opacity: a, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
    if (sp.dr === 'sliced' && sp.ds) { m.scale.set(sp.ds[0], sp.ds[1], 1); m.position.set((0.5 - p[0]) * sp.ds[0], (0.5 - p[1]) * sp.ds[1], 0); }
    else { m.scale.set(t[2] / ppu, t[3] / ppu, 1); m.position.set((t[0] + t[2] / 2 - p[0] * r[0]) / ppu, (t[1] + t[3] / 2 - p[1] * r[1]) / ppu, 0); }
    m.renderOrder = (sp.ly ? 0 : -500) + (sp.o || 0); m.userData.alpha = a; const h = new T.Object3D(); h.add(m); h.userData.sprite = m; return h;
  }
  const FONT = '"BoldenVan Agave"';
  function numberPlane(layers) {
    const PX = 300, w = 1.1, h = 0.5, cv = document.createElement('canvas'); cv.width = w * PX; cv.height = h * PX; const cx = cv.getContext('2d');
    const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace;
    const m = new T.Mesh(quad, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); m.scale.set(w, h, 1); m.position.z = -0.04; m.renderOrder = 600;
    m.userData.set = str => {
      cx.clearRect(0, 0, cv.width, cv.height);
      layers.forEach(l => {
        const em = l.t.fs * 0.1 * PX, left = /left/.test(l.t.al), x = cv.width / 2 + (l.pos[0] + (left ? -0.2 : 0)) * PX, y = cv.height / 2 - l.pos[1] * PX;
        cx.font = `${em}px ${FONT}, "Arial Black", sans-serif`; cx.textAlign = left ? 'left' : 'center'; cx.textBaseline = 'alphabetic'; try { cx.letterSpacing = (l.t.sp || 0) * em / 100 + 'px'; } catch (e) { /* older browsers */ }
        const mt = cx.measureText('0'), by = y + (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2, c = l.t.c || (/color=(#\w{6})/.exec(l.t.x || '') || [0, '#ffffff'])[1];
        cx.fillStyle = cx.strokeStyle = c; cx.lineJoin = 'round'; if (l.t.dl > 0) { cx.lineWidth = 2 * 0.2296 * l.t.dl * em; cx.strokeText(str, x, by); } cx.fillText(str, x, by);
      }); t.needsUpdate = true;
    };
    return m;
  }

  // ---- prefabs
  const qe = r => { if (!r) return new T.Quaternion(); if (r.length === 4) return new T.Quaternion(...r); return new T.Quaternion().setFromEuler(new T.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'YXZ')); };
  function prefab(name) {
    const root = new T.Group(), st = [], named = {}; let rootSkipped = false;
    M3.prefab[name].forEach((n, idx) => {
      const o = new T.Object3D(), tf = n.tf || {};
      if (idx) { if (tf.pos) o.position.set(...tf.pos); if (tf.scale) o.scale.set(...tf.scale); if (tf.rot) o.quaternion.copy(qe(tf.rot)); }
      o.name = n.n; o.visible = !n.off; (named[n.n] = named[n.n] || []).push(o);
      const par = n.d ? st[n.d - 1] : root; par.add(o); st[n.d] = o;
      if (n.mesh && n.mt) {
        const ms = n.mt.map(mat), me = new T.Mesh(geo(n.mesh), ms.length > 1 ? ms : ms[0]); me.frustumCulled = false;
        if (!ms[0].transparent) me.layers.enable(1); o.add(me); o.userData.mesh = me;
      }
      if (n.sp) { const s = sprite(n.sp); o.add(s); o.userData.sprite = s.userData.sprite; }
      if (n.t) (par.userData.layers = par.userData.layers || []).push({ t: n.t, pos: (tf.pos || [0, 0, 0]) });
    });
    root.traverse(o => { if (o.userData.layers) { const p = numberPlane(o.userData.layers); o.add(p); root.userData.number = p.userData.set; } });
    root.userData.named = named; root.userData.get = (n, i = 0) => (named[n] || [])[i];
    return root;
  }
  function fade(o, a) { o.traverse(m => { if (m.isMesh && m.material && m.material.isMeshBasicMaterial) { m.material.opacity = (m.userData.alpha === undefined ? 1 : m.userData.alpha) * a; } }); }

  // ---- renderer, camera, light
  function viewMatrix(pos, pitch, yaw) {
    const m = new T.Matrix4().compose(pos, new T.Quaternion().setFromEuler(new T.Euler(pitch * D2R, yaw * D2R, 0, 'YXZ')), new T.Vector3(1, 1, 1));
    return new T.Matrix4().makeScale(1, 1, -1).multiply(m.invert());
  }
  function camera(half, aspect, near, far, view) {
    const c = new T.OrthographicCamera(-half * aspect, half * aspect, half, -half, near, far); c.updateProjectionMatrix(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false;
    c.matrixWorldInverse.copy(view); c.matrixWorld.copy(view).invert(); return c;
  }
  function createStage(canvas) {
    const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false }); R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0); R.autoClear = true;
    const scene = new T.Scene(); scene.matrixWorldAutoUpdate = true;
    const size = 2048, rt = new T.WebGLRenderTarget(size, size, { depthBuffer: true }); rt.depthTexture = new T.DepthTexture(size, size, T.UnsignedIntType); rt.depthTexture.compareFunction = T.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.LinearFilter;
    const depthMat = new T.MeshBasicMaterial({ colorWrite: false });
    const lightDir = new T.Vector3(0, 0, 1).applyQuaternion(qe([60.5, -12.5, 0])), mid = new T.Vector3(0, 0.4, -1);
    const sc = camera(5.4, 1, 0.1, 24, viewMatrix(mid.clone().addScaledVector(lightDir, -12), 60.5, -12.5)); sc.layers.set(1);
    uni.uShadowM.value.copy(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
    const view = viewMatrix(new T.Vector3(0, 15, -8.17), 63, 0); let cam = camera(4.99, 0.45, 0.1, 60, view), w = 1, h = 1, half = 4.99;
    const S = {
      R, scene, half,
      resize(cw, ch, dpr) { w = cw; h = ch; R.setPixelRatio(dpr); R.setSize(cw, ch, false); cam = camera(half, cw / ch, 0.1, 60, view); S.cam = cam; S.w = w; S.h = h; },
      render() { scene.overrideMaterial = depthMat; uni.uShadowOn.value = 0; uni.uShadow.value = null; R.setRenderTarget(rt); R.clear(); R.render(scene, sc); scene.overrideMaterial = null; uni.uShadow.value = rt.depthTexture; uni.uShadowOn.value = 1; R.setRenderTarget(null); R.render(scene, cam); },
      project(v) { const p = v.clone().applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h }; },
      // screen point to the world plane y = py
      ground(px, py, y = 0) { const s = Math.sin(63 * D2R), c = Math.cos(63 * D2R), sx = (px / w * 2 - 1) * half * w / h, sy = (1 - py / h * 2) * half; return new T.Vector3(sx, y, (sy - (y - 15) * c) / s - 8.17); },
      pxPerUnit() { return h / 2 / half; }
    };
    return S;
  }
  W.Gfx = { T, geo, mat, chipMat, tex, sprite, prefab, fade, numberPlane, createStage, ready: () => Promise.all(pending), qe, blank, FONT };
})(window.WTH);
