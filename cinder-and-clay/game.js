const lessons = {
  1: [
    "",
    "I’m Nara. This little dragon is Pip. The kiln road is cracking under his feet!",
  ],
  2: ["", "Pip fights on his own. Let’s make him something to wear."],
  3: ["fire", "Give the bellows a push. One ember fires one treasure."],
  4: ["equip", "A coat fresh from the kiln! Let’s try it on."],
  5: ["", "Watch Pip’s coat appear on the road. Each piece changes his power."],
  6: ["quest", "Your first order is ready. Collect the Diamonds!"],
  7: ["", "Keep firing as you travel. Spare pieces earn coins and EXP."],
  8: ["fire", "Another ember is ready. Fire a second piece for Pip."],
  13: ["", "Level two! Sell spare treasures to earn coins and EXP."],
  14: ["quest", "Tap an unfinished order to find out where to work on it."],
  9: ["fire", "One more stroke of the bellows will finish this order."],
  10: [
    "equip",
    "Try the cobalt coat. You can compare it again after the swap.",
  ],
  11: [
    "",
    "Your old coat is safe below. You can switch back on future trades.",
  ],
  12: ["sell", "Sell the spare to earn coins and EXP."],
  20: ["", "The guardian held its ground. Pip will keep gathering coins."],
  21: ["challenge", "Tap Challenge for a fresh attempt with full health."],
  30: ["", "You’ve earned fifteen maker’s seals. Let’s open the press."],
  31: ["", "Spells make Pip stronger, even before he casts them."],
  32: ["go:shop", "Open the shop."],
  33: ["", "This is the seal press. Each capsule teaches a spell."],
  34: ["", "Use seals first. Missing seals cost twenty Diamonds each."],
  35: ["draw:15", "Use your fifteen seals here."],
  36: ["back", "The extra copies will help you enhance each spell."],
  37: ["rates", "Check the press level and odds."],
  38: ["", "Every draw fills this meter. A finer press opens rarer glazes."],
  39: ["back", "Return to the press."],
  40: ["go:character", "Open Pip’s hero sheet."],
  41: ["go:skills", "See your new spells here."],
  42: ["quick", "Quick Equip fills your open socket."],
  43: [
    "",
    "All owned spells boost HP, ATK and DEF. Enhance spare copies to grow that bonus.",
  ],
  44: ["go:home", "Head back to the road."],
};
let identityIndex = 0,
  previous = [],
  lastAct = 0,
  previousStage = "",
  serial = 0,
  counter = {},
  lockUntil = 0,
  dialogTimer = 0;
function guideButton(action) {
  for (const layer of ["popup", "page", "nav", "home"]) {
    const selector = "#" + layer + ' button[data-a="' + action + '"]';
    const candidate = [...document.querySelectorAll(selector)].find(
      (el) => !el.closest("[inert]"),
    );
    if (candidate) return candidate;
  }
}
let trackFocusUntil = 0,
  loadingRoad = true;
function guide() {
  trackFocusUntil = performance.now() + 1000;
  let g = s.guide,
    l = lessons[g],
    box = $("#lesson");
  box.innerHTML = "";
  if (loadingRoad || !l || forgeBusy || modal === "pause") return;
  let [a, text] = l,
    r = a && guideButton(a);
  if (a && !r) return;
  const trade = g >= 10 && g <= 12;
  const docked = trade || g === 38 || g === 39;
  let hole = "",
    y = H - 302;
  if (a) {
    let rect = r.getBoundingClientRect(),
      origin = root.getBoundingClientRect(),
      x = (rect.left - origin.left) / scale,
      top = (rect.top - origin.top) / scale,
      w = rect.width / scale,
      h = rect.height / scale;
    if (top > H - 345) y = top - 126;
    else y = top + h + 45;
    if (g === 36) y = top - 222;
    else if (g === 4) y = top - 298;
    hole =
      '<div class="focus" style="left:' +
      (x - 3) +
      "px;top:" +
      (top - 3) +
      "px;width:" +
      (w + 6) +
      "px;height:" +
      (h + 6) +
      'px">' +
      art(17, 44) +
      "</div>";
  }
  box.innerHTML =
    '<div class="guide' +
    (g >= 41 && g <= 44 ? " lessonAbove" : trade ? " docked trade" : docked ? " docked" : "") +
    '" style="' +
    (a ? "" : "background:#1f102136") +
    '">' +
    hole +
    '<div class="pane talk" style="top:' +
    Math.max(95, Math.min(H - 127, y)) +
    'px">' +
    art("a12", 103, 117) +
    text +
    '<span class="bubble">Nara</span></div></div>';
  requestAnimationFrame(placeFocus);
}
function placeFocus() {
  let target = lessons[s.guide]?.[0],
    el = $(".focus");
  if (!el || !target) return;
  let button = guideButton(target);
  if (!button) return;
  let rect = button.getBoundingClientRect(),
    r = root.getBoundingClientRect();
  el.style.left = (rect.left - r.left) / scale - 3 + "px";
  el.style.top = (rect.top - r.top) / scale - 3 + "px";
  el.style.width = rect.width / scale + 6 + "px";
  el.style.height = rect.height / scale + 6 + "px";
  const talk = $("#lesson .talk"),
    y = (rect.top - r.top) / scale;
  if (talk?.closest(".docked")) return;
  if (talk && s.guide === 36) talk.style.top = Math.max(85, y - 224) + "px";
  else if (
    talk &&
    y < talk.offsetTop + talk.offsetHeight + 8 &&
    y + rect.height / scale > talk.offsetTop - 18
  )
    talk.style.top =
      (y > 205 ? y - talk.offsetHeight - 25 : y + rect.height / scale + 52) +
      "px";
}
function tutorialNext() {
  s.guide =
    { 7: 8, 8: 0, 9: 0, 13: 0, 14: 0, 12: 0, 21: 0, 44: 0 }[s.guide] ??
    s.guide + 1;
  save();
}
let awardSequence = 0;
function awardGain(amount) {
  const badge = $("#awardGain");
  if (!badge) return;
  badge.textContent = "Power +" + num(amount);
  if (!s.options[6])
    badge.animate(
      [
        { transform: "scale(.9)", opacity: 0.55 },
        { transform: "scale(1.07)", offset: 0.64 },
        { transform: "none" },
      ],
      240,
    );
}
function toast(text) {
  $("#notice").innerHTML = '<div class="toast">' + text + "</div>";
}
function float(text) {
  let e = document.createElement("div");
  e.className = "float";
  const comparison = $("#popup .comparison");
  if (comparison) e.style.top = Math.max(6, Math.min(H * 0.23, comparison.offsetTop - 42)) + "px";
  e.innerHTML = text;
  $("#flash").append(e);
  setTimeout(() => e.remove(), 1850);
}
function fly(key, x, y, toX, toY, n = 1, experience = false) {
  for (let i = 0; i < n; i++) {
    let a = document.createElement("div");
    a.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px";
    a.innerHTML =
      art(key, 23) + (experience ? '<b class="exp stroke">EXP</b>' : "");
    if (experience) a.style.left = x + (i - 1) * 36 + "px";
    $("#flash").append(a);
    let f = a.animate(
      [
        { transform: "scale(.5)" },
        {
          transform:
            "translate(" +
            (experience ? 0 : Math.sin(i * 4) * 48) +
            "px, -38px) scale(1.2)",
          offset: 0.28,
        },
        {
          transform:
            "translate(" + (experience ? 0 : Math.cos(i * 5) * 40) + "px, 8px)",
          offset: 0.55,
        },
        {
          transform:
            "translate(" + (toX - x) + "px," + (toY - y) + "px) scale(.6)",
          opacity: 0.3,
        },
      ],
      {
        duration: s.options[6] ? 30 : 1090,
        delay: i * 45,
        easing: "ease-in-out",
      },
    );
    f.onfinish = () => a.remove();
  }
}
function rankRoll(level) {
  const el = document.createElement("div");
  el.className = "promotion stroke";
  el.innerHTML =
    '<div class="shafts"></div>' +
    repeat(10, (i) => {
      const a = (i * Math.PI) / 5;
      return art(
        24,
        i % 2 ? 16 : 23,
        i % 2 ? 16 : 23,
        "--dx:" + Math.cos(a) * 126 + "px;--dy:" + Math.sin(a) * 85 + "px",
      );
    }) +
    '<div class="seal">Level up!　Lv.' +
    level +
    "</div>" +
    '<div class="rankXP">' +
    repeat(3, (i) => "<b>" + art(24, 18) + " EXP</b>") +
    "</div>";
  $("#flash").append(el);
  setTimeout(() => el.remove(), 1810);
}
function selectTab(tabs, action) {
  for (const tab of tabs.querySelectorAll(".tab"))
    tab.classList.toggle("sel", tab.dataset.a === action);
}
// Animate only the clipped viewport. Frame, wallets, exits and tab hit areas stay put.
function slideContent(frame, html, direction) {
  frame.querySelector(".pressCover")?.remove();
  const next = document.createElement("template");
  next.innerHTML = html;
  const template = next.content;
  const old = frame.querySelector(".content:last-child");
  const incoming = template.querySelector(".content");
  const viewport = frame.querySelector(".viewport");
  viewport.replaceChildren(incoming);
  for (const selector of [".head", ".wallets"]) {
    const node = frame.querySelector(":scope > " + selector);
    if (node) node.innerHTML = template.querySelector(selector).innerHTML;
  }
  // Keep fixed tab buttons mounted, including keyboard focus and guide targets.
  const tabs = frame.querySelector(":scope > .tabs");
  if (tabs) selectTab(tabs, template.querySelector(".tabs .sel").dataset.a);
  if (!direction) incoming.scrollTop = old.scrollTop;
  if (s.options[6] || !direction) return;
  old.inert = true;
  viewport.prepend(old);
  const timing = { duration: 320, easing: "cubic-bezier(.22,.68,.24,1)" };
  const shift = (node, a, z) =>
    node.animate(
      [a, z].map((x) => ({ transform: "translateX(" + x + "%)" })),
      timing,
    );
  shift(old, 0, -100 * direction).onfinish = () => old.remove();
  shift(incoming, 100 * direction, 0);
}
function lossPanel() {
  const layer = $("#over");
  if (!over) layer.replaceChildren();
  else if (!layer.firstElementChild)
    layer.innerHTML =
      '<div class="shade" data-a="dismiss">' + defeat() + "</div>";
}
function panel(peerFrame, direction) {
  const popup = $("#popup");
  // Keep per-dialog scroll during a purchase, subpage or inventory update.
  const positions = visit().dialogs;
  const old = popup.dataset.screen;
  function scrollers() {
    return [...popup.querySelectorAll(".scroll,.strip")].filter(
      (node) => !node.closest("[inert]"),
    );
  }
  if (old)
    positions.set(
      old,
      scrollers().map((el) => [el.scrollLeft, el.scrollTop]),
    );
  popup.dataset.screen = modal;
  if (peerFrame) slideContent(peerFrame, popView(), direction);
  else if (roadTabs.includes(old) && roadTabs.includes(modal) && $(".journal")) {
    const journal = $(".journal");
    const tpl = document.createElement("template");
    tpl.innerHTML = popView();
    journal.replaceChildren(...tpl.content.querySelector(".journal").childNodes);
    journal.scrollTop = 0;
    selectTab(journal.nextElementSibling, "book:" + modal);
  } else
    popup.innerHTML = modal
      ? '<div class="shade" data-a="back">' + popView() + "</div>"
      : "";
  if (
    modal &&
    positions.has(modal) &&
    !["draw", "enhance", "reward", "hatched"].includes(modal)
  ) {
    scrollers().forEach((el, i) => {
      const offset = positions.get(modal)[i];
      if (offset) el.scrollTo(...offset);
    });
  }
  lossPanel();
}
function base() {
  $("#home").innerHTML = b.practice
    ? '<div class="middle" style="margin:42px auto">' +
      button("exit", "×", "btn red x") +
      '<b class="bubble">Effect preview　<span id="timer"></span></b></div>' +
      rail() +
      '<div class="tray middle">Training • No rewards</div>' +
      at("exit", "Leave", 103, H - 145, 154, 46, "btn red")
    : homeView();
  $("#nav").innerHTML = navigation();
  previousStage = "";
  live();
}
function redraw() {
  root.classList.toggle("reduce", !!s.options[6]);
  let offset = $("#page .strip")?.scrollLeft || 0;
  const top = $("#page .scroll")?.scrollTop || 0;
  const same = $("#page").dataset.current === page;
  $("#page").dataset.current = page;
  base();
  $("#page").style.setProperty("--dir", dir * 100 + "%");
  $("#page").innerHTML = b.practice
    ? ""
    : page === "home"
      ? ""
      : isShop()
        ? shop()
        : ["character", "skills"].includes(page)
          ? character()
          : seasonView();
  if (same && $("#page").firstElementChild)
    $("#page").firstElementChild.style.animation = "none";
  renderPortrait();
  if (same && $("#page .strip")) $("#page .strip").scrollLeft = offset;
  if (same && $("#page .scroll")) $("#page .scroll").scrollTop = top;
  if (!same) placePage();
  panel();
  live();
  guide();
  clearTimeout(dialogTimer);
  dialogTimer = setTimeout(placeFocus, 385);
}
function live() {
  let id = b.row + "-" + b.phase + "-" + s.farm;
  if ($("#progress") && previousStage !== id) {
    $("#progress").innerHTML = progressView();
    previousStage = id;
  }
  if ($("#dailyClock")) {
    let d = new Date(),
      sec =
        86399 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds());
    $("#dailyClock").textContent =
      "Refresh in " +
      String(Math.floor(sec / 3600)).padStart(2, "0") +
      ":" +
      clock(sec % 3600);
  }
  if ($("#timer")) $("#timer").textContent = clock(Math.max(b.timer, 0));
  const time = $("#time");
  if (time) {
    const stamp = new Date().toLocaleTimeString("en-GB");
    if (time.textContent !== stamp) time.textContent = stamp;
  }
  if ($("#heat")) $("#heat").textContent = clock(Math.ceil(s.heat));
  if ($("#adTime"))
    $("#adTime").textContent = "Preview ends in " + Math.ceil(adLeft);
  for (let el of root.querySelectorAll("[data-money]")) {
    let k = el.dataset.money,
      n = stress ? 9999999999 : s.wallet[k] || 0;
    if (counter[k] === undefined || Math.abs(n - counter[k]) < 2)
      counter[k] = n;
    else
      counter[k] +=
        Math.sign(n - counter[k]) * Math.ceil(Math.abs(n - counter[k]) * 0.18);
    let full = num(counter[k]);
    if (el.title === full && el.textContent === full) continue;
    el.title = full;
    el.textContent = full;
    el.style.fontSize = full.length > 10 ? "8px" : "11px";
  }
  for (let el of root.querySelectorAll("[data-charge]")) {
    let k = el.dataset.charge,
      v = D.Skill[k];
    el.style.background =
      "conic-gradient(transparent " +
      Math.max(
        0,
        100 - (100 * (b.charge[k] || 0) * v.powerRecovery) / v.maxPower,
      ) +
      "%,#1b102abf 0)";
  }
}
// Session-local presentation state belongs to the current save slot.
const pageVisits = new WeakMap();
function visit() {
  if (!pageVisits.has(s))
    pageVisits.set(s, {
      studio: "outfits",
      positions: new Map(),
      dialogs: new Map(),
    });
  return pageVisits.get(s);
}
function rememberPage() {
  const dest = $("#page > :last-child");
  if (!dest || b.practice) return;
  const area = dest.querySelector(".viewport .content:last-child") || dest;
  visit().positions.set(page, {
    top: area.querySelector(".scroll")?.scrollTop || 0,
    left: area.querySelector(".strip")?.scrollLeft || 0,
    selection,
    preview,
  });
  if (outfits.includes(page)) visit().studio = page;
}
function placePage() {
  const pos = visit().positions.get(page);
  if (!pos || b.practice) return;
  const area =
    $("#page .viewport .content:last-child") || $("#page > :last-child");
  const list = area?.querySelector(".scroll"),
    strip = area?.querySelector(".strip");
  if (list) list.scrollTop = pos.top;
  if (strip) strip.scrollLeft = pos.left;
}
function openPage(v) {
  const ui = visit();
  if (
    v === "home" &&
    ["character", "skills"].includes(page) &&
    ui.fromShop &&
    !s.guide
  ) {
    v = ui.fromShop;
    ui.fromShop = "";
  }
  if (v === "character" && isShop() && !s.guide) ui.fromShop = page;
  if (shopPages.includes(v) || outfits.includes(v)) ui.fromShop = "";
  if (v === "home") ui.fromShop = "";
  rememberPage();
  if (v === "outfits" && !outfits.includes(page)) v = visit().studio;
  if (v === page && !modal && v !== "home") return;

  if (
    v === "home" &&
    page !== "home" &&
    !s.guide &&
    s.task === 8 &&
    s.goal === 8 &&
    !s.hintedTask
  ) {
    s.hintedTask = true;
    s.guide = 14;
  }
  const market = isShop() && $("#page > .market:last-child");
  const old = $("#page").lastElementChild;
  const sameGroup = (pages) => pages.includes(page) && pages.includes(v);
  const hero = sameGroup(["character", "skills"]);
  const exchange = sameGroup(["merit", "treasure"]);
  const studio = sameGroup(outfits);
  let order = [
    "character",
    "skills",
    "home",
    ...shopPages,
    ...outfits.slice(1),
    "season",
    "merit",
    "hull",
    "treasure",
  ];
  dir = order.indexOf(v) >= order.indexOf(page) ? 1 : -1;
  page = v;
  modal = "";
  previous = [];
  const pos = visit().positions.get(v);
  selection = pos?.selection ?? 0;
  preview = pos?.preview ?? false;
  snd("slide");
  if (old && ((market && isShop()) || hero || exchange)) {
    $("#page").dataset.current = page;
    if (studio) {
      const content = old.querySelector(".content:last-child");
      const tabs = content.querySelector(".tabs");
      content.innerHTML = wardrobe();
      content.querySelector(".tabs").replaceWith(tabs);
      selectTab(tabs, "go:" + page);
      if (!s.options[6])
        content.querySelector(".strip").animate(
          [{ transform: "translateX(" + dir * 16 + "px)", opacity: 0.35 }, {}],
          { duration: 180, easing: "ease-out" },
        );
    } else {
      const view = hero ? character() : exchange ? seasonView() : shop();
      slideContent(old, view, dir);
    }
    if (market) {
      $(".shopHead b").textContent = shopName();
      selectTab($(".shopNav"), "go:" + (outfits.includes(page) ? "outfits" : page));
    }
    placePage();
    panel();
    live();
    guide();
    renderPortrait();
    setTimeout(placeFocus, 330);
    return;
  }
  redraw();
  if (v === "shop" && !market && !s.options[6]) {
    const cover = document.createElement("div");
    cover.className = "pressCover wood";
    // Travel with the incoming shop, above the press and below the fixed rail.
    $("#page .market").append(cover);
    cover.animate(
      [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }],
      { delay: 250, duration: 167, easing: "ease-in", fill: "both" },
    ).onfinish = () => cover.remove();
  }
  if (old && !s.options[6]) {
    old.inert = true;
    old.style.pointerEvents = "none";
    old.style.animation = "none";
    old.style.zIndex = "0";
    $("#page").prepend(old);
    let shift = old.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(" + -dir * 100 + "%)" },
      ],
      { duration: 320, easing: "ease" },
    );
    shift.onfinish = () => old.remove();
  }
}
function showModal(v, stack = true) {
  if (
    profilePages.includes(v) &&
    profilePages.includes(modal) &&
    $(".account")
  ) {
    if (v === modal) return;
    const direction = Math.sign(
      profilePages.indexOf(v) - profilePages.indexOf(modal),
    );
    modal = v;
    snd("slide");
    panel($(".account"), direction);
    renderPortrait();
    return;
  }
  if (stack && modal && modal !== v) previous.push(modal);
  modal = v;
  panel();
  live();
  guide();
  renderPortrait();
  setTimeout(placeFocus, 395);
}
function go(v) {
  if (v === "skills" && !learned()) return locked();
  if (["shop", "character", "gems", "supply"].includes(v) && !unlocked())
    return locked();
  if (
    [
      "home",
      "shop",
      "character",
      "skills",
      "season",
      "merit",
      "treasure",
      "hull",
      ...shopPages,
      ...outfits,
    ].includes(v)
  )
    openPage(v);
  else
    showModal(v, !(profilePages.includes(modal) && profilePages.includes(v)));
}
function back() {
  if (over) {
    over = "";
    s.pendingLoss = false;
    lossPanel();
    guide();
    return;
  }
  if (paused) {
    paused = false;
    audio?.resume();
    volume();
  }
  if (
    modal === "upgrade" &&
    s.farm &&
    b.stage === 3 &&
    !s.retryHint &&
    !s.guide &&
    !s.bag.length
  ) {
    s.retryHint = true;
    s.guide = 21;
  }
  const exitingAd = modal === "ad";
  if (modal === "reward") delete s.heldAward;
  if (modal === "practiceForge") practicePiece = null;
  if (modal) {
    modal = previous.pop() || "";
  } else if (b.practice) return leavePractice();
  else openPage("home");
  panel();
  guide();
  if (exitingAd) revealLoss();
}
function locked() {
  snd("locked");
  toast(stress ? "Özellik henüz açılmadı" : "Further along the kiln road");
}
function firePress() {
  if (forgeBusy) return;
  if (s.sweep) {
    s.sweep = false;
    base();
    toast("Auto bellows off");
    return;
  }
  if (s.bag.length) {
    visit().inspected = s.bag[0];
    return showModal(s.bag.length > 1 ? "pending" : "offer", false);
  }
  if (!s.wallet[1001]) return showModal("sources");
  forgeBusy = true;
  let token = serial;
  $(".bell")?.classList.add("firing");
  snd("air");
  setTimeout(() => {
    if (serial !== token) return;
    let g = fire();
    if (!g) {
      forgeBusy = false;
      return;
    }
    snd("glaze");
    fly(24, 174, H - 157, 172, H - 254, 5);
    setTimeout(() => {
      if (serial !== token) return;
      let flame = document.createElement("div");
      flame.style.cssText =
        "position:absolute;left:107px;bottom:157px;animation:pop .33s";
      flame.innerHTML =
        art("f9", 147, 98) +
        art(
          g.icon,
          66,
          66,
          "position:absolute;left:40px;top:7px;animation:pop .34s .22s both",
        );
      $("#flash").append(flame);
      setTimeout(() => flame.remove(), 720);
    }, 570);
    setTimeout(() => {
      if (serial !== token) return;
      forgeBusy = false;
      revealLoss();
      if (s.rolls === 6 && s.wear[g.part]) s.guide = 10;
      if (s.level >= 3 && !s.notified) {
        s.notified = true;
        modal = "notify";
      } else modal = "offer";
      previous = [];
      save();
      redraw();
    }, 1210);
  }, 500);
}
function doEquip() {
  if (!s.bag.length) return;
  if (!wearable(s.bag[0])) return toast("For a different class");
  let before = stats().power,
    g = s.bag[0];
  if (modal === "notify") modal = "offer";
  equip();
  visit().inspected = s.bag[0];
  lockUntil = performance.now() + 330;
  snd("confirm");
  if (!s.bag.length) modal = "";
  let diff = stats().power - before;
  fly(
    g.icon,
    175,
    H - 260,
    30 + 56 * ((g.part - 1) % 4),
    H - 310 + Math.floor((g.part - 1) / 4) * 48,
  );
  base();
  panel();
  guide();
  let slotEl = $('[data-a="detail:' + g.part + '"]');
  slotEl?.animate(
    [
      { filter: "brightness(2)", transform: "scale(1.22)" },
      { filter: "brightness(1)", transform: "none" },
    ],
    s.options[6] ? 0 : 670,
  );
  if (modal === "offer" && !s.options[6])
    $("#popup .pane").animate(
      [
        { transform: "scaleX(.82)", opacity: 0.7 },
        { transform: "scaleX(1)", opacity: 1 },
      ],
      330,
    );
  let total = $("#power"),
    start = performance.now();
  function points(t) {
    if (!total?.isConnected) return;
    let f = clamp((t - start) / 525);
    total.textContent = fmt(Math.round(before + diff * f));
    if (f < 1) requestAnimationFrame(points);
  }
  points(start);
  setTimeout(() => float("Power " + (diff >= 0 ? "+" : "") + num(diff)), 300);
}
function doSell() {
  let lv = s.level,
    previousXP = s.wallet[3] - D.Level[s.level].expend,
    m = sell();
  if (!m) return;
  previous = [];
  modal = "";
  if (lv === 1 && s.level === 2 && mode === "road" && !s.guide) s.guide = 13;
  redraw();
  snd("coin");
  fly(0, 177, H - 165, 25, 81, 7);
  fly(24, 171, H - 165, 88, 56, 3, true);
  toast(
    "+82 coins　+96 EXP" +
      (m > 1
        ? "<small>Route estimate　+" +
          82 * (m - 1) +
          " coins　+" +
          96 * (m - 1) +
          " EXP</small>"
        : ""),
  );
  let meter = $("#xp");
  if (meter && !s.options[6] && lv < 220) {
    let current = s.wallet[3] - D.Level[s.level].expend,
      cap = D.Level[lv + 1].expend - D.Level[lv].expend,
      finalCap =
        (D.Level[s.level + 1]?.expend || s.wallet[3]) - D.Level[s.level].expend;
    let start = performance.now() + 210;
    function countUp(t) {
      if (!meter.isConnected) return;
      let f = clamp((t - start) / 1030),
        shown = Math.round(previousXP + f * 96 * m),
        local = shown >= cap ? shown - cap : shown,
        total = shown >= cap ? finalCap : cap;
      meter.style.width = (local * 100) / Math.max(total, 1) + "%";
      meter.nextElementSibling.textContent = fmt(local) + " / " + fmt(total);
      if (f < 1) requestAnimationFrame(countUp);
    }
    countUp(start);
  }
  if (lv < s.level) {
    const reached = s.level,
      epoch = serial;
    setTimeout(() => {
      if (epoch !== serial) return;
      snd("glaze");
      rankRoll(reached);
    }, 1550);
  }
}
function taskTap() {
  const order = s.task;
  let reward = claim();
  if (!reward) {
    let v = D.Main_task[s.task]?.condition[0];
    if (
      v === 4 &&
      s.task === 8 &&
      s.count === 4 &&
      !s.bag.length &&
      s.wallet[1001]
    ) {
      s.guide = 9;
      return guide();
    }
    if (v === 4) return firePress();
    if ((v === 3 && D.Main_task[s.task].condition[1] === 2) || v === 14)
      return press("book:pals");
    if (v === 3) return go("shop");
    if (v === 27) return press("book:jobs");
    if (v === 21 || v === 11) return showModal("trial");
    if (v === 13) return go("skills");
    if (v === 20) return go("upgrade");
    if (v === 8 && s.farm) {
      s.guide = 20;
      save();
      return guide();
    }
    return toast("Pip is on the road");
  }
  let [id, n] = reward;
  fly(goods[id] ?? 25, 39, H - 131, id === 2 ? 200 : 45, 79, 3);
  snd("coin");
  base();
  $(".quest")?.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-110%)" },
      { transform: "translateX(0)" },
    ],
    600,
  );
  guide();
  if (order === 9) {
    prizes = s.heldAward;
    showModal("reward", false);
    snd("reveal");
  } else if (id !== 2) float(money(id, n));
}
function enterPractice() {
  rememberPage();
  const market = $("#page .market");
  s.battle = b;
  b = arena(1, false, true);
  b.look = fitting();
  b.flip = flip;
  redraw();
  if (market && !s.options[6]) {
    market.inert = true;
    $("#page").append(market);
    market.animate(
      [{ clipPath: "inset(0)" }, { clipPath: "inset(0 100% 0 0)" }],
      { duration: 320, easing: "ease-in-out" },
    ).onfinish = () => market.remove();
  }
}
function leavePractice() {
  b = s.battle;
  loadRoad(b.stage);
  attachTrial();
  save();
  redraw();
  placePage();
  if (!s.options[6])
    $("#page .market")?.animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 320, easing: "ease-in-out" },
    );
}
function refreshStudio(ship = false) {
  const dest = ship
    ? $("#page > :last-child")
    : $("#page .market .content:last-child");
  if (!dest) return;
  const scroll = dest.querySelector(".strip")?.scrollLeft || 0;
  if (ship) {
    const tpl = document.createElement("template");
    tpl.innerHTML = seasonView();
    dest.innerHTML = tpl.content.firstElementChild.innerHTML;
  } else dest.innerHTML = wardrobe();
  const strip = dest.querySelector(".strip");
  if (strip) strip.scrollLeft = scroll;
  renderPortrait();
  if (!s.options[6])
    dest.querySelector(".middle")?.animate(
      [
        { opacity: 0.4, transform: "scale(.92)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      240,
    );
}
function revealLoss() {
  if (s.pendingLoss && !forgeBusy && modal !== "ad" && !over) {
    over = "defeat";
    lossPanel();
  }
}
function refreshPress() {
  const host = $("#page .stall-shop:last-child");
  if (!host) return;
  const tpl = document.createElement("template");
  tpl.innerHTML = machine();
  selectTab(host.querySelector(".pressType"), familiarPress() ? "palTab" : "skillTab");
  for (const selector of [".counter", ".flow"])
    host.querySelector(selector).replaceWith(tpl.content.querySelector(selector));
  live();
}
function press(input) {
  let [a, v] = input.split(":"),
    n = Number(v);
  if (roadAction(a, n, v)) {
    if (a === "hatch" && familiarPress()) refreshPress();
    return;
  }
  if (a === "go") return go(v);
  switch (a) {
    case "none":
      break;
    case "back":
    case "dismiss":
    case "resume":
      back();
      break;
    case "auto":
      if (b.practice) b.auto = !b.auto;
      else s.auto = !s.auto;
      base();
      break;
    case "cast":
      if (!cast(n)) toast("Waiting for a target or charge");
      break;
    case "fire":
      firePress();
      break;
    case "retryFire":
      over = "";
      s.pendingLoss = false;
      if (s.guide === 8) tutorialNext();
      if (s.guide || modal === "reward") {
        panel();
        guide();
        break;
      }
      previous = [];
      openPage("home");
      firePress();
      break;
    case "continueRoad":
      if (modal === "openingComplete" && continueRoad()) openPage("home");
      break;
    case "challenge":
      if (b.phase === "rewind") return;
      if (s.openingComplete) return showModal("openingComplete");
      if (s.cleared < LAST_STAGE && b.row % 5) challenge();
      else toast("Road complete");
      break;
    case "equip":
      doEquip();
      break;
    case "sell": {
      let g = s.bag[0],
        old = s.wear[g.part];
      if (
        old &&
        (g.hp > old.hp || g.att > old.att || g.def > old.def) &&
        wearable(g) &&
        g.hp >= old.hp &&
        g.att >= old.att &&
        g.def >= old.def
      )
        showModal("sellConfirm");
      else doSell();
      break;
    }
    case "confirmSell":
      doSell();
      break;
    case "notify":
      s.allow = n;
      modal = "offer";
      $(".reminder")?.remove();
      snd("confirm");
      break;
    case "detail":
      slot = n;
      showModal("equipmentDetail");
      break;
    case "inspect":
      s.bag.unshift(...s.bag.splice(n, 1));
      visit().inspected = s.bag[0];
      showModal("offer", false);
      break;
    case "refill":
      if (modal !== "sources" || !canRehearse()) return;
      practicePiece = null;
      showModal("practiceForge", false);
      break;
    case "testFire": {
      if (modal !== "practiceForge" || practicePiece || !canRehearse()) return;
      snd("air");
      const trial = $("#popup .pane");
      const bellows = trial.querySelector("img");
      if (!s.options[6])
        bellows.animate(
          [
            { transform: "none" },
            { transform: "scale(1.1,.65)" },
            { transform: "none" },
          ],
          480,
        );
      practicePiece = sampleEquipment(0, Math.random);
      setTimeout(
        () => {
          if (!trial.isConnected || modal !== "practiceForge") return;
          snd("glaze");
          panel();
        },
        s.options[6] ? 0 : 500,
      );
      break;
    }
    case "quest":
      taskTap();
      break;
    case "currency":
      if (n === 1012 || n === 1013)
        return toast(
          n === 1012
            ? "Spell seals • Earned from orders"
            : "Familiar seals • Earned from orders",
        );
      if (n === 999) go("gems");
      else go("supply");
      break;
    case "pay": {
      let cost = D.Treasure_level[s.kiln].expend[s.paid]?.[1];
      if (cost <= s.wallet[1]) {
        grant(1, -cost);
        s.paid++;
        panel();
      } else toast("More coins needed");
      break;
    }
    case "upgrade": {
      let k = D.Treasure_level[s.kiln];
      if (s.paid === k.expend.length) {
        s.heat = k.time;
        snd("glaze");
        panel();
      } else toast("Fund the kiln first");
      break;
    }
    case "speed":
    case "speedGem": {
      const id = a === "speed" ? slipId : gemId,
        c = id === gemId ? skipCost : 1;
      if (s.heat > 0 && s.wallet[id] >= c) {
        grant(id, -c);
        s.heat = Math.max(0.001, s.heat - skipSeconds);
      } else locked();
      break;
    }
    case "palTab":
    case "skillTab": {
      const pals = a === "palTab";
      if (pals && !canOpen(10)) return toast("Claim order 21 to meet familiars");
      if (!pals && !learned()) return toast("Claim the Clear 1–5 order first");
      if (!!familiarPress() === pals) return;
      visit().palPress = pals;
      refreshPress();
      snd("slide");
      break;
    }
    case "rates":
      rate = (familiarPress() ? petTier() : tier()).level;
      showModal("rates");
      break;
    case "rate":
      rate = Math.min(15, Math.max(1, rate + n));
      panel();
      break;
    case "draw": {
      if (!learned()) return toast("Claim the Clear 1–5 order first");
      const before = new Set(Object.keys(s.skills).map(Number));
      let roll = draw(n);
      if (!roll) return toast("More Diamonds needed");
      cards = roll;
      let gained = 0,
        gain = 0;
      const awardToken = ++awardSequence;
      for (const id of roll) {
        if (before.has(id)) continue;
        before.add(id);
        const i = gained++;
        setTimeout(
          () => {
            if (modal === "draw" && awardSequence === awardToken) {
              gain += D.Skill_level[id + "-1"].power;
              awardGain(gain);
            }
          },
          405 + 300 * i,
        );
      }
      snd("reveal");
      base();
      let host = $("#page .market .content:last-child");
      if (host) {
        host.innerHTML = machine();
        live();
        host.animate(
          [
            { transform: "translateX(0)" },
            { transform: "translateX(-4px)" },
            { transform: "translateX(4px)" },
            { transform: "translateX(0)" },
          ],
          { duration: s.options[6] ? 1 : 175, iterations: 2 },
        );
      }
      showModal("draw", false);
      for (let j = 0; j < Math.min(7, Math.ceil(n / 5)); j++)
        setTimeout(() => snd("coin"), 490 + j * 90);
      if (!s.options[6]) lockUntil = performance.now() + 930;
      break;
    }
    case "adPitch":
      if (s.ads) showModal("adPitch");
      break;
    case "ad":
      adLeft = 5;
      showModal("ad", false);
      break;
    case "sim":
      quoteText = v;
      if (modal === "skipPitch") previous = [];
      showModal("simulation", modal !== "skipPitch");
      break;
    case "select":
      selection = n;
      preview = true;
      refreshStudio();
      break;
    case "flip":
      flip = !flip;
      refreshStudio();
      break;
    case "free":
      if (!s.mallet) {
        s.mallet = true;
        const token = serial;
        lockUntil = performance.now() + 380;
        setTimeout(() => {
          if (token !== serial || page !== "weapons") return;
          refreshStudio();
          const applied = $('[data-a="apply"]');
          if (applied && !s.options[6])
            applied.animate(
              [
                { filter: "brightness(1.7)", transform: "scale(.96)" },
                { filter: "none", transform: "none" },
              ],
              460,
            );
          snd("glaze");
        }, 360);
      }
      break;
    case "apply":
      s.cosmetic = !s.cosmetic;
      if (modal === "costume") {
        panel();
        renderPortrait();
        break;
      }
      refreshStudio();
      break;
    case "practice":
      enterPractice();
      break;
    case "exit":
      leavePractice();
      break;
    case "hull":
      hull = n;
      refreshStudio(true);
      break;
    case "info":
      info = n;
      showModal("skillInfo");
      break;
    case "wear":
      wearSkill(s.active === info ? 0 : info);
      modal = "";
      redraw();
      break;
    case "plan":
      s.plan = (s.plan % 3) + 1;
      s.active = s.plans[s.plan] || 0;
      s.extra = s.planExtras?.[s.plan] || [];
      redraw();
      break;
    case "empty":
      toast("Choose a spell from the shelf");
      break;
    case "quick":
      quick();
      redraw();
      if (s.active) {
        const socket = $(".socketTray .item"),
          source = $(".spellShelf [data-a='info:" + s.active + "']");
        if (socket && source && !s.options[6]) {
          const c = socket.getBoundingClientRect(),
            r = source.getBoundingClientRect();
          socket.animate(
            [
              {
                transform:
                  "translate(" +
                  (r.x - c.x) / scale +
                  "px," +
                  (r.y - c.y) / scale +
                  "px) scale(.7)",
                opacity: 0,
              },
              { opacity: 1, offset: 0.24 },
              {
                transform: "scale(1.2)",
                filter: "brightness(2)",
                offset: 0.83,
              },
              { transform: "none" },
            ],
            { duration: 865, easing: "ease-in-out" },
          );
          source.animate(
            [{ filter: "brightness(2)" }, { filter: "none" }],
            850,
          );
        }
      }
      snd("confirm");
      break;
    case "enhance":
    case "oneEnhance": {
      const initial = stats().power;
      changes = enhance(a === "oneEnhance" ? info : 0);
      if (!changes.length) return toast("Collect more copies");
      modal = "";
      redraw();
      snd("glaze");
      showModal("enhance");
      const delta = stats().power - initial;
      awardGain(delta);
      break;
    }
    case "edit":
      identityIndex = n;
      showModal("identity");
      $("#alias").value = s.identity?.[n] || "";
      $("#alias").focus();
      break;
    case "saveAlias":
      (s.identity ??= [])[identityIndex] = $("#alias")
        .value.replace(/[<>&"']/g, "")
        .trim()
        .slice(0, 14);
      back();
      base();
      break;
    case "lang":
      s.language = n;
      back();
      toast("Saved • English preview");
      break;
    case "gift": {
      if (giftTab === n) break;
      const direction = n - giftTab;
      giftTab = n;
      panel($(".giftBook"), direction);
      break;
    }
    case "toggle":
      s.options[n] = !s.options[n];
      volume();
      root.classList.toggle("reduce", !!s.options[6]);
      if ($(".account")) slideContent($(".account"), profile(), 0);
      else redraw();
      break;
    case "receipt":
      back();
      toast("Simulation complete • No charges");
      break;
    case "level":
      if (mode === "full") {
        s.farm = false;
        s.cleared = n - 1;
        b = arena(n);
        openPage("home");
      }
      break;
    case "sample":
      if (mode === "full") {
        if (!s.bag.length) s.bag.push(piece(route[n], ++s.rolls));
        showModal("offer", false);
      }
      break;
    case "switch":
      save();
      serial++;
      for (const d of drops.splice(0)) d.node?.remove();
      loadSlot(mode === "full" ? "road" : "full");
      volume();
      openPage("home");
      break;
    case "pause":
      paused = true;
      audio?.suspend();
      showModal("pause");
      break;
    default:
      locked();
  }
  save();
}
function activate(input) {
  if (qaMode) running = true;
  if (performance.now() < lockUntil) return;
  if (forgeBusy && input !== "dismiss") return;
  if (over && input === "back") input = "dismiss";
  if (over && !["dismiss", "retryFire"].includes(input)) return;
  snd("tap");
  if (s.guide && !over && modal !== "pause") {
    let [a] = lessons[s.guide] || [];
    if (a && input !== a) return;
    tutorialNext();
    guide();
    if (!a) return;
  }
  press(input);
  save();
}
root.addEventListener("pointerdown", () => wake());
root.addEventListener("click", (e) => {
  const a = e.target.closest("[data-a]");
  if (e.target.closest("#lesson")) {
    let t = lessons[s.guide]?.[0];
    if (!t || e.target.closest(".focus")) activate(t || "next");
    return;
  }
  if (!a) return;
  if (a.classList.contains("shade") && e.target !== a) {
    if (over === "defeat" || ["reward", "enhance"].includes(modal))
      activate(over ? "dismiss" : "back");
    return;
  }
  activate(a.dataset.a);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && (!s.guide || over) && moment.hidden)
    activate("back");
});
window.addEventListener("resize", guide);
root.addEventListener("animationend", () => {
  if (s.guide) placeFocus();
});
document.fonts.ready.then(placeFocus);
event = (k, v, u) => {
  if (silent) return;
  if (k === "sweep") {
    base();
    if (v) {
      snd("glaze");
      $(".bell")?.classList.add("firing");
      if (s.level > u) rankRoll(s.level);
    } else toast("Out of fuel • Auto bellows off");
    return;
  }
  if (k === "trialEnd") {
    redraw();
    if (v?.length) {
      prizes = v.map(([id, count]) => [goods[id] ?? 25, "×" + count]);
      showModal("reward");
      snd("victory");
    } else
      toast(
        v ? "Trial complete • Already collected" : "Trial ended • Try again",
      );
    return;
  }
  if (k === "drop" && goods[v] != null && page === "home" && !over)
    scatter(v, u);
  if (
    k === "progress" &&
    $(".quest") &&
    s.goal - s.task <= 1 &&
    D.Main_task[s.task]?.condition[0] === 16
  )
    $(".quest").outerHTML = quest();
  if (k === "cast" && !s.options[6]) {
    const orb = $('[data-charge="' + v + '"]')?.parentElement;
    orb?.animate(
      [
        { transform: "scale(.82)" },
        { transform: "scale(1.12)", filter: "brightness(1.65)" },
        { transform: "scale(1)" },
      ],
      { duration: 240 },
    );
  }
  if (k === "hit" && v) shake = maxShake;
  if (k === "kiln") {
    base();
    if (modal === "upgrade") panel();
    toast("Kiln Lv." + s.kiln);
    snd("glaze");
  }
  if (k === "defeat" && !over) {
    s.pendingLoss = true;
    revealLoss();
  }
  if (k === "exitPractice") leavePractice();
  if (k === "arrival") {
    base();
    guide();
  }
  if (k === "victory") {
    base();
    guide();
    if (s.openingComplete) toast("All six guardians defeated");
    if (b.stage === 5) toast("Hero and seal press unlocked");
  }
  snd(k === "hit" && v ? "spellHit" : k);
};
let running = true,
  last = 0,
  acc = 0,
  liveTick = 0;
function frame(now) {
  let delta = Math.max(
    0,
    Math.min(
      last && qaMode && location.search.includes("clockTest") ? 90 : 0.18,
      (now - last) / 1000,
    ),
  );
  last = now;
  if (running && !paused && !document.hidden) {
    cloudSeconds += delta;
    acc += delta * (b.practice ? 1 : s.fast || 1);
    while (acc >= dt) {
      tick();
      acc -= dt;
    }
    if (modal === "ad" && (adLeft -= delta) <= 0) {
      back();
      revealLoss();
      toast("Test complete • No purchase");
      save();
    }
    render(acc);
    if (delta > 0.2 || ++liveTick % 3 === 0) live();
    if (window.sonarQA) window.sonarQA.frames++;
  }
  if (s.guide && $(".focus") && performance.now() < trackFocusUntil)
    placeFocus();
  requestAnimationFrame(frame);
}
function restore() {
  page = "home";
  modal = "";
  previous = [];
  over = "";
  paused = false;
  forgeBusy = false;
  if (s.guide === 4 && !s.bag.length) s.guide = s.wear[5] ? 5 : 3;
  if (s.bag.length) modal = "offer";
  if (s.heldAward) {
    prizes = s.heldAward;
    modal = "reward";
  }
  if (s.pendingLoss) over = "defeat";
  if (s.guide === 21 && (!s.farm || b.phase === "vs" || !(b.row % 5)))
    s.guide = 0;
  if (s.guide >= 33 && s.guide <= 40) page = "shop";
  if (s.guide === 36 && !s.draws) s.guide = 35;
  if (s.guide === 36) {
    cards = stars;
    modal = "draw";
  }
  if (s.guide === 38 || s.guide === 39) modal = "rates";
  if (s.guide === 41) page = "character";
  if (s.guide >= 42 && s.guide <= 44) page = "skills";
  redraw();
}
const qaMode = new URLSearchParams(location.search).has("sonarQA");
if (qaMode) storeKey = "clay.qa.";
loadSlot("road");
restore();
requestAnimationFrame(frame);
setInterval(() => {
  if (running && !paused && !document.hidden) {
    if (!modal && !over && page === "home" && !forgeBusy) autoFire();
    save();
  }
}, 3000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    save();
    audio?.suspend();
  } else if (!paused) {
    if (!qaMode && s.cleared >= 6 && !b.practice && !b.trial) {
      loadSlot(mode);
      redraw();
    }
    audio?.resume();
  }
});
window.addEventListener("pagehide", save);
function hideBoot() {
  loadingRoad = false;
  $("#boot").style.opacity = 0;
  $("#boot").style.pointerEvents = "none";
}
if (!qaMode) {
  running = false;
  setTimeout(() => {
    $("#boot").classList.add("readyBoot");
    $("#boot span").textContent = "Kiln Road　100%";
  }, 1260);
  setTimeout(() => {
    hideBoot();
    guide();
    running = true;
  }, 1750);
} else {
  hideBoot();
  guide();
}
// Reflect list position after a swipe or a tab restoration, without a layout
// read on every frame of combat.
$("#page").addEventListener(
  "scroll",
  ({ target }) => {
    if (
      !target.matches(".catalog") ||
      !target.clientHeight ||
      !target.isConnected
    )
      return;
    const first =
      2 * Math.round((3 * target.scrollTop) / target.clientHeight) + 1;
    const last = Math.min(
      first + 5,
      target.firstElementChild.childElementCount,
    );
    target.parentElement.querySelector(".range").textContent =
      first + "–" + last;
  },
  true,
);
