// One dynamic mesh for all the comet tails and four-point glints. Depth
// test against the wrapped boxes, sleigh and toy without writing depth.
const starlight = (() => {
  const capacity = 550 * 16 * 6
  const geometry = new T.BufferGeometry()
  function attribute(name, size) {
    const attr = new T.BufferAttribute(new Float32Array(capacity * size), size)
    attr.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, attr)
    return attr
  }
  const xyz = attribute('position', 3)
  const uv = attribute('uv', 2)
  const tint = attribute('light', 4)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.NormalBlending,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 light;
      varying vec4 glow;
      varying vec2 coord;
      void main() {
        glow=light;
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 glow;
      varying vec2 coord;
      void main() {
        vec2 p=abs(coord);
        float halo,core;
        if(glow.a < 0.) {
          float crossRay = sqrt(p.x)+sqrt(p.y);
          core = 1.-smoothstep(.72,1.07,crossRay);
          halo = .46*pow(max(0.,1.-length(p)),3.);
        } else {
          halo = .72*pow(max(0.,1.-p.x),1.65);
          core = .96*(1.-smoothstep(.03,.32,p.x));
        }
        vec3 lightColor=mix(glow.rgb,vec3(1.,.98,.79),core);
        gl_FragColor=vec4(lightColor,min(1.,abs(glow.a)*(halo+core)));
      }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let count = 0
  const gold = [1, 0.57, 0.12],
    ice = [0.21, 0.71, 1]
  function point(x, y, z, u, v, color, alpha) {
    xyz.setXYZ(count, x, -y, z)
    uv.setXY(count, u, v)
    tint.setXYZW(count++, ...color, alpha)
  }
  function star(x, y, z, size, alpha, color) {
    if (size < 0.4 || alpha < 0.01 || count + 6 > capacity) return
    const w = size * 0.82
    point(x - w, y - size, z, -1, -1, color, -alpha)
    point(x + w, y - size, z, 1, -1, color, -alpha)
    point(x - w, y + size, z, -1, 1, color, -alpha)
    point(x - w, y + size, z, -1, 1, color, -alpha)
    point(x + w, y - size, z, 1, -1, color, -alpha)
    point(x + w, y + size, z, 1, 1, color, -alpha)
  }
  // Sample the actual return spline by distance. This also works on the
  // first frame after seeking, at 2x, or across a long render frame.
  const sample = { x: 0, y: 0 }
  const wakes = []
  function queue(f, path, g, x, y, z, scale, crowd, tuck, hero) {
    if (tuck < 0.55) wakes.push({ f, path: { ...path }, g, x, y, z, scale, crowd, tuck, hero })
  }
  function trail({ f, path, g, x, y, z, scale, crowd, tuck, hero }) {
    let near = 0
    for (const o of wakes) {
      if (o.f === f) continue
      near += Math.max(0, 1 - ((o.x - x) ** 2 + (o.y - y) ** 2) / 1225)
    }
    const density = smooth((near - 0.35) / 3.6) * (1 - hero)
    const age = f.t - f.pick
    const color = dyeColor(coat(f.v.c))
    const hue = color.b > color.r ? ice : gold
    const flash = Math.sin(PI * clamp(age / 0.36))
    if (flash > 0) {
      for (const side of [-1, 1]) {
        star(
          x + side * (7 + 6 * flash),
          y - 7 * flash + side * 3,
          z + 5,
          5 * flash,
          1 - 0.45 * crowd - 0.4 * density,
          hue,
        )
      }
    }
    if (g <= 0 || tuck >= 0.55 || count + 78 > capacity) return
    const fade = smooth((age - 0.23) / 0.32) * (1 - smooth(tuck / 0.55))
    const power = fade * (1 - 0.87 * density) * (1 - 0.36 * crowd) * (f.id % 3 ? 0.81 : 1) * (1 + 0.65 * hero)
    if (power < 0.01) return
    const length = (39 + 14 * f.a + 26 * hero) * (1 - 0.27 * crowd) * (1 - 0.5 * density)
    const offsetX = x - path.x,
      offsetY = y - path.y
    const radius = (6.7 + 1.8 * hero) * scale
    let px = x,
      py = y,
      nx = 0,
      ny = 0,
      d = 0,
      alpha = 0
    for (let i = 1; i <= 12; i++) {
      const u = Math.max(0, g - i * 0.021)
      path.at(u, sample)
      const k = (1 - i / 12) ** 2
      const tx = sample.x + k * offsetX,
        ty = sample.y + k * offsetY
      const dx = tx - px,
        dy = ty - py,
        len = Math.hypot(dx, dy)
      if (len < 0.01) continue
      d += len
      const tail = clamp(1 - d / length) * (1 - i / 12) ** 0.45
      const w = radius * (0.24 + 0.76 * tail)
      const ax = (-dy * w) / len,
        ay = (dx * w) / len
      if (!alpha) {
        nx = (-dy * radius) / len
        ny = (dx * radius) / len
        alpha = power
      }
      const next = u ? power * Math.sqrt(tail) : 0
      point(px + nx, py + ny, z, 1, 0, hue, alpha)
      point(px - nx, py - ny, z, -1, 0, hue, alpha)
      point(tx + ax, ty + ay, z, 1, 0, hue, next)
      point(tx + ax, ty + ay, z, 1, 0, hue, next)
      point(px - nx, py - ny, z, -1, 0, hue, alpha)
      point(tx - ax, ty - ay, z, -1, 0, hue, next)
      if (!next) break
      px = tx
      py = ty
      nx = ax
      ny = ay
      alpha = next
    }
    // Leave glints in the slipstream. Phase is tied to simulation time,
    // so pausing also suspends the light and its slow sideways drift.
    const stars = hero > 0.5 ? 5 : density > 0.55 ? 0 : crowd > 0.65 ? 1 : 2
    for (let j = 0; j < stars; j++) {
      const phase = (age * 1.52 + f.r + j / stars) % 1
      const pulse = Math.sin(PI * phase)
      const u = g - Math.min(0.22, (length * 0.19) / Math.max(1, d)) * phase
      if (u <= 0) continue
      path.at(u, sample)
      const drift = Math.sin(f.id * 2.4 + j * 4.5 + phase) * pulse
      star(
        sample.x + offsetX * (1 - phase) + drift * (8 + hero * 6),
        sample.y + offsetY * (1 - phase),
        z + 1,
        (j % 2 ? 3.3 : 5.6) * pulse * (1 + hero * 0.5),
        power * 1.5 * pulse,
        hue,
      )
    }
  }
  function commit() {
    for (const wake of wakes) trail(wake)
    wakes.length = 0
    geometry.setDrawRange(0, count)
    mesh.visible = !!count
    if (count) {
      for (const a of [xyz, uv, tint]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * a.itemSize)
        a.needsUpdate = true
      }
    }
    count = 0
  }
  return { queue, commit }
})()
