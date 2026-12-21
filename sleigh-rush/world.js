const scene = new T.Scene(),
  cam = new T.OrthographicCamera(0, 320, 0, -711, 0.1, 1500),
  gl = new T.WebGLRenderer({
    canvas: document.querySelector('canvas'),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
cam.position.z = 800
let H = 711,
  cy = 265,
  dock = 493,
  front = 552,
  fit = 1,
  view = 1,
  modelTime = 0,
  gloveMix = 0,
  shake = 0,
  ring = -1,
  finale = false,
  lining = 3,
  FX = [],
  coords = new Map(),
  projected = []
const mat = new T.ShaderMaterial({
  vertexShader: `varying vec3 n,co,p;
 void main(){
 mat3 m=mat3(instanceMatrix);n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
 co=instanceColor;p=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
  fragmentShader: `varying vec3 n,co,p;
 void main(){
 vec3 N=normalize(n);float diffuse=dot(N,normalize(vec3(-.44,.7,.85)));
 float rim=pow(max(0.,1.-abs(N.z)),3.);
 float shine=pow(max(0.,dot(N,normalize(vec3(-.32,.53,1.)))),22.);
 vec3 c=co*(.71+.43*diffuse+vec3(.035,.012,.012))*vec3(1.,.99,1.);
 c+=shine*.16+rim*vec3(.06,.05,.06);
 gl_FragColor=vec4(c,1.);
 }`,
  side: T.DoubleSide,
})
const batches = [],
  scratch = new T.Object3D(),
  colorMemo = {},
  matrix = new T.Matrix4()
function dyeColor(color) {
  return typeof color === 'string' ? (colorMemo[color] ??= new T.Color(color).convertLinearToSRGB()) : color
}
function pool(geo, n, material = mat) {
  const mesh = new T.InstancedMesh(geo, material, n)
  mesh.setColorAt(0, new T.Color())
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  batches.push(mesh)
  return (color, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, parent = null, tint = 1) => {
    if (mesh.count >= n) return
    scratch.position.set(x, y, z)
    scratch.scale.set(sx, sy, sz)
    if (rx?.isQuaternion) scratch.quaternion.copy(rx)
    else scratch.rotation.set(rx, ry, rz)
    scratch.updateMatrix()
    matrix.copy(scratch.matrix)
    if (parent) matrix.premultiply(parent)
    const col = dyeColor(color)
    mesh.setMatrixAt(mesh.count, matrix)
    mesh.setColorAt(mesh.count++, tint === 1 ? col : col.clone().multiplyScalar(tint))
  }
}
const cubeMat = mat.clone()
cubeMat.fragmentShader = mat.fragmentShader.replace(
  'gl_FragColor=',
  `vec3 q=abs(p);
  float bevel=max(min(q.x,q.y),max(min(q.y,q.z),min(q.x,q.z)));
  float edge=smoothstep(.32,.50,bevel);
  float corner=clamp(.42+.58*dot(p,vec3(-1.,1.3,.7)),.08,1.);
  float gloss=pow(max(0.,dot(N,normalize(vec3(-.22,.52,.86)))),24.);
  c=co*(.905+.185*diffuse+.055*corner-edge*.26);
  c*=1.-.063*smoothstep(.23,.69,co.b-co.r);
  c+=vec3(.035,.037,.05)*max(0.,N.y)+.045*shine;
  c+=gloss*(.04+.38*edge*corner)+edge*.2*max(0.,N.y-N.x)*corner;
  gl_FragColor=`,
)
const facets = Array.from({ length: 24 }, (_, i) =>
  euler([[0, 90, 180, 270, 0, 0][i % 6], 0, [0, 0, 0, 0, 90, -90][i % 6]]).multiply(
    euler([0, 90 * Math.floor(i / 6), 0]),
  ),
)
const voxel = pool(new RoundedBoxGeometry(1, 1, 1, 2, 0.112), 3000, cubeMat),
  orb = pool(new T.SphereGeometry(1, 9, 7), 6600),
  parcel = pool(new RoundedBoxGeometry(1, 1, 1, 1, 0.085), 1650),
  rod = pool(new T.CylinderGeometry(1, 1, 1, 10), 480),
  mote = pool(new T.OctahedronGeometry(), 900)
function frame(x, y, z, s, rx, ry, rz, sy = s) {
  return new T.Matrix4().compose(
    new V(x, -y, z),
    new Q().setFromEuler(new T.Euler(rx, ry, rz, 'ZXY')),
    new V(s, sy, s),
  )
}
// The ribbon winds between two rolled flanges. An expanded back face follows
// the same profile, so the tap highlight fits both ends of the reel.
function lathe(points, segments = 40) {
  return new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    segments,
  )
}
const reelProfile = [
  [0, -0.84],
  [0.86, -0.84],
  [0.94, -0.82],
  [0.98, -0.76],
  [0.98, -0.69],
  [0.95, -0.65],
  [0.88, -0.63],
  [0.87, -0.59],
  [0.89, -0.54],
  ...Array.from({ length: 4 }, (_, i) => [
    [0.886, i * 0.27 - 0.46],
    [0.883, i * 0.27 - 0.31],
    [0.875, i * 0.27 - 0.278],
  ]).flat(),
  [0.87, 0.59],
  [0.88, 0.63],
  [0.95, 0.65],
  [0.98, 0.69],
  [0.98, 0.76],
  [0.94, 0.82],
  [0.86, 0.84],
  [0.34, 0.84],
  [0.3, 0.81],
  [0.29, 0.74],
  [0.29, 0.56],
  [0, 0.56],
]
const grooveMat = mat.clone()
grooveMat.fragmentShader = mat.fragmentShader.replace(
  'gl_FragColor=',
  `
 if(abs(p.y)<.56 && length(p.xz)>.8){
   float fold=fract(p.y*3.704+.18*p.x);
   c*=.92+.1*smoothstep(0.,.55,fold);
   c+=.10*pow(max(0.,dot(N,normalize(vec3(-.48,.03,.86)))),14.);
 }
 gl_FragColor=`,
)
const reelGeo = lathe(reelProfile),
  reel = pool(reelGeo, 48, grooveMat),
  edge = pool(reelGeo, 32, new T.MeshBasicMaterial({ side: T.BackSide })),
  trim = pool(new T.TorusGeometry(1, 0.045, 6, 36), 270),
  disk = pool(new T.CircleGeometry(1, 36), 96),
  brass = '#ffb632',
  cream = '#fff3d9',
  coat = (c) => PALETTE[c].voxels[0]._BaseColor
function spool(x, y, z, s, c, select, shade = 1) {
  const j = frame(x, y, z, s, 0.235, 0, 0),
    dye = c ? PALETTE[c].basket._BaseColor : '#8189ad'
  if (select) edge('#fff', 0, 0, -0.01, 1.064, 1.078, 1.06, 0, 0, 0, j)
  reel(dye, 0, 0, 0, 1, 1, 1, 0, 0, 0, j, shade)
  for (let side of [-1, 1]) {
    trim(dye, 0, 0.55 * side, 0, 0.87, 0.87, 0.87, PI / 2, 0, 0, j, shade * 1.18)
    trim(brass, 0, 0.707 * side, 0, 0.966, 0.966, 0.966, PI / 2, 0, 0, j, shade)
  }
  trim('#ffd779', 0, 0.837, 0, 0.42, 0.42, 0.42, PI / 2, 0, 0, j, shade)
  disk('#30172a', 0, 0.76, 0, 0.306, 0.306, 1, -PI / 2, 0, 0, j, shade)
}
function tubing(points, r, n = 24) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), n, r, 8)
}
const plush = pool(new T.SphereGeometry(1, 36, 22), 24),
  runner = pool(
    tubing(
      [
        [-42, 4, 0],
        [-45, 6, 0],
        [-47, 3, 0],
        [-43, 0, 0],
        [0, 0, 0],
        [41, 0, 0],
        [47, 5, 0],
        [44, 9, 0],
        [41, 6, 0],
      ],
      1.55,
      64,
    ),
    2,
  ),
  rail = pool(
    tubing(
      [
        [-43, 9, 0],
        [-41, 12, 0],
        [-37, 8, 0],
        [-27, 0, 0],
        [0, -1, 0],
        [26, 0, 0],
        [38, 8, 0],
        [41, 12, 0],
        [44, 10, 0],
      ],
      1.95,
      54,
    ),
    2,
  ),
  sack = pool(
    lathe(
      [
        [0, -19],
        [12, -18.6],
        [18, -17.6],
        [21, -15.8],
        [22.5, -13],
        [22, -10],
        [20, -7],
        [16, -4],
        [15, -2],
        [18, 0],
        [17, 0.4],
        [14, -1],
        [13, -5],
        [0, -9],
      ],
      56,
    ),
    1,
  ),
  fur = pool(new T.TorusGeometry(1, 0.132, 12, 54), 4)
// The open bag is in front of the sleigh. The inner lining rests below
// the near cuff, leaving room in depth for a full parcel to fall inside.
function sleigh() {
  let impact = 1 - clamp(ring / 0.26)
  const bounce = Math.sin(impact * PI * 2.35) * Math.pow(1 - impact, 1.35) * (finale ? 2.6 : 1.6)
  plush('#b01522', 160, -45, 174, 42, 11, 13)
  for (let i of [-1, 1]) {
    plush('#ffab21', 160 + 32 * i, -48, 188, 2.1, 2.1, 1.8)
    plush('#ffe493', 160 + 32 * i - 0.5, -47.3, 189.5, 0.8, 0.8, 0.6)
  }
  rail(brass, 160, -43, 188)
  runner('#ffbc34', 160, -58, 180)
  for (let i of [-1, 1]) rod('#e38820', 160 + i * 30, -53, 179, 1.8, 10, 1.8, 0, 0, i * 0.36)
  let j = frame(
    160,
    43 + 2.3 * bounce,
    216,
    1.08 + 0.085 * bounce,
    0.43 + 0.07 * bounce,
    0,
    0,
    1.03 - 0.11 * bounce,
  )
  sack('#a41427', 0, 0, 0, 1, 1, 1, 0, 0, 0, j)
  disk('#231427', 0, -5.1, 0, 13.5, 13.5, 1, -PI / 2, 0, 0, j)
  fur(cream, 0, 0, 0, 17.8, 17.8, 21, PI / 2, 0, 0, j)
  trim(brass, 0, -4.6, 0, 17.6, 17.6, 27, PI / 2, 0, 0, j)
  // The glow travels out from the recess as the matching parcel lands.
  trim(coat(lining), 0, -1.9, 0, 14.6, 14.6, 32, PI / 2, 0, 0, j, 0.37 + (1 - impact) * 1.48)
  if (impact < 1) {
    const r = 8 + impact * 8
    trim('#ffdc68', 0, -3 + impact * 3, 0, r, r, 28 * (1 - impact), PI / 2, 0, 0, j, 1.35)
  }
  for (let i of [-1, 1]) {
    plush(brass, i * 3.4, -5, 18, 4.1, 1.55, 1.6, 0.1, 0, 0.42 * i, j)
    plush('#ffcb47', i * 2, -9, 21, 1, 3.5, 1, 0.44, 0, i * 0.23, j)
  }
  plush('#ffcd52', 0, -7, 19, 2, 2, 2, 0, 0, 0, j)
}
function dockX(i, n, spread = 1) {
  const index = n === 6 ? i - 2 - 0.5 * spread : i - (n - 1) / 2
  return 160 + index * 50.6 * (1 - 0.14 * gloveMix)
}
function seat(b, i) {
  return dockX(i, b.num, smooth((b.time - b.expand) / 0.16))
}
function spot(b, o) {
  let x = 160 + (o.originX ?? b.column(o.x)) * (54.5 - 8.5 * gloveMix),
    y = front + (o.slot < 0 ? o.row : o.from) * (50 - 7 * gloveMix),
    s = 21.3 - 2.8 * gloveMix
  if (o.slot >= 0) {
    let t = clamp((b.time - o.start) / (o.ready - o.start)),
      u = smooth(t),
      extra = o.slot >= 6
    x = mix(x, extra ? dockX(o.slot - 6, 6) : seat(b, o.slot), u)
    y =
      mix(y, dock - (extra ? 39 : 0), u) -
      Math.sin(t * PI) * 17 +
      2.6 * Math.sin(clamp((b.time - o.ready) / 0.15) * PI)
    s *= 1 + 0.1 * Math.sin(t * PI) - (extra ? 0.22 : 0) * u
    if (o.slide && !extra) {
      const h = clamp((b.time - o.slide.time) / 0.24)
      x = mix(seat(b, o.slide.from), x, smooth(h))
      y -= 4 * Math.sin(h * PI)
    }
    if (extra && o.rescue) {
      const lift = clamp((b.time - o.rescue.time) / 0.34)
      x = mix(seat(b, o.rescue.from), x, smooth(lift))
      y = mix(dock, y, smooth(lift)) - 12 * Math.sin(lift * PI)
      s += 0.22 * (1 - lift) * 21.3
    }
    if (o.death != null) {
      let a = clamp((b.time - o.death) / 0.39)
      s *= 1 + 0.18 * Math.sin(a * PI * 2) - smooth((a - 0.38) / 0.62)
      y -= 10 * Math.sin(PI * a)
    }
  } else {
    if (o.shift != null) y += (o.was - o.row) * 50 * (1 - smooth((b.time - o.shift - 0.08) / 0.2))
    if (o.reject != null) y -= 8 * Math.sin(clamp((b.time - o.reject) / 0.28) * PI)
    if (o.flip != null) {
      let h = clamp((b.time - o.flip) / 0.35)
      s *= 1 - 0.24 * Math.sin(h * PI * 2)
      y -= 6 * Math.sin(h * PI)
    }
  }
  if (o.lastLaunch != null && o.count > 0)
    s *= 1 + 0.035 * Math.sin(PI * clamp((b.time - o.lastLaunch) / 0.11))
  return { x, y, s }
}
function spray(x, y, c, k = 9, z = 246) {
  for (let j = 0; j < k; j++) {
    let t = (PI * 2 * j) / k,
      v = 25 + 60 * Math.random()
    FX.push({
      x,
      y,
      z,
      c,
      vx: v * Math.cos(t),
      vy: v * Math.sin(t) + 15,
      age: 0,
      life: 0.22 + Math.random() * 0.25,
    })
  }
}
function renderQueue(b) {
  coords.clear()
  for (let o of [...b.queue, ...b.docks, ...b.pop]) {
    let p = spot(b, o)
    if (p.y > H + 20 || (gloveMix > 0.6 && o.row >= 5 && o.slot < 0)) continue
    let { x, y, s } = p,
      d = o.slot >= 0,
      lit = !d && !!b.group(o, gloveMix > 0.5).length
    coords.set(o, p)
    if (s > 0) {
      disk('#182a46', x + 2, -y - 6, 191, s * 1.07, s * 0.95, 1)
      disk('#0f1f38', x + 1, -y - 7, 192, s * 0.96, s * 0.85, 1)
    }
    if (o.pair)
      for (let [k, a] of coords)
        if (k.pair === o.pair && k.links.includes(o.member) && k.slot < 0 === o.slot < 0) {
          let dx = x - a.x,
            dy = y - a.y
          rod('#f89534', x - dx / 2, -y + dy / 2, 259, 3.5, Math.hypot(dx, dy), 3.5, 0, 0, Math.atan2(dx, dy))
        }
    const concealed = o.hidden || (o.flip != null && b.time - o.flip < 0.1)
    spool(
      x,
      y,
      d ? (o.glove && b.time < o.ready ? 286 : 233) : 214,
      s,
      concealed ? 0 : o.ice ? 11 : o.c,
      lit,
      d || lit ? 1.12 : 0.92,
    )
    if (o.flip != null && b.time - o.flip >= 0.1 && b.time - o.flip < 0.35) {
      let u = (b.time - o.flip - 0.1) * 4
      disk(
        '#b4cfeb',
        x + s * u * 0.58,
        -y + s * u * 2.2,
        264,
        s * (1 - u),
        s * 0.6 * (1 - u),
        1,
        0,
        0,
        u * 2.5,
      )
    }
  }
}
// Each half of the bow curls from the shaded inner fold over a rounded
// satin lip and back behind the knot. UVs follow the weave around the roll.
function silkGrid(rows, cols, point) {
  const pos = [],
    uv = [],
    indices = []
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const u = r / rows,
        v = c / cols
      pos.push(...point(u, v, r, c))
      uv.push(u, v)
      if (r && c) {
        const i = r * (cols + 1) + c,
          a = i - cols - 1
        indices.push(a - 1, a, i, a - 1, i, i - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const foldProfile = [
  [0.001, -1.65],
  [0.31, -1.14],
  [0.4, 0.74],
  [0.64, 1.27],
  [0.86, 1.12],
  [1, 0.28],
  [0.94, -1.43],
  [0.001, -1.65],
]
const loopGeo = silkGrid(16, foldProfile.length - 1, (u, v, r, c) => {
  const [radius, depth] = foldProfile[c]
  const angle = PI * 2 * u,
    dx = Math.cos(angle),
    dy = Math.sin(angle)
  const x = 5.05 + 5.08 * dx * radius
  return [x, 0.14 * x + 4.3 * dy * radius * (1 + 0.42 * dx * radius), depth + 0.65 * dy - 0.7 * dx]
})
const tailGeo = silkGrid(9, 4, (u, v) => {
  const side = 2 * v - 1
  const fork = 2.85 * (1 - Math.abs(side)) * u ** 6
  return [
    0.84 + 4.1 * u + side * (1.72 + 1.35 * u) - fork * 0.36,
    -10.23 * u + 1.1 * side + fork,
    1.12 * Math.sin(u * 6.6) + side * (1.08 * u - 0.63) - side * side * 0.44,
  ]
})
function satin(tail) {
  const m = mat.clone()
  const varyings = 'varying vec2 cloth; varying float glow;\n'
  // The warm light around the cuff catches both outer folds. This keeps
  // red bows legible over Santa's red sack during the reversal in depth.
  m.vertexShader =
    varyings +
    m.vertexShader.replace(
      'co=instanceColor;',
      `
    cloth=uv;
    glow=smoothstep(-93.,-56.,instanceMatrix[3].y);
    co=instanceColor;`,
    )
  m.fragmentShader =
    varyings +
    m.fragmentShader.replace(
      'gl_FragColor=',
      `
    float lit = clamp(.5 + .5 * diffuse, 0., 1.);
    float u = cloth.x, v = cloth.y;
    ${
      tail
        ? `
      float glint = pow(max(0.,1.-abs(u-.54)*4.),2.);
      c = co*(.80 + .42*(1.-lit) + .3*sin(9.*u-3.)) + .37*glint;
      c += .36*smoothstep(.67,.97,u);
      c *= .6 + .4*smoothstep(.0,.17,min(v,1.-v));
    `
        : `
      float fold = smoothstep(.19,.36,v);
      float glint = exp(-130.*(u-.23)*(u-.23))*smoothstep(.24,.38,v);
      float hem = smoothstep(.63,.79,v);
      c = co * mix(.44, .73 + lit*.68,fold) + glint*vec3(.58,.64,.68) + .15*shine;
      float lightDye = smoothstep(.56,.86,dot(co,vec3(.3,.6,.1)));
      c *= 1.-(.69+.12*lightDye)*hem;
      float piping = smoothstep(.48,.57,v)*(1.-smoothstep(.58,.70,v));
      c += vec3(.53,.53,.43)*piping*(.63+.37*lit);
      c *= 1.-.51*lightDye*(1.-fold);
      c += glow*vec3(.92,.7,.34)*smoothstep(.45,.66,v)*(1.-smoothstep(.7,.84,v));
      c += vec3(.11,.14,.19)*smoothstep(.35,.45,v)*(1.-smoothstep(.47,.58,v));
    `
    }
    gl_FragColor=`,
    )
  return m
}
const bowLoop = pool(loopGeo, 2200, satin(false)),
  ribbonEnd = pool(tailGeo, 1100, satin(true)),
  knot = pool(new RoundedBoxGeometry(1, 1, 1, 2, 0.34), 550),
  band = pool(new T.BoxGeometry(1, 1, 1), 2300)
// Wrap directly on the selected moving cell. The two passes cinch in
// sequence before detachment and stay anchored even during a swipe.
function tie(f, x, y, z, s, q, t) {
  const a = smooth(t / 0.68),
    b = smooth((t - 0.26) / 0.67)
  const at = new T.Matrix4().compose(new V(x, -y, z), q, new V(s, s, s))
  const cross = f.v.face >> 1
  for (let i = 0; i < 2; i++) {
    const scale = [1.012, 1.012, 1.012]
    const axis = (cross + 1 + i) % 3
    const grow = i ? b : a
    if (!grow) continue
    scale[axis] = 0.19 * grow
    scale[(cross + 2 - i) % 3] *= grow
    band(i ? '#ffd571' : '#fff1a2', 0, 0, 0, ...scale, 0, 0, 0, at, 1.11)
  }
}
function ribbon(f, x, y, z, scale, roll, tilt, turn) {
  const c = coat(f.v.c),
    phase = f.t * 18 + f.id * 2.4,
    wrap = smooth((f.t - f.out - 0.07) / (f.pick - f.out - 0.07)),
    j = frame(x, y, z, scale, tilt * 0.55, turn * 0.52, roll),
    flutter = 1 - wrap,
    cinch = Math.sin(PI * wrap),
    span = 1 - 0.31 * wrap + 0.13 * cinch
  for (let i of [-1, 1]) {
    // The loops lift together and the two cut ends stream behind, out of phase.
    const beat = Math.sin(phase + i * 0.26) * flutter
    const swing = 0.14 + 0.17 * beat + 0.12 * wrap
    bowLoop(c, 0, 0, 0, i * span, 1 - 0.25 * wrap + 0.08 * beat, 1, 0.26 * beat, 0, i * swing, j)
    const length = 1 - 0.55 * wrap + 0.43 * cinch
    if (length > 0.01)
      ribbonEnd(
        c,
        0,
        -0.3,
        -0.91,
        i * (1 - 0.37 * wrap),
        length,
        1,
        0.25 * Math.sin(phase - 1.2) * flutter - 0.53 * cinch,
        i * (0.29 * Math.sin(phase * 0.64) * flutter + 0.64 * cinch),
        i * (0.15 + 0.63 * wrap + 0.3 * cinch) + 0.21 * Math.sin(phase * 0.73 + i) * flutter,
        j,
      )
  }
  const knotSize = 1 - 0.23 * wrap + 0.12 * cinch
  knot('#ac5015', 0, -0.55, 1.18, 5.04 * knotSize, 5.57 * knotSize, 3, 0, 0, 0, j)
  knot('#ffc333', 0, 0.1, 1.7, 4.53 * knotSize, 5.23 * knotSize, 3, 0.22, 0, 0, j)
  orb('#fff6cd', -0.51, 1.48 * knotSize, 3.16, 1.16 * knotSize, 0.54, 0.32, 0, 0, 0.16, j)
}

// Once the bow locks, every part shares the box pivot, including the knot.
// Two crossed tapes run over the lid, down the sides and under the base.
function present(f, x, y, z, size, roll, pitch, yaw, tuck) {
  const dye = coat(f.v.c)
  const j = frame(x, y, z, size, pitch, yaw, roll)
  parcel(dye, 0, -1.45, 0, 12.4, 8.5, 10.4, 0, 0, 0, j, 0.91)
  parcel(dye, 0, 2.5, 0, 13.05, 1.27, 11.15, 0, 0, 0, j, 0.46)
  parcel(dye, 0, 4.07, 0, 13.6, 3.1, 11.6, 0, 0, 0, j, 1.21)
  band('#ffe594', 0, 0, 0, 2.46, 11.58, 10.63, 0, 0, 0, j)
  band('#ffca4b', 0, 0, 0, 12.62, 11.61, 2.36, 0, 0, 0, j)
  band('#fff1b4', 0, 4.17, 0, 2.58, 3.28, 11.82, 0, 0, 0, j)
  band('#ffda62', 0, 4.13, 0, 13.82, 3.27, 2.5, 0, 0, 0, j)
  const bow = frame(0, -6.28, 0, 0.65 * (1 - 0.33 * tuck), -0.18, 0.12, 0).premultiply(j)
  for (const i of [-1, 1]) {
    bowLoop('#ffb224', 0, 0, 0, i, 0.92, 1, 0.09, 0, i * 0.28, bow)
    bowLoop('#f99017', 0, 0, 0, i * 0.85, 0.81, 1, 0.06, PI / 2, i * 0.29, bow)
    ribbonEnd('#ffc43c', 0, 0, 0, i * 0.73, 0.72, 0.8, -1.41, 0, i * 0.07, bow)
  }
  knot('#ffdd60', 0, 0.55, 0.73, 4.8, 4.83, 4.2, 0, 0.18, 0, bow)
}

// A single lift and a curved glide into the opening. Vary the shoulder
// and the final approach by strand, without steering the parcel like a flier.
const returnPath = {
  set(f, ax, ay) {
    this.ax = ax
    this.ay = ay
    const lane = Math.sin(f.id * 2.39996)
    this.shoulder = 160 + f.side * (121 + f.r * 96 + lane * 36)
    this.busy = f.traffic
    this.bend = 160 + f.side * (28 + 21 * f.strand + 24 * f.a + 15 * lane)
    this.lift = Math.min(dock - 28, Math.max(ay + 8 + 43 * f.a, 245 + 36 * lane))
    this.approach = 158 + 34 * f.traffic + 24 * lane
  },
  at(g, point) {
    const y = bez(this.ay, this.lift, this.approach, 57, g)
    const x = bez(this.ax, this.shoulder, this.bend, 160, g)
    const limit = mix(149, mix(11, 7, this.busy), smooth((191 - y) / 122) * smooth(g / 0.25))
    point.x = 160 + clamp(x - 160, -limit, limit) * (0.22 + 0.78 * smooth((y - 57) / 26))
    point.y = y
  },
}
const exitProfile = [0]
for (let i = 1; i <= 128; i++) exitProfile.push(exitProfile[i - 1] + curve('exitspeed', (i - 0.5) / 128))
function progress(t) {
  let u = clamp(t) * 128,
    j = Math.min(127, Math.floor(u))
  return mix(exitProfile[j], exitProfile[j + 1], u - j) / exitProfile[128]
}
const bez = (a, b, c, d, t) =>
  a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3
function flight(f, b, s) {
  const { v, t, out, pick, r, a, side } = f,
    rot = f.rot || b.q,
    n = axes[v.face].clone().applyQuaternion(rot),
    p = v.p
      .clone()
      .applyQuaternion(rot)
      .multiplyScalar(f.zoom ? f.zoom * b.scale * fit : s)
  let X = 160 + p.x,
    Y = cy - p.y,
    Z = p.z,
    radial = b.scale * fit * 0.64
  let x = X + n.x * radial,
    y = Y - n.y * radial,
    z = Z + n.z * radial,
    sz = smooth(t / 0.115) * (1.07 + 0.18 * a),
    roll = 0,
    tilt = -0.3,
    turn = 0,
    tuck = 0,
    glide = 0
  if (t < out && f.retarget) {
    let g = clamp((t - f.retarget.at) / (out - f.retarget.at))
    const from = f.retarget.p.clone().applyQuaternion(rot).multiplyScalar(s)
    x = mix(160 + from.x, x, smooth(g)) + side * 18 * Math.sin(g * PI)
    y = mix(cy - from.y, y, smooth(g)) - 24 * Math.sin(g * PI)
    z = bez(from.z, 235, 235, z, g)
    roll = -side * 0.6 * Math.sin(g * PI)
  } else if (t < out) {
    const u = t / out,
      l = dockX(f.slot % 6, f.slot >= 6 ? 6 : f.origin, f.spread),
      w = clamp(l + (r - 0.4) * 322, 10, 310),
      h = dock - 26 - 22 * a,
      lead = 0.38 + 0.18 * a
    if (u < lead) {
      let g = u / lead
      x = bez(l, l + 7 * side, w, w, g)
      y = bez(dock - 8, h - 18, h + 8, h, g)
      z = 224 - g * 44
      roll = ((-0.61 * (w - l)) / 130) * Math.sin(g * PI)
    } else {
      let g = (u - lead) / (1 - lead),
        m = clamp(160 + side * (63 + 100 * r), 9, 311)
      x = bez(w, m, mix(m, x, 0.32), x, g)
      y = bez(h, h - (h - y) * 0.2, y + 72 * a, y, g)
      // Sweep low along the outer shoulder before turning onto a high cell.
      const shoulder = smooth((cy - y + 24) / 120) * Math.sin(PI * g)
      y += 39 * shoulder
      x += side * 24 * shoulder
      x += Math.sin(PI * g) * 18 * Math.sin(f.id * 2.4 + g * 4)
      z = mix(190, z, smooth((g - 0.77) / 0.23))
      roll = clamp((m - x) / 110, -0.57, 0.57) * Math.sin(g * PI)
    }
    turn = -roll * 0.9
    tilt = 0.45 * smooth(u)
  } else if (!f.hold) {
    const tension = clamp((t - out) / (pick - out))
    x += n.y * 5 * (1 - tension)
    y += n.x * 5 * (1 - tension)
    tie(f, X, Y, Z, s, rot, tension)
    tilt = 0.62 + 0.27 * Math.sin(PI * tension)
    turn = n.x * (1 - tension)
    roll = Math.sin(t * 28) * 0.17 * (1 - smooth(tension))
    y -= smooth(tension) * 3.8
    sz *= 1 + 0.08 * Math.sin(tension * PI)
  } else {
    let e = t - pick,
      u = clamp(e / f.back),
      g = progress((e - 0.23) / (f.back - 0.23))
    let sx = x,
      sy = y,
      sz0 = z,
      dist = 22 + 17 * r,
      ax = clamp(sx + n.x * dist + side * 20, 9, 311),
      ay = sy - n.y * dist + 4
    if (f.route) {
      const exit = f.route
        .at(-1)
        .clone()
        .applyQuaternion(rot)
        .multiplyScalar(f.zoom * b.scale * fit)
      ax = 160 + exit.x
      ay = cy - exit.y
    }
    returnPath.set(f, ax, ay)
    returnPath.at(g, returnPath)
    if (e < 0.23) {
      let v = 1 - (1 - e / 0.23) ** 2
      x = mix(sx, returnPath.x, v)
      y = mix(sy + 2, returnPath.y, v)
      z = mix(z, Math.max(175, z + 35), v)
      let dx = x - sx,
        dy = y - sy
      rod('#fffdea', x - dx / 2, -y + dy / 2, z, 0.65, Math.hypot(dx, dy), 0.65, 0, 0, Math.atan2(dx, dy))
    } else {
      x = returnPath.x
      y = returnPath.y
      z = mix(Math.max(175, sz0 + 35), 253, g)
    }
    // A little pop as the lid shuts, then one slow quarter turn in the
    // rising light. The lid stays on top all the way to the sack.
    const pop = Math.sin(PI * clamp(e / 0.31))
    sz *= 1 + 0.14 * pop
    roll = side * (0.17 * pop - 0.15 * Math.sin(2 * PI * g))
    turn = side * (0.32 + PI * 0.5 * smooth(g) + 0.14 * (r - 0.5))
    tilt = 0.26 + 0.13 * Math.sin(PI * g) + 0.09 * pop
    glide = g
    if (u === 1) {
      // In a full stream let the parcel pass behind the rim earlier,
      // keeping the original receipt time. Sparse folds use all 350 ms.
      const traffic = (0.35 - f.fold) / 0.16
      tuck = curve('hivesuck', (e - f.back) / f.fold)
      // Tip the entire gift beyond the near cuff and sink into the recess.
      const crest = Math.sin(tuck * PI)
      x = 160 + side * (2.1 + 3.1 * a + 2.5 * f.strand) * crest
      y = bez(57, 27, 31, 54, tuck)
      z = 253 - 36 * smooth((tuck - 0.33 + traffic * 0.08) / 0.61)
      sz *= 1 + 0.18 * crest - 0.75 * tuck * tuck
      tilt += tuck * 0.94
      turn += side * 0.34 * crest
      roll = side * 0.23 * crest
    }
  }
  // Hidden targets travel the empty-cell route in model space. A
  // withdrawing parcel only projects forward once its ray clears.
  const route = f.hold ? f.route : f.approach
  if (route && (f.hold ? t - pick < 0.23 : t < out && t > out - 0.28)) {
    const h = f.hold ? (t - pick) / 0.23 : (out - t) / 0.28
    const u = clamp(h * 1.32) * route.length,
      i = Math.floor(u)
    const point = i ? route[i - 1] : v.p.clone().addScaledVector(axes[v.face], 0.64)
    const local = point
      .clone()
      .lerp(route[i] || point, u - i)
      .applyQuaternion(rot)
      .multiplyScalar(f.hold ? f.zoom * b.scale * fit : s)
    const w = smooth((h - 0.76) / 0.24)
    x = mix(160 + local.x, x, w)
    y = mix(cy - local.y, y, w)
    z = mix(local.z, z, w)
  }
  // Stay large during the launch and cinch. Close ranks for crowded
  // returns and at the mouth, opening up again for the last deliveries.
  const crowd = smooth((b.flights.length - 48) / 128)
  const loaded = smooth((t - pick + 0.13) / 0.38)
  const gather = smooth((134 - y) / 76) * loaded
  sz *= (1 - 0.19 * crowd) * (1 - 0.08 * loaded) * (1 - gather * 0.12)
  // On fine grids the loops fold closer at contact so the neighboring
  // color and both wrapping passes stay visible under linked launches.
  const contact = smooth((t - out + 0.36) / 0.42) * (1 - loaded)
  sz *= 1 - 0.23 * smooth((19 - s) / 9) * contact
  const hero = f.hold && !b.grid.size ? smooth((8 - b.flights.length) / 7) : 0
  sz *= 1 + hero * (0.46 + 0.25 * gather) * (1 - tuck)
  if (f.hold) sz *= 1 - 0.08 * crowd - 0.1 * gather
  // Nearest-neighbour separation in the two free-flight bands only.
  const free = f.hold
    ? clamp((t - pick - 0.25) * 3) * smooth((y - 56) / 23)
    : smooth(t / 0.35) * smooth((out - t) / 0.54)
  if (free > 0) {
    // Steer around the preceding stream in screen space. A short response
    // time prevents snapping when two paths cross or change nearest neighbour.
    const spacing = (f.hold ? 21.5 : 21) - 4 * crowd
    const bin = (x, y) => Math.floor(x / 22) + 32 * Math.floor(y / 22)
    const k = bin(x, y),
      baseX = x,
      baseY = y
    for (let j of [k - 33, k - 32, k - 31, k - 1, k, k + 1, k + 31, k + 32, k + 33]) {
      let o = lanes.get(j)
      while (o) {
        const dx = x - o.x,
          dy = y - o.y,
          len = Math.hypot(dx, dy)
        if (len < spacing) {
          const push = (0.79 * (spacing - len)) / Math.max(1, len)
          x += dx * push
          y += dy * push
        }
        o = o.prev
      }
    }
    const recent = offsetsByFlight.get(f)
    const spring = recent ? 1 - Math.exp((f.hold ? -7 : -26) * (t - recent.t)) : 1
    const dx = mix(recent?.dx || 0, clamp(x - baseX, -18, 18), spring)
    const dy = mix(recent?.dy || 0, clamp(y - baseY, -16, 16), spring)
    offsetsByFlight.set(f, { t, dx, dy })
    x = baseX + free * dx
    y = baseY + free * dy
    const target = bin(x, y)
    lanes.set(target, { x, y, prev: lanes.get(target) })
  }
  // Draw a short sparkling flourish on a quiet outbound lane. The
  // actor returns to its original trajectory before contact.
  if (f.sketch && !f.retarget && !f.hold && out >= 2.02) {
    const phase = (t - 0.35) / 1.3
    if (phase > -0.26 && phase < 1.27) {
      const blend = smooth((phase + 0.26) / 0.26) * smooth((1.27 - phase) / 0.27)
      const cx = side < 0 ? 67.5 : 247.4
      const heart = (u) => {
        const theta = PI * 2 * clamp(u)
        return [
          cx + 17.6 * Math.sin(theta) ** 3,
          H * (side < 0 ? 0.468 : 0.524) -
            (13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta)),
        ]
      }
      const tip = heart(phase)
      x = mix(x, tip[0], blend)
      y = mix(y, tip[1], blend)
      for (let i = 0; i < 33 && i < phase * 33; i++) {
        const [tx, ty] = heart(i / 33)
        const size = (i % 4 ? 1.1 : 1.8) * blend * (1 - 0.44 * (phase - i / 33))
        mote(i % 3 ? '#ffd780' : '#fffde3', tx, -ty, 182, size, size * 1.28, size, 0, 0, phase * 6)
      }
    }
  }
  const pad = 10 * sz
  if (f.hold) {
    x = clamp(x, pad, 320 - pad)
    present(f, x, y, z, sz, roll, tilt, turn, tuck)
    starlight.queue(f, returnPath, glide, x, y, z - 14, sz, crowd, tuck, hero)
    return
  }
  const flutter = Math.sin(19 * t + f.id) * (1 - loaded)
  ribbon(f, clamp(x + flutter * 0.8, pad, 320 - pad), y + flutter * 0.68, z, sz, roll, tilt, turn)
}
const lanes = new Map(),
  offsetsByFlight = new WeakMap()
function drawBoard(b, intro, delta) {
  b.height = H
  lanes.clear()
  batches.forEach((o) => (o.count = 0))
  projected = []
  fit = Math.min(1, (H - 331) / 336)
  cy = (H - 180) * 0.5 - gloveMix * 13
  dock = H - 218 - 29 * gloveMix
  front = H - 159 - 50 * gloveMix
  let q = b.q.clone(),
    spin = smooth((intro - 1.4) / 1.13)
  if (intro < 2.54) q.premultiply(euler([360 * spin, 52 * Math.sin(PI * spin), 23 * Math.sin(2 * PI * spin)]))
  let s = b.scale * b.zoom * fit * (1 - 0.16 * gloveMix) * (1 - 0.05 * shake)
  let sumX = 0,
    visible = 0
  for (let v of b.all) {
    if (v.gone || (intro >= 1.56 && !offsets.some((k) => !b.grid.has(v.k + k)))) continue
    let p = v.p.clone().applyQuaternion(q).multiplyScalar(s),
      x = 160 + p.x,
      y = cy - p.y
    let h = clamp((intro - v.dropAt) / 0.3),
      size = s
    if (h < 1) {
      if (!h) continue
      y -= 180 * (1 - h) ** 2
      size *= smooth(h * 3)
    }
    let list = PALETTE[v.c].voxels,
      idx = (v.i * 7937) % 10,
      co = list[idx < 5 ? 0 : idx < 8 ? 1 : 2]._BaseColor
    // Right-angle rotations retain perfectly flush faces but move the
    // directional corner glint around each molded cube.
    v.facet ??= facets[(Math.imul(v.i + 1, 0x9e3779b1) >>> 16) % facets.length]
    let orientation = q.clone().multiply(v.facet)
    if (v.suck != null && b.time >= v.suck) {
      let u = clamp((b.time - v.suck) / 0.357)
      const theta = v.i + u * 3 * PI,
        radius = 1.2 * s * Math.sin(PI * u)
      x = mix(x, 150 + 20 * (v.i % 2), smooth(u)) + radius * Math.sin(theta)
      y = mix(y, 0.7 * H, smooth(u)) + radius * Math.cos(theta)
      p.z = mix(p.z, 247, smooth(u * 4))
      size *= 1 - smooth(u)
      orientation = q.clone().multiply(euler([u * 180, u * 270, 0]))
    }
    const bounce = Math.sin(clamp((intro - v.dropAt - 0.3) / 0.18) * PI)
    voxel(
      co,
      x,
      -y,
      p.z,
      size * 1.004,
      size * (1.004 - 0.14 * bounce),
      size * 1.004,
      orientation,
      0,
      0,
      null,
      1.045,
    )
    projected.push({ x, y, z: p.z, c: v.c, s })
    sumX += x
    visible++
  }
  const shadow = document.getElementById('shadow')
  shadow.style.transform =
    'translate(-50%,-50%) translate(' +
    sumX / (visible || 1) +
    'px,' +
    (dock - 46) +
    'px) scale(' +
    Math.sqrt(b.grid.size / b.all.length) * smooth(intro / 0.88) +
    ')'
  renderQueue(b)
  for (let f of b.flights) flight(f, b, s)
  starlight.commit()
  ring -= delta
  sleigh()
  FX = FX.filter((o) => (o.age += delta) < o.life)
  for (let o of FX)
    mote(
      o.c,
      o.x + o.vx * o.age,
      -o.y + o.vy * o.age - 132 * o.age ** 2,
      o.z,
      3 * (1 - o.age / o.life),
      2,
      1,
      0,
      0,
      o.age * 8,
    )
  for (let m of batches)
    if (m.count) {
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    }
  gl.render(scene, cam)
}
