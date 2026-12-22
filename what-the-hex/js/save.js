// Everything that survives a reload. Two separate stores: the campaign and the Full Power sandbox.
(function (W) {
  'use strict';
  const LAST = 100, FULL = 5, REGEN = 1800 * 1000;
  // Steps and hex prices per building; reward steps from the game's MetaAreaReward table
  const AREAS = [
    { id: 'newyork', key: 'new_york', cost: [[150, 180, 305], [200, 240, 405], [250, 305, 505]] },
    { id: 'carribean', key: 'caribbean_resort', cost: [[100, 115, 195], [130, 155, 260], [160, 195, 325], [195, 235, 390], [260, 310, 520]] },
    { id: 'london', key: 'london', cost: [[155, 185, 310], [205, 245, 410], [255, 310, 515], [310, 370, 615], [410, 495, 825]] },
    { id: 'winter', key: 'winter_village', cost: [[130, 155, 260], [175, 210, 350], [215, 260, 435], [260, 315, 520], [350, 420, 695]] },
    { id: 'ancientgreece', key: 'ancient_greece', cost: [[105, 125, 210], [140, 170, 280], [175, 210, 350], [210, 255, 425], [280, 340, 565]] }
  ];
  AREAS.forEach((a, i) => { a.steps = a.cost.length * 3; a.gifts = i === 0 ? { 5: { coins: 30 } } : { 5: { life: 900 }, 10: { coins: 30 } }; });
  const AREA_GIFT = { coins: 100, wand: 1, refresh: 1, life: 1800 };
  const fresh = () => ({ v: 1, level: 1, coins: 200, crowns: 0, hexes: 0, lives: FULL, lifeAt: 0, unlimited: 0, wand: 0, refresh: 0, area: 0, built: AREAS.map(a => a.cost.map(() => 0)), avatar: 1, name: 'Player' + (100000 + Math.floor(Math.random() * 899999)), set: { music: 1, sound: 1, vib: 0 }, seen: {}, run: null, fails: 0, ended: 0, won: {} });
  const power = () => Object.assign(fresh(), { level: LAST, coins: 999999, crowns: LAST - 1, hexes: 99999, unlimited: 4102444800000, wand: 99, refresh: 99, area: 4, built: AREAS.map(a => a.cost.map(() => 3)), name: 'Full Power', seen: { drag: 9, build: 1, buildDone: 1, wand: 1, refresh: 1, o_lock: 1, o_coin: 1, o_well: 1, o_curtain: 1, o_crate: 1, o_chicken: 1, o_gen: 1, o_ice: 1, o_firework: 1, o_wood: 1, profile: 1, profileTut: 1 }, sandbox: 1 });
  const store = window.SonarCore.createSave('whatthehex', fresh, power);
  const modeKey = 'whatthehex.' + (/[?&]sonarQA=1/.test(location.search) ? 'qa.' : '') + 'mode';
  try { if (localStorage.getItem(modeKey) === 'sandbox') store.setMode('sandbox'); } catch (e) { /* storage blocked: play without it */ }
  const S = W.Save = {
    LAST, FULL, REGEN, AREAS, AREA_GIFT, store, get st() { return store.state; }, get mode() { return store.mode; }, write() { store.save(); },
    setMode(m) { store.setMode(m); try { localStorage.setItem(modeKey, m); } catch (e) { /* same */ } },
    // ---- lives: one every 30 minutes until 5
    tickLives(now = Date.now()) {
      const s = S.st; if (s.lives >= FULL) { s.lifeAt = 0; return; } if (!s.lifeAt || s.lifeAt > now + REGEN) s.lifeAt = now + REGEN;
      let ch = false; while (s.lives < FULL && s.lifeAt <= now) { s.lives++; s.lifeAt += REGEN; ch = true; } if (s.lives >= FULL) s.lifeAt = 0; if (ch) S.write();
    },
    unlimited: (now = Date.now()) => Math.max(0, S.st.unlimited - now),
    loseLife() { const s = S.st; if (S.unlimited()) return false; S.tickLives(); const had = s.lives > 0; s.lives = Math.max(0, s.lives - 1); if (!s.lifeAt) s.lifeAt = Date.now() + REGEN; S.write(); return had; },
    giveLife() { const s = S.st; s.lives = Math.min(FULL, s.lives + 1); S.tickLives(); S.write(); },
    addLife(sec) { const now = Date.now(); S.st.unlimited = Math.max(now, S.st.unlimited) + sec * 1000; },
    canPlay() { S.tickLives(); return S.st.lives > 0 || S.unlimited() > 0; },
    give(g) { const s = S.st; if (g.coins) s.coins += g.coins; if (g.wand) s.wand += g.wand; if (g.refresh) s.refresh += g.refresh; if (g.hexes) s.hexes += g.hexes; if (g.life) S.addLife(g.life); },
    pay(n) { if (S.st.coins < n) return false; S.st.coins -= n; S.write(); return true; },
    // ---- winning: paid once per level, in the same write that ends the run
    winPay(n) { const g = W.Level.get(n).goals.find(x => x.type === 'hex'); return { coins: 5, crowns: 1, hexes: g ? g.total : 100 }; },
    win(n) {
      const p = S.winPay(n), ok = store.claimOnce('win' + n, s => { s.coins += p.coins; s.crowns += p.crowns; s.hexes += p.hexes; s.run = null; s.fails = 0; if (n >= s.level) { if (n >= LAST) { s.level = LAST; s.ended = 1; } else s.level = n + 1; } });
      if (!ok) { S.st.run = null; S.st.fails = 0; S.write(); } return ok ? p : null;
    },
    // ---- city
    area: () => AREAS[S.st.area], states: (i = S.st.area) => S.st.built[i], done: (i = S.st.area) => S.st.built[i].reduce((a, b) => a + b, 0),
    price(b) { const n = S.states()[b]; return n >= 3 ? 0 : S.area().cost[b][n]; },
    build(b) {
      const s = S.st, a = S.area(), n = S.states()[b], p = S.price(b); if (n >= 3 || s.hexes < p) return null;
      s.hexes -= p; s.built[s.area][b] = n + 1; const d = S.done(), out = { step: n + 1, done: d, gift: null, full: d >= a.steps };
      if (out.full) out.gift = AREA_GIFT; else if (a.gifts[d]) out.gift = a.gifts[d]; if (out.gift) S.give(out.gift);
      if (out.full && s.area < AREAS.length - 1) { s.area++; out.next = s.area; } S.write(); return out;
    }
  };
})(window.WTH);
