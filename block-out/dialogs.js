"use strict";
let hits = [],
  toggleAt = [-1, -1, -1],
  offsetY = 0;
function button(x, y, w, h, action, paint) {
  let id = hits.length;
  hits.push({ x, y: y + offsetY, w: Math.max(w, 44), h: Math.max(h, 44), action, id });
  if (pressed?.id === id && !swipe?.axis)
    group(
      x,
      y + 2,
      () => {
        c.translate(-x, -y);
        paint();
      },
      0.96,
      0,
      0.93,
    );
  else paint();
}
function closeButton(x, y, fn = closeModal) {
  button(x, y, 44, 44, fn, () => {
    at(30, x, y, 46);
    at(31, x, y, 41);
    at(32, x, y, 23);
  });
}
function actionButton(y, t, fn, w = 194, red = false, cost = 0) {
  let h = w < 182 ? 73 : 81;
  button(180, y, w, h, fn, () => {
    const base = t === "Continue" ? 174 : t === "Try Again" ? 168 : red && w >= 182 ? 152 : 144;
    const face = base === 144 && red ? 146 : base + 1;
    if (w > 205) {
      twin(base, 180, y, w + 7, h + 10, 224);
      twin(face, 180, y - 1, w, h, 213);
    } else {
      pair(base, 180, y, w + 8, h + 10);
      pair(face, 180, y - 1, w, h);
    }
    let color = red ? "#600907" : "#144412";
    if (!cost) label(t, 180, y - 2, t === "Play" ? 37 : 28, w - 33, "white", color);
    else {
      label(t, 180 - w * 0.215, y - 1, 25, w * 0.46, "white", color);
      at(111, 180 + w * 0.136 - 10, y - 1, 28);
      label(cost, 180 + w * 0.279, y - 1, 25, w * 0.27, "white", color);
    }
  });
}
function money() {
  return stress ? "9,999,999,999" : Math.round(displayCoins);
}
function wallet(y, light = false, right = 149) {
  let w = Math.min(right - 25, String(money()).length > 6 ? 124 : 76);
  well(light ? 158 : 112, 25 + w / 2, y, w, 32, light ? 23 : 7, light ? 40 : 47);
  at(113, 28, y, 33);
  label(money(), 33 + w / 2, y, 20, w - 28, light ? "#18225a" : "white", light ? null : "#171348");
}
function toggles() {
  ["Sounds", "Musics", "Haptics"].forEach((name, i) => {
    let y = 242 + 53 * i,
      on = save.options[i],
      v = ease((now - toggleAt[i]) / 0.14);
    button(
      180,
      y,
      255,
      49,
      () => {
        save.options[i] = !on;
        if (i === 0 && on) for (let voice of voices.values()) voice.pause();
        toggleAt[i] = now;
        persist();
        sfx("confirm");
      },
      () => {
        at([140, 142, 143][i], 79, y, i === 1 ? 31 : 36);
        label(name + ":", 148, y, 20, 87);
        twin(33, 249, y, 105, 40, 45);
        label("Off", 226, y, 17, 42, "#6258bc");
        label("On", 273, y, 17, 42, "#6258bc");
        let x = mix(226, 273, on ? v : 1 - v);
        at(on ? 35 : 34, x, y, 50, 37);
        label(on ? "On" : "Off", x, y, 17, 40, on ? "#164404" : "#771211", null);
      },
    );
  });
}
function purchaseLives() {
  if (save.life === 5) {
    closeModal();
    return;
  }
  if (!buy(W.refillPrice)) return;
  save.life = 5;
  save.next = 0;
  heartPulse = now;
  persist();
  sfx("cash");
  after = {
    at: now + 0.65,
    fn: () =>
      ["prelevel", "failed", "retry"].includes(stack.at(-1)) ? launch(game?.n ?? save.level) : closeModal(),
  };
}
function iceOK() {
  save.ice = true;
  persist();
  closeModal();
}
function sparkles(t) {
  for (let i = 0; i < 12; i++) {
    let size = clamp(Math.sin(i * 6.9 + t * 4)) ** 5 * 23;
    if (size > 0.1) at(i % 2 ? 180 : 184, 180 + Math.sin(i * 34) * 125, 224 + Math.cos(i * 2) * 158, size);
  }
}
function prizeLights(t) {
  const lights = [
    [102, 99, 18],
    [193, 63, 10],
    [171, 83, 9],
    [54, 155, 8],
    [246, 81, 7],
    [56, 340, 18],
    [263, 315, 28],
    [159, 253, 10],
    [189, 279, 13],
    [122, 321, 10],
  ];
  c.save();
  c.globalCompositeOperation = "lighter";
  lights.forEach(([x, y, w], i) => {
    const v = (0.5 + 0.5 * Math.cos(t * 4 + i * 0.71 + (i > 4 ? 2 : 0))) ** 2;
    fade(0.28 + v * 0.7, () => {
      at(180, x, y, w * (0.8 + 0.46 * v));
      at(185, x, y, w * 0.37);
    });
  });
  c.restore();
}
function failedHeart(y, t) {
  const u = ease((t - 0.06) / 0.26),
    size = mix(140, 61, u);
  // Part1 is the entire cracked heart. Parts2–4 are its nested badge rims.
  group(
    180,
    mix(y, 198, u),
    () => {
      for (let k = 0; k < 3; k++) {
        const a = ease((t - 0.045 * k) / 0.19);
        fade(a, () => at(164 + k, 0, k === 0 ? 4 : 0, size * [1.31, 1.22, 1.17][k] * a));
      }
      at(167, 0, 0, size);
    },
    1 + 0.12 * Math.sin((2 * Math.PI * t) / 0.32),
    Math.sin(37 * t) * (1 - u) * 0.1,
  );
}
function congratulations(t) {
  fade(clamp(t * 6), () => rect(0, 0, 360, 800, "#0b05268c"));
  let ids = [187, 192, 196, 201, 206, 211, 217, 222, 227];
  ids.forEach((id, i) => {
    let u = clamp((t - 0.075 * i) / 0.42),
      s = ease(u) + Math.sin(Math.PI * u) * 0.3;
    let x = i < 5 ? 66 + i * 57 : 94 + (i - 5) * 60,
      y = i < 5 ? 350 : 420;
    if (s)
      group(
        x,
        y - 90 * (1 - u) ** 2,
        () => {
          c.shadowColor = "#190453";
          c.shadowOffsetY = 9;
          c.shadowBlur = 9;
          at(id, 0, 0, i === 8 ? 41 : 63);
        },
        s,
        0.06 * Math.sin(now * 5 + i),
      );
  });
  sparkles(t);
  button(
    180,
    400,
    360,
    810,
    () => {
      if (t >= cfg[3]._openInputsAt) results();
    },
    () => {},
  );
}
function dialog(id, t) {
  const n = game?.n ?? save.level;
  if (["cards", "daily", "offer", "chest", "gift"].includes(id)) return rewardDialog(id, t);
  switch (id) {
    case "journey":
      journeyCard();
      break;
    case "buyPre": {
      const i = preOffer;
      shell(180, 380, 342, 435);
      title(i ? "Extra Time" : "Super Rocket", 180, 172, 39, 260);
      closeButton(327, 211);
      wallet(111);
      at(i ? art.Prelevel_Booster_Icon_Duration : art.Prelevel_Offers_SuperRocket, 180, 302, 98);
      label(i ? "Add 10 seconds on exit" : "Fire a rocket on exit", 180, 405, 23, 275);
      actionButton(
        510,
        "Get 3",
        () => armPre(i, true),
        222,
        false,
        i ? preConfig.preBoosterDurationPrice : preConfig.preBoosterRocketPrice,
      );
      break;
    }
    case "levels":
      levelBook();
      break;
    case "lesson":
      lessonCard(n, t);
      break;
    case "prelevel":
      shell(180, 421, 340, 354);
      title("Level " + save.level, 180, 245, 43, 270);
      closeButton(327, 286);
      twin(96, 180, 375, 267, 126, 93);
      label("Select Boosters:", 180, 336, 18, 210, "#352676", null);
      if (save.level >= preConfig.preBoosterUnlockLevel) {
        [134, 227].forEach((x, i) =>
          button(
            x,
            385,
            72,
            74,
            () => armPre(i),
            () => {
              const selected = preSelected[i];
              pair(101, x, 385, 71, 71);
              pair(selected ? art.Prelevel_Booster_Btn_Green : art.Prelevel_Booster_Btn_Blue, x, 385, 64, 64);
              group(
                x,
                382,
                () => at(i ? art.Prelevel_Booster_Icon_Duration : art.Prelevel_Offers_SuperRocket, 0, 0, 40),
                selected ? 1.08 + 0.025 * Math.sin(now * 7) : 1,
              );
              if (save.pre[i]) {
                at(133, x + 24, 411, 24);
                label(save.pre[i], x + 24, 411, 15, 17);
                if (selected) at(art.icon_star, x - 23, 362, 24);
              } else {
                well(132, x, 412, 68, 20, 21);
                at(124, x - 22, 412, 20);
                label(
                  i ? preConfig.preBoosterDurationPrice : preConfig.preBoosterRocketPrice,
                  x + 9,
                  412,
                  14,
                  37,
                );
              }
            },
          ),
        );
      } else
        [134, 227].forEach((x) =>
          button(
            x,
            385,
            70,
            70,
            () => say("Unlocks at Level 12"),
            () => {
              pair(101, x, 385, 71, 71);
              pair(103, x, 385, 64, 64);
              group(
                x,
                385,
                () => at(102, 0, 0, 34),
                1,
                toast && now - toast.start < 0.3 ? 0.17 * Math.sin(now * 55) : 0,
              );
            },
          ),
        );
      actionButton(509, "Play", retry);
      break;
    case "profile":
      shell(180, 358, 342, 393);
      title("Profile", 180, 164, 43, 255);
      closeButton(327, 201);
      at(16, 180, 285, 117);
      at(17, 180, 285, 139);
      title("Level " + save.level, 180, 396, 29, 200);
      if (full)
        button(
          180,
          451,
          214,
          45,
          () => showModal("levels", true),
          () => {
            pair(art.Prelevel_Booster_Btn_Blue, 180, 451, 200, 44);
            label("Select Level", 180, 450, 21, 171);
          },
        );
      button(
        180,
        505,
        210,
        46,
        () => setPower(!full),
        () => {
          pair(145, 180, 505, 200, 46);
          label(full ? "Campaign" : "Full Power", 180, 504, 21, 176);
        },
      );
      break;
    case "settings":
    case "pause":
      shell(180, id === "pause" ? 379 : 342, 342, id === "pause" ? 442 : 374);
      title(id === "pause" ? "Pause" : "Settings", 180, 160, id === "pause" ? 56 : 45, 262);
      closeButton(327, 202);
      toggles();
      rect(58, 381, 244, 3, "#7566dd");
      rect(58, 380, 244, 1, "#2b1b89");
      if (id === "pause") {
        actionButton(434, "Resume", closeModal, 175);
        if (!game.won) actionButton(522, "Quit", () => showModal("quit", true), 175, true);
      } else actionButton(446, "OK", closeModal, 175);
      break;
    case "lives":
      shell(180, 362, 342, 410);
      wallet(109);
      title("More Lives", 180, 162, 46, 247);
      closeButton(327, 201);
      // The supplied inset has large round caps on all four sides.
      for (const [sy, sh, dy, dh] of [
        [0, 62, 217, 24],
        [62, 13, 241, 64],
        [75, 62, 305, 24],
      ]) {
        for (const [sx, sw, dx, dw] of [
          [0, 62, 67, 24],
          [62, 12, 91, 178],
          [74, 62, 269, 24],
        ])
          c.drawImage(img(104), sx, sy, sw, sh, dx, dy, dw + 0.2, dh + 0.2);
      }
      fade(0.2, () => at(105, 180, 273, 164));
      at(106, 180, 273, 108 + clamp(1 - (now - heartPulse) * 3) * 13);
      label(save.life, 180, 274, 39, 53, "white", "#670911");
      label("Time to next life", 180, 353, 20, 246);
      well(107, 180, 392, 122, 35, 13, 56);
      at(108, 134, 392, 39);
      group(
        134,
        392,
        () => {
          rect(-1, -11, 2, 12, "#2d2056");
          rect(-1, 0, 10, 2, "#2d2056");
        },
        1,
        now * 0.7,
      );
      label(save.life === 5 ? "Full" : mmss(Math.max(0, (save.next - Date.now()) / 1000)), 195, 392, 25, 85);
      actionButton(473, "Refill", purchaseLives, 194, false, 900);
      if (save.level >= 20 && save.life < 5)
        button(
          180,
          594,
          198,
          66,
          () => {
            if (save.life === 5) return;
            save.life++;
            if (save.life === 5) save.next = 0;
            persist();
            heartPulse = now;
            sfx("confirm");
            if (stack.at(-1) === "prelevel" || stack.at(-1) === "failed") launch(game?.n ?? save.level);
            else closeModal();
          },
          () => {
            pair(176, 180, 594, 190, 68);
            pair(177, 180, 593, 184, 63);
            at(178, 119, 591, 36);
            label("+1 Life", 203, 591, 25, 112, "#fff", "#76200c");
            label("Offline preview", 180, 642, 14, 180);
          },
        );
      break;
    case "retry":
    case "iceIntro": {
      let ice = id === "iceIntro";
      shell(180, 376, 342, 441);
      title(ice ? "Ice Door!" : "Level " + n, 180, 164, 41, 250);
      closeButton(327, 202, ice ? iceOK : closeModal);
      if (ice) {
        at(330, 180, 300, 155, 148);
        at(331, 180, 300, 113);
        label("Clear blocks to crack open", 180, 406, 20, 285);
        label("the Ice Door!", 180, 431, 20, 270);
        actionButton(515, "OK", iceOK);
      } else {
        at(150, 180, 304, 142);
        label(unlimited() || full ? "Restart this level?" : "You will lose 1 life!", 180, 415, 22, 266);
        actionButton(494, "Retry", retry);
      }
      break;
    }
    case "timeout":
      label(game.exploded ? "Bomb Exploded" : "Out Of Time", 180, 186, 44, 272, "#fff1e4", "#6a0907", 2);
      group(
        180,
        366,
        () => at(156, 0, 0, 203),
        1 + 0.04 * Math.sin(t * 10) * Math.exp(-t),
        0.04 * Math.sin(4 * t),
      );
      label("+30 sec", 180, 511, 43, 246);
      actionButton(630, "Add Time", extend, 248, false, extraCost());
      break;
    case "quit":
    case "continue": {
      let quitting = id === "quit",
        y = quitting ? 196 : 171;
      wallet(y - 27);
      strip(151, -80, y - 3, 520, 402, 0, 178);
      rect(0, y + 60, 360, 166, "#281966");
      label(quitting ? "Are You Sure?" : "Continue?", 180, y + 41, 29, 295);
      closeButton(324, y + 12, quitting ? closeModal : fail);
      if (game.lost) {
        failedHeart(y + 142, now - game.breakAt);
      } else at(150, 180, y + 142, (quitting ? 133 : 154) * (1 + 0.035 * Math.sin(t * 6)));
      label(unlimited() || full ? "No life will be lost" : "You will lose 1 life!", 180, y + 245, 21, 288);
      actionButton(
        y + 312,
        quitting ? "Quit" : "Play On",
        quitting ? fail : extend,
        quitting ? 194 : 222,
        quitting,
        quitting ? 0 : extraCost(),
      );
      break;
    }
    case "failed":
      shell(180, 379, 342, 442);
      group(180, 188, () => at(163, 0, 0, 192), 1 + 0.085 * Math.sin(17 * t) * Math.exp(-6 * t));
      closeButton(327, 202, town);
      title("Level " + n, 180, 284, 33, 244);
      at(160, 180, 378, 178);
      well(161, 180, 427, 89, 40, 42);
      label(prize(game), 180, 427, 30, 64, "#ffc84e");
      pair(162, 234, 427, 49, 56);
      actionButton(518, "Try Again", retry);
      break;
    case "results":
      shell(180, 365, 342, 472);
      group(180, 131, () => {
        for (const direction of [1, -1]) {
          group(0, 0, () => draw(172, -0.1, -90, 180, 179), direction, 0, 1);
        }
      });
      at(171, 180, 141, 256);
      closeButton(327, 174, () => collect(true));
      title("Level " + n, 180, 230, 33, 250);
      group(
        180,
        319,
        () => {
          fade(0.58, () => at(182, 0, 0, 221));
          c.globalCompositeOperation = "lighter";
          fade(0.53, () => at(186, 0, 0, 187));
          fade(0.19, () => at(182, 0, 0, 178));
        },
        1,
        t * 0.24,
      );
      at(173, 180, 315, 138);
      well(161, 180, 362, 96, 42, 42);
      label(game.newWin ? prize(game) : "Cleared", 180, 362, 32, 81, "#ffcb50");
      if (game.milestone) label("Journey  " + game.milestone, 180, 640, 21, 310, "#ffe987");
      prizeLights(t);
      actionButton(434, "Continue", () => collect());
      if (game.newWin)
        button(
          180,
          530,
          181,
          77,
          () => collect(false, true),
          () => {
            pair(176, 180, 530, 184, 79);
            pair(177, 180, 529, 177, 72);
            at(178, 139, 528, 41);
            label("Get", 208, 515, 19, 81, "#721d12", null);
            at(179, 183, 540, 23);
            label(prize(game) * 2, 211, 540, 20, 48);
            label("Offline preview", 180, 575, 11, 185);
          },
        );
      break;
  }
}
function overlays() {
  let id = closing?.id || modal;
  if (!id) return;
  let t = now - (closing?.start ?? opened),
    quick = id === "timeout" || id === "lives",
    u = closing ? 1 - clamp(t / 0.18) : clamp(t / (quick ? 0.042 : 0.18));
  hits = [];
  if (id === "storeOverlay") {
    const parent = stack.findLast((s) => s && s !== "lives");
    if (parent && ["failed", "prelevel", "timeout", "continue"].includes(parent)) {
      offsetY = (H - 800) / 2;
      group(0, offsetY, () => dialog(parent, 1));
      offsetY = 0;
      hits = [];
    }
    fade(closing ? u : 1, () => {
      rect(0, 0, 360, H, "#000000f7");
      shop(true);
    });
    return;
  }
  offsetY = (H - 800) / 2;
  if (id === "congrats") {
    group(0, offsetY, () => congratulations(t));
    offsetY = 0;
    return;
  }
  if (game?.lost && (id === "quit" || id === "continue") && now - game.breakAt > 0.3) {
    rect(0, 0, 360, H, "#000000d8");
    group(0, offsetY + 670 * clamp((now - game.breakAt - 0.3) / 0.24) ** 2, () => dialog(id, t));
    hits = [];
    offsetY = 0;
    return;
  }
  if (id === "quit") {
    const q = cfg[6],
      progress = clamp(t / (closing ? closing.duration : q.StuckAreYouSure.enterDuration)),
      shift = closing
        ? curve(q.StuckAreYouSureMoveDownAnimationCurve, progress)
        : 1 - curve(q.StuckAreYouSureEnterAnimationCurve, progress),
      dy = (H - offsetY - 140) * shift;
    rect(0, 0, 360, H, "#000000d8");
    // Keep both sets of labels separate until the wallet clears the base of Pause.
    if (dy > 465) {
      const alpha = closing ? ease((progress - 0.71) / 0.29) : clamp((dy - 465) / 125);
      fade(alpha, () => group(0, offsetY, () => dialog("pause", t)));
      hits = [];
    }
    offsetY += dy;
    group(0, offsetY, () => dialog("quit", now - (closing?.opened ?? opened)));
    if (progress < 1 || closing) hits = [];
    offsetY = 0;
    return;
  }
  fade(!closing && dissolve ? 1 : u, () =>
    rect(
      0,
      0,
      360,
      H,
      id === "lives" ? "#000000fc" : id === "timeout" || id === "results" ? "#000000ed" : "#000000d8",
    ),
  );
  let scale = closing
    ? 0.86 + 0.14 * u
    : quick
      ? 0.98 + 0.02 * ease(u)
      : 0.74 + 0.26 * ease(u) + curve(cfg[9].PopUpOpenScaleCurve, clamp(t / 0.29)) * 0.79;
  fade(u, () =>
    group(
      180,
      H / 2,
      () => {
        c.translate(-180, -400);
        dialog(id, t);
      },
      scale,
    ),
  );
  offsetY = 0;
  if (id === "timeout")
    fade(u, () => {
      wallet(64, true);
      closeButton(324, 76, () => showModal("continue"));
    });
  if (game?.fly) {
    wallet(64, true);
    for (let i = 0; i < 10; i++) {
      let v = clamp((now - game.fly - i * 0.031) / 0.46);
      if (v > 0 && v < 1)
        at(113, mix(180, 30, v) + Math.sin(i) * 62 * Math.sin(v * Math.PI), mix(H / 2 - 86, 49, v * v), 25);
    }
  }
}
