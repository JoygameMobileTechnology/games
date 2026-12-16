// Every balance number of the prototype lives here.
export const C = {
  road: { half: 4.1, xLimit: 3.25 },
  camera: { fov: 58, back: 9.2, height: 8.2, ahead: 11, followX: 0.55 },
  player: {
    hp: 100, cruise: 26, accel: 15, steer: 13, maxSteer: 17,
    ram: 40,            // damage at refRel closing speed
    side: 18,           // sideswipe damage
    refRel: 5,          // closing speed (m/s) that deals exactly `ram`
    minRam: 0.6, maxRam: 3,
    bounce: 6,          // after a ram that does not kill, you fall this much below the target's speed
    hw: 0.85, hl: 1.75, invuln: 0.18,
  },
  nitro: { passive: 5, graze: 6, kill: 14, time: 1.6, speed: 17, dmg: 1.4 },
  wallSlam: 1.3,        // × ram, when a shoved car meets the guardrail or a barricade
  enemy: {
    closing: 4.6,       // how much slower than you they drive, so you always catch up
    hpGrowth: 0.2, dmgGrowth: 0.1, maxAlive: 7, waveTimeout: 13,
  },
  bullet: { rel: 25, dmg: 10 },
  rocket: { dmg: 24, radius: 1.75, flight: 1.35 },
  barrel: { dmg: 22, speed: 13 },
  barricade: { dmg: 25, every: 10, fromLevel: 2 },
  bridge: { rows: 10, gap: 22, speed: 23, power: 110, hpPower: 130, ramPower: 1.2, multStep: 0.2, cost: 16, costStep: 7.4, costGrowth: 0.11 },
  meta: { baseCost: 20, growth: 1.14, ram: 5, hp: 10, engine: 0.35, nitro: 0.06 },
};

// rear: what happens when you ram it from behind. 'spikes' hurts you unless nitro is on.
export const ENEMIES = {
  swift:  { name: 'Swift',   hp: 30,  hw: 0.65, hl: 1.25, steer: 6.5, dodge: 0.75, xp: 1, coins: 2, cost: 1,   from: 1, fire: [1.3, 2.3] },
  gunner: { name: 'Gunner',  hp: 62,  hw: 0.85, hl: 1.7,  steer: 4,   dodge: 0.25, xp: 2, coins: 4, cost: 2,   from: 1, fire: [1.1, 2] },
  rocket: { name: 'Rocketeer', hp: 66, hw: 0.9, hl: 1.9,  steer: 3,   dodge: 0.2,  xp: 3, coins: 5, cost: 3,   from: 2, fire: [1.6, 2.6] },
  miner:  { name: 'Barreler', hp: 76, hw: 0.9,  hl: 1.9,  steer: 3.4, dodge: 0.2,  xp: 3, coins: 5, cost: 3,   from: 3, fire: [1.3, 2.1] },
  spiker: { name: 'Spiketail', hp: 72, hw: 0.95, hl: 1.75, steer: 3.4, dodge: 0,   xp: 3, coins: 6, cost: 3,   from: 4, fire: [1.3, 2.2], spikes: 9 },
  heavy:  { name: 'Heavy',   hp: 170, hw: 1.15, hl: 2.4,  steer: 2.2, dodge: 0,    xp: 5, coins: 10, cost: 5,  from: 6, fire: [1.5, 2.3], mass: 2 },
  boss:   { name: 'War Rig', hp: 900, hw: 1.5,  hl: 4.2,  steer: 2,   dodge: 0,    xp: 0, coins: 80, cost: 99, from: 5, fire: [1, 1.4], mass: 4 },
};

export const CARDS = [
  { id: 'ram',     icon: '🔨', name: 'Steel Ram',     text: '+30% ram damage', max: 5, rar: 0 },
  { id: 'hp',      icon: '🛡️', name: 'Armor Plating', text: '+25 max HP, heal 25', max: 5, rar: 0 },
  { id: 'armor',   icon: '🚪', name: 'Bulletproof',   text: '−18% damage taken', max: 3, rar: 0 },
  { id: 'tank',    icon: '⛽', name: 'Bigger Tank',   text: 'Nitro charges 35% faster', max: 3, rar: 0 },
  { id: 'burner',  icon: '🔥', name: 'Afterburner',   text: 'Nitro lasts +0.6 s', max: 3, rar: 1 },
  { id: 'scrap',   icon: '🔧', name: 'Scrap Eater',   text: '+4 HP per wreck', max: 3, rar: 0 },
  { id: 'doors',   icon: '↔️', name: 'Spiked Doors',  text: 'Sideswipes and wall slams ×2', max: 2, rar: 1 },
  { id: 'boom',    icon: '💥', name: 'Chain Wreck',   text: 'Wrecks explode and hit nearby cars', max: 3, rar: 1 },
  { id: 'shield',  icon: '🔵', name: 'Deflector',     text: 'Blocks one hit every 8 s', max: 2, rar: 1 },
  { id: 'reflect', icon: '🪞', name: 'Mirror Plow',   text: '35% of bullets bounce back at them', max: 2, rar: 2 },
  { id: 'shock',   icon: '⚡', name: 'Shock Bumper',  text: 'Rams zap 2 more cars', max: 3, rar: 1 },
  { id: 'burn',    icon: '🌋', name: 'Hot Bumper',    text: 'Rams set cars on fire', max: 3, rar: 1 },
  { id: 'surge',   icon: '🚀', name: 'Kill Surge',    text: 'A wreck gives a burst of speed', max: 2, rar: 2 },
];

export const META = [
  { id: 'ram',    icon: '🔨', name: 'Ram',    text: () => `+${C.meta.ram} damage` },
  { id: 'hp',     icon: '❤️', name: 'Health', text: () => `+${C.meta.hp} HP` },
  { id: 'engine', icon: '⚙️', name: 'Engine', text: () => 'catch faster' },
  { id: 'nitro',  icon: '🔥', name: 'Nitro',  text: () => `+${Math.round(C.meta.nitro * 100)}% charge` },
];
export const metaCost = (n) => Math.round(C.meta.baseCost * C.meta.growth ** n);

// Authored opening levels teach one thing each, then waves are bought from a growing budget.
const INTRO = {
  1: [['swift'], ['gunner'], ['swift', 'swift'], ['gunner', 'swift'], ['gunner', 'gunner', 'swift']],
  2: [['gunner', 'swift'], ['rocket'], ['swift', 'swift', 'swift'], ['rocket', 'gunner'], ['gunner', 'gunner', 'rocket']],
  3: [['gunner', 'gunner'], ['miner'], ['swift', 'swift', 'rocket'], ['miner', 'gunner'], ['miner', 'rocket', 'swift', 'swift']],
  4: [['swift', 'swift', 'swift'], ['spiker'], ['gunner', 'rocket'], ['spiker', 'gunner', 'swift'], ['spiker', 'miner', 'gunner']],
  5: [['swift', 'swift', 'gunner'], ['boss']],
};
export const HINTS = {
  1: 'Drag to steer. Line up and RAM them!', 2: 'Red circles: rockets land there', 3: 'Barrels roll at you. Slip past them',
  4: 'Spiked tail: hit it with NITRO or from the side', 5: 'Boss! Ram it when it overheats', 6: 'Heavy: needs several hits',
};
export function makeWaves(level) {
  if (INTRO[level]) return INTRO[level].map((w) => [...w]);
  const boss = level % 5 === 0, n = boss ? 2 : Math.min(8, 4 + Math.floor(level / 3)), waves = [];
  const pool = Object.keys(ENEMIES).filter((k) => k !== 'boss' && ENEMIES[k].from <= level);
  for (let i = 0; i < n; i++) {
    let budget = 4 + level * 0.45 + i * 0.9; const w = [];
    while (budget >= 1 && w.length < 5) {
      const ok = pool.filter((k) => ENEMIES[k].cost <= budget);
      const k = ok[Math.floor(Math.random() * ok.length)];
      w.push(k); budget -= ENEMIES[k].cost;
    }
    waves.push(w);
  }
  if (level === 6) waves[1] = ['heavy', 'swift'];
  if (boss) waves.push(['boss']);
  return waves;
}
