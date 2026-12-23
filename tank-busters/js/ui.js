/* DOM UI: every manifest screen (home, countdown banner, hud, pause, results, levelup, chest_reveal,
   daily_wins, hangar, ammo, shop, settings, profile, adfree_offer) built from rip sprites.
   Views only call Meta (persistence) and App (battle controller); no rules live here. */
(function (global) {
  "use strict";
  const D = global.TB_DATA, M = global.Meta, SFX = global.SFX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ------------------------------------------------------------------ i18n (EN reference / TR; stress = long TR)
  const TXT = {
    en: {
      battle: "BATTLE", mission: "Mission", shop: "SHOP", pvp: "PvP", missions: "MISSIONS", hangar: "HANGAR", ammo: "AMMO",
      victory: "VICTORY", defeat: "DEFEAT", rewards: "REWARDS", cont: "CONTINUE", claimx2: "CLAIM X2", claim: "CLAIM", levelup: "LEVEL UP!",
      yourturn: "YOUR TURN", upgrade: "UPGRADE", buy: "BUY", loadout: "LOADOUT", armor: "ARMOR", damage: "DAMAGE", fuel: "FUEL",
      collection: "COLLECTION", all: "All", found: "Found", upgradable: "Upgradable", notfound: "Not found", gems: "GEMS", wild: "WILD CARDS",
      coins: "COINS", offers: "Offers", currency: "Currency", noads: "NO ADS", settings: "SETTINGS", music: "MUSIC", sound: "SOUND",
      haptics: "HAPTICS", language: "LANGUAGE", langName: "ENGLISH", support: "SUPPORT", privacy: "PRIVACY POLICY", signin: "SIGN IN WITH GOOGLE PLAY GAMES",
      fullpower: "FULL POWER", paused: "PAUSED", resume: "RESUME", quit: "QUIT", daily: "DAILY WINS", tapcont: "Tap to continue",
      level: "Level", tanksUnl: "Tanks Unlocked", totalPower: "Total Power", battles: "Battles", wins: "Wins", winrate: "Win Rate",
      accuracy: "Accuracy", trophies: "Trophies", unlocksAt: "Unlocks at level 4", unlocksAtLv: "Unlocks at level {n}", dailyTip: "Win Missions to earn rewards every day!", dailyNew: "New rewards in", adfree: "PLAY AD-FREE", nothanks: "NO THANKS",
      finish: "FINISH NOW", info: "INFO", uptime: "Upgrade time", tanks: "TANKS", free: "FREE", locked: "LOCKED", owned: "OWNED",
      equip: "EQUIP", noAdsForever: "NO ADS FOREVER", passTitle: "AD-FREE PASS", days7: "7 days without ads", noInterstitials: "Removes all interstitial ads",
      resetsIn: "Resets in", winToOpen: "Win battles to open chests", open: "OPEN", ready: "READY", notEnough: "Not enough", coinsW: "coins", gemsW: "gems", cardsW: "cards",
      simPurchase: "Simulated purchase — no real payment", simAd: "Rewarded ad (simulated)", adEnds: "Reward in", close: "CLOSE", pvpSoon: "PvP arena is outside this slice",
      sandboxOn: "FULL POWER sandbox — separate save", campaign: "CAMPAIGN", select: "Select mission", shoreDrill: "SHORE DRILL", upgrading: "Upgrading…", maxed: "MAX",
      tutHangar: "Upgrade your tank!", tutAmmo: "Upgrade your ammo!", avatar: "AVATAR", turretHit: "TURRET HIT", hullHit: "HULL HIT", tracksHit: "TRACKS HIT",
      critHit: "CRITICAL HIT", armorPen: "ARMOR PENETRATION", chain: "CHAIN REACTION", destroyer: "DESTROYER", barrel: "BARREL DAMAGE", miner: "MINER", missed: "MISSED", enemyTurn: "ENEMY TURN", target: "Target",
    },
    tr: {
      battle: "SAVAŞ", mission: "Görev", shop: "MAĞAZA", pvp: "PvP", missions: "GÖREVLER", hangar: "HANGAR", ammo: "MÜHİMMAT",
      victory: "ZAFER", defeat: "YENİLGİ", rewards: "ÖDÜLLER", cont: "DEVAM", claimx2: "2 KAT AL", claim: "AL", levelup: "SEVİYE ATLADIN!",
      yourturn: "SIRA SENDE", upgrade: "GELİŞTİR", buy: "SATIN AL", loadout: "TEÇHİZAT", armor: "ZIRH", damage: "HASAR", fuel: "YAKIT",
      collection: "KOLEKSİYON", all: "Tümü", found: "Bulunan", upgradable: "Geliştirilebilir", notfound: "Bulunamadı", gems: "MÜCEVHERLER", wild: "JOKER KARTLAR",
      coins: "ALTINLAR", offers: "Teklifler", currency: "Para birimi", noads: "REKLAMSIZ", settings: "AYARLAR", music: "MÜZİK", sound: "SES",
      haptics: "TİTREŞİM", language: "DİL", langName: "TÜRKÇE", support: "DESTEK", privacy: "GİZLİLİK POLİTİKASI", signin: "GOOGLE PLAY OYUNLAR İLE GİRİŞ YAP",
      fullpower: "TAM GÜÇ", paused: "DURAKLATILDI", resume: "DEVAM ET", quit: "ÇIK", daily: "GÜNLÜK ZAFERLER", tapcont: "Devam etmek için dokun",
      level: "Seviye", tanksUnl: "Açılan Tanklar", totalPower: "Toplam Güç", battles: "Savaşlar", wins: "Galibiyetler", winrate: "Kazanma Oranı",
      accuracy: "İsabet", trophies: "Kupalar", unlocksAt: "4. seviyede açılır", unlocksAtLv: "{n}. seviyede açılır", dailyTip: "Her gün ödül kazanmak için görev kazan!", dailyNew: "Yeni ödüller:", adfree: "REKLAMSIZ OYNA", nothanks: "HAYIR, TEŞEKKÜRLER",
      finish: "ŞİMDİ BİTİR", info: "BİLGİ", uptime: "Geliştirme süresi", tanks: "TANKLAR", free: "BEDAVA", locked: "KİLİTLİ", owned: "SAHİPSİN",
      equip: "KUŞAN", noAdsForever: "SONSUZA DEK REKLAMSIZ", passTitle: "REKLAMSIZ GEÇİŞ", days7: "7 gün reklamsız", noInterstitials: "Tüm geçiş reklamlarını kaldırır",
      resetsIn: "Sıfırlanma", winToOpen: "Sandık açmak için savaş kazan", open: "AÇIK", ready: "HAZIR", notEnough: "Yetersiz", coinsW: "altın", gemsW: "mücevher", cardsW: "kart",
      simPurchase: "Simüle satın alma — gerçek ödeme yok", simAd: "Ödüllü reklam (simüle)", adEnds: "Ödül", close: "KAPAT", pvpSoon: "PvP arenası bu dilimde yok",
      sandboxOn: "TAM GÜÇ deneme alanı — ayrı kayıt", campaign: "KAMPANYA", select: "Görev seç", shoreDrill: "KIYI TATBİKATI", upgrading: "Geliştiriliyor…", maxed: "MAKS",
      tutHangar: "Tankını geliştir!", tutAmmo: "Mühimmatını geliştir!", avatar: "AVATAR", turretHit: "TARET İSABETİ", hullHit: "GÖVDE İSABETİ", tracksHit: "PALET İSABETİ",
      critHit: "KRİTİK VURUŞ", armorPen: "ZIRH DELİNDİ", chain: "ZİNCİRLEME PATLAMA", destroyer: "YIKICI", barrel: "VARİL HASARI", miner: "MAYINCI", missed: "ISKALADI", enemyTurn: "RAKİP SIRASI", target: "Hedef",
    },
  };
  const STRESS = { // long Turkish labels for clipping checks
    battle: "SAVAŞA BAŞLA ŞİMDİ", missions: "GÖREVLERİMİZ", cont: "DEVAM ETMEK İÇİN", claimx2: "İKİ KATINI ÜCRETSİZ AL", upgrade: "GÜÇLENDİRMEYİ BAŞLAT",
    yourturn: "SIRA ŞİMDİ SENDE, ATEŞ!", victory: "MUHTEŞEM ZAFER", levelup: "SEVİYE ATLADIN, TEBRİKLER!", daily: "GÜNLÜK ZAFER SANDIKLARI",
  };
  let stress = false;
  function lang() { return (M.s.flags && M.s.flags.lang) || "en"; }
  function t(k) { if (stress && STRESS[k]) return STRESS[k]; const L = stress ? "tr" : lang(); return (TXT[L] && TXT[L][k]) || TXT.en[k] || k; }
  const big = (n) => (stress ? 9999999999 : n);
  function num(n) { return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  // ------------------------------------------------------------------ scaffold
  const UI = { hold: { coins: 0, gems: 0 }, tab: "home", screen: "boot", worldVisible: true };
  let root, stage, scale = 1, uiH = 740;

  function el(html) { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; }
  function press(node, fn, opts) {
    node.addEventListener("pointerdown", (e) => { node.classList.add("pressed"); e.stopPropagation(); });
    const up = () => node.classList.remove("pressed");
    node.addEventListener("pointerup", up); node.addEventListener("pointerleave", up); node.addEventListener("pointercancel", up);
    node.addEventListener("click", (e) => { e.stopPropagation(); if (!(opts && opts.silent)) SFX.play("click"); fn(e); });
    return node;
  }
  function msg(text, ms) {
    const m = $("#msg");
    m.textContent = text; m.classList.add("show");
    clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove("show"), ms || 1600);
  }
  UI.msg = msg;
  function haptic(ms) { try { if (M.s.flags.haptics !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  UI.haptic = haptic;

  UI.build = function (stageEl) {
    stage = stageEl;
    root = el(`<div id="ui">
      <div id="home" class="scr off"></div>
      <div id="hud" class="scr off"></div>
      <div id="shop" class="scr off"></div>
      <div id="hangar" class="scr off fullbg"></div>
      <div id="ammo" class="scr off fullbg"></div>
      <div id="pvpScr" class="scr off"></div>
      <div id="pills"></div>
      <div id="nav"></div>
      <div id="ovs"></div>
      <div id="msg" class="o"></div>
      <div id="boot" class="fullbg"><div class="logo o2">TANK<span>BUSTERS</span></div><div class="lbar"><i></i></div><small class="o">Loading…</small></div>
    </div>`);
    stage.appendChild(root);
    buildPills(); buildNav(); buildHud();
    UI.resize();
    M.onChange(() => { UI.refresh(); });
  };
  UI.resize = function () {
    const r = stage.getBoundingClientRect();
    scale = r.width / 360; uiH = r.height / scale;
    root.style.transform = `scale(${scale})`; root.style.height = uiH + "px";
  };
  UI.toLogical = (cx, cy) => { const r = stage.getBoundingClientRect(); return { x: (cx - r.left) / scale, y: (cy - r.top) / scale }; };
  UI.bootProgress = (f) => { const b = $("#boot .lbar i"); if (b) b.style.width = Math.round(f * 100) + "%"; };
  UI.bootDone = () => { const b = $("#boot"); if (!b) return; b.style.opacity = 0; setTimeout(() => b.remove(), 420); };

  // ------------------------------------------------------------------ top pills (gems, coins with +)
  function buildPills() {
    const p = $("#pills");
    p.innerHTML = `<div class="pill" id="pGems"><span class="val o">0</span><img class="pic" src="ui/IconCurrencyGems.png"><img class="plus" src="ui/IconCurrencyPlus.png"></div>
      <div class="pill" id="pCoins"><span class="val o">0</span><img class="pic" src="ui/IconCurrencyCoins.png"><img class="plus" src="ui/IconCurrencyPlus.png"></div>`;
    press($("#pGems"), () => UI.goTab("shop")); press($("#pCoins"), () => UI.goTab("shop"));
  }
  UI.pillsVisible = (v) => { $("#pills").style.opacity = v ? 1 : 0; $("#pills").style.pointerEvents = v ? "auto" : "none"; };
  function setVal(node, v) {
    const s = num(v); if (node.textContent === s) return;
    node.textContent = s; node.style.fontSize = s.length > 11 ? "8.5px" : s.length > 8 ? "10px" : "12px";
  }
  UI.updatePills = function () {
    const s = M.s;
    setVal($("#pGems .val"), big(s.gems - UI.hold.gems));
    setVal($("#pCoins .val"), big(s.coins - UI.hold.coins));
  };
  UI.tickCoins = function (from, to) {
    const node = $("#pCoins .val"); const t0 = performance.now();
    return new Promise((res) => { const f = (now) => { const u = Math.min(1, (now - t0) / 500); setVal(node, from + (to - from) * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  };

  // ------------------------------------------------------------------ bottom nav with horizontal tab slides
  const TABS = ["shop", "pvp", "home", "hangar", "ammo"];
  function buildNav() {
    const n = $("#nav");
    n.innerHTML = `<div class="nv" data-tab="shop"><img src="ui/IconShop.png"><span class="o lbl"></span></div>
      <div class="nv lock" data-tab="pvp"><img src="ui/IconLock.png"><span class="o lbl"></span></div>
      <div class="nv active" data-tab="home"><img src="ui/IconBattle.png"><span class="o lbl"></span></div>
      <div class="nv" data-tab="hangar"><img src="ui/IconTank.png"><span class="o lbl"></span><i class="badge o hidden"></i></div>
      <div class="nv" data-tab="ammo"><img src="ui/IconAmmo.png"><span class="o lbl"></span><i class="badge o hidden"></i></div>`;
    $$(".nv", n).forEach((b) => press(b, () => {
      const tab = b.dataset.tab;
      if (tab === "pvp") {
        if (M.level() < D.pvpUnlockLevel) { SFX.cue("locked"); msg(t("unlocksAt")); b.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 220 }); }
        else msg(t("pvpSoon"));
        return;
      }
      UI.goTab(tab);
    }, { silent: true }));
  }
  function navLabels() {
    const L = { shop: "shop", pvp: "pvp", home: "missions", hangar: "hangar", ammo: "ammo" };
    $$("#nav .nv").forEach((b) => { $(".lbl", b).textContent = t(L[b.dataset.tab]); });
    fit($("#nav"));
    const pv = $('#nav [data-tab="pvp"]');
    const open = M.level() >= D.pvpUnlockLevel;
    pv.classList.toggle("lock", !open); $("img", pv).src = open ? "ui/IconBattle.png" : "ui/IconLock.png";
    if (open) $("img", pv).style.filter = "hue-rotate(200deg)"; else $("img", pv).style.filter = "";
    const hb = $('#nav [data-tab="hangar"] .badge'), ab = $('#nav [data-tab="ammo"] .badge');
    const h = M.hangarBadge(), a = M.ammoBadge();
    hb.textContent = h; hb.classList.toggle("hidden", !h);
    ab.textContent = a; ab.classList.toggle("hidden", !a);
  }
  UI.navVisible = (v) => $("#nav").classList.toggle("away", !v);

  UI.goTab = function (tab, opts) {
    opts = opts || {};
    const from = UI.tab;
    if (from === tab && UI.screen === "tabs") { return; }
    const nodes = { shop: $("#shop"), home: $("#home"), hangar: $("#hangar"), ammo: $("#ammo") };
    const a = nodes[from], b = nodes[tab];
    const dir = Math.sign(TABS.indexOf(tab) - TABS.indexOf(from)) || 1;
    UI.tab = tab; UI.screen = "tabs";
    $$("#nav .nv").forEach((n) => n.classList.toggle("active", n.dataset.tab === tab));
    render(tab);
    if (!opts.instant) SFX.play("tab");
    b.classList.remove("off");
    // Tabs slide as opaque panels in nav order (~320 ms, directional and reversible) while the top pills and bottom nav stay
    // fixed. The earlier alpha crossfade let the old tab, the new tab and the home 3D scene ghost through each other (audit).
    // Each screen then plays its own entrance (shop awning drop + rows fading up, clip vmxzxqdmc0d5b40; ammo cards; hangar panels).
    const SLIDE = 320;
    for (const k in nodes) { const n = nodes[k]; clearTimeout(n._t); n.style.opacity = ""; }
    if (a && a !== b && !opts.instant) {
      for (const k in nodes) if (nodes[k] !== a && nodes[k] !== b) { nodes[k].classList.add("off"); nodes[k].style.transform = ""; nodes[k].style.zIndex = ""; }
      b.style.transition = "none"; b.style.transform = `translateX(${dir * 100}%)`; b.style.zIndex = 2; a.style.zIndex = 1;
      void b.offsetWidth;
      b.style.transition = a.style.transition = `transform ${SLIDE}ms cubic-bezier(.22,.8,.24,1)`;
      b.style.transform = "translateX(0)"; a.style.transform = `translateX(${-dir * 100}%)`;
      a._t = setTimeout(() => { a.style.transition = a.style.transform = a.style.zIndex = ""; if (UI.tab !== a.id) a.classList.add("off"); b.style.transition = b.style.zIndex = ""; }, SLIDE + 20);
      entrance(tab, b);
    } else {
      for (const k in nodes) if (k !== tab) { nodes[k].classList.add("off"); nodes[k].style.transform = nodes[k].style.transition = nodes[k].style.zIndex = ""; }
      b.style.transform = b.style.transition = b.style.zIndex = "";
    }
    UI.worldVisible = tab === "home" || !!(a && a.id === "home" && !opts.instant);
    clearTimeout(UI._wv); UI._wv = setTimeout(() => { UI.worldVisible = UI.tab === "home" || UI.screen === "hud"; }, 340);
    UI.pillsVisible(true); UI.navVisible(true);
    if (global.App) global.App.onTab(tab);
  };

  function entrance(tab, node) {
    const stag = (list, step, base) => list.forEach((n, i) => { const c = /^(battleWrap|daily)$/.test(n.id) || n.classList.contains("chips") || n.classList.contains("stoggle") ? "stagc" : "stag"; n.classList.remove(c); void n.offsetWidth; n.style.animationDelay = (base || 0) + i * step + "ms"; n.classList.add(c); });
    if (tab === "shop") { const aw = $(".awning", node); if (aw) { aw.classList.remove("drop"); void aw.offsetWidth; aw.classList.add("drop"); } stag($$(".ssec, .offer", node), 110, 160); stag($$(".stoggle", node), 0, 420); SFX.play("shopBell", { volume: 0.35 }); }
    if (tab === "ammo") { stag($$(".collbar", node), 0, 60); stag($$(".agrid .card", node), 35, 140); stag($$(".chips", node), 0, 300); }
    if (tab === "hangar") { stag($$(".loadout, .stats, .hbot", node), 70, 120); }
    if (tab === "home") { stag($$("#battleWrap, #daily", node), 60, 80); }
  }
  function render(tab) {
    if (tab === "home") renderHome();
    if (tab === "hangar") renderHangar();
    if (tab === "ammo") renderAmmo();
    if (tab === "shop") renderShop();
  }
  UI.refresh = function () {
    UI.updatePills(); navLabels();
    if (UI.screen === "tabs") {
      if (UI.tab === "home") renderHome(true);
      if (UI.tab === "hangar") renderHangar(true);
      if (UI.tab === "ammo") renderAmmo(true);
      if (UI.tab === "shop") renderShop(true);
    }
  };

  // ------------------------------------------------------------------ hand pointer
  function hand(parent, x, y, cls) {
    const h = el(`<img class="hand ${cls || "tap"}" src="ui/TutorialHand.png">`);
    h.style.left = x - 12 + "px"; h.style.top = y - 4 + "px";
    parent.appendChild(h); return h;
  }

  // ------------------------------------------------------------------ HOME
  function renderHome(soft) {
    const s = M.s, home = $("#home");
    const lv = M.level(), xp = M.xpInLevel();
    const dailyOn = s.daily.shown;
    const showNoAds = s.flags.adFreeShown && !M.adsOff();
    home.innerHTML = `
      <div id="profileCard"><img class="av" src="ui/avatars/Avatars_${s.avatar}.png"><div style="flex:1;min-width:0"><div class="nm o">${stress ? "Çağrı Gümüşdağ İğdeli" : esc(s.name)}</div>
        <div class="lv"><img src="ui/PlayerLevelIcon.png"><b class="o">${lv}</b><div class="xpbar"><i style="width:${(xp / D.xpPerLevel) * 100}%"></i></div></div></div><i class="pencil"></i></div>
      <img class="gear" id="homeGear" src="ui/IconSettings.png">
      ${s.sandbox ? `<div class="o" id="sbTag" style="position:absolute;left:13px;top:116px;background:#e8383d;border:2px solid #000;border-radius:7px;padding:3px 7px;font-size:9px">${t("fullpower")}</div>` : ""}
      ${showNoAds ? `<img id="noAdsBtn" src="ui/IconNoAds.png">` : ""}
      ${dailyOn ? `<div id="daily"><div class="dh o"><b>i</b>${t("daily")}</div><div class="row">${dailySlots()}</div></div>` : ""}
      <div id="battleWrap">
        <div id="missionPin" class="o">${s.sandbox ? `<span id="mPrev" style="padding:0 8px;cursor:pointer">◀</span>` : ""}${s.sandbox && s.mission > D.missionCount ? t("shoreDrill") : t("mission") + " " + s.mission}${s.sandbox ? `<span id="mNext" style="padding:0 8px;cursor:pointer">▶</span>` : ""}</div>
        <div class="btn yellow o2" id="battleBtn">${t("battle")}</div>
      </div>`;
    press($("#profileCard", home), () => UI.openProfile());
    press($("#homeGear", home), () => UI.openSettings());
    if (showNoAds) press($("#noAdsBtn", home), () => UI.openAdFree());
    if (dailyOn) {
      press($("#daily", home), () => UI.openDaily());
      // reference (new recording ~31 s): the (i) on the Daily Wins header pops a tip bubble with the reset countdown
      press($("#daily .dh", home), (e) => {
        const old = $(".dtip", home); if (old) old.remove();
        const now = new Date(), end = new Date(now); end.setHours(24, 0, 0, 0);
        const sec = Math.floor((end - now) / 1000), hh = String(Math.floor(sec / 3600)).padStart(2, "0"), mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0"), ss = String(sec % 60).padStart(2, "0");
        const tip = el(`<div class="dtip">${t("dailyTip")}<br>${t("dailyNew")} <b>${hh}:${mm}:${ss}</b></div>`);
        home.appendChild(tip); SFX.play("popup", { volume: 0.4 });
        setTimeout(() => { tip.style.transition = "opacity 200ms"; tip.style.opacity = 0; setTimeout(() => tip.remove(), 220); }, 2600);
      });
    }
    press($("#battleBtn", home), () => global.App.startBattle(), { silent: true });
    if (s.sandbox) {
      press($("#mPrev", home), () => { s.mission = Math.max(1, s.mission - 1); M.commit(); global.App.enterHome({ keepTab: true }); });
      press($("#mNext", home), () => { s.mission = Math.min(D.missionCount + 1, s.mission + 1); M.commit(); global.App.enterHome({ keepTab: true }); });
    }
    // hand tutorials on nav (HangarTutorial after m2 win; ammo after first chest)
    if (s.flags.hangarTut === "pending") hand(home, 72 * 3 + 36 - 4, uiH - 70);
    else if (s.flags.ammoTut === "pending" && M.canUpgradeAmmo()) hand(home, 72 * 4 + 36 - 4, uiH - 70);
    if (!soft) { $("#battleWrap", home).classList.add("fadeup"); }
    fit(home);
  }
  function dailySlots() {
    const s = M.s; let h = "";
    for (let i = 0; i < 5; i++) {
      const kind = D.dailyTrack[i];
      const done = i < s.daily.ticked;
      const cur = i === s.daily.ticked;
      h += `<div class="dslot ${cur ? "cur" : ""}">${done ? `<img class="tick" src="ui/IconCheck.png">` : `<img src="ui/row_01_${kind}_160.png" style="${cur ? "" : "filter:brightness(0.75)"}">`}</div>`;
    }
    return h;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function fit(rootEl) {
    try { global.SonarUI.fitAll(rootEl); } catch (e) {}
    // shrink single-line labels (buttons, titles, chips, stat keys) until they fit their box
    $$(".btn, .center.o2, .ttl, .title, .ph, .chip, .stat .k, .stile .amt, .rtile span, #missionPin, .nv span, #banner, .toast span", rootEl).forEach((n) => {
      if (!n.clientWidth) return;
      if (!n.dataset.fs) n.dataset.fs = parseFloat(getComputedStyle(n).fontSize);
      let f = +n.dataset.fs; n.style.fontSize = f + "px";
      let g = 0; while (n.scrollWidth > n.clientWidth + 1 && f > 7 && g++ < 30) { f -= 0.5; n.style.fontSize = f + "px"; }
    });
  }
  UI.fit = fit;

  UI.showHome = function (opts) {
    opts = opts || {};
    $("#hud").classList.add("off");
    UI.screen = "tabs";
    const prev = UI.tab;
    if (opts.keepTab && prev !== "home") { render(prev); UI.refresh(); return; }
    UI.tab = "home";
    ["#shop", "#hangar", "#ammo"].forEach((q) => { $(q).classList.add("off"); $(q).style.transform = ""; });
    const h = $("#home"); h.classList.remove("off"); h.style.transform = "";
    $$("#nav .nv").forEach((n) => n.classList.toggle("active", n.dataset.tab === "home"));
    renderHome();
    if (!opts.instant) { h.style.opacity = 0; requestAnimationFrame(() => { h.style.opacity = 1; }); }
    UI.pillsVisible(true); UI.navVisible(true); UI.worldVisible = true;
    UI.refresh();
  };
  UI.hideHome = function (ms) {
    const h = $("#home"); h.style.transition = `opacity ${ms || 83}ms`; h.style.opacity = 0;
    UI.pillsVisible(false); UI.navVisible(false);
    setTimeout(() => { h.classList.add("off"); h.style.opacity = 1; h.style.transition = ""; }, (ms || 83) + 20);
  };

  // ------------------------------------------------------------------ HUD
  // Aim rulers measured from the reference HUD (clips vmxz78d8lbf929a / vmxz74mgid74d4d, 319 px -> 360 px):
  // pitch capsule shows 0..45 deg over 23 ticks (~4.6 px/deg, 0 deg on the bottom tick, tag clamps at the top);
  // yaw trapezoid with 13 ticks and an upward pentagon tag. Cyan triangle = previous shot, green = tutorial reference.
  const PITCH_TICKS = 23, PITCH_Y0 = 226, PITCH_SHOW = 45, PITCH_STEP = (PITCH_SHOW * 4.62) / (PITCH_TICKS - 1), PITCH_PX = 4.62, YAW_PX = 50 / 45;
  const ticks = (n, f) => Array.from({ length: n }, (_, i) => `<i style="${f(i)}"></i>`).join("");
  const pitchY = (p) => PITCH_Y0 - Math.max(0, Math.min(PITCH_SHOW, p)) * PITCH_PX;
  const yawX = (y) => 60 + Math.max(-45, Math.min(45, y)) * YAW_PX;
  function buildHud() {
    const h = $("#hud");
    h.innerHTML = `
      <div id="aimpad" style="position:absolute;inset:0;touch-action:none"></div>
      <div class="band"></div>
      <div class="hp" id="hpP"><i class="ghost"></i><i class="f"></i><span class="o">100%</span></div>
      <div class="hp" id="hpE"><i class="ghost"></i><i class="f"></i><span class="o">100%</span></div>
      <div class="vs" id="vsP"><img class="av"><div><div class="nm o">You</div><div class="pw o"><img src="ui/IconPower.png"><span></span></div></div></div>
      <div class="vs" id="vsE"><img class="av"><div><div class="nm o"></div><div class="pw o"><img src="ui/IconPower.png"><span></span></div></div></div>
      <img class="gear fade" id="hudGear" src="ui/IconSettings.png">
      <div id="yawRuler" class="fade"><div class="bar">${ticks(13, (i) => `left:${10 + i * 8.2}px`)}</div>
        <div class="ref hidden"><svg viewBox="0 0 24 36"><path d="M12 1 23 9.5V35H1V9.5Z"/></svg></div>
        <div class="prev hidden"><svg viewBox="0 0 14 10"><path d="M1.5 1.5h11L7 9Z"/></svg></div>
        <div class="tag"><svg viewBox="0 0 22 34"><path d="M11 1.2 20.8 9.2V31a2 2 0 0 1-2 2H3.2a2 2 0 0 1-2-2V9.2Z"/></svg><span class="o0">0°</span></div></div>
      <div id="pitchRuler" class="fade"><div class="bar">${ticks(PITCH_TICKS, (i) => `top:${PITCH_Y0 - i * PITCH_STEP}px`)}</div>
        <div class="ref hidden"><svg viewBox="0 0 30 26"><path d="M1 13 12 1.5H29V24.5H12Z"/></svg></div>
        <div class="prev hidden"><svg viewBox="0 0 10 14"><path d="M1.5 1.5v11L9 7Z"/></svg></div>
        <div class="tag"><svg viewBox="0 0 36 20"><path d="M1.2 10 8.6 1.2H33a2 2 0 0 1 2 2V16.8a2 2 0 0 1-2 2H8.6Z"/></svg><span class="o0">0°</span></div></div>
      <div id="fuel" class="fade"><div class="tube"><i></i></div><img src="ui/IconFuel.png"></div>
      <div class="mv fade" id="mvUp"><img src="ui/MoveButton_Arrow.png"></div>
      <div class="mv down fade" id="mvDown"><img src="ui/MoveButton_Arrow.png"></div>
      <div id="ammoSlot" class="fade"><img src="cards/Shell_Single.png"><b class="o">LV.1</b></div>
      <svg id="marker" class="hidden" viewBox="0 0 72 90"><path d="M6 6H66L36 84Z" fill="#ff2a2a" stroke="#1a1010" stroke-width="9" stroke-linejoin="round"/></svg>
      <div id="toasts"></div>
      <div id="banner" class="o2"></div>
      <div id="hudHands"></div>`;
    press($("#hudGear"), () => global.App.pause());
    const mv = (node, dir) => {
      node.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); node.setPointerCapture && node.setPointerCapture(e.pointerId); node.classList.add("held"); global.App.setMove(dir); });
      const up = () => { node.classList.remove("held"); global.App.setMove(0); };
      node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up); node.addEventListener("lostpointercapture", up);
    };
    mv($("#mvUp"), 1); mv($("#mvDown"), -1);
    const pad = $("#aimpad");
    pad.addEventListener("pointerdown", (e) => { pad.setPointerCapture && pad.setPointerCapture(e.pointerId); const p = UI.toLogical(e.clientX, e.clientY); global.App.aimStart(p.x, p.y); });
    pad.addEventListener("pointermove", (e) => { const p = UI.toLogical(e.clientX, e.clientY); global.App.aimMove(p.x, p.y); });
    pad.addEventListener("pointerup", () => global.App.aimEnd());
    pad.addEventListener("pointercancel", () => global.App.aimEnd(true));
  }
  UI.showHud = function (b) {
    UI.screen = "hud"; UI.worldVisible = true;
    const h = $("#hud"); h.classList.remove("off"); h.classList.add("shooting");
    h.style.opacity = 0; requestAnimationFrame(() => { h.style.transition = "opacity 170ms"; h.style.opacity = 1; });
    ["#home", "#shop", "#hangar", "#ammo"].forEach((q) => $(q).classList.add("off"));
    UI.pillsVisible(false); UI.navVisible(false);
    const s = M.s;
    $("#vsP .av").src = `ui/avatars/Avatars_${s.avatar}.png`;
    $("#vsP .nm").textContent = stress ? "Çağrı Gümüşdağ" : s.name;
    $("#vsP .pw span").textContent = num(M.power());
    $("#vsE .av").src = `ui/avatars/Avatars_${b.o.enemy.avatar}.png`;
    $("#vsE .nm").textContent = stress ? "Şövalye İğneoğlu" : b.enemy.name;
    $("#vsE .pw span").textContent = num(b.enemy.maxHp + b.enemy.shotDmg * D.combat.powerFactor);
    $("#ammoSlot b").textContent = "LV." + s.ammo.ap.level;
    $("#hudHands").innerHTML = "";
    $("#toasts").innerHTML = ""; toastQ.length = 0; toastBusy = false;
    hudCache = {};
  };
  let hudCache = {};
  function setW(node, key, pct) { const v = Math.round(pct * 1000) / 10; if (hudCache[key] === v) return; hudCache[key] = v; node.style.width = v + "%"; }
  UI.banner = function (text) {
    const b = $("#banner"); b.textContent = text; b.style.whiteSpace = "nowrap"; delete b.dataset.fs; b.style.fontSize = ""; fit($("#hud"));
    if (b._a) b._a.cancel();
    b._a = b.animate([{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "scale(1.05)", offset: 0.2 }, { opacity: 1, transform: "scale(1)", offset: 0.35 }, { opacity: 1, transform: "scale(1)", offset: 0.75 }, { opacity: 0, transform: "scale(1)" }], { duration: UI.holdBanner ? 1e7 : 900, easing: "ease", fill: "forwards" });
    if (UI.holdBanner) b._a.currentTime = 1e7 * 0.3;
  };
  /** Per-rendered-frame HUD sync (positions projected from the 3D world). */
  UI.hudFrame = function (b, world) {
    if (UI.screen !== "hud" || !b) return;
    const P = b.player, E = b.enemy;
    const hp = $("#hud");
    const aiming = b.phase === "aim" && !b.outcome;
    const showCtl = aiming && b.introDone;
    if (hudCache.ctl !== showCtl) { hudCache.ctl = showCtl; hp.classList.toggle("shooting", !showCtl); }
    const dodge = !!(b.dodging && b.dodging() && P.alive);
    if (hudCache.dodge !== dodge) { hudCache.dodge = dodge; hp.classList.toggle("dodge", dodge); }
    setW($("#hpP .f"), "p", P.hp / P.maxHp); setW($("#hpP .ghost"), "pg", P.hp / P.maxHp);
    setW($("#hpE .f"), "e", E.hp / E.maxHp); setW($("#hpE .ghost"), "eg", E.hp / E.maxHp);
    const pp = Math.ceil((P.hp / P.maxHp) * 100) + "%", ep = Math.ceil((E.hp / E.maxHp) * 100) + "%";
    if (hudCache.pp !== pp) { hudCache.pp = pp; $("#hpP span").textContent = pp; }
    if (hudCache.ep !== ep) { hudCache.ep = ep; $("#hpE span").textContent = ep; }
    const yaw = Math.round(P.yaw), pitch = Math.round(P.pitch);
    if (hudCache.yaw !== yaw) { hudCache.yaw = yaw; $("#yawRuler .tag span").textContent = yaw + "°"; }
    if (hudCache.yawX !== P.yaw) { hudCache.yawX = P.yaw; $("#yawRuler .tag").style.left = yawX(P.yaw) + "px"; }
    if (hudCache.pitch !== pitch) { hudCache.pitch = pitch; $("#pitchRuler .tag span").textContent = pitch + "°"; }
    if (hudCache.pitchY !== P.pitch) { hudCache.pitchY = P.pitch; $("#pitchRuler .tag").style.top = pitchY(P.pitch) + "px"; }
    // previous-shot (cyan) and tutorial reference (green) markers on both rulers
    const prev = b.prevAim, ref = b.refSol && b.tutorial === "aim" ? b.refSol : null;
    const pk = prev ? prev.pitch.toFixed(1) + "," + prev.yaw.toFixed(1) : "", rk = ref ? ref.pitch.toFixed(1) + "," + ref.yaw.toFixed(1) : "";
    if (hudCache.prevK !== pk) {
      hudCache.prevK = pk;
      for (const q of ["#pitchRuler .prev", "#yawRuler .prev"]) $(q).classList.toggle("hidden", !prev);
      if (prev) { $("#pitchRuler .prev").style.top = pitchY(prev.pitch) + "px"; $("#yawRuler .prev").style.left = yawX(prev.yaw) + "px"; }
    }
    if (hudCache.refK !== rk) {
      hudCache.refK = rk;
      for (const q of ["#pitchRuler .ref", "#yawRuler .ref"]) $(q).classList.toggle("hidden", !ref);
      if (ref) { $("#pitchRuler .ref").style.top = pitchY(ref.pitch) + "px"; $("#yawRuler .ref").style.left = yawX(ref.yaw) + "px"; }
    }
    setW($("#fuel .tube i"), "fuel", 0); const fh = Math.round((P.fuel / P.maxFuel) * 100);
    if (hudCache.fh !== fh) { hudCache.fh = fh; $("#fuel .tube i").style.width = ""; $("#fuel .tube i").style.height = fh + "%"; $("#mvUp").classList.toggle("empty", P.fuel <= 0); $("#mvDown").classList.toggle("empty", P.fuel <= 0); }
    // enemy marker
    const mk = $("#marker");
    if (showCtl && E.alive) {
      const pr = world.project(new global.THREE.Vector3(E.pos.x, E.y + 3.4, E.pos.z));
      mk.classList.remove("hidden"); mk.style.left = pr.x / scale + "px"; mk.style.top = pr.y / scale + "px";
    } else mk.classList.add("hidden");
    // tutorial hands
    const hh = $("#hudHands");
    const want = showCtl && b.handVisible ? b.tutorial : null;
    if (hudCache.hand !== want) {
      hudCache.hand = want; hh.innerHTML = "";
      if (want === "aim") { hh.appendChild(el(`<div class="trail" style="left:169px;top:${uiH * 0.62 - 60}px"></div>`)); hand(hh, 180, uiH * 0.62 - 20, "dragup"); }
      if (want === "move") hand(hh, 345 - 30, uiH - 246 - 42 + 18, "left");
    }
    // 3D dashed trajectory ribbons (PlayerTrajectoryPreviewView: current / reference / previous)
    const A = world.aim, pv = showCtl ? b.aimPreview() : null;
    const sync = (name, pts) => {
      const r = A[name];
      if (!pts) { if (hudCache["r" + name]) { hudCache["r" + name] = null; r.hide(); } return; }
      if (hudCache["r" + name] !== pts) { hudCache["r" + name] = pts; r.set(pts); }
    };
    sync("current", pv && pv.current); sync("reference", pv && pv.reference); sync("previous", pv && pv.previous);
    const hl = !!(pv && pv.highlight);
    if (hudCache.hl !== hl) { hudCache.hl = hl; A.current.mat.uniforms.color.value.setHex(hl ? 0x5cf02a : 0x5cc6ff); $("#yawRuler").classList.toggle("onTarget", hl); $("#pitchRuler").classList.toggle("onTarget", hl); }
    const now = performance.now() / 1000;
    A.current.mat.uniforms.scroll.value = A.reference.mat.uniforms.scroll.value = (now * 1.6) % 1000;
  };
  // GameplayToastsConfig (V): queued badges, max 3 per action, 0.15 s apart, 0.12 s enter / 0.1 s exit. The reference badge drops in
  // under the HP band (new recording 85.0 s HULL HIT, 101.9 s CHAIN REACTION -> DESTROYER) and lifts away.
  const TOASTS = {
    track: ["ui/Toast_TracksHit2.png", "tracksHit"], hull: ["ui/Toast_HullHit2.png", "hullHit"], turret: ["ui/Toast_TurretHit2.png", "turretHit"],
    crit: ["ui/Toast_CriticalHit.png", "critHit"], armor: ["ui/Toast_ArmorPenetration2.png", "armorPen"], chain: ["ui/Toast_ChainReaction2.png", "chain"],
    destroyer: ["ui/Toast_Destroyer2.png", "destroyer"], barrel: ["ui/Toast_BarrelDamage2.png", "barrel"], miner: ["ui/Toast_Miner2.png", "miner"],
  };
  const toastQ = []; let toastBusy = false;
  UI.toast = function (kind) {
    if (!TOASTS[kind] || toastQ.length >= 6) return; // maxPendingToasts 6
    toastQ.push(kind); if (!toastBusy) nextToast();
  };
  function nextToast() {
    const kind = toastQ.shift(); if (!kind) { toastBusy = false; return; }
    toastBusy = true;
    const [img, key] = TOASTS[kind], cfg = D.toasts;
    const node = el(`<div class="toast"><img src="${img}"><span class="o2">${t(key)}</span></div>`);
    $("#toasts").appendChild(node); fit(node);
    SFX.play("toast");
    node.animate([{ transform: "translate(-50%,-34px) scale(1.25)", opacity: 0 }, { transform: "translate(-50%,4px) scale(0.96)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,0) scale(1)", opacity: 1 }], { duration: cfg.enter * 1000 * 2.2, easing: "cubic-bezier(.2,.9,.3,1.2)", fill: "both" });
    setTimeout(() => {
      node.animate([{ transform: "translate(-50%,0)", opacity: 1 }, { transform: "translate(-50%,-14px)", opacity: 0 }], { duration: cfg.exit * 1000 * 2, easing: "ease-in", fill: "forwards" });
      setTimeout(() => { node.remove(); setTimeout(nextToast, cfg.gap * 1000); }, cfg.exit * 1000 * 2);
    }, (cfg.enter * 2.2 + cfg.hold) * 1000);
  }
  UI.hitFx = function (b, world, ev) {
    const d = ev.data;
    const pr = world.project(d.point);
    // damage figure: plain white number popping on the hit tank (reference 35 / 32)
    const node = el(`<div class="dmg o2 ${d.crit ? "crit" : ""}">${d.dmg}</div>`);
    node.style.left = pr.x / scale + "px"; node.style.top = pr.y / scale - 30 + "px";
    $("#hud").appendChild(node); setTimeout(() => node.remove(), 1100);
    if (d.zone !== "blast") { UI.toast(d.zone); if (d.crit) UI.toast("crit"); }
    SFX.play("metal", { volume: 0.45 });
    $("#hud").animate([{ transform: "translate(0,0)" }, { transform: "translate(-3px,2px)" }, { transform: "translate(3px,-2px)" }, { transform: "translate(0,0)" }], { duration: 180 });
  };
  UI.hudHidden = (v) => { const h = $("#hud"); h.style.transition = "opacity 200ms"; h.style.opacity = v ? 0 : 1; };

  // ------------------------------------------------------------------ overlay helpers
  function overlay(html, cls) {
    const o = el(`<div class="ov ${cls || ""}">${html}</div>`);
    $("#ovs").appendChild(o); fit(o);
    return o;
  }
  function closeOv(o, ms) {
    if (!o || !o.parentNode) return Promise.resolve();
    o.style.transition = `opacity ${ms || 200}ms`; o.style.opacity = 0;
    return wait(ms || 200).then(() => o.remove());
  }
  UI.clearOverlays = () => { $("#ovs").innerHTML = ""; };
  UI.overlayCount = () => $("#ovs").children.length;

  function coinFly(fromEl, count, kind) {
    const target = kind === "gems" ? $("#pGems .pic") : kind === "ammo" ? $('#nav [data-tab="ammo"] img') : $("#pCoins .pic");
    const sr = stage.getBoundingClientRect(), fr = fromEl.getBoundingClientRect();
    const icon = kind === "gems" ? "ui/IconCurrencyGems.png" : kind === "ammo" ? "cards/Shell_Single.png" : "ui/IconCurrencyCoins.png";
    let i = 0;
    return global.SonarUI.flyReward(stage, {
      fromX: fr.left - sr.left + fr.width / 2, fromY: fr.top - sr.top + fr.height / 2, targetEl: target, count, durationMs: 500, staggerMs: 35,
      renderItem: (node) => { node.innerHTML = `<img src="${icon}" style="width:${26 * scale}px;height:${26 * scale}px;display:block;transform:translate(-50%,-50%)">`; },
      onEachArrive: () => { SFX.cue("coin", i++); const p = target.closest(".pill") || target; p.animate([{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 120 }); },
    });
  }

  // ------------------------------------------------------------------ simulated rewarded ad
  UI.simAd = function (instant) {
    if (instant) return Promise.resolve(true);
    return new Promise((res) => {
      const o = overlay(`<div class="adsim"><div class="cd o">2</div><div class="box o"><img src="ui/IconAds.png" style="width:70px"><div>${t("simAd")}</div><div style="font-size:10px;opacity:0.8">No SDK — prototype placeholder</div></div></div>`);
      o.style.zIndex = 90;
      let n = 2; const cd = $(".cd", o);
      const iv = setInterval(() => { n--; if (n > 0) cd.textContent = n; else { clearInterval(iv); cd.innerHTML = "✕"; press(cd, () => { closeOv(o, 150); res(true); }); } }, 1000);
    });
  };

  // ------------------------------------------------------------------ RESULTS
  UI.showResults = function (p, opts) {
    opts = opts || {};
    UI.screen = "results";
    $("#hud").classList.add("off");
    const won = p.won, L0 = p.levelBefore;
    const base = (L0 - 1) * D.xpPerLevel;
    const x0 = Math.max(0, p.xpBefore - base), x1 = Math.min(D.xpPerLevel, p.xpAfter - base);
    UI.hold.coins = opts.preview || opts.resumed ? 0 : p.coins * (p.x2 ? 2 : 1); UI.updatePills(); UI.pillsVisible(true);
    UI.navVisible(false); $("#home").classList.add("off");
    const o = overlay(`<div class="dim"></div>
      <div class="center o2 ${opts.instant ? "" : "punch"}" style="top:${uiH * 0.2}px;left:12px;right:12px;font-size:46px;color:${won ? "#fff" : "#ff4848"}">${t(won ? "victory" : "defeat")}</div>
      <div class="center" style="top:${uiH * 0.2 + 70}px"><div class="glow"></div><div class="lvbadge"><img src="ui/PlayerLevelFrameBig.png"><b class="o2">${L0}</b></div></div>
      <div class="center o" style="top:${uiH * 0.2 + 152}px;font-size:18px;color:#ffd21a">+${p.xpGain} XP</div>
      <div class="center" style="top:${uiH * 0.2 + 180}px"><div class="xpwide"><i style="width:${(x0 / D.xpPerLevel) * 100}%"></i><span class="o">${x0}/${D.xpPerLevel}</span></div></div>
      <div class="center o" style="top:${uiH * 0.2 + 232}px;font-size:17px">${t("rewards")}</div>
      <div class="center" style="top:${uiH * 0.2 + 276}px"><div class="rtile popin" id="rCoins"><img src="ui/IconCurrencyCoins.png"><span class="o">${num(big(p.coins * (p.x2 ? 2 : 1)))}</span></div></div>
      <div class="btnrow" style="bottom:${uiH * 0.14}px"><div class="btn blue o later" id="rCont">${t("cont")}</div><div class="btn yellow o" id="rX2">${t("claimx2")}<i class="adbadge"></i></div></div>`, "res");
    if (p.x2) $("#rX2", o).classList.add("hidden");
    SFX.play(won ? "victory" : "defeat");
    if (won && !opts.instant) setTimeout(() => SFX.play("jingle"), 900);
    const bar = $(".xpwide i", o), lab = $(".xpwide span", o);
    setTimeout(() => { bar.style.width = (x1 / D.xpPerLevel) * 100 + "%"; global.SonarUI.tickNumber(lab, x0, x1, { durationMs: 800, format: (v) => Math.round(v) + "/" + D.xpPerLevel }); }, opts.instant ? 0 : 350);
    setTimeout(() => $("#rCont", o).classList.add("on"), opts.instant ? 0 : D.continueDelay * 1000);
    let busy = false;
    const finish = async () => {
      if (busy) return; busy = true;
      const before = M.s.coins - UI.hold.coins;
      if (!opts.instant) { await coinFly($("#rCoins", o), 10); }
      UI.hold.coins = 0;
      if (!opts.instant) await UI.tickCoins(before, M.s.coins);
      UI.updatePills();
      M.finishResults();
      await closeOv(o, opts.instant ? 0 : 250);
      if (opts.preview) { global.App.enterHome(); return; }
      await global.App.afterResults(opts);
    };
    press($("#rCont", o), finish);
    press($("#rX2", o), async () => {
      if (busy) return;
      await UI.simAd(opts.instant);
      if (M.claimX2()) {
        UI.hold.coins = p.coins * 2;
        const sp = $("#rCoins span", o);
        global.SonarUI.tickNumber(sp, p.coins, p.coins * 2, { durationMs: 450, format: (v) => num(Math.round(v)) });
        $("#rCoins", o).classList.add("gl");
        SFX.cue("burst");
        $("#rX2", o).classList.add("hidden");
        await wait(opts.instant ? 0 : 500);
      }
      finish();
    });
    UI._results = { o, finish, x2: () => $("#rX2", o).click() };
    return o;
  };

  // ------------------------------------------------------------------ LEVEL UP
  function fireworks(o) {
    const cols = ["#ffd21a", "#ff5a5a", "#5ce52d", "#46c8ff", "#ff8af0"];
    for (let k = 0; k < 4; k++) setTimeout(() => {
      if (!o.parentNode) return;
      const cx = 60 + Math.random() * 240, cy = 120 + Math.random() * 220;
      SFX.play("firework", { volume: 0.35 });
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, r = 50 + Math.random() * 30;
        const d = el(`<i style="position:absolute;left:${cx}px;top:${cy}px;width:5px;height:5px;border-radius:3px;background:${cols[(k + i) % 5]}"></i>`);
        o.appendChild(d);
        d.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 20}px)`, opacity: 0 }], { duration: 900, easing: "cubic-bezier(.2,.8,.4,1)" }).onfinish = () => d.remove();
      }
    }, 200 + k * 450);
  }
  UI.showLevelUp = function (item, opts) {
    opts = opts || {};
    UI.screen = "levelup";
    const r = D.levelRewards[item.level] || [400, 0];
    const o = overlay(`<div class="dim" style="background:linear-gradient(#10184a,#1d1060)"></div>
      <div class="center" style="top:${uiH * 0.24}px"><div class="glow" style="width:320px;height:320px"></div><div class="lvbadge big ${opts.instant ? "" : "rise"}"><img src="ui/PlayerLevelFrameBig.png"><b class="o2">${item.level}</b></div></div>
      <div class="center o2 ${opts.instant ? "" : "punch"}" style="top:${uiH * 0.24 + 132}px;left:12px;right:12px;font-size:32px">${t("levelup")}</div>
      <div class="center o" style="top:${uiH * 0.24 + 190}px;font-size:16px">${t("rewards")}</div>
      <div class="center" style="top:${uiH * 0.24 + 232}px"><div class="rtile popin" id="lvC"><img src="ui/IconCurrencyCoins.png"><span class="o">${num(big(r[0]))}</span></div>${r[1] ? `<div class="rtile popin" id="lvG" style="animation-delay:120ms"><img src="ui/IconCurrencyGems.png"><span class="o">${r[1]}</span></div>` : ""}</div>
      <div class="btnrow" style="bottom:${uiH * 0.14}px"><div class="btn yellow o" id="lvX2">${t("claimx2")}<i class="adbadge"></i></div><div class="btn blue o" id="lvClaim">${t("claim")}</div></div>`, "lvl");
    if (!opts.instant) { SFX.play("levelup"); fireworks(o); }
    let busy = false;
    const claim = async (x2) => {
      if (busy) return; busy = true;
      if (x2) await UI.simAd(opts.instant);
      const before = M.s.coins;
      const res = opts.preview ? { ok: false, coins: 0, gems: 0 } : M.claimLevel(item.level, x2);
      if (!opts.instant && res.ok) {
        UI.hold.coins = res.coins; UI.hold.gems = res.gems; UI.pillsVisible(true);
        await coinFly($("#lvC", o), 10);
        if (res.gems) { await coinFly($("#lvG", o), 6, "gems"); }
        UI.hold.coins = 0; UI.hold.gems = 0;
        await UI.tickCoins(before, M.s.coins);
      }
      UI.updatePills();
      await closeOv(o, opts.instant ? 0 : 250);
      if (opts.preview) return;
      M.popQueue();
      await global.App.runQueue(opts);
    };
    press($("#lvX2", o), () => claim(true)); press($("#lvClaim", o), () => claim(false));
    UI._levelup = { claim };
    return o;
  };

  // ------------------------------------------------------------------ CHEST REVEAL (checker wipe, drop, squash, shake, burst, card rise)
  UI.showChest = function (item, opts) {
    opts = opts || {};
    UI.screen = "chest";
    const cards = D.chestCards[item.chest] || 5;
    const ap = M.s.ammo.ap;
    const o = overlay(`<div class="checker ${opts.instant ? "" : "wipe"}"></div>
      <div class="center o2" style="top:${uiH * 0.13}px;font-size:26px">${t("daily")}</div>
      <div class="center o" style="top:${uiH * 0.13 + 36}px;font-size:13px;color:#ffd21a">${item.chest === "silver" ? "SILVER" : "BRONZE"} ×${cards}</div>
      <div id="chestStage"><img id="chestRays" src="ui/ChestRaysWide.png"><img id="chestImg" src="ui/row_01_${item.chest}_160.png"></div>
      <div class="center hidden" id="chestCard" style="top:${uiH * 0.3}px"><div class="card" style="margin:0 auto;width:96px;height:120px"><img src="cards/Shell_Single.png" style="height:92px"><span class="lvl o">LV.${ap.level}</span><div class="cbar"><i></i><span class="o"></span></div></div><div class="o2" style="font-size:30px;margin-top:6px;color:#5ce52d">+${cards}</div></div>
      <div class="center o later" id="chestTap" style="bottom:${uiH * 0.1}px;top:auto;font-size:14px">${t("tapcont")}</div>`, "chest");
    const img = $("#chestImg", o), rays = $("#chestRays", o), stg = $("#chestStage", o);
    let opened = false, done = false;
    const open = () => {
      if (opened) return; opened = true;
      const res = opts.preview ? { ok: false } : M.openChest(item);
      img.classList.remove("chest-shake"); img.classList.add("chest-open");
      rays.style.opacity = 1; rays.classList.add("spin");
      SFX.cue("burst"); SFX.play("purchase", { volume: 0.5 }); haptic(30);
      const card = $("#chestCard", o); card.classList.remove("hidden"); if (!opts.instant) card.classList.add("rise");
      const a = M.s.ammo.ap, need = D.apCards;
      $(".cbar i", card).style.width = Math.min(100, (a.cards / need) * 100) + "%";
      $(".cbar", card).classList.toggle("full", a.cards >= need);
      $(".cbar span", card).textContent = a.cards + "/" + need;
      setTimeout(() => $("#chestTap", o).classList.add("on"), opts.instant ? 0 : 600);
      return res;
    };
    const finish = async () => {
      if (done) return; done = true;
      if (!opts.instant) { UI.navVisible(true); await coinFly($("#chestCard .card", o), 5, "ammo"); }
      await closeOv(o, opts.instant ? 0 : 300);
      if (opts.preview) return;
      M.popQueue();
      await global.App.runQueue(opts);
    };
    o.addEventListener("click", () => { if (!opened) open(); else if ($("#chestTap", o).classList.contains("on")) finish(); });
    if (opts.instant) { open(); }
    else {
      img.classList.add("chest-drop"); SFX.play("popup");
      setTimeout(() => { SFX.cue("thud"); haptic(20); stg.appendChild(el(`<i class="dustring"></i>`)); o.animate([{ transform: "translateY(0)" }, { transform: "translateY(4px)" }, { transform: "translateY(0)" }], { duration: 160 }); }, 520);
      setTimeout(() => { if (!opened) { img.classList.remove("chest-drop"); img.classList.add("chest-shake"); SFX.cue("rattle"); } }, 820);
      setTimeout(() => { if (!opened) open(); }, 1700);
    }
    UI._chest = { open, finish };
    return o;
  };

  // ------------------------------------------------------------------ AD-FREE OFFER (bottom sheet)
  UI.openAdFree = function (opts) {
    opts = opts || {};
    UI.screen = UI.screen === "tabs" ? "tabs" : "adfree";
    const o = overlay(`<div class="dim"></div>
      <div class="panel ${opts.instant ? "" : "sheet"}" style="top:auto;bottom:24px;left:10px;right:10px;padding-bottom:10px">
        <div class="ph o">${t("adfree")}</div><div class="xbtn" id="afX"><img src="ui/IconClose.png"></div>
        <div class="offer" id="afNo"><div class="ob"><img src="ui/IconNoAds.png"><h3 class="o">${t("noAdsForever")}</h3><p class="o">${t("noInterstitials")}</p></div><div class="op o" style="background:#4fd12a">${D.shop.noAds}</div></div>
        <div class="offer pass" id="afPass"><div class="ob"><img src="ui/IconAdFreePass.png"><h3 class="o">${t("passTitle")}</h3><p class="o">${t("days7")}</p><p class="o">+ 950 <img src="ui/IconCurrencyGems.png" style="position:static;width:10px;height:10px"></p></div><div class="op o" style="background:#4fd12a">${D.shop.adFreePass}</div></div>
        <div class="center o" id="afNT" style="position:relative;margin-top:6px;font-size:12px;cursor:pointer;opacity:0.85">${t("nothanks")}</div>
      </div>`, "adf");
    const panel = $(".panel", o);
    if (!opts.instant) { panel.animate([{ transform: "translateY(120%)" }, { transform: "translateY(0)" }], { duration: 400, easing: "cubic-bezier(.2,1.1,.4,1)" }); SFX.play("popup"); }
    const close = async () => {
      M.s.flags.adFreeShown = true; M.commit();
      if (!opts.instant) { panel.animate([{ transform: "translateY(0)" }, { transform: "translateY(120%)" }], { duration: 250, fill: "forwards" }); }
      await closeOv(o, opts.instant ? 0 : 250);
      if (opts.fromQueue) { M.popQueue(); await global.App.runQueue(opts); } else UI.refresh();
    };
    press($("#afX", o), close); press($("#afNT", o), close);
    press($("#afNo", o), () => confirmBuy(() => { M.buyNoAds(false); SFX.play("purchase"); close(); }));
    press($("#afPass", o), () => confirmBuy(() => { M.buyNoAds(true); M.s.gems += 950; M.commit(); SFX.play("purchase"); close(); }));
    UI._adfree = { close };
    return o;
  };
  function confirmBuy(fn) {
    const o = overlay(`<div class="dim"></div><div class="panel popin" style="top:${uiH * 0.36}px;padding:16px;text-align:center"><div class="o" style="font-size:13px;margin-bottom:14px">${t("simPurchase")}</div>
      <div style="display:flex;gap:10px;justify-content:center"><div class="btn red o" id="cbN" style="height:38px;width:110px">✕</div><div class="btn green o" id="cbY" style="height:38px;width:110px">OK</div></div></div>`);
    o.style.zIndex = 80;
    press($("#cbN", o), () => closeOv(o, 120));
    press($("#cbY", o), () => { closeOv(o, 120); fn(); });
  }

  // ------------------------------------------------------------------ DAILY WINS popup
  UI.openDaily = function () {
    const s = M.s;
    const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    let h = "";
    for (let i = 0; i < 5; i++) {
      const k = D.dailyTrack[i], won = i < s.daily.ticked, cur = i === s.daily.ticked;
      h += `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px">
        <div style="position:relative;width:54px;height:54px;border-radius:12px;background:${won ? "#2f8cff" : cur ? "#3d2fb0" : "#2a2470"};border:2.5px solid ${cur ? "#9fe0ff" : "#000"};display:flex;align-items:center;justify-content:center">
          <img src="ui/row_01_${k}_160.png" style="width:48px;height:48px;${won || cur ? "" : "filter:brightness(0.55)"}">${won ? `<img src="ui/IconCheck.png" style="position:absolute;right:-6px;bottom:-6px;width:20px">` : ""}</div>
        <span class="o" style="font-size:8px">${won ? t("open") : "+" + D.chestCards[k]}</span></div>`;
    }
    const o = overlay(`<div class="dim"></div><div class="panel popin" style="top:${uiH * 0.3}px;padding-bottom:12px">
      <div class="ph o">${t("daily")}</div><div class="xbtn" id="dwX"><img src="ui/IconClose.png"></div>
      <div style="display:flex;padding:14px 6px 6px">${h}</div>
      <div style="margin:4px 14px;height:10px;background:#1c1450;border:2px solid #000;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:${(s.daily.ticked / 5) * 100}%;background:#ffd21a"></i></div>
      <div class="center o" style="position:relative;font-size:10px;margin-top:6px">${t("winToOpen")} · ${t("resetsIn")} <span id="dwT"></span></div></div>`);
    SFX.play("popup");
    const tick = () => { const ms = mid - Date.now(); const hh = Math.floor(ms / 36e5), mm = Math.floor((ms % 36e5) / 6e4), ss = Math.floor((ms % 6e4) / 1000); const n = $("#dwT", o); if (n) n.textContent = `${hh}h ${String(mm).padStart(2, "0")}m ${String(ss).padStart(2, "0")}s`; };
    tick(); const iv = setInterval(tick, 1000);
    press($("#dwX", o), () => { clearInterval(iv); closeOv(o, 83); });
    return o;
  };

  // ------------------------------------------------------------------ PAUSE (authored; settings chrome)
  UI.openPause = function (onResume, onQuit) {
    const o = overlay(`<div class="dim"></div><div class="panel popin" style="top:${uiH * 0.28}px;padding:0 0 14px">
      <div class="ph o">${t("paused")}</div><div class="xbtn" id="pzX"><img src="ui/IconClose.png"></div>
      <div style="padding:8px 16px">${toggles()}</div>
      <div style="display:flex;flex-direction:column;gap:10px;align-items:center;margin-top:8px"><div class="btn blue o" id="pzR" style="width:180px;height:42px">${t("resume")}</div><div class="btn red o" id="pzQ" style="width:180px;height:42px">${t("quit")}</div></div></div>`, "pause");
    wireToggles(o);
    const res = () => { const p = $(".panel", o); p.style.transition = "transform 83ms, opacity 83ms"; p.style.transform = "scale(0.9)"; closeOv(o, 83).then(onResume); };
    press($("#pzX", o), res); press($("#pzR", o), res);
    press($("#pzQ", o), () => closeOv(o, 150).then(onQuit));
    return o;
  };
  function toggles() {
    const row = (k, icon, on) => `<div class="srow"><div class="lab o"><img src="ui/${icon}">${t(k)}</div><div class="toggle ${on ? "on" : ""}" data-k="${k}"></div></div>`;
    return row("music", "IconMusic.png", SFX.music) + row("sound", "IconSound.png", SFX.sound) + row("haptics", "IconVibration.png", M.s.flags.haptics !== false);
  }
  function wireToggles(o) {
    $$(".toggle", o).forEach((tg) => press(tg, () => {
      const on = !tg.classList.contains("on"); tg.classList.toggle("on", on);
      if (tg.dataset.k === "music") SFX.setMusic(on);
      if (tg.dataset.k === "sound") SFX.setSound(on);
      if (tg.dataset.k === "haptics") { M.s.flags.haptics = on; M.commit(); if (on) haptic(20); }
    }));
  }

  // ------------------------------------------------------------------ SETTINGS (full screen, ref capture) + Full Power sandbox
  UI.openSettings = function (opts) {
    opts = opts || {};
    const s = M.s, sb = M.mode === "sandbox";
    const o = overlay(`<div class="fs ${opts.instant ? "" : "popin"}"><div class="ttl o2">${t("settings")}</div>
      <div class="sgroup">${toggles()}
        <div class="o" style="font-size:11px;margin:12px 0 2px;text-align:center">${t("language")}</div>
        <div class="btn blue o langbtn" id="stLang"><img class="ic" src="ui/IconLanguage.png">${t("langName")}</div>
        <div class="o" style="font-size:11px;margin:12px 0 2px;text-align:center">${t("fullpower")} / TAM GÜÇ</div>
        <div class="btn ${sb ? "red" : "green"} o langbtn" id="stSb"><img class="ic" src="ui/IconPower.png">${sb ? t("campaign") : t("fullpower")}</div>
        ${sb ? `<div class="o" style="font-size:9px;text-align:center;margin-top:4px;opacity:0.85">${t("sandboxOn")}</div>` : ""}
        <div class="o" style="font-size:11px;margin:12px 0 2px;text-align:center">${t("support")}</div>
        <div class="btn blue o langbtn" id="stSup">${t("support")}</div>
        <div class="btn dark o langbtn" id="stSign" style="font-size:9px">${t("signin")}</div>
        <div class="o" id="stPriv" style="font-size:10px;text-align:center;margin-top:12px;text-decoration:underline;cursor:pointer">${t("privacy")}</div>
      </div>
      <div class="o" style="position:absolute;bottom:80px;left:0;right:0;text-align:center;font-size:9px;opacity:0.8">VER. ${D.version}<br>ID ${s.id}</div>
      <div class="btn red backbtn" id="stBack" style="position:absolute;left:14px;bottom:18px"><img src="ui/IconBackArrow.png"></div></div>`, "settings");
    UI.screen = UI.screen === "hud" ? "hud" : UI.screen;
    wireToggles(o);
    press($("#stLang", o), () => { s.flags.lang = lang() === "en" ? "tr" : "en"; M.commit(); closeOv(o, 0); UI.openSettings({ instant: true }); UI.refresh(); });
    press($("#stSb", o), () => { closeOv(o, 0); global.App.setSandbox(!sb); UI.openSettings({ instant: true }); });
    press($("#stSup", o), () => msg("support@ — offline prototype"));
    press($("#stSign", o), () => msg("Google Play Games — offline prototype"));
    press($("#stPriv", o), () => msg(t("privacy")));
    press($("#stBack", o), () => closeOv(o, 160));
    return o;
  };

  // ------------------------------------------------------------------ PROFILE
  UI.openProfile = function (opts) {
    opts = opts || {};
    const s = M.s, st = s.stats;
    const owned = Object.values(s.tanks).filter((x) => x.owned).length;
    const cell = (icon, k, v) => `<div class="pst o"><img src="ui/${icon}"><small>${t(k)}</small>${v}</div>`;
    let av = ""; for (let i = 0; i < 30; i++) av += `<img src="ui/avatars/Avatars_${i}.png" data-i="${i}" class="${i === s.avatar ? "sel" : ""}">`;
    const o = overlay(`<div class="fs ${opts.instant ? "" : "popin"}">
      <div style="position:absolute;left:0;right:0;top:44px;display:flex;flex-direction:column;align-items:center">
        <img src="ui/avatars/Avatars_${s.avatar}.png" id="pfAv" style="width:86px;height:86px;border-radius:14px;border:3px solid #000;background:#1f8bff">
        <div class="o2" style="font-size:22px;margin-top:6px">${stress ? "Çağrı Gümüşdağ İğdeli" : esc(s.name)}</div>
        <div class="o" style="font-size:8px;opacity:0.8">ID: ${s.id}</div></div>
      <div class="pstats">
        ${cell("PlayerLevelIcon.png", "level", M.level())}${cell("IconTank.png", "tanksUnl", owned + "/" + D.tanksTotal)}
        ${cell("IconPower.png", "totalPower", num(big(M.power())))}${cell("IconBattle.png", "battles", num(big(st.battles)))}
        ${cell("IconCheck.png", "wins", num(big(st.wins)))}${cell("IconArmor.png", "winrate", (st.battles ? Math.round((st.wins / st.battles) * 100) : 0) + "%")}
        ${cell("AimPointer.png", "accuracy", (st.shots ? Math.round((st.hits / st.shots) * 100) : 0) + "%")}${cell("TankRankFrame.png", "trophies", 0)}
      </div>
      <div class="o" style="position:absolute;left:14px;top:${205 + 4 * 40 + 10}px;font-size:11px">${t("avatar")}</div>
      <div class="avgrid" style="position:absolute;left:14px;right:14px;top:${205 + 4 * 40 + 28}px;bottom:76px;overflow-y:auto">${av}</div>
      <div class="btn red backbtn" id="pfBack" style="position:absolute;left:14px;bottom:18px"><img src="ui/IconBackArrow.png"></div></div>`, "profile");
    $$(".avgrid img", o).forEach((im) => press(im, () => { s.avatar = +im.dataset.i; M.commit(); $$(".avgrid img", o).forEach((x) => x.classList.toggle("sel", x === im)); $("#pfAv", o).src = im.src; }));
    press($("#pfBack", o), () => { closeOv(o, 160); UI.refresh(); });
    return o;
  };

  // ------------------------------------------------------------------ HANGAR
  let hIdx = 0, preview = null, listOpen = false;
  UI.preview = () => preview;
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const loadSlots = (tier) => (tier <= 2 ? 2 : tier <= 4 ? 3 : tier <= 8 ? 4 : 5); // 2 (BT-7/Panzer/Sherman) .. 4 (M41A1/T-72) .. 5 (Leopard 2 / Abrams X), recording
  function renderHangar(soft, dir) {
    const s = M.s, h = $("#hangar");
    const ids = D.tanks.map((x) => x.id);
    if (!soft) hIdx = Math.max(0, ids.indexOf(s.equipped));
    const def = D.tanks[hIdx], st = s.tanks[def.id];
    const owned = st && st.owned, ups = st ? st.ups : 0;
    const stats = def.locked ? { armor: def.lockedStats[0], dmg: def.lockedStats[1], fuel: def.lockedStats[2] } : D.tankStats(def, ups);
    const power = stats ? stats.armor + (stats.dmg + D.apDamage[s.ammo.ap.level]) * D.combat.powerFactor : 0;
    const stars = Math.floor(ups / D.upgradesPerStar), within = ups % D.upgradesPerStar;
    const gain = D.tankUpgradeGain(ups + 1);
    const cost = def.locked ? 0 : D.tankUpgradeCost(def, ups);
    const equipped = s.equipped === def.id;
    const tut = s.flags.hangarTut === "pending";
    let action;
    if (def.locked) action = `<div class="upg"><small class="o">${t("locked")}</small><div class="btn o lockbtn" id="hLock"><span class="lvshield o">${def.unlock}</span></div></div>`;
    else if (!owned) action = `<div class="upg"><small class="o">${t("buy")}</small><div class="btn green o" id="hBuy"><img class="ic" src="ui/IconCurrencyCoins.png">${num(def.price)}</div></div>`;
    else if (ups >= D.maxTankUpgrades) action = `<div class="upg"><small class="o">${t("maxed")}</small><div class="btn yellow o disabled">${t("maxed")}</div></div>`;
    else action = `<div class="upg"><small class="o">${t("upgrade")}</small><div class="btn yellow o ${s.coins >= cost ? "" : "disabled"}" id="hUp"><img class="ic" src="ui/IconCurrencyCoins.png">${num(cost)}</div></div>`;
    h.innerHTML = `
      <div class="title o2">${t("hangar")}</div>
      <div id="collBtn"><img src="ui/IconTank.png"></div>
      <div class="tname o2"><span class="tier"><img src="ui/IconArmor.png"><b class="o">${ROMAN[def.tier] || "I"}</b></span><span class="tn">${def.name}</span></div>
      ${def.locked ? "" : `<div id="hPower" class="o"><img src="ui/IconPower.png">${num(big(power))}</div>
      <div id="hStars">${[0, 1, 2, 3, 4].map((i) => `<span class="${i < stars ? "on" : ""}">★</span>`).join("")}</div>`}
      <div id="tankPrev"></div>
      <div class="arrowL" id="hL"></div><div class="arrowR" id="hR"></div>
      <div class="loadout"><div class="lh o">${t("loadout")}</div><div class="lr">${owned ? `<div class="ls"><img src="cards/Shell_Single.png"><b class="o">LV.${s.ammo.ap.level}</b></div>` : `<div class="ls lk"><img src="ui/IconLock_small.png"></div>`}${Array.from({ length: loadSlots(def.tier || 1) - 1 }, () => `<div class="ls lk"><img src="ui/IconLock_small.png"></div>`).join("")}</div></div>
      <div class="stats"><div class="in">
        <div class="sbar"><i class="b" style="width:${owned ? (within / D.upgradesPerStar) * 100 : 0}%"></i></div><span class="sstar">★</span>
        <div class="stat o" data-k="armor"><img src="ui/IconArmor.png"><span class="k">${t("armor")}</span><span class="v">${stats ? num(stats.armor) : "?"}</span><span class="p">${owned && ups < D.maxTankUpgrades ? "+" + gain.armor : ""}</span></div>
        <div class="stat o" data-k="damage"><img src="ui/IconDamage.png"><span class="k">${t("damage")}</span><span class="v">${stats ? stats.dmg : "?"}</span><span class="p"></span></div>
        <div class="stat o" data-k="fuel"><img src="ui/IconFuel.png"><span class="k">${t("fuel")}</span><span class="v">${stats ? stats.fuel : "?"}</span><span class="p">${owned && ups < D.maxTankUpgrades ? "+" + gain.fuel : ""}</span></div>
      </div></div>
      <div class="hbot"><div class="btn red backbtn" id="hBack"><img src="ui/IconBackArrow.png"></div>${action}
        <div class="sqbtn ${equipped ? "on" : ""}" id="hEq">${owned ? `<img src="ui/IconCheck.png" style="${equipped ? "" : "filter:grayscale(1) brightness(1.6)"}">` : `<img src="ui/IconLock_small.png">`}</div></div>
      <div id="tankList"><div class="ph o">${t("tanks")} ${Object.values(s.tanks).filter((x) => x.owned).length}/${D.tanksTotal}</div><div class="xbtn" id="tlX" style="right:6px;top:4px"><img src="ui/IconClose.png"></div><div class="tgrid">
        ${D.tanks.map((x, i) => { const o = s.tanks[x.id]; return `<div class="tcard ${x.locked ? "locked" : o && o.owned ? "owned" : ""} ${i === hIdx ? "sel" : ""}" data-i="${i}"><img class="art">${x.locked ? `<span class="lvshield sm o">${x.unlock}</span>` : ""}${s.equipped === x.id ? `<i class="ck"></i>` : ""}<span class="o">${x.name}${!x.locked && !(o && o.owned) ? " · " + num(x.price) : ""}</span></div>`; }).join("")}
      </div></div>`;
    // 3D turntable for every roster tank (owned: full colour, for sale: dark, locked: hatched navy) — carousel slides on arrows
    if (!preview) { const cv = document.createElement("canvas"); preview = { cv, r: null }; try { preview.r = global.WorldUtil.makePreview(cv); } catch (e) { preview.r = null; } }
    $("#tankPrev", h).appendChild(preview.cv);
    preview.show = true;
    const pmode = def.locked ? "locked" : !owned;
    if (preview.r) { if (dir) preview.r.swap(def.voxel, pmode, dir); else preview.r.setKind(def.voxel, pmode); requestAnimationFrame(() => preview.r && preview.r.resize()); }
    if (dir) { for (const q of [".tname", ".stats .in", ".loadout", ".hbot .upg"]) { const n = $(q, h); if (n) n.animate([{ opacity: 0.2, transform: `translateX(${dir * 14}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.9,.3,1)" }); } }
    const step = (d) => { hIdx = (hIdx + d + ids.length) % ids.length; SFX.play("select", { volume: 0.35 }); renderHangar(true, d); };
    press($("#hL", h), () => step(-1), { silent: true });
    press($("#hR", h), () => step(1), { silent: true });
    press($("#hBack", h), () => UI.goTab("home"));
    const fillThumbs = () => { if (!preview.r || !preview.r.thumb) return; const cards = $$(".tcard", h); let i = 0; const go = () => { const t0 = performance.now(); while (i < cards.length && performance.now() - t0 < 12) { const x = D.tanks[+cards[i].dataset.i], o = s.tanks[x.id]; $("img.art", cards[i]).src = preview.r.thumb(x.voxel, x.locked ? "locked" : !(o && o.owned)); i++; } if (i < cards.length) requestAnimationFrame(go); }; go(); };
    press($("#collBtn", h), () => { listOpen = true; SFX.play("equip"); const tl = $("#tankList", h); tl.classList.add("open"); fillThumbs(); const sel = $(".tcard.sel", tl); if (sel) sel.scrollIntoView({ block: "center" }); });
    press($("#tlX", h), () => { listOpen = false; $("#tankList", h).classList.remove("open"); });
    if (listOpen) { $("#tankList", h).classList.add("open"); fillThumbs(); }
    $$(".tcard", h).forEach((c) => press(c, () => { const ni = +c.dataset.i, d = ni === hIdx ? 0 : ni > hIdx ? 1 : -1; hIdx = ni; listOpen = false; renderHangar(true, d || undefined); }, { silent: true }));
    const lk = $("#hLock", h);
    if (lk) press(lk, () => { SFX.play("invalid"); msg(t("unlocksAtLv").replace("{n}", def.unlock)); lk.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 200 }); }, { silent: true });
    const up = $("#hUp", h);
    if (up) press(up, () => {
      const before = D.tankStats(def, ups), coins0 = s.coins, bar0 = (within / D.upgradesPerStar) * 100;
      if (!M.upgradeTank(def.id)) { SFX.play("invalid"); msg(t("notEnough") + " " + t("coinsW")); up.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 200 }); return; }
      SFX.play(M.s.tanks[def.id].ups % D.upgradesPerStar === 0 ? "tankLevel" : "upgrade"); haptic(25);
      renderHangar(true);
      if (preview && preview.r) preview.r.scan();
      // stat values tick up with a green "+N" lift, the segment bar fills, the coin pill counts down (reference upgrade feel)
      const after = D.tankStats(def, M.s.tanks[def.id].ups);
      $$("#hangar .stat").forEach((n) => {
        const k = n.dataset.k; if (k === "damage") return;
        n.classList.add("flash");
        const v = $(".v", n), from = before[k], to = after[k];
        global.SonarUI.tickNumber(v, from, to, { durationMs: 450, format: (x) => num(Math.round(x)) });
        const fx = el(`<div class="plusfx o">+${to - from}</div>`); fx.style.right = "56px"; fx.style.top = "2px"; n.appendChild(fx); setTimeout(() => fx.remove(), 850);
      });
      const sb = $("#hangar .sbar .b");
      if (sb && parseFloat(sb.style.width) > 0) { const w1 = sb.style.width; sb.style.transition = "none"; sb.style.width = bar0 + "%"; void sb.offsetWidth; sb.style.transition = ""; sb.style.width = w1; }
      else { const st2 = $("#hangar .sstar"), hs = $("#hStars"); if (st2) st2.animate([{ transform: "scale(2) rotate(-30deg)" }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.2,1.6,.4,1)" }); if (hs) hs.animate([{ transform: "scale(1.3)" }, { transform: "none" }], { duration: 400 }); }
      UI.tickCoins(coins0, M.s.coins);
      $("#hPower").animate([{ transform: "translateX(-50%) scale(1.25)" }, { transform: "translateX(-50%) scale(1)" }], { duration: 300 });
    }, { silent: true });
    const buy = $("#hBuy", h);
    if (buy) press(buy, () => {
      if (!M.buyTank(def.id)) { SFX.cue("locked"); msg(t("notEnough") + " " + t("coinsW")); return; }
      SFX.play("purchase"); M.equip(def.id); renderHangar(true); if (preview && preview.r) preview.r.scan();
    }, { silent: true });
    press($("#hEq", h), () => { if (owned && !equipped) { M.equip(def.id); SFX.play("equip"); renderHangar(true); const q = $("#hEq", h); q.classList.add("punch"); } else if (!owned) SFX.play("invalid"); }, { silent: true });
    if (tut && owned && up) hand(h, 180 - 10, uiH - 120);
    fit(h);
  }
  UI.renderPreview = function (dt) { if (UI.screen === "tabs" && UI.tab === "hangar" && preview && preview.r && preview.show) preview.r.render(dt); };

  // ------------------------------------------------------------------ AMMO
  let ammoFilter = "all";
  function renderAmmo() {
    const s = M.s, a = $("#ammo"), ap = s.ammo.ap;
    M.tickAmmo();
    const list = D.ammo.filter((x) => ammoFilter === "all" || (ammoFilter === "found" ? !x.locked : !x.locked && M.canUpgradeAmmo()));
    a.innerHTML = `<div class="title o2">${t("ammo")}</div>
      <div class="collbar o"><span>${t("collection")}</span><b>1/${D.ammo.length}</b></div>
      <div class="agrid">${list.map((x) => {
        if (x.locked) return `<div class="card locked"><img src="${x.card}"><div class="nf o">${t("notfound")}</div></div>`;
        const n = M.apNext(); const need = n ? n.cards : 0;
        return `<div class="card" id="apCard" style="cursor:pointer"><img src="${x.card}"><span class="lvl o">LV.${ap.level}</span>
          <div class="cbar ${n && ap.cards >= need ? "full" : ""}"><i style="width:${n ? Math.min(100, (ap.cards / need) * 100) : 100}%"></i><span class="o">${ap.upgrading ? "⏱" : n ? ap.cards + "/" + need : t("maxed")}</span></div>
          ${M.canUpgradeAmmo() ? `<i class="badge o" style="right:-4px;top:-4px">!</i>` : ""}</div>`;
      }).join("")}</div>
      <div class="chips">${["all", "found", "upgradable"].map((k) => `<div class="chip o ${ammoFilter === k ? "on" : ""}" data-k="${k}">${t(k)}</div>`).join("")}</div>`;
    $$(".chip", a).forEach((c) => press(c, () => { ammoFilter = c.dataset.k; renderAmmo(); }));
    const card = $("#apCard", a);
    if (card) press(card, () => UI.openAmmoPopup());
    if (s.flags.ammoTut === "pending" && card && M.canUpgradeAmmo()) { const r = { x: 14 + 10 + 37, y: 108 + 12 + 46 }; hand(a, r.x, r.y); }
    fit(a);
  }
  UI.openAmmoPopup = function (opts) {
    opts = opts || {};
    const s = M.s;
    const o = overlay(`<div class="dim"></div><div class="panel ${opts.instant ? "" : "popin"}" id="apPop" style="top:${uiH * 0.14}px;padding-bottom:14px"></div>`, "ammo");
    SFX.play("popup");
    let iv = null;
    const draw = () => {
      const ap = s.ammo.ap; M.tickAmmo();
      const n = M.apNext(), def = D.ammo[0];
      const up = ap.upgrading;
      const left = up ? Math.max(0, (up.endsAt - Date.now()) / 1000) : 0;
      const can = M.canUpgradeAmmo();
      $("#apPop", o).innerHTML = `<div class="ph o">${def.name}</div><div class="xbtn" id="apX"><img src="ui/IconClose.png"></div>
        <div style="display:flex;gap:12px;padding:12px">
          <div class="card" style="width:96px;height:120px;flex:none"><img src="${def.card}" style="height:92px"><span class="lvl o">LV.${ap.level}</span><div class="cbar ${n && ap.cards >= n.cards ? "full" : ""}"><i style="width:${n ? Math.min(100, (ap.cards / n.cards) * 100) : 100}%"></i><span class="o">${n ? ap.cards + "/" + n.cards : t("maxed")}</span></div></div>
          <div style="flex:1;min-width:0"><div class="o" style="font-size:11px;color:#9fe0ff">${t("info")}</div><div class="o" style="font-size:10px;line-height:1.3;margin-top:3px">${def.info}</div>
            <div class="stat o" style="margin-top:10px"><img src="ui/IconDamage.png"><span class="k">${t("damage")}</span><span class="v">${D.apDamage[ap.level]}</span><span class="p">${n ? "+" + n.dmg : ""}</span></div>
            <div class="o" style="font-size:12px;margin-top:6px">Lv.${ap.level}${n ? " → Lv." + n.to : ""}</div></div></div>
        ${up ? `<div style="margin:2px 16px 8px"><div class="o" style="font-size:11px;margin-bottom:3px">${t("upgrading")} ${Math.ceil(left)}s</div><div style="height:14px;background:#1c1450;border:2px solid #000;border-radius:7px;overflow:hidden"><i style="display:block;height:100%;background:#46c8ff;width:${(1 - left / up.total) * 100}%"></i></div></div>
              <div style="text-align:center"><div class="btn green o" id="apFin" style="width:190px;height:42px">${t("finish")} <img class="ic" src="ui/IconCurrencyGems.png">${D.skipGems(left)}</div></div>`
          : n ? `<div class="o" style="text-align:center;font-size:10px;margin-bottom:6px"><img src="ui/IconTimerHand.png" style="width:9px;vertical-align:-2px"> ${t("uptime")} ${n.time}s · ${t("cardsW")} ${Math.min(ap.cards, n.cards) + Math.max(0, Math.min(s.wild, n.cards - ap.cards))}/${n.cards}</div>
              <div style="text-align:center"><div class="btn yellow o ${can ? "" : "disabled"}" id="apUp" style="width:190px;height:44px">${t("upgrade")} <img class="ic" src="ui/IconCurrencyCoins.png">${num(n.coins)}</div></div>`
            : `<div class="center o" style="position:relative">${t("maxed")}</div>`}`;
      press($("#apX", o), () => { clearInterval(iv); closeOv(o, 120); renderAmmo(); UI.refresh(); });
      const ub = $("#apUp", o);
      if (ub) press(ub, () => {
        if (!M.upgradeAmmo()) { SFX.cue("locked"); const nn = M.apNext(); msg(t("notEnough") + " " + (s.coins < nn.coins ? t("coinsW") : t("cardsW"))); ub.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 200 }); return; }
        SFX.play("ammoUpgrade"); haptic(25); draw();
      }, { silent: true });
      const fb = $("#apFin", o);
      if (fb) press(fb, () => { if (!M.finishNow()) { SFX.cue("locked"); msg(t("notEnough") + " " + t("gemsW")); return; } SFX.play("upgrade"); draw(); $(".card", o).classList.add("punch"); }, { silent: true });
      fit(o);
      return up;
    };
    draw();
    let wasUp = !!s.ammo.ap.upgrading;
    iv = setInterval(() => { if (!o.parentNode) { clearInterval(iv); return; } const lv = s.ammo.ap.level; const up = draw(); if (wasUp && !up) { SFX.play("upgrade"); $(".card", o).classList.add("punch"); msg("LV." + lv); } wasUp = !!up; }, 250);
    UI._ammo = { o };
    return o;
  };

  // ------------------------------------------------------------------ SHOP (Currency / Offers)
  let shopTab = "currency";
  function renderShop() {
    const s = M.s, sh = $("#shop"); M.refreshDay();
    const aw = Array.from({ length: 8 }, (_, i) => `<i style="left:${i * 46 - 4}px;background:${i % 2 ? "#fff" : "#e6e6f0"}"></i>`).join("");
    const gems = D.shop.gems.map((g, i) => `<div class="stile yl" data-g="${i}"><div class="amt o">${num(g[0])}</div><img class="ico" src="ui/GemPack01SmallPile.png">${g[2] ? `<img class="deal" src="ui/ShopDealBadge.png">` : ""}<div class="price o" style="background:#4fd12a">${g[1]}</div></div>`).join("");
    const wild = D.shop.wild.map((w, i) => `<div class="stile pp" data-w="${i}"><div class="amt o">x${num(w[0])}</div><img class="ico" src="ui/WildCardPack01.png">${w[3] ? `<img class="deal" src="ui/ShopDealBadge.png">` : ""}${w[2] ? `<span class="cnt o">${s.free.wild}/${D.shop.freePerDay}</span>` : ""}<div class="price o ${w[2] ? "free" : ""}" style="${w[2] ? "" : "background:#4fd12a"}">${w[2] ? `<img src="ui/IconAds.png">${t("free")}` : w[1]}</div></div>`).join("");
    const coins = D.shop.coins.map((c, i) => `<div class="stile yl" data-c="${i}"><div class="amt o">${num(big(c[1] * M.winReward()))}</div><img class="ico" src="ui/CoinPack01Small.png">${c[2] ? `<span class="cnt o">${s.free.coins}/${D.shop.freePerDay}</span>` : ""}<div class="price o ${c[2] ? "free" : ""}" style="${c[2] ? "" : "background:#2f8cff"}">${c[2] ? `<img src="ui/IconAds.png">${t("free")}` : `<img src="ui/IconCurrencyGems.png">${num(c[0])}`}</div></div>`).join("");
    const offers = `<div class="ssec"><div class="sh o"><img src="ui/IconNoAds.png">${t("noads")}</div></div>
      <div class="offer pass" id="ofPass"><div class="ob"><img src="ui/IconAdFreePass.png"><h3 class="o">${t("passTitle")}</h3><p class="o">${t("days7")}</p><p class="o">+950 ${t("gemsW")}</p>${s.flags.adFreeUntil > Date.now() ? `<span class="owned-tag o">${t("owned")}</span>` : ""}</div><div class="op o" style="background:#4fd12a">${D.shop.adFreePass}</div></div>
      <div class="offer" id="ofNo"><div class="ob"><img src="ui/IconNoAds.png"><h3 class="o">${t("noAdsForever")}</h3><p class="o">${t("noInterstitials")}</p>${s.flags.noAds ? `<span class="owned-tag o">${t("owned")}</span>` : ""}</div><div class="op o" style="background:#4fd12a">${D.shop.noAds}</div></div>`;
    sh.innerHTML = `<div class="awning">${aw}</div>
      <div class="sscroll">${shopTab === "currency" ? `
        <div class="ssec"><div class="sh o"><img src="ui/IconCurrencyGems.png">${t("gems")}</div><div class="sgrid">${gems}</div></div>
        <div class="ssec"><div class="sh o"><img src="ui/IconCurrencyWildCards.png">${t("wild")}</div><div class="sgrid">${wild}</div></div>
        <div class="ssec"><div class="sh o"><img src="ui/IconCurrencyCoins.png">${t("coins")}</div><div class="sgrid">${coins}</div></div>` : offers}</div>
      <div class="stoggle">${["currency", "offers"].map((k) => `<div class="chip o ${shopTab === k ? "on" : ""}" data-k="${k}">${t(k)}</div>`).join("")}</div>`;
    $$(".stoggle .chip", sh).forEach((c) => press(c, () => { shopTab = c.dataset.k; renderShop(); }, { silent: true }));
    $$("[data-g]", sh).forEach((n) => press(n, () => confirmBuy(() => { const g = M.buyGems(+n.dataset.g); SFX.play("purchase"); coinFly(n, 8, "gems"); msg("+" + num(g) + " " + t("gemsW")); })));
    $$("[data-w]", sh).forEach((n) => press(n, async () => {
      const i = +n.dataset.w, w = D.shop.wild[i];
      if (w[2]) { if (s.free.wild <= 0) { SFX.cue("locked"); return; } await UI.simAd(); M.wildPack(i); SFX.play("purchase"); msg("+" + w[0] + " Wild"); }
      else confirmBuy(() => { M.wildPack(i); SFX.play("purchase"); msg("+" + w[0] + " Wild"); });
    }));
    $$("[data-c]", sh).forEach((n) => press(n, async () => {
      const i = +n.dataset.c, c = D.shop.coins[i];
      if (c[2]) { if (s.free.coins <= 0) { SFX.cue("locked"); return; } await UI.simAd(); }
      else if (s.gems < c[0]) { SFX.cue("locked"); msg(t("notEnough") + " " + t("gemsW")); return; }
      const before = s.coins; const amt = M.coinPack(i);
      if (amt > 0) { SFX.play("purchase"); UI.hold.coins = amt; await coinFly(n, 10); UI.hold.coins = 0; UI.tickCoins(before, s.coins); }
    }));
    const pp = $("#ofPass", sh), np = $("#ofNo", sh);
    if (pp) press(pp, () => confirmBuy(() => { M.buyNoAds(true); M.s.gems += 950; M.commit(); SFX.play("purchase"); }));
    if (np) press(np, () => confirmBuy(() => { M.buyNoAds(false); SFX.play("purchase"); }));
    fit(sh);
  }

  // ------------------------------------------------------------------ QA stress toggle
  UI.setStress = (v) => { stress = !!v; };
  UI.t = t;
  UI.renderTab = render;
  global.UI = UI;
})(window);
