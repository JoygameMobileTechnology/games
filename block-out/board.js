"use strict";
const colors = [
  "#ff2520",
  "#24adff",
  "#ffcf0a",
  "#78f527",
  "#ac4aff",
  "#ff7715",
  "#ff3d96",
  "#006aff",
  "#00eed2",
  "#25cf11",
  "#fffcf9",
  "#89879c",
];
const tileMap = {},
  gateMap = {},
  brickCache = new Map();
for (let s of DATA.sprites) {
  if (s.tiles) tileMap[s.color] = Object.values(s.tiles).map((id) => names.indexOf(id));
  if (s.parts) gateMap[s.color + s.side] = s.parts;
}
const frameList = (prefix) =>
  names
    .map((name, i) => ({ name, i }))
    .filter((x) => x.name.startsWith(prefix) && /^\d+_/.test(x.name.slice(prefix.length)))
    .sort((a, b) => parseInt(a.name.slice(prefix.length)) - parseInt(b.name.slice(prefix.length)))
    .map((x) => x.i);
const rockets = frameList("rocket_frame_sprite_sheet_"),
  saucers = frameList("ufo_sprite_frames_");
function brick(p) {
  let key = p.color + ":" + p.cells;
  if (brickCache.size >= 60) brickCache.delete(brickCache.keys().next().value);
  if (brickCache.has(key)) return brickCache.get(key);
  let tiles = tileMap[p.color],
    has = (u, v) => p.cells.some(([x, y]) => u === x && v === y);
  // Each re-entrant corner has three face tiles plus a fourth edge
  // connection occupying the empty quadrant. Keep lower lips behind faces.
  const w = p.w * 96,
    h = p.h * 96;
  const underside = layer(w, h + 18, () => {
    for (const [x, y] of p.cells) {
      if (has(x, y + 1)) continue;
      for (const i of [-1, 0, 1]) {
        const tile = !i ? 23 : !has(x + i, y) ? 23 + i : has(x + i, y + 1) ? (i < 0 ? 26 : 25) : 23;
        draw(tiles[tile - 1], x * 96 + (i + 1) * 32, y * 96 + 85, 32, 24);
      }
    }
  });
  const face = layer(w, h, () => {
    for (let [x, y] of p.cells) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const side = i && !has(x + i, y) ? i : 0,
            edge = j && !has(x, y + j) ? j : 0;
          let tile = 5 + side + 3 * edge;
          if (i && j) {
            const diagonal = has(x + i, y + j);
            if (!edge && !side && !diagonal) {
              tile = j < 0 ? (i < 0 ? 13 : 14) : i < 0 ? 17 : 18;
              if (j < 0) draw(tiles[i < 0 ? 26 : 27], x * 96 + (1 + 2 * i) * 32, y * 96 - 32, 32, 32);
              else {
                // Cut just the rounded return from the corner lip. A full
                // shadow here would paint a solid shelf over the next face.
                const atX = (x + (i > 0 ? 1 : 0)) * 96,
                  atY = (y + 1) * 96;
                const lip = img(tiles[i > 0 ? 25 : 24]);
                const corner = layer(13, 12, (ctx) => {
                  ctx.drawImage(lip, i > 0 ? 0 : 24, 12, 8, 10, 0, 0, 13, 12);
                  ctx.globalCompositeOperation = "destination-in";
                  ctx.drawImage(lip, i > 0 ? 0 : 24, 26, 8, 6, 0, 0, 13, 12);
                });
                draw(corner, atX - (i < 0 ? 13 : 0), atY, 13);
              }
            } else if (diagonal && edge && !side) {
              tile = j < 0 ? (i < 0 ? 15 : 12) : i < 0 ? 19 : 16;
            } else if (diagonal && side && !edge) {
              tile = j < 0 ? (i < 0 ? 20 : 21) : i < 0 ? 10 : 11;
            }
          }
          draw(tiles[tile - 1], x * 96 + (i + 1) * 32, y * 96 + (j + 1) * 32, 32, 32);
        }
    }
    if (p.color !== 12)
      for (let [x, y] of p.cells)
        for (let i of [0, 1])
          for (let j of [0, 1]) draw(tiles[28], x * 96 + 6 + i * 44, y * 96 + 2 + j * 45, 51, 51);
  });
  let rim = layer(face.width + 24, face.height + 24, () => {
    for (let j = 0; j < 24; j++) {
      let t = (j * Math.PI) / 12;
      draw(face, 12 + 6 * Math.sin(t), 12 + 6 * Math.cos(t), face.width);
    }
    c.globalCompositeOperation = "source-in";
    rect(0, 0, face.width + 24, face.height + 24, "white");
  });
  const inner = layer(w, h, () => {
    draw(face, 0, 0, w);
    c.globalCompositeOperation = "source-in";
    rect(0, 0, w, h, "#fff8d9");
    c.globalCompositeOperation = "destination-out";
    draw(face, 3, 3, w - 6, h - 6);
  });
  const rest = layer(w + 24, h + 24, (ctx) => {
    ctx.shadowColor = "#08011bb0";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 4;
    draw(face, 12, 12, w);
  });
  const tint = layer(w, h, (ctx) => {
    draw(face, 0, 0, w);
    ctx.globalCompositeOperation = "source-in";
    rect(0, 0, w, h, "#090625");
  });
  const halo = {};
  for (const i of [1, 2]) {
    halo[i] = layer(w + 64, h + 64, (ctx) => {
      ctx.shadowBlur = 16;
      ctx.shadowColor = i === 2 ? "#54faff" : "#ffb307";
      draw(rim, 20, 20, rim.width);
    });
  }
  let art = { face, rim, underside, inner, rest, tint, halo };
  brickCache.set(key, art);
  return art;
}
function rail(g) {
  if (g.rail) return g.rail;
  if (g.gaps?.length) return (g.rail = contour(g));
  let w = g.w * 96,
    h = g.h * 96;
  return (g.rail = layer(w + 132, h + 156, () => {
    c.translate(66, 74);
    rect(0, -9, w, h + 9, "#141133");
    for (let i = 0; i < g.w; i++)
      for (let j = 0; j < g.h; j++) draw((i + j) % 2 ? 342 : 340, i * 96, j * 96 + 8, 96);
    for (let x = 0; x < w; x += 48) {
      draw(x === 0 ? 353 : x === w - 48 ? 359 : 336, x, -74, 48, 70);
      draw(x === 0 ? 344 : x === w - 48 ? 337 : 333, x, h, 48, 82);
      draw(354, x, -4, 48, 68);
    }
    for (let y = 8; y < h + 8; y += 48) {
      draw(y === h - 40 ? 357 : 341, -66, y, 66, 48);
      draw(y === h - 40 ? 345 : 334, w, y, 66, 48);
      draw(346, 0, y, 65, 48);
    }
    draw(348, -66, -74, 66, 82);
    draw(349, w, -74, 66, 82);
    draw(343, -66, h + 8, 66, 74);
    draw(338, w, h + 8, 66, 74);
  }));
}
function anchor(d) {
  let mid = d.start + d.span / 2;
  return [d.dx ? d.edge + d.dx * 0.34 : mid, d.dy ? d.edge + (d.dy < 0 ? -0.345 : 0.42) : mid - 0.03];
}
function door(d) {
  let g = game,
    [x, y] = anchor(d),
    s = layout().cell,
    len = d.span * s,
    parts = gateMap[d.color + d.side],
    age = g.fxAge - d.hit;
  let kick = age < 0.43 ? 0.2 * Math.sin(Math.PI * ease(age / 0.43)) : 0;
  const fx = cfg[13];
  const alpha =
    d.retire == null
      ? 1
      : 1 -
        curve(
          fx.GrayOutAnimationCurve,
          clamp((g.fxAge - d.retire - fx.GrayOutDelay) / fx.GrayOutFadeDuration),
        );
  fade(alpha, () =>
    group((x + kick * d.dx) * s, (y + kick * d.dy) * s, () => {
      if (d.dx) strip(parts.MainSprite, -0.35 * s, -len / 2 - 0.6, 0.7 * s, len + 1.2, 5, 5, true);
      else {
        strip(parts.MainSprite, -len / 2 - 0.6, -s * 0.43, len + 1.2, s * 0.72, 5);
        strip(parts.ThicknessSprite, -len / 2 - 0.6, s * 0.28, len + 1.2, s * 0.15, 5);
      }
      if (d.closed) {
        const u = g.fxAge - d.turn;
        group(
          0,
          0,
          () => at(art.obstacle_intro_flipdoor, 0, 0, len, s * 0.72),
          u < 0.2 ? ease(u / 0.2) : 1,
          d.dx ? Math.PI / 2 : 0,
        );
      } else if (d.ice || d.unlock > g.age) {
        const ice = cfg[16],
          t = g.fxAge - d.crack;
        const z = d.ice ? 1 : 1 - ease(t / 0.3);
        const pulse = t < ice.TextScaleDuration ? curve(ice.TextScaleCurve, t / ice.TextScaleDuration) : 0;
        group(
          0,
          0,
          () => {
            at(d.dx ? 320 : 321, 0, 0, d.dx ? 0.62 * s : len - 3, d.dx ? len - 3 : 0.69 * s);
            if (d.ice) {
              if (pulse > 0) fade(pulse * 0.5, () => at(184, 0, 0, 52));
              group(
                0,
                0,
                () => label(d.ice, 0, -1, Math.min(21, s * 0.5), s * 0.65, "#fff", "#184790"),
                ease(g.fxAge / ice.TextAppearScaleDuration) * (1 + 0.32 * pulse),
              );
            }
          },
          z,
        );
      } else {
        let a = img(parts.ArrowSprite);
        at(a, 0, d.dx ? 0 : -s * 0.074, (a.width * s) / 96, (a.height * s) / 96);
        if (d.star) at(art.icon_star, 0, 0, 0.57 * s);
        if (d.flip && g.fxAge - d.turn < 0.24) fade(1 - (g.fxAge - d.turn) / 0.24, () => at(184, 0, 0, s));
        if (age < fx.WhiteGlowAlphaDuration) {
          const light = curve(fx.DoorColors[d.color].WhiteGlowAlphaCurve, age / fx.WhiteGlowAlphaDuration);
          const seam = curve(fx.InnerGradientFadeCurve, clamp(age / fx.InnerGradientFadeDuration));
          // Rotate the same narrow seam and outer bloom with the mouth.
          group(
            0,
            0,
            () => {
              const edge = (d.dx ? 0.35 : d.dy < 0 ? 0.43 : 0.42) * s;
              c.globalCompositeOperation = "lighter";
              fade(light, () => {
                glow(0, -edge, len * 0.84, 23, colors[d.color]);
                at(350, 0, -edge, len, 2);
                glow(0, -edge, len * 0.68, 9, "#ffdcfb");
              });
              fade(seam, () => {
                glow(0, edge, len * 0.7, 13, colors[d.color]);
                glow(0, edge, len * 0.56, 6, "#ffffff");
                at(350, 0, edge, len - 2, 2.6);
                for (let k = 0; k < 21; k++) {
                  const t = (age * 4 + k * 0.618) % 1;
                  fade((1 - t) * 0.57, () => at(184, (k / 21 - 0.47) * len, edge + 12 * t, 2, 16 + 42 * t));
                }
              });
            },
            1,
            Math.atan2(d.dx, -d.dy),
          );
        }
      }
    }),
  );
}
function iceBurst(d, amount = 23, origin, hay = false) {
  let [x, y] = origin || anchor(d);
  for (let i = 0; i < amount; i++) {
    let angle = i * 2.4,
      r = 0.6 + Math.random();
    game.effects.push({
      x,
      y,
      vx: r * Math.sin(angle),
      vy: r * Math.cos(angle),
      size: 5 + Math.random() * 12,
      t: game.fxAge,
      angle,
      id: hay ? 429 + (i % 6) : 312 + (i % 8),
    });
  }
}
function burst(p, d, intake) {
  const g = game,
    base = { 0: 394, 2: 429, 5: 464, 7: 499, 9: 563, 10: 598, 11: 633 }[p.color];
  const count = d ? cfg[13]["Door" + Math.min(3, d.span) + "SizeBurstCountV2"] * 11 : intake ? 12 : 22;
  const along = d && (d.dx ? g.exit.y : g.exit.x);
  const breadth = d && (d.dx ? p.h : p.w);
  let seed = (p.id + 1) * 127 + g.n;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  for (let i = 0; i < count; i++) {
    let angle = rand() * 6.28,
      force = 0.45 + rand() * 1.35,
      x = p.x + p.w / 2,
      y = p.y + p.h / 2,
      vx = Math.cos(angle) * force,
      vy = Math.sin(angle) * force;
    if (intake) {
      x = intake.x;
      y = intake.y;
      vx *= 0.52;
      vy = 0.07 + Math.abs(vy) * 0.47;
    } else if (d) {
      const across = along + breadth * (0.04 + rand() * 0.92);
      const speed = 0.34 + 0.93 * rand();
      x = d.dx ? d.edge + d.dx * 0.67 : across;
      y = d.dy ? d.edge + (d.dy < 0 ? -0.77 : 0.82) : across;
      // Start at the moving lip so the first burst clears its recoil.
      x += 0.17 * d.dx;
      y += 0.17 * d.dy;
      vx = d.dx ? d.dx * speed : (rand() - 0.5) * 0.37;
      vy = d.dy ? d.dy * speed : (rand() - 0.5) * 0.37;
    }
    g.effects.push({
      x,
      y,
      vx,
      vy,
      gate: !!d,
      exit: d ? g.exit : null,
      t: g.fxAge + (intake ? 0 : rand() * (d ? 0.39 : 0.16)),
      lifetime: intake ? 0.23 : d ? 0.48 + rand() * 0.18 : 0.49,
      angle,
      size: d ? 5 + rand() * 8 : (3 + rand() * 7) * (intake ? 0.75 : 1),
      id: i % (d ? 7 : 4) === 0 ? 184 : base ? base + (i % 6) : tileMap[p.color][28],
    });
  }
}
function body(p, s, lift) {
  let g = game,
    { face, rim, underside, inner, rest, tint, halo } = brick(p),
    x = p.x,
    y = p.y,
    selected = p === drag?.p,
    a = g.cast,
    scale = 1,
    r = 0;
  if (selected) {
    x += drag.rx * 0.16 || 0;
    y += drag.ry * 0.16 || 0;
    const pick = clamp((g.age - drag.start) / cfg[12].OnSelectScaleDuration);
    scale = mix(1, cfg[12].OnSelectTargetScale.x, curve(cfg[12].OnSelectScaleCurve, pick));
    y -= 0.045 * ease(pick);
  } else if (p.seat) {
    let t = curve(cfg[12].SitMoveCurve, clamp((g.age - p.seat.t) / cfg[12].SitMoveDuration));
    x = mix(p.seat.x, x, t);
    y = mix(p.seat.y, y, t);
  }
  if (g.exit?.p === p) {
    let e = g.exit,
      t = g.age - e.start,
      b = cfg[12],
      snap = curve(b.SnapToDoorCurve, clamp(t / b.SnapToDoorDuration)),
      v = curve(b.MoveThroughDoorCurve, clamp((t - b.SnapToDoorDuration) / b.MoveThroughDoorDuration));
    x = mix(x, e.x, snap) + v * e.d.dx * (p.w + b.AdditionalBlockExitOffset);
    y = mix(y, e.y, snap) + v * e.d.dy * (p.h + b.AdditionalBlockExitOffset);
  }
  if (g.age - p.born < 0.29) {
    const t = clamp((g.age - p.born) / 0.29);
    scale *= 0.12 + 0.88 * ease(t) + 0.1 * Math.sin(Math.PI * t);
    if (p.from) {
      let [dx, dy] = dir[p.from];
      x += dx * 0.48 * (1 - ease(t));
      y += dy * 0.48 * (1 - ease(t));
    }
  }
  if (g.age - p.bump < 0.2) x += 0.055 * Math.sin((g.age - p.bump) * 90);
  if (lift) {
    x = lift.x - p.w / 2;
    y = lift.y - p.h / 2;
    scale = lift.scale;
    r = lift.angle;
  } else if (a?.hit && a.p === p)
    scale =
      1 -
      curve(cfg[12].RocketHitScaleCurve, clamp((g.age - a.start - a.dur) / cfg[12].RocketHitScaleDuration));
  group(
    (x + p.w / 2) * s,
    (y + p.h / 2) * s - 0.85,
    () => {
      let lx = -p.w * 48,
        ly = -p.h * 48 - 2;
      const aiming = target && !modal,
        focus = aiming ? g.focus : a?.p,
        mode = aiming ? target : a?.i,
        chosen = focus && (mode === 2 ? p.color === focus.color : p === focus);
      if (selected || g.exit?.p === p || lift || (a?.hit && a.p === p)) draw(underside, lx, ly, face.width);
      if (aiming || chosen) {
        const pulse = Math.sin(g.age * 7) * 0.08;
        fade(chosen ? 0.95 : focus ? 0.07 : 0.35 + pulse, () => {
          draw(halo[mode], lx - 32, ly - 32, halo[mode].width);
        });
      }
      if (selected) {
        c.shadowColor = "#fff";
        c.shadowBlur = 12;
        draw(rim, lx - 12, ly - 12, rim.width);
        c.shadowBlur = 0;
        c.shadowColor = "#08011bb0";
        c.shadowBlur = 12;
        c.shadowOffsetY = 8;
        draw(face, lx, ly, face.width);
        c.shadowColor = "transparent";
      } else draw(rest, lx - 12, ly - 12, rest.width);
      if (g.grid) marks(p, lx, ly);
      if (focus && !chosen) fade(aiming ? 0.33 : 0.25 * dim, () => draw(tint, lx, ly, face.width));
      if (aiming || chosen)
        fade(chosen ? 1 : focus ? 0.06 : 0.54 + 0.18 * Math.sin(g.age * 7), () =>
          draw(inner, lx, ly, face.width),
        );
      if (chosen)
        fade(a?.hit ? 0.78 : 0.19 + 0.08 * Math.sin(g.age * 14), () =>
          draw(rim, lx - 12, ly - 12, rim.width),
        );
    },
    (scale * s) / 96,
    r,
  );
}
// Sample once per frame so a beam cannot detach from its brick, even across the rail.
function lifting(a) {
  const lifts = new Map();
  if (a?.i !== 2) return lifts;
  const end = intakePoint(),
    b = cfg[12],
    elapsed = game.age - a.start;
  for (let k = a.taken; k < a.lifts.length; k++) {
    const { piece: p, start } = a.lifts[k],
      t = elapsed - start;
    if (t < 0) break;
    const u = curve(b.UfoMoveCurve, clamp(t / b.UfoMoveDuration));
    lifts.set(p, {
      x: mix(p.x + p.w / 2, end.x, u),
      y: mix(p.y + p.h / 2, end.y, u),
      scale: (1 - u) * (1 - curve(b.UfoScaleCurve, clamp(t / b.UfoScaleDuration))),
      angle:
        ((curve(b.UfoMoveRotationCurve, clamp(t / b.UfoMoveRotationDuration)) *
          b.UfoMoveRotationTarget.z *
          Math.PI) /
          180) *
        (p.x < end.x ? 1 : -1),
      intensity: ease(t / 0.07) * (1 - u),
    });
  }
  return lifts;
}
function playfield() {
  let g = game,
    { cell: s, x, y } = layout(),
    w = g.w * s,
    h = g.h * s;
  const lifts = lifting(g.cast);
  let offset = 360 * (1 - ease(g.age / (g.auto ? 0.35 : 0.4)));
  if (g.won && g.n < 4) offset = -360 * clamp((g.age - g.clear - 1.26) / 0.23) ** 2;
  let shakeX = 0,
    shakeY = 0;
  if (g.shake) {
    const ufo = g.shake.type === 2,
      settings = cfg[g.shake.type === 0 ? 17 : ufo ? 19 : 18],
      prop = (k) => settings[(ufo ? "Ufo" : "") + "CameraShake" + k],
      u = clamp((g.fxAge - g.shake.start) / prop("Duration")),
      r = prop("Strength") * s * (ufo ? 0.16 : 0.34) * (1 - u) ** 2,
      angle = u * Math.PI * prop("Vibrato");
    shakeX = r * Math.sin(angle);
    shakeY = r * Math.cos(angle * 0.71);
  }
  group(x + offset + shakeX, y + shakeY, () => {
    c.shadowColor = "#090629b0";
    c.shadowBlur = 28;
    c.shadowOffsetX = 11;
    c.shadowOffsetY = 20;
    draw(rail(g), -0.6875 * s, -0.771 * s, w + 1.375 * s);
    c.shadowColor = "transparent";
    c.shadowOffsetX = c.shadowOffsetY = 0;
    let m = drag && gate(drag.p, 1.75);
    if (m) {
      let [u, v] = anchor(m.d);
      glow(u * s, v * s, 70, 70, colors[m.d.color]);
      for (let i = 0; i < 14; i++) {
        let z = (g.age * 3 + i * 0.16) % 1;
        fade(1 - z, () =>
          at(
            184,
            (u - m.d.dy * Math.sin(i) * 0.43 - m.d.dx * z) * s,
            (v + m.d.dx * Math.sin(i) * 0.43 - m.d.dy * z) * s,
            m.d.dx ? 28 : 2,
            m.d.dx ? 2 : 28,
          ),
        );
      }
    }
    foreground(g, s, false);
    clip(-4, -7, w + 8, h + 8, () => {
      for (const p of g.blocks) {
        if (p === drag?.p || p === g.exit?.p || lifts.has(p) || (g.cast?.hit && g.cast.p === p)) continue;
        draw(brick(p).underside, p.x * s, (p.y - 2 / 96) * s - 0.85, p.w * s);
      }
      for (let p of [...g.blocks].sort((a, b) => a.y - b.y))
        if (p !== drag?.p && p !== g.exit?.p && !lifts.has(p)) body(p, s);
      if (drag) body(drag.p, s);
    });
    if (g.exit) {
      const d = g.exit.d,
        l = d.dx < 0 ? d.edge : 0,
        r = d.dx > 0 ? d.edge : g.w,
        top = d.dy < 0 ? d.edge : 0,
        bot = d.dy > 0 ? d.edge : g.h;
      clip((l - 0.2) * s, (top - 0.14) * s, (r - l + 0.4) * s, (bot - top + 0.35) * s, () =>
        body(g.exit.p, s),
      );
    }
    function particles(behind) {
      for (let e of g.effects) {
        if (!!e.gate !== behind) continue;
        let u = (g.fxAge - e.t) / (e.lifetime ?? 0.49);
        if (u < 0 || u > 1) continue;
        fade(1 - u ** 4, () =>
          group(
            (e.x + e.vx * u) * s,
            (e.y + e.vy * u + (e.gate ? 0.09 : 0.38) * u * u) * s,
            () => at(e.id, 0, 0, e.size),
            e.gate ? 1 - u ** 3 : 1,
            e.angle + u * 8,
          ),
        );
      }
    }
    particles(true);
    g.doors.forEach(door);
    foreground(g, s, true);
    flyingKeys(g, s);
    if (g.cast?.i === 2) group(-x, -y, () => flight(g.cast, s, x, y));
    if (lifts.size) {
      const end = intakePoint();
      for (const pose of lifts.values()) {
        fade(0.75 * pose.intensity, () => {
          c.save();
          c.shadowBlur = 12;
          c.shadowColor = "#4beaff";
          c.strokeStyle = "#93fbff";
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(end.x * s, end.y * s);
          c.lineTo(pose.x * s, pose.y * s);
          c.stroke();
          glow(pose.x * s, pose.y * s, s * 0.91, s * 0.91, "#85fcff");
          c.restore();
        });
      }
      for (const [piece, pose] of lifts) body(piece, s, pose);
    }
    particles(false);
    let red = g.blocks.find((p) => p.id === 0);
    if (g.n === 1 && red && !drag && !g.exit && !target && !g.cast && g.age > 0.4) {
      let t = (g.age - 0.4) % 1.65,
        tx = (red.x + 1) * s,
        ty = mix((red.y + 1) * s, -0.28 * s, ease((t - 0.38) / cfg[2]._handMoveDuration));
      fade(Math.min(t / cfg[2]._handFadeInDuration, (1.36 - t) / 0.3), () => {
        if (t < 0.52) fade(1 - t / 0.52, () => at(139, tx, ty, 24 + t * 50));
        at(138, tx + 21, ty + 40, 61);
      });
    }
  });
  if (g.cast?.i === 1) flight(g.cast, s, x, y);
}
function flight(a, s, x, y) {
  let t = game.age - a.start,
    u = clamp(t / a.dur),
    p = a.p,
    tx = x + (p.x + p.w / 2) * s,
    ty = y + (p.y + p.h / 2) * s;
  if (a.i === 1) {
    const config = cfg[18],
      v = curve(config.RocketBezierSpeedCurve, u),
      side = tx < 180 ? 1 : -1,
      start = H - 90,
      path = (a, b, c, d) =>
        a * (1 - v) ** 3 + 3 * b * v * (1 - v) ** 2 + 3 * c * v * v * (1 - v) + d * v ** 3,
      tangent = (a, b, c, d) => (b - a) * (1 - v) ** 2 + 2 * (c - b) * v * (1 - v) + (d - c) * v * v,
      xs = [180, 180 + side * 38, 180 + side * 153, tx],
      ys = [start, start - 169, ty - 186, ty],
      px = path(...xs),
      py = path(...ys),
      angle = Math.atan2(tangent(...xs), -tangent(...ys)),
      scale = ease(u * 10) * mix(1, config.RocketTargetScale.x, curve(config.RocketScaleCurve, u)),
      offset = -config.ShadowOffsetValue * s * curve(config.ShadowOffsetCurve, u),
      sprite = rockets[Math.min(rockets.length - 1, Math.floor(u * rockets.length))];
    if (!a.hit) {
      fade(0.28, () =>
        group(
          px + offset * 0.18,
          py + offset,
          () => {
            c.filter = "brightness(0) blur(3px)";
            at(sprite, 0, 0, 44);
          },
          scale,
          angle,
        ),
      );
      group(
        px,
        py,
        () => {
          glow(0, 25, 19, 40, "#ffa528");
          at(sprite, 0, 0, 44);
        },
        scale,
        angle,
      );
    } else {
      const hit = clamp((t - a.dur) / cfg[12].RocketHitScaleDuration);
      fade(1 - hit, () => {
        glow(tx, ty, 98, 98, "#fff9be");
        at(184, tx, ty, 55 + hit * 135);
      });
    }
  } else {
    const end = intakePoint(),
      v = ease(t / a.lifts[0].start),
      px = mix(262, x + end.x * s, v),
      py = mix(H - 78, y + end.y * s + 8, v),
      punch = cfg[19],
      age = t - (a.pulse ?? -1),
      hit = clamp(1 - age / punch.UfoHitPunchDuration),
      recoil =
        Math.sin((age * Math.PI * punch.UfoHitVibrato) / punch.UfoHitPunchDuration) *
        hit *
        hit *
        punch.UfoHitPunchPosition.y *
        s *
        0.32,
      departure = clamp((t - a.dur) / punch.UfoHitPunchDuration),
      frame = Math.floor(t * 40),
      // Frames 0–9 include the dome. 10–24 show the rotating open hatch.
      sprite =
        departure > 0
          ? Math.floor(10 * (1 - departure))
          : frame < 10
            ? frame
            : 10 + ((frame - 10) % (saucers.length - 10));
    group(
      px,
      py - recoil,
      () => {
        glow(0, 10, 60 + 14 * hit, 39 + 8 * hit, "#76fbff");
        at(saucers[sprite], 0, 0, 88);
        if (hit) fade(hit, () => at(184, 0, -9, 42));
      },
      (1 - departure ** 2) * ease(t / 0.1) * Math.min(1, (y - 107) / 84),
    );
  }
}
// FreezeTime_Icon_New faces left. Mirror before banking to keep the tank on top.
// Take tmx4o6hlqa94976. The visual impact is delayed, protection starts at debit.
function freezeFlight(g) {
  const hit = freezeImpact(),
    t = g.age - g.frost,
    dt = t - hit;
  if (!(t >= 0 && dt < 0.79)) return;
  const enter = ease((t - 0.16) / 0.42),
    leave = clamp((t - 1.22) / 0.48) ** 2;
  const aim = ease((t - 0.76) / 0.22),
    kick = clamp((t - 0.92) / 0.24);
  const x = mix(-22, 97, enter) - aim * 46 - leave * 87,
    y =
      H -
      188 +
      (1 - enter) * 347 +
      15 * Math.sin(clamp((t - 0.4) / 0.4) * Math.PI) -
      aim * 40 +
      kick * 26 +
      leave * 330;
  const angle = -0.94 - aim * 0.36 + 0.16 * Math.sin(kick * Math.PI);
  group(x, y, () => at(extra.cannon, 0, 0, 188), -1, angle, 1);
  const travel = 0.38,
    u = (dt + travel) / travel;
  if (u < 0) return;
  const shot = (v) => [mix(67, 180, v) + 10 * Math.sin(Math.PI * v), mix(H - 302, 91, v)];
  group(0, 0, () => {
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 135; i++) {
      let lag = ((i % 27) / 27) * 0.84,
        v = u - lag;
      if (v < 0 || v > 1) continue;
      const [a, b] = shot(v),
        drift = 5 + lag * 39;
      fade((1 - lag) * 0.86, () =>
        at(
          [312, 313, extra.snow, extra.orb][i % 4],
          a + Math.sin(i * 43) * drift,
          b + Math.cos(i * 12) * drift,
          i % 4 === 2 ? 49 : 12 + (i % 11),
        ),
      );
    }
    if (dt >= 0) {
      let v = clamp(dt / 0.4);
      fade((1 - v) ** 2, () => at(extra.mist, 180, 91, 214, 130));
      for (let i = 0; i < 80; i++) {
        let a = i * 2.4,
          r = (19 + ((i * 17) % 85)) * ease(v * 1.6);
        fade(1 - v ** 1.25, () =>
          at(
            [312, 313, extra.splash, extra.snow][i % 4],
            180 + r * Math.cos(a),
            90 + r * 0.58 * Math.sin(a) + v * v * 44,
            12 + (i % 19),
          ),
        );
      }
    }
  });
  if (u <= 1) {
    const [a, b] = shot(u);
    group(
      a,
      b,
      () => {
        at(extra.orb, 0, 0, 56, 58);
        at(extra.chip, 0, 6, 52);
        fade(0.6, () => at(extra.splash, -9, -15, 24));
      },
      ease(u * 5),
      u * 5,
    );
  }
}
function clockFace(g) {
  const cfgTimer = cfg[1],
    intro = g.manual ? clamp((g.age - 0.55) / cfgTimer._timeScaleDuration) : 1;
  const since = g.age - g.frost - freezeImpact(),
    frozen = g.freeze > 0 && since >= 0;
  if (frozen) fade(Math.min(1, g.freeze), () => at(extra.mist, 180, 91, 208, 118));
  fade(intro, () => {
    well(119, 180, 90, 102, 34, 55);
    const alert = g.age - g.alert;
    if (alert < 0.95)
      fade(Math.min((alert - 0.13) / 0.43, (0.95 - alert) / 0.37), () => well(118, 180, 90, 102, 34, 32));
    at(117, 147, 89, 18);
  });
  const tail = g.won && g.n < 4 ? Math.max(0, g.age - g.clear - g.freeze) : 0;
  if (frozen)
    group(
      180,
      62,
      () => {
        const width = Math.max(3, (88 * g.freeze) / W.timeFreezeDurationAsSeconds);
        well(123, 0, 0, 100, 16, 20, 17);
        well(122, -43 + width / 2, 0, width, 9, 18);
        at(121, -46, 0, 18);
      },
      ease(since / 0.16),
    );
  group(
    192,
    89,
    () => label(mmss(Math.max(0, g.time - tail - 1e-8)), 0, 0, 24.5, 65, "#fff7e5", "#09051a"),
    mix(cfgTimer._fromScale, 1, ease(intro)),
  );
}
function hud() {
  let g = game;
  rect(0, 0, 360, H, grad(0, H, "#191839", "#242152", "#252354", "#242150", "#191839"));
  at(116, 180, H / 2, 267, H);
  if (g.freeze > 0) {
    const f = cfg[17];
    const rise = curve(f.BorderFadeInCurve, clamp((g.age - g.frost - f.Delay) / f.BorderFadeInDuration));
    const fall = curve(f.BorderFadeOutCurve, clamp(1 - g.freeze / f.BorderFadeOutDuration));
    fade(0.83 * rise * (1 - fall), () => draw(311, 0, 0, 360, H));
  }
  const tray = layout(),
    railTop = tray.y - 0.771 * tray.cell,
    lift = dim * Math.max(0, 163 - railTop),
    gap = railTop - (107 - lift),
    fit = clamp(gap / 78, 0.72, 1);
  let cw = stress ? 119 - Math.min(20, lift * 2) : 73;
  well(125, 22 + cw / 2, 49, cw, 22, 17, 26);
  at(124, 30, 49, 23);
  label(money(), 32 + cw / 2, 49, 17, cw - 27, "#ada5ff");
  well(130, 302, 49, 78, 22, 25);
  label(stress ? "Başlangıç " + g.n : "Level " + g.n, 302, 49, 17, 70, "#ada5ff");
  if (g.age - g.add < 0.75)
    fade((1 - dim) * (1 - (g.age - g.add) / 0.75), () =>
      label("+" + (g.addTime || 30) + " sec", 180, 139 - 35 * (g.age - g.add), 22),
    );
  for (let i = 0; i < 2; i++) {
    let x = i ? 318 : 42;
    button(
      x,
      90,
      48,
      48,
      () => showModal(i ? "pause" : "retry"),
      () => {
        at(127, x, 90, 50);
        at(128, x, 90, 44);
        at(i ? 129 : 126, x, 89, i ? 18 : 24);
      },
    );
  }
  const booster = (i) => {
    let x = 98 + 82 * i,
      y = H - 74 + (g.auto ? 0 : 90 * (1 - ease(g.age / 0.32))) - (g.aim === i && i ? dim * 12 : 0);
    button(
      x,
      y,
      72,
      79,
      () => tool(i),
      () => {
        at(131, x, y, 70);
        at(134, x, y, 63);
        let fire = i === 0 ? g.age - g.frost : 10;
        group(
          x,
          y - 2,
          () => at(135 + i, 0, 0, [48, 42, 48][i]),
          1 + (fire < 0.65 ? 0.14 * Math.sin(fire * 5) : 0),
          0,
        );
        if (save.tools[i]) {
          at(133, x + 25, y + 28, 27);
          label(save.tools[i], x + 25, y + 28, 15, 18, "white", "#740117");
        } else {
          well(132, x, y + 28, 64, 21, 21);
          at(124, x - 23, y + 28, 22);
          label(prices[i], x + 9, y + 28, 15, 42, "#20145e", null);
        }
      },
    );
  };
  for (let i = 0; i < 3; i++) if (!dim || g.aim !== i) booster(i);
  fade(dim, () => rect(0, 0, 360, H, "#000019bc"));
  if (!["pause", "quit"].includes(modal)) group(0, -lift, () => clockFace(g));
  if (g.rank)
    label(g.rank === 1 ? "Hard" : "Super Hard", 180, 48, 16, 113, g.rank === 1 ? "#ffcb65" : "#ff708b");
  playfield();
  if (g.freeze > 0) freezeFlight(g);
  if (dim) {
    if (target) hits = [];
    booster(g.aim);
    fade((dim - 0.48) / 0.52, () => {
      const mid = railTop - Math.min(62, gap / 2);
      title(g.aim === 1 ? "Rocket" : "UFO", 180, mid - 15 * fit, 29 * fit, 260);
      label(
        "Select a " + (g.aim === 1 ? "block" : "color") + " to eliminate",
        180,
        mid + 17 * fit,
        Math.max(16, 20 * fit),
        330,
        "#ffcf41",
      );
    });
  }
}
