"use strict";
// All activities stay in the current save. Cached economy rows live in rewards.js.
const dayId = () => Math.floor(Date.now() / 86400000);
const weekId = () => Math.floor((dayId() + 3) / 7);
const available = (n) => full || save.level >= n;
const tasks = () =>
  (save.local ??= {
    joined: false,
    sent: 0,
    cards: {},
    packs: [],
    stars: 0,
    complete: [],
    firstDay: dayId(),
    offers: 0,
  });
const weeklyGoals = [10, 5, 1];
const weeklyPrizes = Object.values(rewards.weekly.rewards);
function wonActivity(g) {
  const a = tasks();
  if (g.n >= rewards.weekly.firstLevelToShow) {
    if (a.week !== weekId()) {
      a.week = weekId();
      a.score = 0;
    }
    a.score++;
  }
  const o = rewards.offer;
  if (
    g.n >= o.firstLevelToShow &&
    (g.n - o.firstLevelToShow) % o.showFrequency === 0 &&
    a.offers < o.maxShowCount
  ) {
    a.offer = g.n;
    a.offers++;
  }
}
function weighted(pool, weight) {
  let value = Math.random() * pool.reduce((s, p) => s + weight(p), 0);
  return pool.find((p) => (value -= weight(p)) < 0) || pool.at(-1);
}
function grantLocal(r) {
  const { currencyType: k, amount: v, timeSpan, collectionPackType: pack } = r;
  if (k === 13) return r.rewards.map(grantLocal).join("  ");
  if (k === 14) {
    for (let j = 0; j < v; j++) tasks().packs.push(pack);
    return "+" + v + " Pack " + pack;
  }
  if (k === 1) {
    save.coins += v;
    return "+" + v + " coins";
  }
  if (k === 2) {
    const [h, m] = timeSpan.split(":").map(Number),
      mins = 60 * h + m;
    save.unlimited = Math.max(save.unlimited || 0, Date.now()) + mins * 60000;
    save.life = 5;
    save.next = 0;
    return mins + " min free lives";
  }
  if (k >= 3 && k <= 5) {
    save.tools[5 - k] += v;
    return "+" + v + " " + ["UFO", "Rocket", "Freeze"][k - 3];
  }
  return "";
}
function claimWeek() {
  const a = tasks(),
    rank = weeklyGoals.findIndex((v) => v <= a.score);
  if (rank < 0 || a.week !== weekId() || a.claimed === weekId()) return;
  a.claimed = weekId();
  save.coins += weeklyPrizes[rank];
  persist();
  say("+" + weeklyPrizes[rank] + " coins", true);
}
function teamAction(kind) {
  const a = tasks(),
    cfg = rewards.teams,
    nowMs = Date.now();
  if (!a.joined) {
    if (kind === "create" && !buy(cfg.createCost)) return;
    a.joined = kind === "create" ? "My Team" : "Town Builders";
    say("Local team ready", true);
  } else if (kind === "give") {
    if (a.until > nowMs && a.sent >= cfg.maxHelpCount) return;
    if (!(a.until > nowMs)) {
      a.sent = 0;
      a.until = nowMs + 1000 * cfg.defaultHelpCooldown;
    }
    a.sent++;
    save.coins += cfg.helpSupportReward;
    say("+" + cfg.helpSupportReward + " coins", true);
  } else {
    if (save.life >= 5 || a.request > nowMs) return;
    a.request = nowMs + 1000 * cfg.defaultHelpCooldown;
    save.life = Math.min(5, save.life + cfg.maxHelpCount);
    if (save.life === 5) save.next = 0;
    say("Lives restored locally", true);
  }
  persist();
}
let themeIndex = 0,
  reveal,
  rewardText;
const allCards = rewards.album.Themes.flatMap((t) => t.Cards);
const cardWeights = new Map(
  rewards.collection.cardMultipliers.map((v) => [v.starCount + ":" + v.isGoldCard, v.multiplier]),
);
function openPack() {
  const a = tasks();
  if (modal || (!a.packs.length && a.welcome && !full)) return;
  const type = a.packs.shift() || 1;
  a.welcome = true;
  reveal = [];
  const count = rewards.album.Packs.find((q) => q.Id === type).CardCount;
  for (let j = 0; j < count; j++) {
    const card = weighted(allCards, (c) => cardWeights.get(c.StarCount + ":" + c.IsGold));
    if (a.cards[card.Id]) a.stars += card.StarCount;
    a.cards[card.Id] = (a.cards[card.Id] || 0) + 1;
    reveal.push(card);
  }
  themeIndex = rewards.album.Themes.findIndex((t) => t.Cards.includes(reveal[0]));
  const gains = [];
  for (let t of rewards.album.Themes) {
    if (!a.complete.includes(t.Id) && t.Cards.every((c) => a.cards[c.Id])) {
      a.complete.push(t.Id);
      gains.push(grantLocal(rewards.collection.themeRewards.find((x) => x.themeId === t.Id).themeReward));
    }
  }
  if (!a.finished && a.complete.length === rewards.album.Themes.length) {
    a.finished = true;
    gains.push(grantLocal(rewards.collection.collectionReward));
  }
  rewardText = gains.join("  ");
  persist();
  sfx("pack");
  showModal("cards");
}
function openChest() {
  const a = tasks(),
    row = rewards.collection.bonusChests.findLast((q) => q.starCount <= a.stars);
  if (!row) return say("Collect duplicate stars");
  a.stars -= row.starCount;
  rewardText = grantLocal(row.chestReward);
  persist();
  sfx("pack");
  showModal("chest");
}
function dailyClaim() {
  const a = tasks();
  if (a.gift === dayId()) return;
  const table =
    (dayId() === a.firstDay
      ? "dayOne"
      : !save.life || levelData(save.level).rank
        ? "hardLevelOrNoLife"
        : "others") +
    "Probabilities" +
    (available(95) ? "WithCollection" : "");
  a.gift = dayId();
  rewardText = grantLocal(weighted(rewards.daily[table], (v) => v.probability).reward);
  persist();
  sfx("pack");
  showModal("gift");
}
function activityButtons() {
  const a = tasks();
  if (available(rewards.daily.firstLevelToShow) && a.gift !== dayId())
    button(
      316,
      164,
      64,
      74,
      () => showModal("daily"),
      () => {
        at(extra.gift, 316, 157, 57);
        at(extra.chest, 316, 156, 53, 43 + 2 * Math.sin(now * 4));
        label("Daily Gift", 316, 184, 15, 73);
      },
    );
  if (a.offer || full)
    button(
      316,
      245,
      65,
      71,
      () => showModal("offer"),
      () => {
        at(extra.gift, 316, 237, 57);
        at(57, 316, 236, 54);
        label("Special", 316, 264, 15, 73);
      },
    );
}
function smallAction(x, y, w, text, fn, active = true) {
  const paint = () => {
    pair(144, x, y, w + 5, 59);
    pair(145, x, y - 1, w, 54);
    label(text, x, y - 2, 21, w - 16);
  };
  if (active) button(x, y, w, 56, fn, paint);
  else fade(0.53, paint);
}
function cardFace(card, x, y, owned) {
  const gold = card.IsGold;
  const frame = gold ? extra.goldCard : extra.card;
  well(frame, x, y, 93, 103, 40);

  if (owned) {
    label(card.Name, x, y - 12, 16, 78, gold ? "#ffde6e" : "white");
    for (let i = 0; i < card.StarCount; i++)
      at(extra.star, x + (i - (card.StarCount - 1) / 2) * 14, y + 12, 15);
    label("x" + tasks().cards[card.Id], x, y + 32, 14, 62);
  } else at(art.Journey_Icon_Lock, x, y, 27);
}
function localTab(i) {
  const a = tasks(),
    dy = (H - 800) * 0.5 + Math.min(0, (H - 740) * 0.48);
  offsetY = dy;
  group(0, dy, () => {
    wallet(172, true, 128);
    label("Local play", 259, 172, 20, 143, "#ffe592");
    if (i === 1) {
      const score = a.week === weekId() ? a.score : 0,
        claimed = a.claimed === weekId();
      title("Weekly Challenge", 180, 235, 32, 307);
      label(score + (score === 1 ? " win this week" : " wins this week"), 180, 279, 22, 281);
      for (let j = 0; j < 3; j++) {
        const y = 354 + j * 77;
        well(45, 180, y, 328, 68, 49);
        at(extra[["Gold", "Silver", "Bronze"][j]], 53, y, 48);
        label(
          weeklyGoals[j] + (j === 2 ? " win" : " wins"),
          138,
          y,
          23,
          113,
          score >= weeklyGoals[j] ? "#bbff70" : "white",
        );
        at(113, 224, y, 30);
        label(weeklyPrizes[j], 276, y, 21, 77, "#ffdf77");
      }
      label("Claim one prize per week", 180, 566, 18, 308);
      smallAction(180, 625, 213, claimed ? "Claimed" : "Claim best prize", claimWeek, !!score && !claimed);
    } else if (i === 3) {
      const cfg = rewards.teams,
        sent = a.until > Date.now() ? a.sent : 0;
      at(44, 180, 327, 254);
      title(a.joined || "Town Builders", 180, 479, 31, 282);
      if (!a.joined) {
        label("Practice helping a local team", 180, 523, 19, 304);
        smallAction(92, 590, 146, "Join", () => teamAction("join"));
        smallAction(266, 590, 159, "Create " + cfg.createCost, () => teamAction("create"));
        label("Creation costs " + cfg.createCost + " coins", 180, 646, 16, 300);
      } else {
        label("Help given   " + sent + " / " + cfg.maxHelpCount, 180, 522, 20, 280);
        smallAction(
          92,
          590,
          145,
          "Help  +" + cfg.helpSupportReward,
          () => teamAction("give"),
          sent < cfg.maxHelpCount,
        );
        smallAction(
          266,
          590,
          159,
          save.life === 5 ? "Lives full" : "Ask for lives",
          () => teamAction("ask"),
          save.life < 5 && !(a.request > Date.now()),
        );
        label("Up to 5 helps every 4 hours", 180, 643, 16, 300);
      }
    } else {
      const list = rewards.album.Themes,
        theme = list[themeIndex];
      title(theme.Name, 180, 233, 31, 221);
      for (let sign of [-1, 1]) {
        const x = 180 + sign * 134;
        button(
          x,
          233,
          46,
          46,
          () => {
            capture(0.15);
            themeIndex = (themeIndex + sign + list.length) % list.length;
            sfx("slide");
          },
          () => {
            at(128, x, 233, 45);
            label(sign < 0 ? "<" : ">", x, 232, 24);
          },
        );
      }
      theme.Cards.forEach((card, j) =>
        cardFace(card, 73 + (j % 3) * 107, 311 + Math.floor(j / 3) * 110, a.cards[card.Id]),
      );
      label(Object.keys(a.cards).length + " / " + allCards.length + " cards", 180, 601, 18, 227);
      const ready = a.packs.length || !a.welcome || full;
      smallAction(105, 649, 151, ready ? "Open pack" : "No packs", openPack, ready);
      at(extra["pack" + (a.packs[0] || 1)], 30, 645, 36);
      smallAction(264, 649, 127, a.stars + " stars", openChest);
      at(extra.chest, 324, 641, 44);
    }
  });
  offsetY = 0;
}
function rewardDialog(id, t) {
  const a = tasks();
  shell(180, 390, 342, 474);
  const close = () => {
    if (id === "offer") {
      a.offer = 0;
      persist();
    }
    closeModal();
  };
  title(
    {
      cards: "New Cards",
      daily: "Daily Gift",
      gift: "Daily Gift",
      chest: "Bonus Chest",
      offer: "Special Offer",
    }[id],
    180,
    164,
    39,
    264,
  );
  label("Local play", 180, 220, 18, 250, "#ffe592");
  closeButton(327, 200, close);
  if (id === "cards") {
    reveal.forEach((card, j) => {
      const cols = Math.min(3, reveal.length),
        x = 180 + ((j % cols) - (cols - 1) / 2) * 100;
      const u = clamp((t - 0.065 * j) / 0.28);
      if (u)
        group(
          x,
          336 + (Math.floor(j / 3) - (reveal.length > 3 ? 0.5 : 0)) * 113,
          () => cardFace(card, 0, 0, true),
          ease(u) * Math.max(0.05, Math.abs(Math.cos(u * Math.PI))),
          0,
          ease(u),
        );
    });
    label(rewardText || "Duplicates earn bonus stars", 180, 475, 18, 287);
  } else {
    group(
      180,
      338,
      () => {
        fade(0.35, () => at(182, 0, 0, 230));
        at(id === "offer" ? 57 : extra.chest, 0, 0, 151);
      },
      1 + 0.035 * Math.sin(t * 5),
    );
    if (id === "offer") {
      const [coin, life, ...tools] = rewards.offer.fallBackRewardModels;
      label(coin.amount + " coins   " + life.timeSpan.slice(0, 5) + " free lives", 180, 444, 20, 275);
      tools.forEach((r, j) => {
        at(140 - r.currencyType, 99 + j * 78, 486, 37);
        label("x" + r.amount, 126 + j * 78, 495, 16, 34);
      });
    } else label(id === "daily" ? "One free gift each day" : rewardText, 180, 463, 21, 284);
  }
  smallAction(
    180,
    551,
    200,
    id === "daily" ? "Claim" : id === "offer" ? "Preview only" : "Continue",
    id === "daily" ? dailyClaim : close,
  );
}
