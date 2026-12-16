'use strict';
let canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d', { alpha: false }),
  nameField = document.querySelector('input'),
  stage = document.querySelector('main');
const art = {},
  cache = new Map(),
  TAU = Math.PI * 2;
let controls = [],
  pressed = null,
  peek = false;
function fit() {
  const w = Math.min(innerWidth, (innerHeight * 360) / (innerWidth > innerHeight * 0.54 ? 740 : 695)),
    h = Math.min(innerHeight, w * 2.34);
  stage.style.width = w + 'px';
  stage.style.height = h + 'px';
  H = (h / w) * 360;
  ratio = H / 740;
  let r = clamp((devicePixelRatio * w) / 360, 1.5, 3);
  canvas.width = Math.round(360 * r);
  canvas.height = Math.round(H * r);
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / H, 0, 0);
  ctx.imageSmoothingQuality = 'medium';
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (game) bounds();
}
function local(x, y, sx, sy, angle, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(sx, sy);
  fn();
  ctx.restore();
}
function fade(a, fn) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(a);
  fn();
  ctx.restore();
}
function clip(x, y, w, h, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  fn();
  ctx.restore();
}
function rect(x, y, w, h, c, r = 0) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function dim(op = 0.72) {
  rect(0, 0, 360, H, 'rgba(0,5,15,' + op + ')');
}
function pic(k, x, y, w, h = w) {
  let im = typeof k === 'string' ? art[k] : k;
  if (im && w > 0 && h > 0) {
    if (k === 'add_sparkle') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
      ctx.restore();
    } else ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  }
}
function sheet(w, h) {
  let a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  return a;
}
// Stretch only the innermost column and mirror both halves in pixel space.
function half(k, x, y, w, h, cap = 1) {
  let id = [k, w.toFixed(2), h.toFixed(2), cap].join('/');
  if (!cache.has(id)) {
    const im = art[k],
      a = Math.ceil(w * 1.6),
      b = Math.ceil(h * 3.2),
      tile = sheet(2 * a, b),
      c = tile.getContext('2d');
    const u = Math.min(a, Math.ceil(((im.width * b) / im.height) * cap));
    if (k === 'PopUpBackground') {
      const border = Math.min(b, Math.ceil(0.44 * a));
      c.drawImage(im, 0, 0, im.width, 2, 0, 0, a, b - border + 1);
      c.drawImage(im, 0, b - border, a, border);
    } else c.drawImage(im, 0, 0, u, b);
    if (a > u && k !== 'PopUpBackground')
      c.drawImage(im, im.width - 2, 0, 1, im.height, u, 0, a - u, b);
    c.translate(a * 2, 0);
    c.scale(-1, 1);
    c.drawImage(tile, 0, 0, a, b, 0, 0, a, b);
    cache.set(id, tile);
  }
  pic(cache.get(id), x, y, w, h);
}
function txt(
  str,
  x,
  y,
  size = 15,
  max = 350,
  ink = '#fffaf1',
  stroke = '#102960',
  edge = 2,
  font = 'Nunito',
) {
  if (!str) return;
  ctx.font = size + 'px ' + font + ', Nunito, sans-serif';
  ctx.lineWidth = edge;
  ctx.strokeStyle = stroke;
  if (edge > 0) {
    ctx.strokeText(str, x, y + 0.9, max);
    ctx.strokeText(str, x, y, max);
  }
  ctx.fillStyle = ink;
  ctx.fillText(str, x, y, max);
}
function dark(s, x, y, size = 15, w = 300) {
  txt(s, x, y, size, w, '#0c2156', '', 0, 'Nunito');
}
function arched(s, x, y, w, size, win = false, t = 4) {
  ctx.font = size + 'px Bango, Nunito';
  let letters = Array.from(s),
    adv = letters.map((l) => ctx.measureText(l).width);
  let span = adv.reduce((a, b) => a + b),
    k = Math.min(1, w / span),
    at = (-span * k) / 2;
  const layout = letters.map((l, i) => {
    let u = at + adv[i] * k * 0.5;
    at += adv[i] * k;
    return { l, u };
  });
  for (let [color, e, off] of [
    [win ? '#613023' : '#0e1642', size * 0.29, 3],
    [win ? '#ed9213' : '#213990', size * 0.19, 1],
    [win ? '#aa4e03' : '#142c73', size * 0.075, 0],
    ['#fff9ed', 0, 0],
  ]) {
    for (let [i, { l, u }] of layout.entries()) {
      let z = back((t - i * 0.034) / 0.25);
      if (z > 0)
        local(x + u, y + u * u * 0.00078 + off - (1 - z) * 20, k * z, z, u * 0.0016, () =>
          txt(l, 0, 0, size, 100, e ? color : '#fff9ef', color, e, 'Bango'),
        );
    }
  }
}
function hot(id, x, y, w, h, run, hold = false) {
  const t = ctx.getTransform(),
    kx = 360 / canvas.width,
    ky = H / canvas.height;
  controls.push({
    id,
    x: (t.a * x + t.c * y + t.e) * kx,
    y: (t.b * x + t.d * y + t.f) * ky,
    w: w * Math.abs(t.a * kx),
    h: h * Math.abs(t.d * ky),
    run,
    hold,
  });
  return pressed?.id === id;
}
function glow(x, y, w, h = w, color = '#fff7a9', alpha = 0.9) {
  local(x, y, w, h, 0, () => {
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.5);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    fade(alpha, () => rect(-0.5, -0.5, 1, 1, g));
  });
}
// A mobile-size ink pass keeps highlights quiet. Derive the keyline from the
// actual illustrated silhouette, with no pixel reads.
function prepareCell(p, source, pixels, trimmed = false) {
  const [, , w, h] = p.src,
    scale = pixels / Math.max(w, h),
    a = Math.round(w * scale),
    b = Math.round(h * scale),
    matte = sheet(a + 8, b + 8),
    artCell = sheet(a + 8, b + 8),
    ink = matte.getContext('2d'),
    face = artCell.getContext('2d');
  ink.imageSmoothingQuality = face.imageSmoothingQuality = 'high';
  const src = trimmed
    ? [0, 0, source.naturalWidth, source.naturalHeight]
    : p.src.map((v) => (v * source.naturalWidth) / 1536);
  ink.drawImage(source, ...src, 4, 4, a, b);
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = '#603322';
  ink.fillRect(0, 0, a + 8, b + 8);
  face.globalAlpha = 0.68;
  for (const [x, y] of [
    [-2, 0],
    [2, 0],
    [0, -1],
    [0, 2],
  ])
    face.drawImage(matte, (x * pixels) / 200, (y * pixels) / 200);
  face.globalAlpha = 1;
  face.filter = 'saturate(94%) contrast(95%)';
  face.drawImage(source, ...src, 4, 4, a, b);
  face.filter = 'none';
  p.cellArt = artCell;
  p.pixels = pixels;
  matte.width = 0;
}
function sprite(p, x, y, long, angle = 0, sy = 1, tint = false) {
  if (!p.cellArt) return;
  const layer = p.detail || p;
  const z = long / layer.pixels;
  let image = layer.cellArt;
  if (tint) {
    const id = p.sheet + p.cell + tint + layer.pixels;
    if (!cache.has(id)) {
      const a = sheet(image.width, image.height),
        c = a.getContext('2d');
      c.drawImage(image, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = tint;
      c.fillRect(0, 0, a.width, a.height);
      cache.set(id, a);
    }
    image = cache.get(id);
  }
  local(x, y, z, z * sy, angle, () => {
    if (p.slope) ctx.transform(1, p.slope, 0, 1, 0, 0);
    ctx.scale(p.flip ? -1 : 1, p.foreshorten ?? 1);
    ctx.drawImage(image, -image.width / 2, -image.height / 2);
  });
}
function worldPaint() {
  const g = game,
    t = g.time,
    k = scale(),
    s = shop();
  pic(s.asset, ...screen(0, 780), s.w * k, H * g.zoom);
  const guide = g.guide === 'tap' && guideItem(),
    hint = g.hint?.i;
  for (let i = s.props.length - 1; i >= 0; i--) {
    if (!g.alive[i]) continue;
    const p = s.props[i],
      [x, y] = screen(p.x, p.y),
      l = p.longEdge * k,
      w = p.w * k,
      h = p.span * k;
    if (x + w / 2 < 0 || x - w / 2 > 360 || y + h / 2 < 0 || y - h / 2 > H) continue;
    let age = t - g.denied[i],
      deny = age < 0.37 ? Math.sin(age * 31) * (1 - age / 0.37) : 0;
    let hilite = (guide === p && t > 0.45) || hint === i;
    if (p.rim) {
      // Clip only while seated. Once lifted, the entire vessel flies out.
      const lip = y + (p.rim[0] - p.y) * k,
        drop = p.rim[1] * k;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h);
      ctx.lineTo(x - w / 2, lip - drop);
      ctx.quadraticCurveTo(x, lip + drop, x + w / 2, lip - drop);
      ctx.lineTo(x + w / 2, y - h);
      ctx.clip();
    }
    if (hilite) {
      let v = 0.5 + 0.5 * Math.sin(t * 5);
      glow(x, y, l * 1.55, l * 1.5, '#ffea20', 0.88);
      ctx.save();
      ctx.shadowColor = '#ffc900';
      ctx.shadowBlur = 15;
      for (let j = 0; j < 8; j++)
        sprite(
          p,
          x + (2 + v) * Math.cos((j * TAU) / 8),
          y + (2 + v) * Math.sin((j * TAU) / 8),
          l,
          0,
          1,
          '#fff782',
        );
      ctx.restore();
    }
    sprite(
      p,
      x,
      y,
      l * (1 + 0.085 * deny),
      0.13 * deny,
      1 - 0.14 * deny,
      age < 0.21 ? '#67270daf' : false,
    );
    if (p.rim) ctx.restore();
  }
}
function adButton(id, str, x, y, w, h, fn) {
  let down = hot(id, x, y, w + 7, h + 4, fn);
  y += down ? 2 : 0;
  half('GameplayUnlockButtonBackgroundHalf', x, y + 1, w + 2, h + 2);
  half('GameplayOrangeButtonHalf', x, y, w, h);
  txt(str, x - h * 0.32, y, 11.2, w - h * 0.9, '#fff7ed', '#642500', 1.8);
  pic('GameplayWatchAdIcon', x + w / 2 - h * 0.51, y, h * 0.61);
}
function drawBin(b, i) {
  let g = game,
    t = g.time,
    age = t - b.at,
    since = closeAge(b),
    close = b.phase === 'closing';
  if (b.phase === 'gone') return;
  let a = b.phase === 'enter' ? back(age / 0.35) : close ? 1 - 0.13 * ease((since - 1.38) / 0.26) : 1;
  const opacity = close ? 1 - ease((since - 1.32) / 0.32) : 1;
  const bump = Math.sin(clamp((t - b.land) / 0.24) * Math.PI) * 0.12;
  let squash = close ? 0.19 * Math.sin(Math.PI * clamp(age / 0.15)) : 0;
  fade(opacity, () =>
    local(b.x, 107 * ratio, a * (1 + bump + squash), a * (1 + bump - squash), 0, () => {
      if (!close && b.reserved < b.count) {
        half('GameplayBlueBoxTagHalf', 0, -40, 64, 31);
        adButton('fill' + i, tr('Fill', 'Doldur'), 0, -46, 50, 20, () => {
          if (b.phase === 'open') fill(b);
        });
      }
      half('GameplayBlueBoxHalf', 0, 3, 112, 82, 2);
      const word = stress ? 'Çiçekçi Şöleni' : label(b.type);
      if (word.length > 11 && word.includes(' ')) {
        let words = word.split(' ');
        txt(words[0], 0, -2, 12, 80);
        txt(words.slice(1).join(' '), 0, 10, 12, 80);
      } else txt(word, 0, 4, 13.7, 81);
      txt(b.got + '/' + b.count, 0, 27, 14 + bump * 25, 55);
      if (close) {
        const lid = ease((since - 0.75) / 0.2);
        fade(lid * 2, () => half('GameplayBlueBoxCoverHalf', 0, -25 - 58 * (1 - lid), 113, 31, 2));
        let s = back((since - 0.93) / 0.18);
        if (s > 0) {
          const squash =
            0.27 * Math.sin(Math.PI * clamp((since - 1.035) / 0.17)) -
            0.11 * Math.sin(Math.PI * clamp((since - 1.205) / 0.1));
          glow(0, 1, 146, 130, '#bcffff', 0.96);
          local(0, 3, s * (1 + squash), s * (1 - squash), 0, () => {
            half('StampHalfGreen', 0, 0, 51, 51);
            pic('CheckIcon', 0, -1, 33, 29);
          });
          sparks(0, 2, since - 1.01, 8, 43);
          sparks(0, 2, since - 1.2, 4, 54);
        }
      }
    }),
  );
}
function drawTray() {
  const g = game,
    t = g.time,
    res = g.reserve.length,
    shift = g.shift,
    prog = shift ? ease((t - shift.t) / 0.2) : 1;
  let off = mix(shift?.res ? 16 : 0, res ? 16 : 0, prog),
    y = 172 * ratio;
  half('ItemBackground', 180 - off, y, 317, 57);
  for (let j = 0; j < 7; j++) {
    let x = 55 + j * 41.6 - off;
    if (j >= g.slots) {
      let down = hot('slot' + j, x, y, 41, 48, () =>
        reward('slot', () => {
          g.openAt = g.time;
          g.slots++;
          pull();
          sound.play('unlock');
          commit();
        }),
      );
      half('GameplayWatchAdOrangeButtonHalf', x, y + (down ? 2 : 0), 36, 36);
      pic('GameplayWatchAdIcon', x, y, 22);
      continue;
    }
    half('GameplayItemFrameHalf', x, y, 34, 34);
    if (j === g.slots - 1 && g.tray.length === j)
      fade(0.55 + 0.37 * Math.sin(t * 7), () => rect(x - 16, y - 16, 32, 32, '#f46349', 6));
    if (j === g.slots - 1 && g.openAt) sparks(x, y, t - g.openAt, 8, 32);
    const i = g.tray[j];
    if (i == null || g.flights.some((f) => f.i === i)) continue;
    if (prog < 1 && shift.old.includes(i))
      x = mix(trayX(shift.old.indexOf(i), shift.res), trayX(j, res), prog);
    let bump = g.slotLand?.i === i ? Math.sin(Math.PI * clamp((t - g.slotLand.t) / 0.23)) : 0;
    sprite(items()[i], x, y, 29 + 4 * bump);
  }
  if (res) {
    pic('GameplayItemBox', 335, y, 43, 47);
    txt(String(res), 335, y + 5, 16, 26);
    hot('reserve', 337, y, 45, 51, () => openPanel('reserve'));
  }
  const tagAge = t - g.tag?.t;
  const tag = g.tag && g.tray.includes(g.tag.i) && tagAge < 2.39;
  const pop = tag ? back((tagAge - 0.55) / 0.2) * (1 - ease((tagAge - 2.14) / 0.25)) : 0;
  if (pop > 0) {
    const x = clamp(trayX(g.tray.indexOf(g.tag.i)), 66, 294);
    local(x, y + 39, pop, pop, 0, () => {
      half('CreamTooltipBackground', 0, 0, 137, 34);
      pic('CreamTooltipTopArrow', 0, -15, 17, 14);
      dark(label(items()[g.tag.i].type), 0, 1, 13, 118);
    });
  }
  const age = t - g.warnAt;
  if (g.tray.length === g.slots - 1 && age < 1.8) {
    const z = back(age / 0.18) * (1 - ease((age - 1.49) / 0.31));
    local(180, y + 54 + 17 * pop, z, z, 0, () => {
      half('GameplayOrangeButtonHalf', 0, 0, 150, 42);
      half('PurchaseStatusBadgeRed', -50, -1, 24, 26);
      pic('ExclamationIcon', -50, -1, 6, 15);
      txt(tr('One slot left!', 'Son bir yer!'), 12, -1, 13, 95, '#fffaf0', '#80360c', 2.6);
    });
  }
}
function hintHand(point, t) {
  const [x, y] = screen(...point);
  const dir = x > 285 ? -1 : 1,
    flip = y > H - 85 ? -1 : 1;
  const lift = 5 + 5 * Math.sin(t * 5),
    z = back(t / 0.2);
  local(x, y, dir * z, flip * z, 0, () => pic('HandWhite', 17 + lift * 0.28, 29 + lift, 57, 76));
}
function drawHUD() {
  const g = game,
    t = g.time,
    leaving = g.state !== 'play' && g.state !== 'full' && g.state !== 'lost';
  let d = leaving ? t - g.endAt : -1;
  const move = (delay) =>
    d < 0
      ? 0
      : 16 * Math.sin(Math.PI * clamp((d - delay) / 0.17)) - 260 * ease((d - delay - 0.12) / 0.37);
  local(0, move(0.24), 1, 1, 0, () => {
    half('GameplayLevelFrameHalf', 54, 31 * ratio, 83, 25);
    txt(tr('Level ', 'Bölüm ') + g.level, 54, 31 * ratio, 14, 75, '#fff9ea', '#39334a', 2.3);
    let down = hot('pause', 332, 31 * ratio, 52, 53, () => openPanel('pause'));
    half('SettingsButton', 332, 31 * ratio + (down ? 2 : 0), 39, 39);
    pic('GameplaySettingsIconShadow02', 332, 32 * ratio, 21);
    pic('GameplaySettingsIconTop02', 332, 30 * ratio, 19);
  });
  local(0, move(0.31), 1, 1, 0, () => {
    if (g.bins.length === 2 && t - g.lockExit < 0.38) {
      let a = ease((t - g.lockExit) / 0.3);
      fade(1 - a, () =>
        pic('GameplayLockBox', 290 + 65 * a, 107 * ratio, 111 * (1 - a * 0.56), 82 * (1 - a * 0.56)),
      );
    }
    if (g.bins.length === 2 && g.next < shop().orders.length) {
      pic('GameplayLockBox', 290, 107 * ratio, 111, 82);
      adButton('unlock', tr('Unlock', 'Aç'), 290, 120 * ratio, 72, 24, () =>
        reward('unlock', () => {
          let b = order(290);
          b.phase = 'enter';
          b.at = g.time;
          g.bins.push(b);
          sound.play('unlock');
          commit();
        }),
      );
    }
    g.bins.forEach(drawBin);
  });
  local(0, move(0.4), 1, 1, 0, drawTray);
  if (g.guide && t > 0.5 && !leaving) {
    let p = g.guide === 'tap' ? guideItem() : null;
    let s = back((t - 0.5) / 0.34);
    if (g.guideCount < 3)
      local(180, (p && screen(p.x, p.y)[1] < 315 * ratio ? 414 : 265) * ratio, s, s, 0, () => {
        half('TutorialPopUpLight', 0, 0, 245, 85);
        ctx.globalAlpha *= clamp((t - 0.85) / 0.26);
        txt(
          p
            ? tr('Tap the highlighted', 'İşaretli eşyaya dokun,')
            : tr('Pinch with two fingers', 'İki parmağınla'),
          0,
          -10,
          17,
          214,
        );
        txt(
          p ? tr('items to fill the order!', 'siparişi tamamla!') : tr('to zoom in!', 'yakınlaştır!'),
          0,
          10,
          17,
          211,
        );
      });
    let pulse = Math.sin(t * 3) * 9;
    fade(0.94 * clamp((t - 1.06) / 0.28), () => {
      if (p) {
        let [x, y] = screen(p.x, p.y);
        pic('HandWhite', x + 19 + pulse * 0.3, y + 33 + pulse, 60 - pulse * 0.28, 80 + pulse * 0.34);
      } else
        for (let j of [-1, 1])
          local(180 + j * (62 + pulse * 3), (430 + 45 * j + j * pulse * 2) * ratio, j, 1, -0.3, () =>
            pic('HandWhite', 0, 0, 69, 92),
          );
    });
  }
  if (!leaving && g.hint?.point) hintHand(g.hint.point, t - g.hint.t);
  if (g.badge && t - g.badge.t < 2.5) {
    let a = t - g.badge.t,
      x = 260 + 155 * (1 - back(a / 0.4) + ease((a - 2.2) / 0.3)),
      y = 236 * ratio;
    half('GameplayLevelFrameHalf', x + 55, y, 157, 45);
    pic('LevelProgressFrame02Full', x, y, 56);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 30, -Math.PI / 2, ((TAU * g.badge.percent) / 100) * clamp(a / 0.55) - Math.PI / 2);
    ctx.clip();
    pic('LevelProgressFillBar01Full', x, y, 54);
    ctx.restore();
    txt(g.badge.percent + '%', x, y, 15, 45);
    txt(tr('Clean', 'Temiz'), x + 63, y, 17, 66);
  }
}
function sparks(x, y, a, n = 8, r = 28) {
  if (a < 0 || a > 0.5) return;
  fade(1 - a * 2, () => {
    for (let i = 0; i < n; i++) {
      let ang = (i * TAU) / n + 0.23,
        z = r * (0.45 + a * 1.65);
      pic('add_sparkle', x + Math.cos(ang) * z, y + Math.sin(ang) * z, 17 - 11 * a);
    }
  });
}
function trail(i, x, y, w, a) {
  const c = ['#ffe441', '#80f7ff', '#ff88df', '#ac8fff', '#8df789'][i % 5];
  if (!cache.has(c)) {
    let s = sheet(64, 64),
      k = s.getContext('2d');
    k.drawImage(art.ItemFlyTrailStar, 0, 0, 64, 64);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = c;
    k.fillRect(0, 0, 64, 64);
    cache.set(c, s);
  }
  fade(a, () => {
    pic('ItemFlyTrailStarGlow', x, y, w * 2);
    pic(cache.get(c), x, y, w);
  });
}
function flyPoint(f, t) {
  let b = game.bins[f.bin],
    x = b ? b.x : f.reserve ? 335 : trayX(game.tray.indexOf(f.i)),
    y = ratio * (b ? 81 : 172);
  if (!b) {
    let r = clamp(t / f.dur),
      u = ease(r);
    return [
      mix(f.x, x, u),
      mix(f.y, y, u) - Math.sin(r * Math.PI) * H * 0.03,
      mix(f.size, 30, u) * (1 + 0.22 * Math.sin(Math.PI * clamp(r * 3))),
      (Math.sin(TAU * r) * Math.PI) / 6,
      1,
    ];
  }
  const z = clamp((t - 0.08) / (f.dur - 0.18)),
    drop = clamp((t - f.dur + 0.1) / 0.1);
  let punch = Math.sin(Math.PI * clamp(t / 0.08)),
    u = z ** 1.45;
  return [
    mix(f.x, x, ease(z)),
    mix(f.y, y - 27, u) - Math.sin(Math.PI * z) * 49 + drop * 49,
    mix(f.size, 34, z * z) * (1 + 0.22 * punch) * (1 - drop * 0.46),
    Math.sin(z * Math.PI) * ((8 * Math.PI) / 180) * (f.i % 2 ? 1 : -1),
    1 - 0.35 * punch,
  ];
}
function pickupCheck() {
  if (!cache.has('pickupCheck')) {
    const icon = art.CheckIcon,
      stamp = sheet(icon.width, icon.height);
    const c = stamp.getContext('2d');
    c.fillStyle = '#58f118';
    c.fillRect(0, 0, stamp.width, stamp.height);
    c.globalCompositeOperation = 'multiply';
    c.drawImage(icon, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(icon, 0, 0);
    cache.set('pickupCheck', stamp);
  }
  return cache.get('pickupCheck');
}
function warmWord(str, age, chain) {
  glow(0, 0, 141, 48, '#ffb119');
  if (chain) {
    for (let j = 0; j < 16; j++) {
      const u = clamp((age - j * 0.03) / 0.52);
      if (u === 0 || u === 1) continue;
      const x = ((j * 43) % 95) - 46 + Math.sin(j + u * 6) * 3;
      const y = -5 - u * (15 + ((j * 13) % 14));
      const r = Math.sin(u * Math.PI);
      glow(x, y, 8 * r, 15 * r, '#fa6a14', 0.85);
      glow(x, y, 4 * r, 8 * r, '#ffec59', 1);
    }
  }
  txt(str, 0, 0, 23, 128, '#ffdc61', '#952b04', 4);
}
function drawFlights() {
  const g = game;
  for (const e of g.effects) {
    let a = g.time - e.t;
    if (a < 0) continue;
    if (e.kind === 'ring') {
      const u = clamp(a / 0.47);
      fade(1 - u, () => {
        glow(e.x, e.y, 149, 139, '#baffff');
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#9cedff';
        ctx.lineWidth = 6 * (1 - u);
        ctx.shadowColor = '#77eaff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 23 + 48 * Math.sqrt(u), 0, TAU);
        ctx.stroke();
        sparks(e.x, e.y, a, 12, 69);
      });
      continue;
    }
    if (e.kind === 'spark') {
      sparks(e.x, e.y, a);
      continue;
    }
    // Track the exposed patch even if the player pans while the item flies.
    const [sx, sy] = screen(e.x, e.y);
    if (sx < -24 || sx > 384 || sy < 192 * ratio || sy > H + 16) continue;
    if (e.kind === 'check') {
      const z = back(a / 0.16),
        x = clamp(sx, 16, 344),
        y = clamp(sy - 13 * a, 220 * ratio, H - 16);
      fade((0.73 - a) / 0.25, () => {
        glow(x, y, 47, 42, '#fff69e', 0.88);
        pic(pickupCheck(), x, y, 29 * z, 24 * z);
        sparks(x, y, a, 4, 18);
      });
    } else {
      let str = e.n
        ? [tr('On Fire!', 'Ateş Gibi!'), tr('Burning!', 'Harika!'), tr('Blazing!', 'Müthiş!')][
            (e.n - 1) % 3
          ]
        : tr('Amazing!', 'Şahane!');
      const z = a < 0.13 ? 1.3 * ease(a / 0.13) : 1.3 - 0.3 * ease((a - 0.13) / 0.12);
      const x = clamp(sx, 64 * z, 360 - 64 * z),
        y = clamp(sy, 257 * ratio, H - 22) - a * 20;
      fade(Math.min((1.3 - a) * 3.3, ((e.retire ?? Infinity) - g.time) / 0.09), () =>
        local(x, y, z, z, -0.055, () => warmWord(str, a, e.n)),
      );
    }
  }
  for (const f of g.flights) {
    let t = f.t - f.delay,
      p = items()[f.i],
      b = g.bins[f.bin];
    if (t < 0) {
      sprite(p, f.x, f.y, f.size);
      continue;
    }
    let [x, y, size, angle, sy] = flyPoint(f, t);
    if (b)
      for (let j = 1; j < 24; j++) {
        let q = t - j * 0.015;
        if (q < 0.08 || q > f.dur - 0.1) continue;
        let [tx, ty] = flyPoint(f, q);
        trail(
          j,
          tx + Math.sin(j * 31.9) * j * 0.96,
          ty + Math.cos(j * 7) * 7,
          7 + (j % 9),
          (1 - j / 24) * 0.97,
        );
      }
    if (t < 0.25) glow(f.x + 6, f.y + size * 0.4, size, size * 0.39, '#4b2114', 0.6 * (1 - t * 4));
    const draw = () => sprite(p, x, y, size, angle, sy);
    if (f.reserve && t > f.dur * 0.61) {
      draw();
      pic('GameplayItemBoxFront', 335, 172 * ratio, 43, 47);
      txt(String(g.reserve.length), 335, 172 * ratio + 5, 16, 26);
      continue;
    }
    if (b && t > f.dur - 0.1) clip(0, 0, 360, 81 * ratio + 4, draw);
    else draw();
  }
}
