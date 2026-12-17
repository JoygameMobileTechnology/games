// Actors are projected into 360 logical units. Simulate input and animations on one fixed clock.
let event = () => {};
function actor(uid, id, x, y, hp) {
  return {
    uid,
    id,
    x,
    y,
    hp,
    trail: hp,
    max: hp,
    cd: 0,
    hit: 0,
    pose: 0,
    age: 0,
    stun: 0,
  };
}
function arena(
  stage = Math.min(LAST_STAGE, s.cleared + 1),
  boss = false,
  practice = false,
) {
  loadRoad(stage);
  const bossWave = D.Chapter1[stage * 5];
  return {
    stage,
    row: (stage - 1) * 5 + (boss ? 5 : 1),
    hero: actor(0, 0, -12, 0, stats().hp),
    practice,
    foes: [],
    shots: [],
    fx: [],
    charge: {},
    timer: practice ? 120 : bossWave.time,
    time: 0,
    walk: b?.walk || 0,
    spawn: 0,
    age: 0,
    phase: "fight",
    left: 0,
  };
}
function phase(name, time) {
  // A change of encounter retires all damage sources, including delayed casts.
  for (const shot of b.shots)
    if (shot.wait <= 0) fx("cinder", shot, shot.spell, 0.24);
  b.shots.length = 0;
  b.phase = name;
  b.left = time;
  b.duration = time;
  event(name);
  save();
}
// The captured route stops before the sixth win. Keep the local clear
// available as a farm until the player explicitly enters the extension.
function continueRoad() {
  if (
    !s.openingComplete ||
    b.stage !== 6 ||
    b.trial ||
    b.practice ||
    b.phase === "victory"
  )
    return false;
  delete s.openingComplete;
  s.farm = false;
  b = arena(7);
  save();
  return true;
}
function challenge() {
  if (
    b.trial ||
    b.practice ||
    s.openingComplete ||
    s.cleared >= LAST_STAGE ||
    b.phase === "victory" ||
    b.phase === "vs"
  )
    return;
  phase("vs", 2.02);
}
const hitSpacing = 0.085;
const hitRadius = 90;
function fx(kind, u, value, life = 1) {
  const mark = { kind, x: u.x, y: u.y, life, value, t: 0 };
  if (kind === "number") {
    mark.model = u.id ? D.MainUnit1[u.id].model : 1001;
    const recent = b.fx.filter(
      (v) => v.kind === "number" && Math.abs(u.x - v.x) < hitRadius,
    );
    for (const v of recent) mark.t = Math.min(mark.t, v.t - hitSpacing);
  }
  b.fx.push(mark);
}
function spawn() {
  const w = stageData(),
    group = w.groups[b.group || 0];
  const [id, lane] = group.entries[b.spawn++],
    m = D.MainUnit1[id],
    point = D.Map[w.map].points.find((p) => p[0] === lane);
  const u = actor(
    b.spawn,
    id,
    point[1] / 2,
    (160 - point[2]) * 0.56,
    b.practice ? 1e8 : m.hp,
  );
  const ability = b.trial && D.Skill[m.skills?.[0]];
  if (ability?.action === "thief_normal2") u.cd = firstCharge(ability, 10000);
  u.point = lane;
  u.group = b.group || 0;
  b.foes.push(u);
  // Speech uses a separate stream. The two dialogue columns come from MainUnit.
  const pool = m.dialogue_list?.[0]?.slice(2);
  if (!b.practice && pool?.length && (!b.speech || b.speech.until < b.time)) {
    b.voiceSeed =
      (Math.imul(b.voiceSeed ?? s.kills * 193 + b.row, 1664525) +
        1013904223) >>>
      0;
    if (b.voiceSeed / 4294967296 < (m.dialogue?.[0]?.[4] || 0)) {
      b.speech = {
        id: pool[b.voiceSeed % pool.length],
        uid: u.uid,
        start: b.time + 0.5,
        until: b.time + 3.05,
      };
    }
  }
  event("spawn");
}
function reward(u) {
  if (b.trial) return;
  let m = D.MainUnit1[u.id];
  s.kills++;
  if (s.team.length) trainTeam();
  progress(16);
  const drop = (groups) => {
    for (const [key, count] of groups || [])
      for (let i = 0; i < count; i++) {
        for (const [id, v] of output(key)) {
          receive(id, v);
          event("drop", id, u);
        }
      }
  };
  drop(m.kill_reward);
  if (!s.first[u.id]) {
    s.first[u.id] = true;
    drop(m.first_kill_reward);
  }
  event("progress");
  if (b.row % 5 === 0) {
    s.cleared = Math.max(s.cleared, b.stage);
    if (mode === "road" && b.stage === 6) s.openingComplete = true;
    s.farm = !!s.openingComplete || s.cleared === LAST_STAGE;
    progress(8);
    phase("victory", b.stage === 1 ? 6.5 : 3.5);
  }
  save();
}
function wind(u, target, spell = 0, delay = 0) {
  let model = u.id ? D.MainUnit1[u.id].model : D.Jobs[s.job].model,
    profile = D.UnitModel[model] || D.UnitModel[1001],
    skin = D.Appearance[s.cosmetic || b.practice ? freeMalletId() : s.wear[1]?.id];
  let [frames, mark] = (profile[!u.id && skin ? skin.ani : "skill1"] ||
    profile.skill1 ||
    D.UnitModel[1001].skill1)[0];
  let bullet = u.id
    ? D.MainUnit1[u.id].bullet
    : spell
      ? D.Skill[spell].bullet
      : skin?.bullet || (s.job === 1001 ? 206 : D.Unit[model]?.bullet || 206);
  let wait =
    delay +
    (spell
      ? 0.2
      : mark /
        30 /
        Math.max(
          1,
          ((frames / 30) *
            (u.id ? D.MainUnit1[u.id].att_speed : stats().att_speed)) /
            1e4,
        ));
  b.shots.push({
    source: u.uid,
    target: target.uid,
    spell,
    bullet,
    wait,
    x: u.x,
    y: u.y,
    t: 0,
  });
  if (!delay) {
    u.pose = wait + 0.32;
    u.wind = wait;
  }
}
function firstCharge(skill, recovery) {
  const gap = Math.max(0, skill.maxPower - skill.initialPower);
  return gap ? gap / skill.powerRecovery / Math.max(0.1, recovery / 10000) : 0;
}
function prepareCharge(id, recovery) {
  if (id && b.charge[id] == null && D.Skill[id])
    b.charge[id] = firstCharge(D.Skill[id], recovery);
}
function cast(id) {
  if (id && b.charge[id] == null && deck().includes(id))
    prepareCharge(id, stats().power_recovery);
  if (
    b.phase !== "fight" ||
    !id ||
    !deck().includes(id) ||
    b.charge[id] > 0 ||
    b.hero.stun > 0 ||
    !b.foes.length ||
    b.hero.x < 80
  )
    return false;
  let v = D.Skill[id],
    targets = b.foes.filter((u) => u.x - b.hero.x <= v.autoDis / 2 + 27);
  if (!targets.length) return false;
  b.charge[id] =
    v.maxPower /
      (v.powerRecovery || 10) /
      Math.max(0.1, stats().power_recovery / 10000) || 1;
  const other = ![1001, 1002, 1003, 1041].includes(id);
  if (other) extendCast(id, targets);
  else {
    const effect = D.Skilleffcet[v.skillEffect1[0]];
    const pulses =
      id === 1003
        ? levelData(id).desc_parm[0]
        : Math.max(1, 1 + Math.floor(v.releaseTime / v.releaseInterval));
    b.charge[id] += (pulses - 1) * v.releaseInterval; // recovery starts after last emission
    for (let i = 0; i < pulses; i++) {
      const locked =
        effect.targetType && v.targetType[2] === 3
          ? targets[Math.floor(combatRoll() * targets.length)]
          : targets[0];
      wind(b.hero, locked, id, i * v.releaseInterval);
      const o = b.shots.at(-1);
      if (effect.targetType) {
        o.effect = effect.id;
        o.wait = i * v.releaseInterval + effect.effectDelay / 1000;
        o.x = locked.x;
        o.y = locked.y;
        fx("aim", locked, effect.targetRange / 2, o.wait);
      }
    }
  }
  event("cast", id);
  return true;
}
function combatRoll() {
  if (b.practice) {
    b.rng = ((b.rng ?? 7897) * 1664525 + 1013904223) >>> 0;
    return b.rng / 4294967296;
  }
  s.combatSeed ??= 7897;
  return rand("combatSeed");
}
function impact(u, target, shot, p) {
  const hero = !u.id,
    a = hero ? p : D.MainUnit1[u.id],
    d = hero ? D.MainUnit1[target.id] : p;
  const spellHit = shot.spell && hero ? resolveHit(shot.spell) : null;
  const coef = shot.pal
    ? petData(shot.pal).partner_dam * (a.partner_dam_extra / 10000)
    : shot.spell
      ? (spellHit?.damage ?? levelData(shot.spell)?.skillCoefficient?.[0] ?? 10000)
      : a.att_dam;
  if (d.miss > a.hit && combatRoll() * 10000 < d.miss - a.hit) {
    fx("number", target, "Miss");
    return;
  }
  if (spellHit && spellHit.damage == null && b.summon?.id !== shot.spell) {
    hitEffects(spellHit.hits, target);
    if (target.hp > 0) return;
  }
  let loss = Math.max(
    1,
    Math.floor(
      (Math.max(
        1,
        Math.floor(a.att - d.def * (1 + (a.def_coe || 0) / 10000) + 0.00005),
      ) *
        coef) /
        10000 +
        0.00001,
    ),
  );
  let crit = shot.pal
    ? (a.partner_crit_rate || 0) + petData(shot.pal).crit_rate
    : shot.spell
      ? a.skill_crit_rate
      : a.crit_rate;
  if (crit && combatRoll() * 1e4 < crit - (d.ignore_crit_rate || 0))
    loss = Math.floor(
      loss *
        Math.max(
          1.5,
          (shot.pal
            ? a.partner_crit_dam || petData(shot.pal).crit_dam
            : shot.spell
              ? a.skill_crit_dam
              : a.crit_dam) / Math.max(5000, d.crit_def || 10000),
        ),
    );
  {
    const resist =
      (shot.pal
        ? d.partner_resist
        : shot.spell
          ? d.skill_resist
          : d.att_resist) || 0;
    loss = Math.max(
      1,
      Math.floor(
        loss *
          (1 + ((a.total_dam_add || 0) - (d.total_dam_def || 0)) / 10000) *
          (1 - (resist + (d.resist || 0)) / 10000),
      ),
    );
    if (hero) {
      const modifier =
        (p.pve_dam || 0) +
        (shot.spell ? (p.skill_dam_extra ?? 10000) - 10000 : 0);
      if (modifier) loss += pct(loss, modifier);
      if (shot.counter)
        loss = Math.max(
          1,
          pct(pct(loss, p.counter_dam), 10000 - (d.counter_def || 0)),
        );
      if (shot.extra && !shot.pal)
        loss = Math.max(
          1,
          pct(pct(loss, p.double_hit_dam), 10000 - (d.double_hit_def || 0)),
        );
    }
    if (
      !shot.spell &&
      !shot.pal &&
      !b.practice &&
      a.vertigo &&
      combatRoll() * 10000 < a.vertigo - (d.vertigo_def || 0)
    ) {
      const seconds = a.vertigo_times * (1 - d.vertigo_res / 10000);
      if (Number.isFinite(seconds) && seconds > 0)
        target.stun = Math.max(target.stun, seconds);
    }
    if (spellHit?.damage != null) hitEffects(spellHit.hits, target);
    if (u.debuff) loss = Math.max(1, loss - pct(loss, reduction(u, "att")));
    if (target.debuff)
      loss += pct(
        loss,
        reduction(target, "resist") +
          reduction(
            target,
            shot.spell
              ? "skill_resist"
              : shot.pal
                ? "partner_resist"
                : shot.extra
                  ? "double_hit_def"
                  : "att_resist",
          ),
      );
    if (target.immune > b.time) return;
    if (target.shieldEnd > b.time) {
      const absorbed = Math.min(loss, target.shield);
      target.shield -= absorbed;
      loss -= absorbed;
    }
  }
  if (b.practice && !hero) loss = 1;
  target.hp -= loss;
  target.hit = 0.17;
  fx(shot.spell ? "burst" : "hit", target, shot.spell, 0.84);
  fx("number", target, loss);
  if (shot.spell) b.fx.at(-1).t = Math.min(-0.12, b.fx.at(-1).t);
  event("hit", shot.spell);
  if (target.hp <= 0) {
    fx("death", target, target.id, 0.87);
    event("death");
    if (hero) {
      b.foes = b.foes.filter((v) => v !== target);
      reward(target);
    } else fail();
  } else if (hero) {
    if (p.drain)
      b.hero.hp = Math.min(
        p.hp,
        b.hero.hp + Math.floor((loss * p.drain) / 10000),
      );
    if (
      !shot.spell &&
      !shot.extra &&
      (shot.pal ? p.partner_double_hit : p.double_hit) &&
      combatRoll() * 1e4 <
        (shot.pal ? p.partner_double_hit : p.double_hit) -
          (d.ignore_double_hit || 0)
    ) {
      wind(u, target, 0, 0.07);
      b.shots.at(-1).extra = true;
      if (shot.pal) b.shots.at(-1).pal = shot.pal;
    }
  } else if (
    p.counter &&
    combatRoll() * 1e4 < p.counter - (a.ignore_counter || 0) &&
    b.foes.includes(u)
  ) {
    wind(target, u);
    b.shots.at(-1).counter = true;
  }
}
function fail() {
  if (b.trial) return phase("trialFail", 0.8);
  if (b.row % 5 === 0) s.farm = true;
  phase("rewind", b.stage <= 6 && b.row % 5 ? 3.15 : 1);
}
function stepShot(o, p) {
  let all = [b.hero, ...b.foes],
    u = all.find((a) => a.uid === o.source),
    target = all.find((a) => a.uid === o.target);
  if (
    !o.effect &&
    o.wait > 0 &&
    o.wait <= dt &&
    o.spell &&
    D.Skill[o.spell].targetType?.[2] === 3 &&
    b.foes.length
  ) {
    target = b.foes[Math.floor(combatRoll() * b.foes.length)];
    o.target = target.uid;
  }
  if (o.effect) {
    if ((o.wait -= dt) > 0) return true;
    const e = D.Skilleffcet[o.effect];
    const group = b.foes
      .filter((v) => Math.hypot(o.x - v.x, o.y - v.y) <= e.targetRange / 2)
      .sort((a, c) => Math.abs(a.x - o.x) - Math.abs(c.x - o.x))
      .slice(0, e.targetType[1]);
    for (const foe of group) impact(u, foe, o, p);
    return false;
  }
  if (!target && o.spell && o.wait > 0) {
    target = b.foes[0];
    if (target) o.target = target.uid;
  }
  if (!target || (!u && o.wait > 0)) return false;
  if (o.wait > 0) {
    o.wait -= dt;
    if (o.wait > 0) return true;
    o.x = u.x + (u.id ? -(b.row % 5 === 0 ? 45 : 14) : 18);
    o.y = u.y - (u.id && b.row % 5 === 0 ? 24 : 0);
    if (o.pal) {
      o.x = u.x - 20;
      o.y = u.y - 24;
    }
    o.start = o.x;
    o.startY = o.y;
    o.from = u.id;
    o.ground = u.y;
    fx("release", o, o.spell, 0.17);
    event("attack", o.spell);
  }
  let bullet = D.Bullet[o.bullet],
    delta = target.x - o.x,
    dist = Math.max(0.1, Math.abs(delta)),
    advance = (bullet?.speed || 9000) * dt * 0.5;
  if (dist < advance + 9) {
    impact(u || { id: o.from }, target, o, p);
    return false;
  }
  o.x += Math.sign(delta) * advance;
  o.t += dt;
  let r = (o.x - o.start) / (target.x - o.start || 1);
  o.floor = o.ground + (target.y - o.ground) * Math.max(0, Math.min(1, r));
  o.y =
    o.startY +
    (target.y - o.startY) * r -
    Math.sin(Math.PI * r) * (bullet?.hegiht || 0) * 0.14;
  return true;
}
function tick() {
  roadTime(dt);
  if (s.heat > 0 && !b.practice && (s.heat -= dt) <= 0) {
    s.heat = 0;
    s.paid = 0;
    s.kiln++;
    progress(20);
    event("kiln");
    save();
  }
  b.time += dt;
  b.fx = b.fx.filter((v) => (v.t += dt) < v.life);
  let p = stats(),
    h = b.hero;
  if (h.boost)
    for (const [key, buff] of Object.entries(h.boost)) {
      if (buff.until <= b.time) {
        delete h.boost[key];
        continue;
      }
      p[key] =
        (p[key] || 0) +
        (["att", "att_speed"].includes(key)
          ? pct(p[key], timedAmount(buff))
          : timedAmount(buff));
    }
  for (let u of [h, ...b.foes]) {
    u.hit = Math.max(0, u.hit - dt);
    u.pose = Math.max(0, u.pose - dt);
    u.age += dt;
    u.cd -= dt;
    u.stun -= dt;
    if (u.hit <= 0) u.trail = Math.max(u.hp, u.trail - dt * u.max * 1.6);
  }
  if (b.stage > 6 && p.hp_recovery && b.time >= (h.regenAt || 1)) {
    h.hp += pct(p.hp, p.hp_recovery);
    h.regenAt = b.time + 1;
  }
  h.max = p.hp;
  h.hp = Math.min(h.hp, p.hp);
  prepareCharge(innate(), p.power_recovery);
  prepareCharge(s.active, p.power_recovery);
  for (const id of s.extra) prepareCharge(id, p.power_recovery);
  for (let k in b.charge) b.charge[k] = Math.max(0, b.charge[k] - dt);
  if (b.phase !== "fight") {
    if (
      (b.phase === "run" || b.phase === "victory") &&
      (b.stepAt || 0) < b.time &&
      h.x < 360
    ) {
      b.stepAt = b.time + 0.18;
      event("foot");
    }
    b.left -= dt;
    if (b.phase === "run" || b.phase === "victory") {
      b.walk += dt * 190;
      h.x =
        b.phase === "run"
          ? Math.min(174, h.x + dt * 155)
          : Math.min(410, h.x + dt * 164);
    }
    if (b.left > 0) return;
    if (b.trial) {
      endTrial(b.phase === "trialWin");
      return;
    }
    if (b.phase === "run") {
      b.phase = "fight";
      b.spawn = 0;
      b.group = 0;
      b.age = 0;
      b.row = D.Chapter1[b.row].next_part;
      b.shots = [];
    } else {
      let loss = b.phase === "rewind",
        win = b.phase === "victory";
      const destination =
        win && !s.openingComplete
          ? Math.ceil(D.Chapter1[b.row].next_part / 5)
          : b.stage;
      // No backwards travel in the campaign. Keep only active-pack first drops
      // after its final victory has been committed, bounding save size.
      if (
        win &&
        destination > b.stage &&
        b.stage % 100 === 0 &&
        mode === "road"
      ) {
        s.archivedThrough = b.stage;
        s.first = {};
      }
      b = arena(destination, b.phase === "vs");
      if (win) event("arrival");
      if (loss) event("defeat");
      save();
    }
    return;
  }
  if ((b.row % 5 === 0 || b.practice) && (b.timer -= dt) <= 0) {
    if (b.practice) event("exitPractice");
    else fail();
    return;
  }
  let w = stageData();
  const group = w.groups[b.group || 0];
  b.age += dt;
  if (
    b.spawn < group.entries.length &&
    b.age >= b.spawn * group.interval &&
    (!b.practice || !b.spawn)
  )
    spawn();
  h.moving = Math.abs(h.x - 91) > 2;
  h.x +=
    Math.sign(91 - h.x) * Math.min(Math.abs(h.x - 91), dt * p.speed * 0.55);
  for (let u of b.foes) {
    let m = D.MainUnit1[u.id],
      gap = (m.att_range + D.UnitModel[m.model].radius + 26) / 2;
    let wall = 91 + gap;
    for (let v of b.foes)
      if (v.uid < u.uid && Math.abs(u.y - v.y) < 12 && v.x <= u.x)
        wall = Math.max(wall, v.x + 42);
    u.moving = u.x > wall + 1;
    if (u.stun > 0) continue;
    u.x =
      b.stage <= 6
        ? Math.max(Math.min(u.x, wall), u.x - dt * m.speed * 0.56)
        : Math.max(
            wall,
            u.x - dt * m.speed * 0.56 * (1 - reduction(u, "speed") / 10000),
          );
    // Sprite separation is visual. Test range against the underlying lane position.
    u.reachX = Math.max(
      91 + gap,
      (u.reachX ?? (u.point === 1 ? 325 : 337.5)) - dt * m.speed * 0.56,
    );
    if (
      !b.noFire &&
      u.cd <= 0 &&
      Math.min(u.x, u.reachX) - h.x <= gap + (m.type === 5 ? 1 : 6)
    ) {
      wind(u, h);
      const ability = b.trial && D.Skill[m.skills?.[0]];
      if (ability?.action === "thief_normal2") {
        b.shots.at(-1).wait = ability.releaseTime;
        u.cd = ability.maxPower / ability.powerRecovery;
      } else
        u.cd =
          10000 /
          m.att_speed /
          Math.max(0.05, 1 - reduction(u, "att_speed") / 10000);
    }
  }
  let target = b.foes[0];
  if (h.healEnd > b.time && h.nextHeal <= b.time) {
    h.hp = Math.min(h.max, h.hp + h.heal);
    h.nextHeal = b.time + 1;
  }
  if (b.summon?.end > b.time && target && b.summon.at <= b.time) {
    for (let j = 0; j < b.summon.count; j++)
      wind(h, target, b.summon.id, 0.1 + j * 0.1);
    b.summon.at = b.time + 1;
  }
  let automatic = b.practice ? b.auto : s.auto;
  if (
    !b.noFire &&
    automatic &&
    target &&
    s.active &&
    target.x - h.x <= D.Skill[s.active].autoDis / 2
  )
    cast(s.active);
  if (
    !b.noFire &&
    h.x >= 80 &&
    h.stun <= 0 &&
    target &&
    target.x - h.x <=
      (p.att_range + 26 + D.UnitModel[D.MainUnit1[target.id].model].radius) / 2
  ) {
    if (h.cd <= 0) {
      wind(h, target);
      h.cd = 10000 / p.att_speed;
    }
    if (automatic) {
      cast(innate());
      for (const id of s.extra) cast(id);
    }
    b.palTime ??= {};
    s.team.forEach((id, i) => {
      const p = petData(id);
      if ((b.palTime[id] || 0) > b.time) return;
      if (target.x - h.x > (p.att_range + 80) / 2 && b.age < 1.5) return;
      b.palTime[id] = b.time + 10000 / Math.max(1, p.att_speed);
      b.shots.push({
        source: 0,
        target: target.uid,
        pal: id,
        bullet: D.Unit[D.Pet[id].unitId]?.bullet || 206,
        wait: 0.12,
        x: h.x,
        y: h.y,
        t: 0,
      });
    });
  }
  if ((h.moving || b.foes.some((u) => u.moving)) && (b.stepAt || 0) < b.time) {
    b.stepAt = b.time + (h.moving ? 0.18 : 0.265);
    event("foot");
  }
  for (let i = b.shots.length - 1; i >= 0 && b.phase === "fight"; i--)
    if (!stepShot(b.shots[i], p)) b.shots.splice(i, 1);
  if (
    !b.foes.length &&
    b.spawn === group.entries.length &&
    b.phase === "fight"
  ) {
    if ((b.group || 0) + 1 < w.groups.length) {
      b.group = (b.group || 0) + 1;
      b.age = 0;
      b.spawn = 0;
      b.shots = [];
      return;
    }
    if (b.trial) {
      phase("trialWin", 0.85);
      return;
    }
    if (b.row % 5 === 4) {
      if (s.farm) phase("reset", 1.7);
      else challenge();
    } else phase("run", 2.48);
  }
}
