// Persistence: clean campaign + isolated Full Power sandbox, live life timer, atomic win grants.
(function (G) {
  "use strict";
  const T = G.RB_T, E = T.eco, now = () => Date.now();
  const base = () => ({ v: 1, lv: 1, coins: E.coins, lives: E.lives, nextLife: 0, infUntil: 0, boosters: { unlimited: 0, drill: 0, glove: 0, tnt: 0 }, cards: {}, piggy: 0, freeRevive: true, rated: false, tut: false, name: "Name", avatar: 0, frame: 0, noAds: false, run: 0, wins: 0, booted: false });
  const full = () => Object.assign(base(), { lv: E.lastLevel, coins: 9999999, boosters: { unlimited: 99, drill: 99, glove: 99, tnt: 99 }, cards: { barrier: 1, chest: 1, rotator: 1, vault: 1, log: 1, unlimited: 1, drill: 1, glove: 1, tnt: 1 }, piggy: 10000, rated: true, tut: true, booted: true, pick: 1 });
  const kit = G.SonarCore.createSave("rb.bounce", base, full);
  const S = {
    kit, get s() { return kit.state; }, get sandbox() { return kit.mode === "sandbox"; }, save() { kit.save(); },
    level() { return S.sandbox ? S.s.pick || 1 : Math.min(E.lastLevel, S.s.lv); },
    /** Lives keep refilling while the game is closed. */
    tick() {
      const s = S.s; let ch = false; if (S.sandbox) { s.lives = E.lives; return false; }
      while (s.lives < E.lives && s.nextLife && now() >= s.nextLife) { s.lives++; s.nextLife = s.lives < E.lives ? s.nextLife + E.lifeSec * 1000 : 0; ch = true; }
      if (s.lives >= E.lives && s.nextLife) { s.nextLife = 0; ch = true; }
      if (s.lives < E.lives && !s.nextLife) { s.nextLife = now() + E.lifeSec * 1000; ch = true; }
      if (ch) S.save(); return ch;
    },
    infinite() { return S.sandbox || S.s.infUntil > now(); },
    timer() { const s = S.s; if (S.infinite()) { const l = Math.max(0, s.infUntil - now()) / 1000; return S.sandbox ? "∞" : l >= 3600 ? Math.floor(l / 3600) + "h " + Math.floor((l % 3600) / 60) + "m" : mmss(l); } return s.lives >= E.lives ? "Full" : mmss(Math.max(0, s.nextLife - now()) / 1000); },
    loseLife() { const s = S.s; if (S.infinite()) return false; if (s.lives > 0) s.lives--; if (s.lives < E.lives && !s.nextLife) s.nextLife = now() + E.lifeSec * 1000; S.save(); return true; },
    addLives(n) { const s = S.s; s.lives = Math.min(E.lives, s.lives + n); if (s.lives >= E.lives) s.nextLife = 0; S.save(); },
    pay(n) { if (S.s.coins < n) return false; S.s.coins -= n; S.save(); return true; },
  };
  /** One write covers level, coins and piggy bank. The run id makes a second call for the same win a no-op. */
  function grant(level, run) {
    const s = S.s; if (s.lastWin === run) return false;
    s.lastWin = run; s.wins++; s.coins += E.win; s.piggy = Math.min(E.piggyCap, s.piggy + E.piggyWin); if (!S.sandbox && level === s.lv) s.lv = level + 1; S.save(); return true;
  }
  S.win = grant;
  function mmss(t) { t = Math.ceil(t); return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); }
  S.mmss = mmss;
  // device settings are shared by both modes
  const KEY = "rb.bounce.settings"; let set = { music: true, sound: true, vibrate: true }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* private mode */ }
  S.set = set; S.toggle = (k) => { set[k] = !set[k]; try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* private mode */ } return set[k]; };
  G.RB_Save = S;
})(window);
