let page = "home",
  modal = "",
  over = "",
  stress = false,
  paused = false,
  forgeBusy = false,
  practicePiece = null,
  rate = 1,
  selection = 0,
  flip = false,
  hull = 1,
  info = 1003,
  slot = 1,
  quoteText = "",
  cards = [],
  prizes = [],
  changes = [],
  adLeft = 5,
  giftTab = 0,
  profileName = "Pip",
  dir = 1,
  preview = false;
const goods = {
  1: 0,
  2: 2,
  999: 1,
  1001: 3,
  1002: 15,
  1008: 16,
  1003: 24,
  1004: 25,
  1006: 25,
  1022: 34,
  1023: 32,
  1024: 24,
  1012: 4,
  1013: 5,
  270016: 12,
  270017: 24,
};
const art = (key, w = 30, h = w, style = "") =>
  '<img draggable="false" src="art/' +
  (typeof key === "number" ? "i" + key : key) +
  '.webp" width="' +
  w +
  '" height="' +
  h +
  '" style="' +
  style +
  '">';
const button = (a, text, cl = "btn", style = "") =>
  '<button type="button" class="' +
  cl +
  '" data-a="' +
  a +
  '" style="' +
  style +
  '">' +
  text +
  "</button>";
const at = (a, text, x, y, w, h, cl = "") =>
  button(
    a,
    text,
    cl,
    "position:absolute;left:" +
      x +
      "px;top:" +
      y +
      "px;width:" +
      w +
      "px;height:" +
      h +
      "px",
  );
const row = (...a) => '<div class="row">' + a.join("") + "</div>",
  line = (a, b) =>
    '<div class="line"><span>' + a + "</span><span>" + b + "</span></div>",
  flow = (a) => '<div class="flow">' + a + "</div>";
const card = (a) => '<div class="card">' + a + "</div>",
  title = (a) => '<div class="title">' + a + "</div>",
  head = (a) => '<div class="head">' + a + "</div>";
const list = (arr, fn) => arr.map(fn).join(""),
  repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const meter = (pct, t, id = "") =>
  '<div class="meter"><i ' +
  (id ? 'id="' + id + '"' : "") +
  ' style="width:' +
  pct +
  '%"></i><span>' +
  t +
  "</span></div>";
const num = (n) => Number(n).toLocaleString("en-US"),
  clock = (n) =>
    [
      ...(n >= 3600 ? [Math.floor(n / 3600)] : []),
      Math.floor(n / 60) % 60,
      Math.floor(n % 60),
    ]
      .map((x) => String(x).padStart(2, "0"))
      .join(":");
const money = (id, v) => art(goods[id] ?? 25, 19) + " " + num(v),
  coin = (id, plus = false) =>
    button(
      "currency:" + id,
      art(goods[id], 23) +
        '<span data-money="' +
        id +
        '"></span>' +
        (plus ? "<b>+</b>" : ""),
      "coin",
    );
const skillIcon = (id) =>
  ({ 1041: 6, 1001: 7, 1002: 8, 1003: 9 })[id] ??
  spellArt.get(id) ??
  "s" + (40 + (id % 9));
function tile(key, label = "", q = 1, a = "", size = 42, tag = "") {
  return button(
    a || "none",
    art(key, size - 6) +
      (label ? '<span class="badge">' + label + "</span>" : "") +
      (tag ? '<span class="tag">' + tag + "</span>" : ""),
    "item " +
      (q ? "q" + q : "ghost") +
      (a === "locked" && key !== 10 ? " padlock" : ""),
    "width:" + size + "px;height:" + size + "px",
  );
}
function tabs(names, values, current, icons = []) {
  return (
    '<div class="tabs">' +
    list(names, (n, i) =>
      button(
        (values[i].includes(":") ? "" : "go:") + values[i],
        (icons[i] != null ? art(icons[i], 25) : "") + n,
        "tab " + (current === values[i] ? "sel" : ""),
      ),
    ) +
    "</div>"
  );
}
function sheet(text, body, width = 294, close = true) {
  return (
    '<div class="pane" style="width:' +
    width +
    'px;max-height:88%;display:flex;flex-direction:column">' +
    (text ? head(text) : "") +
    (close ? button("back", "×", "btn red x close") : "") +
    body +
    "</div>"
  );
}
const shopPages = ["shop", "gems", "packs", "supply", "daily", "outfits"],
  outfits = ["outfits", "weapons", "hats", "masks", "skins"],
  profilePages = ["profile", "costume", "settings"];
const isShop = () => shopPages.includes(page) || outfits.includes(page),
  unlocked = () => s.cleared >= 5 || mode === "full",
  learned = () => canOpen(11);
function quest() {
  let t = D.Main_task[s.task];
  if (!t) return button("go:features", "Road complete", "quest");
  let [what, at, need] = t.condition,
    ready = s.goal !== s.task;
  let desc = {
    4: "Fire the bellows",
    16: "Defeat foes",
    8: "Clear " + stageName(at / 5).replace("Normal ", ""),
    1: "Reach Lv." + need,
    7: "Wear grade " + at,
    9: "Sell spares",
    11: "Trials " + at,
    12: "Lv." + at + " spells",
    14: "Raise pals",
    21: "Trials " + at,
    27: "Evolve",
    3: at === 2 ? "Draw pals" : "Draw spells",
    13: "Enhance",
    20: "Kiln level " + need,
  }[what];
  return button(
    "quest",
    (stress ? "Görev ödülü" : desc) +
      '<br><span style="color:#aff985">' +
      (ready ? "Claim!" : s.count + " / " + need) +
      "</span><br>" +
      money(...t.reward[0]),
    "quest " + (ready ? "ready" : ""),
  );
}
function rail() {
  return (
    '<div class="rail">' +
    button(
      "auto",
      "Auto<br>" + ((b.practice ? b.auto : s.auto) ? "ON" : "OFF"),
      "socket " + ((b.practice ? b.auto : s.auto) ? "on" : ""),
      "width:48px",
    ) +
    repeat(6, (i) => {
      let id = deck()[i];
      return button(
        id
          ? "cast:" + id
          : i < positions("Skill_pos") && unlocked()
            ? "go:skills"
            : "locked",
        id
          ? art(skillIcon(id), 34) + '<i data-charge="' + id + '"></i>'
          : i < positions("Skill_pos") && unlocked()
            ? "+"
            : art(10, 22),
        "socket " + (id ? "on" : ""),
      );
    }) +
    "</div>"
  );
}
function homeView() {
  let xp = s.wallet[3] - D.Level[s.level].expend,
    cap =
      (D.Level[s.level + 1]?.expend || s.wallet[3]) - D.Level[s.level].expend;
  return (
    '<div class="hud">' +
    line(
      button(
        "go:drawer",
        art(18, 40, 40).replace("<img", '<img class="avatar"') +
          line(
            "<span>Lv." +
              s.level +
              "　" +
              (stress ? "İpek Şölen" : s.identity?.[0] || profileName) +
              "</span>",
            '<span class="power">' +
              art(19, 16) +
              ' <b id="power">' +
              fmt(stats().power) +
              "</b></span>",
          ) +
          meter(
            cap ? (xp * 100) / cap : 100,
            cap ? fmt(xp) + " / " + fmt(cap) : "MAX",
            "xp",
          ),
        "identity",
      ),
      '<span class="stroke" style="font-size:11px">' +
        (mode === "full"
          ? button("go:lab", "Full Power ▾", "bubble")
          : later()
            ? button("book:journey", "Road " + b.stage + " ▾", "bubble green")
            : "Kiln Road") +
        '<br><span id="time"></span></span>',
    ) +
    '<div class="row" style="justify-content:flex-start;gap:3px;margin:2px 0 4px">' +
    coin(1, true) +
    coin(999, true) +
    coin(2, true) +
    '</div><div id="progress"></div></div>' +
    at(
      "go:season",
      art(12, 34) + "<small>Season</small>",
      ...battleHud.season,
      "stroke battleShortcut",
    ) +
    at("go:gifts", art(13, 29), ...battleHud.gifts, "battleShortcut") +
    at(
      "go:features",
      art("a13", 42) +
        (later()
          ? "<small>Gates</small>"
          : "<small>1–" + (s.cleared >= 5 ? 10 : 5) + "</small>"),
      ...battleHud.features,
      "stroke battleShortcut",
    ) +
    rail() +
    '<div class="tray"><div style="position:absolute;top:12px;left:232px;height:131px;border-left:2px dashed #c08a5f"></div>' +
    list(
      [1, 2, 3, 4, 11, 12, 5, 6, 7, 8, 13, 14, 9, 10, 15, 16, 17, 18],
      (k, i) => {
        let g = s.wear[k],
          key =
            g?.icon ??
            (k <= 10 ? "g" + (k - 1) : [35, 32, 22, 33, 34, 19, 9, 30][k - 11]);
        return (
          '<div style="position:absolute;left:' +
          ([33, 89, 145, 201, 265, 315][i % 6] - 20) +
          "px;top:" +
          (11 + Math.floor(i / 6) * 48) +
          'px">' +
          tile(
            key,
            g ? "Lv." + g.lv : "",
            g?.q || 0,
            g ? "detail:" + k : k > 10 ? "locked" : "none",
            40,
          ) +
          "</div>"
        );
      },
    ) +
    '</div><div class="chat">' +
    art(14, 20) +
    (stress
      ? "İpek Şölen • Çığ şıngırtısı ve güçlü ödüller"
      : s.options[3]
        ? "[Village]　Nara　•　Keep the kiln warm!"
        : "Kiln Road") +
    "</div>" +
    quest() +
    button(
      "fire",
      art("d0", 136, 68) +
        '<span class="plinth">' +
        art(s.bag.length && !forgeBusy ? s.bag[0].icon : 3, 21) +
        '<span data-money="1001"></span></span>',
      "bell" + (forgeBusy ? " firing" : ""),
    ) +
    button("go:upgrade", "<span>Lv." + s.kiln + "</span>", "kilnLevel stroke") +
    at(
      "bulk",
      art(16, 30) + (s.sweep ? "<small>Stop</small>" : "<small>Auto</small>"),
      267,
      H - 146,
      44,
      52,
      "forgeTool stroke",
    ) +
    at("go:pending", art(20, 30) + "<small>Bag</small>", 312, H - 146, 44, 52, "forgeTool stroke") +
    at("locked", "›", 341, H - 259, 20, 34, "bubble")
  );
}
function navigation() {
  if (b.practice || ["season", "merit", "treasure", "hull"].includes(page))
    return "";
  return (
    (isShop() ? shopNav() : "") +
    '<div class="nav">' +
    list(["Hero", "Pals", "Trial", "Village", "Guild", "Shop"], (n, i) => {
      let on =
          (i === 0 && ["character", "skills"].includes(page)) ||
          (i === 5 && isShop()),
        lock =
          i === 1
            ? !canOpen(10)
            : i === 2
              ? !canOpen(9)
              : ![0, 5].includes(i) || !unlocked();
      return button(
        i === 1 && canOpen(10)
          ? "book:pals"
          : i === 2 && canOpen(9)
            ? "go:trial"
            : on
              ? "go:home"
              : lock
                ? "locked"
                : i
                  ? "go:shop"
                  : "go:character",
        on
          ? art(19, 28) + "<small>Close</small>"
          : art([18, 22, 19, 21, 27, 23][i], 34) +
              (lock ? art(10, 20) : "") +
              "<small>" +
              n +
              "</small>",
        on ? "sel" : "",
      );
    }) +
    "</div>"
  );
}
function progressView() {
  let retry =
    s.farm && !["vs", "victory", "rewind"].includes(b.phase) && b.row % 5;
  return (
    '<div class="stage stroke">' +
    (b.trial ? "Trial " + b.trial.n : stageName(b.stage)) +
    (retry ? " ↻" : "") +
    "</div>" +
    (retry
      ? button(
          "challenge",
          art(11, 33) +
            "<small>" +
            (s.openingComplete || s.cleared === LAST_STAGE
              ? "Complete"
              : "Challenge") +
            "</small>",
          "stroke ready",
        )
      : row(
          repeat(
            4,
            (i) =>
              '<i class="bead ' +
              (i <= (b.row - 1) % 5 ? "lit" : "") +
              '"></i>',
          ),
          art(11, 19),
        )) +
    (b.row % 5 === 0 && b.phase === "fight"
      ? '<span class="bubble" id="timer"></span>'
      : "")
  );
}
function statChange(amount, previous, format = num) {
  if (previous == null || previous === amount) return format(amount);
  const delta = amount - previous;
  return format(amount) + '<b class="delta ' +
    (delta > 0 ? 'up">↑ +' : 'down">↓ −') + format(Math.abs(delta)) + '</b>';
}
function gearCard(g, other) {
  let statsList = { HP: g.hp, ATK: g.att, DEF: g.def };
  let additional = list(Object.entries(g.bonus), ([k, v]) =>
    line(
      {
        1003: "ATK speed",
        1017: "Counter",
        1023: "Stun",
        1004: "Critical",
        1016: "Twin strike",
        1012: "Recovery",
        1008: "Dodge",
        1037: "Spell crit",
      }[k] ||
        D.Attribute[k]?.key?.replace(/^partner_/, "Pal ").replaceAll("_", " ") ||
        "Bonus",
      "+" + statChange(v, other?.bonus[k], (value) =>
        k === "1003" ? value / 1e4 : value / 100 + "%",
      ),
    ),
  );
  return card(
    '<div class="gearCard">' +
      tile(g.icon, "Lv." + g.lv, g.q, "none", 49) +
      '<div style="flex:1"><b style="color:' +
      (["", "#683c2d", "#148458", "#20519e", "#923996"][g.q] || "#b34931") +
      '">' +
      glazes[g.q] +
      " " +
      slots[g.part] +
      '</b><div class="gearStats">' +
      list(Object.keys(statsList), (k) =>
        line(
          k,
          statChange(statsList[k], other?.[k === "ATK" ? "att" : k.toLowerCase()]),
        ),
      ) +
      additional +
      "</div></div></div>",
  );
}
function reminder() {
  return (
    '<div class="reminder"><span>In-game kiln alerts?</span>' +
    button("notify:0", "Later", "btn") +
    button("notify:1", "Allow", "btn green") +
    "</div>"
  );
}
function offer() {
  let g = s.bag[0];
  if (!g) return "";
  let old = s.wear[g.part],
    diff = g.power - (old?.power || 0);
  return (
    '<div class="pane pop flow comparison" style="width:310px;position:absolute;bottom:' +
    (old ? "18%" : "22%") +
    '">' +
    (old
      ? '<div class="gearHeader"><b>Currently worn</b></div>' + gearCard(old)
      : "") +
    '<div class="gearHeader candidate"><b>' +
    (g.uid === s.rolls && visit().inspected !== g ? "New gear" : "In bag") +
    '</b><span class="' +
    (diff >= 0 ? "up" : "down") +
    '" aria-label="Power change">' +
    (diff > 0 ? "↑ +" : diff < 0 ? "↓ " : "") +
    num(diff) +
    art(19, 19) +
    "</span></div>" +
    gearCard(g, old) +
    (modal === "notify" ? reminder() : "") +
    row(
      old ? button("sell", "Sell", "btn red") : "",
      button("equip", "Equip", "btn green"),
    ) +
    "</div>"
  );
}
function odds(kiln = false) {
  const pals = !kiln && familiarPress();
  let n = kiln ? s.kiln : rate,
    a = kiln ? D.Treasure_level[n].pro_quality : D.Card_pool[(pals ? "2-" : "1-") + n].group;
  return sheet(
    kiln ? "Upgrade kiln" : pals ? "Familiar odds" : "Seal odds",
    flow(
      kiln
        ? row(coin(1), coin(1002))
        : row(button("rate:-1", "‹"), "Press Lv." + n, button("rate:1", "›")),
    ) +
      '<div class="scroll oddsList">' +
      line("Glaze", "Lv." + n + (kiln && n < 35 ? "　　 Lv." + (n + 1) : "")) +
      list(
        a,
        ([id, v], i) =>
          '<div class="line" style="--band:' + ["#b6b3b2","#79d3a2","#91baf8","#d5a1ed","#f5c45d","#ed977f"][Math.min(i,5)] + '"><span>' +
          art(i > 8 ? 10 : 24, 16, 16, "filter:hue-rotate(" + i * 52 + "deg)") +
          " " +
          glazes[i + 1] +
          "</span><span>" +
          v / (kiln ? 1000 : 100) +
          "%" +
          (kiln && n < 35
            ? '<b class="up" style="display:inline-block;width:75px">' +
              D.Treasure_level[n + 1].pro_quality[i][1] / 1000 +
              "%</b>"
            : "") +
          "</span></div>",
      ) +
      "</div>" +
      (kiln
        ? kilnControls()
        : pals
          ? "<p>Draw familiars to raise the familiar press level.</p>"
          : "<p>Draw seals to raise your press level and discover finer glazes.</p>"),
  );
}
function kilnControls() {
  let v = D.Treasure_level[s.kiln],
    price = v.expend?.[s.paid]?.[1];
  if (s.kiln === 35) return "Maximum glaze";
  if (s.heat > 0)
    return flow(
      '<b id="heat"></b>' +
        row(
          button("speed", "Skip " + skipSeconds + "s " + money(slipId, 1)),
          button(
            "speedGem",
            "Skip " + skipSeconds + "s " + money(gemId, skipCost),
          ),
        ),
    );
  return flow(
    meter((100 * s.paid) / v.expend.length, s.paid + " / " + v.expend.length) +
      "<small>Firing time　" +
      clock(v.time) +
      "</small>" +
      row(
        price
          ? button(
              "pay",
              money(1, price),
              "btn gold " + (s.wallet[1] < price ? "off" : ""),
            )
          : "",
        button("upgrade", "Upgrade", "btn green " + (price ? "off" : "")),
      ),
  );
}
function familiarPress() {
  return page === "shop" && visit().palPress && canOpen(10) && !s.guide;
}
function draws(pals = false) {
  const drawButton = (n, style, h) => {
    const [tickets, cost] = pressQuote(pals ? 2 : 1, n);
    return button(
      (pals ? "hatch:" : "draw:") + n,
      "×" + n + "　" +
        (tickets ? money(pals ? 1013 : 1012, tickets) : "") +
        (tickets && cost ? " + " : "") +
        (cost ? money(2, cost) : ""),
      "btn " + style,
      "min-height:" + h + "px",
    );
  };
  return flow(
    row(
      pals
        ? button("book:pals", art(22, 24) + "My team", "btn", "min-height:46px")
        : button("adPitch", art(14, 22) + " Ad ×15　" + s.ads + "/3", "btn", "min-height:46px"),
      drawButton(15, "gold", 46),
    ) +
    row(
      drawButton(35, "green", 44),
      (pals ? petTier() : tier()).level >= 15 ? drawButton(999, "gold", 44) : "",
    ),
  );
}
function machine() {
  const pals = familiarPress(),
    t = pals ? petTier() : tier(),
    total = pals ? s.petDraws : s.draws,
    prev = D.Card_pool[t.type + "-" + (t.level - 1)]?.num || 0;
  return (
    '<div class="pressType">' +
    button("skillTab", art(4, 24) + "Spells", pals ? "tab" : "tab sel") +
    button("palTab", art(22, 26) + "Familiars", pals ? "tab sel" : "tab") +
    '</div><div class="pressShop"><div class="machineArt"><div class="shine"></div></div></div>' +
    '<div class="wood counter">' +
    row(
      '<b class="stroke">Lv.' + t.level + "</b>",
      '<div style="width:128px">' +
        meter(
          t.num ? ((total - prev) * 100) / (t.num - prev) : 100,
          t.num ? total - prev + " / " + (t.num - prev) : "Max",
        ) +
        "</div>" +
        button("rates", "i", "btn x"),
    ) +
    "</div>" +
    draws(pals)
  );
}
// Painted as a single collection, ordered by offer within each currency.
function showcase(key, tier) {
  const first = { e9: 0, e8: 7, e11: 13, 16: 17, e10: 21 }[key];
  return '<span class="lot">' + art("lot" + (first + tier), 110, 90) + "</span>";
}
function shelf() {
  const wares = {
    2218: ["m8", "Kiln cub"],
    2219: ["m15", "Tea spirit"],
    2220: ["m19", "Cloud spirit"],
    200001: [34, "Glazed egg"],
    1025: [28, "Pattern book"],
    1017: [33, "Jade petals"],
    1164: [30, "Brass chime"],
    1252: [25, "Merit chest"],
    30030: ["e12", "Festival crest"],
    70013: ["e5", "Ghost lantern"],
    1085: [24, "Star shards"],
    70023: ["e7", "Firebird"],
    30701: ["e13", "Regatta mask"],
  };
  let season = page === "merit" || page === "treasure",
    items = [];
  if (page === "daily")
    return (
      '<div class="parcel" data-a="sim:Daily parcel • $0.99"><div class="dailyArt">' +
      art("e8", 195, 176) +
      "</div>" +
      '<div class="dailyOffer"><b>Kiln keeper’s chest</b><span id="dailyClock"></span>' +
      '<div class="contents">' +
      [
        [3, 60, "Fuel"],
        [15, 6, "Time slips"],
        [2, 200, "Diamonds"],
      ]
        .map(
          ([id, n, label]) =>
            "<div>" + art(id, 36) + "<b>×" + n + "</b>" + label + "</div>",
        )
        .join("") +
      "</div>" +
      button("sim:Daily parcel • $0.99", "$0.99", "btn green") +
      "<small>Daily limit　0 / 1　·　Local preview</small></div></div>"
    );
  if (page === "packs")
    return (
      '<div class="packShelf"><div>' +
      art(25, 84) +
      "<h2>No packs today</h2><p>Find today’s chest at the daily stall.</p>" +
      button("go:daily", "View daily parcel", "btn gold") +
      "</div></div>"
    );
  if (page === "gems" || (page === "supply" && !season)) {
    for (let v of vals(
      page === "gems" ? D.Star_diamond_mall : D.Diamond_mall,
    )) {
      let a = v.recharge || v.reward[0][1],
        gift = v.first_gift || v.first_reward[0][1];
      items.push([
        v.recharge ? "e8" : "e9",
        num(a) + (v.recharge ? " Diamonds" : " Gems"),
        num(gift),
        "$" + D.Pay_mall[v.id].price,
      ]);
    }
  }
  if (page !== "gems") {
    let stock = season
      ? vals(D.Mall).filter((x) => x.type === (page === "merit" ? 12 : 16))
      : [1, 2, 3, 4, 9, 10, 11, 12, 5, 6, 7, 8].map((i) => D.Mall[i]);
    stock.forEach((v, i) =>
      items.push([
        wares[v.goods[0]]?.[0] ??
          { 1: "e10", 1002: "e11", 1008: 16 }[v.goods[0]] ??
          [32, 34, 25, 27, 28, 30][i % 6],
        num(v.goods[1]) +
          " " +
          (wares[v.goods[0]]?.[1] ??
            { 1: "Coins", 1002: "Time slips", 1008: "Gears" }[
              v.goods[0]
            ]?.toString()),
        v.limit > 0 ? "Limit " + v.limit : "",
        money(...v.price),
        i % 4,
      ]),
    );
  }
  if (!season) {
    const gems = page === "gems";
    return (
      '<div class="catalogHead">' +
      art(gems ? 1 : 2, 25) +
      (gems ? "Gem bundles" : "Diamonds & supplies") +
      '<small>Preview　<span class="range">1–6</span> / ' +
      items.length +
      "</small></div>" +
      '<div class="scroll catalog"><div class="stock">' +
      list(items, ([key, n, t, c, quantityTier], i) => {
        const bonus = quantityTier === undefined;
        const action =
          "sim:" +
          n +
          " • " +
          (bonus ? c : c.replace(/<[^>]*>/g, "").trim() + " Diamonds");
        return (
          '<div class="product"><div class="glazeCard" data-a="' + action + '">' +
          "<b>" +
          n +
          "</b>" +
          showcase(key, bonus ? i : quantityTier) +
          '<span class="bonus">' +
          (bonus ? "First " + art(2, 18) + "+" + t : t || "Exchange") +
          "</span>" +
          button(action, c, "btn " + (bonus ? "gold" : "green")) +
          "</div></div>"
        );
      }) +
      "</div></div>"
    );
  }
  return (
    title(
      {
        merit: "Merit exchange",
        treasure: "Season vault",
      }[page],
    ) +
    row(
      coin(page === "merit" ? 270016 : 270017),
      button("go:meritInfo", "?", "btn x"),
    ) +
    '<div class="scroll seasonStock"><div class="wrap">' +
    list(items, ([key, n, t, c], i) =>
      card(
        "<b>" +
          n.replace(
            "undefined",
            ["Silk", "Pearls", "Coffers", "Lanterns", "Folios", "Bronze"][
              i % 6
            ],
          ) +
          "</b><br>" +
          art(key, 74) +
          "<small>" +
          t +
          "</small>" +
          button("locked", c, "btn gold", "width:100%"),
      ),
    ) +
    "</div></div>"
  );
}
function fitting() {
  if (!preview || page === "skins") return {};
  const keys = {
    outfits: [
      { coat: "g14", head: "g11", tool: "g10" },
      { wrap: "g13", head: "g1", tool: "g0" },
      { wrap: "i32", head: "e12", tool: "e14" },
      { sash: "g17", head: "i35", tool: "i31" },
      { head: "g11", mask: "g12", tool: "g10" },
    ],
    weapons: ["i31", "e14", "g10", "g0"].map((tool) => ({ tool })),
    hats: ["e12", "g11", "i35", "g1"].map((head) => ({ head })),
    masks: ["e13", "g2", "g12"].map((mask) => ({ mask })),
  };
  return keys[page]?.[selection] || {};
}
function wardrobe() {
  let i = outfits.indexOf(page),
    keys = [
      ["g14", "g13", 32, "g17", "g11"],
      [31, "e14", "g10", "g0"],
      ["e12", "g11", 35, "g1"],
      ["e13", "g2", "g12"],
      ["e15"],
    ][i],
    key = keys[selection],
    free = i === 1 && !selection;
  return (
    row(
      button("flip", "⇄", "btn x"),
      button("practice", "Effect preview"),
      button("locked", "?", "btn x"),
    ) +
    '<div class="middle showroom"><div style="position:absolute;bottom:26%;transform:scaleX(' +
    (flip ? -1 : 1) +
    ')">' +
    (i === 4
      ? art(preview ? key : "d0", 132, 108)
      : '<canvas class="portrait" width="540" height="420" style="width:180px;height:140px"></canvas>') +
    "</div>" +
    (i === 0 && preview
      ? '<div class="flow" style="position:absolute;right:7px">' +
        list(Object.values(fitting()), (k) => tile(k)) +
        "</div>"
      : "") +
    "</div>" +
    (!preview
      ? '<div class="bubble middle" style="height:36px">Pick a design to try it on</div>'
      : free
        ? button(
            s.mallet ? "apply" : "free",
            s.mallet
              ? s.cosmetic
                ? "Wearing • Remove"
                : "Owned • Wear"
              : "Free",
            "btn green",
            "flex:0",
          )
        : button(
            "sim:" +
              (i === 0 && !selection
                ? "Festival set • $2.99"
                : i === 4
                  ? "Winter bellows • $4.99"
                  : "Glaze studio"),
            i === 0 && !selection
              ? "Festival set　$2.99"
              : i === 4
                ? "Winter bellows　$4.99"
                : "Preview only",
            "btn gold",
            "flex:0",
          )) +
    tabs(["Sets", "Tools", "Crests", "Lenses", "Bellows"], outfits, page) +
    '<div class="strip">' +
    list(keys, (k, j) =>
      tile(
        k,
        i === 1 && !j && s.mallet ? "Owned" : "",
        preview && j === selection ? 2 : 1,
        "select:" + j,
        60,
      ),
    ) +
    "</div>"
  );
}
function shopName() {
  return {
    shop: "Seal press",
    gems: "Gems",
    packs: "Gift packs",
    supply: "Supplies",
    daily: "Daily parcel",
  }[page] || "Glaze studio";
}
function shopNav() {
  return (
    '<div class="shopHead">' +
    "<b>" +
    shopName() +
    "</b></div>" +
    '<div class="shopNav">' +
    tabs(
      ["Seals", "Gems", "Packs", "Supply", "Daily", "Studio"],
      shopPages,
      outfits.includes(page) ? "outfits" : page,
      [4, 1, 25, 20, 13, 32],
    ) +
    "</div>"
  );
}
function shop() {
  return (
    '<div class="screen market"><div class="row wallets">' +
    (page === "shop"
      ? coin(2) + coin(1012) + coin(1013)
      : coin(2) + coin(1) + coin(999)) +
    '</div><div class="viewport"><div class="flow content stall-' +
    page +
    '">' +
    (page === "shop"
      ? machine()
      : outfits.includes(page)
        ? wardrobe()
        : shelf()) +
    "</div></div></div>"
  );
}
function spellDesc(id) {
  let v = levelData(id),
    coef = (v?.skillCoefficient?.[0] || 0) / 100;
  return (
    "<b>" +
    spellName(id) +
    "　Lv." +
    v.level +
    "</b><p>" +
    ({
      1041: "Breathe a jade flare",
      1001: "Two cinders",
      1002: "Honey splashes up to 3 foes",
      1003: "Five falling stars",
    }[id] ||
      {
        1004: "Five flares",
        1005: "Root a foe",
        1006: "Slow field",
        1007: "Raise basic damage",
        1008: "Attack faster",
        1009: "Five bursts",
        1011: "Five rays",
        1012: "Five showers",
        1014: "Slow foes",
        1015: "Bind foes",
        1019: "Restore HP",
        1036: "Raise a shield",
        1020: "Slow foes",
        1021: "Silence foes",
        1022: "Stun foes",
        1023: "Reduce attack",
        1024: "Slow attacks",
        1029: "Weaken armor",
        1044: "Boost basic damage",
        1045: "Boost familiars",
        1046: "Boost spells",
        1047: "Finish weak foes",
        1048: "Summon three foxes",
        1049: "Raise attack",
        1050: "Block damage",
        1051: "Sand trap",
        1052: "Summon a spirit",
      }[id] ||
      "Class strike") +
    " · " +
    coef +
    "% damage</p>Recharge " +
    D.Skill[id].maxPower / (D.Skill[id].powerRecovery || 10) +
    "s"
  );
}
function skillBox(id) {
  let [lv, spare] = s.skills[id],
    cost = levelData(id, 1)?.expend?.[0]?.[1];
  const worn = s.active === id || s.extra.includes(id);
  return tile(
    skillIcon(id),
    spare + "/" + (cost || "Max"),
    Math.min(7, D.Skill[id].quality + 1),
    "info:" + id,
    49,
    (worn ? '<i class="worn">Equipped</i>' : "Lv." + lv) +
      (spare >= cost ? '<i class="canRaise">↑</i>' : ""),
  );
}
function character() {
  return (
    '<div class="pane flow heroSheet">' +
    head(page === "skills" ? "Spell book" : "Kiln keeper") +
    '<div class="viewport"><div class="flow content">' +
    (page === "character"
      ? card(
          row(
            '<canvas class="portrait" width="360" height="300" style="width:120px;height:100px"></canvas>',
            flow(
              "<b>Lv." +
                s.level +
                "　" +
                (s.identity?.[0] || "Pip") +
                "</b>" +
                jobName(s.job) +
                "<br>" +
                spellName(innate()) +
                line("Power", fmt(stats().power)),
            ),
          ),
        ) +
        card(spellDesc(innate())) +
        "<b>Passive seals</b>" +
        row(
          repeat(Math.max(5, D.Jobs[s.job].passive_skill?.length || 0), (i) => {
            const entry = D.Jobs[s.job].passive_skill?.[i];
            return entry
              ? tile(
                  skillIcon(entry[1][0]),
                  "Lv." + entry[0],
                  s.level >= entry[0] ? 2 : 0,
                  "book:jobs",
                  D.Jobs[s.job].passive_skill.length > 5 ? 43 : 49,
                )
              : tile(10, "", 0, "locked", 49);
          }),
        ) +
        '<div style="flex:1"></div><span class="stroke">' +
        jobName(s.job) +
        " · " +
        (nextJobLevel() ? "Evolve at Lv." + nextJobLevel() : "Final form") +
        "</span>" +
        row(
          button(
            "book:jobs",
            "Evolve",
            s.level >= nextJobLevel() || mode === "full"
              ? "btn green"
              : "btn off",
          ),
        )
      : line(
          button("plan", "Plan " + s.plan + "　›", "bubble"),
          "<b>In use</b>",
        ) +
        '<div class="socketTray">' +
        card(
          row(
            s.active ? skillBox(s.active) : tile(6, "+", 0, "empty", 49),
            repeat(4, (i) =>
              s.extra[i]
                ? skillBox(s.extra[i])
                : i + 2 < positions("Skill_pos")
                  ? tile(6, "+", 0, "empty", 49)
                  : tile(10, "", 0, "locked", 49),
            ),
          ),
        ) +
        "</div><b>Owned　HP • ATK • DEF　+" +
        stats().own +
        '%</b><div class="scroll card spellShelf" tabindex="0" aria-label="Spells"><div class="five">' +
        list(
          ids.filter((id) => s.skills[id]),
          skillBox,
        ) +
        list(
          ids.filter((id) => !s.skills[id]),
          (id) =>
            tile(
              skillIcon(id),
              "",
              Math.min(7, D.Skill[id].quality + 1),
              "locked",
              48,
            ),
        ) +
        "</div></div>" +
        row(
          button("quick", "Quick Equip"),
          button(
            "enhance",
            "Enhance",
            "btn green" +
              (ids.some(
                (i) =>
                  s.skills[i] &&
                  s.skills[i][1] >= levelData(i, 1)?.expend?.[0]?.[1],
              )
                ? " alertDot"
                : ""),
          ),
        )) +
    "</div></div>" +
    tabs(["Class", "Spells"], ["character", "skills"], page) +
    "</div>"
  );
}
function skillInfo() {
  let [lv, n] = s.skills[info],
    cost = levelData(info, 1)?.expend?.[0]?.[1];
  return sheet(
    "Spell details",
    flow(
      row(skillBox(info), spellName(info)) +
        card(spellDesc(info)) +
        "<b>Owned　HP • ATK • DEF +" +
        (levelData(info).ownEffect?.[0]?.[1] || 0) / 100 +
        "%</b>" +
        row(
          button("wear", info === s.active ? "Remove" : "Equip"),
          button(
            "oneEnhance",
            "Enhance",
            "btn green " + (n >= cost ? "" : "off"),
          ),
        ),
    ),
    276,
  );
}
function seasonView() {
  let hall = page === "season",
    ship = page === "hull";
  return (
    '<div class="screen" style="--bg:url(art/p' +
    (ship ? 5 : 4) +
    '.webp);bottom:0;gap:10px;padding-top:62px">' +
    at(hall ? "go:home" : "go:season", "×", 309, 22, 37, 37, "btn red x") +
    (hall ? at("go:grouping", art(12, 30), 4, 33, 43, 43, "bubble") : "") +
    (hall
      ? title("Cloud regatta") +
        '<div style="flex:1"></div>' +
        row(
          card(art(12, 75) + "<h3>East fleet</h3>Reserved"),
          card(art(35, 75) + "<h3>West fleet</h3>Reserved"),
        ) +
        '<div class="bubble">Participation opens at Lv.100</div>' +
        row(
          button("go:grouping", "View groups", "btn gold"),
          button(
            "sim:Last battle results • No local record",
            "Last battle results",
          ),
        ) +
        '<div style="flex:1"></div>'
      : ship
        ? title("Sky barges") +
          '<div class="middle" style="flex:1">' +
          art("e" + (hull - 1), 218, 175, "animation:breathe 2.4s infinite") +
          "</div>" +
          '<div class="pane flow"><h2>' +
          [
            "",
            "First light",
            "Lotus",
            "Blue fin",
            "Iris",
            "Sundial",
            "Ghost lantern",
            "Moonfish",
            "Firebird",
          ][hull] +
          "</h2>" +
          row(
            repeat(5, (i) =>
              art(
                24,
                25,
                25,
                hull === 1 && !i ? "" : "filter:grayscale(1) opacity(.55)",
              ),
            ),
          ) +
          (hull === 1
            ? "In use • Combo +" +
              D.Season_ship_skin["1-1"].attr[0][1] / 100 +
              "%<br>Cannon damage +" +
              D.Season_ship_skin["1-1"].use_attr[0][1] / 100 +
              "%" +
              button(
                "go:star",
                "Star up　0/" + D.Season_ship_skin["1-1"].expend[0][1],
                "btn gold",
              )
            : hull === 6
              ? "Global HP +1% • Auxiliary +1<br>Auxiliary damage +6% • Main +25%" +
                row(
                  button("go:shipSkill", "Skill"),
                  button(
                    "locked",
                    "Activate 0/" + D.Season_ship_skin["6-0"].expend[0][1],
                    "btn off",
                  ),
                )
              : "Locked • Preview") +
          '</div><div class="strip">' +
          repeat(8, (i) =>
            tile(
              "e" + i,
              i === 0 ? "In use" : "",
              i + 1 === hull ? 2 : 1,
              "hull:" + (i + 1),
              60,
            ).replace("item ", i ? "item padlock " : "item "),
          ) +
          "</div>"
        : '<div class="viewport"><div class="flow content">' +
          shelf() +
          "</div></div>" +
          tabs(["Merit", "Treasure"], ["merit", "treasure"], page, [24, 25]) +
          '<div class="exchange">' + button("go:season", "Hall", "btn green") +
          "</div>") +
    (hall
      ? tabs(
          ["Merit", "Barges", "Treasure", "Home"],
          ["merit", "hull", "treasure", "home"],
          page,
          [24, 26, 25, 21],
        )
      : ship
        ? '<div class="line"><b class="stroke">Cloud regatta</b>' +
          button(
            "go:season",
            "Hall",
            "btn green",
            "max-width:76px;height:45px",
          ) +
          "</div>"
        : "") +
    "</div>"
  );
}
function profile() {
  let body =
    modal === "settings"
      ? button(
          "go:language",
          line("Language", languages[s.language] + " ›"),
          "card",
        ) +
        list(flags, (f, i) =>
          button(
            "toggle:" + i,
            line(
              stress && i === 5 ? "İstekleri engelle • küçük ışığa dönüş" : f,
              (s.options[i]
                ? '<b class="settingSwitch on">ON</b>'
                : '<b class="settingSwitch">OFF</b>'),
            ),
            "card",
          ),
        ) +
        "<small>Local edition • 1.0</small>"
      : modal === "costume"
        ? '<div class="card" style="background:linear-gradient(#554183,#b287d0)"><canvas class="portrait" width="450" height="360" style="position:static;width:150px;height:120px"></canvas></div>Global HP +1% • 0 / 15' +
          '<div class="five">' +
          list(
            [
              "g14",
              "e12",
              "g11",
              "i32",
              "g17",
              "e13",
              "g13",
              "g10",
              "g1",
              "g2",
              "g12",
              "e14",
              "i35",
              "i31",
              "e15",
            ],
            (key, i) =>
              tile(
                key,
                "",
                i === 13 && s.mallet ? 2 : 0,
                i === 13 && s.mallet ? "apply" : "locked",
                44,
              ),
          ) +
          "</div>" +
          button("locked", "Activate", "btn off")
        : card(
            row(
              art(18, 54),
              flow(
                list(["Name", "Pronouns", "Type"], (label, i) =>
                  button(
                    "edit:" + i,
                    label +
                      "　" +
                      (s.identity?.[i] || ["Pip", "—", "—"][i]) +
                      " ✎",
                    "bubble",
                  ),
                ),
              ),
            ) + "UID 0507 • Cloud village 01",
          ) +
          '<div class="accountGrid">' +
          list(
            [
              "Appearance",
              "Server",
              "Announcements",
              "Support",
              "Redeem code",
              "Switch account",
              "Link account",
              "Delete account",
            ],
            (label, i) =>
              button(
                i ? "sim:" + label : "go:costume",
                label,
                "btn " + (i === 7 ? "red" : ""),
              ),
          ) +
          "</div>" +
          button(
            "switch",
            mode === "full" ? "Return to campaign" : "Full Power • Tam Güç",
            "btn green",
          );
  return sheet(
    "My studio",
    '<div class="account flow"><div class="viewport"><div class="flow scroll content">' +
      body +
      "</div></div>" +
      tabs(
        stress
          ? ["Kahraman", "Görünüş", "Ayarlar"]
          : ["Hero", "Costume", "Settings"],
        profilePages,
        modal,
      ) +
      "</div>",
    304,
  );
}
const languages = [
  "English",
  "Deutsch",
  "Français",
  "Español",
  "Português",
  "Русский",
  "Italiano",
  "Türkçe",
  "简体中文",
  "العربية",
];
function featureAction(i) {
  const [type, n, value] = D.Pre_func[i + 1].condition;
  if (
    !(type === 29
      ? taskOrder[s.task] > taskOrder[n]
      : type === 8
        ? s.cleared * 5 >= n
        : s.level >= value) &&
    mode !== "full"
  )
    return "locked";
  if ([0, 4, 8, 11, 13].includes(i)) return "go:skills";
  if ([1, 7, 10, 12, 16].includes(i)) return "book:pals";
  if (i === 2) return "go:trial";
  if (i === 6) return "bulk";
  if ([5, 14, 17].includes(i)) return "book:jobs";
  return "locked";
}
function features() {
  let names = [
    "Spells",
    "Familiars",
    "Dungeon",
    "Field guide",
    "Spell II",
    "Evolution",
    "Auto bellows",
    "Familiar II",
    "Spell III",
    "Homestead",
    "Familiar III",
    "Spell IV",
    "Familiar IV",
    "Spell V",
    "Class",
    "Relic",
    "Familiar V",
    "Final form",
  ];
  let gates = [
    "Clear 1–5",
    "Clear 1–10",
    "2–8",
    "2–10",
    "2–10",
    "Lv.15",
    "Lv.16",
    "3–5",
    "3–10",
    "4–5",
    "4–10",
    "5–10",
    "7–5",
    "9–10",
    "Lv.30",
    "Hard 1–10",
    "Hard 2–10",
    "Lv.50",
  ];
  return sheet(
    "Along the road",
    '<div class="scroll flow" style="max-height:403px">' +
      list(vals(D.Pre_func), (v, i) =>
        button(
          featureAction(i),
          line(
            row(
              art(
                [
                  6,
                  "a13",
                  21,
                  28,
                  7,
                  18,
                  16,
                  22,
                  8,
                  23,
                  34,
                  9,
                  22,
                  33,
                  35,
                  25,
                  34,
                  32,
                ][i],
                38,
              ),
              "<div>" +
                names[i] +
                "<small>" +
                (featureAction(i) !== "locked" ? "Open" : gates[i]) +
                "</small></div>",
            ),
            money(...v.reward[0]),
          ),
          "card",
        ),
      ) +
      "</div>",
    295,
  );
}
function groupedCards(arr, sprite) {
  const counts = {};
  for (let id of arr) counts[id] = (counts[id] || 0) + 1;
  return Object.keys(counts).map((id) => [sprite(+id), "×" + counts[id]]);
}
function awards() {
  let drawView = modal === "draw",
    enh = modal === "enhance";
  let items = drawView
    ? cards.length > 35
      ? groupedCards(cards, skillIcon)
      : cards.map((v) => [skillIcon(v), "×1"])
    : enh
      ? changes.map(([id, a, c]) => [skillIcon(id), a + " → " + c])
      : prizes;
  return (
    '<div class="pop flow ' +
    (drawView ? "drawBoard" : enh ? "upgradeBoard" : "") +
    '" style="width:302px;text-align:center"><div class="sun"></div>' +
    title(drawView ? "Fresh seals" : enh ? "Enhanced" : "Collected") +
    '<div class="scroll ' +
    (drawView || items.length > 4 ? "five" : "row") +
    '" style="max-height:244px;padding:12px 5px;row-gap:15px">' +
    list(
      items,
      ([icon, n], i) =>
        '<span class="deal" style="--delay:' +
        (drawView
          ? 0.44 + i * 0.018
          : enh
            ? 0.35 + i * 0.055
            : Math.min(i, 12) * 0.08) +
        's">' +
        tile(
          icon,
          n,
          enh ? 2 : 1,
          drawView ? "none" : "back",
          drawView || items.length > 4 ? 51 : 61,
        ) +
        "</span>",
    ) +
    "</div>" +
    (drawView || enh
      ? '<div class="powerSum stroke" id="awardGain">' +
        (drawView && s.guide === 36 && s.draws === 15
          ? "Power +" +
            num(
              [...new Set(cards)].reduce(
                (sum, id) => sum + D.Skill_level[id + "-1"].power,
                0,
              ),
            )
          : enh
            ? "Power +" +
              num(
                changes.reduce(
                  (sum, [id, from, to]) =>
                    sum +
                    D.Skill_level[id + "-" + to].power -
                    D.Skill_level[id + "-" + from].power,
                  0,
                ),
              )
            : "") +
        "</div>"
      : "") +
    (drawView ? '<div class="pane redraw">' + draws() + "</div>" : "") +
    button("back", drawView ? "Close" : "Tap to continue", "btn red") +
    "</div>"
  );
}
function popView() {
  let body = "";
  if (profilePages.includes(modal)) return profile();
  if (modal === "visitors") return guestBook();
  if (modal === "trial") return trials();
  if (roadTabs.includes(modal)) return journal();
  if (modal === "hatched")
    return sheet(
      "New familiars",
      '<div class="five scroll">' +
        list(
          groupedCards(petPulls, (id) => id),
          ([id, count], i) =>
            '<span class="deal" style="--delay:' +
            i * 0.018 +
            's">' +
            tile(petTile(id), count, D.Pet[id].quality, "none", 48) +
            "</span>",
        ) +
        "</div>" +
        row(button("back", "Continue", "btn green")),
      322,
    );
  switch (modal) {
    case "lab":
      return sheet(
        "Full Power",
        flow(
          row(
            button("book:journey", "Kiln journal", "btn green"),
            button("maxLevel", "Lv.220", "btn gold"),
          ) +
            fullSelect() +
            row(
              repeat(6, (i) =>
                button("level:" + (i + 1), i + 1, "btn", "padding:4px"),
              ),
            ) +
            'Try a treasure<div class="scroll" style="max-height:240px"><div class="five">' +
            list(route, (a, i) =>
              tile(
                piece(a, i).icon,
                "Lv." + a[1],
                piece(a, i).q,
                "sample:" + i,
                43,
              ),
            ) +
            "</div></div>" +
            button("switch", "Return to campaign", "btn green"),
        ),
      );
    case "identity":
      return sheet(
        "Local identity",
        flow(
          '<input id="alias" maxlength="14" placeholder="Enter ' +
            ["name", "pronouns", "type"][identityIndex] +
            '">' +
            button("saveAlias", "Save", "btn green"),
        ),
      );
    case "drawer":
      return (
        '<div class="drawer pane flow">' +
        list(["Profile", "Mail", "Friends", "Gifts", "Rest"], (name, i) =>
          button(
            ["go:profile", "sim:Mailbox", "sim:Friends", "go:gifts", "pause"][
              i
            ],
            art([18, 14, 22, 13, 34][i], 34) + "<br>" + name,
            "",
          ),
        ) +
        "</div>"
      );
    case "offer":
      return offer();
    case "sellConfirm":
      return sheet(
        "Sell upgrade?",
        flow(
          "This piece improves your gear. Sell it for coins and EXP?" +
            row(
              button("back", "Keep"),
              button("confirmSell", "Sell", "btn red"),
            ),
        ),
      );
    case "notify":
      return offer();
    case "equipmentDetail":
      return sheet(
        "Worn gear",
        gearCard(s.wear[slot]) + line("Power", num(s.wear[slot].power)),
      );
    case "pending":
      return sheet(
        "Loose treasures",
        s.bag.length
          ? '<div class="scroll">' +
              list(s.bag, (g, i) =>
                tile(g.icon, "Lv." + g.lv, g.q, "inspect:" + i),
              ) +
              "</div>"
          : "No loose gear.",
      );
    case "openingComplete":
      return sheet(
        "Kiln Road clear",
        flow(
          row(art("a0", 96), art(11, 56)) +
            card(
              "Pip has beaten all six guardians. Stay here to gather coins or explore the extended campaign. Later rewards and balance are simulated.",
            ) +
            row(
              button("back", "Stay at 1–6"),
              button("continueRoad", "Continue", "btn green"),
            ),
        ),
      );
    case "sources":
      return sheet(
        "Find fuel",
        flow(
          card(row(art(3, 38), "Defeat new foes for fuel.")) +
            card(row(art(11, 38), "Beat a guardian for five fuel.")) +
            (canRehearse()
              ? button(
                  "refill",
                  "Practice firing • 1 trial ember",
                  "btn green",
                ) +
                "<small>Preview only. No gear or rewards carry over.</small>"
              : button("back", "Back to the road", "btn green")),
        ),
      );
    case "practiceForge":
      return sheet(
        "Practice firing",
        flow(
          (practicePiece
            ? gearCard(practicePiece, s.wear[practicePiece.part])
            : row(art("d0", 147, 75), art(3, 26), "×1")) +
            card(
              "Trial gear stays here. Your road gear and fuel are unchanged.",
            ) +
            (practicePiece
              ? button("back", "Finish practice", "btn green")
              : button("testFire", "Fire trial ember", "btn gold")),
        ),
      );
    case "upgrade":
      return odds(true);
    case "rates":
      return odds();
    case "draw":
    case "enhance":
    case "reward":
      return awards();
    case "skillInfo":
      return skillInfo();
    case "adPitch":
      return sheet(
        "Watch a preview?",
        flow(
          art("e8", 132, 125, "margin:auto") +
            "Local test ad • No payout confirmed" +
            row(button("back", "Cancel"), button("ad", "Watch", "btn green")) +
            '<div class="skipPitch">' +
            art(4, 38) +
            button("go:skipPitch", "Skip ads ›", "btn gold") +
            "</div>",
        ),
      );
    case "skipPitch":
      return sheet(
        "Skip ads",
        flow(
          art(4, 64, 64, "margin:auto") +
            "Local pass preview • Price unknown" +
            button("sim:Ad pass", "Preview", "btn green"),
        ),
      );
    case "ad":
      return (
        '<div class="layer middle" style="background:#fff5df">' +
        flow(
          title("Test preview") +
            art("p0", 302) +
            "<h3>Cloud pottery</h3>" +
            button("none", "Install • Demo", "btn off") +
            button("back", "Cancel", "btn red") +
            '<b id="adTime"></b>',
        ) +
        "</div>"
      );
    case "simulation":
      return sheet(
        "Local preview",
        flow(
          card(quoteText) +
            "No charges or account changes." +
            row(
              button("back", "Cancel"),
              button("receipt", "Simulate", "btn green"),
            ),
        ),
      );
    case "grouping":
      return sheet("Grouping", art(19, 101) + "<h3>No fleets assigned</h3>");
    case "meritInfo":
      return sheet(
        "Regatta tokens",
        card(
          "Earn up to 1,000 merit per day in PvE. Repeated victories over the same opponent give less PvP credit. Season treasures use separate tokens.",
        ),
      );
    case "star":
      return sheet(
        "Next star",
        flow(
          card(
            "Passive • Combo " +
              [1, 2]
                .map((n) => D.Season_ship_skin["1-" + n].attr[0][1] / 100 + "%")
                .join(" → "),
          ) +
            card(
              "Active • Cannon " +
                [1, 2]
                  .map(
                    (n) =>
                      D.Season_ship_skin["1-" + n].use_attr[0][1] / 100 + "%",
                  )
                  .join(" → "),
            ) +
            button(
              "locked",
              "Fragments 0 / " + D.Season_ship_skin["1-1"].expend[0][1],
              "btn off",
            ),
        ),
      );
    case "shipSkill":
      return sheet(
        "Lantern wake",
        flow(
          list(["Season", "Regular"], (n) =>
            card(
              "<h3>" +
                n +
                "</h3>After 10 seconds, ignore evasion +10% and basic damage +10%.",
            ),
          ),
        ),
      );
    case "language":
      return sheet(
        "Language",
        '<div class="wrap">' +
          list(languages, (l, i) =>
            button("lang:" + i, l + (s.language === i ? " ✓" : ""), "card"),
          ) +
          "</div>",
      );
    case "gifts":
      return sheet(
        "Gift center",
        '<div class="giftBook flow">' +
          tabs(["Rewards", "Link"], ["gift:0", "gift:1"], "gift:" + giftTab) +
          '<div class="viewport"><div class="flow content">' +
            art(13, 90, 90, "margin:auto") +
            card(
              (giftTab ? "Link an account" : "Share your journey") +
                "<br>" +
                money(1002, 5) +
                "　" +
                money(2, 500),
            ) +
            button(
              "sim:Social rewards",
              giftTab ? "Link • Preview" : "Share • Preview",
            ) +
            row(
              list(["X", "YouTube", "TikTok"], (n, i) =>
                tile([14, 22, 21][i], n, 2, "sim:Visit " + n, 55),
              ),
            ) +
          "</div></div></div>",
      );
    case "features":
      return features();
    case "pause":
      return button(
        "resume",
        art("a13", 160) + "<h2>Resting</h2>Tap to resume",
        "stroke",
      );
  }
  return body;
}
function defeat() {
  return (
    '<div class="pop flow" style="width:290px;text-align:center"><div style="position:relative">' +
    art("d3", 260, 124) +
    '<b class="stroke" style="position:absolute;top:54px;left:0;right:0;font-size:28px">Defeat</b></div>' +
    card(
      row(
        art("d0", 67, 46),
        "Fire a new treasure to grow stronger.",
        button("retryFire", "›", "btn green x", "flex:none"),
      ),
    ) +
    button(
      "dismiss",
      "Continue",
      "btn",
      "margin:12px auto;height:46px;width:216px;flex:none",
    ) +
    "</div>"
  );
}
