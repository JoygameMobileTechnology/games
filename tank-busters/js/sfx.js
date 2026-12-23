/* Audio: rip WAV samples (copied files under audio/, played through HTMLAudio so file:// works)
   layered with SonarAudio procedural synthesis for cues the rip has no sample for. */
(function (global) {
  "use strict";
  const synth = global.SonarAudio.createAudio({ storageKey: "tb.sfx.muted", volume: 0.45 });
  const FILES = {
    cannon: "audio/Cannon04.wav", explosion: "audio/ExplosionWithDebris05.wav", water: "audio/WaterImpact_01.wav",
    click: "audio/UI_button_click.wav", tab: "audio/TabClick.wav", victory: "audio/VictoryOvation.wav", defeat: "audio/Defeat5.wav",
    levelup: "audio/LevelUp.wav", upgrade: "audio/Upgrade.wav", ammoUpgrade: "audio/AmmoUpgrade.wav", purchase: "audio/TankPurchase.wav",
    popup: "audio/PopUp.wav", turn: "audio/PlayerTurn.wav", aim: "audio/Aim.wav", jingle: "audio/WinJungle_2.wav", firework: "audio/SmallFirework02.wav",
    toast: "audio/UI_Toast.wav", metal: "audio/MetalHit01.wav", explosion2: "audio/ExplosionWithDebris03.wav", explosion3: "audio/ExplosionWithDebris07.wav",
    ground: "audio/GroundImpact.wav", shopBell: "audio/ShopBell.wav", tankLevel: "audio/TankLevelUp2.wav", equip: "audio/EquipWidgetOpen.wav",
    invalid: "audio/InvalidAction.wav", select: "audio/UI_AmmoSelect.wav", mineBeep: "audio/MineBeep.wav", salute: "audio/UIWinSalute.wav",
  };
  const VOL = { cannon: 0.7, explosion: 0.8, water: 0.7, click: 0.6, tab: 0.6, victory: 0.55, defeat: 0.6, levelup: 0.7, upgrade: 0.7, ammoUpgrade: 0.7, purchase: 0.7, popup: 0.6, turn: 0.6, aim: 0.35, jingle: 0.5, firework: 0.5,
    toast: 0.55, metal: 0.6, explosion2: 0.8, explosion3: 0.8, ground: 0.6, shopBell: 0.5, tankLevel: 0.6, equip: 0.5, invalid: 0.5, select: 0.5, mineBeep: 0.5, salute: 0.5 };
  const pools = {};
  let soundOn = true, musicOn = true, quiet = false;
  try {
    const s = JSON.parse(localStorage.getItem("tb.audio") || "{}");
    if (s.sound === false) soundOn = false;
    if (s.music === false) musicOn = false;
  } catch (e) {}
  function persist() { try { localStorage.setItem("tb.audio", JSON.stringify({ sound: soundOn, music: musicOn })); } catch (e) {} }

  function getEl(name) {
    const p = pools[name] || (pools[name] = []);
    for (const a of p) if (a.paused || a.ended) return a;
    if (p.length >= 4) return p[0];
    const a = new Audio(FILES[name]);
    a.preload = "auto";
    p.push(a);
    return a;
  }
  const ambient = new Audio("audio/SeaAmbient.wav"); ambient.loop = true; ambient.volume = 0.25;
  const engine = new Audio("audio/Tank04_loop.wav"); engine.loop = true; engine.volume = 0.35;
  let engineOn = false, unlocked = false;

  function play(name, opts) {
    if (!soundOn || quiet) return;
    const o = opts || {};
    if (name === "explosion") name = ["explosion", "explosion2", "explosion3"][Math.floor(Math.random() * 3)]; // rip variants
    if (FILES[name]) {
      try {
        const a = getEl(name);
        a.currentTime = 0;
        a.volume = Math.min(1, (o.volume ?? VOL[name] ?? 0.6));
        a.playbackRate = o.rate || (o.pitch ? o.pitch : 0.94 + Math.random() * 0.12);
        const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
      } catch (e) {}
      return;
    }
    synth.play(name, o);
  }
  // Procedural cues (feel-spec "Audio / SFX" authored set)
  const proc = {
    locked: () => { synth.tone(180, 170, 0.06, "square", 0.08); synth.tone(180, 160, 0.06, "square", 0.08, 0.08); },
    whistle: (dur) => synth.tone(1200, 700, dur || 1.5, "sine", 0.025),
    coin: (i) => synth.tone(900 + (i || 0) * 60, 1300 + (i || 0) * 60, 0.07, "triangle", 0.08),
    thud: () => { synth.tone(110, 45, 0.22, "sine", 0.3); synth.noise(0.12, 900, 0.12); },
    rattle: () => { for (let i = 0; i < 5; i++) synth.noise(0.03, 3000, 0.05, i * 0.06); },
    burst: () => { synth.noise(0.35, 6000, 0.12); [784, 988, 1175, 1568].forEach((f, i) => synth.tone(f, f, 0.18, "triangle", 0.07, i * 0.05)); },
    debris: () => { for (let i = 0; i < 4; i++) synth.noise(0.04, 1500 + Math.random() * 1500, 0.06, 0.05 + i * 0.07); },
    ping: () => synth.tone(1900, 1700, 0.5, "sine", 0.05),
    error: () => proc.locked(),
  };
  function cue(name, arg) { if (!soundOn || quiet) return; if (proc[name]) proc[name](arg); }

  function setEngine(on) {
    on = !!on && soundOn && !quiet;
    if (on === engineOn) return;
    engineOn = on;
    try { if (on) { engine.currentTime = 0; const p = engine.play(); if (p && p.catch) p.catch(() => {}); } else engine.pause(); } catch (e) {}
  }
  /** Engine note follows the tank's speed (idle rumble -> rev at top speed). */
  function setEngineLoad(k) { try { engine.playbackRate = 0.8 + Math.min(1, Math.abs(k)) * 0.45; engine.volume = 0.22 + Math.min(1, Math.abs(k)) * 0.2; } catch (e) {} }
  function refreshMusic() {
    try {
      if (musicOn && unlocked && !quiet) { const p = ambient.play(); if (p && p.catch) p.catch(() => {}); } else ambient.pause();
    } catch (e) {}
  }
  global.addEventListener("pointerdown", () => { if (!unlocked) { unlocked = true; synth.unlock(); refreshMusic(); } }, { passive: true });

  global.SFX = {
    play, cue, setEngine, setEngineLoad,
    get sound() { return soundOn; }, get music() { return musicOn; },
    setSound(v) { soundOn = !!v; synth.setMuted(!soundOn); if (!soundOn) setEngine(false); persist(); },
    setMusic(v) { musicOn = !!v; refreshMusic(); persist(); },
    setQuiet(v) { quiet = !!v; if (quiet) setEngine(false); refreshMusic(); }, // QA fast-forward runs silently
  };
})(window);
