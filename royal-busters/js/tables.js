// Balance tables. Every value comes from ../spec/data (provenance in the trailing comment).
(function (G) {
  "use strict";
  const T = {
    // one board cell measures about 2.4 of the original's world units (aim dots: 0.7 units = 0.29 cell on screen)
    WORLD_PER_CELL: 2.4,
    cannon: {
      ballsPerShot: 5, burstInterval: 0.08, cooldown: 0.15, aimLimit: 53, returnTime: 0.2, // Cannon.json
      recoilDistance: 0.5, recoilScale: 0.12, recoilTime: 0.18, tickStep: 5,
      dotSpacing: 0.7, dotSpeed: 1, dotMinScale: 0.5, dotFade: 5,
      maxRay: 25, minReflectedRay: 6, safeRay: 20, maxBounces: 1,
    },
    ball: {
      radius: 0.27, speed0: 17, speed1: 19, gainPerHit: 0.1, minVertical: 0.18, skin: 0.01, seam: 0.05, // Ball.json
      maxBounces: 8, stuckTime: 8, stuckAngle: 1, sinkTime: 0.9, sinkSlide: 0.4,
      stretch: 1.1, squash: 0.8, squashTime: 0.04, hitSpin: 900, hitSpinTime: 0.6, maxRoll: 1440,
    },
    barrier: { speed: 1.5, tilt: 7, push: 0.14, wobble: 0.5, freq: 7 }, // MovingPlankView.json
    rotator: { speed: 110, reach: 0.95, thick: 0.36, hub: 0.3 }, // speed verified, arm size authored
    log: { feed: 0.14 }, // LogPillarView.json
    fx: {
      ring: 0.08, pop: 0.35, overshoot: 1.70158, // LevelSceneBuilder.spawnIntro
      nudge: 0.08, nudgeOut: 0.05, nudgeBack: 0.12, destroy: 0.18, // BlockVisualFeedback
      number: [[0, 1.31], [0.017, 1.05], [0.05, 1.02], [0.085, 0.97], [0.13, 0.97], [0.17, 1]],
      mesh: [[0, 1.08], [0.03, 1.06], [0.07, 0.97], [0.11, 1.01], [0.15, 1]],
      glow: [[0, 1], [0.05, 0.5], [0.1, 0.27], [0.15, 0.13], [0.25, 0]], glowMax: 0.3,
      bigShake: [0.16, 0.055, 0.35, 32], drillShake: [0.045, 0.22, 34], tntShake: 0.4,
      drill: { enter: 0.18, windup: 0.57, drill: 0.8, exit: 0.18, settle: 0.25 },
      glove: { enter: 0.3, hit: 0.3333, wall: 0.18, exit: 0.25 },
      tnt: { drop: 0.6, height: 5, scale: 2.5, recoil: 0.16, out: 0.075, back: 0.24, perCell: 0.065 },
      dim: 0.45, dimTime: 0.15,
    },
    lowBall: { at: 5, in: 0.25, hold: 1.2, out: 0.3, slow: 0.2, slowTime: 0.4 }, // LowBallWarning.json
    eco: {
      coins: 1000, lives: 5, lifeSec: 1800, refill: 900, win: 20, piggyWin: 100, piggyCap: 10000, piggyOpen: 5000,
      reviveBalls: 5, reviveBase: 900, reviveStep: 1000, grant: 2, lastLevel: 20, rateLevel: 5,
    },
    boosters: [ // DataBoosterSO.json
      { id: "unlimited", name: "Unlimited Ball", title: "UnlimitedBall", level: 5, price: 1500, text: "Shoot unlimited balls for a few seconds", seconds: 3 },
      { id: "drill", name: "Drill", title: "Drill", level: 8, price: 1800, text: "Destroy a whole column" },
      { id: "glove", name: "Glove", title: "Glove", level: 12, price: 1800, text: "Destroy a whole row" },
      { id: "tnt", name: "TNT", title: "TNT", level: 17, price: 2100, text: "Blast a 3x3 area" },
    ],
    obstacles: [ // ObsData.json
      { id: "barrier", name: "Moving Barrier", level: 4, text: "The moving barrier bounces every ball back" },
      { id: "chest", name: "Crown Chest", level: 7, text: "A mighty royal chest that won't break easily!" },
      { id: "rotator", name: "Rotator", level: 9, text: "Keep your aim true as this royal spinner redirects your shots!" },
      { id: "vault", name: "Royal Vault", level: 11, text: "Built to withstand a siege, this royal vault won't fall easily!" },
      { id: "log", name: "Log", level: 16, text: "Keep striking to saw through the log, one piece at a time!" },
      { id: "knight", name: "Moving Knight", level: 21, text: "" },
    ],
    // Stage layout in 1080x2400 design pixels
    stage: { W: 1080, H: 2400, left: 106, right: 973, top: 388, rowH: 99.4, bottom: 1680, lavaY: 1748, pivotX: 540, pivotY: 1970, muzzle: 190 },
    // Rendered colours: [rim, face, emblem]. Ids 0 5 15 16 1 22 23 6 sampled from captures, others keep the id's hue at the same saturation lift.
    fleur: {
      0: ["#1354ff", "#457aff", "#0a3fd6"], 1: ["#33363d", "#43474f", "#1b1d22"], 2: ["#1354ff", "#457aff", "#0a3fd6"], 3: ["#22a9f2", "#63cbff", "#0f83cc"],
      4: ["#1fc795", "#5fe6bd", "#0f9a70"], 5: ["#7313cc", "#9323e1", "#5c0bab"], 6: ["#a31f26", "#c43a3f", "#7c1018"], 7: ["#5f3920", "#7d5031", "#442411"],
      8: ["#87521f", "#a96d34", "#643810"], 9: ["#4fb51b", "#7ad63f", "#378a0c"], 10: ["#2fae43", "#5fd670", "#1c842e"], 11: ["#129645", "#36bb66", "#087031"],
      12: ["#9ad31d", "#c2ee4e", "#73a40c"], 13: ["#4a5064", "#686f86", "#343949"], 14: ["#97a1bb", "#bcc5da", "#737d99"], 15: ["#ff6d06", "#ff9225", "#ff5203"],
      16: ["#ffa209", "#ffd12e", "#f08200"], 17: ["#f7528a", "#ff83ab", "#d42c66"], 18: ["#e63a7d", "#f86aa0", "#b81d5b"], 19: ["#a43cf5", "#c26cff", "#7f1fcb"],
      20: ["#ff6b52", "#ff9480", "#db4430"], 22: ["#e41f22", "#f7403c", "#a80c12"], 23: ["#f2bd77", "#ffdb9f", "#d6964a"], 24: ["#e8d5c6", "#f8eadf", "#c4a893"],
      25: ["#f5c80a", "#ffe733", "#d69c00"],
    },
  };
  // Numbered blocks use the same material set; id 6 is recorded as a dark brick red.
  T.colors = function (id) { return T.fleur[id === undefined ? 0 : id] || T.fleur[0]; };
  T.layout = function (W, H) {
    const s = T.stage, cw = (s.right - s.left) / W, ch = s.rowH * 9 / W;
    return { W, H, cw, ch, ox: s.left, oy: s.top, X: (x) => s.left + x * cw, Y: (y) => s.top + y * ch, x: (px) => (px - s.left) / cw, y: (py) => (py - s.top) / ch };
  };
  T.track = function (current) { // UIWin formula, `current` = level already advanced by the win
    const list = T.obstacles;
    let i = list.findIndex((o) => o.level >= current);
    if (i < 0) return null;
    const start = i ? list[i - 1].level : 1;
    return { item: list[i], num: current - start, den: list[i].level - start };
  };
  G.RB_T = T;
})(typeof window !== "undefined" ? window : globalThis);
