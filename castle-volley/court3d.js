'use strict';
// World X is right, Y points toward the gate and Z is elevation. One world unit
// projects to one horizontal design point. The simulation never uses model bounds.
function createCourt3D() {
  const T = Engine,
    S = 0.56,
    C = Math.sqrt(1 - S * S),
    tau = 2 * Math.PI;
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 360, 0, -640, 1, 2400);
  camera.position.set(0, -1200 * S, 1200 * C);
  camera.rotation.x = Math.asin(S);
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
  const fragmentShader = `
    varying vec3 N,P;
    varying vec2 v;
    uniform vec3 enamel;
    uniform float polish, flash;
    void main(){
      vec3 n=normalize(N);
      float key=dot(n,normalize(vec3(-.46,.72,.87)));
      float sky=dot(n,vec3(0.,.56,.82849));
      float luminance=.54+.318*sky+.254*key;
      float front=clamp(.5+dot(n,vec3(0.,-.82849,.56)),0.,1.);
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
      vec3 base=enamel*(luminance+.041-.045*edge);
      // Gentle color drift on the glaze, with a darker return below each shoulder.
      base *= 1. - .115*max(0.,1.-P.z/11.);
      float shine=pow(max(dot(n,normalize(vec3(-.35,.43,.84))),0.),36.);
      float glint=pow(max(dot(n,normalize(vec3(.41,-.26,.88))),0.),60.);
      float rim=pow(1.-max(n.z,0.),3.);
      vec3 reflected=vec3(1.,.96,.84)*shine*.57+vec3(.92,.96,1.)*glint*.54;
      float streak=pow(max(0.,dot(n,normalize(vec3(.042,-.32,.95)))),80.);
      float band=pow(max(0.,dot(n,normalize(vec3(-.14,.03,.99)))),34.);
      vec3 col=base + polish*(reflected + .18*rim + .095*max(0.,-sky)+.34*streak);
      col+=polish*(vec3(.27,.24,.22)*band + vec3(.11,.13,.21)*glazeTop*pow(uv01.y,5.));
      col+=vec3(.084,.021,.008)*front*(1.-glazeTop)*smoothstep(9.,40.,P.z);
      if(P.y < -650.) {
        // Short-range occlusion around the trunnions and the stacked ammunition.
        float pad = 1.-smoothstep(15.,34.,abs(P.x-180.));
        col *= 1.-.29*pad*(1.-smoothstep(12.,22.,P.z));
        if(P.x<100. && P.z>32.) col *= .8+.2*smoothstep(37.,56.,P.z);
        col += vec3(.092,.068,.026)*(1.-glazeTop)*(1.-smoothstep(2.,6.,P.z));
        float bounce=max(0.,dot(n,normalize(vec3(.46,.27,-.86))));
        col+=vec3(.25,.10,.012)*bounce;
      }
      gl_FragColor=vec4(mix(col,vec3(1.),flash),1.);
    }`;
  function finish(color, gloss = 0.5) {
    return memo(
      materials,
      color + ':' + gloss,
      () =>
        new T.ShaderMaterial({
          uniforms: {
            enamel: { value: new T.Color(color).convertLinearToSRGB() },
            polish: { value: gloss },
            flash: { value: 0 },
          },
          vertexShader,
          fragmentShader,
        }),
    );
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
  function bevel(parent, m, x, y, z, w, d, h, r = 1, steps = 2) {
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
        48,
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
      return new T.ExtrudeGeometry(shape, { depth, bevelThickness: lip, bevelSize: lip, bevelSegments: 3 });
    });
    return part(parent, geo, m, x, y, z);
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
  const plane = new T.PlaneGeometry(1, 1);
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
    const wall = groupAt(scene, edge, -130 / C, 0);
    bevel(wall, finish(0xc79263, 0.15), 0, -207 / C, 3, 32, 410 / C, 6, 2);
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
      const bush = groupAt(scene, 180 + sign * (180 - x), -(y + 8) / C, 14);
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
  bevel(scene, finish(0x66322a, 0.04), 180, -121 / C, 38, 85, 3, 74, 1.4);
  function portcullis(side) {
    const door = groupAt(scene, 180 + side * 42, -126 / C, 0);
    const oak = [finish(0xf37b18, 0.25), finish(0xff8f1a, 0.3)];
    for (let i = 0; i < 4; i++) {
      const x = -side * (i + 0.5) * 10.45;
      bevel(door, oak[i % 2], x, 0, 40, 10.4, 4, 80, 1.25);
    }
    for (const h of [13, 54]) {
      bevel(door, honey, -side * 21, -3, h, 37, 4, 11, 1.55);
      bevel(door, gold, -side * 21, -4.8, h + 1.8, 36, 3, 9, 1.44);
      for (const x of [8, 34]) orb(door, sun, -side * x, -6, h + 2, 3);
    }
    orb(door, gold, -side * 7.5, -4.5, 35, 3.7);
    return door;
  }
  function standard(side) {
    const support = groupAt(scene, 180 + side * 95, -126 / C, 108);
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
    const flag = groupAt(support, 0, -3, 0);
    flag.rotation.x = Math.asin(S);
    // Folded swallowtail with a raised piping edge and sewn gold star.
    const cut = [[-13, 0], [13, 0], [13, -49], [0, -41], [-13, -49]];
    relief(flag, honey, 0, -1, -3, cut, 2, 0.65);
    relief(flag, gold, 0, 0, -1, cut, 1.5, 0.48);
    const cloth = relief(flag, finish(0x114ac9, 0.24), 0, 0, 0.6, cut, 0.85, 0.38);
    cloth.scale.set(.86,.93,1);
    relief(flag, finish(0x0b3297, .16), 0, -22, 1.5, star, .6, .6);
    relief(flag, sun, 0, -21, 2.1, star, .9, .35);
    return flag;
  }
  const doors = [-1, 1].map(portcullis),
    standards = [-1, 1].map(standard);
  function animateGate() {
    const open = screenId === 'celebration' ? ease((elapsed - 180) / 670) : 0;
    for (const [i, door] of doors.entries()) {
      door.rotation.z = (i ? -1 : 1) * open * 1.45;
      const wave = reduced ? 0 : sin(0.022 * sim.t + i * 0.79);
      standards[i].rotation.z = .031 * wave;
      standards[i].rotation.x = Math.asin(S) - .055 * wave;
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
  function tile(k) {
    const o = new T.Group(),
      [a, b, c] = tones[k];
    const rim = finish(a, 0.62),
      inset = finish(b, 0.36),
      deep = finish(c, 0.22);
    bevel(o, rim, 0, 0, 6, 32.92, 41.0, 12, 2.7, 3);
    bevel(o, deep, 0, -20.36, 5, 21.2, 1.05, 5.1, 0.52, 1);
    bevel(o, rim, 0, -20.82, 5, 19.5, 0.87, 3.75, 0.4, 1);
    bevel(o, deep, 0, 0, 11.7, 24.15, 29.3, 1.86, 0.93);
    bevel(o, inset, 0, 0, 12.44, 21.28, 25.58, 1.36, 0.67);
    if (['orange', 'redGem', 'blue', 'night'].includes(k)) {
      const seal = relief(o, deep, 0, 1.2, 13.05, crest, .8, .45);
      seal.scale.y = 1.15;
      bevel(o, deep, 0, -6.3, 13.42, 10.5, 1.65, .93, .42);
    }
    return o;
  }
  function special(k) {
    const bell = k === 'bell';
    const o = tile(bell ? 'plumBox' : 'aqua');
    if (bell) {
      const cloche = groupAt(o, 0, 0, 14);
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
    } else {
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
        const tendril = groupAt(o, sign * 10, 0, 14);
        bevel(tendril, finish(0x387909, 0.36), 0, 0, 0, 4, 33, 3, 1.45);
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
    }
    return o;
  }
  function chest(hp) {
    const o = new T.Group();
    const plum = finish(0x8231e8, 0.58),
      shade = finish(0x510e92, 0.3);
    if (hp === 'lid') {
      for (let i = -1; i <= 1; i++) bevel(o, plum, 0, i * 23, 1.8, 54.6, i ? 18 : 25, 5, 2.48);
      for (let i of [-1, 1]) bevel(o, gold, 20 * i, 0, 4, 4, 64, 2.3, 1.1);
      relief(o, honey, 0, -1.1, 4.4, star).scale.setScalar(1.45);
      relief(o, sun, 0, 0, 5.3, star).scale.setScalar(1.45);
      return o;
    }
    bevel(o, shade, 0, 0, 5, 65.4, 81, 10, 4);
    bevel(o, gold, 0, 0, 10, 65.6, 81, 7, 3.45);
    bevel(o, shade, 0, 0, 13, 57, 70, 3, 1.5);
    for (let i = 0; i < hp && hp < 5; i++) {
      const gem = tile(gemKinds[i]);
      gem.scale.set(0.68, 0.69, 0.6);
      add(o, gem, i % 2 ? 13 : -13, i < 2 ? 16 : -16, 14);
    }
    return o;
  }
  function eyeBumper() {
    const o = new T.Group();
    o.name = 'eyeBumper';
    const enamel = finish(0x352355, 0.48);
    bevel(o, enamel, 0, 0, 6, 32.8, 41, 12, 3);
    bevel(o, gold, 0, 0, 11, 29, 35, 4, 2);
    bevel(o, enamel, 0, 0, 13, 25, 31, 3, 1.5);
    const lens = add(o, new T.Group(), 0, -3, 14);
    orb(lens, sun, 0, 0, 0, 1).scale.set(11, 12, 3);
    orb(lens, enamel, 0, -1, 2, 1).scale.set(6, 7, 3);
    orb(lens, milk, -2, 1, 5, 2);
    return o;
  }
  function bank() {
    const o = new T.Group();
    const tri = [
      [-15, 15],
      [15, 15],
      [-15, -15],
    ];
    relief(o, honey, 0, 0, 1, tri, 8, 1);
    relief(o, sun, -1, 1, 9, tri, 2, 1).scale.set(0.92, 0.92, 1);
    return o;
  }
  function guard() {
    const o = new T.Group();
    bevel(o, honey, 0, 0, 4, 90, 21, 8, 4);
    bevel(o, gold, 0, 0, 7.5, 90, 21, 6, 3);
    bevel(o, merlot, 0, 0, 10.2, 83, 15, 5, 2.4);
    bevel(o, scarlet, 0, 0, 12.1, 81, 14, 4, 2);
    for (const side of [-1, 1])
      relief(o, sun, side * 35, 0, 14, [
        [-2, 3],
        [2, 0],
        [-2, -3],
      ]).rotation.z = side < 0 ? Math.PI : 0;
    return o;
  }
  function orb(parent, m, x, y, z, r) {
    const mesh = part(
      parent,
      memo(geometries, 'orb', () => new T.SphereGeometry(1, 28, 18)),
      m,
      x,
      y,
      z,
    );
    mesh.scale.setScalar(r);
    return mesh;
  }
  function shot() {
    const o = new T.Group();
    orb(o, finish(0xf31230, 0.79), 0, 0, 0, 8.5);
    // Equatorial gold piping and a pair of raised stars reveal the rotation.
    const band = memo(geometries, 'ball band', () => new T.TorusGeometry(8.34, 0.53, 8, 36));
    part(o, band, honey, 0, 0, 0);
    for (const side of [-1, 1]) {
      const seal = relief(o, sun, 0, 0, side * 7.79, star, 0.69, 0.33);
      seal.scale.set(0.61, 0.61, 1);
      if (side < 0) seal.rotation.y = Math.PI;
    }
    return o;
  }
  function gun() {
    const mount = groupAt(scene, 180, -612 / C, 0);
    spin(
      mount,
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
      mount,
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
      const ax = groupAt(mount, 0, 0, 15);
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
    shadow(mount, 0, 0, 11.1, 64, 64, 1, 0.38);
    const pivot = groupAt(mount, 0, 7 / C, 37.5);
    const barrel = groupAt(pivot);
    spin(barrel, merlot, 0, 0, 0, [
      [0, -30],
      [13, -30],
      [16, -28],
      [17, -25],
      [16, -21],
      [0, -21],
    ]);
    spin(barrel, scarlet, 0, 0, 0, [
      [0, -26],
      [15, -26],
      [19, -24],
      [23, -20],
      [26, -14],
      [27, -8],
      [27, -5],
      [0, -5],
    ]);
    spin(barrel, milk, 0, 0, 0, [
      [0, -6],
      [27, -6],
      [27.2, -3],
      [26.5, 4],
      [24.8, 12],
      [20, 27],
      [17, 31],
      [0, 31],
    ]);
    spin(barrel, scarlet, 0, 0, 0, [
      [0, 28],
      [19.5, 28],
      [17, 34],
      [16.2, 43],
      [0, 43],
    ]);
    spin(barrel, gold, 0, 0, 0, [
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
      barrel,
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
    spin(barrel, finish(0x651422, 0.04), 0, 0, 0, [
      [0, 44],
      [13, 44],
      [13, 48],
      [0, 48],
    ]);
    // Raised star crest on the pearl jacket. Tilt it onto the barrel taper.
    const badge = groupAt(barrel, 0, 10, 25.6);
    badge.rotation.x = -0.225;
    relief(badge, honey, 0, -1, 0, star, 1, 0.6).scale.set(1.22, 1.35, 1);
    relief(badge, sun, 0, 0, 1.1, star, 1.1, 0.6).scale.set(1.18, 1.31, 1);
    return { pivot, barrel };
  }
  const animateMoat = createMoat({ T, scene, C, part, bevel, spin, finish, orb, shadow });
  const cannon = gun();
  const pile = groupAt(scene, 67, -593 / C, 0);
  function reserve() {
    const oak = finish(0xad501d, 0.26),
      cedar = finish(0xe08235, 0.33),
      dark = finish(0x733011, 0.19);
    shadow(pile, 1, 0, 1.25, 76, 61, 0.44, 0.34);
    bevel(pile, dark, 0, 0, 18, 55, 40, 35, 1.8);
    for (let i = 0; i < 3; i++) bevel(pile, i === 2 ? cedar : oak, 0, -20, 6 + i * 12, 55, 4.2, 11.6, 1);
    for (const s of [-1, 1]) {
      bevel(pile, cedar, s * 26, 0, 19, 4, 44, 38, 1.4);
      bevel(pile, cedar, 0, s * 20, 36, 55, 4, 4, 0.86);
      for (const t of [-1, 1]) bevel(pile, oak, s * 25, t * 20, 20, 6.5, 7, 40, 1.4);
      for (const h of [6, 31]) orb(pile, gold, s * 25, -24, h, 1.64);
    }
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
      const ball = add(pile, shot(), x, y, z + 13);
      ball.rotation.set(0.56 + 0.022 * x, 0.033 * y, x);
      ball.scale.setScalar(1.02);
      ball.userData.rest = z + 13;
      rows.push(ball);
    }
    return rows;
  }
  const ammo = reserve();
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
  // Recycle the same meshes on reset and between levels. Even flashes share
  // materials. A focused tile never changes a neighbor's uniform.
  const pools = new Map(),
    flashMaterials = new Map();
  function take(k, flash = 0) {
    const pool = memo(pools, k, () => ({ models: [], used: 0 }));
    if (pool.models.length === pool.used) {
      const o = add(scene, model(k).clone());
      o.traverse((m) => {
        if (m.isMesh) m.userData.base = m.material;
      });
      pool.models.push(o);
    }
    const o = pool.models[pool.used++];
    o.visible = true;
    if (o.userData.flash !== flash) {
      o.userData.flash = flash;
      o.traverse((m) => {
        if (!m.isMesh) return;
        const base = m.userData.base;
        m.material = flash
          ? memo(flashMaterials, base.id + ':' + flash, () => {
              const mat = base.clone();
              mat.uniforms.flash.value = flash;
              return mat;
            })
          : base;
      });
    }
    return o;
  }
  const shades = [];
  const roundContact = shadow(new T.Group(), 0, 0, 0.1, 1, 1, 1, 0.39);
  let numShadows = 0;
  function contact(x, y, w, h, round = false) {
    const i = numShadows++;
    if (!shades[i]) {
      shades[i] = shadow(scene, 0, 0, 0.1, 1, 1);
      shades[i].userData.square = shades[i].material;
    }
    const o = shades[i];
    o.material = round ? roundContact.material : o.userData.square;
    o.scale.set(w, h / C, 1);
    o.visible = true;
    o.position.set(x, -y / C, 0.08);
  }
  function render(angle, focus, sample) {
    if (gl.isContextLost()) return false;
    const factor = Math.min(3, dpi);
    if (surface.width !== Math.round(360 * factor))
      renderer.setSize(Math.round(360 * factor), Math.round(640 * factor), false);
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
    ammo.forEach((o, i) => {
      o.visible = visibleStock() >= i + 1;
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
    for (let i = numShadows; i < shades.length; i++) shades[i].visible = false;
    renderer.render(scene, camera);
    ctx.drawImage(surface, 0, 0, 360, 640);
    for (const x of [0, 328]) ctx.drawImage(art.turrets, 3 * x, 0, 96, 360, x, 528, 32, 120);
    return true;
  }
  return { render, available: () => !gl.isContextLost() };
}
