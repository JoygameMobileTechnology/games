const $ = (q) => document.querySelector(q),
  root = $("#game"),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  assets = {};
// Supersample low-density displays for thin cel edges. Preserve native 3x
// detail on tall phones and account for the scale of the whole phone frame.
let density, roadLayers;
let H = 800,
  F = 350,
  scale = 1,
  shake = 0;
function resize() {
  H = Math.max(
    710,
    Math.min(800, Math.round((innerHeight * 360) / innerWidth)),
  );
  scale = Math.min(innerHeight / H, innerWidth / 360);
  // Keep space for the boss crest and the timer on short displays.
  F = H - 450 + Math.max(0, Math.round((764 - H) * 0.55));
  root.style.height = H + "px";
  root.style.transform = "translate(-50%,-50%) scale(" + scale + ")";
  density = Math.min(3, Math.max(2, Math.ceil(scale * devicePixelRatio)));
  canvas.width = 360 * density;
  canvas.height = (H - 334) * density;
  roadLayers = null;
  canvas.style.height = H - 334 + "px";
}
resize();
window.addEventListener("resize", resize);
for (let [p, n] of Object.entries({
  s: 49,
  m: 72,
  j: 44,
  t: 36,
  a: 16,
  v: 8,
  f: 12,
  i: 36,
  d: 8,
  g: 20,
  e: 16,
  p: 6,
  road: 1,
  balustrade: 1,
  mist: 2,
}))
  for (let i = 0; i < n; i++) {
    let key = n === 1 ? p : p + i,
      img = new Image();
    img.src = "art/" + key + ".webp";
    assets[key] = img;
  }
const clamp = (x) => Math.min(1, Math.max(x, 0)),
  enemyArt = { 3033: 4, 3034: 5, 3035: 6, 3036: 7, 3112: 8, 3113: 9, 3238: 10 };
for (const [model, key] of Object.entries(monsters)) {
  enemyArt[model] =
    roadIndex.models[model] === 5 ? 10 : roadIndex.models[model] === 4 ? 8 : 4;
}
function foeArt(model, pose) {
  return monsters[model] || "a" + (pose ?? enemyArt[model]);
}
function compactNumber(n) {
  if (!Number.isFinite(+n) || Math.abs(n) < 1e5) return String(n);
  const power = Math.floor(Math.log10(Math.abs(n)) / 3);
  return (
    +(n / 1000 ** power).toPrecision(3) +
    (["", "K", "M", "B", "T", "Q", "Qi", "S", "Sp", "Oc", "No", "Dc"][power] ||
      "e" + 3 * power)
  );
}
function paint(key, x, y, w, h = w, fit = true) {
  const a = assets[key];
  if (!a?.naturalWidth) return;
  if (fit) {
    let z = Math.min(w / a.naturalWidth, h / a.naturalHeight);
    w = a.naturalWidth * z;
    h = a.naturalHeight * z;
  }
  ctx.drawImage(a, x - w / 2, y - h / 2, w, h);
}
function shadow(x, y, w, h = 4) {
  ctx.fillStyle = "#532e3d62";
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, 7);
  ctx.fill();
}
function label(str, x, y, size, color = "#fff9dc", stroke = 3) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#391d29";
  ctx.font = "1000 " + size + "px Clay, sans-serif";
  ctx.lineWidth = stroke;
  if (stroke) ctx.strokeText(str, x, y);
  ctx.fillText(str, x, y);
}
// Filter each source crop just once per layout. Each strip includes a full
// spare repeat, so a moving band needs only one viewport-sized blit.
function bakeRoad(a) {
  const w = (H - 334) * 1.5,
    high = F - 82;
  function plate(width, height, draw) {
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(width * density);
    layer.height = height * density;
    const c = layer.getContext("2d");
    c.scale(density, density);
    c.imageSmoothingQuality = "high";
    draw(c);
    return layer;
  }
  // Mirror inside straight sections of wood. Both ends of each period
  // have identical texels, even when scaled to an odd device-pixel width.
  function strip(image, x, y, sw, sh, h, span) {
    const half = Math.round(span * density),
      pitch = half * 2;
    const layer = plate(360 + pitch / density, h, (c) => {
      for (let px = 0; px < canvas.width + pitch; px += half) {
        const reverse = px % pitch;
        c.save();
        c.translate((px + reverse) / density, 0);
        if (reverse) c.scale(-1, 1);
        c.drawImage(image, x, y, sw, sh, 0, 0, half / density, h);
        c.restore();
      }
    });
    return (top, walk) => {
      const start = Math.round((walk + 95) * density) % pitch;
      ctx.drawImage(
        layer,
        start,
        0,
        canvas.width,
        layer.height,
        0,
        top,
        360,
        h,
      );
    };
  }
  const sky = plate(w, high + 49, (c) => {
    c.drawImage(a, 0, 0, 1536, 634, 0, 0, w, high + 49);
    const tint = c.createLinearGradient(0, 0, 0, high + 49);
    tint.addColorStop(0, "#17356680");
    tint.addColorStop(0.62, "#29619729");
    tint.addColorStop(1, "#5f78a052");
    c.fillStyle = tint;
    c.fillRect(0, 0, w, high + 49);
  });
  // The kiln and rail share the back focal plane. Fade into cool
  // airborne slip, then reflected light from the deck at the horizon.
  const haze = plate(360, high + 50, (c) => {
    const g = c.createLinearGradient(0, high - 150, 0, high + 50);
    g.addColorStop(0, "#a5cfd200");
    g.addColorStop(0.52, "#cee4e68a");
    g.addColorStop(0.8, "#d6e2d599");
    g.addColorStop(1, "#ffdfb258");
    c.fillStyle = g;
    c.fillRect(0, 0, 360, high + 50);
  });
  const rail = assets.balustrade;
  return {
    sky, haze,
    rail: strip(rail, 0, 0, rail.naturalWidth, rail.naturalHeight, 42, 176),
    deck: strip(a, 578, 729, 380, 205, 105, 178),
    lip: strip(a, 515, 934, 510, 90, 46, 224),
  };
}
function scenery(walk = b.walk, sub = 0) {
  const a = assets.road;
  if (
    !a.complete ||
    !a.naturalWidth ||
    !assets.balustrade.complete ||
    !assets.balustrade.naturalWidth
  )
    return;
  const high = F - 82;
  const road = (roadLayers ||= bakeRoad(a));
  ctx.imageSmoothingQuality = "low";
  if (b.practice) {
    paint("p5", 180, (high + 49) / 2, 360, high + 49, false);
    ctx.fillStyle = "#31517743";
    ctx.fillRect(0, 0, 360, high + 49);
  } else {
    const horizon =
      (road.sky.width - canvas.width) *
      (0.5 + 0.5 * Math.sin(walk * 0.00066 - 0.5));
    ctx.drawImage(
      road.sky,
      horizon,
      0,
      canvas.width,
      road.sky.height,
      0,
      0,
      360,
      high + 49,
    );
    // Travel persists across arena replacement. Wrap in the offscreen
    // margin, independently of the village, railing and ground.
    for (let i = 0; i < 2; i++) {
      const travel =
        walk * (0.17 + 0.14 * i) +
        (s.options[6] ? 0 : cloudSeconds + sub) * (4 + i * 3);
      const x = ((1376 + 208 * i - (travel % 614)) % 614) - 126;
      ctx.globalAlpha = i ? 0.86 : 0.63;
      paint("mist" + i, x, high + 31 - i * 14, 166 + i * 43, 65);
    }
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 0.62;
  road.rail(high + 7, walk);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingQuality = "medium";
  road.deck(high + 48, walk);
  road.lip(high + 152, walk);
  // Ground each prop on the rear edge of the deck, below the bottom bar.
  for (let i = 0; i < 3; i++) {
    const x =
      ((((i * 298 + 137 * b.stage + 70 - walk) % 894) + 894) % 894) - 55;
    const key = ["a15", "i27", "i30", "a14", "i13", "i33"][(b.stage + i) % 6];
    const h = i === 1 ? 47 : 39;
    if (x < -h / 2 || x > 360 + h / 2) continue;
    ctx.save();
    ctx.globalAlpha = 0.50;
    const img = assets[key];
    const height = h * Math.min(1, img.naturalHeight / (img.naturalWidth || 1));
    shadow(x, high + 49, h * 0.42, 2.1);
    paint(key, x, high + 49 - height / 2, h);
    ctx.restore();
  }

  ctx.drawImage(road.haze, 0, 0, 360, high + 50);
  if (!s.options[6] && (b.phase === "run" || b.phase === "victory"))
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = "#fffacd9c";
      ctx.fillRect(
        400 - ((walk * 3 + 93 * i) % 500),
        F - 75 + i * 19,
        62 + i * 6,
        1,
      );
    }
}
const attachments = [1, 5, 4, 8, 9, 10, 6, 7, 2, 3];
// Sockets are in the local 50-unit foot space, before mirroring or recoil.
function drawPip(c, pose, swing = 0, look = null) {
  let coat = look?.coat || s.wear[5]?.icon;
  let dressed = coat === "g14";
  const tool = look?.tool || (s.cosmetic ? "i31" : s.wear[1]?.icon);
  const head = look?.head || s.wear[2]?.icon;
  const mask = look?.mask || (look?.head ? null : s.wear[3]?.icon);
  const overrides = {
    1: tool,
    2: head,
    3: mask,
    4: look?.wrap,
    5: coat,
    8: look?.sash,
  };
  const jade = dressed && head === "g1";
  const evolved = s.job > 1002 && !look?.coat;
  const sprite =
    assets[
      evolved
        ? jobArt(s.job)
        : (dressed || s.job === 1002 ? "v" : "a") + (jade ? 4 + pose : pose)
    ];
  if (!sprite?.naturalWidth) return;
  const width = pose === 3 && !dressed ? 60 : 50,
    height = Math.min(50, (width * sprite.naturalHeight) / sprite.naturalWidth);
  c.drawImage(sprite, -width / 2, -height, width, height);
  // Anchor each piece to the painted eye, shoulder and paw of this cel.
  const [ex, ey, tx, ty] = [
    [14, -26, -2, -12],
    [14, -24, -1, -10],
    [15, -20, -2, -10],
    [14, -23, 0, -11],
  ][pose];
  const sockets = {
    1: [23 + swing * 5, ty + 1, look?.tool ? 18 : 14],
    2: [ex - 5, ey - 11, 15],
    3: [ex - 2, ey - 5, 11],
    4: [tx - 6, ty - 7, 9],
    5: [tx + 1, ty - 1, 15],
    6: [tx + 6, ty + 1, 6],
    7: [tx + 10, ty + 2, 6],
    8: [tx, ty + 3, 10],
    9: [tx - 4, ty + 6, 6],
    10: [tx + 8, ty + 8, 8],
  };
  for (const part of attachments) {
    if (evolved && ![1, 6, 9].includes(part)) continue;
    const key = overrides[part] || s.wear[part]?.icon,
      img = assets[key];
    if (
      !img?.naturalWidth ||
      (part === 2 && jade) ||
      (part === 3 && look?.head && !mask) ||
      (part === 5 && dressed) ||
      (look?.coat && [4, 6, 7, 8, 9, 10].includes(part))
    )
      continue;
    // The side lens sits above the eye on the temple. The sash wraps below
    // the painted hem, leaving the jade tail and lead paw uncovered.
    const [dx, dy, size] = sockets[part];
    if (part === 8 || part === 5) {
      c.save();
      c.translate(dx, dy);
      c.rotate(pose === 1 ? 0.38 : 0.17);
      c.drawImage(img, -size * 0.57, -size * 0.38, size * 1.14, size * 0.76);
      c.restore();
      continue;
    }
    const k = size / Math.max(img.width, img.height);
    c.drawImage(
      img,
      dx - (img.width * k) / 2,
      dy - (img.height * k) / 2,
      img.width * k,
      img.height * k,
    );
  }
}
function renderPortrait() {
  const el =
    $("#popup .content:last-child .portrait") ||
    $("#page .content:last-child .portrait") ||
    $("#page > :last-child:not(.market) .portrait");
  if (!el) return;
  const c = el.getContext("2d"),
    z = el.height / 56;
  c.setTransform(z, 0, 0, z, el.width * 0.45, el.height - 3);
  c.clearRect(-50, -60, 100, 65);
  drawPip(c, 0, 0, fitting());
}
window.addEventListener("load", renderPortrait);

function guardianSize() {
  return Math.min(131, Math.max(116, F - 181));
}
function drawActor(u, subtick = 0) {
  let hero = !u.id,
    model = hero ? 1001 : D.MainUnit1[u.id].model,
    index = hero ? 0 : b.practice ? 14 : enemyArt[model],
    boss = index === 10,
    size = hero ? 53 : boss ? guardianSize() : index >= 8 ? 63 : 46;
  let running = hero
    ? u.moving || ["run", "victory"].includes(b.phase)
    : u.moving;
  let t = b.time + subtick,
    gait = t * (running ? (hero ? 18 : 12) : 5) + u.uid,
    step = Math.sin(gait),
    swing =
      u.pose > 0.32
        ? -Math.sin((((u.pose - 0.32) / u.wind) * Math.PI) / 2)
        : u.pose > 0
          ? Math.sin((u.pose / 0.32) * Math.PI)
          : 0;
  let kick = u.hit / 0.17,
    up =
      (running ? Math.abs(step) * (hero ? 3.4 : 1.6) : step * 1.2) +
      (index === 7 ? 9 + 5 * step : 0),
    x = u.x,
    y = F + u.y;
  if (u.hp <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(u.age * 5);
  shadow(x, y + 1, size * 0.43, boss ? 8 : 4);
  ctx.save();
  ctx.translate(x + (hero ? 1 : -1) * (swing * 8 - kick * 6), y - up);
  ctx.scale(1 + swing * 0.1 - step * 0.02, 1 - swing * 0.1 + step * 0.03);
  ctx.rotate(
    (hero ? 1 : -1) *
      (swing * 0.12 + step * (running ? 0.075 : 0.025) - kick * 0.13),
  );
  if (kick > 0.36) ctx.filter = "brightness(3) saturate(.2)";
  if (hero) {
    if (u.pose > 0.32) index = 2;
    else if (swing > 0.3) index = 3;
    else if (running && step > 0) index = 1;
  }
  if (boss && swing > 0.22) index = 11;
  let sprite = hero || b.practice ? "a" + index : foeArt(model, index),
    img = assets[sprite],
    w = size,
    h = Math.min(size, (w * img.naturalHeight) / (img.naturalWidth || 1));
  if (hero) {
    ctx.scale(1.08, 1.08);
    if (b.practice && b.flip) ctx.scale(-1, 1);
    if (running && !u.pose)
      ctx.transform(1, 0, -Math.cos(gait) * 0.09, 1, 0, 0);
    drawPip(ctx, index, swing, b.practice ? b.look : null);
  } else if (img.naturalWidth && index !== 7 && (running || u.pose > 0)) {
    // Alternate foot contacts and leave the upper body planted.
    let sole = Math.floor(
        img.naturalHeight * (index === 6 ? 0.85 : boss ? 0.79 : 0.75),
      ),
      body = (h * sole) / img.naturalHeight;
    ctx.save();
    ctx.translate(0, -h + body);
    ctx.transform(1, 0, swing * (boss ? 0.17 : 0.26), 1 - swing * 0.06, 0, 0);
    ctx.drawImage(
      img,
      0,
      0,
      img.naturalWidth,
      sole,
      -w / 2,
      -body,
      w,
      body + 0.65,
    );
    ctx.restore();
    for (let side of [-1, 1]) {
      let l = side === -1 ? 0 : 0.5,
        lift = running ? Math.max(0, side * step) * (boss ? 7 : 4) : 0,
        stride = running ? -side * Math.cos(gait) * (boss ? 6 : 4) : 0;
      ctx.save();
      ctx.translate(0, -h + body);
      ctx.transform(1, 0, (stride + swing * 5) / (h - body), 1, 0, 0);
      ctx.drawImage(
        img,
        img.naturalWidth * l,
        sole,
        img.naturalWidth / 2,
        img.naturalHeight - sole,
        (l - 0.5) * w,
        0,
        w / 2,
        h - body - lift + up + 0.6,
      );
      ctx.restore();
    }
  } else paint(sprite, 0, -h / 2, w, h);
  ctx.restore();
  ctx.restore();
}
function barPosition(x, y, index) {
  let boss = index === 10;
  return {
    x,
    width: boss ? 94 : 47,
    by: Math.max(
      b.practice ? 96 : 170,
      F + y - (boss ? guardianSize() : index >= 8 ? 70 : index === 0 ? 64 : 53),
    ),
  };
}
function health(u) {
  if (u.hp <= 0) return;
  let index = !u.id ? 0 : b.practice ? 14 : enemyArt[D.MainUnit1[u.id].model];
  const { x, width, by } = barPosition(u.x, u.y, index);
  ctx.save();
  ctx.globalAlpha = clamp(u.age * 5);
  ctx.fillStyle = "#fff3bd";
  ctx.fillRect(x - width / 2 - 2, by - 2, width + 4, 9);
  ctx.fillStyle = "#301f32";
  ctx.fillRect(x - width / 2 - 1.5, by - 1.5, width + 3, 8);
  ctx.fillStyle = "#ffd854";
  ctx.fillRect(x - width / 2, by, width * clamp(u.trail / u.max), 5);
  ctx.fillStyle = !u.id ? "#63df50" : "#ed365c";
  ctx.fillRect(x - width / 2, by, width * clamp(u.hp / u.max), 5);
  ctx.fillStyle = "#ffffff5e";
  ctx.fillRect(x - width / 2, by, width * clamp(u.hp / u.max), 1.6);
  ctx.restore();
}
function projectile(o) {
  if (o.wait > 0) return;
  // The leading flare touches the training dummy before the projectile
  // centre arrives. Keep release, damage and recovery on the fixed clock.
  if (b.practice && o.spell === 1041) {
    const ram = b.foes.find(u => u.uid === o.target);
    const distance = ram && ram.x - o.x;
    if (distance > 0 && distance < 48) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = clamp((52 - distance) / 21);
      paint("f8", ram.x - 8, F + ram.y - 24, 109 - distance);
      ctx.restore();
    }
  }
  let dir = o.source ? -1 : 1,
    key = o.pal
      ? "f2"
      : o.spell
        ? "f" +
          ({ 1041: 4, 1001: 6, 1002: 7, 1003: 5 }[o.spell] ?? 4 + (o.spell % 4))
        : o.source
          ? { 218: "f0", 341: "f1", 342: "f2" }[o.bullet] || "f3"
          : b.practice && b.look?.tool
            ? b.look.tool
            : s.cosmetic
              ? "i31"
              : s.wear[1]?.icon || "g0",
    sz = o.spell ? 35 : o.bullet === 218 ? 40 : o.source ? 24 : 17;
  ctx.save();
  ctx.translate(o.x, F + o.y - 22);
  shadow(0, 23 + (o.floor ?? o.y) - o.y, o.spell ? 12 : 8, 2);
  let color =
    { 1041: "#53ff95", 1001: "#f24f82", 1002: "#ffdb36", 1003: "#ffbd33" }[
      o.spell
    ] || "#fff8c9";
  for (let i = 1; i <= 6; i++) {
    ctx.globalAlpha = 0.7 - i * 0.1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(
      -i * 5 * dir,
      Math.sin(o.t * 23 - i) * 1.8,
      8 - i * 0.7,
      5 - i * 0.64,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.rotate(
    o.source || o.spell
      ? Math.atan((o.y - o.startY) / (o.x - o.start || 1))
      : o.t * 11 * dir,
  );
  paint(key, 0, 0, sz);
  ctx.restore();
}
// Shared with homeView. HUD buttons stay fixed while the arena kicks left.
const battleHud = {
  season: [4, 108, 49, 52],
  gifts: [5, 162, 44, 40],
  features: [302, 105, 55, 57],
};
const hudBoxes = Object.values(battleHud);
const maxShake = 5;

// Keep a visual anchor independent of saved actor data. A destroyed
// target leaves the number at the last point of contact.
const numberAnchors = new WeakMap();
// Reserve the full outlined peak width and rise distance until each number fades.
function hitNumbers(units, speechBox) {
  const bars = units
    .filter((u) => u.hp > 0)
    .map((u) =>
      barPosition(
        u.x,
        u.y,
        !u.id ? 0 : b.practice ? 14 : enemyArt[D.MainUnit1[u.id].model],
      ),
    );
  const reserved = speechBox ? [speechBox] : [],
    recent = [];
  const timed = !b.practice && b.row % 5 === 0;
  const bounds = timed ? [...hudBoxes, [151, 135, 58, 32], [103, 99, 154, 37]] : hudBoxes;
  const top = b.practice
    ? 92
    : s.farm && b.row % 5
      ? 181
      : b.row % 5
        ? 161
        : 168;
  for (const v of b.fx) {
    if (v.kind !== "number") continue;
    if (!numberAnchors.has(v)) {
      numberAnchors.set(v, units.find(u => u.hp > 0 && u.x === v.x &&
        u.y === v.y && (u.id ? D.MainUnit1[u.id].model : 1001) === v.model));
    }
    const follow = numberAnchors.get(v);
    const anchor = follow?.hp > 0 && units.includes(follow) ? follow : v;
    // In a rapid volley the next blow takes over the crest. Never
    // relocate a fading digit to the floor to make space for it.
    const nextHit = v.t > 0.15 && b.fx.some(n => n.kind === "number" &&
      n.model === v.model && n.x === v.x && n.y === v.y && n.t >= 0 && n.t < v.t);
    if (nextHit && v.t >= 0.30) continue;
    // A queued hit holds the next beat only around the same target. Preserve
    // the order and spacing of a flurry even if several lanes free at once.
    if (
      v.t < 0 ||
      (!v.track && recent.some((x) => Math.abs(x - v.x) < hitRadius))
    ) {
      v.t = Math.min(v.t, 0);
      recent.push(v.x);
      continue;
    }
    const r = v.t / v.life;
    ctx.textAlign = "center";
    ctx.font = "1000 29px Clay, sans-serif";
    const display = compactNumber(v.value),
      metric = ctx.measureText(display);
    const half =
      Math.ceil(
        Math.max(
          metric.width / 2,
          metric.actualBoundingBoxLeft,
          metric.actualBoundingBoxRight,
        ),
      ) + 6;
    const boss = roadIndex.models[v.model] === 5,
      pos = barPosition(
        anchor.x,
        anchor.y,
        boss ? 10 : v.model === 1001 ? 0 : b.practice ? 14 : enemyArt[v.model],
      );
    const low = pos.by - 10;
    const high = Math.min(low, Math.max(boss ? 165 : top + 26, low - 16));
    const prefer = Math.max(half + maxShake + 2, Math.min(358 - half, anchor.x));
    const fits = (x, end, start) =>
      x >= half + maxShake + 2 &&
      x <= 358 - half &&
      start + 6 + maxShake < F + 70 &&
      (b.practice ||
        !bounds.some(
          ([left, y, w, h]) =>
            end - 27 <= y + h &&
            start + 6 + maxShake >= y &&
            x - half - maxShake <= left + w &&
            x + half >= left,
        )) &&
      !reserved.some(
        (t) =>
          Math.abs(t.x - x) < half + t.half &&
          t.start + 33 > end &&
          start + 33 > t.end,
      ) &&
      !bars.some(
        (t) =>
          Math.abs(t.x - x) < half + t.width / 2 + 3 &&
          start + 6 > t.by &&
          t.by + 35 > end,
      );
    // Keep the chosen lane when an older label fades or a foe leaves.
    let track = v.track;
    if (track && track.origin != null) {
      track.x += prefer - track.origin;
      track.origin = prefer;
    }
    if (
      !track ||
      track.H !== H ||
      track.top !== top ||
      track.half !== half ||
      !fits(track.x, track.end, track.start)
    ) {
      track = null;
      // Keep small pairs side by side. Stack wider values near the impact.
      const lanes = [[high, low, 16], [low - 5, low, 32]];
      if (!boss && v.model !== 1001) {
        if (high - 35 >= top + 26) lanes.push([high - 35, high - 34, 18]);
        lanes.push([high, low, 52]);
      }
      for (const [end, start, reach] of lanes) {
        for (let d = 0; d <= reach; d += 2) {
          let x = prefer - d;
          if (!fits(x, end, start)) {
            x = prefer + d;
            if (!d || !fits(x, end, start)) continue;
          }
          track = { x, half, start, end, H, top, origin: prefer };
          break;
        }
        if (track) break;
      }
    }
    if (!track) {
      // Hold only the visual clock until a local lane becomes available.
      if (!v.track && !timed && v.model !== 1001 && pos.by >= top + 30) {
        v.t = 0;
        recent.push(v.x);
      }
      continue;
    }
    if (v.t < hitSpacing) recent.push(v.x);
    v.track = track;
    reserved.push(track);
    const y =
      track.start +
      (track.end - track.start) * Math.sin(Math.min(1, r * 1.95) * 1.57);
    const size =
      22 *
      (0.65 +
        0.35 * clamp(r * 8) +
        0.3 * Math.sin(Math.min(1, r * 5) * Math.PI));
    ctx.save();
    ctx.globalAlpha = nextHit ? clamp((0.30 - v.t) / 0.15) : clamp((1 - r) * 4);
    if (b.phase === "victory")
      ctx.globalAlpha *= clamp((0.46 - b.duration + b.left) * 6);
    label(display, track.x, y, size, "#fff", 4);
    ctx.restore();
  }
}
// Cut a cel once, with a transparent gutter around each irregular shard.
// Render-time rotation and gravity stay independent for every fragment.
const fractures = new Map();
function fracture(img, w, h, cols, rows) {
  const cached = fractures.get(img);
  if (cached?.width === w && cached.density === density) return cached;
  const cw = w / cols,
    ch = h / rows;
  const pw = Math.ceil(1.5 * cw * density) + 4;
  const ph = Math.ceil(1.5 * ch * density) + 4;
  const atlas = document.createElement("canvas");
  atlas.width = cols * pw;
  atlas.height = rows * ph;
  const c = atlas.getContext("2d");
  c.imageSmoothingQuality = "high";
  const pieces = [];
  const corner = (x, y) => [
    x * cw + (x > 0 && x < cols ? Math.cos(8 * x + 5 * y) * cw * 0.2 : 0),
    y * ch + (y > 0 && y < rows ? Math.sin(5 * x + 3 * y) * ch * 0.22 : 0),
  ];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i,
        ax = (i + 0.5) / cols - 0.5,
        ay = (j + 0.5) / rows - 0.5;
      const sx = i * pw,
        sy = j * ph;
      c.save();
      c.translate(sx + pw / 2, sy + ph / 2);
      c.scale(density, density);
      c.translate(-(i + 0.5) * cw, -(j + 0.5) * ch);
      c.beginPath();
      c.moveTo(...corner(i, j));
      c.lineTo(...corner(i + 1, j));
      c.lineTo(...corner(i + 1, j + 1));
      c.lineTo(...corner(i, j + 1));
      c.closePath();
      c.clip();
      c.drawImage(img, 0, 0, w, h);
      c.restore();
      pieces.push({
        sx,
        sy,
        x: ax * w,
        y: ay * h,
        vx: ax * w * 1.7 + Math.sin(k * 7) * 24,
        vy: 45 * ay - 65 - Math.cos(k * 5) * 23,
        spin: Math.sin(k * 8 + 2) * 4 + ax * 3,
      });
    }
  }
  const result = { width: w, density, atlas, pieces, pw, ph };
  if (fractures.size >= 12) fractures.delete(fractures.keys().next().value);
  fractures.set(img, result);
  return result;
}
function shatter(id, r) {
  const idx = id ? enemyArt[D.MainUnit1[id].model] : 0,
    boss = idx === 10;
  const img = assets[id ? foeArt(D.MainUnit1[id].model, idx) : "a0"];
  if (!img?.naturalWidth) return;
  const w = boss ? guardianSize() : idx >= 8 ? 63 : idx === 0 ? 50 : 46,
    h = Math.min(w, (w * img.height) / img.width);
  const progress = clamp((r - 0.065) * 1.13);
  ctx.save();
  ctx.translate(0, 25 - h / 2 - (idx === 7 ? 10 : 0));
  ctx.globalAlpha *= clamp((1 - r) * 2.5);
  if (!progress) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    const { atlas, pieces, pw, ph } = fracture(
      img,
      w,
      h,
      boss ? 5 : 3,
      boss ? 4 : 2,
    );
    const scale = (1 - 0.48 * progress) / density;
    const fall = progress * progress * (boss ? 183 : 133);
    ctx.imageSmoothingQuality = "low";
    for (const p of pieces) {
      ctx.save();
      ctx.translate(p.x + p.vx * progress, p.y + p.vy * progress + fall);
      ctx.rotate(progress * p.spin);
      ctx.drawImage(
        atlas,
        p.sx,
        p.sy,
        pw,
        ph,
        (-pw * scale) / 2,
        (-ph * scale) / 2,
        pw * scale,
        ph * scale,
      );
      ctx.restore();
    }
  }
  ctx.restore();
}
function effect(v, subtick = 0) {
  let r = clamp((v.t + subtick) / v.life),
    { kind, x, value } = v,
    y = F + v.y - 25;
  ctx.save();
  ctx.globalAlpha = clamp((1 - r) * 3.5);
  if (["aim", "release", "cinder"].includes(kind)) {
    if (kind === "aim") {
      ctx.strokeStyle = "#fff6a6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, F + v.y, value * (1 - 0.4 * r), 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      paint("f8", x, y, (kind === "cinder" ? 19 : 35) * (1 - r));
    }
    ctx.restore();
    return;
  }
  {
    let large = kind === "burst",
      dead = kind === "death",
      w = large
        ? 65 + 125 * Math.sin(r * 2.5)
        : dead
          ? value && D.MainUnit1[value].type === 5
            ? 172
            : 72
          : 54;
    ctx.translate(x, y);
    if (large) {
      // Skip the additive pass once the halo is fully transparent.
      if (r < 0.375) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha *= clamp(1.5 - r * 4);
        const radius = 80 + 92 * r;
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        halo.addColorStop(0, "#ffffbc");
        halo.addColorStop(0.38, "#ffd145bf");
        halo.addColorStop(1, "#feaf2600");
        ctx.fillStyle = halo;
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
        paint("f8", 0, 0, 132 + 132 * r);
        for (let n = 0; n < 9; n++) {
          ctx.rotate(0.698);
          ctx.fillStyle = n % 2 ? "#ffe85e" : "#fff8e5";
          ctx.beginPath();
          ctx.moveTo(-8, -4);
          ctx.lineTo(0, -74 - 94 * r - 12 * Math.cos(n * 3));
          ctx.lineTo(8, -4);
          ctx.fill();
        }
        ctx.restore();
      }
      if (r > 0.23)
        for (let j = 0; j < 7; j++) {
          ctx.save();
          ctx.rotate(0.897 * j + 0.35 * r);
          ctx.globalAlpha *= 0.72 * clamp((r - 0.23) * 7);
          paint("f9", 28 + 48 * r, 5 * Math.cos(j * 9), 54 * (1 - r) + 10);
          ctx.restore();
        }
    }
    if (r < 0.45 || large) {
      ctx.save();
      ctx.globalAlpha *= clamp(
        large ? Math.min(0.4 + r * 4, 1.45 - r * 1.5) : 1 - r * 2.4,
      );
      ctx.rotate(r * 1.2);
      paint(
        value === 1041 ? "f11" : dead ? "f9" : r < 0.12 ? "f8" : "d7",
        0,
        0,
        w,
        w * 0.82,
        false,
      );
      ctx.restore();
    }
    if (dead) {
      shatter(value, r);
    }
    if (dead) paint("i11", r * 18, -Math.sin(r * 3.14) * 53 + r * r * 60, 21);
    for (let j = 0; j < 13; j++) {
      let phi = j * 2.4,
        l = w * 0.59 * Math.sqrt(r) * (1 + 0.3 * Math.cos(j * 3)),
        a = l * Math.cos(phi),
        c = l * Math.sin(phi) + (dead ? 105 * r * r : 0);
      ctx.fillStyle =
        j % 2 ? "#fffcce" : large && value === 1041 ? "#57f997" : "#ffaf2d";
      ctx.fillRect(a, c, 5 - r * 4, 5 - r * 4);
      if (large && j % 3 === 0)
        paint(value === 1041 ? "i6" : "i24", a, c, 28 * (1 - r));
    }
  }
  ctx.restore();
}
// Drops outlive the defeated unit and can cross a change of wave. Composite
// them before bars, speech and hit values until they leave the painted lane.
const drops = [];
function scatter(id, u) {
  if (s.options[6]) return;
  drops.push({
    icon: goods[id],
    x: u.x,
    y: u.y - 22,
    coin: id === 1,
    start: performance.now(),
    drift: id === 1 ? -24 : 22,
  });
}
function drawDrops() {
  const now = performance.now();
  for (let i = drops.length - 1; i >= 0; --i) {
    const d = drops[i];
    const age = (now - d.start) / 1090;
    if (age >= 1 || s.options[6] || page !== "home" || over) {
      d.node?.remove();
      drops.splice(i, 1);
      continue;
    }
    const bounce = clamp(age / 0.55);
    const flight = clamp((age - 0.55) / 0.45) ** 2;
    const x0 = d.x + d.drift * bounce;
    const y0 = F + d.y + 18 * bounce - 44 * Math.sin(Math.PI * bounce);
    const x = x0 + ((d.coin ? 24 : 171) - x0) * flight;
    const y = y0 + ((d.coin ? 83 : H - 108) - y0) * flight;
    const size = 23 * (0.5 + 0.5 * clamp(age * 6) - 0.38 * flight);
    if (y + size / 2 <= H - 334 && page === "home") {
      if (d.node) d.node.hidden = true;
      paint("i" + d.icon, x, y, size);
    } else if (modal) {
      if (d.node) d.node.hidden = true;
    } else {
      if (!d.node) {
        const img = (d.node = new Image(23, 23));
        img.src = "art/i" + d.icon + ".webp";
        img.style.cssText = "position:absolute;left:-11.5px;top:-11.5px";
        $("#flash").append(img);
      }
      d.node.hidden = false;
      d.node.style.transform = `translate(${x}px,${y}px) scale(${size / 23})`;
    }
  }
}
let cloudSeconds = 0;
const moment = $("#moment");
function rewindClock(t) {
  const active = b.phase === "rewind" && !over && !paused && !loadingRoad;
  if (moment.hidden === active) {
    moment.hidden = !active;
    moment.classList.toggle("active", active);
    root.classList.toggle("rewinding", active);
  }
  if (!active) return;
  const time = s.options[6] ? 0 : Math.min(t, b.duration);
  moment.style.setProperty("--angle", -time * 245 + "deg");
  moment.style.setProperty("--shift", -6 * Math.sin(time * 13) + "px");
}
function render(subtick = 0) {
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.imageSmoothingQuality = "medium";
  ctx.save();
  // Use the unconsumed fraction of a tick only for visual motion.
  // Never advance past the final step of a scrolling phase.
  const scrolling = (b.phase === "run" || b.phase === "victory") && b.left > dt;
  scenery(b.walk + (scrolling ? subtick * 190 : 0), subtick);
  if (shake > 0.01 && s.options[4] && !s.options[6]) {
    ctx.translate(-shake, shake * 0.65);
    shake *= 0.68;
  }

  if (b.phase === "rewind") {
    // The rewind dial takes the stage. Leave ongoing menus interactive.
    const age = b.duration - b.left + subtick;
    ctx.fillStyle = "#54372299";
    ctx.fillRect(0, 0, 360, H - 380);
    if (!s.options[6]) {
      for (let i = 0; i < 22; i++) {
        const y = 106 + ((i * 37) % (H - 495));
        const x = 370 - ((age * (610 + 51 * i) + 97 * i) % 591);
        ctx.fillStyle = i % 3 ? "#efb16a42" : "#fff1b370";
        ctx.fillRect(x, y, 75 + 17 * (i % 7), i % 4 === 0 ? 3 : 1);
      }
    }
    ctx.restore();
    rewindClock(b.duration - b.left + subtick);
    return;
  }
  const units = [b.hero, ...b.foes].sort((a, c) => a.y - c.y);
  s.team.forEach((id, i) => {
    const x = b.hero.x - 29 - (i % 3) * 23,
      y = F + 22 - Math.floor(i / 3) * 48 + Math.sin(b.time * 6 + i) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(petTile(id)[0] === "m" ? -1 : 1, 1);
    shadow(0, 2, 13, 3);
    const hit = b.shots.some((o) => o.pal === id && o.wait > 0);
    paint(petTile(id), hit ? -3 : 0, -12, hit ? 26 : 23);
    ctx.restore();
  });
  if (b.field?.until > b.time)
    paint("f11", b.field.x, F + b.field.y - 4, 100, 32, false);
  if (b.summon?.end > b.time)
    for (let i = 0; i < b.summon.count; i++)
      paint(
        b.summon.id === 1048 ? "m3" : "m42",
        b.hero.x + 17 + i * 22,
        F + 21 + 4 * Math.sin(b.time * 6 + i),
        27,
      );
  if (b.hero.shieldEnd > b.time && b.hero.shield > 0)
    paint("f11", b.hero.x, F - 20, 66);
  for (const u of units) drawActor(u, subtick);
  b.shots.forEach(projectile);
  b.fx.forEach((v) => {
    if (v.kind !== "number") effect(v, subtick);
  });
  drawDrops();
  units.forEach(health);
  let speechBox;
  const speech = b.speech;
  const foe = speech && b.foes.find((u) => u.uid === speech.uid);
  if (
    foe &&
    (b.row % 5 || (H >= 785 && !b.fx.some(v => v.kind === "number" && v.model !== 1001))) &&
    b.phase === "fight" &&
    b.time > speech.start &&
    b.time < speech.until
  ) {
    const lines = [
      "Mind my glaze!",
      "Hot paws!",
      "Fresh from the kiln!",
      "Easy on the rim!",
      "No cracks today!",
      "Catch this, Pip!",
      "Tea break?",
      "I smell smoke!",
      "Who fired that?",
      "I just got polished!",
      "Save me a tile!",
      "Watch the tail!",
      "Duck!",
      "That tickles!",
    ];
    const chiefs = [
      "Hold the bridge!",
      "Back to the kiln!",
      "Try a hotter fire!",
      "Clay against clay!",
      "Bellows ready?",
      "Stand firm!",
      "I hear a crack…",
      "You again!",
    ];
    const line =
      speech.id >= 2001
        ? chiefs[(speech.id - 2001) % chiefs.length]
        : lines[(speech.id - 1001) % lines.length];
    const cx = Math.min(286, Math.max(92, foe.x)),
      cy = Math.max(173, F - (b.row % 5 ? 117 : 177));
    // hitNumbers reserves a baseline band extending 27 px up and 6 down.
    speechBox = { x: cx, half: 70, end: cy + 12, start: cy + 10 };
    ctx.save();
    ctx.globalAlpha = clamp(
      Math.min(b.time - speech.start, speech.until - b.time) * 5,
    );
    ctx.fillStyle = "#fff1ce";
    ctx.strokeStyle = "#734334";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 66, cy - 12, 132, 24, 11);
    ctx.fill();
    ctx.stroke();
    label(line, cx, cy + 4, 11, "#482534", 0);
    ctx.restore();
  }
  hitNumbers(units, speechBox);
  ctx.restore();
  let t = b.duration - b.left;
  if (b.phase === "vs") {
    ctx.save();
    ctx.globalAlpha = clamp(t * 4);
    ctx.fillStyle = "#59766ce0";
    ctx.fillRect(0, 0, 360, F + 80);
    ctx.fillStyle = "#ac513bdc";
    ctx.beginPath();
    ctx.moveTo(360, 0);
    ctx.lineTo(360, F + 80);
    ctx.lineTo(0, F + 80);
    ctx.fill();
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = "#fff4b744";
      ctx.fillRect(((i * 111 + t * 900) % 550) - 180, 170 + i * 10, 130, 2);
    }
    let f = clamp((t - 0.18) * 4);
    ctx.save();
    // Keep the duel inside the clear space below the stage shortcuts.
    const bossSize = 136 + (H - 710) * 0.28;
    const pipScale = 2.22 + (H - 710) * 0.002;
    ctx.translate(-90 + 166 * f, Math.min(F, H - 429) + 4 * Math.sin(12 * t));
    ctx.scale(pipScale, pipScale);
    drawPip(ctx, 1);
    ctx.restore();
    paint(
      foeArt(
        D.Chapter1[b.stage * 5].bossModel,
        Math.sin(9 * t) > 0.1 ? 11 : 10,
      ),
      460 - 180 * f,
      164 + bossSize / 2 + 5 * Math.sin(8 * t),
      bossSize,
    );
    if (t > 0.38) {
      ctx.translate(180, F - 72);
      const z =
        clamp((t - 0.38) * 6) *
        (1 + 0.18 * Math.sin((t - 0.38) * 14) * Math.exp(-2 * (t - 0.38)));
      ctx.scale(z, z);
      ctx.rotate(-0.16);
      paint("f8", 0, 0, 131 + 9 * Math.sin(t * 10));
      label("VS", 0, 0, 54, "#ffe668", 7);
    }
    ctx.restore();
  }
  if (b.phase === "victory") {
    const age = t - 0.46,
      center = Math.min(224, 184 + (H - 710) * 0.44);
    if (age > 0 && age < 1.57) {
      ctx.save();
      ctx.globalAlpha = clamp((1.57 - age) * 4);
      for (let j = 0; j < 26; j++) {
        let z = 2.4 * j;
        ctx.fillStyle = ["#ffc528", "#d44b21", "#fff6a3"][j % 3];
        ctx.fillRect(
          180 + Math.sin(z) * 161 * age,
          center - Math.cos(z) * 82 * age + 74 * age * age,
          4,
          5,
        );
      }
      const pop = clamp(age * 4.8);
      paint(
        "d2",
        180,
        center,
        244 * pop,
        Math.min(108, 78 + (H - 710) * 0.36) * pop,
        false,
      );
      if (age > 0.16)
        label(
          s.openingComplete || b.stage === LAST_STAGE
            ? "Road complete"
            : "Victory",
          180,
          center + 10,
          s.openingComplete || b.stage === LAST_STAGE ? 23 : 30,
          "#ffe694",
          5,
        );
      ctx.restore();
    } else if (b.stage === 1 && age >= 1.57 && b.left > 1) {
      paint("i3", 180, center, 79);
      label("+5 Fuel", 180, center + 53, 21);
    }
  }
  rewindClock(t + subtick);
  if (
    (["reset", "victory", "vs"].includes(b.phase) && b.left < 0.82) ||
    b.time < 0.55
  ) {
    ctx.fillStyle =
      "rgba(12,9,19," +
      clamp(b.time < 0.55 ? 1 - b.time * 2 : (0.82 - b.left) * 2) +
      ")";
    ctx.fillRect(0, 0, 360, F + 86);
  }
}
