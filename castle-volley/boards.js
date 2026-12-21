'use strict';
// See provenance.json for the original puzzles and evidence tiers.
// a/q = one hit, T/F/H = ten/fifteen/twenty, C = two-cell-square chest.
// 1–4 are triangular banks with their solid corners NW, NE, SE and SW respectively.
const durability = {
  '.': 0,
  a: 1,
  q: 1,
  T: 10,
  F: 15,
  H: 20,
  C: 5,
  E: Infinity, // square eye bumper, outside the goal count
  B: 1, // resonant bell
  V: 7, // two layers of vine over a five
  e: 8,
  d: 2,
  h: 3,
  5: 5,
  1: Infinity,
  2: Infinity,
  3: Infinity,
  4: Infinity,
};
const blank = '.........';
// Row 12 stays clear of every target so rebounds have room to drain.
const layouts = [
  [
    'Crown Guard',
    'Drag to aim • Release to fire',
    30,
    [
      blank,
      '.aaaaaaa.',
      '.aaaqaaa.',
      '.aqaqaqa.',
      '.aqqqqqa.',
      '.aaqqqaa.',
      '.aaaaaaa.',
      '.aqqqqqa.',
      '.aaaaaaa.',
      '.aaaaaaa.',
    ],
  ],
  [
    'Smiling Guard',
    'Bounce off the side wall',
    30,
    [
      '1.......2',
      '...555...',
      '..55555..',
      '.55a5a55.',
      '.5Ha5aH5.',
      '.5555555.',
      '.5a5H5a5.',
      '.55aaa55.',
      '..TTTTT..',
      '...555...',
      blank,
      '4.......3',
    ],
  ],
  [
    'Red Rampart',
    'Fire twice at the middle 10',
    30,
    [
      blank,
      '...a.a...',
      '...a.a...',
      '.F.a.a.F.',
      '.F.aaa.F.',
      '.FaaaaaF.',
      '.FaaaaaF.',
      '.FaaaaaF.',
      '.FaaaaaF.',
      '.FaaaaaF.',
      '.TTTTTTT.',
    ],
  ],
  [
    'On Guard',
    'Wait for the guard to pass',
    35,
    [
      '....T....',
      '...TTT...',
      '..TTTTT..',
      '.TTTTTTT.',
      blank,
      blank,
      blank,
      '.TTTTTTT.',
      '..55555..',
      '...555...',
      '....5....',
    ],
    5.5,
  ],
  [
    'Lionheart',
    'Tap Turbo for 3 seconds of free shots',
    30,
    [
      blank,
      '..qq.qq..',
      '.q55q55q.',
      'q555d555q',
      'q5555555q',
      '.qT555Tq.',
      '..qT5Tq..',
      '...qTq...',
      '....q....',
    ],
    10.5,
  ],
  [
    'Cross Traffic',
    'Bank past the sliding guards',
    25,
    [
      '555555555',
      '5.......5',
      '55.TTT.55',
      '55.TTT.55',
      '5..1T2..5',
      '55..T..55',
      '55..T..55',
      '5.......5',
      '55..T..55',
      '55..T..55',
      blank,
      '4.......3',
    ],
  ],
  [
    'The Vault',
    'Lift the lid to release the gems',
    25,
    [
      blank,
      '.TTTaTTT.',
      '.TC.aC.T.',
      '.T..a..T.',
      '.TTTqTTT.',
      '.TC.aC.T.',
      '.T..a..T.',
      '.TTTaTTT.',
      blank,
      blank,
      blank,
      '4.......3',
    ],
  ],
  [
    'The Scepter',
    'Tap Drill, then choose a column',
    25,
    [
      blank,
      '.TC.TC.T.',
      '.T..T..T.',
      '.TTT5TTT.',
      '....T....',
      blank,
      '....T....',
      '....T....',
      'C...T..C.',
      '....T....',
      'T...T...T',
      '5T..T..T5',
    ],
    5.5,
  ],
];
function hitPoints(k) {
  return durability[k];
}
const boards = layouts.map(([name, hint, volleys, grid, barY], i) => {
  const targets = [...grid.join('')].map(hitPoints).filter((n) => n && isFinite(n));
  const bars = barY
    ? [{ fixed: barY, vertical: false, min: 1.5, travel: 6, offset: (i + 1) * 0.79 }]
    : i === 5
      ? [
          { fixed: 2.5, vertical: true, min: 2.5, travel: 7, offset: 0 },
          { fixed: 6.5, vertical: true, min: 2.5, travel: 7, offset: 7 },
        ]
      : [];
  const fullGrid = grid.concat(Array(13 - grid.length).fill(blank));
  const solidIndices = [];
  const joined = fullGrid.join('');
  for (let idx = 0; idx < joined.length; idx++) if (durability[joined[idx]]) solidIndices.push(idx);
  return {
    level: i + 1,
    name,
    hint,
    barY,
    bars,
    grid: fullGrid,
    solidIndices,
    unlockAfter: i,
    cols: 9,
    rows: 13,
    volleys,
    goalObjects: targets.length,
    totalHp: targets.reduce((n, k) => n + k, 0),
    showerCharges: i >= 4 ? 1 : 0,
    beamCharges: i >= 7 ? 1 : 0,
    firstClearDew: 20,
    replayBank: 25,
  };
});

// Each motif specifies the silhouette of one half of a symmetrical court,
// read top down. Variants shift the open files, guards and prize positions.
const motifs = [
  ['Twin peaks', '02000 13100 23220 23132 13231 02130 00120 00010'],
  ['Rose window', '00133 02211 13000 22002 13000 02211 00133'],
  ['Drawbridge', '22000 13021 02132 00221 00221 02132 13021 22000'],
  ['Royal kite', '00002 00031 00232 01301 23000 01301 00232 00031 00002'],
  ['Wings', '12000 13200 21320 02132 00213 02132 13200 20000'],
  ['The keep', '20202 31313 22322 02120 03130 22222 22000 32000'],
  ['Switchback', '00333 02300 03200 02300 00333 02300 03200 02300 00333'],
  ['Bell tower', '00002 00013 00222 00303 00202 02111 13222 00003'],
  ['High tide', '00000 03200 21300 30132 00021 13101 21300 30231 00022'],
  ['Portcullis', '22322 03030 02020 03030 22222 03030 02020 01010'],
  ['Firework', '10100 03200 22021 00013 03120 21001 10022 00210 00300'],
  ['Hourglass', '23332 01331 00220 00032 00013 00220 01331 23332'],
  ['Candelabra', '00302 20203 30302 20203 12321 00302 00232 00021'],
  ['Sunrise', '00003 02002 00300 20032 02312 03100 23102 23333'],
  ['Crown', '00003 10022 30331 23202 02000 03232 02222 00230'],
];
// Lessons without an inventory grant share the same progress rail as tools.
const milestones = [
  { name: 'Moving barrier', gate: 4, icon: 'bar' },
  { name: 'Treasure chest', gate: 7, icon: 'chest' },
  { name: 'Bells', gate: 9, icon: 'bell' },
];
const powers = [
  { key: 'shower', name: 'Turbo', icon: 'shower', gate: 5, price: 1500, tip: 'Free shots for 3 seconds' },
  { key: 'beam', name: 'Drill', icon: 'drill', gate: 8, price: 1800, tip: 'Clear one column' },
  { key: 'row', name: 'Glove', icon: 'glove', gate: 12, price: 1800, tip: 'Clear one row' },
  { key: 'blast', name: 'TNT', icon: 'powder', gate: 17, price: 2100, tip: 'Blast a 3 × 3 area' },
];
const discoveries = [...milestones, ...powers].sort((a, b) => a.gate - b.gate);
// A power and its stored sample unlock together on the preceding win.
function resultProgress(wins, earned) {
  let base = 0;
  for (const next of discoveries) {
    const end = next.gate - 1;
    if (wins < end || (earned && wins === end))
      return {next, n: wins - base, total: end - base};
    base = end;
  }
  return {n: wins, total: boards.length};
}
function designCourt(level) {
  const round = Math.floor((level - 1) / 15);
  const [name, pattern] = motifs[(level - 1) % 15];
  const rows = pattern.split(' ');
  const grid = Array.from({ length: 13 }, () => [...blank]);
  const bars = [];
  const lane = (level + round * 3) % 6;
  const tier = Math.floor((level - 9) / 36);
  const middle = 4 + (round % 3);
  if (lane < 3)
    bars.push({ fixed: middle + 0.5, vertical: false, min: 1.5, travel: 6, offset: level * 0.61 });
  else if (lane === 3)
    for (let x of [2, 6])
      bars.push({ fixed: x + 0.5, vertical: true, min: 2.5, travel: 6, offset: x === 2 ? 0 : 7 });
  const shift = lane === 3 ? 1 : level % 2;
  rows.forEach((line, i) => {
    const r = i + shift + Number(lane < 3 && i + shift >= middle);
    for (let c = 0; c < 9; c++) {
      const x = Math.min(c, 8 - c);
      if (lane === 3 && x === 2) continue;
      const v = +line[round % 3 === 1 ? 4 - x : x];
      if (!v) continue;
      const k = (x * 11 + i * 7 + level * 3) % 17;
      let token = ['', 'h', '5', tier >= 2 ? 'T' : 'e'][v];
      if (k < 2 || (level % 5 === 0 && i === 2)) token = 'B';
      else if (k === 2 || (lane === 4 && v === 1)) token = 'V';
      else if (k === 3 && tier) token = tier >= 3 ? 'F' : 'T';
      else if (k === 4 && v === 1) token = 'q';
      grid[r][c] = token;
    }
  });
  if (lane === 5 || (level % 5 === 0 && lane !== 3)) {
    const y = lane === 5 ? 3 : 1;
    for (const x of round % 2 ? [1, 6] : [0, 7]) {
      grid[y][x] = 'C';
      grid[y + 1][x] = grid[y][x + 1] = grid[y + 1][x + 1] = '.';
    }
  }
  if (lane === 4) grid[5][2] = grid[5][6] = 'E';
  if (shift) {
    grid[0][0] = '1';
    grid[0][8] = '2';
  }
  // Build combinations only in occupied single cells. Keep every guard lane
  // and every tray footprint open, including the three non-anchor corners.
  const pairs = [];
  grid.forEach((row, y) =>
    row.forEach((token, x) => {
      if ('h5eT'.includes(token) && 'h5eT'.includes(row[x + 1] || '.')) pairs.push([y, x]);
    }),
  );
  if (pairs.length && round % 3 !== 0) {
    const [y, x] = pairs[(level * 7 + round) % pairs.length];
    grid[y][x] = 'B';
    grid[y][x + 1] = round % 3 === 1 ? 'V' : 'B';
  }
  const tiles = grid.flat().join('');
  const lesson = level === 9
    ? ['bell', 'Hit a bell to start a chain.', 'Each pulse deals 3 to nearby boxes.']
    : bars.some((b) => b.vertical)
    ? ['bar', 'Wait for the side guards to pass.', 'Bank into the exposed flank.']
    : tiles.includes('C')
      ? ['chest', 'Aim through a tray with Drill.', 'Either column takes the whole tray.']
      : tiles.includes('BV')
        ? ['bell', 'Ring the bell beside a vine.', 'The pulse strips both wraps.']
        : tiles.includes('BB')
          ? ['bell', 'Look for bells side by side.', 'A single hit sets off both.']
          : tiles.includes('E')
            ? ['eye', 'Eyes bounce shots but never break.', 'Use the angle to reach the rim.']
            : bars.length
              ? ['bar', 'Shoot behind the passing guard.', 'Use the gap to reach the top.']
              : ['drill', 'Compare the numbers in each lane.', 'Drill through the heaviest stack.'];
  const targets = grid
    .flat()
    .map(hitPoints)
    .filter((n) => n && isFinite(n));
  const hp = targets.reduce((s, n) => s + n, 0);
  const gridStrs = grid.map((row) => row.join(''));
  const solidIndices = [];
  for (let r = 0; r < 13; r++)
    for (let c = 0; c < 9; c++) if (durability[grid[r][c]]) solidIndices.push(r * 9 + c);
  return {
    level,
    name: name + ' ' + (round + 1),
    hint:
      level === 12 ? 'Tap Glove, then choose a row' : level === 17 ? 'Tap TNT, then choose a box' : lesson[1],
    lesson,
    bars,
    grid: gridStrs,
    solidIndices,
    unlockAfter: level - 1,
    cols: 9,
    rows: 13,
    glaze: ['aqua', 'amber', 'plumBox', 'ruby', 'lemon', 'coral'][(level + round) % 6],
    volleys: Math.max(17, Math.ceil(hp / 8) + 5 - tier),
    goalObjects: targets.length,
    totalHp: hp,
    showerCharges: 1,
    beamCharges: 1,
    firstClearDew: 20,
    replayBank: 25,
  };
}
for (let n = 9; n <= 150; n++) boards.push(designCourt(n));

// Retain bits 5–10 for existing coin claims. Bits 0–4 are retired.
const coinPacks = [1000, 4500, 10000, 26000, 55000, 125000].map((coins, i) => ({
  name: coins.toLocaleString('en-US') + ' coins',
  coins,
  wins: [5, 15, 35, 65, 105, 150][i],
  bit: 1 << (5 + i),
}));
const coinMask = coinPacks.reduce((mask, pack) => mask | pack.bit, 0);
