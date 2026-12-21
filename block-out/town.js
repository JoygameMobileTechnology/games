"use strict";
let page = 2,
  tab = 2,
  navMove = null,
  scroll = 0,
  velocity = 0,
  swipe = null,
  scrollEnd = 1900;
const titles = ["Shop", "Leaderboard", "Home", "Teams", "Collection"];
// Keep the header in screen coordinates, even during an interrupted multi-tab jump.
function headerState() {
  if (!navMove) {
    const id = Math.round(page);
    return { id, alpha: clamp((0.5 - Math.abs(page - id)) * 3) };
  }
  const { header, start } = navMove,
    t = now - start;
  if (header.id === tab) return { id: tab, alpha: mix(header.alpha, 1, ease(t / 0.18)) };
  if (t < 0.24) return { id: header.id, alpha: header.alpha * clamp((0.24 - t) / 0.13) };
  return { id: tab, alpha: ease((t - 0.24) / 0.18) };
}
function navigate(i) {
  const header = headerState();
  tab = clamp(i, 0, 4);
  navMove = { start: now, from: page, header };
  sfx("slide");
}
function updateNav(dt) {
  if (navMove) {
    let t = (now - navMove.start) / 0.6;
    page = mix(navMove.from, tab, curve(cfg[0].swipeAnimationCurve, t));
    if (t >= 1) {
      page = tab;
      navMove = null;
    }
  }
  if (swipe?.axis !== "y") {
    scroll += velocity * dt;
    velocity *= Math.exp(-5 * dt);
    if (scroll < 0 || scroll > scrollEnd) {
      scroll = mix(scroll, clamp(scroll, 0, scrollEnd), dt * 17);
      velocity = 0;
    }
  }
}
function navigation() {
  let top = H - 90;
  rect(0, top, 360, 90, grad(top, 90, "#5e4aff", "#392faf"));
  rect(0, top, 360, 10, grad(top, 10, "#1d1a65", "#2d239a", "#7567ff", "#4430be"));
  let x = 0;
  for (let i = 0; i < 5; i++) {
    let amt = clamp(1 - Math.abs(page - i)),
      w = 64.75 + 36.25 * amt,
      mid = x + w / 2;
    button(
      mid,
      H - 45,
      w,
      90,
      () => navigate(i),
      () => {
        if (amt > 0.01) fade(amt, () => strip(8, x - 2, top - 24 * amt, w + 4, 91 + 24 * amt, 78, 0, true));
        if (i > 0 && amt < 0.01) {
          rect(x, top + 18, 1, 44, "#281e88");
          rect(x + 1, top + 18, 1, 44, "#7961ff");
        }
        let bounce =
          i === tab && navMove
            ? curve(cfg[0].selectedIconScaleAnimationCurve, clamp((now - navMove.start) / 0.25))
            : 0;
        at(
          (amt > 0.5 ? [12, 13, 5, 11, 14] : [7, 6, 10, 9, 15])[i],
          mid,
          H - 48 - 27 * amt,
          ([40, 43, 50, 43, 49][i] + amt * [20, 15, 19, 21, 16][i]) * (1 + bounce * 0.3),
        );
        fade((amt - 0.87) / 0.13 - bounce, () => label(titles[i], mid, H - 32, 13, w - 6));
      },
    );
    x += w;
  }
}
function homeHeader() {
  rect(0, 0, 360, 126, grad(0, 126, "#511e7f89", "#672b7061", "#6d398400"));
  rect(0, 55, 360, 56, grad(55, 56, "#89469a40", "#49245344", "#89469a05"));
  button(
    45,
    82,
    57,
    55,
    () => showModal("profile"),
    () => {
      at(16, 45, 82, 48);
      at(17, 45, 82, 58);
    },
  );
  button(
    132,
    82,
    115,
    46,
    () => navigate(0),
    () => {
      well(18, 137, 82, 98, 25, 5, 40);
      at(19, 95, 82, 33);
      at(20, 174, 82, 21);
      label(money(), stress ? 135 : 137, 82, 16, stress ? 58 : 51, "white", "#250b27");
    },
  );
  button(
    244,
    82,
    116,
    46,
    () => (save.life === 5 ? say("Lives full", true) : showModal("lives")),
    () => {
      well(18, 249, 82, 103, 25, 5, 40);
      at(21, 208, 82, 39 + 4 * clamp(1 - (now - heartPulse) * 4));
      if (unlimited()) at(art.PrelevelPopup_CounterUI_Unlimited, 208, 82, 26);
      else label(save.life, 208, 82, 18, 24, "white", "#740117");
      label(
        unlimited()
          ? mmss((save.unlimited - Date.now()) / 1000)
          : save.life >= 5
            ? "Full"
            : mmss(Math.max(0, (save.next - Date.now()) / 1000)),
        252,
        82,
        16,
        49,
        "white",
        "#250b27",
      );
      at(20, 287, 82, 21);
    },
  );
  button(
    324,
    82,
    44,
    44,
    () => showModal("settings"),
    () => {
      pair(22, 324, 82, 39, 39);
      pair(23, 324, 82, 34, 35);
      at(24, 324, 82, 24);
    },
  );
}
function home() {
  const poster = save.poster || Math.min(3, posters.findLastIndex((p) => save.level >= p.level) + 1);
  at(poster === 1 ? 29 : art["poster" + poster], 180, H / 2, H, H);
  if (save.level >= 7 || full)
    button(
      44,
      161,
      63,
      68,
      () => showModal("journey"),
      () => {
        const chapter = posters.findLast((p) => p.level <= save.level);
        at(art[chapter.posterId + "_thumbnail"], 44, 157, 50);
        pair(art.Journey_Poster_Frame_Gold, 44, 157, 53, 53);
        label("Journey", 44, 182, 14, 68);
      },
    );
  activityButtons();
  let y = H - 168;
  if (full)
    button(
      180,
      y - 78,
      179,
      49,
      () => showModal("levels"),
      () => {
        pair(art.Prelevel_Booster_Btn_Blue, 180, y - 78, 175, 46);
        label("Select Level", 180, y - 80, 20, 150);
      },
    );
  button(
    180,
    y,
    196,
    82,
    () => showModal("prelevel"),
    () => {
      pair(26, 180, y, 200, 85);
      pair(25, 180, y - 1, 192, 78);
      label(
        stress ? "Öğretici başlangıç İşi" : (full ? "Tam Güç  " : "Level ") + save.level,
        180,
        y,
        31,
        166,
        "white",
        "#10460a",
      );
    },
  );
}
function locked(i) {
  let y = (H - 800) / 2;
  rect(0, 0, 360, H, i === 3 ? "#0b235c" : "#1a2159");
  if (available([0, 21, 0, 35, 95][i])) return localTab(i);
  if (i === 4) {
    at(49, 180, H / 2, H, H);
    well(50, 180, 566 + y, 352, 46, 40);
    label("Unlock Collection at", 129, 566 + y, 22, 238);
    label("Level 95!", 295, 566 + y, 22, 104, "#ffc62d");
  } else if (i === 3) {
    let scale = Math.min(1, (H - 232) / 535);
    group(
      180,
      137,
      () => {
        well(45, 0, 29, 352, 46, 49, 48);
        label("Teams unlocks at level 35!", 0, 29, 24, 331);
        at(44, 0, 241, 338);
        twin(46, 0, 472, 234, 102, 76);
        at(47, -68, 451, 39);
        at(48, -68, 490, 37);
        label("Free Lives", 12, 451, 18, 142, "#30216b", null);
        label("Free Rewards", 25, 490, 18, 142, "#30216b", null);
      },
      scale,
    );
  } else {
    well(42, 180, 381 + y, 248, 45, 48);
    at(43, 79, 380 + y, 23);
    label("Unlocks at Level 21", 193, 381 + y, 20, 195);
  }
  button(
    180,
    i === 3 ? 166 : i === 4 ? 566 + y : 381 + y,
    346,
    47,
    () => say("Unlocks at Level " + [0, 21, 0, 35, 95][i]),
    () => {},
  );
}
function shop(overlay) {
  const bottom = overlay ? H : H - 90;
  const top = overlay ? 102 : 118;
  if (!overlay) rect(0, 0, 360, H, "#111d58");
  clip(0, top, 360, bottom - top, () => {
    if (!overlay)
      for (let i = 0; i < 3; i++) {
        let start = [152, 405, 1388][i] - scroll,
          end = [405, 1388, 2300][i] - scroll;
        for (let y = start; y < end; y += 89)
          for (let x = 0; x < 360; x += 89) draw([85, 81, 83][i], x, y, 89, Math.min(89, end - y));
        rect(0, start - 7, 360, 15, grad(start - 7, 15, "#ffda9d", "#965645"));
        well([86, 82, 84][i], 180, start, 339, 43, 50);
        label(["Special Offers", "Bundles", "Coins"][i], 180, start, 21, 290);
      }
    for (let i = 0; i < 12; i++) {
      let p = DATA.goods[i],
        y =
          (overlay
            ? i < 6
              ? i
                ? 296 + 181 * (i - 1)
                : 121
              : 1214 + 247 * Math.floor((i - 6) / 2)
            : i === 0
              ? 191
              : i < 6
                ? 443 + 181 * (i - 1)
                : 1430 + 247 * Math.floor((i - 6) / 2)) - scroll;
      if (y > bottom || y < -125) continue;
      let coins = p.coinAmount.toLocaleString("en-US");
      if (i >= 6) {
        let x = i % 2 ? 266 : 94;
        well(73, x, y + 111, 163, 222, 51);
        at(74, x, y + 76, 141);
        at(75 + i - 6, x, y + 72, 129);
        label(coins, x, y + 131, 23, 145);
        well(72, x, y + 182, 144, 48, 40);
        well(71, x, y + 181, 140, 44, 40);
        label("Unavailable", x, y + 180, 17, 130);
        if (y + 200 > 130) button(x, y + 182, 145, 48, offline, () => {});
        continue;
      }
      const progress = overlay ? clamp((now - opened - 0.12 - i * 0.039) / 0.35) : 1;
      const slide = -355 * (1 - progress) ** 3;
      group(slide, 0, () => {
        well(i ? 64 : 70, 180, y + 83, 341, 168, 55, 54);
        fade(0.32, () => at(69, 105, y + 55, 169, 105));
        at(57 + i, 91, y + (i ? 60 : 70), [118, 132, 133, 150, 149, 155][i]);
        label(coins, 130, y + 94, 24, 109, "white", "#671610");
        if (i) at(90, 227, y + 31, 47);
        at(63, 283, y + 30, 46);
        label(p.lifeDurationInHours + "h", 296, y + 46, 15, 53, "white", "#581229");
        [66, 89, 67].forEach((id, k) => {
          let x = 209 + k * 47;
          at(id, x, y + 73, 35);
          label("x" + p.rocketAmount, x + 13, y + 88, 14, 35, "white", "#581229");
        });
        label(p.headerText, 113, y + 134, 22, 192, "white", "#4a065d");
        if (!i) {
          at(56, 50, y + 21, 49);
          label("90%", 50, y + 14, 14, 40);
          label("Off", 50, y + 28, 13, 36);
        }
        if (i === 3 || i === 5) {
          at(55, 44, y + 36, 70);
          group(
            35,
            y + 26,
            () => {
              label(i === 3 ? "Popular" : "Best Offer", 0, 0, 13, 69);
            },
            1,
            -0.82,
          );
        }
        const paintPrice = () => {
          well(53, 284, y + 135, 105, 41, 40);
          well(54, 284, y + 134, 101, 38, 45);
          label(DATA.rules["display-try-" + i], 284, y + 134, 15, 92, "white", "#144311");
        };
        if (progress >= 0.98 && y + 135 > top) button(284, y + 135, 110, 44, offline, paintPrice);
        else paintPrice();
      });
    }
  });
  scrollEnd = (overlay ? 1951 : 2167) - bottom;
  if (overlay) shopHeader(true);
}
function shopHeader(overlay) {
  if (overlay) {
    group(0, -104 * (1 - ease((now - opened) / 0.15)), () => {
      rect(0, 0, 360, 102, grad(0, 102, "#5141d9", "#382cad"));
      rect(0, 96, 360, 7, grad(96, 7, "#7568e3", "#2c237d", "#100b30"));
      wallet(64, true, 123);
      label("Shop", 180, 67, 36, 147);
      button(309, 62, 52, 52, closeModal, () => {
        at(extra.frame, 309, 62, 53);
        at(extra.close, 309, 62, 41);
      });
    });
    return;
  }
  for (let x = -3; x < 360; x += 102) draw(52, x, -3, 102.4, 125);
  label("Shop", 180, 75, 36, 149);
  wallet(64, true, 125);
}
function offline() {
  say("Unavailable offline");
}
function drawTown() {
  for (let i = 0; i < 5; i++)
    if (Math.abs(i - page) < 1) {
      group(360 * (i - page), 0, () =>
        clip(0, 0, 360, H, () => (i === 0 ? shop(false) : i === 2 ? home() : locked(i))),
      );
    }
  const { id, alpha } = headerState();
  fade(alpha, () => {
    if (id === 2) homeHeader();
    else if (id === 0) shopHeader(false);
    else {
      rect(0, 0, 360, 115, grad(0, 115, "#5741f4", "#3f30af"));
      rect(0, 110, 360, 9, grad(110, 9, "#7764e2", "#2c237d", "#0003"));
      title(titles[id], 180, 73, 29, 310);
    }
  });
  if (navMove || swipe?.axis === "x") hits = [];
  navigation();
}
let posterIndex = 0;
function journeyCard() {
  let row = posters[posterIndex],
    unlocked = save.level >= row.level;
  shell(180, 388, 342, 538);
  title("Journey", 180, 125, 46, 240);
  closeButton(327, 166);
  label(row.posterName, 180, 202, 27, 247, "#ffe989");
  at(art[row.posterId + "_thumbnail"], 180, 342, 216);
  pair(unlocked ? art.Journey_Poster_Frame_Gold : art.Journey_Poster_Frame, 180, 342, 224, 224);
  if (!unlocked) at(art.Journey_Icon_Lock, 180, 343, 67);
  for (let sign of [-1, 1]) {
    const next = posterIndex + sign;
    if (posters[next])
      button(
        180 + sign * 139,
        342,
        46,
        68,
        () => {
          capture(0.18);
          posterIndex = next;
          sfx("slide");
        },
        () => {
          at(128, 180 + sign * 139, 342, 43);
          label(sign < 0 ? "<" : ">", 180 + sign * 139, 341, 26);
        },
      );
  }
  label("Level " + row.level + " - " + (row.level + row.levelRange), 180, 476, 22, 239);
  const reward = (available(95) ? rewards.journey : journey).find(
    (x) => x.level >= save.level && x.level <= lastLevel,
  );
  if (reward) {
    const r = reward.rewards[0];
    at(
      r.currencyType === 14
        ? extra["pack" + r.collectionPackType]
        : [null, art.Journey_Icon_Coin, 21, 137, 136, 135][r.currencyType],
      68,
      522,
      39,
    );
    label(
      "Level " +
        reward.level +
        "    " +
        (r.currencyType === 14
          ? "Card pack " + r.collectionPackType
          : r.currencyType === 2
            ? r.timeSpan.slice(0, 5) + " free lives"
            : "+" + r.amount + " " + ["", "coins", "", "UFO", "Rocket", "Freeze"][r.currencyType]),
      195,
      522,
      19,
      204,
    );
  }
  if (unlocked && posterIndex < 3)
    actionButton(
      593,
      "Use",
      () => {
        save.poster = posterIndex + 1;
        persist();
        closeModal();
      },
      180,
    );
  else actionButton(593, "OK", closeModal, 180);
}
