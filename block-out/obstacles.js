"use strict";
const paints = "Red Blue Yellow Green Purple Orange Pink DarkBlue Turquoise DarkGreen White Black".split(" ");
const shapes = [
  "",
  "0",
  "01",
  "012",
  "03",
  "0134",
  "134",
  "034",
  "014",
  "013",
  "036",
  "13457",
  "0124",
  "0346",
  "1345",
  "1347",
  "0367",
  "1467",
  "0123",
  "0125",
  "0147",
  "0136",
  "2345",
  "0345",
];
function shapeIndex(p) {
  return p.cells.length === 9
    ? 28
    : shapes.indexOf(
        p.cells
          .map(([x, y]) => y * 3 + x)
          .sort()
          .join(""),
      );
}
function centerOf(p) {
  const x = p.w / 2,
    y = p.h / 2;
  if (p.w * p.h === p.cells.length) return [x, y];
  let best = Infinity,
    at;
  for (let [i, j] of p.cells) {
    const v = Math.hypot(i + 0.5 - x, j + 0.5 - y);
    if (v < best) {
      at = [i + 0.5, j + 0.5];
      best = v;
    }
  }
  return at;
}
function marks(p, left, top) {
  const w = p.w * 96,
    h = p.h * 96,
    k = shapeIndex(p);
  const [u, v] = centerOf(p),
    x = left + 96 * u,
    y = top + 96 * v,
    g = game;
  const color = paints[p.color].toLowerCase().replace("turquoise", "turqoise");
  if (p.layers?.length) {
    const layer = art["layer" + p.color + "_" + k];
    if (layer) {
      draw(brick({ ...p, color: p.layers[0] }).face, left, top, w, h);
      draw(layer, left, top, w, h);
    } else
      for (let [i, j] of p.cells)
        draw(
          brick({ color: p.layers[0], cells: [[0, 0]], w: 1, h: 1 }).face,
          left + i * 96 + 20,
          top + j * 96 + 20,
          56,
        );
    if (p.layers.length > 1) {
      for (let i = 1; i < p.layers.length; i++)
        at(tileMap[p.layers[i]][28], x + 28 * (i - p.layers.length / 2), y, 38);
    }
  }
  if (p.axis) {
    const length = p.axis === 1 ? p.w : p.h,
      horizontal = p.axis === 1;
    const a =
      art["arrow_0" + Math.min(length, 3) + (horizontal ? "_horizontal_" : "_vertical_") + color] ||
      art.obstacle_intro_arrow;
    at(a, x, y, horizontal ? w * 0.78 : 48, horizontal ? 48 : h * 0.78);
  }
  if (p.star)
    for (let [i, j] of p.cells)
      at(art["star_" + color] || art.icon_star, left + i * 96 + 48, top + j * 96 + 46, 72);
  if (p.frost) {
    const a = art["ice" + k + "Front"];
    if (a && !p.moving) fade(0.94, () => draw(a, left, top, w, h));
    else
      for (let [i, j] of p.cells)
        draw(p.moving ? art.Moving_front : art.ice1Front, left + i * 96, top + j * 96, 96);
    const t = g.fxAge - p.crack;
    if (t < 0.3) fade(0.58 * (1 - t / 0.3), () => at(184, x, y, 159));
    group(
      x - (p.bomb ? 9 : 0),
      y + (p.bomb ? 13 : 0),
      () => label(p.frost, 0, 0, 53, 81, "white", p.moving ? "#873e09" : "#125096"),
      t < 0.3 ? 1 + 0.24 * Math.sin(t * 10.47) : 1,
    );
  }
  if (p.key || p.boxKey) {
    const gem = art[p.gem + "_Gem"];
    at(gem || art.obstacle_intro_lockandkey, x, y, 73 + 3 * Math.sin(g.age * 4));
    fade(Math.max(0, Math.sin(g.age * 3)) ** 7, () => at(184, x - 14, y - 13, 31));
  }
  if (p.lock) {
    at(art[p.gem + "_Lock"] || art.lock_whole, x, y - 5, 80);
    if (p.keys?.length > 1) label(p.keys.length, x, y + 7, 33);
  }
  if (p.bomb != null) {
    const dormant = p.frost || p.lock;
    const urgent = !dormant && p.bomb < 10;
    group(
      x + (dormant ? 22 : 0),
      y - (dormant ? 23 : 0),
      () => {
        if (urgent) glow(0, 0, 94, 94, "#ff1900");
        at(art.bomb_v2, 0, 0, 91);
        at(art.bomb_v2_count, 0, 0, 57);
        label(
          Math.ceil(p.bomb),
          0,
          0,
          dormant ? 43 : 36,
          60,
          dormant ? "#b4eaff" : urgent ? "#ffdc77" : "#fff",
        );
      },
      dormant ? 0.56 : bombPop(p) * (1 + (urgent ? 0.07 : 0.02) * Math.sin(g.age * (urgent ? 15 : 5))),
    );
  }
  if (g.age - p.revived < 0.75)
    fade(1 - (g.age - p.revived) / 0.75, () =>
      label("+30", x, y - 40 - 48 * (g.age - p.revived), 36, 85, "#aeff85"),
    );
  if (p.bonus || p.power) {
    const rocket = p.power === 1;
    glow(x, y, 77, 77, "#fff289");
    if (rocket) at(art.lightball_rocket1, x, y, 82);
    else {
      at(art.Prelevel_Booster_Icon_Duration, x, y, 61);
      label("+" + (p.bonus || preConfig.preBoosterDurationLightBallTime), x, y, 32, 68);
    }
  }
}
function contour(g) {
  return layer(g.w * 96 + 132, g.h * 96 + 156, () => {
    c.translate(66, 74);
    const floor = (x, y) => g.floor.has(cellKey(x, y));
    for (let [x, y] of g.grid) draw((x + y) % 2 ? 342 : 340, x * 96, y * 96, 96, 103);
    for (let [i, j] of g.grid) {
      let x = i * 96,
        y = j * 96;
      if (!floor(i, j - 1)) {
        draw(336, x, -74 + y, 97, 75);
        draw(354, x, y, 96, 68);
      }
      if (!floor(i, j + 1)) draw(333, x, y + 96, 97, 82);
      if (!floor(i - 1, j)) {
        draw(341, x - 66, y - 1, 66, 105);
        draw(346, x, y, 65, 96);
      }
      if (!floor(i + 1, j)) draw(334, x + 96, y - 1, 66, 105);
    }
    for (let [i, j] of g.grid)
      for (let dx of [-1, 1])
        for (let dy of [-1, 1]) {
          if (floor(i + dx, j) || floor(i, j + dy) || floor(i + dx, j + dy)) continue;
          draw(
            dy === 1 ? (dx < 0 ? 343 : 338) : dx < 0 ? 348 : 349,
            i * 96 + (dx < 0 ? -66 : 96),
            j * 96 + (dy < 0 ? -74 : 104),
            66,
            82,
          );
        }
  });
}
function rectCells(cs) {
  let x = Math.min(...cs.map((t) => t[0])),
    y = Math.min(...cs.map((t) => t[1]));
  return [x, y, 1 + Math.max(...cs.map((t) => t[0])) - x, 1 + Math.max(...cs.map((t) => t[1])) - y];
}
function foreground(g, s, over) {
  if (!g.grid) return;
  if (!over)
    for (const q of g.queues)
      if (q.kind === "EMS" && q.pieces.length) {
        for (let [x, y] of q.cells) draw(art.elevator_innerwall, x * s, y * s, s);
        for (let p of q.pieces)
          for (let [x, y] of p.cells)
            fade(0.68, () =>
              draw(
                art[paints[p.color] + "ElevatorCell"] || art.GeneratorCell || 342,
                (p.x + x) * s,
                (p.y + y) * s,
                s,
              ),
            );
      }
  for (let b of g.panels) {
    const t = g.fxAge - b.gone;
    if (t >= 0.52 || !b.cells.length) continue;
    if (b.kind === "CBMS") continue;
    const cover = covers(b);
    if (over !== !!(cover || b.kind === "IMS")) continue;
    const [x, y, w, h] = rectCells(b.cells),
      col = paints[b.color],
      mid = (x + w / 2) * s,
      cy = (y + h / 2) * s;
    const alpha = b.gone == null ? 1 : 1 - ease(t / 0.34);
    const [bx, by] = centerCell(b.cells);
    if (cover) {
      const box = b.kind === "BKMS";
      clip(x * s, y * s, w * s, h * s * alpha, () => {
        for (let [i, j] of b.cells) {
          const base = box ? art.PurpleCurtain : col ? art[col + "Curtain"] : art.RedCurtain;
          for (let strip = 0; strip < 2; strip++)
            draw(base, (i + strip * 0.5) * s, j * s, 0.5 * s + 0.3, s + 0.4);
          if (!b.area.has(cellKey(i, j + 1)))
            draw(box ? art.keycurtain_back : art.curtain_thickness, i * s, (j + 0.88) * s, s, 0.17 * s);
        }
        c.save();
        c.beginPath();
        for (const [i, j] of b.cells) c.rect(i * s, j * s, s + 0.4, s + 0.2);
        c.clip();
        fade(0.105, () => draw(art.crescent_pattern, x * s, y * s, w * s, h * s));
        draw(art.curtain_shadow, x * s, y * s, w * s, h * s);
        c.restore();
        const bump = g.fxAge - b.hit;
        group(
          bx * s,
          by * s,
          () => {
            at(
              box ? art[b.gem + "_Lock"] : col ? art[col + "NumberCurtainUI"] : art.curtain_number_ui,
              0,
              0,
              s * 1.12,
            );
            label(box ? b.keys.length : b.count, 0, 0, s * 0.62, s * 0.88);
          },
          bump < 0.3 ? 1 + 0.19 * Math.sin(bump * 10.47) : 1,
        );
      });
    } else if (b.kind === "CIWMS") {
      brickWall(b, s, t, bx, by);
    } else if (b.kind === "IWMS") {
      const p = (b.p ??= { w, h, color: b.color ?? 12, cells: b.cells.map(([u, v]) => [u - x, v - y]) });
      fade(alpha, () => {
        draw(brick(p).underside, x * s, (y - 0.04) * s, w * s);
        draw(brick(p).face, x * s, (y - 0.04) * s, w * s);
      });
    } else if (b.kind === "CCMS") {
      const name = (col[0].toLowerCase() + col.slice(1)).replace("turquoise", "turqoise");
      for (let [i, j] of b.cells) {
        draw(art[name + "ColorCell"] || art.yellowColorCell, i * s, j * s, s);
        fade(0.35 + 0.19 * Math.sin(g.age * 4), () =>
          at(
            art[name.toLowerCase().replace("turqoise", "turqois") + "_light"] || art.yellow_light,
            (i + 0.5) * s,
            (j + 0.5) * s,
            s * 0.43,
          ),
        );
      }
    } else if (b.kind === "IMS") {
      for (let [i, j] of b.cells)
        at(art["ivy_top_top-" + (1 + (Math.abs(i + j) % 2))], (i + 0.5) * s, (j + 0.5) * s, s * 1.08);
    } else {
      for (let [i, j] of b.cells) {
        const base = i === b.origin[0] && j === b.origin[1];
        if (base) draw(w > h ? art.grinder_htop : art.grinder_v, i * s, j * s, s, s);
        else
          group(
            (i + 0.5) * s,
            (j + 0.5) * s,
            () => {
              const gem = col && art[col.toLowerCase().replace("turquoise", "turqoise") + "_htop"];
              const im = img(gem || art.emerald_up);
              let offset = ((i + j) * Math.floor(im.width / 10)) % Math.max(1, im.width - 97);
              c.drawImage(im, Math.abs(offset), 0, 96, im.height, -s * 0.505, -s * 0.38, s * 1.01, s * 0.76);
            },
            1,
            w > h ? 0 : Math.PI * 0.5,
          );
      }
    }
  }
  if (!over) return;
  for (let q of g.queues) {
    if (q.kind === "EMS") continue;
    const elapsed = g.fxAge - q.last;
    if (!q.pieces.length && elapsed > 0.32) continue;
    const [i, j] = q.at,
      [dx, dy] = dir[q.side],
      len = q.size || 3;
    const x = q.size ? i + 0.5 + (Math.abs(dy) * (len - 1)) / 2 : dx ? i + (dx > 0 ? 0.32 : 0.68) : i + 1.5;
    const y = q.size ? j + 0.5 - (Math.abs(dx) * (len - 1)) / 2 : dy ? j + (dy > 0 ? 0.32 : 0.68) : j - 0.5;
    group(
      x * s,
      y * s,
      () => {
        at(art.generator_up, 0, 0, s * len, s * (q.size ? 1 : 0.87));
        const next = q.pieces[0];
        if (next) at(tileMap[next.color][28], -0.7 * s, 0, s * 0.62);
      },
      q.pieces.length ? 1 : 1 - ease(elapsed / 0.32),
      Math.atan2(dx, -dy),
    );
    if (q.pieces.length) label(q.pieces.length, x * s, y * s, s * 0.45, s * 0.75);
  }
  for (const p of g.blocks)
    if (p.link && !p.hidden && p !== g.exit?.p)
      for (const q of partners(p))
        if (p.id < q.id && q !== g.exit?.p) {
          let best = Infinity,
            loc;
          for (let [i, j] of p.cells)
            for (let [a, b] of q.cells) {
              const x = q.x + a - p.x - i,
                y = q.y + b - p.y - j;
              if (Math.hypot(x, y) < best) {
                best = Math.hypot(x, y);
                loc = [p.x + i + 0.5 + x / 2, p.y + j + 0.5 + y / 2, Math.atan2(y, x)];
              }
            }
          if (best < 1.1) group(loc[0] * s, loc[1] * s, () => at(art.kb_chain, 0, 0, s * 0.64), 1, loc[2]);
        }
}
function brickWall(b, s, t, bx, by) {
  const prefix = "wall" + b.color + "_";
  for (let [k, [i, j]] of b.cells.entries()) {
    const rel = clamp((t - k * 0.025) / 0.25);
    const scale = b.gone == null ? 1 : 1 - rel * rel;
    const right = b.area.has(cellKey(i + 1, j)),
      left = b.area.has(cellKey(i - 1, j));
    const rows = [
      [left ? "CenterJoint5" : "TopLeftCorner1", "Brick2", right ? "Brick2" : "TopRightCorner3"],
      [left ? "Brick2" : "LeftCap4", "CenterJoint5", right ? "Brick2" : "RightCap6"],
      [
        left ? "CenterJoint5" : "BottomLeftAligned7",
        "BottomBrick8",
        right ? "BottomBrick8" : "BottomRightAligned9",
      ],
    ];
    group(
      (i + 0.5) * s,
      (j + 0.5) * s,
      () => {
        draw(art[prefix + "ShadowMiddle11"], -s / 2, 0.42 * s, s, 0.14 * s);
        rows.forEach((row, r) =>
          row.forEach((tile, k) =>
            draw(art[prefix + tile], s * (k / 3 - 0.5), s * (r / 3 - 0.55), s / 3 + 0.35, s / 3 + 0.35),
          ),
        );
      },
      scale,
    );
  }
  const dt = game.fxAge - b.hit;
  if (b.count)
    group(
      bx * s,
      by * s,
      () => label(b.count, 0, 0, 0.65 * s, 0.92 * s),
      dt < 0.3 ? 1 + 0.25 * Math.sin((dt * Math.PI) / 0.3) : 1,
    );
}
function flyingKeys(g, s) {
  for (const k of g.keyFlights || []) {
    const t = clamp((g.fxAge - k.start) / 0.47),
      u = t * t * (3 - 2 * t);
    const x = mix(k.from[0], k.to[0], u) * s;
    const y = (mix(k.from[1], k.to[1], u) - Math.sin(t * Math.PI) * 0.76) * s;
    group(
      x,
      y,
      () => {
        glow(0, 0, s * 1.1, s * 1.1, "#fff79c");
        at(art[k.gem + "_Gem"] || art.obstacle_intro_lockandkey, 0, 0, s * 0.87);
      },
      1 - t ** 5,
      t * 2 * Math.PI,
    );
  }
}

function bombPop(p) {
  const t = game.age - Math.max(p.thawed ?? -1, p.revived ?? -1);
  return t < 0.34 ? 1 + 0.23 * Math.sin(t * 18) * Math.exp(-6 * t) : 1;
}
