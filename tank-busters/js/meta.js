/* Meta progression + persistence (localStorage via SonarCore.createSave).
   Rewards are granted atomically with claimOnce keys so pause / reload can never duplicate or lose them. */
(function (global) {
  "use strict";
  const D = global.TB_DATA;

  function dayKey() { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function defaults() {
    return {
      v: 1, name: "You", avatar: 20, id: Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 14),
      xpTotal: 0, coins: 0, gems: 0, wild: 0, // InventoryConfig initial 0/0/0 (V)
      mission: 1, battleSeq: 0,
      tanks: { bt7: { owned: true, ups: 0 }, panzer: { owned: false, ups: 0 } }, equipped: "bt7",
      ammo: { ap: { level: 1, cards: 0, upgrading: null } },
      daily: { day: dayKey(), ticked: 0, opened: 0, shown: false },
      flags: { moveTutDone: false, hangarTut: "none", ammoTut: "none", adFreeShown: false, noAds: false, adFreeUntil: 0, lang: "en" },
      stats: { battles: 0, wins: 0, shots: 0, hits: 0 },
      free: { day: dayKey(), coins: D.shop.freePerDay, wild: D.shop.freePerDay },
      pending: null, queue: [],
    };
  }
  function sandbox() {
    const s = defaults();
    s.xpTotal = 9 * 300; s.coins = 9999999; s.gems = 99999; s.wild = 9999;
    s.tanks = { bt7: { owned: true, ups: 10 }, panzer: { owned: true, ups: 10 } };
    s.ammo.ap = { level: D.apMaxLevel, cards: 50, upgrading: null };
    s.daily.shown = true; s.flags.moveTutDone = true; s.flags.hangarTut = "done"; s.flags.ammoTut = "done"; s.flags.adFreeShown = true;
    s.mission = 1; s.sandbox = true;
    return s;
  }

  const save = global.SonarCore.createSave("tankbusters.v1", defaults, sandbox);
  const listeners = [];

  const M = {
    save,
    get s() { return save.state; },
    onChange(fn) { listeners.push(fn); },
    commit() { save.save(); listeners.forEach((f) => f(save.state)); },
    level(s) { s = s || save.state; return Math.min(999, 1 + Math.floor(s.xpTotal / D.xpPerLevel)); },
    xpInLevel(s) { s = s || save.state; return s.xpTotal % D.xpPerLevel; },
    tankDef(id) { return D.tanks.find((t) => t.id === id); },
    tankStats(id) { const s = save.state; const t = M.tankDef(id); return D.tankStats(t, (s.tanks[id] || { ups: 0 }).ups); },
    apDamage() { M.tickAmmo(); return D.apDamage[save.state.ammo.ap.level]; },
    shotDamage(id) { return M.tankStats(id || save.state.equipped).dmg + M.apDamage(); }, // 7 + 34 = 41 (V)
    power(id) { const st = M.tankStats(id || save.state.equipped); return st.armor + (st.dmg + M.apDamage()) * D.combat.powerFactor; }, // 587 (V)
    missionDef(n) { return n > D.missionCount && save.state.sandbox ? D.shoreDrill : D.missions[Math.min(D.missionCount, n) - 1]; },
    // ------------------------------------------------------------ daily reset
    refreshDay() {
      const s = save.state, k = dayKey();
      if (s.daily.day !== k) { s.daily.day = k; s.daily.ticked = 0; s.daily.opened = 0; }
      if (s.free.day !== k) { s.free = { day: k, coins: D.shop.freePerDay, wild: D.shop.freePerDay }; }
    },
    // ------------------------------------------------------------ battle lifecycle
    beginBattle() {
      const s = save.state;
      s.battleSeq += 1;
      const id = (s.sandbox ? "sb" : "c") + ":" + s.battleSeq + ":m" + s.mission;
      s.activeBattle = { id, mission: s.mission, level: M.level(s) };
      M.commit();
      return s.activeBattle;
    },
    /** Called the moment the duel is decided (lethal hit / drowning). Atomic. */
    grantBattle(won, stats) {
      const s = save.state;
      const ab = s.activeBattle;
      if (!ab) return false;
      const levelBefore = ab.level, xpBefore = s.xpTotal;
      const coins = D.battleCoins(levelBefore, won);
      const granted = save.claimOnce("battle:" + ab.id, (st) => {
        st.xpTotal += won ? D.xpWin : D.xpLoss;
        st.coins += coins;
        st.stats.battles += 1; if (won) st.stats.wins += 1;
        st.stats.shots += stats.shots || 0; st.stats.hits += stats.hits || 0;
        const lvAfter = 1 + Math.floor(st.xpTotal / D.xpPerLevel);
        const q = [];
        for (let L = levelBefore + 1; L <= lvAfter; L++) q.push({ type: "levelup", level: L });
        if (won) {
          if (ab.mission === 4) st.daily.shown = true; // Daily Wins row appears after the mission-4 win (V)
          if (ab.mission >= D.dailyFromMission && st.daily.shown && st.daily.ticked < 5) {
            st.daily.ticked += 1;
            q.push({ type: "chest", slot: st.daily.ticked - 1, chest: D.dailyTrack[st.daily.ticked - 1], day: st.daily.day });
          }
          if (ab.mission === D.adFreeAfterMission && !st.flags.adFreeShown && !st.sandbox) q.push({ type: "adfree" });
          if (ab.mission === 2 && st.flags.hangarTut === "none") st.flags.hangarTut = "pending";
          if (ab.mission === 2) st.flags.moveTutDone = true;
          if (!(st.sandbox && ab.mission > D.missionCount)) st.mission = ab.mission + 1; // the sandbox Shore Drill stays put
        }
        st.pending = { id: ab.id, won, mission: ab.mission, xpGain: won ? D.xpWin : D.xpLoss, coins, levelBefore, xpBefore, xpAfter: st.xpTotal, x2: false, shown: false };
        st.queue = q;
        st.activeBattle = null;
      });
      return granted;
    },
    claimX2() {
      const s = save.state, p = s.pending;
      if (!p) return false;
      const ok = save.claimOnce("battle:" + p.id + ":x2", (st) => { st.coins += st.pending.coins; st.pending.x2 = true; });
      M.commit();
      return ok;
    },
    finishResults() { const s = save.state; if (s.pending) { s.pending = null; M.commit(); } },
    nextQueued() { const s = save.state; return s.queue && s.queue.length ? s.queue[0] : null; },
    popQueue() { const s = save.state; s.queue.shift(); M.commit(); },
    claimLevel(L, x2) {
      const r = D.levelRewards[L] || [400, 0];
      const ok = save.claimOnce("lvl:" + L + (save.state.sandbox ? ":sb" : ""), (st) => { st.coins += r[0] * (x2 ? 2 : 1); st.gems += r[1] * (x2 ? 2 : 1); });
      M.commit();
      return { ok, coins: r[0] * (x2 ? 2 : 1), gems: r[1] * (x2 ? 2 : 1) };
    },
    openChest(item) {
      const cards = D.chestCards[item.chest] || 5;
      const ok = save.claimOnce("chest:" + item.day + ":" + item.slot, (st) => {
        st.ammo.ap.cards += cards; st.daily.opened = Math.max(st.daily.opened, item.slot + 1);
        if (st.flags.ammoTut === "none") st.flags.ammoTut = "pending";
      });
      M.commit();
      return { ok, cards };
    },
    // ------------------------------------------------------------ hangar
    tankUpgradeCost(id) { const s = save.state; return D.tankUpgradeCost(M.tankDef(id), s.tanks[id].ups); },
    canUpgradeTank(id) { const s = save.state; const t = s.tanks[id]; return t && t.owned && t.ups < D.maxTankUpgrades && s.coins >= M.tankUpgradeCost(id); },
    upgradeTank(id) {
      if (!M.canUpgradeTank(id)) return false;
      const s = save.state; s.coins -= M.tankUpgradeCost(id); s.tanks[id].ups += 1;
      if (s.flags.hangarTut === "pending") s.flags.hangarTut = "done";
      M.commit(); return true;
    },
    buyTank(id) {
      const s = save.state, def = M.tankDef(id);
      if (!def || def.locked || s.tanks[id].owned || s.coins < def.price) return false;
      s.coins -= def.price; s.tanks[id].owned = true; M.commit(); return true;
    },
    equip(id) { const s = save.state; if (s.tanks[id] && s.tanks[id].owned) { s.equipped = id; M.commit(); return true; } return false; },
    // ------------------------------------------------------------ ammo
    tickAmmo() {
      const ap = save.state.ammo.ap;
      if (ap.upgrading && Date.now() >= ap.upgrading.endsAt) { ap.level = ap.upgrading.to; ap.upgrading = null; save.save(); return true; }
      return false;
    },
    apNext() { const ap = save.state.ammo.ap; const L = ap.level + 1; return L > D.apMaxLevel ? null : { to: L, coins: D.apCoins[L], cards: D.apCards, time: D.apTimer[L], dmg: D.apDamage[L] - D.apDamage[ap.level] }; },
    canUpgradeAmmo() {
      M.tickAmmo();
      const s = save.state, ap = s.ammo.ap, n = M.apNext();
      return !!n && !ap.upgrading && s.coins >= n.coins && ap.cards + s.wild >= n.cards;
    },
    upgradeAmmo() {
      if (!M.canUpgradeAmmo()) return false;
      const s = save.state, ap = s.ammo.ap, n = M.apNext();
      s.coins -= n.coins;
      const fromCards = Math.min(ap.cards, n.cards); ap.cards -= fromCards; s.wild -= n.cards - fromCards; // wild cards cover a shortfall (A)
      ap.upgrading = { to: n.to, endsAt: Date.now() + n.time * 1000, total: n.time };
      if (s.flags.ammoTut === "pending") s.flags.ammoTut = "done";
      M.commit(); return true;
    },
    finishNow() {
      const s = save.state, ap = s.ammo.ap;
      if (!ap.upgrading) return false;
      const left = Math.max(0, (ap.upgrading.endsAt - Date.now()) / 1000);
      const cost = D.skipGems(left);
      if (s.gems < cost) return false;
      s.gems -= cost; ap.level = ap.upgrading.to; ap.upgrading = null; M.commit(); return true;
    },
    // ------------------------------------------------------------ shop (simulated purchases, no store SDK)
    winReward() { return D.battleCoins(M.level(), true); },
    buyGems(i) { const p = D.shop.gems[i]; save.state.gems += p[0]; M.commit(); return p[0]; },
    coinPack(i) {
      const s = save.state, p = D.shop.coins[i]; M.refreshDay();
      const amount = p[1] * M.winReward();
      if (p[2]) { if (s.free.coins <= 0) return 0; s.free.coins -= 1; }
      else { if (s.gems < p[0]) return -1; s.gems -= p[0]; }
      s.coins += amount; M.commit(); return amount;
    },
    wildPack(i) {
      const s = save.state, p = D.shop.wild[i]; M.refreshDay();
      if (p[2]) { if (s.free.wild <= 0) return 0; s.free.wild -= 1; }
      s.wild += p[0]; M.commit(); return p[0];
    },
    buyNoAds(pass) { const s = save.state; if (pass) s.flags.adFreeUntil = Date.now() + 7 * 864e5; else s.flags.noAds = true; s.flags.adFreeShown = true; M.commit(); },
    adsOff() { const f = save.state.flags; return f.noAds || f.adFreeUntil > Date.now(); },
    // ------------------------------------------------------------ badges
    hangarBadge() { const s = save.state; let n = 0; if (M.canUpgradeTank(s.equipped)) n++; if (!s.tanks.panzer.owned && s.coins >= 700) n++; return n; },
    ammoBadge() { return M.canUpgradeAmmo() ? 1 : 0; },
    setMode(mode) { save.setMode(mode); M.refreshDay(); listeners.forEach((f) => f(save.state)); },
    get mode() { return save.mode; },
  };
  M.refreshDay();
  global.Meta = M;
})(window);
