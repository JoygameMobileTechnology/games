/* Tank Busters slice data — every value from ../spec/data/*.json, with the runtime
   "refuted" overrides from ../spec/verifications.json applied.
   conf: V = verified, I = inferred, A = authored (see spec rows for verifyQuestion). */
(function (global) {
  "use strict";

  const D = {};

  // --- Missions 1–10 (D2 = A) — LevelsProgressionConfig / OpponentProgressionConfig ---------------
  // HP interpolated with InterpolateRounded (V for 1,2,3,4,6,10 at runtime; 5,7,8,9 I)
  D.missions = [
    { n: 1, map: "tutorial", pool: "Tutorial", hp: 80, dmg: 0 },
    { n: 2, map: "tutorial", pool: "Easy", hp: 100, dmg: 47 },
    { n: 3, map: "island_2", pool: "Easy", hp: 120, dmg: 47 },
    { n: 4, map: "island_3", pool: "Easy", hp: 141, dmg: 47 },
    { n: 5, map: "island_4", pool: "Easy", hp: 161, dmg: 47 },
    { n: 6, map: "island_5", pool: "Easy", hp: 181, dmg: 47 },
    { n: 7, map: "island_6", pool: "Easy", hp: 201, dmg: 47 },
    { n: 8, map: "island_7", pool: "Medium", hp: 222, dmg: 47 },
    { n: 9, map: "island_8", pool: "Easy", hp: 242, dmg: 47 },
    { n: 10, map: "island_9", pool: "Medium", hp: 262, dmg: 47 },
  ];
  D.missionCount = 10;
  // Full Power sandbox only: "Shore Drill" — island_5 with the tank parked on the shoreline as in clip tmxz7omu15b8169
  // (hold UP from full fuel -> off the beach into deep water at ~2.7 s -> HP 0 -> DEFEAT). The campaign rip spawns sit on
  // the TankPlatform pads ~14 m from the water, out of fuel range, so this is the playtest route for the water/defeat rules.
  D.shoreDrill = { n: 11, map: "island_5", pool: "Easy", hp: 181, dmg: 47, drill: true, advance: 10, side: -2 };

  // Opponent names/avatars are random per battle (runtime CONFIRMED). Mission 2 uses WeldMaster + duck-free spade avatar.
  D.opponentNames = ["WeldMaster", "Accidental", "Judge", "Psycho", "DieSlice", "IronHog", "Kraken", "Blitz", "Sergeant", "Rusty", "Hammer", "Viper", "Nomad", "Ghost"];
  D.avatarIds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];

  // --- Bot difficulty (BotDifficultyConfig, V). Spread is in Unity units, scaled by botSpreadScale ---
  D.botSpreadScale = 0.5; // Unity units -> metres (maps are the rip scenes at 0.5 scale)
  D.bots = {
    Tutorial: { longi: [5, 10], lat: [5, 7], move: 0, shotDelay: [0.5, 1], tightenAt: [] },
    Easy: { longi: [0, 18], lat: [0, 5], move: 0.05, moveDist: [5, 20], shotDelay: [0.5, 1], angularSpeed: 20, tightenAt: [15, 20] },
    Medium: { longi: [0, 15], lat: [0, 5], precise: [0, 3], preciseW: 0.1, move: 0.05, moveDist: [5, 20], shotDelay: [0.5, 1], angularSpeed: 20, tightenAt: [5] },
  };

  // --- Combat (combat.json) --------------------------------------------------------------------
  D.combat = {
    powerFactor: 7, // V power = HP + shotDamage*7
    pitchMin: 0, pitchMax: 70, // V
    yawMax: 45, // A (top ruler range)
    fuelSecondsPerPoint: 0.1, // V
    fuelRefillsEachTurn: false, // REFUTED at runtime: fuel carries over within the battle
    zones: { track: { mult: 1, toast: "TRACKS HIT" }, hull: { mult: 0.75, toast: "HULL HIT" }, turret: { mult: 1.5, toast: "TURRET HIT" } },
    // V: track = Normal x1 (TRACK HIT 41), hull = Strong x0.75 (HULL HIT / ARMOR PENETRATION 32). Turret = Weak x1.5 (I: never seen).
    rounding: "round", // A (32 seen for 32.25 — round and floor agree)
    shotReviewDelay: 1, deactivationDelay: 1, nonLethalHitCooldown: 0.75, resultDelay: 4, // V GameplayFlowConfig
    waterDepth: 1, waterPctPerSec: 50, // V
    flightTimeAt22: 1.6, // REFUTED value: ~22° shot across the strait flies ~1.6 s
    gravity: 22.6, shellSpeed: 48.2, // A tuned so a 22° shot lands the rip strait (TargetSpawn 143 u = ~71 m) in ~1.6 s
    // D5 user revision: driving must feel faster and tank-like (momentum, squat/dive). Top speed A (fuel still drains 0.1 s/point,
    // so a full ~3.5 s bar reaches the shore from the pad as in the refuted fuel row: "drives off the shore into the water").
    driveSpeed: 4.4, driveAccel: 10, driveBrake: 12, // A
    aimFree2Axis: true, // D5 user revision: one hold moves pitch AND yaw together (supersedes the one-axis lock)
    dodgeWindow: true, // D5 user revision: move buttons return the moment the enemy shell leaves the barrel
    // D5 user revision: blasts push the tank forward/back along its hull by the explosion direction (A magnitudes)
    knockHit: 5.0, knockNear: 3.4, knockNearRadius: 3.6, knockDecel: 7.0,
  };
  // ExplosiveObject (decompile data/classes, V): barrels r5 / 15 dmg / force 5, mines r4.5 / 10 dmg / force 2 (Unity units -> x0.5 m).
  // Chain detonations go one per GameplayFlowConfig.explosiveDetonationInterval 0.1 s, nearest first (V). Crater radius A.
  D.explosives = {
    barrel: { radius: 2.5, dmg: 15, force: 5, crater: 1.5, toast: "barrel" },
    mine: { radius: 2.25, dmg: 10, force: 2, crater: 1.15, toast: "miner" },
    interval: 0.1,
  };
  // GameplayToastsConfig (V): max 3 toasts per action, 0.15 s between, enter 0.12 s, exit 0.1 s. Destroyer minimumVolume 20 (V) is in
  // Firevox units; mapped to 8 m³ of our 0.25 m voxels (I: a plain shell crater removes ~2.5 m³, the clip-101.9 s mine chain clearly more).
  D.toasts = { maxPerAction: 3, gap: 0.15, enter: 0.12, exit: 0.1, hold: 1.0, destroyerVolume: 8 };

  // --- Player vehicles (PlayerVehiclesConfig, captures) -------------------------------------------
  // Upgrade gains: step1 +5 armor/+2 fuel (V clip vmxz7acbyb26bbe), step2 +6/+3 (V capture cmxz7amgxbd5c95 preview, power 612 at m6),
  // later steps A: armor 5+floor(k/2), fuel 2+floor(k/2). Costs 245,260,275 (V), +15/step after (I).
  // Full 29-tank roster (PlayerVehiclesConfig order, V). BT-7 / Panzer are playable in this slice; the rest are level-locked as in
  // the new recording (rmxzx1dh0797a15: Sherman Lv9, M41A1 49, T-72 63, Merkava 65, Abrams 71, T-90M 73, Leopard 2 80, KF-51 82,
  // Abrams X 84 and their tier shields VI..X are V). Other unlock levels / tiers are I (interpolated between the seen ones).
  // Locked stats: Sherman 495/11/87, M41A1 3669/105/315, T-72 10025/228/439, Leopard 2 27252/620/543, Abrams X 27181/776/543 (V);
  // the rest I (log-interpolated). shape drives the procedural voxel silhouette in the hangar (A).
  const R = (id, name, lvl, tier, shape, st) => ({ id, name, unlock: lvl, tier, shape, lockedStats: st, locked: true, voxel: "r:" + id });
  D.tanks = [
    { id: "bt7", name: "BT-7", card: "cards/BT7.png", armor: 300, dmg: 7, fuel: 30, price: 0, upgBase: 245, upgStep: 15, voxel: "bt7", tier: 1 },
    { id: "panzer", name: "Panzer", card: "cards/Panzer.png", armor: 310, dmg: 9, fuel: 35, price: 700, upgBase: 260, upgStep: 15, voxel: "panzer", tier: 1 },
    Object.assign(R("sherman", "Sherman", 9, 1, "sherman", [495, 11, 87]), { card: "cards/Sherman.png" }),
    Object.assign(R("matilda", "Matilda", 12, 2, "matilda", [640, 14, 98]), { card: "cards/Matilda.png" }),
    Object.assign(R("panzer4", "Panzer IV", 15, 2, "panzer4", [760, 17, 110]), { card: "cards/PanzerIV.png" }),
    Object.assign(R("t34", "T-34", 18, 2, "t34", [900, 21, 122]), { card: "cards/T34.png" }),
    R("churchill", "Churchill", 20, 3, "churchill", [1060, 26, 135]),
    R("cromwell", "Cromwell", 23, 3, "cromwell", [1250, 31, 148]),
    R("tiger", "Tiger", 26, 3, "tiger", [1460, 38, 162]),
    R("chinu", "Chi-Nu", 29, 4, "chinu", [1700, 45, 177]),
    R("kv2", "KV-2", 32, 4, "kv2", [1960, 52, 192]),
    R("tiger2", "Tiger II", 35, 4, "tiger2", [2230, 60, 208]),
    R("t26e5", "T26E5", 38, 5, "t26e5", [2520, 69, 226]),
    R("is3", "IS-3", 40, 5, "is3", [2830, 79, 248]),
    R("type61", "Type 61", 43, 5, "type61", [3110, 88, 270]),
    R("centurion", "Centurion", 46, 5, "centurion", [3390, 96, 292]),
    R("m41a1", "M41A1", 49, 6, "m41a1", [3669, 105, 315]),
    R("t55", "T-55", 54, 7, "t55", [5100, 132, 350]),
    R("leopard", "Leopard", 57, 7, "leopard", [6500, 160, 380]),
    R("m60", "M60", 60, 7, "m60", [8200, 192, 410]),
    R("t72", "T-72", 63, 8, "t72", [10025, 228, 439]),
    R("merkava", "Merkava", 65, 8, "merkava", [11800, 268, 460]),
    R("mbt70", "MBT-70", 68, 8, "mbt70", [14000, 320, 480]),
    R("abrams", "Abrams", 71, 9, "abrams", [16500, 380, 500]),
    R("t90m", "T-90M", 73, 9, "t90m", [19000, 445, 515]),
    R("k2", "K2 Black", 77, 9, "k2", [22500, 520, 530]),
    R("leopard2", "Leopard 2", 80, 10, "leopard2", [27252, 620, 543]),
    R("kf51", "KF-51", 82, 10, "kf51", [27200, 700, 543]),
    R("abramsx", "Abrams X", 84, 10, "abramsx", [27181, 776, 543]),
  ];
  D.tanksTotal = 29; // V roster size
  D.upgradesPerStar = 5; // V (±1)
  D.maxTankUpgrades = 25; // A (5 stars)
  D.tankUpgradeCost = (t, k) => t.upgBase + t.upgStep * k; // k = upgrades already bought
  D.tankUpgradeGain = () => ({ armor: 5, fuel: 2 }); // verified flat gain per upgrade (progression.json tank_upg_gain)
  D.tankStats = function (t, ups) {
    let armor = t.armor, fuel = t.fuel;
    for (let k = 1; k <= ups; k++) { const g = D.tankUpgradeGain(k); armor += g.armor; fuel += g.fuel; }
    return { armor, dmg: t.dmg, fuel };
  };

  // --- Ammo (PlayerAmmoConfig / ProjectileCardsConfig) -------------------------------------------
  D.ammo = [
    { id: "ap", name: "Armor-Piercing", card: "cards/Shell_Single.png", info: "Deals high direct-hit damage, but no splash damage" },
    { id: "multi", name: "Multi Shell", card: "cards/Shell_Multi.png", locked: true },
    { id: "holy", name: "Holy Bomb", card: "cards/Shell_HolyBomb.png", locked: true },
    { id: "chicken", name: "Explosive Chicken", card: "cards/Shell_PeaceDove.png", locked: true },
    { id: "banana", name: "Banana Bomb", card: "cards/Shell_BananaBomb.png", locked: true },
    { id: "napalm", name: "Napalm Bomb", card: "cards/Shell_Incendiary.png", locked: true },
    { id: "guided", name: "Guided Shell", card: "cards/Shell_GuidedDrone.png", locked: true },
    { id: "mines", name: "Mines", card: "cards/Mine.png", locked: true },
    { id: "vampire", name: "Vampire", card: "cards/Shell_Vampire.png", locked: true },
  ];
  // AP damage by level: 34 (V), 36 (V), 39 (V +3), then +3/level (A)
  D.apDamage = [0, 34, 36, 39, 42, 45, 48, 51, 54, 57, 60];
  // Timers (s) to reach level L: L2 3 (V), L3 5 (V), ... L10 30 (V); between A
  D.apTimer = [0, 0, 3, 5, 8, 10, 13, 15, 20, 25, 30];
  // Coins to reach level L: L2 500 (V), L3 500 (REFUTED override of 750), later +250/step (A)
  D.apCoins = [0, 0, 500, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250];
  D.apCards = 5; // V CardsByStep
  D.apMaxLevel = 10;
  D.skipGems = (sec) => (sec <= 30 ? 2 : sec <= 60 ? 4 : 6); // V

  // --- Progression (progression.json) ------------------------------------------------------------
  D.xpPerLevel = 300; // V
  D.xpWin = 70; D.xpLoss = 20; // V
  D.battleCoins = (level, won) => (level <= 1 ? (won ? 150 : 75) : level <= 10 ? (won ? 300 : 150) : (won ? 360 : 180)); // V
  D.levelRewards = { 2: [400, 0], 3: [400, 10], 4: [400, 15], 5: [410, 15], 6: [410, 20], 7: [430, 25], 8: [430, 30], 9: [430, 10], 10: [440, 5] }; // V
  D.pvpUnlockLevel = 4; // V
  // Daily Wins track (I / CONFIRMED by runtime): appears after the mission-4 win; each win from mission 5 ticks a slot and opens its chest.
  D.dailyTrack = ["bronze", "bronze", "silver", "bronze", "bronze"];
  D.dailyFromMission = 5;
  D.chestCards = { bronze: 5, silver: 15 }; // V
  D.adFreeAfterMission = 6; // V (CONFIRMED)
  D.continueDelay = 2; // V UIConfig

  // --- Shop (shop.json) ---------------------------------------------------------------------------
  D.shop = {
    gems: [[30, "TRY 57.99"], [190, "TRY 294.99"], [450, "TRY 589.99"], [950, "TRY 1,179.99"], [2500, "TRY 2,949.99"], [5300, "TRY 5,909.99", true]],
    coins: [[0, 2, true], [75, 8], [300, 36], [1150, 145], [3800, 500], [8000, 1080]], // [gemCost, xWinReward, freeAd]
    wild: [[3, "FREE", true], [15, "TRY 60.99"], [100, "TRY 304.99"], [300, "TRY 609.99"], [700, "TRY 1,219.99"], [2000, "TRY 3,059.99", false, true]],
    freePerDay: 3,
    noAds: "TRY 294.99", adFreePass: "TRY 589.99",
  };

  D.version = "1.4.0.3 (148)";
  global.TB_DATA = D;
})(window);
