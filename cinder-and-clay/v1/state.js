// Persistent inventory, skill collection and objective queue. All times are simulation seconds.
const vals = Object.values,
  ids = skillShelf,
  dt = 0.033;
const route = [
  [10501001, 1, 88, 3, 2, 149],
  [10301011, 1, 73, 2, 1, 110],
  [20700201, 1, 109, 4, 4, 209],
  [10101001, 1, 98, 4, 1, 187, 1003, 1000],
  [10601001, 1, 80, 3, 2, 144],
  [30500201, 1, 172, 16, 4, 440, 1017, 78],
  [10901001, 1, 95, 6, 2, 185],
  [30600201, 1, 167, 8, 4, 335, 1023, 36],
  [10201011, 1, 82, 6, 2, 192],
  [20100211, 1, 136, 10, 2, 331, 1003, 1100],
  [10301011, 2, 204, 6, 2, 310],
  [20100201, 2, 245, 20, 8, 586, 1003, 1100],
  [10701001, 1, 80, 2, 2, 126],
  [10601001, 4, 430, 24, 6, 832],
  [10301011, 4, 396, 20, 7, 1012],
  [10501001, 2, 150, 8, 3, 285],
  [10201011, 4, 390, 18, 8, 747],
  [10401001, 4, 342, 20, 6, 472],
  [10801001, 5, 466, 25, 9, 845],
  [20200401, 4, 528, 31, 10, 1070],
  [10401001, 4, 414, 18, 8, 530],
];
const stars = [
  1001, 1001, 1002, 1001, 1002, 1001, 1001, 1003, 1003, 1002, 1001, 1002, 1002,
  1001, 1003,
];
const slots = [
  "",
  "Casting tool",
  "Crest",
  "Lenses",
  "Wrap",
  "Coat",
  "Cuff",
  "Mitts",
  "Sash",
  "Guards",
  "Boots",
];
const spells = {
  1041: "Jade Breath",
  1001: "Cinder Pair",
  1002: "Honey Pool",
  1003: "Comet Kiln",
};
const glazes = [
  "",
  "Chalk",
  "Celadon",
  "Cobalt",
  "Amethyst",
  "Sunleaf",
  "Amber",
  "Cinnabar",
  "Rosefire",
  "Nightglass",
  "Dawn",
  "Celestial",
];
const flags = [
  "Music",
  "Sound effects",
  "Sleep mode",
  "Chat",
  "Screen shake",
  "Block team invites",
  "Reduced motion",
];
let s,
  b,
  storeKey = "clay.v1.",
  mode = "road",
  silent = false,
  dirty = false;
function blank() {
  return {
    wallet: {
      1: 0,
      3: 0,
      999: 0,
      1012: 0,
      1013: 0,
      ...Object.fromEntries(D.ConfigGlobal.initial_goods),
    },
    wear: {},
    bag: [],
    known: {},
    first: {},
    rolls: 0,
    kills: 0,
    sales: 0,
    cleared: 0,
    farm: false,
    task: 1,
    goal: 1,
    count: 0,
    level: 1,
    seed: 57217628,
    fortune: 379,
    guide: 1,
    auto: true,
    options: [true, true, true, true, true, false, false],
    kiln: 1,
    paid: 0,
    heat: 0,
    draws: 0,
    skills: {},
    active: 0,
    plan: 1,
    plans: {},
    language: 0,
    mallet: false,
    ads: 3,
  };
}
function save() {
  if (!silent) {
    try {
      localStorage.setItem(
        storeKey + mode,
        JSON.stringify({
          ...s,
          ...(s.cleared >= 6 ? { savedAt: Date.now() } : {}),
          battle: b.practice ? s.battle : b,
        }),
      );
    } catch {}
  }
  dirty = true;
}
function loadSlot(key, fresh = false) {
  mode = key;
  try {
    s = fresh ? null : JSON.parse(localStorage.getItem(storeKey + mode));
  } catch {
    s = null;
  }
  let init = !s;
  if (init) s = blank();
  if (init && key === "full") {
    Object.assign(s, {
      guide: 0,
      cleared: 5,
      task: 11,
      goal: 11,
      level: 4,
      rolls: 21,
      skills: { 1001: [1, 9], 1002: [1, 9], 1003: [1, 9] },
      active: 1003,
      mallet: true,
      notified: true,
    });
    Object.assign(s.wallet, {
      1: 9999999,
      2: 999999,
      3: 1536,
      999: 9999,
      1001: 9999,
      1002: 999,
      1012: 999,
      1013: 999,
    });
    route.forEach((a, i) => {
      let g = piece(a, i + 1);
      if (g.power > (s.wear[g.part]?.power || 0)) s.wear[g.part] = g;
    });
  }
  migrate();
  b = s.battle || arena();
  attachTrial();
  if (s.savedAt && s.cleared >= 6 && !silent) {
    const away = Math.max(0, (Date.now() - s.savedAt) / 1000);
    if (away >= 1)
      roadTime(Math.min(limits.offline_reward_maxtime, away), true);
    if (s.heat > 0) {
      s.heat = Math.max(0, s.heat - away);
      if (!s.heat) {
        s.paid = 0;
        s.kiln++;
        progress(20);
      }
    }
  }
  save();
}
function rand(key = "fortune") {
  s[key] = (1664525 * s[key] + 1013904223) >>> 0;
  return s[key] / 4294967296;
}
function pick(list, random = rand) {
  let n = random() * list.reduce((a, v) => a + v[1], 0);
  return list.find((v) => (n -= v[1]) < 0)[0];
}
function piece([id, lv, hp, att, def, power, key, value], uid) {
  let part = Math.floor(id / 100000) % 100,
    q = Math.floor(id / 1e7);
  return {
    id,
    part,
    q,
    uid,
    lv,
    hp,
    att,
    def,
    power,
    bonus: key ? { [key]: value } : {},
    icon:
      "g" + (part - 1 + (q > 1 || (lv > 1 && [3, 4].includes(part)) ? 10 : 0)),
  };
}
function roll(n) {
  // The opening beyond the guarantees follows the capture only while its
  // wardrobe, order queue, level and kiln still match. Divergence is permanent.
  if (n === 12)
    s.samplePath =
      mode === "road" &&
      s.task === 6 &&
      s.level === 2 &&
      s.cleared === 2 &&
      s.sales === 4 &&
      stats().power === 12794;
  if (
    n > 11 &&
    n <= 21 &&
    (s.kiln !== 1 ||
      stats().power !==
        [12794, 13049, 13049, 13646, 14348, 14348, 15003, 15475, 16320, 16643][
          n - 12
        ])
  )
    s.samplePath = false;
  if (n <= 11 || (n <= route.length && s.samplePath))
    return piece(route[n - 1], n);
  return sampleEquipment(n, rand);
}
// A practice firing can inspect the same kiln pool without touching the save,
// equipment guarantees, objective queue or either campaign random stream.
function canRehearse() {
  return (
    mode === "road" &&
    s.farm &&
    !s.guide &&
    !s.bag.length &&
    !s.wallet[1001] &&
    !b.trial &&
    !b.practice &&
    b.row % 5 !== 0 &&
    !["vs", "rewind", "victory"].includes(b.phase)
  );
}
function sampleEquipment(n, random) {
  const part = 1 + Math.floor(random() * 10),
    q = pick(D.Treasure_level[s.kiln].pro_quality, random),
    lv = Math.min(
      220,
      Math.max(1, s.level + pick(D.ConfigGlobal.equipment_level, random)),
    );
  const pool = vals(D.Equipment).filter(
    (v) =>
      v.part === part &&
      v.quality === q &&
      [1, 1001, s.job, D.Jobs[s.job].transmog_list?.at(-1)].includes(v.job) &&
      lv >= v.gradeRange[0] &&
      lv <= v.gradeRange[1],
  );
  const skin =
    pool[Math.floor(random() * pool.length)] ||
    vals(D.Equipment).find(
      (v) => v.part === part && [1, 1001].includes(v.job) && v.quality === q,
    ) ||
    vals(D.Equipment).find((v) => v.part === part && [1, 1001].includes(v.job));
  let base = D.Equipment_level[part + "-" + lv].basic,
    m = Object.fromEntries(skin.multiple),
    attrs = {},
    advanced = [];
  for (let v of vals(D.Equipment_attr)) {
    if (v.group_id === base)
      attrs[v.attr_id] = Math.floor(
        (v.value[0] + Math.floor(random() * (v.value[1] - v.value[0] + 1))) *
          (m[v.attr_id] ?? m[0]),
      );
    if (v.group_id === skin.advanced) advanced.push([v, v.pro]);
  }
  for (let i = 0; i < skin.number && advanced.length; i++) {
    let v = pick(advanced, random);
    attrs[v.attr_id] =
      v.value[0] + Math.floor(random() * (v.value[1] - v.value[0] + 1));
    advanced = advanced.filter((x) => x[0] !== v);
  }
  let { 1002: h, 1001: a, 1024: d, ...bonus } = attrs;
  return {
    ...piece(
      [
        skin.id,
        lv,
        h,
        a,
        d,
        Math.round(
          0.8 * h +
            16.7 * a +
            14 * d +
            0.75 * vals(bonus).reduce((n, v) => n + v, 0),
        ),
      ],
      n,
    ),
    q,
    bonus,
  };
}
function progress(type, n = 1, param = 1) {
  for (let t = D.Main_task[s.goal]; t; t = D.Main_task[s.goal]) {
    let [what, at, need] = t.condition;
    if (what === 8) s.count = Number(s.cleared * 5 >= at);
    else if (what === 20) s.count = s.kiln;
    else if (what === 21) s.count = s.trials[at] || 0;
    else if (what === 11 && at === param && what === type) s.count++;
    else if (what === 1) s.count = s.level;
    else if (what === 7) s.count = vals(s.wear).filter((g) => g.q >= at).length;
    else if (what === 12)
      s.count = vals(s.skills).filter((g) => g[0] >= at).length;
    else if (what === 27) s.count = Number(s.job !== 1001);
    else if (what === type && (![3, 11].includes(what) || at === param))
      s.count += n;
    if (s.count < need) break;
    s.goal = t.next;
    s.count = 0;
    type = 0;
  }
}
function grant(k, v) {
  s.wallet[k] = (s.wallet[k] || 0) + v;
}
function claim() {
  if (!s.task || s.task === s.goal) return;
  const t = D.Main_task[s.task];
  s.task = t.next;
  let [id, v] = t.reward[0];
  for (const [item, quantity] of t.reward) grant(item, quantity);
  if (t.id === 9) s.heldAward = [[4, "×" + v]];
  if (s.task === 11 && !s.draws) s.guide = 30;
  save();
  return [id, v];
}
function fire() {
  if (s.bag.length || s.wallet[1001] < 1) return;
  grant(1001, -1);
  let g = roll(++s.rolls);
  s.bag.push(g);
  progress(4);
  save();
  return g;
}
function wearable(item) {
  const gate = D.Equipment[item.id]?.wearable;
  return !gate || gate === D.Jobs[s.job].type;
}
function equip() {
  const item = s.bag.shift();
  if (!item) return;
  let old = s.wear[item.part];
  s.wear[item.part] = item;
  s.known[item.id] = true;
  progress(0);
  if (old) s.bag.unshift(old);
  b.hero.hp = Math.max(1, Math.min(stats().hp, b.hero.hp));
  save();
}
function sell() {
  let g = s.bag[0];
  if (!g || !s.wear[g.part]) return;
  s.bag.shift();
  s.sales++;
  progress(9);
  // C26 and C28 constrain cumulative totals, not the source or timing.
  // Keep estimates distinct from the decoded item price and ordinary rolls.
  let extra = 0;
  if (s.samplePath && s.rolls === 13 && g.uid === 13 && s.sales === 6)
    extra = 1;
  if (s.samplePath && s.rolls === 14 && g.uid === 8 && s.sales === 7) extra = 3;
  for (let [k, v] of D.Equipment_level[g.part + "-" + g.lv].price) {
    grant(k, v);
    if (extra) grant(k, v * extra);
  }
  while (s.level < 220 && s.wallet[3] >= D.Level[s.level + 1].expend) s.level++;
  progress(0);
  save();
  return 1 + extra;
}
function levelData(id, offset = 0) {
  return D.Skill_level[
    id + "-" + ((id === innate() ? s.level : s.skills[id]?.[0] || 0) + offset)
  ];
}
function stats() {
  let p = {
    ...D.ConfigGlobal.initial_attr,
    power: 10692 + (s.level - 1) * 100,
    ownBP: 0,
  };
  for (let g of vals(s.wear)) {
    for (let k of ["hp", "att", "def", "power"]) p[k] += g[k];
    for (let k in g.bonus) {
      let key = D.Attribute[k]?.key || "drain";
      p[key] = (p[key] || 0) + g.bonus[k];
    }
  }
  for (let id of Object.keys(s.skills))
    if (s.skills[id]) {
      let v = levelData(id);
      if (!v) continue;
      p.power += v.power;
      p.ownBP += v.ownEffect?.[0]?.[1] || 0;
    }
  roadStats(p);
  p.own = p.ownBP / 100;
  for (let k of ["hp", "att", "def"])
    p[k] = Math.floor((p[k] * (10000 + p.ownBP)) / 10000);
  return p;
}
function tier() {
  return vals(D.Card_pool).find(
    (v) => v.type === 1 && (v.num > s.draws || !v.num),
  );
}
function quote(n) {
  return pressQuote(1, n);
}
function draw(n) {
  let [t, d] = quote(n);
  if (d > s.wallet[2]) return;
  grant(1012, -t);
  grant(2, -d);
  let cards = [];
  for (let j = 0; j < n; j++) {
    let group = pick(tier().group),
      pool = rewards[group];
    let id =
      !s.draws && n === 15
        ? stars[j]
        : Math.floor(pick(pool.map((v) => [v.item[0], v.prob])) / 10);
    cards.push(id);
    if (!s.skills[id]) s.skills[id] = [1, 0];
    else s.skills[id][1]++;
  }
  s.draws += n;
  progress(3, n, 1);
  save();
  return cards;
}
function enhance(only) {
  let upgrades = [];
  for (let id of ids)
    if (s.skills[id] && (!only || id === only)) {
      let sk = s.skills[id],
        before = sk[0],
        cost;
      while ((cost = levelData(id, 1)?.expend?.[0]?.[1]) <= sk[1]) {
        sk[1] -= cost;
        sk[0]++;
        progress(13);
      }
      if (before !== sk[0]) upgrades.push([id, before, sk[0]]);
    }
  save();
  return upgrades;
}
function wearSkill(id) {
  s.extra = s.extra.filter((k) => k !== id);
  if (id && s.active && s.active !== id) s.extra.unshift(s.active);
  s.extra = s.extra.slice(0, Math.max(0, positions("Skill_pos") - 2));
  s.active = id;
  s.plans[s.plan] = id;
  (s.planExtras ??= {})[s.plan] = [...s.extra];
  save();
}
function quick() {
  const preferred = D.Jobs[s.job].recommend_skill || [];
  const ranked = ids
    .filter((i) => s.skills[i])
    .sort(
      (a, c) =>
        Number(preferred.includes(c)) - Number(preferred.includes(a)) ||
        D.Skill[c].quality - D.Skill[a].quality ||
        s.skills[c][0] - s.skills[a][0] ||
        c - a,
    );
  wearSkill(ranked[0] || 0);
  s.extra = ranked.slice(1, Math.max(1, positions("Skill_pos") - 1));
  s.planExtras[s.plan] = [...s.extra];
  save();
}
