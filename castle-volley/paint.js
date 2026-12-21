'use strict';
const cream = '#ffffff',
  gold = '#ffea61',
  mint = '#90ffdc',
  ink = '#50311f',
  pine = '#11624f',
  sienna = '#953e1d',
  violet = '#dfa0ff';
const px = (x) => 31.5 + x * 33,
  py = (y) => 130 + y * (454 / rules.origin),
  lerp = (a, b, t) => a + (b - a) * t;
const ease = (p) => 1 - (1 - clamp(p)) ** 3,
  spring = (p) => 1 + 2.55 * (clamp(p) - 1) ** 3 + 1.55 * (clamp(p) - 1) ** 2;
const sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI;
function group(x, y, a, s, fn, rot = 0, sy = s) {
  if (a <= 0 || s <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= clamp(a);
  if (rot) ctx.rotate(rot);
  ctx.scale(s, sy);
  fn();
  ctx.restore();
}
function sprite(k, x, y, w, h = 0, r = 0, a = 1) {
  if (!w || a <= 0) return;
  let im = art[k];
  h = h || (w * im.height) / im.width;
  ctx.save();
  ctx.globalAlpha *= clamp(a);
  ctx.translate(x, y);
  if (r) ctx.rotate(r);
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
}
function fit(k, x, y, size, r = 0, a = 1) {
  let im = art[k];
  sprite(k, x, y, size * Math.min(1, im.width / im.height), 0, r, a);
}
function text(str, x, y, size = 18, color = cream, max = 320, outline = 0, strokeColor = '#432936') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = '900 ' + size + 'px ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
  const onPaper = color === slateInk || color === ink || color === pine || color === sienna;
  if (!onPaper && !outline) outline = size * 0.13;
  ctx.shadowColor = 'rgba(42,17,6,.68)';
  ctx.shadowBlur = dpi * 1.1;
  ctx.shadowOffsetY = dpi * 1.9;
  if (onPaper) {
    ctx.shadowOffsetY = dpi * 0.85;
    ctx.shadowColor = '#ffffff77';
    ctx.shadowBlur = 1;
  }
  if (outline) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = outline;
    ctx.strokeText(str, x, y, max);
    ctx.shadowColor = 'transparent';
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y, max);
  ctx.restore();
}
function dot(x, y, r, color, alpha = 1, sy = 1) {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * sy, 0, 0, pi * 2);
  ctx.fill();
  ctx.restore();
}
const nativeFillText = ctx.fillText;
const glowCache = new Map();
function glowSprite(color) {
  let c = glowCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glowCache.set(color, c);
  return c;
}
function light(x, y, r, color = '#ffdd7e', a = 0.6, ys = 1) {
  if (a <= 0 || r <= 0) return;
  const ry = r * ys;
  ctx.save();
  ctx.globalAlpha *= clamp(a);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glowSprite(color), x - r, y - ry, r * 2, ry * 2);
  ctx.restore();
}
const hpCache = new Map();
let hpCacheDpi = 0;
function hpSprite(n) {
  if (hpCacheDpi !== dpi) {
    hpCache.clear();
    hpCacheDpi = dpi;
  }
  let entry = hpCache.get(n);
  if (entry) return entry;
  const w = 36,
    h = 30;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpi);
  c.height = Math.ceil(h * dpi);
  const g = c.getContext('2d');
  g.scale(dpi, dpi);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = '900 17px ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
  g.shadowColor = 'rgba(42,17,6,.68)';
  g.shadowBlur = dpi * 1.1;
  g.shadowOffsetY = dpi * 1.9;
  g.strokeStyle = '#432936';
  g.lineWidth = 3.2;
  g.strokeText(n, w / 2, h / 2, 22);
  g.shadowColor = 'transparent';
  g.fillStyle = cream;
  g.fillText(n, w / 2, h / 2, 22);
  entry = { c, w, h };
  hpCache.set(n, entry);
  return entry;
}
const shardCache = new Map();
function shardSprite(k, variant) {
  const key = k + ':' + variant;
  let c = shardCache.get(key);
  if (c) return c;
  const im = art[k];
  c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.translate(16, 16);
  const z = 24;
  g.beginPath();
  g.moveTo(-z * 0.56, -z * 0.36);
  g.lineTo(z * 0.33, -z * 0.5);
  g.lineTo(z * 0.56, z * 0.16);
  g.lineTo(-z * 0.4, z * 0.56);
  g.closePath();
  g.clip();
  g.drawImage(
    im,
    im.width * (variant % 2 ? 0.52 : 0.01),
    im.height * (variant % 3 ? 0.04 : 0.53),
    im.width * 0.43,
    im.height * 0.44,
    -z * 0.6,
    -z * 0.6,
    z * 1.2,
    z * 1.2,
  );
  shardCache.set(key, c);
  return c;
}
function stroke(x, y, r, w, col, a = 1, ratio = 1) {
  ctx.save();
  ctx.globalAlpha *= clamp(a);
  ctx.beginPath();
  ctx.arc(x, y, r, -pi / 2, pi * (2 * ratio - 0.5));
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
function shade(a) {
  ctx.save();
  ctx.globalAlpha *= clamp(a);
  ctx.fillStyle = '#241714';
  ctx.fillRect(-offsetX, -offsetY, width, height);
  ctx.restore();
}
function press(name, x, y, w, h, action, draw) {
  buttons.push({ name, x, y, w, h, action });
  group(x, y, 1, 1, () => draw(buttonDepth(name)));
}
// Local transforms only. Neither the surround nor the hit region moves.
function insetIcon(depth) {
  ctx.translate(0, depth * 0.85);
  ctx.scale(1 - depth * 0.105, 1 - depth * 0.12);
}
function keycap(color, w, h, depth, label) {
  const layer = (k) => (w < 110 ? panel(k, 0, 0, w, h, 95, Math.min(21, h * .36)) : sprite(k, 0, 0, w, h));
  layer('socket');
  ctx.save();
  // Foreshortening brings the top edge down into the well. The lower edge
  // also recedes, so the face can never slide across the bottom gold lip.
  ctx.translate(0, h * 0.013 * depth);
  ctx.scale(1 - depth * .052, 1 - depth * .115);
  ctx.save();
  ctx.globalAlpha *= 1 - depth * 0.125;
  layer(color + 'Key');
  ctx.restore();
  label();
  ctx.restore();
}
function button(name, y, action, style = 'primary', icon = '', caption = name, w = 232) {
  const color = { primary: 'lime', secondary: 'pool', disabled: 'slate', ember: 'sunset' }[style] || style;
  press(name, 180, y, w, 56, action, (v) =>
    keycap(color, w + 8, 66, v, () => {
      if (icon) fit(icon, -w * 0.35, -4, 25);
      text(caption, icon ? 9 : 0, -4, 22, cream, w * (icon ? 0.58 : 0.72), 3.6);
    }),
  );
}
function circle(name, x, y, icon, action, size = 48) {
  press(name, x, y, Math.max(44, size), Math.max(44, size), action, (v) => {
    sprite('medal', 0, 0, size + 2, size + 5);
    insetIcon(v);
    fit(icon, 0, 0, size * 0.46);
  });
}
function wallet(value = book.data.dew) {
  let n = stress ? '9,999,999,999' : value.toLocaleString('en-US'),
    w = stress ? 183 : 119;
  panel('ribbon', 15 + w / 2, 50, w, 41, 72, 19);
  fit('coin', 39, 49, 25);
  text(n, 28 + w / 2, 49, 17, cream, w - 60);
}
function backdrop(key, alpha = 1, drift = 0) {
  const h = Math.max(height, (width + 4) * 2);
  sprite(key, 180 + drift, height / 2 - offsetY, h / 2, h, 0, alpha);
}
function scenery(dim = 0.1) {
  const drift = reduced ? 0 : sin(clock * 0.0005) * 2;
  backdrop('castle', 1, drift);
  shade(dim);
  if (!reduced)
    for (let i = 0; i < 15; i++) {
      const t = (i * 0.618 + clock / 5800) % 1;
      const x = 180 + (i % 2 ? 1 : -1) * (82 + ((i * 29) % 84) + 8 * sin(t * pi * 2 + i));
      const y = 500 - 284 * t;
      const glow = sin(t * pi) ** 2;
      light(x, y, 10, gold, glow * 0.68);
      dot(x, y, 1.6, cream, glow);
    }
}
function keeper(k, x, y, size) {
  const phase = reduced ? 0 : sin(clock * 0.0033);
  light(x, y, size * 0.72, gold, 0.15);
  group(x, y + phase * 3, 1, 1 + 0.01 * phase, () => fit(k, 0, 0, size), phase * 0.023, 1 - 0.01 * phase);
}
function heading(y) {
  text('Castle Volley', 180, y + 4, 43, '#b54a11', 314, 9);
  text('Castle Volley', 180, y, 43, gold, 314, 5);
}
function hero(y, size) {
  const b = reduced ? 0 : sin(clock * 0.0036);
  dot(180, y + 1, size * 0.38, '#692920', 0.22, 0.19);
  dot(172, y, size * 0.25, '#431319', 0.29, 0.16);
  group(
    180,
    y,
    1,
    1 - 0.012 * b,
    () => {
      fit('dragon', size * 0.09, -size * 0.493, size);
      if (!reduced) {
        const phase = (clock % 4900) / 4900;
        const glint = sin(pi * clamp((phase - 0.35) / 0.13)) ** 2;
        light(-27 + 30 * phase, -179, 12, cream, glint);
        for (let j = 0; j < 3; j++) {
          const age = clamp((phase - 0.49 - j * 0.025) / 0.18);
          const glow = sin(age * pi);
          const x = -46 - 43 * age - j * 8,
            dy = -126 - 50 * age * age + 4 * sin(age * 9 + j);
          light(x, dy, 11, gold, 0.64 * glow);
          fit('star', x, dy, (13 - j * 2) * glow, age * 4, glow);
        }
      }
    },
    0.012 * b,
    1 + 0.016 * b,
  );
}
function opening() {
  backdrop('launch');
  group(180, 116, ease(elapsed / 250), 0.86 + 0.14 * spring(elapsed / 500), () => {
    ctx.translate(-180, 0);
    heading(0);
  });
  const p = clamp(elapsed / 1280);
  panel('ribbon', 180, 646, 228, 30, 72, 14);
  if (p > 0) sprite('primary', 78 + 102 * p, 645, 204 * p, 19);
  text('Loading…', 180, 608, 20, cream, 188, 3);
  fit('star', 78 + 204 * p, 645, 30, p * pi * 2);
}
const tabs = ['Shop', 'Home', 'Locked'];
let page = 1,
  previousPage = 1,
  changedAt = -999;
const slideMs = 320;
const slidePhase = () => reduced ? 1 : clamp((clock - changedAt) / slideMs);
function changeTab(n) {
  if (n === page || n > 1) return;
  const reverse = n === previousPage ? 1 - slidePhase() : 0;
  previousPage = page;
  page = n;
  changedAt = clock - reverse * slideMs;
  toast = null;
  sound.play('slide');
}
function playButton() {
  const p = clamp((clock - pickAt) / 240);
  group(0, 5 * (1 - ease(p)), 1, 1, () => {
    press(
      'Play',
      180,
      578,
      194,
      72,
      () => transition(() => start(selected)),
      (v) =>
        keycap('lime', 203, 82, v, () => {
          text('Level ' + selected, 0, -4, 27, cream, 164, 4, '#064f11');
        }),
    );
  });
}
function homePage(n) {
  if (n === 1) {
    const introTime = screenId === 'home' && !reduced ? elapsed : 800;
    group(0, 0, ease(introTime / 245), 1, () => hero(520, 241));
    group(0, 14 * (1 - ease((introTime - 70) / 230)), ease((introTime - 70) / 230), 1, sideButtons);
    group(0, 22 * (1 - spring((introTime - 130) / 300)), ease((introTime - 130) / 250), 1, playButton);
    return;
  }
  shopPage();
}
function homeScene() {
  scenery(0.02);
  const t = slidePhase(),
    move = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  if (move < 1) {
    // Opaque page edges keep the castle from bleeding through the shop.
    // Clip overscan before drawing the fixed wallet and navigation.
    const edge = Math.round((page ? 1 - move : move) * width * dpi) / dpi;
    for (const i of [0, 1]) {
      group(edge - (i ? 0 : width), 0, 1, 1, () => {
        ctx.beginPath();
        ctx.rect(-offsetX, -offsetY, width, height);
        ctx.clip();
        homePage(i);
      });
    }
    buttons = [];
  } else homePage(page);
  homeResources();
  flyingGold();
  if (book.full && page === 1) text('FULL POWER', 182, 91, 15, gold, 160, 3);
  const bottom = height - offsetY - 740, navY = 693 + Math.min(16, bottom / 2);
  panel('nav', 180, 708 + bottom / 2, width + 40, 120 + bottom, 130, 16);
  const selection = lerp(previousPage, page, move);
  panel('scarlet', 60 + 120 * selection, 698 + bottom / 2, 124, 130 + bottom, 130, 20);
  tabs.forEach((label, i) => {
    const weight = i === page ? move : i === previousPage ? 1 - move : 0,
      x = 60 + 120 * i;
    const draw = (v = 0) => {
      insetIcon(v);
      const cy = -20.6 * weight;
      dot(0, cy + (i === 2 ? 18 : 23), i === 2 ? 20 : 28, '#4c0b20', .38, .19);
      fit(['shop', 'keep', 'lock'][i], 0, cy, i === 2 ? 43 : 52 + 4 * weight, 0, i === 2 ? .78 : 1);
      if (weight > .5) group(0, 34 - 12 * weight, 2 * weight - 1, 1, () =>
        text(label, 0, 0, 18, cream, 95, 3, '#76162c'),
      );
    };
    if (i === 2) group(x, navY, 1, 1, draw);
    else press(label, x, navY, 118, 91 + bottom, () => changeTab(i), draw);
  });
}
function switches(key, x, y) {
  const on = book.data[key];
  const p = clamp((clock - (changed[key] ?? -300)) / 180);
  const icon = { music: ['quiet', 'music'], sound: ['muted', 'speaker'], vibration: ['bolt', 'bolt'] }[key];
  press(
    key + (on ? ' on' : ' off'),
    x,
    y + 6,
    74,
    90,
    () => toggle(key),
    (v) => {
      group(0, -6, 1, 1, () => {
        keycap(on ? 'lime' : 'slate', 71, 69, v, () => {
          fit(icon[Number(on)], 0, -4 + 1.5 * sin(p * pi), 38, 0, on ? 1 : 0.68);
          if (!on) text('Off', 0, 15, 13, cream, 40, 3);
        });
      });
    },
  );
}
function face(c, hp = c.hp) {
  if (c.kind === 'E') return 'eye';
  if (c.hp === Infinity) return 'brassBank';
  if (c.kind === 'C') return hp === 5 ? 'chest' : 'tray';
  if (c.kind === 'B') return 'night';
  if (c.kind === 'V' && hp > 5) return 'lemon';
  if (c.kind === 'q') return sim.level === 5 ? 'redGem' : 'orange';
  if (c.kind === 'a') return sim.level === 1 ? 'blue' : sim.level === 3 ? 'redGem' : 'night';
  if (sim.level > 8) return sim.board.glaze;
  return [null, null, 'lemon', 'coral', 'amber', 'lemon', 'aqua', 'plumBox', 'ruby'][sim.level];
}
const gemKinds = ['blue', 'orange', 'aqua', 'coral'];
function entryScale(c) {
  return screenId === 'countdown' && !review && !reduced
    ? spring((elapsed - (5 - Math.max(Math.abs(c.c - 4), Math.abs(c.r - 5))) * 86) / 230)
    : 1;
}
function cell(c, focus, demo) {
  const d = sim.t - c.hit;
  const s = entryScale(c);
  if (s <= 0) return;
  let x = px(c.x),
    y = py(c.y),
    bounce = reduced ? 0 : sin(pi * clamp(d / 9));
  let k = face(c);
  if (focus || demo) light(x, y, 28, demo ? gold : mint, 0.94);
  group(
    x,
    y + 2 * bounce,
    1,
    s * (1 + bounce * 0.08),
    () => {
      if (c.hp === Infinity) {
        if (k === 'eye') {
          sprite('eye', 0, 3.5, 34, 43);
          return;
        }
        ctx.shadowColor = '#43274d';
        ctx.shadowBlur = dpi * 3;
        ctx.shadowOffsetY = 2 * dpi;
        sprite(k, 0, 0, 33, 34, ((Number(c.kind) - 1) * pi) / 2);
        return;
      }

      if (d < 7) ctx.filter = 'brightness(' + (1.34 - d * 0.05) + ')';
      else if (focus) ctx.filter = 'brightness(1.15)';
      if (c.kind === 'C') {
        sprite(k, 0, 0, 65, 65);
        if (!c.empty && c.hp < 5)
          for (let i = 0; i < c.hp; i++) {
            sprite(gemKinds[i], i % 2 ? 12 : -12, i >= 2 ? 12 : -12, 22, 23, 0);
          }
        if (d < 17 && c.hp === 4) fit('chest', 0, -d * 1.5, 64, 0.012 * d, 1 - d / 17);
      } else sprite(k, 0, -0.6, 33.2, 41.4);
      ctx.filter = 'none';
      if (c.kind === 'B') fit('bell', 0, -4, 24);
      if (c.kind === 'V' && c.hp > 5) fit('vine', 0, -4, 31);
      if (!'aqCB'.includes(c.kind)) {
        if (ctx.fillText === nativeFillText) {
          const im = hpSprite(c.hp);
          ctx.drawImage(im.c, -im.w * 0.5, -4 - im.h * 0.5, im.w, im.h);
        } else text(c.hp, 0, -4, 18, cream, 22, 3);
      }
    },
    0,
    s * 0.924 * (1 - 0.18 * bounce),
  );
}
function effects() {
  for (let { type, t, d, spin } of fx) {
    let a = sim.t - t + (['celebration', 'drain'].includes(screenId) ? elapsed * 0.12 : 0),
      x = px(d.x),
      y = py(d.y),
      p = clamp(a / (d.kind === 'C' ? 89 : type === 'crack' ? 70 : type === 'drip' ? 77 : 36));
    if (p >= 1) continue;
    if (type === 'openChest' || type === 'jewel') {
      const u = clamp(a / 34);
      if (type === 'openChest') light(x, y - 10, 45, gold, 0.36 * (1 - u) ** 2);
      else if (d.old <= 4)
        fit(
          gemKinds[d.hp],
          x + (d.hp % 2 ? 1 : -1) * (10 + u * 43),
          y + (d.hp >= 2 ? 12 : -12) - 95 * u + 86 * u * u,
          17 - 7 * u,
          6 * u,
          1 - u * u,
        );
      for (let j = 0; j < 3; j++)
        fit(
          'star',
          x + sin(spin + j * 1.26) * 57 * ease(u),
          y + cos(spin + j * 1.26) * 55 * ease(u),
          12 * (1 - u),
          spin + u * 3,
          1 - u,
        );
    } else if (type === 'peel') {
      for (let side of [-1, 1]) {
        fit(
          'vine',
          x + side * (10 + ease(p) * 23),
          y + 36 * p * p - 28 * p,
          25 * (1 - p * 0.45),
          side * (0.5 + 3 * p),
          1 - p * p,
        );
      }
    } else if (type === 'ring') {
      fit('ripple', x, y, 112 * p, 0, 1 - p * p);
      stroke(x, y, 56 * p, 2.5, gold, 1 - p * p);
      fit('bell', x, y - 18 * p, 24, sin(p * 12) * 0.45, 1 - p * p);
      light(x, y, 64, gold, 0.46 * (1 - p));
    } else if (type === 'drip') {
      if (spatial) {
        const t = clamp((a - 12) / 41);
        light(x, y + 11, 19, '#ffb322', 0.2 * sin(pi * t), 0.5);
        continue;
      }
      let u = clamp(a / 57);
      stroke(x, y, 4 + 14 * u, 1, gold, 1 - u);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 360, py(rules.drain) + 6);
      ctx.clip();
      if (!spatial) fit('ball', x, y + u * 17, 15, u * 4, 1 - u * u);
      ctx.restore();
    } else if (type === 'crack' || type === 'chip') {
      let k = face(d, d.old);
      if (d.kind === 'B') continue;
      if (a < 11 && d.kind !== 'C') {
        stroke(x, y, 6 + a * 1.8, 2.3, cream, 1 - a / 11);
        if (type === 'crack') dot(x, y, 8 - a, gold, 0.46);
      }
      light(x, y, 23, gold, 0.26 * (1 - p) ** 4);
      if (type === 'crack') {
        if (!spatial) fit(k, x, y, 33 * d.size * (1 - p), 0.7 * p, 1 - clamp(p * 5));
        if (d.old > 1 && d.kind !== 'C' && a < 13) text('0', x, y - 3 - a * 0.62, 17, gold, 26, 3);
      }
      const count = d.kind === 'B' ? 0 : type === 'chip' ? 3 : d.kind === 'C' ? 16 : 8;
      for (let j = 0; j < count && !reduced; j++) {
        const r = spin + j * 2.4,
          dist = (24 + ((j * 17) % 51)) * ease(p * 0.83),
          z = (10 + ((j * 3) % 7)) * (1 - 0.47 * p) * (type === 'chip' ? 0.78 : 1);
        const shardKey = d.kind === 'C' ? (j % 2 ? 'violet' : 'orange') : k;
        const shard = shardSprite(shardKey, j % 6);
        const tx = x + cos(r) * dist + d.dx * 25 * p,
          ty = y + sin(r) * dist + 83 * p * p - 44 * p + d.dy * 12 * p;
        const sz = z * (32 / 24);
        group(
          tx,
          ty,
          1 - p * p,
          1,
          () => ctx.drawImage(shard, -sz * 0.5, -sz * 0.5, sz, sz),
          r + p * (8 + j),
          0.25 + 0.75 * Math.abs(cos(j + p * 13)),
        );
        if (a < 10) light(tx, ty, 4, gold, 0.5 - a / 20);
      }
    } else {
      light(x, y, 19, gold, 0.67 * (1 - p) ** 3);
      stroke(x, y, 14 * p, 1.5, cream, (1 - p) ** 3);
    }
  }
}
function ballPos(b) {
  const t = b.trail[0] ?? b;
  const x = lerp(px(t.x), px(b.x), remainder),
    y = lerp(py(t.y), py(b.y), remainder);
  return { x, y, travel: b.age > 14 || b.vy >= 0 || b.contact != null ? 100 : Math.hypot(x - 180, 584 - y) };
}
const trailPts = [];
const trailStyles = [
  [6.7, 'rgba(255,181,40,.43)'],
  [4.3, 'rgba(255,253,206,.9)'],
];
function balls() {
  const list = screenId === 'celebration' ? sim.afterglow : sim.balls;
  for (let bi = 0; bi < list.length; bi++) {
    const b = list[bi];
    ctx.save();
    if (b.vy > 0) {
      ctx.beginPath();
      ctx.rect(0, 0, 360, py(rules.drain) + 7);
      ctx.clip();
    }
    const { x, y, travel } = ballPos(b);
    if (travel < 20) {
      ctx.restore();
      continue;
    }
    // Keep the launch streak inside the bore until the shot has cleared the lip.
    trailPts.length = 0;
    trailPts.push(b);
    const clipLaunch = b.age < 22 && !b.contact;
    const tr = b.trail;
    for (let i = 0; i < tr.length; i++) {
      const pt = tr[i];
      if (!clipLaunch || Math.hypot(px(pt.x) - 180, py(pt.y) - 584) > 25) trailPts.push(pt);
    }
    if (spatial) {
      ctx.beginPath();
      ctx.rect(0, 0, 360, 620);
      ctx.moveTo(x + 7.8, y);
      ctx.arc(x, y, 7.8, 0, 2 * pi);
      ctx.clip('evenodd');
    }
    // Two continuous tapered ribbons follow the actual reflected history.
    const plen = trailPts.length;
    for (let si = 0; si < 2; si++) {
      const radius = trailStyles[si][0];
      ctx.fillStyle = trailStyles[si][1];
      ctx.beginPath();
      for (const side of [-1, 1]) {
        for (let n = 0; n < plen; n++) {
          const i = side < 0 ? n : plen - 1 - n;
          const curr = trailPts[i],
            front = trailPts[i - 1] || curr,
            back = trailPts[i + 1] || curr;
          const dx = front.x - back.x,
            dy = front.y - back.y;
          const norm = (side * radius * (1 - i / 10.5)) / (Math.hypot(dx, dy) || 1);
          ctx.lineTo(px(curr.x) - norm * dy, py(curr.y) + norm * dx);
        }
      }
      ctx.closePath();
      ctx.fill();
    }
    if (spatial) {
      light(x, y, 16, '#ffcb4e', 0.24);
      ctx.restore();
      continue;
    }
    dot(x + 2, y + 4, 7.7, ink, 0.54);
    stroke(x, y, 7.45, 1.5, '#d97717');
    light(x, y, 11, gold, 0.75);
    const impact = reduced ? 0 : 1 - clamp((sim.t - (b.contact ?? -10)) / 5);
    sprite('ball', x, y, 15 + 2 * impact, 16 - 4 * impact, b.age * 0.12);
    light(x - 2, y - 2, 5, cream, 0.16);
    ctx.restore();
  }
}
function guidePath(path, a) {
  group(0, 0, a, 1, () => {
    let delta = (sim.t / 3) % 13;
    const dx = px(path[1].x) - 180,
      dy = py(path[1].y) - 584;
    const span = Math.hypot(dx, dy);
    for (let i = 1; i < path.length; i++) {
      let h = path[i],
        b = path[i - 1],
        length = Math.hypot(h.x - b.x, h.y - b.y) * 33;
      for (; delta < length; delta += 13) {
        let t = delta / length,
          x = px(lerp(b.x, h.x, t)),
          y = py(lerp(b.y, h.y, t));
        if (i === 1 ? Math.hypot(x - 180, 584 - y) < 31 : y > py(rules.drain)) continue;
        // Keep the impact ring open. A near-normal return can otherwise
        // overprint the incoming dots and look like a solid flickering line.
        if (Math.hypot(x - 180 - dx, y - 584 - dy) < 11) continue;
        if (i > 1 && Math.abs((x - 180) * dy - (y - 584) * dx) < 9 * span) continue;
        dot(x, y + 0.5, 3.7, '#075077', 0.88);
        dot(x, y, i === 1 ? 2.7 : 2.3, i === 1 ? cream : '#bfffff', 1);
      }
      delta -= length;
      if (i === 1) {
        stroke(px(h.x), py(h.y), 8, 4, '#633420', 0.94);
        stroke(px(h.x), py(h.y), 8, 2, cream);
        light(px(h.x), py(h.y), 14, mint, 0.57);
      }
    }
  });
}
function board() {
  let g = sim,
    l = g.level,
    show = screenId === 'guide' && g.last < 0 && aim == null,
    dt = (sim.t * 1000) / 120,
    p = (dt % 1800) / 1800;
  let fade = 1;
  if (reduced) p = 0.4;
  let heading = aim;
  if (show) {
    if (l === 1) heading = -27 * cos(pi * clamp((p - 0.15) / 0.68));
    if (l === 2) heading = -43 + 2 * sin(p * pi * 2);
    if (l === 3) heading = 0;
    // This bank slips between the outer wall and the vault, reaching both top lids.
    if (l === 7) heading = -36;
  }
  if (live() && heading == null && clock - tipAt < 65) {
    heading = lastAim;
    fade = 1 - (clock - tipAt) / 65;
  }
  let path = heading != null ? g.guide(heading) : null;
  stage(dt);
  const preview = g.armed === 'beam' && lane < 0 && !drag && !reduced && !book.data.seenHints.includes(8);
  const sweep = preview ? ease((elapsed - 900) / 600) * sin(Math.max(0, elapsed - 900) * 0.0024) : 0;
  const selectedCol = g.strike?.col ?? (lane >= 0 ? lane : Math.round(4 + sweep * 3));
  const sample = l === 7 && g.cells.find((c) => c.kind === 'C' && c.hp);
  // Fired balls remain aligned with the bore even during a second early drag.
  const angle = g.t - g.last < 44 ? g.angle : (heading ?? g.angle);
  spatial = court3d?.render(angle, path?.[1]?.cell, show && sample);
  if (spatial) {
    const useCache = ctx.fillText === nativeFillText;
    const indices = g.board.solidIndices;
    for (let idx = 0; idx < indices.length; idx++) {
      const c = g.cells[indices[idx]];
      if (!c.hp || !isFinite(c.hp) || 'aqCB'.includes(c.kind)) continue;
      const d = g.t - c.hit,
        s = entryScale(c);
      if (s <= 0) continue;
      const b = reduced ? 0 : sin(pi * clamp(d / 9));
      const x = px(c.x),
        y = py(c.y) - 1 + 2 * b;
      const sc = s * (1 + 0.07 * b);
      if (useCache) {
        const im = hpSprite(c.hp);
        const w = im.w * sc,
          h = im.h * sc;
        ctx.drawImage(im.c, x - w * 0.5, y - h * 0.5, w, h);
      } else {
        group(x, y, 1, sc, () => text(c.hp, 0, 0, 17, cream, 22, 3.2));
      }
    }
  } else {
    // Cast on the stone first. Then overlap lips back to front, keeping the
    // exposed end of a stack in relief without dark strips on the next face.
    for (const c of g.cells) {
      if (!c.hp || !isFinite(c.hp)) continue;
      const size = c.size * entryScale(c);
      sprite('shadow', px(c.x) + 2.2, py(c.y) + 5, 43 * size, 47 * size, 0, 0.68);
    }
    for (let c of g.cells) if (c.hp) cell(c, path?.[1]?.cell === c, show && c === sample);
  }
  g.board.bars.forEach((bar, i) => {
    const d = g.t - g.barHits[i],
      tilt = reduced ? 0 : 0.12 * sin(d * 0.36) * (1 - clamp(d / 48)) ** 2;
    const v = g.barAt(g.t, bar),
      x = px(bar.vertical ? bar.fixed : v),
      y = py(bar.vertical ? v : bar.fixed);
    const scale = screenId === 'countdown' && !review ? spring(elapsed / 330) : 1;
    group(
      x,
      y,
      1,
      scale,
      () => {
        if (!spatial) dot(2, 5, 45, ink, 0.35, 0.22);
        if (show && (l === 4 || l === 6)) {
          light(0, 0, 59, gold, 0.48, 0.37);
          for (let edge of [-1, 1]) stroke(edge * 35, 0, 11 + 5 * p, 2, gold, 1 - p);
        }
        if (!spatial) sprite('bar', 0, 0, 90, 19);
      },
      tilt + (bar.vertical ? pi / 2 : 0),
    );
  });
  effects();
  if (g.strike?.key || ['row', 'blast'].includes(g.armed)) {
    const key = g.strike?.key || g.armed;
    const col = g.strike?.col ?? (lane < 0 ? 4 : lane);
    const row = g.strike?.row ?? (targetRow < 0 ? 6 : targetRow);
    const wide = key === 'row',
      x = px(col + 0.5),
      y = py(row + 0.5);
    const t = g.strike ? g.t - g.strike.start : 0;
    if (t < 40) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-1, -height, 362, 3 * height);
      const left = wide ? 0 : Math.max(0, col - 1),
        right = wide ? 9 : Math.min(9, col + 2);
      const top = wide ? row : Math.max(0, row - 1),
        bottom = wide ? row + 1 : Math.min(13, row + 2);
      ctx.rect(px(left), py(top), 33 * (right - left), py(bottom) - py(top));
      ctx.clip('evenodd');
      shade(0.5);
      ctx.restore();
    }
    if (g.strike) {
      const progress = clamp((t - 40) / 48);
      const tx = wide ? px(9 * progress) : x;
      const fade = 1 - clamp((t - (wide ? 89 : 45)) / 24);
      if (wide) light(tx - 55, y, 83, gold, fade, 0.23);
      else if (t >= 40) {
        light(x, y, 96, gold, fade);
        stroke(x, y, 12 + 70 * ease((t - 40) / 38), 4, cream, fade);
      }
      fit(wide ? 'glove' : 'powder', tx, y, 52 + 10 * sin(t * 0.32), wide ? 1.3 : t * 0.12, fade);
    }
  } else if (g.armed === 'beam' || g.strike) {
    const col = selectedCol;
    const x = px(col + 0.5),
      y = g.strike ? py(g.drillY()) : 130;
    if (!g.strike) {
      ctx.save();
      // Cut one continuous opening for the entire footprint of a selected chest.
      ctx.beginPath();
      ctx.rect(-1, -height, 362, height * 3);
      ctx.rect(px(col), 130, 33, 416);
      for (const c of g.cells) {
        if (c.kind !== 'C' || !c.hp || col < c.c || col >= c.c + c.size) continue;
        ctx.rect(px(c.c === col ? col + 1 : c.c), py(c.r), 33, py(c.r + 2) - py(c.r) + 3);
      }
      ctx.clip('evenodd');
      shade(0.54);
      ctx.restore();
    }
    if (preview) {
      const hoverX = px(4.5 + 3 * sweep);
      fit(
        'glove',
        hoverX + (hoverX > 240 ? -23 : 23),
        330,
        41,
        hoverX > 240 ? 0.62 : -0.62,
        ease(elapsed / 330),
      );
    }
    if (g.strike) {
      const t = g.t - g.strike.start;
      const wind = clamp(t / rules.prepare),
        inTime = spring(t / 22);
      const recovery = clamp((t - rules.prepare - rules.ascent) / rules.recovery);
      const nose =
        y - 36 * (1 - ease((t - rules.prepare) / 25)) + 20 * (1 - ease(t / 22)) + 4 * sin(pi * wind);
      const dist = Math.max(0, 540 - y);
      const alpha = 1 - ease(recovery);
      if (dist > 1) {
        light(x, (y + 540) / 2, 23, gold, 0.46 * alpha, dist / 31);
        sprite('beam', x, (y + 540) / 2, 32, dist, pi, 0.63 * alpha);
      }
      if (wind < 1) {
        for (const side of [-1, 1])
          for (let j = 0; j < 26; j++)
            dot(x + side * 15, 538 - ((j * 16 + t * 0.8) % 400), 1.5, gold, 0.9 * inTime);
      }
      group(x, nose + 9, alpha, inTime, () => {
        light(0, 5, 31, gold, 0.38 + 0.49 * wind, 1.45);
        sprite('drill', 0, 0, 37 + 2 * wind * sin(t), 58, 0.05 * wind * sin(t));
        for (let j = 0; j < 9; j++)
          dot(sin(t + j) * 14, 19 + ((t * 4 + j * 7) % 44), 1.8, cream, 0.79 * wind);
      });
    }
  }
  const delta = g.t - g.last;
  if (!spatial) {
    const recoil = sin(clamp(delta / 18) * pi);
    group(180, 584, 1, 1, () => sprite('cannon', 0, -3 + 5 * recoil, 60, 72), angle * rad);
  }
  const flare = delta < 47 ? 1 - clamp((delta % 9.6) / 7) : 0;
  if (flare > 0) light(180 + 26 * sin(angle * rad), 584 - 26 * cos(angle * rad), 18, cream, 0.85 * flare);
  if (path) guidePath(path, aim != null ? (g.ready ? 1 : 0.5) : fade * (show ? 0.92 : 1));
  group(0, 0, screenId === 'celebration' ? 1 - clamp(elapsed / 625) : 1, 1, balls);
  if (show && path) {
    const t = ease((p - 0.04) / 0.62),
      x = lerp(180, px(path[1].x), 0.74 * t),
      y = lerp(584, py(path[1].y), 0.74 * t);
    if (!reduced) {
      const appear = fade * clamp((1 - p) / 0.15) * clamp(p / 0.1);
      fit('glove', x, y + 17, 43, sin(p * pi * 2) * 0.25, appear);
      if (p > 0.68) {
        let u = clamp((p - 0.68) / 0.22);
        stroke(x, y, 8 + u * 21, 2.6, cream, (1 - u) * appear);
        if (l === 1)
          group(clamp(x, 75, 285), y + 51, appear, spring((p - 0.68) / 0.14), () =>
            text('Release', 0, 0, 17, cream, 110, 3),
          );
      }
    }
  }
}
function powerY() {
  return 681 + Math.min(9, (height - 740) * 0.15);
}
function well(id, x) {
  let g = sim,
    isS = id === 'shower',
    level = { shower: 5, beam: 8, row: 12, blast: 17 }[id],
    name = powers.find((p) => p.key === id).name,
    closed = g.level < level,
    run = isS && g.running,
    active = run || g.armed === id,
    revealing = screenId === 'countdown' && !review && intro() && g.level === level && !closed,
    receiving = delivery?.id === id || revealing,
    amount = g[id] - (revealing ? Math.min(2, g[id]) : receiving ? delivery.size - delivery.arrived : 0),
    spent = !amount && !run;
  let timer = (g.until - g.t) / 120;
  press(
    name,
    x,
    powerY(),
    79,
    90,
    () => power(id),
    (v) => {
      const dim = !!g.strike || (g.targeting && !closed && !active);
      if (closed) {
        sprite('padlock', 0, 0, 79, 87);
        text('Lv.' + level, 0, 25, 14, cream, 49, 2.8);
        return;
      }
      if (active) light(0, -3, 49, isS ? mint : gold, 0.54);
      sprite(spent ? 'empty' : 'charged', 0, 1, 79, 87, 0, dim ? 0.32 : 1);
      if (receiving && !amount) return;
      insetIcon(v);
      if (run) {
        stroke(0, -3, 22, 3, mint, 1, timer / 3);
        text((Math.ceil(timer * 10) / 10).toFixed(1), 0, -3, 19, cream, 38, 3);
      } else {
        const icon = active ? 'cancel' : powers.find((p) => p.key === id).icon;
        fit(icon, 0, -3, active ? 54 : 47, 0, dim ? 0.24 : spent ? 0.52 : 1);
      }
      if (!dim) {
        sprite('stock', 26, 23, 29, 32);
        text(amount || '+', 26, 23, amount > 9 ? 13 : 17, cream, 18, 3);
      }
    },
  );
}
function powerFlight() {
  const { id, arrived, size } = delivery;
  const i = powers.findIndex((p) => p.key === id);
  const x = 57 + i * 82,
    spriteName = powers[i].icon;
  for (let i = arrived; i < size; i++) {
    const sign = i ? 1 : -1;
    const t = clamp((elapsed - 400 - i * 310) / 750);
    const grow = spring((elapsed - 85 * i) / 300);
    const u = t * t;
    const sx = 180 + sign * 44 * grow;
    const cx = lerp(sx, x, u) + sign * 40 * sin(pi * t);
    const cy = lerp(310, powerY() - 3, u) - 34 * sin(pi * t);
    const scale = grow * (1 - 0.44 * u);
    group(
      cx,
      cy,
      grow,
      scale,
      () => {
        light(0, 0, 73, gold, 0.8);
        fit('charged', 0, 0, 98);
        fit(spriteName, 0, -3, 62, sign * 0.16 * (1 - t));
        for (let j = 0; j < 5; j++) {
          const r = elapsed * 0.003 + (j * 2 * pi) / 5;
          fit('star', cos(r) * 46, sin(r) * 46, 8 + 4 * sin(j + elapsed * 0.01), r);
        }
      },
      sign * 0.14 * (1 - t),
    );
  }
  if (arrived) {
    const u = clamp((elapsed - deliveryTimes[arrived - 1]) / 220);
    light(x, powerY() - 3, 56, gold, 0.66 * (1 - u));
    stroke(x, powerY() - 3, 25 + 25 * ease(u), 3, cream, 1 - u);
  }
}
function visibleStock() {
  if (swap?.type !== 'refill') return sim.volley;
  return clamp(Math.floor((clock - swap.at - 628) / 98) + 1, 0, rules.extra);
}
function hud() {
  let g = sim;
  panel('ribbon', 180, 49, 126, 39, 72, 18);
  text('Level ' + g.level, 180, 48, 18, cream, 97);
  circle('Lesson', 48, 46, 'star', reviewLesson, 46);
  text('?', 48, 46, 17, cream, 18, 3);
  circle('Pause', 312, 46, 'gear', pause, 48);
  let hint =
    g.armed === 'beam'
      ? 'Choose a column'
      : g.armed === 'shower'
        ? 'Release to start Turbo'
        : g.running
          ? 'Keep firing • Free volleys'
          : screenId === 'guide'
            ? g.board.hint
            : '';
  if (g.armed === 'row') hint = 'Choose a row';
  if (g.armed === 'blast') hint = 'Choose the blast center';
  if (g.strike?.key) hint = g.strike.key === 'row' ? 'Sweeping row' : 'Blast!';
  else if (g.strike) {
    const age = g.t - g.strike.start;
    hint =
      age < rules.prepare ? 'Winding up…' : age < rules.prepare + rules.ascent ? 'Clearing column' : 'Done!';
  } else if (!hint && !g.running && g.volley <= 5 && g.volley && live()) {
    hint = g.volley === 1 ? 'Last shot' : g.volley + ' shots left';
  }
  if (stress) hint = 'Işıklı kutuları kır • Güneşli Şövalye';
  if (g.armed && !stress) {
    const idx = powers.findIndex((p) => p.key === g.armed);
    const saved = book.data.boosters[idx];
    if (g.armed === 'beam' && lane >= 0) {
      const targets = g.cells.filter((c) => isFinite(c.hp) && c.hp && lane >= c.c && lane < c.c + c.size);
      const durability = targets.reduce((sum, c) => sum + c.hp, 0);
      hint = targets.length ? targets.length + ' targets • ' + durability + ' HP' : 'Empty column';
    }
    hint += g[g.armed] > saved ? (saved ? ' • Free first' : ' • Free') : ' • Spend 1 saved';
  }
  if (screenId === 'guide' && g.last < 0 && g.level === 1) {
    const opacity = aim == null ? 1 : reduced ? 0 : 1 - clamp((clock - guideAt) / 105);
    const lift = reduced ? 0 : 6 * sin(clock * 0.003);
    if (opacity > 0)
      group(180, 282 + lift, opacity, reduced ? 1 : spring(elapsed / 260), () => {
        panel('parchment', 0, 0, 269, 78, 130, 24);
        text(stress ? hint : 'Drag to aim', 0, -14, 21, ink, 228);
        text('Release to fire', 0, 12, 19, sienna, 218);
      });
  } else if (
    hint &&
    !(screenId === 'guide' && aim != null) &&
    !delivery &&
    !(screenId === 'guide' && powers.some((p) => p.gate === g.level))
  ) {
    const w = Math.min(329, Math.max(164, hint.length * 8.6 + 43));
    panel('ribbon', 180, 102, w, 35, 72, 16);
    text(hint, 180, 101, 15, cream, w - 31, 2.8);
  }
  const t = clamp((g.t - warningAt) / 43),
    low = g.volley <= 5;
  group(67, 598, 1, 1 + 0.12 * sin(pi * t), () => {
    if (!spatial) fit('crate', 0, -18, 63);
    if (low) light(0, 0, 37, '#ff6547', reduced ? 0.42 : 0.44 + 0.18 * sin(g.t * 0.08));
    text(
      g.running || g.armed === 'shower' ? '∞' : visibleStock(),
      0,
      0,
      19,
      low ? '#ffce91' : cream,
      45,
      3.6,
    );
  });
  if (g.level === 4 && live() && !g.running && g.last >= 0 && g.t - g.last < 72) {
    const age = (g.t - g.last) / 72;
    group(94, 564 - 38 * age, 1 - age ** 3, 1, () => text('−1', 0, 0, 18, cream, 32, 3));
  }
  const guidingPower = aim == null && screenId === 'guide' && powers.some((p) => p.gate === g.level);
  const rise = screenId === 'countdown' && !review ? 1 - spring((elapsed - 210) / 430) : 0;
  group(0, 90 * rise, 1 - rise, 1, () =>
    ['shower', 'beam', 'row', 'blast'].forEach((id, i) => well(id, 57 + i * 82)),
  );
  if (guidingPower) {
    const i = powers.findIndex((p) => p.gate === g.level),
      x = 57 + 82 * i;
    const focus = reduced ? 1 : ease((elapsed - 1460) / 580);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1, -height, 362, 3 * height);
    ctx.arc(x, powerY(), 55 - 6 * focus, 0, pi * 2);
    ctx.clip('evenodd');
    shade(0.52 + 0.09 * focus);
    ctx.restore();
    if (delivery) powerFlight();
    else {
      const pulse = reduced ? 0 : 0.5 + 0.5 * sin(g.t * 0.05);
      light(x, powerY(), 60, gold, 0.23);
      stroke(x, powerY(), 42 + 5 * pulse, 2.5, gold, focus * (1 - pulse));
      fit('glove', x + (i === 3 ? -48 : 48), powerY() + 27 + 6 * pulse, 48, -0.82, focus);
      panel('ribbon', 180, 497, 224, 44, 72, 19);
      text('Tap ' + powers[i].name, 180, 496, 19, cream, 170, 3);
      text('Free uses go first', 180, 533, 15, cream, 190, 3);
    }
  }
}
const victoryGlyphCache = new Map();
let victoryGlyphDpi = 0;
function victoryGlyph(letter) {
  if (victoryGlyphDpi !== dpi) {
    victoryGlyphCache.clear();
    victoryGlyphDpi = dpi;
  }
  let entry = victoryGlyphCache.get(letter);
  if (entry) return entry;
  const w = 54,
    h = 64;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpi);
  c.height = Math.ceil(h * dpi);
  const g = c.getContext('2d');
  g.scale(dpi, dpi);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = '900 40px ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
  const drawLayer = (y, col, outline) => {
    g.shadowColor = 'rgba(42,17,6,.68)';
    g.shadowBlur = dpi * 1.1;
    g.shadowOffsetY = dpi * 1.9;
    g.strokeStyle = '#432936';
    g.lineWidth = outline;
    g.strokeText(letter, w / 2, h / 2 + y, 32);
    g.shadowColor = 'transparent';
    g.fillStyle = col;
    g.fillText(letter, w / 2, h / 2 + y, 32);
  };
  drawLayer(3, '#e0750a', 8);
  drawLayer(0, cream, 4);
  entry = { c, w, h };
  victoryGlyphCache.set(letter, entry);
  return entry;
}
function celebration() {
  let a = clamp(elapsed / 460),
    b = clamp((elapsed - 460) / 1780);
  shade(a * 0.54);
  for (let x of [29, 331]) light(x, 537 - a * 407, 50, gold, 0.91, 2);
  light(180, 344, 146, gold, a * 0.64);
  for (let i = 0; i < 28; i++) {
    let r = i * 2.4 + b * 2,
      d = (1 - a) * 240 + b * b * 365;
    fit('star', 180 + d * cos(r), 344 + d * sin(r) * 1.6, 11 + (i % 13), r, a);
  }
  fit('star', 180, 344, 135 * spring(a) * (1 - 0.58 * b ** 5), b, 1 - b ** 3);
  const useCache = ctx.fillText === nativeFillText;
  group(180, 389, 1 - b ** 4, 1 - 0.48 * b ** 6, () => {
    [...'Victory!'].forEach((letter, i) => {
      const t = spring((elapsed - 155 - i * 61) / 264);
      group(
        [-78, -56, -38, -17, 6, 28, 50, 73][i],
        Math.abs(i - 3.5) ** 2 * 0.85 + 37 * (1 - t),
        t,
        t,
        () => {
          if (useCache) {
            const g = victoryGlyph(letter);
            ctx.drawImage(g.c, -g.w / 2, -g.h / 2, g.w, g.h);
          } else {
            text(letter, 0, 3, 40, '#e0750a', 32, 8);
            text(letter, 0, 0, 40, cream, 32, 4);
          }
        },
        0.044 * (i - 3.5),
      );
    });
  });
  if (!reduced)
    for (let i = 0; i < 85; i++) {
      const p = clamp((elapsed - (i % 13) * 19) / 1100),
        r = i * 2.399;
      const x = 180 + cos(r) * (125 + (i % 18) * 12) * ease(p),
        y = 327 - (175 + (i % 21) * 13) * sin(pi * p) + 430 * p * p;
      group(
        x,
        y,
        1 - p * p,
        1,
        () => {
          ctx.fillStyle = [gold, mint, '#ff5e55', '#61b2ff', cream][i % 5];
          ctx.fillRect(-2, -4, 4, 9);
        },
        r + p * 10,
        0.25 + 0.75 * Math.abs(cos(p * 8 + i)),
      );
    }
  if (elapsed > 1180) fireworks();
  const fade = clamp((elapsed - 1840) / 400);
  if (fade > 0) victoryHall(fade);
}
let skyGrad = null,
  skyGradH = 0;
function victoryHall(alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (!skyGrad || skyGradH !== height) {
    skyGradH = height;
    skyGrad = ctx.createRadialGradient(180, 345, 15, 180, 345, Math.max(440, height * 0.6));
    skyGrad.addColorStop(0, '#79daff');
    skyGrad.addColorStop(0.47, '#2676e0');
    skyGrad.addColorStop(1, '#1b3589');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-offsetX, -offsetY, width, height);
  const hallHeight = Math.max(height, 2 * width, 1060);
  sprite('hall', 180, 0.5 * hallHeight - offsetY, hallHeight / 2, hallHeight, 0, 0.12);
  ctx.restore();
}
function paint() {
  ctx.setTransform(dpi, 0, 0, dpi, dpi * offsetX, dpi * offsetY);
  buttons = [];
  let id = screenId;
  if (id === 'opening') opening();
  else if (id === 'home' || localPages.includes(id)) homeScene();
  else if (id === 'results') results();
  else {
    board();
    hud();
    if (id === 'countdown') {
      if (intro()) {
        buttons = [];
        const t = clamp(elapsed / 310);
        shade(0.61 * ease(t));
        group(180, 330, ease(t), spring(t), () => {
          ctx.translate(-180, -330);
          lessonPanel();
        });
      } else {
        group(
          180,
          340 - 65 * clamp((elapsed - 370) / 210),
          1 - clamp((elapsed - 350) / 240),
          spring(elapsed / 198),
          () => {
            panel('ribbon', 0, 0, 310, 72, 72, 28);
            text(stress ? 'Işık ve Gümüş Kuleler' : sim.board.name, 0, -2, 26, gold, 244);
            text('Ready', 0, 54, 20, cream, 125, 4);
          },
        );
      }
    }
    if (id === 'celebration') celebration();
  }
  if (!live() && !['home', 'results'].includes(id) && !(id === 'countdown' && intro())) buttons = [];
  if (['pause', 'restock', ...localPages, 'confirm', 'failed', 'out'].includes(id)) modal();
  if (toast) {
    let p = clock - toast.at;
    group(
      180,
      id === 'home' ? (page === 0 ? 143 : 573) : 613 + 8 * (1 - ease(p / 170)),
      1 - clamp((p - 1150) / 350),
      1,
      () => {
        panel('ribbon', 0, 0, 268, 39, 72, 16);
        text(toast.text, 0, -2, 14, gold, 202);
      },
    );
  }
  if (book.warning) text('Storage unavailable • Progress is temporary', 180, 727, 12, gold, 330, 3);
  if (swap?.type === 'leaves') {
    // Let short taps reach the bottom of their stroke before the wipe covers
    // the cap. Keep the original scene commit at the midpoint of the wipe.
    const t = clamp((clock - swap.at) / swap.ms);
    const lead = Math.min(.15, pushMs / swap.ms);
    const p = sin(pi * (t < .5 ? .5 * clamp((t - lead) / (.5 - lead)) : t));
    if (reduced) shade(p);
    else {
      const cover = clamp(p * p * 1.07);
      shade(clamp(cover * 1.4));
      backdrop('launch', cover);
      group(0, 0, clamp((cover - .45) / .55), 1, () => heading(116));
    }
  }
}

// Nine-slice on the original painted bevels keeps every corner round.
function panel(k, x, y, w, h, sourceEdge, edge) {
  const style = { ribbon: 'walnut', scarlet: 'vermilion', garnet: 'garnet', parchment: 'ivory' }[k];
  if (style) {
    k = style;
    sourceEdge = 100;
  }
  let im = art[k],
    u = [0, sourceEdge, im.width - sourceEdge, im.width],
    vertical = style || k === 'socket' || k.endsWith('Key') || ['lime', 'slate'].includes(k) ? 120 : 254,
    v = [0, vertical, im.height - vertical, im.height];
  let X = [x - w / 2, x - w / 2 + edge, x + w / 2 - edge, x + w / 2],
    Y = [y - h / 2, y - h / 2 + edge, y + h / 2 - edge, y + h / 2];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      if (X[i + 1] <= X[i] || Y[j + 1] <= Y[j]) continue;
      ctx.drawImage(
        im,
        u[i],
        v[j],
        u[i + 1] - u[i],
        v[j + 1] - v[j],
        X[i],
        Y[j],
        X[i + 1] - X[i] + 0.25,
        Y[j + 1] - Y[j] + 0.25,
      );
    }
}
let sideShades = null;
// Keep the court at physical scale. Stretch only the plain UI margins on tall phones.
function stage(dt) {
  const h = height - offsetY - 740;
  // Continue the courtyard beyond the walls on shorter portrait screens.
  if (offsetX > 0) {
    ctx.drawImage(art.garden, 0, 0, 887, 1360, -offsetX, -offsetY, width, 603 + offsetY);
    if (!sideShades) {
      sideShades = [0, 360].map((x) => {
        const side = x === 0 ? -1 : 1;
        const g = ctx.createLinearGradient(x, 0, x + side * 14, 0);
        g.addColorStop(0, '#612d1466');
        g.addColorStop(1, '#612d1400');
        return [x, side * 14, g];
      });
    }
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = sideShades[i][2];
      ctx.fillRect(sideShades[i][0], -offsetY, sideShades[i][1], 602 + offsetY);
    }
  }
  // Extra skyward ground on taller devices. Never stretch the grid or parapets.
  if (offsetY > 42) ctx.drawImage(art.bastion, 0, 0, 1080, 72, 0, -offsetY, 360, offsetY - 41);
  ctx.drawImage(art.bastion, 0, -42, 360, 588);
  ctx.drawImage(art.garden, 0, 1360, 887, 414, -offsetX, 602, width, 138 + h);
  if (court3d?.available()) return;
  sprite('lava', 180 + sin(dt * 0.0009) * 26, 573, 423, 66);
  ctx.save();
  ctx.fillStyle = '#84251365';
  ctx.fillRect(0, 540, 360, 66);
  ctx.restore();

  ctx.drawImage(art.bastion, 180, 1757, 500, 7, 0, 605, 360, 4);
  sprite('turrets', 180, 588, 360, 120);
  light(180, 540, 180, '#ffb237', 0.15, 0.035);
}
