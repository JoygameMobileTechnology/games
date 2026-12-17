// Numeric columns from the supplied pack. Only expand one 100-stage road at a time.
const LAST_STAGE = roadIndex.stages,
  limits = roadIndex.globals;
function inflateTable([keys, length, columns], composite = false) {
  const table = {};
  for (let i = 0; i < length; i++) {
    const entry = {};
    for (let j = 0; j < keys.length; j++) {
      const c = columns[j];
      entry[keys[j]] =
        c.length === length ? c[i] : c.length === 1 ? c[0] : c[0][c[1][i]];
    }
    table[composite ? entry[keys[0]] + "-" + entry[keys[1]] : entry[keys[0]]] =
      entry;
  }
  return table;
}
for (const [name, data] of Object.entries(catalog)) {
  D[name] = inflateTable(
    data,
    [
      "Equipment_level",
      "Card_pool",
      "Petlevel",
      "Skill_level",
      "Jobs_wakeup",
      "Pet_talent",
      "Pet_proficiency",
    ].includes(name),
  );
}
// Keep the complete battle profile only for the 900 linked trial enemies.
for (const u of Object.values(inflateTable(trialColumns)))
  Object.assign(D.Unit[u.id], u);
const [[slipId, skipSeconds], [gemId, skipCost]] = D.ConfigGlobal.accelerate_goods_effect;
function freeMalletId() {
  return Object.values(D.Fashion_mall).find(x => x.free).custom_reward[0];
}
let roadPack = 0;
function loadRoad(stage) {
  const pack = Math.ceil(stage / 100);
  if (roadPack === pack) return;
  const [waves, units] = JSON.parse(roadPacks[pack - 1]);
  D.Chapter1 = inflateTable([roadKeys[0], ...waves]);
  D.MainUnit1 = inflateTable([roadKeys[1], ...units]);
  for (const u of Object.values(D.MainUnit1)) {
    if (typeof u.hp === "string") {
      u.exactHP = u.hp;
      u.hp = Number(u.hp);
    }
    u.att = Number(u.att);
  }
  for (const w of Object.values(D.Chapter1)) {
    w.groups = [];
    w.count = 0;
    for (let k = 1; k <= 5; k++) {
      const entries = w["monster_refresh" + k];
      if (!entries?.length) continue;
      w.groups.push({ entries, interval: w.interval[k - 1] ?? w.interval[0] });
      w.count += entries.length;
    }
  }
  roadPack = pack;
}
loadRoad(1);
Object.assign(D.Jobs, D.Job_ascension);
const rewards = {},
  taskOrder = {},
  jobList = Object.values(D.Jobs),
  petList = Object.values(D.Pet);
for (const x of Object.values(D.Output)) (rewards[x.groupid] ??= []).push(x);
for (
  let id = 1, i = 1;
  id && D.Main_task[id] && !taskOrder[id];
  id = D.Main_task[id].next
)
  taskOrder[id] = i++;
taskOrder[0] = Infinity;
const skillShelf = [
  ...new Set(
    Object.values(D.Card_pool)
      .filter((t) => t.type === 1)
      .flatMap((t) =>
        t.group.flatMap(([group]) =>
          (rewards[group] || []).map((x) => Math.floor(x.item[0] / 10)),
        ),
      ),
  ),
];
const jobNames = [
  "Kiln keeper",
  "Slip runner",
  "Crucible knight",
  "Reed bow",
  "Incense witch",
  "Paw keeper",
  "Sun blade",
  "Hearth axe",
  "Sky hunter",
  "Sling hand",
  "Moon brush",
  "Torch bearer",
  "Horn caller",
  "Clay drummer",
  "Jade blade",
  "Jade cleaver",
  "Lotus hunter",
  "Stone singer",
  "Basin sage",
  "Firefly",
  "Reed caller",
  "Thunder drum",
  "Cobalt duelist",
  "Iron guardian",
  "Mist hawk",
  "Shard ranger",
  "Night weaver",
  "Light painter",
  "Beast herald",
  "Festival master",
  "Gilt blade",
  "Mountain king",
  "Daybreak",
  "Shooting star",
  "Void scribe",
  "Sun oracle",
  "Dragon chorus",
  "Sky conductor",
  "Sun paladin",
  "Obsidian knight",
  "Emerald archer",
  "Scarlet ranger",
  "Orbit reader",
  "Lantern sage",
  "Winter herald",
  "Golden bard",
];
const beastNames =
  "Pitcher Toad Flautist Vixen Coalclaw Noodle Peacock Snail Ram Gong Wren Puffer Tusk Bandit Wick Crane Bat Sentinel Cicada Carp Lion Otter Wasp Drummer Calico Beetle Tiger Owl Parasol Brushmane Mustang Hare Rooster Tortoise Dewwing Acorn".split(
    " ",
  );
const lordNames =
  "Sunmane Bastion Phoenix Moonveil Bellkeeper Ivory Tidecoil Stormcaller Furnace Basilisk General Nightclaw Stag Urchin Lobster Centaur Blossom Gargoyle Crocodile Lamplight Samurai Mantis Goldfin Eagle Fanbearer Bamboo Monkey Kraken Crystal Iguana".split(
    " ",
  );
const assignedModels = {
  3033: "Ash mite",
  3034: "Reed piper",
  3035: "Shard fin",
  3036: "Spark stork",
  3112: "Steam cup",
  3113: "Root stamp",
  3238: "Bellow king",
};
const monsters = {};
let minor = 0,
  elite = 48,
  chief = 36;
for (const [key, type] of Object.entries(roadIndex.models)) {
  if (assignedModels[key]) continue;
  const tileId = type === 3 ? minor++ : type === 4 ? elite++ : chief++;
  monsters[key] = "m" + tileId;
  assignedModels[key] =
    [...beastNames, ...lordNames][tileId] || "Obsidian " + tileId;
}
const jobIndex = (id) => jobList.findIndex((j) => j.id === id);
const jobArt = (id) =>
  id === 1001 ? "a0" : id === 1002 ? "v4" : "j" + (jobIndex(id) - 2);
const jobName = (id) => jobNames[jobIndex(id)];
const innate = () => D.Jobs[s.job].skill[0][1][0];
const later = () => (s.cleared >= 6 && !s.openingComplete) || mode === "full";
const canOpen = (id) => {
  if (mode === "full") return true;
  const g = D.NewFuncOpen[id];
  return (
    g &&
    s.level >= g.level &&
    (!g.taskId || taskOrder[s.task] > taskOrder[g.taskId]) &&
    s.cleared * 5 >= g.guankaId &&
    (!g.open_day || s.days >= g.open_day)
  );
};
const positions = (key) =>
  Object.values(D[key]).filter(
    (x) =>
      mode === "full" ||
      !x.condition ||
      x.condition.every(([type, v]) =>
        type === 3
          ? s.cleared * 5 >= v
          : type === 4 && v.includes(D.Jobs[s.job].type),
      ),
  ).length;
const deck = () =>
  [innate(), s.active, ...s.extra].slice(0, positions("Skill_pos"));
const paintedSpells = [
  [1004, "Gold spiral"],
  [1006, "Mist vortex"],
  [1007, "Flint shard"],
  [1005, "Binding knot"],
  [1008, "Jade fang"],
  [1009, "Clay breath"],
  [1011, "Sun rays"],
  [1014, "Briar stone"],
  [1015, "Jade storm"],
  [1012, "Ember rain"],
  [1019, "Heartfire"],
  [1036, "Jade ward"],
  [1020, "Three icicles"],
  [1023, "Fork lightning"],
  [1024, "Tidal flash"],
  [1044, "Cinder arc"],
  [1045, "Water arc"],
  [1046, "Gold arc"],
  [1021, "Violet cage"],
  [1022, "Bell hammer"],
  [1029, "Breaker"],
  [1047, "Final cut"],
  [1048, "Fox sisters"],
  [1049, "Cracked glaze"],
  [1050, "Lotus ward"],
  [1051, "Quicksand"],
  [1052, "Water spirit"],
  [1065, "Twin spears"],
  [1017, "Tide sword"],
  [1016, "Red bow"],
  [1018, "Sun staff"],
  [106501, "Jade horn"],
  [1053, "Sun blade"],
  [1054, "Magma axe"],
  [1055, "Frost bow"],
  [1056, "Bolt of gold"],
  [1057, "Moonfire"],
  [1058, "Dawn flare"],
  [1066, "Spirit call"],
  [1067, "Drum of dawn"],
];
const spellArt = new Map(paintedSpells.map(([id], i) => [id, "s" + i]));
const sealNames = new Map(paintedSpells);
const spellName = (id) => spells[id] || sealNames.get(id) || "Seal " + id;
const petIDs = [...new Set(petList.map((v) => v.unitId))];
const pressPals = new Set(
  Object.values(D.Card_pool)
    .filter((t) => t.type === 2)
    .flatMap((t) =>
      t.group.flatMap(([k]) =>
        rewards[k].map((r) => Math.floor(r.item[0] / 10)),
      ),
    ),
);
const visitors = petIDs.filter((id) => !pressPals.has(id));
// Optional local stand-in for the absent live event server. A visiting
// familiar occupies a real team slot, without adding ownership or spare copies.
function invitePal(id) {
  if (
    !canOpen(10) ||
    !positions("Pet_pos") ||
    !visitors.includes(id) ||
    s.pals[id]
  )
    return false;
  if (s.visitor) s.team = s.team.filter((k) => k !== s.visitor);
  s.visitor = s.visitor === id ? 0 : id;
  if (s.visitor) {
    s.team = s.team.slice(0, positions("Pet_pos") - 1);
    s.team.push(id);
  }
  return true;
}
const petOrder = petIDs
  .slice()
  .sort((a, b) => D.Pet[a].quality - D.Pet[b].quality || a - b);
const petArtIndex = (id) => petOrder.indexOf(D.Pet[id].unitId);
const petTile = (id) => {
  const i = petArtIndex(id);
  return i < 36 ? "t" + i : i === 108 ? "a13" : "m" + (i - 36);
};
const petTitles = [
  "Sprout Cinder Wisp Goldfin Ricecake Mossback Beam Petal Starflower Inkdrop Dusk Cream Persimmon Pebble Moonbell Raven Brasswing Paper Anchor Sunbeam Dumpling Mist Foam Glimmer Bellbird Cloudhoof Peony Lotus Acorn Snowcap Pearl Plum Mint Frost Stripe Cinnamon".split(
    " ",
  ),
  beastNames,
  [...lordNames, "Shade", "Berry", "Flask", "Bramble", "Skimmer", "Mortar"],
  ["Guardian"],
].flat();
const petName = (id) => {
  const i = petArtIndex(id);
  return (
    ["Little", "Dawn", "Sky", "Spirit"][Math.floor(i / 36)] + " " + petTitles[i]
  );
};
const stageName = (stage) => {
  let x = D.Chapter1[stage * 5];
  return x
    ? (x.level > 1 ? "Road " + x.level + " · " : "Normal　") +
        x.chapter +
        "-" +
        x.section
    : "Road " + stage;
};
function migrate() {
  s.crafts ??= {};
  s.wake ??= {};
  s.trials ??= {};
  s.job ??= D.ConfigGlobal.initial_job;
  s.extra ??= [];
  s.pals ??= {};
  s.team ??= [];
  s.petDraws ??= 0;
  s.temper ??= 0;
  s.started ??= Date.now();
  s.days = 1 + Math.floor((Date.now() - s.started) / 86400000);
  s.income ??= {
    online: { seconds: s.elapsed || 0, items: {} },
    offline: { seconds: 0, items: {} },
  };
  s.sweep ??= false;
  if (
    D.Main_task[s.goal]?.condition[0] === 20 ||
    (s.task === 16 && s.goal === 16)
  )
    progress(8);
  if (mode === "full") {
    s.wallet[1024] ??= 200000;
    s.wallet[1023] ??= 1;
    s.wallet[1022] ??= 20;
    for (const id of ids) s.skills[id] ??= [1, 9];
    for (const id of petIDs) if (D.Petlevel[id + "-1"]) s.pals[id] ??= [1, 12];
  }
  // The earlier release marked 1–6 as the terminal farming loop.
  if (
    !s.openingComplete &&
    !s.battle?.trial &&
    s.cleared === 6 &&
    s.battle?.stage === 6 &&
    s.battle.phase !== "victory"
  ) {
    s.battle = null;
    s.farm = false;
  }
  loadRoad(s.battle?.stage ?? Math.min(LAST_STAGE, s.cleared + 1));
}
function output(group) {
  const pool = rewards[group] || [];
  if (pool[0]?.probtype === 1)
    return pool.length ? [pick(pool.map((x) => [x.item, x.prob]))] : [];
  return pool
    .filter((x) => x.prob >= 10000 || rand("seed") * 10000 < x.prob)
    .map((x) => x.item);
}
function receive(id, count) {
  const k = Math.floor(id / 10);
  if (id % 10 === 1 && id >= 10011 && id < 20000 && D.Skill_level[k + "-1"])
    addCopy(s.skills, k, count);
  else if (id % 10 === 1 && D.Pet[k]) addCopy(s.pals, k, count);
  else grant(id, count);
}
function addCopy(group, id, n = 1) {
  if (!group[id]) group[id] = [1, -1];
  group[id][1] += n;
}
function pressQuote(type, n) {
  const offer = D.Card_pool_type[type].treasure.find(([count]) => count === n);
  if (!offer) return [0, Infinity];
  const [, [item, amount], level] = offer;
  const current = type === 1 ? tier() : petTier();
  if (current.level < level) return [0, Infinity];
  const t = Math.min(s.wallet[item] || 0, amount);
  return [t, (amount - t) * 20];
}
const petTier = () =>
  Object.values(D.Card_pool).find(
    (x) => x.type === 2 && (x.num > s.petDraws || !x.num),
  );
function openPals(n) {
  if (!canOpen(10)) return;
  const [tickets, cost] = pressQuote(2, n);
  if (cost > s.wallet[2]) return;
  const group = petTier();
  grant(1013, -tickets);
  grant(2, -cost);
  let pulls = [];
  for (let i = 0; i < n; i++) {
    let [item] = output(pick(group.group))[0],
      k = Math.floor(item / 10);
    addCopy(s.pals, k);
    pulls.push(k);
  }
  s.petDraws += n;
  progress(3, n, 2);
  save();
  return pulls;
}
function petData(id) {
  return D.Petlevel[id + "-" + (s.pals[id]?.[0] || 1)];
}
function equipPet(id) {
  if (!s.pals[id]) return;
  if (s.team.includes(id)) s.team = s.team.filter((x) => x !== id);
  else if (s.team.length < positions("Pet_pos")) s.team.push(id);
  else if (s.team.length) s.team[0] = id;
  if (!s.team.includes(s.visitor)) s.visitor = 0;
}
function enhancePets() {
  let count = 0;
  for (const [id, entry] of Object.entries(s.pals)) {
    let next;
    while (
      (next = D.Petlevel[id + "-" + (entry[0] + 1)]) &&
      next.expend?.[0][1] <= entry[1]
    ) {
      entry[1] -= next.expend[0][1];
      entry[0]++;
      count++;
    }
  }
  if (count) progress(14, count);
  return count;
}
// Explicit local progression bridge for missing server systems. The cost and
// multiplier are shown at purchase, never applied to enemy rows or stage IDs.
const temperCost = () => 50 + 5 * s.temper;
function temper(n) {
  let paid = 0;
  while (n-- > 0 && s.temper < 520 && s.wallet[1] >= temperCost()) {
    grant(1, -temperCost());
    s.temper++;
    paid++;
  }
  return paid;
}
const imprints = () => D.Jobs[s.job].passive_imprint?.flat() || [];
const engraving = (id, step = 0) =>
  D.Jobs_wakeup[id + "-" + ((s.wake[id] || 0) + step)];
const imprintCost = (id) => (engraving(id) || engraving(id, 1))?.cost;
function engrave(id) {
  if (!canOpen(60) || !s.awake || !imprints().includes(id)) return false;
  const entry = engraving(id, 1);
  const cost = imprintCost(id);
  if (!entry || !cost || !cost.every(([item, n]) => (s.wallet[item] || 0) >= n))
    return false;
  for (const [item, n] of cost) grant(item, -n);
  s.wake[id] = entry.level;
  return true;
}
function addAttribute(p, k, v) {
  const attr = D.Attribute[k]?.key;
  if (!attr) return;
  const key = attr.replace(/^id_/, "").replace(/(_base)?_add$/, "");
  if (key !== attr && typeof p[key] === "number") p[key] += pct(p[key], v);
  else if (key === "partner_dam") p.partner_dam_extra += v;
  else p[attr] = (p[attr] || 0) + v;
}
// Workshop practice is a local interpretation of proficiency awards.
const craftData = (k) => D.Pet_proficiency[k + "-" + (s.crafts[k]?.level || 1)];
function trainTeam() {
  for (const id of s.team)
    for (const [k] of D.Pet[id].talent || []) {
      const c = (s.crafts[k] ??= { level: 1, xp: 0 });
      c.xp += craftData(k).addexp;
      while (
        c.level < 100 &&
        D.Pet_proficiency[k + "-" + (c.level + 1)].exp <= c.xp
      )
        c.level++;
    }
}
function roadStats(p) {
  for (const k of Object.keys(s.crafts)) {
    const c = craftData(k);
    p.ownBP += c.own_attrs[0][1];
    p.power += c.power;
  }
  for (const id of Object.keys(s.pals)) {
    const entry = petData(id);
    p.ownBP += entry.ownEffect?.[0]?.[1] || 0;
    p.power += entry.power || D.Pet[id].power;
  }
  if (s.job !== 1001) {
    const job = D.Jobs[s.job],
      unit = D.Unit[job.model];
    for (const [skill, rank] of D.Jobs_fusion[s.job]?.skill || [])
      applyPassive(p, skill, rank);
    for (const id of s.awake ? imprints() : []) {
      const entry = engraving(id);
      if (!entry) continue;
      p.power += entry.power;
      for (const [k, v] of entry.value_plus) addAttribute(p, k, v);
    }
    if (unit) {
      p.att_range = unit.att_range;
      p.att_speed += unit.att_speed - D.ConfigGlobal.initial_attr.att_speed;
      p.double_hit += unit.double_hit;
      p.speed = unit.speed;
      p.att_dam = unit.att_dam;
    }
    for (const [level, [skill, rank]] of job.passive_skill || []) {
      if (s.level >= level) applyPassive(p, skill, rank);
    }
  }
  for (const id of s.team)
    for (const [skill, rank] of petData(id).equipEffect || [])
      applyPassive(p, skill, rank);
  const factor = 1.1 ** s.temper;
  for (const k of ["att", "hp", "def", "power"])
    p[k] = Math.floor(p[k] * factor);
}
function applyPassive(p, skill, rank) {
  const spec = D.Skill[skill],
    lv = D.Skill_level[skill + "-" + rank];
  p.power += lv?.power || 0;
  for (const [k, v] of lv?.ownEffect || []) {
    addAttribute(p, k, v);
  }
  for (const key of spec?.buffGroup || []) {
    const buff = D.Buff[key];
    const attr = D.Attribute[buff?.param1]?.key;
    if (buff?.action === "attrib" && attr && typeof p[attr] === "number")
      p[attr] += lv?.skillCoefficient?.[0] || Number(buff.param2) || 0;
  }
}
// The live settlement endpoint is unknown. Accumulate separate timed drops
// for manual collection without awarding them again on each page load.
const incomeReady = () =>
  s.income.online.seconds >= limits.online_reward_collecttime ||
  Object.keys(s.income.offline.items).length > 0;
function roadTime(seconds, offline = false) {
  if (s.openingComplete || s.cleared < 6 || b.practice || b.trial) return;
  const kind = offline ? "offline" : "online",
    prefix = kind + "_reward",
    bank = s.income[kind];
  const before = bank.seconds;
  bank.seconds = Math.min(limits[prefix + "_maxtime"], before + seconds);
  if (Math.floor(before) === Math.floor(bank.seconds)) return;
  const w = D.Chapter1[b.row];
  const add = (id, n) => (bank.items[id] = (bank.items[id] || 0) + n);
  for (const type of [1, 2]) {
    const name = prefix + type,
      step = limits[name + "_time"];
    const events = Math.floor(bank.seconds / step) - Math.floor(before / step);
    if (!events) continue;
    for (const [key, count] of w[name] || []) {
      if (type === 1) add(key, count * events);
      else
        for (let j = 0; j < count * events; j++)
          for (const [id, n] of output(key)) add(id, n);
    }
  }
}
function collectIncome() {
  let items = [];
  for (const [key, bank] of Object.entries(s.income)) {
    if (key === "online" && bank.seconds < limits.online_reward_collecttime)
      continue;
    for (const [id, n] of Object.entries(bank.items)) {
      receive(+id, n);
      items.push([+id, n]);
    }
    bank.seconds = 0;
    bank.items = {};
  }
  save();
  return items;
}
function batchSize() {
  return canOpen(25)
    ? limits.batch_auto_open_box.findLast(([level]) => level <= s.kiln)[1]
    : 1;
}
function autoFire() {
  if (!s.sweep || b.practice || s.bag.length || !canOpen(24)) return;
  const count = Math.min(s.wallet[1001], batchSize());
  if (!count) {
    s.sweep = false;
    save();
    event("sweep", 0);
    return;
  }
  const old = s.level;
  for (let i = 0; i < count; i++) {
    let g = fire();
    if (!s.wear[g.part] || s.wear[g.part].power < g.power) equip();
    if (s.bag.length) sell();
  }
  event("sweep", count, old);
}
function trialData(type, n) {
  const entries =
    type === 2
      ? [D.Coin_chapter[n]]
      : Array.from(
          { length: 5 },
          (_, i) => D.Diamond_chapter[(n - 1) * 5 + i + 1],
        );
  if (!entries[0]) return;
  return {
    type,
    n,
    time: entries[0].time,
    map: entries[0].map,
    groups: entries.map((w) => ({
      entries: w.monster_refresh1,
      interval: w.interval[0],
    })),
    reward: entries.at(-1).reward,
  };
}
function stageData() {
  return b.trial || D.Chapter1[b.row];
}
function attachTrial() {
  if (!b.trial) return;
  // JSON serialized the old NaN timer as null. Preserve all finite saves.
  for (const actor of [b.hero, ...b.foes])
    if (!Number.isFinite(actor.stun)) actor.stun = 0;
  for (const group of b.trial.groups)
    for (const [id] of group.entries) {
      const u = D.Unit[id];
      // Share the complete immutable profile. Convert exact decimal strings
      // only for the simulation, without mutating the catalog.
      D.MainUnit1[id] = Object.create(u, {
        hp: {value: Number(u.hp), enumerable: true},
        att: {value: Number(u.att), enumerable: true},
        def: {value: Number(u.def), enumerable: true},
      });
      monsters[u.model] ??=
        b.trial.type === 2 ? "m68" : "m" + (66 + u.model - 32101);
      enemyArt[u.model] = 10;
    }
}
function beginTrial(type) {
  if (
    ![2, 3].includes(type) ||
    !canOpen(type + 1) ||
    b.trial ||
    b.practice ||
    b.phase !== "fight"
  )
    return false;
  const n = Math.min(150, (s.trials[type] || 0) + 1),
    trial = trialData(type, n);
  if (!trial) return false;
  s.returnRoad = b;
  b = arena(b.stage, true);
  b.trial = trial;
  b.timer = trial.time;
  attachTrial();
  save();
  return true;
}
function endTrial(won) {
  const { type, n, reward } = b.trial;
  b = s.returnRoad;
  delete s.returnRoad;
  if (won) {
    const fresh = n > (s.trials[type] || 0);
    if (fresh) {
      s.trials[type] = n;
      for (const [id, count] of reward || []) receive(id, count);
    }
    progress(21, 1, type);
    progress(11, 1, type);
    if (!fresh) {
      save();
      event("trialEnd", []);
      return;
    }
  }
  save();
  event("trialEnd", won ? reward : undefined);
}
// Resolve the observed numeric action vocabulary. Secondary chaining, stacking
// and trigger probabilities beyond the opening spells are local estimates.
function effectsOf(id) {
  const v = D.Skill[id],
    seen = new Set(),
    effects = [];
  function visit(k) {
    const e = D.Skilleffcet[k];
    if (!e || seen.has(k)) return;
    seen.add(k);
    effects.push(e);
    for (const j of e.skillEffect || []) visit(j);
  }
  for (const k of [...(v.skillEffect1 || []), ...(v.skillEffect2 || [])])
    visit(k);
  return effects;
}
// Skilleffcet.checkBuff groups share a roll. Coefficient slots start at one.
// Keep unconditional effects off the calibrated opening RNG stream.
function effectParams(e, values, roll = combatRoll) {
  const selected = [];
  for (const [group, rate] of e.buffRate || []) {
    if (rate < 1 && Math.floor(roll() * 10000) > Math.round(rate * 10000)) continue;
    for (const [i, [g, key, , seconds]] of (e.buffGroup || []).entries())
      if (group === g)
        selected.push([key, seconds, values[(e.skillPar?.[i] ?? 1) - 1] ?? 10000]);
  }
  return selected;
}
// Persist per-ID stacks. A new mutex-3 stack refreshes all durations and
// evicts the oldest at add_max, even if its coefficient was different.
function addTimed(owner, slot, key, buff, value, until) {
  const book = (owner[slot] ??= {});
  const entries = (book[key]?.entries || []).filter(x => x.until > b.time);
  let same = entries.find(x => x.id === buff.id);
  if (!same) entries.push(same = {id:buff.id, values:[]});
  same.until = until;
  if (buff.mutex !== 3) same.values.length = 0;
  same.values.push(value);
  if (buff.add_max > 0)
    same.values.splice(0, Math.max(0, same.values.length - buff.add_max));
  book[key] = {entries, until: Math.max(...entries.map(x => x.until))};
}
function timedAmount(entry) {
  if (!entry.entries) return entry.amount;
  let value = 0;
  for (const row of entry.entries)
    if (row.until > b.time) for (const v of row.values) value += v;
  return value;
}
function effectEnd(seconds) {
  return seconds < 0 ? Number.MAX_SAFE_INTEGER : b.time + seconds;
}
function extendCast(id, targets) {
  const v = D.Skill[id],
    effects = effectsOf(id),
    values = levelData(id)?.skillCoefficient || [];
  const max = v.targetType?.[2] || targets.length;
  const field = effects
    .flatMap((e) => e.trapId || [])
    .map((k) => D.Trap[k])
    .find(Boolean);
  const pattern =
    field?.execute ||
    effects.find((e) => e.execute && e.targetType?.[0] !== 1)?.execute;
  const repeats = pattern
    ? Math.round(pattern[1] / pattern[0])
    : v.releaseInterval && v.releaseTime >= v.releaseInterval
      ? 1 + Math.floor(v.releaseTime / v.releaseInterval)
      : 1;
  let summon = false;
  for (const e of effects) {
    const self = [
      ...(e.buffGroup2 || []).map(([k,t]) => [k,t,values[(e.skillPar?.[0] ?? 1)-1] ?? 10000]),
      ...(e.targetType?.[0] === 1
        ? effectParams(e, values)
        : []),
    ];
    for (const [k, seconds, value] of self) {
      const buff = D.Buff[k];
      if (!buff) continue;
      const h = b.hero,
        until = effectEnd(seconds);
      if (buff.action === "attrib") {
        const key = D.Attribute[buff.param1]?.key;
        if (key)
          addTimed(h, "boost", key, buff, value, until);
      }
      if (buff.action === "not_get_damage") h.immune = until;
      if (buff.action === "shield") {
        h.shield = pct(h.max, value);
        h.shieldEnd = until;
      }
      if (buff.action === "skill_value" && buff.param3 === 1002) {
        h.heal = pct(h.max, value);
        h.healEnd = until + (e.execute?.[1] || 0);
        h.nextHeal = b.time;
      }
      if (buff.action === "call_unit") {
        summon = true;
        b.summon = { id, end: until, at: b.time, count: id === 1048 ? 3 : 1 };
      }
    }
  }
  if (!summon) {
    for (let n = 0; n < repeats; n++)
      for (const target of targets.slice(0, max)) {
        wind(b.hero, target, id, n * (pattern?.[0] || v.releaseInterval));
      }
  }
  if (field)
    b.field = {
      x: targets[0].x,
      y: targets[0].y,
      until: b.time + field.duration,
    };
}
const pct = (base, v) => Math.floor((base * (v || 0)) / 10000);
// Resolve each target once so damage and control share the same group roll.
function resolveHit(id) {
  const values = levelData(id)?.skillCoefficient || [];
  const hits = [];
  let damage = null;
  for (const e of effectsOf(id)) {
    if (e.targetType?.[0] === 1) continue;
    const params = effectParams(e, values);
    for (const key of e.trapId || []) {
      const field = D.Trap[key];
      const coefficient = values[(e.skillPar?.[0] ?? 1) - 1] ?? 10000;
      for (const [buff, time] of field?.buffId || [])
        params.push([buff, time, coefficient]);
    }
    for (const [key, seconds, value] of params) {
      if (key === 10001) damage ??= value;
      else hits.push([key, seconds, value]);
    }
  }
  return {damage, hits};
}
function hitEffects(hits, target) {
    for (const [k, seconds, value] of hits) {
      if (
        D.MainUnit1[target.id].passiveSkills?.some((id) =>
          D.Skill[id]?.buffGroup?.some(
            (key) =>
              D.Buff[key]?.action === "ignore_buff" &&
              D.Buff[key].param5?.includes(k),
          ),
        )
      )
        continue;
      const buff = D.Buff[k];
      if (!buff) continue;
      if (["ban_act", "bound", "dizz"].includes(buff.action))
        target.stun = Math.max(target.stun, seconds);
      if (buff.action === "trap") {
        const field = D.Trap[buff.param1];
        if (field) {
          b.field = {
            x: target.x,
            y: target.y,
            until: b.time + field.duration,
          };
          target.stun = Math.max(target.stun, value / 100);
        }
      }
      if (
        buff.action === "direct_kill" &&
        target.hp <= pct(target.max, value)
      )
        target.hp = 0;
      if (buff.action === "attrib") {
        const key = D.Attribute[buff.param1]?.key;
        if (key)
          addTimed(target, "debuff", key, buff, value, effectEnd(seconds));
      }
    }
}
function reduction(u, key) {
  const entry = u.debuff?.[key];
  return entry && entry.until > b.time ? timedAmount(entry) : 0;
}
