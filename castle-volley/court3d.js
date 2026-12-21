'use strict';
// World X is right, Y points toward the gate and Z is elevation. One world unit
// projects to one horizontal design point. The simulation never uses model bounds.
function createCourt3D() {
  const T = Engine,
    S = 0.56,
    C = Math.sqrt(1 - S * S),
    tau = 2 * Math.PI;
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 360, 0, -640, 1, 2400);
  camera.position.set(0, -1200 * S, 1200 * C);
  camera.rotation.x = Math.asin(S);
  const plane = new T.PlaneGeometry(1, 1);
  const BufferGeometry = Object.getPrototypeOf(T.PlaneGeometry.prototype).constructor;
  const BufferAttribute = Object.getPrototypeOf(plane.attributes.position.constructor);
  const geometries = new Map(),
    materials = new Map();
  const memo = (map, k, make) => {
    if (!map.has(k)) map.set(k, make());
    return map.get(k);
  };
  // Art-directed sRGB lacquer. A wide softbox, a narrow kicker across the lip
  // and a warm floor bounce stay fixed in world space as the barrel turns.
  const vertexShader = `
    varying vec3 N,P;
    varying vec2 v;
    void main(){
      N = normalMatrix*normal;
      v = uv;
      P = (modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const mergedVertexShader = `
    attribute vec3 aEnamel;
    attribute float aPolish;
    varying vec3 N,P,vEnamel;
    varying vec2 v;
    varying float vPolish;
    void main(){
      N = normalMatrix*normal;
      v = uv;
      vEnamel = aEnamel;
      vPolish = aPolish;
      P = (modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const mergedFragmentShader = `
    varying vec3 N,P,vEnamel;
    varying vec2 v;
    varying float vPolish;
    uniform float flash;
    const vec3 L_KEY = vec3(-0.377239, 0.590462, 0.713474);
    const vec3 L_SKY = vec3(0., .56, .82849);
    const vec3 L_FRONT = vec3(0., -.82849, .56);
    const vec3 L_SHINE = vec3(-0.347747, 0.427232, 0.834593);
    const vec3 L_GLINT = vec3(0.407945, -0.258697, 0.875589);
    const vec3 L_STREAK = vec3(0.041861, -0.318939, 0.946850);
    const vec3 L_BAND = vec3(-0.139958, 0.029991, 0.989703);
    const vec3 L_BOUNCE = vec3(0.454555, 0.266804, -0.849821);
    void main(){
      vec3 n=normalize(N);
      float key=dot(n,L_KEY);
      float sky=dot(n,L_SKY);
      float luminance=.54+.318*sky+.254*key;
      float front=clamp(.5+dot(n,L_FRONT),0.,1.);
      // Cool reflected sky across horizontal faces, warm reflected light below.
      vec2 uv01=clamp(v,0.,1.);
      float glazeTop=smoothstep(.965,1.,sky);
      luminance+=glazeTop*(.086*(uv01.y-.5)-.046*(uv01.x-.5));
      float edge=1.-smoothstep(.15,.94,n.z);
      if(P.y > -170. && P.z>12.) luminance+=.13;
      if(P.y > -170. && P.z>2. && abs(P.x-180.)<43.) {
        float edgeDist=min(abs(P.x-180.),43.-abs(P.x-180.));
        luminance*=.77+.23*smoothstep(0.,6.,edgeDist);
      }
      vec3 base=vEnamel*(luminance+.041-.045*edge);
      // Gentle color drift on the glaze, with a darker return below each shoulder.
      base *= 1. - .115*max(0.,1.-P.z/11.);
      vec3 col=base;
      if(vPolish > 0.01) {
        float dShine=max(dot(n,L_SHINE),0.);
        float shine=dShine>0.01?pow(dShine,36.):0.;
        float dGlint=max(dot(n,L_GLINT),0.);
        float glint=dGlint>0.01?pow(dGlint,60.):0.;
        float rimBase=1.-max(n.z,0.);
        float rim=rimBase*rimBase*rimBase;
        vec3 reflected=vec3(1.,.96,.84)*shine*.57+vec3(.92,.96,1.)*glint*.54;
        float dStreak=max(0.,dot(n,L_STREAK));
        float streak=dStreak>0.01?pow(dStreak,80.):0.;
        float dBand=max(0.,dot(n,L_BAND));
        float band=dBand>0.01?pow(dBand,34.):0.;
        float y2=uv01.y*uv01.y;
        col+=vPolish*(reflected + .18*rim + .095*max(0.,-sky)+.34*streak
          + vec3(.27,.24,.22)*band + vec3(.11,.13,.21)*glazeTop*y2*y2*uv01.y);
      }
      col+=vec3(.084,.021,.008)*front*(1.-glazeTop)*smoothstep(9.,40.,P.z);
      if(P.y < -650.) {
        // Short-range occlusion around the trunnions and the stacked ammunition.
        float pad = 1.-smoothstep(15.,34.,abs(P.x-180.));
        col *= 1.-.29*pad*(1.-smoothstep(12.,22.,P.z));
        if(P.x<100. && P.z>32.) col *= .8+.2*smoothstep(37.,56.,P.z);
        col += vec3(.092,.068,.026)*(1.-glazeTop)*(1.-smoothstep(2.,6.,P.z));
        float bounce=max(0.,dot(n,L_BOUNCE));
        col+=vec3(.25,.10,.012)*bounce;
      }
      gl_FragColor=vec4(mix(col,vec3(1.),flash),1.);
    }`;
  const baseFinishMat = new T.ShaderMaterial({
    uniforms: { flash: { value: 0 } },
    vertexShader: mergedVertexShader,
    fragmentShader: mergedFragmentShader,
  });
  // Descriptor token carrying sRGB enamel and polish for geometry merging.
  function finish(color, gloss = 0.5) {
    return memo(materials, color + ':' + gloss, () => ({
      isFinishToken: true,
      enamel: new T.Color(color).convertLinearToSRGB(),
      polish: gloss,
    }));
  }
  function add(parent, obj, x = 0, y = 0, z = 0) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function groupAt(parent, x = 0, y = 0, z = 0) {
    return add(parent, new T.Group(), x, y, z);
  }
  function part(parent, geo, m, x, y, z) {
    return add(parent, new T.Mesh(geo, m), x, y, z);
  }
  // Bake all finish-token meshes under root into one BufferGeometry draw call.
  function mergeFinish(root, mat = baseFinishMat) {
    root.updateMatrixWorld(true);
    const items = [];
    let vTotal = 0,
      iTotal = 0;
    root.traverse((m) => {
      if (!m.isMesh || !m.material?.isFinishToken) return;
      const g = m.geometry,
        pos = g.attributes.position,
        idx = g.index;
      const start = g.drawRange.start || 0;
      const count = idx
        ? Math.min(idx.count - start, g.drawRange.count)
        : Math.min(pos.count - start, g.drawRange.count);
      if (count <= 0) return;
      items.push({ m, g, start, count });
      vTotal += pos.count;
      iTotal += count;
    });
    const positions = new Float32Array(vTotal * 3);
    const normals = new Float32Array(vTotal * 3);
    const uvs = new Float32Array(vTotal * 2);
    const enamels = new Float32Array(vTotal * 3);
    const polishes = new Float32Array(vTotal);
    const indices = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
    let vOff = 0,
      iOff = 0;
    for (const { m, g, start, count } of items) {
      const pos = g.attributes.position,
        norm = g.attributes.normal,
        uv = g.attributes.uv,
        idx = g.index;
      const e = m.matrixWorld.elements;
      const a00 = e[0], a01 = e[4], a02 = e[8], tx = e[12];
      const a10 = e[1], a11 = e[5], a12 = e[9], ty = e[13];
      const a20 = e[2], a21 = e[6], a22 = e[10], tz = e[14];
      const n00 = a11 * a22 - a12 * a21, n01 = a12 * a20 - a10 * a22, n02 = a10 * a21 - a11 * a20;
      const n10 = a02 * a21 - a01 * a22, n11 = a00 * a22 - a02 * a20, n12 = a01 * a20 - a00 * a21;
      const n20 = a01 * a12 - a02 * a11, n21 = a02 * a10 - a00 * a12, n22 = a00 * a11 - a01 * a10;
      const det = a00 * n00 + a01 * n01 + a02 * n02;
      const flip = det < 0;
      const { r, g: gr, b } = m.material.enamel;
      const pol = m.material.polish;
      const pArr = pos.array,
        nArr = norm?.array,
        uArr = uv?.array;
      for (let i = 0; i < pos.count; i++) {
        const j3 = i * 3,
          k3 = (vOff + i) * 3,
          k2 = (vOff + i) * 2;
        const x = pArr[j3], y = pArr[j3 + 1], z = pArr[j3 + 2];
        positions[k3] = a00 * x + a01 * y + a02 * z + tx;
        positions[k3 + 1] = a10 * x + a11 * y + a12 * z + ty;
        positions[k3 + 2] = a20 * x + a21 * y + a22 * z + tz;
        if (nArr) {
          const nx = nArr[j3], ny = nArr[j3 + 1], nz = nArr[j3 + 2];
          let rx = n00 * nx + n01 * ny + n02 * nz;
          let ry = n10 * nx + n11 * ny + n12 * nz;
          let rz = n20 * nx + n21 * ny + n22 * nz;
          const len = Math.hypot(rx, ry, rz) || 1;
          const inv = (flip ? -1 : 1) / len;
          normals[k3] = rx * inv;
          normals[k3 + 1] = ry * inv;
          normals[k3 + 2] = rz * inv;
        }
        if (uArr) {
          uvs[k2] = uArr[i * 2];
          uvs[k2 + 1] = uArr[i * 2 + 1];
        }
        enamels[k3] = r;
        enamels[k3 + 1] = gr;
        enamels[k3 + 2] = b;
        polishes[vOff + i] = pol;
      }
      if (idx) {
        const sArr = idx.array;
        if (flip) {
          for (let i = 0; i < count; i += 3) {
            indices[iOff + i] = sArr[start + i] + vOff;
            indices[iOff + i + 1] = sArr[start + i + 2] + vOff;
            indices[iOff + i + 2] = sArr[start + i + 1] + vOff;
          }
        } else {
          for (let i = 0; i < count; i++) indices[iOff + i] = sArr[start + i] + vOff;
        }
      } else if (flip) {
        for (let i = 0; i < count; i += 3) {
          indices[iOff + i] = start + i + vOff;
          indices[iOff + i + 1] = start + i + 2 + vOff;
          indices[iOff + i + 2] = start + i + 1 + vOff;
        }
      } else {
        for (let i = 0; i < count; i++) indices[iOff + i] = start + i + vOff;
      }
      vOff += pos.count;
      iOff += count;
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('normal', new BufferAttribute(normals, 3));
    geo.setAttribute('uv', new BufferAttribute(uvs, 2));
    geo.setAttribute('aEnamel', new BufferAttribute(enamels, 3));
    geo.setAttribute('aPolish', new BufferAttribute(polishes, 1));
    geo.setIndex(new BufferAttribute(indices, 1));
    return new T.Mesh(geo, mat);
  }
  function bevel(parent, m, x, y, z, w, d, h, r = 1, steps = 1) {
    const geo = memo(
      geometries,
      [w, d, h, r, steps].join(),
      () => new T.RoundedBoxGeometry(w, d, h, steps, r),
    );
    return part(parent, geo, m, x, y, z);
  }
  function spin(parent, m, x, y, z, profile, axis = 'y') {
    const geo = memo(geometries, 'lathe' + profile, () => {
      return new T.LatheGeometry(
        profile.map(([r, a]) => new T.Vector2(r, a)),
        24,
      );
    });
    const o = part(parent, geo, m, x, y, z);
    if (axis === 'x') o.rotation.z = -Math.PI / 2;
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    return o;
  }
  function relief(parent, m, x, y, z, points, depth = 0.85, lip = 0.3) {
    const geo = memo(geometries, 'seal' + points + ':' + depth + ':' + lip, () => {
      const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
      shape.closePath();
      return new T.ExtrudeGeometry(shape, { depth, bevelThickness: lip, bevelSize: lip, bevelSegments: 1 });
    });
    return part(parent, geo, m, x, y, z);
  }
  function orb(parent, m, x, y, z, r, hi = r >= 6) {
    const mesh = part(
      parent,
      memo(geometries, hi ? 'orbHi' : 'orbLo', () => (hi ? new T.SphereGeometry(1, 16, 12) : new T.SphereGeometry(1, 10, 7))),
      m,
      x,
      y,
      z,
    );
    mesh.scale.setScalar(r);
    return mesh;
  }
  const crest = [
    [-7, 3],
    [-3, 1],
    [0, 6],
    [3, 1],
    [7, 3],
    [5, -4],
    [-5, -4],
  ];
  const star = Array.from({ length: 10 }, (_, i) => [
    Math.sin((i * tau) / 10) * (i % 2 ? 4 : 8),
    Math.cos((i * tau) / 10) * (i % 2 ? 4 : 8),
  ]);
  const gold = finish(0xffb414, 0.98),
    sun = finish(0xffcf25, 0.84),
    honey = finish(0xcf6405, 0.56),
    scarlet = finish(0xeb0b28, 0.8),
    merlot = finish(0xb80722, 0.53),
    milk = finish(0xdde4f1, 0.52);
  function shadow(parent, x, y, z, w, d, curve = 0.25, strength = 0.46) {
    const mat = memo(
      materials,
      'shade' + [curve, strength],
      () =>
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          vertexShader,
          fragmentShader: `
      varying vec2 v;
      void main(){
        vec2 q=abs(v*2.-1.)-vec2(1.-${curve.toFixed(3)});
        float dist=length(max(q,0.))+min(max(q.x,q.y),0.)-${curve.toFixed(3)};
        gl_FragColor=vec4(.17,.067,.09,${strength.toFixed(3)}*(1.-smoothstep(-.45,0.,dist)));
      }`,
        }),
    );
    const o = part(parent, plane, mat, x, y, z);
    o.scale.set(w, d, 1);
    return o;
  }
  // Collect all static finish-shaded scenery into one draw call.
  const staticRoot = new T.Group();
  // The tiled receiver ends at the actual drain line. Keep the Cycles castle,
  // gardens and parapets as the non-interactive extension around the board.
  const floor = part(
    scene,
    plane,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader: `
    varying vec2 v;
    void main(){
      vec2 p=vec2(v.x,1.-v.y)*vec2(9.,13.);
      float checker=mod(floor(p.x)+floor(p.y),2.);
      vec3 stone=mix(vec3(.94,.82,.668),vec3(.84,.69,.545),checker);
      stone+=vec3(.056,.054,.046)*(1.-smoothstep(0.,6.,distance(p,vec2(3.,5.))));
      stone+=vec3(.19,.063,.008)*exp(-(13.-p.y)*1.6);
      float side=min(p.x,9.-p.x);
      float ao=.16*exp(-side*6.)+.12*exp(-p.y*5.)+.09*exp(-(13.-p.y)*12.);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      gl_FragColor=vec4(stone-ao+.025*(grain-.5),1.);
    }`,
    }),
    180,
    -(130 + py(13)) / (2 * C),
    -0.02,
  );
  floor.scale.set(297, (py(13) - 130) / C, 1);
  // Uneven courses on the two parapets, with deeper alternating capstones.
  const masonry = [0xe9ba86, 0xf8cd98, 0xeab47b, 0xf4c696].map((c) => finish(c, 0.22));
  for (const sign of [-1, 1]) {
    const edge = 180 + sign * 165;
    const wall = groupAt(staticRoot, edge, -130 / C, 0);
    bevel(wall, finish(0xc79263, 0.15), 0, -207 / C, 3, 32, 410 / C, 6, 2, 1);
    for (let i = 0; i < 10; i++) {
      const cap = i % 3 === 0;
      bevel(
        wall,
        masonry[(i + 2 + sign) % 4],
        0,
        -(27 + i * 40.5) / C,
        6,
        cap ? 32.8 : 30.6,
        39.1 / C,
        cap ? 17 : 10,
        cap ? 3.95 : 2.95,
        1,
      );
    }
    // Pear leaves and paired berries nest in the high hedge above the rails.
    const leafShape = [
      [0, -6],
      [-3, -2],
      [-4, 2],
      [-2, 6],
      [0, 8],
      [3, 4],
      [4, 1],
      [3, -3],
    ];
    const greens = [0x246917, 0x42911b, 0x7abb21].map((c) => finish(c, 0.28));
    for (const [x, y] of [
      [13, 76],
      [78, 21],
      [113, 14],
    ]) {
      const bush = groupAt(staticRoot, 180 + sign * (180 - x), -(y + 8) / C, 14);
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + x;
        const leaf = relief(bush, greens[j % 3], sin(a) * 9, cos(a) * 9, j * 0.62, leafShape, 1, 0.72);
        leaf.rotation.z = -a;
        leaf.scale.y = 1.1 + j * 0.075;
      }
      orb(bush, scarlet, 3, 0, 8, 4.1);
      orb(bush, finish(0xff8d0b, 0.82), -4, 4, 7, 3.8);
    }
  }
  // Animated solids anchored in the openings of the baked masonry. Doors
  // hinge away from the camera on victory. Pennants hang from fixed crossbars.
  // Recess behind the hinged doors extends to the lintel.
  bevel(staticRoot, finish(0x66322a, 0.04), 180, -121 / C, 38, 85, 3, 74, 1.4, 1);
  function portcullis(side) {
    const raw = new T.Group();
    const oak = [finish(0xf37b18, 0.25), finish(0xff8f1a, 0.3)];
    for (let i = 0; i < 4; i++) {
      const x = -side * (i + 0.5) * 10.45;
      bevel(raw, oak[i % 2], x, 0, 40, 10.4, 4, 80, 1.25, 1);
    }
    for (const h of [13, 54]) {
      bevel(raw, honey, -side * 21, -3, h, 37, 4, 11, 1.55, 1);
      bevel(raw, gold, -side * 21, -4.8, h + 1.8, 36, 3, 9, 1.44, 1);
      for (const x of [8, 34]) orb(raw, sun, -side * x, -6, h + 2, 3);
    }
    orb(raw, gold, -side * 7.5, -4.5, 35, 3.7);
    return add(scene, mergeFinish(raw), 180 + side * 42, -126 / C, 0);
  }
  function standard(side) {
    const support = groupAt(staticRoot, 180 + side * 95, -126 / C, 108);
    spin(
      support,
      gold,
      0,
      0,
      0,
      [
        [0, -16],
        [4, -15],
        [4, 15],
        [0, 16],
      ],
      'x',
    );
    for (const x of [-16, 16]) orb(support, sun, x, 0, 0, 4.45);
    const raw = new T.Group();
    // Folded swallowtail with a raised piping edge and sewn gold star.
    const cut = [[-13, 0], [13, 0], [13, -49], [0, -41], [-13, -49]];
    relief(raw, honey, 0, -1, -3, cut, 2, 0.65);
    relief(raw, gold, 0, 0, -1, cut, 1.5, 0.48);
    const cloth = relief(raw, finish(0x114ac9, 0.24), 0, 0, 0.6, cut, 0.85, 0.38);
    cloth.scale.set(0.86, 0.93, 1);
    relief(raw, finish(0x0b3297, 0.16), 0, -22, 1.5, star, 0.6, 0.6);
    relief(raw, sun, 0, -21, 2.1, star, 0.9, 0.35);
    const flag = add(scene, mergeFinish(raw), 180 + side * 95, -126 / C - 3, 108);
    flag.rotation.x = Math.asin(S);
    return flag;
  }
  const doors = [-1, 1].map(portcullis),
    standards = [-1, 1].map(standard);
  function animateGate() {
    const open = screenId === 'celebration' ? ease((elapsed - 180) / 670) : 0;
    for (const [i, door] of doors.entries()) {
      door.rotation.z = (i ? -1 : 1) * open * 1.45;
      const wave = reduced ? 0 : sin(0.022 * sim.t + i * 0.79);
      standards[i].rotation.z = 0.031 * wave;
      standards[i].rotation.x = Math.asin(S) - 0.055 * wave;
    }
  }
  const tones = {
    blue: [0x0c48ef, 0x4078ff, 0x042eae],
    orange: [0xff6700, 0xff9326, 0xda4301],
    lemon: [0xffad08, 0xffcf2a, 0xde7806],
    night: [0x453076, 0x634dac, 0x28185e],
    coral: [0xe52c3b, 0xff5158, 0xaf0c23],
    amber: [0xf6810e, 0xffb020, 0xc95204],
    aqua: [0x00a490, 0x21c9ae, 0x006459],
    plumBox: [0x8324de, 0xae52ff, 0x520c9a],
    ruby: [0xc32234, 0xf04b57, 0x8e101e],
    redGem: [0xf31c32, 0xff504a, 0xc20d28],
  };
  function buildTile(o, k) {
    const [a, b, c] = tones[k];
    const rim = finish(a, 0.62),
      inset = finish(b, 0.36),
      deep = finish(c, 0.22);
    bevel(o, rim, 0, 0, 6, 32.92, 41.0, 12, 2.7, 2);
    bevel(o, deep, 0, -20.36, 5, 21.2, 1.05, 5.1, 0.52, 1);
    bevel(o, rim, 0, -20.82, 5, 19.5, 0.87, 3.75, 0.4, 1);
    bevel(o, deep, 0, 0, 11.7, 24.15, 29.3, 1.86, 0.93, 1);
    bevel(o, inset, 0, 0, 12.44, 21.28, 25.58, 1.36, 0.67, 1);
    if (['orange', 'redGem', 'blue', 'night'].includes(k)) {
      const seal = relief(o, deep, 0, 1.2, 13.05, crest, 0.8, 0.45);
      seal.scale.y = 1.15;
      bevel(o, deep, 0, -6.3, 13.42, 10.5, 1.65, 0.93, 0.42, 1);
    }
    return o;
  }
  function tile(k) {
    return mergeFinish(buildTile(new T.Group(), k));
  }
  function special(k) {
    const bell = k === 'bell';
    if (bell) {
      const o = new T.Group();
      add(o, tile('plumBox'));
      const cloche = new T.Group();
      orb(cloche, honey, 0, -8, 1, 2.6);
      spin(cloche, gold, 0, 0, 0, [
        [0, -7],
        [9, -7],
        [9, -5.5],
        [6.8, -3],
        [6, 3],
        [5, 5.5],
        [3, 7],
        [0, 7.4],
      ]);
      spin(cloche, sun, 0, 0, 0, [
        [8.8, -6.8],
        [9.4, -6.4],
        [9.4, -5.5],
        [8.8, -5.3],
      ]);
      orb(cloche, sun, 0, 8, 0, 2);
      add(o, mergeFinish(cloche), 0, 0, 14);
      return o;
    }
    const raw = buildTile(new T.Group(), 'aqua');
    const leaf = [
      [-1, -6],
      [-3, -1],
      [-3, 3],
      [0, 7],
      [3, 3],
      [3, 0],
      [2, -4],
    ];
    for (const sign of k === 'vine2' ? [-1, 1] : [-1]) {
      const tendril = groupAt(raw, sign * 10, 0, 14);
      bevel(tendril, finish(0x387909, 0.36), 0, 0, 0, 4, 33, 3, 1.45, 1);
      for (let i = 0; i < 3; i++) {
        const blade = relief(
          tendril,
          finish(i === 1 ? 0x6fb20e : 0xa4dc19, 0.48),
          (i === 1 ? 2 : -1) * sign,
          10 * i - 10,
          2,
          leaf,
          1,
          0.58,
        );
        blade.rotation.z = sign * (i === 1 ? -0.56 : 0.46);
      }
    }
    return mergeFinish(raw);
  }
  function chest(hp) {
    const raw = new T.Group();
    const plum = finish(0x8231e8, 0.58),
      shade = finish(0x510e92, 0.3);
    if (hp === 'lid') {
      for (let i = -1; i <= 1; i++) bevel(raw, plum, 0, i * 23, 1.8, 54.6, i ? 18 : 25, 5, 2.48, 1);
      for (let i of [-1, 1]) bevel(raw, gold, 20 * i, 0, 4, 4, 64, 2.3, 1.1, 1);
      relief(raw, honey, 0, -1.1, 4.4, star).scale.setScalar(1.45);
      relief(raw, sun, 0, 0, 5.3, star).scale.setScalar(1.45);
      return mergeFinish(raw);
    }
    bevel(raw, shade, 0, 0, 5, 65.4, 81, 10, 4, 1);
    bevel(raw, gold, 0, 0, 10, 65.6, 81, 7, 3.45, 1);
    bevel(raw, shade, 0, 0, 13, 57, 70, 3, 1.5, 1);
    for (let i = 0; i < hp && hp < 5; i++) {
      const gem = buildTile(new T.Group(), gemKinds[i]);
      gem.scale.set(0.68, 0.69, 0.6);
      add(raw, gem, i % 2 ? 13 : -13, i < 2 ? 16 : -16, 14);
    }
    return mergeFinish(raw);
  }
  function eyeBumper() {
    const o = new T.Group();
    o.name = 'eyeBumper';
    const enamel = finish(0x352355, 0.48);
    const body = new T.Group();
    bevel(body, enamel, 0, 0, 6, 32.8, 41, 12, 3, 2);
    bevel(body, gold, 0, 0, 11, 29, 35, 4, 2, 1);
    bevel(body, enamel, 0, 0, 13, 25, 31, 3, 1.5, 1);
    add(o, mergeFinish(body));
    const lens = new T.Group();
    orb(lens, sun, 0, 0, 0, 1, true).scale.set(11, 12, 3);
    orb(lens, enamel, 0, -1, 2, 1, true).scale.set(6, 7, 3);
    orb(lens, milk, -2, 1, 5, 2);
    add(o, mergeFinish(lens), 0, -3, 14);
    return o;
  }
  function bank() {
    const raw = new T.Group();
    const tri = [
      [-15, 15],
      [15, 15],
      [-15, -15],
    ];
    relief(raw, honey, 0, 0, 1, tri, 8, 1);
    relief(raw, sun, -1, 1, 9, tri, 2, 1).scale.set(0.92, 0.92, 1);
    return mergeFinish(raw);
  }
  function guard() {
    const raw = new T.Group();
    bevel(raw, honey, 0, 0, 4, 90, 21, 8, 4, 1);
    bevel(raw, gold, 0, 0, 7.5, 90, 21, 6, 3, 1);
    bevel(raw, merlot, 0, 0, 10.2, 83, 15, 5, 2.4, 1);
    bevel(raw, scarlet, 0, 0, 12.1, 81, 14, 4, 2, 1);
    for (const side of [-1, 1])
      relief(raw, sun, side * 35, 0, 14, [
        [-2, 3],
        [2, 0],
        [-2, -3],
      ]).rotation.z = side < 0 ? Math.PI : 0;
    return mergeFinish(raw);
  }
  function shot() {
    const raw = new T.Group();
    orb(raw, finish(0xf31230, 0.79), 0, 0, 0, 8.5, true);
    // Equatorial gold piping and a pair of raised stars reveal the rotation.
    const band = memo(geometries, 'ball band', () => new T.TorusGeometry(8.34, 0.53, 6, 18));
    part(raw, band, honey, 0, 0, 0);
    for (const side of [-1, 1]) {
      const seal = relief(raw, sun, 0, 0, side * 7.79, star, 0.69, 0.33);
      seal.scale.set(0.61, 0.61, 1);
      if (side < 0) seal.rotation.y = Math.PI;
    }
    return mergeFinish(raw);
  }
  function gun() {
    const mountStatic = groupAt(staticRoot, 180, -612 / C, 0);
    spin(
      mountStatic,
      honey,
      0,
      0,
      0,
      [
        [0, 0],
        [32, 0],
        [36, 3],
        [36, 7],
        [0, 7],
      ],
      'z',
    );
    spin(
      mountStatic,
      gold,
      0,
      0,
      5,
      [
        [0, 0],
        [36, 0],
        [36, 3],
        [35, 5],
        [33, 6],
        [0, 6],
      ],
      'z',
    );
    for (const s of [-1, 1]) {
      const ax = groupAt(mountStatic, 0, 0, 15);
      ax.rotation.z = s < 0 ? Math.PI : 0;
      spin(
        ax,
        gold,
        0,
        0,
        0,
        [
          [0, 24],
          [8, 24],
          [10, 32],
          [10, 40],
          [8, 42],
          [0, 42],
        ],
        'x',
      );
      spin(
        ax,
        sun,
        0,
        0,
        0,
        [
          [0, 40],
          [8, 40],
          [8, 44],
          [6, 46],
          [0, 46],
        ],
        'x',
      );
    }
    shadow(scene, 180, -612 / C, 11.1, 64, 64, 1, 0.38);
    const pivot = groupAt(scene, 180, (-612 + 7) / C, 37.5);
    const rawBarrel = new T.Group();
    spin(rawBarrel, merlot, 0, 0, 0, [
      [0, -30],
      [13, -30],
      [16, -28],
      [17, -25],
      [16, -21],
      [0, -21],
    ]);
    spin(rawBarrel, scarlet, 0, 0, 0, [
      [0, -26],
      [15, -26],
      [19, -24],
      [23, -20],
      [26, -14],
      [27, -8],
      [27, -5],
      [0, -5],
    ]);
    spin(rawBarrel, milk, 0, 0, 0, [
      [0, -6],
      [27, -6],
      [27.2, -3],
      [26.5, 4],
      [24.8, 12],
      [20, 27],
      [17, 31],
      [0, 31],
    ]);
    spin(rawBarrel, scarlet, 0, 0, 0, [
      [0, 28],
      [19.5, 28],
      [17, 34],
      [16.2, 43],
      [0, 43],
    ]);
    spin(rawBarrel, gold, 0, 0, 0, [
      [16, 37],
      [18, 37],
      [19, 39],
      [19, 47],
      [17, 49],
      [13, 49],
      [12, 47],
      [12, 37],
    ]);
    spin(
      rawBarrel,
      sun,
      0,
      0,
      0,
      [
        [17, 45],
        [19.35, 45],
        [19.35, 47],
        [17, 48],
      ],
      'y',
    );
    spin(rawBarrel, finish(0x651422, 0.04), 0, 0, 0, [
      [0, 44],
      [13, 44],
      [13, 48],
      [0, 48],
    ]);
    // Raised star crest on the pearl jacket. Tilt it onto the barrel taper.
    const badge = groupAt(rawBarrel, 0, 10, 25.6);
    badge.rotation.x = -0.225;
    relief(badge, honey, 0, -1, 0, star, 1, 0.6).scale.set(1.22, 1.35, 1);
    relief(badge, sun, 0, 0, 1.1, star, 1.1, 0.6).scale.set(1.18, 1.31, 1);
    const barrel = add(pivot, mergeFinish(rawBarrel));
    return { pivot, barrel };
  }
  const animateMoat = createMoat({ T, scene, staticRoot, C, part, bevel, spin, finish, orb, shadow });
  const cannon = gun();
  scene.add(mergeFinish(staticRoot));
  const pile = groupAt(scene, 67, -593 / C, 0);
  const prototypes = new Map();
  function model(k) {
    if (k === 'eye') return memo(prototypes, k, eyeBumper);
    return memo(prototypes, k, () =>
      ['bell', 'vine1', 'vine2'].includes(k)
        ? special(k)
        : k === 'brassBank'
          ? bank()
          : k === 'bar'
            ? guard()
            : k === 'ball'
              ? shot()
              : k === 'lid'
                ? chest(k)
                : k.startsWith('chest')
                  ? chest(+k.slice(5))
                  : tile(k),
    );
  }
  function reserve() {
    const oak = finish(0xad501d, 0.26),
      cedar = finish(0xe08235, 0.33),
      dark = finish(0x733011, 0.19);
    shadow(pile, 1, 0, 1.25, 76, 61, 0.44, 0.34);
    const crateRaw = new T.Group();
    bevel(crateRaw, dark, 0, 0, 18, 55, 40, 35, 1.8, 1);
    for (let i = 0; i < 3; i++) bevel(crateRaw, i === 2 ? cedar : oak, 0, -20, 6 + i * 12, 55, 4.2, 11.6, 1, 1);
    for (const s of [-1, 1]) {
      bevel(crateRaw, cedar, s * 26, 0, 19, 4, 44, 38, 1.4, 1);
      bevel(crateRaw, cedar, 0, s * 20, 36, 55, 4, 4, 0.86, 1);
      for (const t of [-1, 1]) bevel(crateRaw, oak, s * 25, t * 20, 20, 6.5, 7, 40, 1.4, 1);
      for (const h of [6, 31]) orb(crateRaw, gold, s * 25, -24, h, 1.64);
    }
    add(pile, mergeFinish(crateRaw));
    const ballProto = model('ball');
    const rows = [];
    for (const [x, y, z] of [
      [-14, -5, 28],
      [0, -7, 30],
      [15, -6, 28],
      [-14, 10, 30],
      [0, 10, 29],
      [15, 10, 30],
      [-7, 1, 42],
      [9, 1, 42],
    ]) {
      const ball = add(pile, ballProto.clone(), x, y, z + 13);
      ball.rotation.set(0.56 + 0.022 * x, 0.033 * y, x);
      ball.scale.setScalar(1.02);
      ball.userData.rest = z + 13;
      rows.push(ball);
    }
    return rows;
  }
  const ammo = reserve();
  // Recycle the same meshes on reset and between levels. Even flashes share
  // one compiled program and cached uniforms per quantized flash value.
  const pools = new Map(),
    flashMaterials = new Map();
  function flashMat(flash) {
    if (!flash) return baseFinishMat;
    const q = Math.round(flash * 1000);
    return memo(flashMaterials, q, () => {
      const mat = baseFinishMat.clone();
      mat.uniforms.flash.value = flash;
      return mat;
    });
  }
  function take(k, flash = 0) {
    const pool = memo(pools, k, () => ({ models: [], used: 0 }));
    if (pool.models.length === pool.used) {
      const o = add(scene, model(k).clone());
      pool.models.push(o);
    }
    const o = pool.models[pool.used++];
    o.visible = true;
    if (o.userData.flash !== flash) {
      o.userData.flash = flash;
      const mat = flashMat(flash);
      if (o.isMesh) o.material = mat;
      else for (let i = 0; i < o.children.length; i++) o.children[i].material = mat;
    }
    return o;
  }
  // Batch all dynamic contact shadows into a single draw call.
  const maxShades = 180;
  const shadePos = new Float32Array(maxShades * 4 * 3);
  const shadeUv = new Float32Array(maxShades * 4 * 2);
  const shadeStyle = new Float32Array(maxShades * 4 * 2);
  const shadeIdx = new Uint16Array(maxShades * 6);
  for (let i = 0; i < maxShades; i++) {
    const v4 = i * 4,
      u8 = i * 8,
      j6 = i * 6;
    shadeUv[u8] = 0; shadeUv[u8 + 1] = 1;
    shadeUv[u8 + 2] = 1; shadeUv[u8 + 3] = 1;
    shadeUv[u8 + 4] = 0; shadeUv[u8 + 5] = 0;
    shadeUv[u8 + 6] = 1; shadeUv[u8 + 7] = 0;
    shadeIdx[j6] = v4; shadeIdx[j6 + 1] = v4 + 2; shadeIdx[j6 + 2] = v4 + 1;
    shadeIdx[j6 + 3] = v4 + 2; shadeIdx[j6 + 4] = v4 + 3; shadeIdx[j6 + 5] = v4 + 1;
  }
  const shadeGeo = new BufferGeometry();
  const shadePosAttr = new BufferAttribute(shadePos, 3);
  const shadeStyleAttr = new BufferAttribute(shadeStyle, 2);
  shadeGeo.setAttribute('position', shadePosAttr);
  shadeGeo.setAttribute('uv', new BufferAttribute(shadeUv, 2));
  shadeGeo.setAttribute('aStyle', shadeStyleAttr);
  shadeGeo.setIndex(new BufferAttribute(shadeIdx, 1));
  shadeGeo.setDrawRange(0, 0);
  const shadeBatch = new T.Mesh(
    shadeGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec2 aStyle;
        varying vec2 v, vStyle;
        void main(){
          v = uv;
          vStyle = aStyle;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 v, vStyle;
        void main(){
          vec2 q=abs(v*2.-1.)-vec2(1.-vStyle.x);
          float dist=length(max(q,0.))+min(max(q.x,q.y),0.)-vStyle.x;
          gl_FragColor=vec4(.17,.067,.09,vStyle.y*(1.-smoothstep(-.45,0.,dist)));
        }`,
    }),
  );
  shadeBatch.frustumCulled = false;
  scene.add(shadeBatch);
  let numShadows = 0;
  function contact(x, y, w, h, round = false) {
    if (numShadows >= maxShades) return;
    const i = numShadows++;
    const hw = w * 0.5,
      hh = h / (2 * C),
      cy = -y / C;
    const p12 = i * 12,
      s8 = i * 8;
    shadePos[p12] = x - hw;     shadePos[p12 + 1] = cy + hh; shadePos[p12 + 2] = 0.08;
    shadePos[p12 + 3] = x + hw; shadePos[p12 + 4] = cy + hh; shadePos[p12 + 5] = 0.08;
    shadePos[p12 + 6] = x - hw; shadePos[p12 + 7] = cy - hh; shadePos[p12 + 8] = 0.08;
    shadePos[p12 + 9] = x + hw; shadePos[p12 + 10] = cy - hh; shadePos[p12 + 11] = 0.08;
    const curve = round ? 1 : 0.25,
      strength = round ? 0.39 : 0.46;
    shadeStyle[s8] = curve;     shadeStyle[s8 + 1] = strength;
    shadeStyle[s8 + 2] = curve; shadeStyle[s8 + 3] = strength;
    shadeStyle[s8 + 4] = curve; shadeStyle[s8 + 5] = strength;
    shadeStyle[s8 + 6] = curve; shadeStyle[s8 + 7] = strength;
  }
  const frozenCanvas = document.createElement('canvas');
  const frozenCtx = frozenCanvas.getContext('2d');
  let frozenKey = '';
  function render(angle, focus, sample) {
    if (gl.isContextLost()) return false;
    const factor = Math.min(2, dpi);
    const sw = Math.round(360 * factor),
      sh = Math.round(640 * factor);
    if (surface.width !== sw || surface.height !== sh) {
      renderer.setSize(sw, sh, false);
      frozenKey = '';
    }
    const isStaticModal =
      ['pause', 'confirm', 'restock', 'out', 'failed'].includes(screenId) ||
      (screenId === 'countdown' && intro());
    if (isStaticModal) {
      const key =
        sim.level +
        '|' +
        sim.t +
        '|' +
        screenId +
        '|' +
        angle +
        '|' +
        (focus?.i ?? -1) +
        '|' +
        (sample?.i ?? -1) +
        '|' +
        visibleStock() +
        '|' +
        sw;
      if (key === frozenKey) {
        ctx.drawImage(frozenCanvas, 0, 0, 360, 640);
        for (const x of [0, 328]) ctx.drawImage(art.turrets, 3 * x, 0, 96, 360, x, 528, 32, 120);
        return true;
      }
      frozenKey = key;
    } else frozenKey = '';
    for (const p of pools.values()) p.used = 0;
    numShadows = 0;
    animateGate();
    const tick = sim.t + (['drain', 'celebration'].includes(screenId) ? elapsed * 0.12 : 0);
    animateMoat(tick);
    for (const c of sim.cells) {
      if (!c.hp) continue;
      const s = entryScale(c);
      if (s <= 0) continue;
      const d = sim.t - c.hit,
        b = reduced ? 0 : sin(pi * clamp(d / 9));
      const k =
        c.kind === 'C'
          ? 'chest' + (c.empty ? 0 : c.hp)
          : c.kind === 'B'
            ? 'bell'
            : c.kind === 'V' && c.hp > 5
              ? 'vine' + (c.hp - 5)
              : face(c);
      const o = take(
        k,
        d < 8 ? (8 - d) * (c.kind === 'C' ? 0.018 : 0.072) : c === focus || c === sample ? 0.19 : 0,
      );
      const x = px(c.x),
        y = py(c.y);
      o.position.set(x, -(y + (c.kind === 'C' ? 8 : 6.8) * s + 2 * b) / C, 0);
      o.scale.set(s * (1 + 0.048 * b), s * 0.927 * (1 - 0.12 * b), s * (1 + 0.24 * b));
      if (k === 'bell') o.children.at(-1).rotation.z = reduced ? 0 : 0.19 * sin(sim.t * 0.063 + c.r);
      if (c.kind === 'C' && (c.hp === 5 || sim.t - c.openedAt < 27)) {
        const u = c.hp === 5 ? 0 : clamp((sim.t - c.openedAt) / 27);
        const lid = take('lid');
        lid.scale.setScalar(s * (1 - u * u));
        lid.scale.y *= 0.927;
        lid.position.copy(o.position);
        lid.position.z = 13 * s + 57 * ease(u);
        lid.position.x += 11 * u;
        lid.rotation.set(u * 1.25, u * 0.52, u * 0.23);
      }
      if (k === 'eye') {
        const blink = reduced ? 0 : Math.max(b, sin(pi * clamp((sim.t % 443) / 19)));
        o.children.at(-1).scale.y = 1 - 0.91 * blink;
      }
      if (k === 'brassBank') {
        o.rotation.z = (-(Number(c.kind) - 1) * pi) / 2;
        if (Number(c.kind) % 2 === 0) o.scale.x /= C;
        else o.scale.y /= C;
      } else contact(x + 1.8, y + 6, 45 * c.size * s, 49 * c.size * s);
    }
    sim.board.bars.forEach((bar, i) => {
      const d = sim.t - sim.barHits[i],
        v = sim.barAt(sim.t, bar);
      const x = px(bar.vertical ? bar.fixed : v),
        y = py(bar.vertical ? v : bar.fixed);
      const s = screenId === 'countdown' && !review ? spring(elapsed / 330) : 1;
      const o = take('bar', d < 7 ? 0.24 : 0);
      o.position.set(x, -(y + 6 * s) / C, 0);
      o.rotation.z =
        (bar.vertical ? pi / 2 : 0) + (reduced ? 0 : 0.12 * sin(d * 0.36) * (1 - clamp(d / 48)) ** 2);
      o.scale.set(s * (bar.vertical ? 1 / C : 1), s * (bar.vertical ? C : 1), s);
      contact(x + 2, y + 6, (bar.vertical ? 32 : 116) * s, (bar.vertical ? 116 : 32) * s);
    });
    const d = sim.t - sim.last;
    const recoil = reduced ? 0 : sin(pi * clamp(d / 19)) + (d < 49 ? 0.28 * sin((pi * (d % 9.6)) / 9.6) : 0);
    cannon.pivot.rotation.z = -Math.atan2(sin(angle * rad) * C * 33, (cos(angle * rad) * 454) / rules.origin);
    cannon.barrel.position.y = -19 - recoil * 5;
    cannon.barrel.rotation.x = 0.01 + 0.07 * recoil;
    cannon.barrel.scale.y = 1 - 0.067 * recoil;
    pile.scale.setScalar(1 + 0.095 * sin(pi * clamp((sim.t - warningAt) / 43)));
    const stock = visibleStock();
    ammo.forEach((o, i) => {
      o.visible = stock >= i + 1;
      o.position.z = o.userData.rest + (reduced ? 0 : 1.65 * sin(pi * clamp((d - i * 0.8) / 18)));
    });
    const fade = screenId === 'celebration' ? 1 - clamp(elapsed / 625) : 1;
    if (fade)
      for (const b of screenId === 'celebration' ? sim.afterglow : sim.balls) {
        const { x, y, travel } = ballPos(b);
        if (travel < 19) continue;
        const o = take('ball');
        const scale = fade * clamp((travel - 19) / 9);
        const hit = reduced ? 0 : 1 - clamp((sim.t - (b.contact ?? -10)) / 5);
        o.scale.set(scale, scale * (1 - 0.2 * hit), scale);
        const roll = b.age * 0.19;
        o.rotation.set(0.52 + roll * b.vy, roll * b.vx, b.age * 0.046);
        o.position.set(x, -(y + S * 63) / C, 63);
        contact(x + 1, y + 4, 21 * scale, 19 * scale, true);
      }
    for (const event of fx) {
      if (event.type !== 'drip') continue;
      const age = tick - event.t;
      const u = clamp(age / 57);
      if (u >= 1) continue;
      const o = take('ball');
      o.scale.setScalar(0.94 - 0.19 * u);
      const z = 12 - 19 * ease(u * 1.65) - 16 * u * u;
      o.position.set(px(event.d.x), -(py(event.d.y) + S * z + 15 * ease(u * 1.45)) / C, z);
      o.rotation.set(u * 4, 0.2 + u * 1.3, 0.5);
    }
    for (const p of pools.values())
      for (let i = p.used; i < p.models.length; i++) p.models[i].visible = false;
    shadeGeo.setDrawRange(0, numShadows * 6);
    if (numShadows) {
      shadePosAttr.needsUpdate = true;
      shadeStyleAttr.needsUpdate = true;
    }
    renderer.render(scene, camera);
    if (isStaticModal) {
      if (frozenCanvas.width !== sw || frozenCanvas.height !== sh) {
        frozenCanvas.width = sw;
        frozenCanvas.height = sh;
      }
      frozenCtx.clearRect(0, 0, sw, sh);
      frozenCtx.drawImage(surface, 0, 0);
    }
    ctx.drawImage(surface, 0, 0, 360, 640);
    for (const x of [0, 328]) ctx.drawImage(art.turrets, 3 * x, 0, 96, 360, x, 528, 32, 120);
    return true;
  }
  return { render, available: () => !gl.isContextLost() };
}
