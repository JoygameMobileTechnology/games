// Arena presentation coordinates. Never write visual separation back to simulation positions.
const staged = new Map(),
  muzzles = new Map(),
  launches = new WeakMap()
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
function approach(x, y, radius = 10) {
  // Route the painted approach clear of the guide, leaving the right path open.
  const foot = (y * height) / 800
  const left = clamp((205 + radius * 2.5 - foot) / 38, 0, 1)
  const start = 34 + (15 + radius) * left
  const end = 326
  return start + (end - start) * clamp((x - 34) / 292, 0, 1)
}
function stageFeet() {
  staged.clear()
  muzzles.clear()
  const actors = [r.wall, ...r.foes, ...r.party, ...r.allies]
  for (const a of actors) {
    let { x, y } = poses.get(a) || a
    if (y < 275) x = approach(x, y, a.radius || 18)
    staged.set(a.uid, { x, y })
  }
  // Keep back-line equipment readable. Preserve the order when archers
  // converge, then allow a crossing when they separate vertically.
  const line = r.party.filter((a) => a.range >= 200 && alive(a)).map((a) => staged.get(a.uid))
  line.sort((a, b) => a.x - b.x)
  for (let n = 0; n < 8; n++) {
    for (let j = 1; j < line.length; j++) {
      const l = line[j - 1],
        h = line[j]
      const room = 64 * clamp((62 - Math.abs(h.y - l.y)) / 32, 0, 1)
      const d = Math.max(0, (room - h.x + l.x) / 2)
      l.x = Math.max(32, l.x - d)
      h.x = Math.min(328, h.x + d)
    }
  }
  return actors.sort((a, b) => staged.get(a.uid).y - staged.get(b.uid).y)
}
// Register weapon tips in each generated pose, in local units of sprite width.
function socket(a, casting, s) {
  const pair = {
    1: [
      [0.4, -0.65],
      [0.54, -0.64],
    ],
    2: [
      [0.3, -0.57],
      [0.42, -0.56],
    ],
    10: [
      [0.31, -0.21],
      [0.44, -0.22],
    ],
    13: [
      [0.47, -0.57],
      [0.55, -0.45],
    ],
  }[a.id]
  if (!pair) return
  const [u, v] = pair[+casting]
  const pt = ctx.getTransform().transformPoint(new DOMPoint(u * s, v * s))
  muzzles.set(a.uid, { x: pt.x / 2, y: pt.y / 2 })
}
function missilePoint(z) {
  const target = staged.get(z.uid)
  let launch = launches.get(z)
  if (!launch) {
    const muzzle = muzzles.get(z.owner)
    const owner = r.party.find((a) => a.uid === z.owner)
    if (muzzle && owner && r.t - z.born <= 3)
      launch = { dx: muzzle.x - owner.x, dy: muzzle.y - owner.y + 12 }
    launches.set(z, launch || {})
  }
  const blend = clamp((r.t - z.born) / 16, 0, 1)
  return {
    x: z.x + (launch?.dx || 0) * (1 - blend) + (target ? approach(z.x, z.y) - z.x : 0) * blend,
    y: z.y - 12 + (launch?.dy || 0) * (1 - blend),
  }
}
// Cut the original Vixen drawing at the hips. The two pivots lie above the
// dark knee plates, away from the off-hand dagger and the hanging scarf.
function foxStride(im, s, phase, gait) {
  const unit = s / 316
  ctx.save()
  ctx.scale(unit, unit)
  ctx.translate(-158, -292)
  const crop = (left, top, right, bottom) =>
    ctx.drawImage(im, left, top, right - left, bottom - top, left, top, right - left, bottom - top)
  for (let j of [1, -1]) {
    const side = j === 1,
      hip = side ? 211 : 158
    const swing = Math.sin(phase) * j * gait,
      lift = Math.max(0, Math.cos(phase) * j) * gait
    ctx.save()
    ctx.translate(hip, 219)
    ctx.rotate(0.49 * swing + 0.25 * lift * j)
    ctx.scale(1, 1 - 0.52 * lift)
    ctx.translate(-hip, -219)
    if (side) crop(188, 214, 316, 292)
    else crop(82, 215, 188, 292)
    ctx.restore()
  }
  crop(0, 0, 316, 223)
  crop(0, 223, 82, 292)
  ctx.restore()
}
// Tip is the leading edge. It arrives at the actual hit on beat zero,
// holds briefly, then sweeps past it in the direction of the front paw.
function slash(x, y, endX, endY, face, beat, enemy) {
  const angle = Math.atan2(endY - y, endX - x),
    radius = Math.hypot(endX - x, endY - y)
  if (radius < 4 || beat < -3 || beat > 11) return
  const lead = angle - face * clamp(beat / 4, -1, 0.23) * 0.86
  const span = 1.15 * clamp((beat + 4) / 5, 0, 1)
  ctx.save()
  ctx.globalAlpha *= clamp(1 - Math.max(0, beat - 2) / 8, 0, 1)
  for (let i = 1; i <= 13; i++) {
    const a = lead + (face * span * i) / 13,
      b = lead + (face * span * (i - 1)) / 13
    const reach = radius * (1 + Math.min(0, beat) * 0.068)
    const tail = reach * (1 - 0.018 * i)
    beam(
      x + Math.cos(a) * tail,
      y + Math.sin(a) * tail,
      x + Math.cos(b) * (tail + 0.018 * reach),
      y + Math.sin(b) * (tail + 0.018 * reach),
      enemy ? '#ff927a' : '#fffbdc',
      (0.45 + 3.9 * (1 - i / 14)) * (enemy ? 0.57 : 1),
    )
  }
  ctx.restore()
}
