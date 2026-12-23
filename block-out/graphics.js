"use strict";
const canvas = document.querySelector("canvas"),
  images = [],
  { names, cfg } = DATA,
  clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)),
  ease = (t) => 1 - (1 - clamp(t)) ** 3,
  mix = (a, b, t) => a + (b - a) * t;
let c = canvas.getContext("2d"),
  H,
  zoom;
function resize() {
  zoom = Math.min(innerWidth / 360, innerHeight / 680);
  H = clamp(innerHeight / zoom, 680, 820);
  let scale = clamp(devicePixelRatio * zoom, 2, 4);
  canvas.width = 360 * scale;
  canvas.height = H * scale;
  canvas.style.width = 360 * zoom + "px";
  canvas.style.height = H * zoom + "px";
  c.scale(scale, scale);
  c.imageSmoothingQuality = "high";
}
resize();
window.onresize = resize;
const blank = document.createElement("canvas");
blank.width = blank.height = 1;
const pendingImages = new Map();
async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
function original(i) {
  if (!pendingImages.has(i)) {
    const task = loadImage(DATA.files[i])
      .then((image) => (images[i] = image))
      .catch(() => {
        console.warn("Missing sprite", DATA.files[i]);
        images[i] = blank;
        setTimeout(() => delete images[i], 5000);
      })
      .finally(() => pendingImages.delete(i));
    pendingImages.set(i, task);
  }
  return pendingImages.get(i);
}
async function loadSheet(name) {
  const frames = sheets[name];
  try {
    const sheet = await loadImage(name + ".webp");
    for (const [i, x, y, w, h] of frames) {
      images[i] = layer(w, h, (ctx) => ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h));
    }
  } catch (error) {
    console.warn("Using original sprites for", name, error);
    await Promise.all(frames.map(([i]) => original(i)));
  }
}
const boardReady = Promise.all([
  loadSheet("board"),
  loadImage("data:image/png;base64," + DATA.sdf).then((font) => (images[3] = font)),
]);
function loadTown() {
  return Promise.all([
    loadSheet("town"),
    loadImage("poster.webp").then((poster) => (images[29] = poster)).catch(() => original(29)),
  ]);
}
function curve(v, t) {
  let k = v.m_Curve,
    i = k.findIndex((x) => x.time > t);
  if (i < 0) return k.at(-1).value;
  if (!i) return k[0].value;
  let a = k[i - 1],
    b = k[i],
    d = b.time - a.time,
    u = (t - a.time) / d;
  const bez = (x, y, p, q, r) =>
    x * (1 - r) ** 3 + 3 * p * r * (1 - r) ** 2 + 3 * q * r * r * (1 - r) + y * r ** 3;
  let p = a.weightedMode & 2 ? a.outWeight : 1 / 3,
    q = b.weightedMode & 1 ? b.inWeight : 1 / 3;
  if (p !== 1 / 3 || q !== 1 / 3) {
    let l = 0,
      h = 1;
    for (let j = 0; j < 12; j++) {
      let f = (l + h) / 2;
      if (bez(0, 1, p, 1 - q, f) < u) l = f;
      else h = f;
    }
    u = (l + h) / 2;
  }
  return bez(a.value, b.value, a.value + p * d * a.outSlope, b.value - q * d * b.inSlope, u);
}
function layer(w, h, fn) {
  let o = document.createElement("canvas"),
    old = c;
  o.width = Math.ceil(w);
  o.height = Math.ceil(h);
  c = o.getContext("2d");
  fn(c);
  c = old;
  return o;
}
function group(x, y, fn, s = 1, r = 0, sy = s) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(s, sy);
  fn();
  c.restore();
}
function fade(a, fn) {
  if (a <= 0) return;
  let old = c.globalAlpha;
  c.globalAlpha *= clamp(a);
  fn();
  c.globalAlpha = old;
}
function clip(x, y, w, h, fn) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  fn();
  c.restore();
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function grad(y, h, ...colors) {
  let g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((co, i) => g.addColorStop(i / (colors.length - 1), co));
  return g;
}
function glow(x, y, w, h, col) {
  group(
    x,
    y,
    () => {
      let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, col);
      g.addColorStop(1, "transparent");
      rect(-1, -1, 2, 2, g);
    },
    w,
    0,
    h,
  );
}
function img(i) {
  if (typeof i === "string") i = names.indexOf(i);
  if (typeof i !== "number") return i;
  if (images[i]) return images[i];
  // The next animation frame picks up the decoded sprite.
  if (DATA.files[i]) original(i);
  return blank;
}
function draw(i, x, y, w, h) {
  let im = img(i);
  c.drawImage(im, x, y, w, h ?? (w * im.height) / im.width);
}
function at(i, x, y, w, h) {
  let im = img(i);
  h ??= (w * im.height) / im.width;
  draw(im, x - w / 2, y - h / 2, w, h);
}
function pair(i, x, y, w, h) {
  group(x, y, () => {
    draw(i, -w / 2, -h / 2, w / 2 + 0.12, h);
    c.scale(-1, 1);
    draw(i, -w / 2, -h / 2, w / 2 + 0.12, h);
  });
}
// Cap-preserving stretch in either direction, including asymmetrical ends.
function strip(i, x, y, w, h, l, r = l, vert = false, scale) {
  let im = img(i),
    n = vert ? im.height : im.width,
    k = vert ? im.width : im.height,
    m = vert ? h : w;
  let f = Math.min(scale ?? (vert ? w : h) / k, m / (l + r)),
    a = l * f,
    b = r * f;
  function part(src, len, dst, size) {
    if (len <= 0 || size <= 0) return;
    if (vert) c.drawImage(im, 0, src, k, len, x, y + dst, w, size + 0.08);
    else c.drawImage(im, src, 0, len, k, x + dst, y, size + 0.08, h);
  }
  part(0, l, 0, a);
  part(l, n - l - r, a, m - a - b);
  part(n - r, r, m - b, b);
}
function well(i, x, y, w, h, l, r = l) {
  strip(i, x - w / 2, y - h / 2, w, h, l, r);
}
function shell(x, y, w, h) {
  strip(95, x - w / 2 - 3, y - h / 2, w + 6, h + 13, 248, 248, true);
}
function twin(i, x, y, w, h, l) {
  group(x, y, () => {
    strip(i, -w / 2, -h / 2, w / 2 + 0.1, h, l, 0);
    c.scale(-1, 1);
    strip(i, -w / 2, -h / 2, w / 2 + 0.1, h, l, 0);
  });
}
// Resolve the signed distances at double resolution before tinting each glyph.
const lines = new Map(),
  glyphs = new Map();
function glyph(id, th, res) {
  const key = [id, th, res].join();
  if (!glyphs.has(key)) {
    let [x, y, w, h] = DATA.font[id];
    glyphs.set(
      key,
      layer((w + 18) * res, (h + 18) * res, (g) => {
        g.drawImage(images[3], x - 9, y - 9, w + 18, h + 18, 0, 0, g.canvas.width, g.canvas.height);
        let a = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
        for (let i = 3; i < a.data.length; i += 4)
          a.data[i] = clamp(((a.data[i] - th) * res) / 14 + 0.5) * 255;
        g.putImageData(a, 0, 0);
      }),
    );
  }
  return glyphs.get(key);
}
function label(str, x, y, size, max = 350, ink = "#fffaf0", outline = "#19133e", bold = 1) {
  str = String(str);
  const bow = str === "Pause" && bold === 2;
  const res = bold === 2 || bow ? 4 : 2;
  let key = [str, ink, outline, bold].join("|"),
    o = lines.get(key);
  if (!o) {
    let chars = Array.from(str, (s) => (DATA.font[s] ? s : "?")),
      w = chars.reduce((n, a) => n + DATA.font[a][8], 0);
    function run(th, color, off) {
      let tmp = layer((w + 26) * res, 82 * res, (g) => {
        g.scale(res / 2, res / 2);
        let pen = 13;
        for (let id of chars) {
          let [, , , , , , bx, by, advance] = DATA.font[id];
          const center = pen + advance / 2,
            q = ((center - 13) * 2) / w - 1;
          g.save();
          g.translate(center * 2, 64 + off * 2);
          if (bow) {
            g.translate(0, 13 * q * q);
            g.rotate(0.14 * q);
          }
          const im = glyph(id, th, res);
          g.drawImage(
            im,
            (bx - advance / 2 - 9) * 2,
            (18 - by - 9) * 2,
            (im.width * 2) / res,
            (im.height * 2) / res,
          );
          g.restore();
          pen += advance;
        }
        g.globalCompositeOperation = "source-in";
        rect(0, 0, (w + 26) * 2, 164, color);
      });
      draw(tmp, 0, 0, tmp.width);
    }
    o = layer((w + 26) * res, 82 * res, () => {
      if (outline) {
        if (bold === 2) {
          let red = outline === "#6a0907";
          run(43, outline, bow ? 5 : 6);
          run(43, red ? "#8b100a" : "#382a99", bow ? 4 : 5);
          run(43, outline, 0);
          run(54, red ? "#bf2619" : "#5e4eea", 0);
          run(113, outline, 1);
        } else {
          run(85, outline, 4);
          run(96, outline, 0);
        }
      }
      run(131, ink, 0);
    });
    if (lines.size > 155) lines.clear();
    lines.set(key, o);
  }
  let s = Math.min(size / 100, max / ((o.width * 2) / res - 52));
  draw(o, x - (o.width * s) / res, y - 64 * s, (o.width * s * 2) / res, 164 * s);
}
function title(t, x, y, size, w) {
  if (stress)
    t =
      {
        Pause: "Oyun duraklatıldı",
        Settings: "Oyun Ayarları",
        Profile: "Oyuncu Profili",
        "More Lives": "Daha Fazla Can",
        Leaderboard: "Liderlik Sıralaması",
        Teams: "Takımlar",
        Collection: "Koleksiyon",
        "Ice Door!": "Buz Kapısı!",
        Rocket: "Roket",
        UFO: "Uçan Daire",
      }[t] || t.replace("Level ", "Başlangıç Seviyesi ");
  label(t, x, y, size, w, "#fffefa", "#1a1056", 2);
}
