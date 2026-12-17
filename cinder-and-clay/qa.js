if (qaMode) {
  const until = (fn, limit = 40000) => {
    let n = 0;
    while (!fn() && n < limit) {
      tick();
      n++;
    }
    if (!fn()) throw Error("Replay timed out at wave " + b.row);
    return Math.round(n * dt * 1000);
  };
  const best = () => {
    let g = fire();
    if (!g) throw Error("No roll " + s.rolls);
    if (!s.wear[g.part] || s.wear[g.part].power < g.power) equip();
    if (s.bag.length) sell();
  };
  const rolls = (n) => {
    while (s.rolls < n) best();
  };
  function snapshot() {
    return {
      power: stats().power,
      level: s.level,
      exp: s.wallet[3] - D.Level[s.level].expend,
      rolls: s.rolls,
      kills: s.kills,
      coins: s.wallet[1],
      diamonds: s.wallet[2],
      fuel: s.wallet[1001],
      skills: s.skills,
      active: s.active,
      task: s.task,
    };
  }
  // Log-relative simulation times, in seconds. Debits follow the physical
  // stroke by .50 s. The separate phone check uses real pointer events.
  const timeline = [
    [48.1, "fire"],
    [52.4, "equip"],
    [66, "claim"],
    [119, "fire"],
    [139, "equip"],
    [154, "fire"],
    [159.7, "equip"],
    [164.8, "fire"],
    [176.4, "equip"],
    [180.3, "fire"],
    [185.4, "equip"],
    [190, "fire"],
    [195.2, "equip"],
    [209, "sell"],
    [217.4, "claim"],
    [222, "fire"],
    [226.5, "equip"],
    [230.6, "c18"],
    [252, "fire"],
    [261, "equip"],
    [267, "sell"],
    [271.6, "fire"],
    [276.7, "equip"],
    [281.1, "fire"],
    [291.9, "claim"],
    [301, "equip"],
    [304, "sell"],
    [307, "fire"],
    [311, "equip"],
    [315, "sell"],
    [341, "claim"],
    [345, "claim"],
    [351.5, "c24"],
    [365.5, "challenge"],
    [375.5, "fire"],
    [380, "equip"],
    [392.6, "sell"],
    [400, "fire"],
    [404.7, "sell"],
    [408.5, "fire"],
    [414, "C26"],
    [414.7, "equip"],
    [419.7, "sell"],
    [424.2, "challenge"],
    [436.6, "fire"],
    [442, "C28"],
    [449.5, "equip"],
    [452, "sell"],
    [454.8, "fire"],
    [477.6, "sell"],
    [482.2, "claim"],
    [489, "claim"],
    [495.5, "fire"],
    [500.8, "equip"],
    [509, "sell"],
    [516, "fire"],
    [524, "equip"],
    [537, "fire"],
    [552.2, "equip"],
    [556.1, "challenge"],
    [567.4, "fire"],
    [572.3, "equip"],
    [576.8, "sell"],
    [585, "C29"],
    [601.55, "cold"],
    [108, "practice"],
    [127.8, "exit"],
    [324, "c61"],
    [329, "fire"],
    [340, "equip"],
    [344, "sell"],
    [350, "claim"],
    [357.47, "cycle"],
    [366.9, "claim"],
    [374.9, "dismissAward"],
    [379.3, "claim"],
    [417.3, "draw"],
    [468, "quick"],
    [472.8, "cycle"],
    [597.5, "enhance"],
    [697.84, "end"],
    [704, "challenge"],
    [717, "finish"],
  ];
  function replay(stopRun = "C", stopTime = 717, trace = null) {
    let run = "F",
      time = 21.8,
      practice = null;
    let checkpoint;
    const savedEvent = event;
    const record = (op) =>
      trace?.({
        run,
        time: +time.toFixed(3),
        op,
        row: b.row,
        phase: b.phase,
        cleared: s.cleared,
        ...snapshot(),
        skills: JSON.parse(JSON.stringify(s.skills)),
        bag: s.bag[0]?.uid,
        goal: s.goal,
        count: s.count,
        atk: stats().att,
        def: stats().def,
        enemyHP: b.foes[0]?.hp,
      });
    if (trace)
      event = (k) => {
        if (
          ["progress", "victory", "reset", "vs", "rewind", "arrival"].includes(
            k,
          )
        )
          record(k);
      };
    function advance(end) {
      while (time < end) {
        time += dt;
        tick();
      }
    }
    function reload() {
      silent = false;
      save();
      loadSlot("road");
      silent = true;
    }
    try {
      for (const [at, op] of timeline) {
        if (run === stopRun && at > stopTime) {
          advance(stopTime);
          break;
        }
        advance(at);
        switch (op) {
          case "fire":
            if (!fire()) throw Error("Firing blocked at " + at);
            break;
          case "equip":
            if (!s.bag.length) throw Error("Nothing to equip at " + at);
            equip();
            break;
          case "sell":
            if (!sell()) throw Error("No spare at " + at);
            break;
          case "claim":
            if (!claim()) throw Error("Order not ready at " + at);
            break;
          case "dismissAward":
            delete s.heldAward;
            break;
          case "challenge":
            challenge();
            break;
          case "cold":
            record("beforeRestore");
            reload();
            run = "C";
            time = 22.67;
            break;
          case "practice":
            practice = b;
            b = arena(1, false, true);
            break;
          case "exit":
            b = practice;
            loadRoad(b.stage);
            break;
          case "draw":
            {
              s.guide = 0;
              const batch = draw(15);
              if (typeof cards !== "undefined") cards = batch;
            }
            break;
          case "quick":
            quick();
            break;
          case "enhance":
            {
              const gains = enhance();
              if (typeof changes !== "undefined") changes = gains;
            }
            break;
          case "end":
            checkpoint = snapshot();
            reload();
            checkpoint.restored =
              JSON.stringify(checkpoint) === JSON.stringify(snapshot());
            break;
        }
        record(op);
      }
    } finally {
      event = savedEvent;
    }
    return checkpoint;
  }
  function campaign() {
    const startedClean = !s.kills && !s.rolls && !s.cleared;
    const checkpoint = replay();
    return { startedClean, cleared: s.cleared, checkpoint };
  }
  function lanes() {
    let overlaps = 0,
      first = "",
      levels = 0;
    for (let row = 1; row <= 30; row++) {
      b = arena(Math.ceil(row / 5));
      b.row = row;
      b.noFire = true;
      let seen = new Set();
      for (let f = 0; f < 200; f++) {
        tick();
        let units = [b.hero, ...b.foes];
        for (let u of units)
          for (let v of units) {
            if (
              u.uid >= v.uid ||
              u.age < 0.15 ||
              v.age < 0.15 ||
              Math.abs(u.y - v.y) > 15
            )
              continue;
            let key = u.uid + "-" + v.uid;
            if (Math.abs(u.x - v.x) < (u.id ? 38 : 46) && !seen.has(key)) {
              overlaps++;
              seen.add(key);
              first ||=
                "wave " + row + " pair " + key + " at " + f * 33 + " ms";
            }
          }
        if (b.phase === "rewind") throw Error("Unarmed run ended prematurely");
      }
      if (row % 5 === 0) levels++;
    }
    return { levels, overlaps, first };
  }
  function resetQA() {
    serial++;
    silent = true;
    running = false;
    stress = false;
    paused = false;
    counter = {};
    previous = [];
    modal = "";
    page = "home";
    over = "";
    forgeBusy = false;
    lockUntil = 0;
    if (typeof drops !== "undefined") drops.length = 0;
    $("#flash").innerHTML = "";
    $("#notice").innerHTML = "";
    preview = false;
    hideBoot();
    loadSlot("road", true);
    s.guide = 0;
    b.walk = 0;
  }
  function setup(screen) {
    switch (screen) {
      case "boot":
      case "entry":
        $("#boot").style.opacity = 1;
        $("#boot span").textContent =
          screen === "entry" ? "Kiln Road　100%" : "Warming the kiln…";
        break;
      case "guide":
        replay("F", 28.3);
        s.guide = 1;
        break;
      case "quest":
        replay("F", 64);
        s.guide = 6;
        break;
      case "home":
        replay("F", 100.8);
        s.guide = 8;
        break;
      case "offer":
        replay("F", 52);
        s.guide = 4;
        modal = "offer";
        break;
      case "compare":
        replay("F", 194.9);
        modal = "offer";
        s.guide = 10;
        break;
      case "sale":
        replay("F", 207.9);
        modal = "offer";
        s.guide = 12;
        break;
      case "reverse":
        replay("F", 419.3);
        modal = "offer";
        break;
      case "notify":
        replay("F", 441.7);
        modal = "notify";
        break;
      case "power":
        replay("F", 300.7);
        modal = "offer";
        break;
      case "sellConfirm":
        replay("F", 260.7);
        modal = screen;
        break;
      case "pending":
        replay("F", 194.9);
        s.bag.push(piece(route[8], 9));
        modal = screen;
        break;
      case "countdown":
        replay("F", 366.55);
        break;
      case "firstFuel":
        replay("F", 61.9);
        break;
      case "results":
        replay("F", 239.8);
        break;
      case "farm":
        replay("F", 340.7);
        break;
      case "defeat":
        replay("F", 90.2);
        s.guide = 8;
        over = "defeat";
        break;
      case "equipmentDetail":
        replay("F", 230.6);
        slot = 5;
        modal = screen;
        break;
      case "sources":
        s.wallet[1001] = 0;
        modal = screen;
        break;
      case "rank":
        replay("F", 323.6);
        s.guide = 13;
        break;
      case "upgrade":
        replay("F", 355.5);
        modal = screen;
        break;
      case "hud":
        replay("F", 230.6);
        break;
      case "locked":
        replay("F", 585);
        break;
      case "reward":
        replay("C", 374.4);
        prizes = s.heldAward;
        modal = "reward";
        break;
      default: {
        const stops = {
          draw: 429.9,
          rates: 442.6,
          character: 461.2,
          quick: 475.6,
          skills: 596.9,
          enhance: 606.8,
          skillInfo: 698.4,
        };
        if (stops[screen]) replay("C", stops[screen]);
        else if (
          [
            "profile",
            "costume",
            "settings",
            "features",
            "drawer",
            "language",
            "gifts",
            "pause",
          ].includes(screen)
        )
          replay("C", 497);
        else if (["shop", "adPitch", "ad"].includes(screen)) replay("F", 595.5);
        else replay("C", 90);
        if (screen === "quick") s.guide = 43;
        if (screen === "character") s.guide = 41;
        if (screen === "rates") s.guide = 38;
        if (screen === "draw") s.guide = 36;
        if (
          shopPages.includes(screen) ||
          outfits.includes(screen) ||
          [
            "season",
            "merit",
            "treasure",
            "hull",
            "character",
            "skills",
          ].includes(screen)
        )
          page = screen;
        else if (["quick", "enhance", "skillInfo"].includes(screen)) {
          page = "skills";
          info = 1003;
          if (screen !== "quick") modal = screen;
        } else if (
          ["free", "owned", "set", "skinDetail", "practice"].includes(screen)
        ) {
          page =
            screen === "set"
              ? "outfits"
              : screen === "skinDetail"
                ? "skins"
                : "weapons";
          s.mallet = screen === "owned";
          if (
            screen === "set" ||
            screen === "skinDetail" ||
            screen === "free" ||
            screen === "owned"
          )
            preview = true;
          if (screen === "practice") {
            page = "outfits";
            preview = true;
            enterPractice();
          }
        } else if (["star", "shipSkill", "hullLocked"].includes(screen)) {
          page = "hull";
          hull = screen === "star" ? 1 : 6;
          if (screen !== "hullLocked") modal = screen;
        } else if (["meritInfo", "grouping"].includes(screen)) {
          page = screen === "grouping" ? "season" : "merit";
          modal = screen;
        } else if (
          ["rates", "adPitch", "ad", "draw", "simulation"].includes(screen)
        ) {
          page = "shop";
          modal = screen;
          rate = 1;
          adLeft = 5;
          quoteText = "Festival set • $2.99";
        } else {
          modal = screen;
          if (screen === "pause") paused = true;
        }
      }
    }
  }
  window.sonarQA = {
    frames: 0,
    async trace() {
      resetQA();
      const rows = [];
      replay("C", 717, (row) => rows.push(row));
      return rows;
    },
    async play(name) {
      resetQA();
      let result;
      if (name === "afk") {
        let elapsedMs = until(() => ["victory", "rewind"].includes(b.phase));
        result = { won: !!s.cleared, elapsedMs };
      } else if (name === "noFire") result = lanes();
      else if (name === "campaign") result = campaign();
      else if (name === "pause") {
        silent = false;
        rolls(1);
        until(() => b.phase === "victory");
        let balance = s.wallet[1],
          fuel = s.wallet[1001];
        press("pause");
        save();
        press("resume");
        loadSlot("road");
        until(() => b.stage === 2);
        result = {
          grants: Object.keys(s.first).filter(
            (id) => D.MainUnit1[id].model === 3238,
          ).length,
          rewardPersisted:
            s.wallet[1] === balance &&
            s.wallet[1001] === fuel &&
            s.cleared === 1,
        };
      } else if (name === "sandbox") {
        silent = false;
        save();
        let before = localStorage.getItem(storeKey + "road");
        press("switch");
        let allUnlocked =
          unlocked() && learned() && s.mallet && ids.every((i) => s.skills[i]);
        best();
        quick();
        enhance();
        save();
        press("switch");
        result = {
          allUnlocked,
          campaignUnchanged: before === localStorage.getItem(storeKey + "road"),
        };
      } else throw Error(name);
      silent = false;
      redraw();
      render();
      return result;
    },
    async dense() {
      resetQA();
      loadSlot("full", true);
      until(() => b.foes.length >= 3);
      silent = false;
      running = true;
      redraw();
      render();
    },
    async show(id, stressTest = false) {
      resetQA();
      stress = stressTest;
      hull = 1;
      selection = 0;
      flip = false;
      if (!D.screens.includes(id)) throw Error("Unknown screen " + id);
      $("#boot").classList.toggle("readyBoot", id === "entry");
      setup(id);
      if (!b.time && b.phase === "fight") for (let i = 0; i < 31; i++) tick();
      redraw();
      render();
      await document.fonts.ready;
      if (id === "power") float("Power +144");
      if (id === "rank") rankRoll(s.level);
      if (id === "costume") renderPortrait();
      await new Promise((r) => setTimeout(r, id === "draw" ? 1180 : 470));
      render();
      silent = false;
    },
  };
}
