function recordedRun(i, detail = false, stop) {
  const data = recordedExamples,
    observed = data.ends[i],
    s = observed.chapter
  p.serial = i
  if (s === 2) p.best[1] = 100
  if (i === 2) {
    p.heroes[5].lv = 1
    p.heroes[5].talents[1] = 1
    p.wt[3] = 1
    p.wall = 1
    p.skin = 2
    p.sockets = [1]
    p.stones = p.stones.filter((t) => t !== 1)
    p.xp = 1
    p.best[2] = 54
    p.heroes[2].stones = [{ runtimeId: 79, rarity: 2, stat: 'heal', value: 6 }]
  }
  start(s)
  let blessings = [[867, 882, 886, 864], [862, 874], [851]][i]
  let pending = data.decisions[i]
    .filter((x) => ![2953, 2955].includes(x.line))
    .map((x) => ({ ...x, pick: x.pick || blessings.shift() }))
  let bonus = pending.filter((x) => x.shown?.length === 1)
  pending = pending.filter((x) => x.shown?.length !== 1)
  let decisions = [],
    arrivals = [],
    peak = 0,
    w17 = null,
    chests = 0
  while (!r.done && r.t < 60000) {
    if (stop?.(null)) return
    if (i === 2 && r.w === 9 && r.t >= 7440 && r.foes.some((a) => a.id === 4 && r.t - a.born >= 15)) {
      input('exit')
      break
    }
    if (
      !r.hand &&
      bonus.length &&
      bonus[0].line < (pending[0]?.line || 99999) &&
      r.chests.length &&
      r.w >= bonus[0].wave
    ) {
      input('chest', 0)
      chests++
    }
    if (r.hand) {
      let x = r.kind === 'single' ? bonus.shift() : pending.shift()
      if (!x) {
        strategy()
        continue
      }
      let recruit = typeof x.pick === 'string',
        bless = x.pick >= 846 && x.pick <= 887
      let cards = (bless ? [x.pick] : x.shown).map((k) => {
        if (recruit) return { i: +k.slice(1), k: H(+k.slice(1)).passive, tier: 0 }
        if (bless) return { i: 0, k, tier: 1 }
        return (
          r.party.flatMap(options).find((c) => c.k === k) || {
            k,
            i: roster.find((id) =>
              branches(id).some((l) =>
                [l.base, ...l.alternatives, l.follow, l.unlock, ...l.plus].includes(k),
              ),
            ),
            tier: 0,
          }
        )
      })
      decisions.push([
        x.line,
        x.wave,
        r.w,
        r.kind,
        Math.round(r.t / 60),
        Math.round(r.wall.hp),
        r.foes.length,
        r.party.map((a) => Math.round(a.hp)),
        r.hand.map((c) => (recruit ? 'H' + c.i : c.k)),
      ])
      if (recruit !== (r.kind === 'recruit') || bless !== (r.kind === 'blessing'))
        throw Error('unexpected hand ' + x.line)
      r.log.push([r.t, 'offer', cards])
      r.hand = cards
      if (stop?.(x.line)) return
      if (!input(x.line === 2949 ? 'all' : 'pick', bless ? 0 : x.shown.indexOf(x.pick)))
        throw Error('missing pick')
    } else tick()
    peak = Math.max(peak, r.foes.length)
    if (r.w > arrivals.length) arrivals.push(Math.round(r.t / 60))
    if (r.w === 17) w17 = [Math.round(r.wall.hp), r.party.map((o) => Math.round(o.dmg))]
  }
  let result = {
    wave: r.w,
    won: r.won,
    seconds: Math.round(r.t / 60),
    hp: Math.round(r.wall.hp),
    deaths: r.party.reduce((s, a) => s + (a.deaths || 0), 0),
    damage: r.party.map((a) => Math.round(a.dmg)),
    peak,
    w17,
    chests,
    unplayed: pending.length + bonus.length,
  }
  return detail ? { observed, result, arrivals, decisions } : result
}
const recordedExamples = {
  decisions: [
    [
      {
        line: 829,
        wave: 1,
        level: 0,
        shown: ['H2', 'H11', 'H5'],
        pick: 'H11',
      },
      {
        line: 847,
        wave: 1,
        level: 0,
        shown: ['H10', 'H2', 'H13'],
        pick: 'H13',
      },
      {
        line: 2949,
        wave: 3,
        level: 2,
        shown: [1077, 1089, 1081],
        pick: 1077,
      },
      {
        line: 2953,
        wave: 3,
        level: 2,
        shown: [1077, 1089, 1081],
        pick: 1089,
      },
      {
        line: 2955,
        wave: 3,
        level: 2,
        shown: [1077, 1089, 1081],
        pick: 1081,
      },
      {
        line: 3390,
        wave: 3,
        level: 2,
        shown: [1079, 1004, 1085],
        pick: 1079,
      },
      {
        line: 3397,
        wave: 4,
        level: 3,
        shown: ['H2', 'H5', 'H9'],
        pick: 'H9',
      },
      {
        line: 3413,
        wave: 5,
        level: 4,
        shown: [814, 806, 992],
        pick: 814,
      },
      {
        line: 3425,
        wave: 6,
        level: 5,
        shown: null,
        pick: null,
      },
      {
        line: 3430,
        wave: 7,
        level: 6,
        shown: ['H10', 'H5', 'H1'],
        pick: 'H10',
      },
      {
        line: 3457,
        wave: 8,
        level: 7,
        shown: [806, 1004, 996],
        pick: 806,
      },
      {
        line: 3460,
        wave: 9,
        level: 8,
        shown: [808, 807, 1090],
        pick: 807,
      },
      {
        line: 3467,
        wave: 10,
        level: 9,
        shown: [810, 910, 996],
        pick: 910,
      },
      {
        line: 3474,
        wave: 11,
        level: 10,
        shown: [911, 815, 1090],
        pick: 1090,
      },
      {
        line: 3487,
        wave: 12,
        level: 11,
        shown: null,
        pick: null,
      },
      {
        line: 3505,
        wave: 13,
        level: 12,
        shown: [1082, 808, 911],
        pick: 1082,
      },
      {
        line: 3510,
        wave: 14,
        level: 13,
        shown: [802, 816, 912],
        pick: 802,
      },
      {
        line: 3517,
        wave: 15,
        level: 14,
        shown: [902],
        pick: 902,
      },
      {
        line: 3519,
        wave: 15,
        level: 14,
        shown: [1000],
        pick: 1000,
      },
      {
        line: 3522,
        wave: 15,
        level: 14,
        shown: [1085],
        pick: 1085,
      },
      {
        line: 3529,
        wave: 15,
        level: 14,
        shown: [1002, 808, 904],
        pick: 904,
      },
      {
        line: 4304,
        wave: 16,
        level: 15,
        shown: [912, 1087, 996],
        pick: 1087,
      },
      {
        line: 4323,
        wave: 17,
        level: 16,
        shown: [803, 903, 810],
        pick: 903,
      },
      {
        line: 4325,
        wave: 18,
        level: 17,
        shown: null,
        pick: null,
      },
      {
        line: 4333,
        wave: 19,
        level: 18,
        shown: [996],
        pick: 996,
      },
      {
        line: 4340,
        wave: 19,
        level: 18,
        shown: [804, 1078, 1001],
        pick: 1078,
      },
      {
        line: 4345,
        wave: 20,
        level: 19,
        shown: [911, 992, 905],
        pick: 905,
      },
      {
        line: 4350,
        wave: 21,
        level: 20,
        shown: [906, 997, 816],
        pick: 906,
      },
      {
        line: 4353,
        wave: 22,
        level: 21,
        shown: [997],
        pick: 997,
      },
      {
        line: 4356,
        wave: 22,
        level: 21,
        shown: [998, 912, 816],
        pick: 998,
      },
      {
        line: 4363,
        wave: 23,
        level: 22,
        shown: [992, 911, 804],
        pick: 992,
      },
      {
        line: 4366,
        wave: 24,
        level: 23,
        shown: null,
        pick: null,
      },
      {
        line: 4375,
        wave: 25,
        level: 24,
        shown: [1001, 907, 804],
        pick: 907,
      },
      {
        line: 4384,
        wave: 26,
        level: 25,
        shown: [808, 1080, 914],
        pick: 1080,
      },
      {
        line: 4389,
        wave: 27,
        level: 26,
        shown: [911, 810, 808],
        pick: 808,
      },
      {
        line: 4399,
        wave: 28,
        level: 27,
        shown: [1091, 994, 1002],
        pick: 1091,
      },
      {
        line: 4407,
        wave: 29,
        level: 28,
        shown: [911, 816, 803],
        pick: 911,
      },
    ],
    [
      {
        line: 4574,
        wave: 1,
        level: 0,
        shown: ['H2', 'H13', 'H8'],
        pick: 'H2',
      },
      {
        line: 4597,
        wave: 1,
        level: 0,
        shown: ['H11', 'H13', 'H5'],
        pick: 'H5',
      },
      {
        line: 4608,
        wave: 2,
        level: 1,
        shown: [89, 401, 405],
        pick: 401,
      },
      {
        line: 4613,
        wave: 3,
        level: 2,
        shown: [402, 403, 405],
        pick: 402,
      },
      {
        line: 4623,
        wave: 4,
        level: 3,
        shown: ['H11', 'H9', 'H8'],
        pick: 'H9',
      },
      {
        line: 4632,
        wave: 5,
        level: 4,
        shown: [81, 806, 85],
        pick: 81,
      },
      {
        line: 4642,
        wave: 6,
        level: 5,
        shown: null,
        pick: null,
      },
      {
        line: 4647,
        wave: 7,
        level: 6,
        shown: ['H8', 'H11', 'H10'],
        pick: 'H8',
      },
      {
        line: 4666,
        wave: 8,
        level: 7,
        shown: [735, 802, 83],
        pick: 83,
      },
      {
        line: 4679,
        wave: 9,
        level: 8,
        shown: [731, 802, 77],
        pick: 77,
      },
      {
        line: 4689,
        wave: 10,
        level: 9,
        shown: [397, 727, 85],
        pick: 397,
      },
      {
        line: 4694,
        wave: 11,
        level: 10,
        shown: [806, 403, 814],
        pick: 403,
      },
      {
        line: 4697,
        wave: 12,
        level: 11,
        shown: null,
        pick: null,
      },
      {
        line: 4713,
        wave: 13,
        level: 12,
        shown: [806, 89, 810],
        pick: 810,
      },
      {
        line: 5486,
        wave: 14,
        level: 13,
        shown: [727, 82, 735],
        pick: 82,
      },
      {
        line: 5498,
        wave: 15,
        level: 14,
        shown: [405, 727, 735],
        pick: 405,
      },
      {
        line: 5505,
        wave: 16,
        level: 15,
        shown: [731, 739, 409],
        pick: 739,
      },
    ],
    [
      {
        line: 6635,
        wave: 1,
        level: 0,
        shown: ['H5', 'H11', 'H2'],
        pick: 'H5',
      },
      {
        line: 6649,
        wave: 1,
        level: 0,
        shown: ['H2', 'H13', 'H1'],
        pick: 'H1',
      },
      {
        line: 6675,
        wave: 2,
        level: 1,
        shown: [401, 397, 10],
        pick: 10,
      },
      {
        line: 6678,
        wave: 3,
        level: 2,
        shown: [401, 11, 405],
        pick: 11,
      },
      {
        line: 6683,
        wave: 4,
        level: 3,
        shown: ['H10', 'H8', 'H9'],
        pick: 'H10',
      },
      {
        line: 6699,
        wave: 5,
        level: 4,
        shown: [2, 397, 409],
        pick: 2,
      },
      {
        line: 6704,
        wave: 6,
        level: 5,
        shown: null,
        pick: null,
      },
      {
        line: 6709,
        wave: 7,
        level: 6,
        shown: ['H8', 'H13', 'H11'],
        pick: 'H13',
      },
      {
        line: 6720,
        wave: 8,
        level: 7,
        shown: [906, 1077, 914],
        pick: 1077,
      },
    ],
  ],
  ends: [
    {
      line: 4418,
      chapter: 1,
      layer: 30,
      result: 'success',
      hp: 1614,
      duration: 373,
      have_hero_die: 6,
      damage: [30979, 70136, 36176, 177230],
    },
    {
      line: 5516,
      chapter: 2,
      layer: 17,
      result: 'fail',
      hp: -32,
      duration: 251,
      have_hero_die: 11,
      damage: [41005, 17743, 23316, 24744],
    },
    {
      line: 6740,
      chapter: 2,
      layer: 9,
      result: 'quit',
      hp: 3150,
      duration: 124,
      have_hero_die: 0,
      damage: [6729, 10451, 4763, 1007],
    },
  ],
}
