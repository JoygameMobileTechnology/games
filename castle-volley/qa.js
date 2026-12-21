'use strict';
function installQA() {
  function reset() {
    suspended = false;
    fast = true;
    qaStore = new Map();
    book = new Journal(false, qaStore);
    pose = stress = false;
    swap = null;
    clearPointer();
    buttons = [];
    remainder = 0;
    start(1);
    enter();
  }
  function shoot(a) {
    down(180, 575);
    move(180 + 154 * sin(a * rad), 584 - 154 * cos(a * rad));
    up(180 + 154 * sin(a * rad), 584 - 154 * cos(a * rad));
  }
  function settle() {
    for (let i = 0; i < 20000 && live() && (sim.busy || !sim.ready); i++) sim.tick();
  }
  function settleScene(ms) {
    for (let i = 0; i < ms; i += 10) update(10);
  }
  function best() {
    let score = Infinity,
      angle = 0;
    for (let a = -rules.range; a <= rules.range; a += 2) {
      let h = Object.assign(new Court(sim.level), sim, {
        emit: () => {},
        cells: sim.cells.map((c) => ({ ...c })),
        barHits: sim.barHits.slice(),
        pending: [],
        future: [],
        balls: [],
      });
      let dir = angleAt(180 + 154 * sin(a * rad), 584 - 154 * cos(a * rad));
      h.release(dir);
      while (!h.end && h.busy) h.tick();
      let v = h.cells.reduce((s, c) => s + (isFinite(c.hp) ? c.hp : 0), 0);
      if (v < score) {
        score = v;
        angle = a;
      }
      if (!score) break;
    }
    return angle;
  }
  function clear() {
    for (let n = 0; n < 40 && live(); n++) {
      shoot(best());
      settle();
    }
  }
  async function play(mode) {
    reset();
    // The eight-board slice and the extended campaign are independently replayable.
    const limit = mode.endsWith('All') ? boards.length : 8;
    mode = mode.replace(/All$/, '');
    try {
      if (mode === 'afk') {
        for (let i = 0; i < 120 * 60 && !sim.end; i++) sim.tick();
        return { won: sim.end === 'win', elapsedMs: (sim.t / 120) * 1000 };
      }
      if (mode === 'noFire') {
        let overlaps = 0,
          first = '';
        for (let l = 1; l <= limit; l++) {
          start(l);
          enter();
          let cells = sim.cells.filter((c) => c.hp);
          for (let i = 0; i < 1480; i++) {
            sim.tick();
            for (const bar of sim.board.bars) {
              const along = sim.barAt(sim.t, bar);
              for (const cell of cells) {
                const dist = Math.abs((bar.vertical ? cell.x : cell.y) - bar.fixed),
                  len = Math.abs((bar.vertical ? cell.y : cell.x) - along);
                if (dist < cell.size / 2 + 0.29 && len < cell.size / 2 + 1.37) {
                  overlaps++;
                  first ||= l + ':bar/' + cell.i;
                }
              }
            }
          }
          for (let a of cells)
            for (let b of cells) {
              let sum = (a.size + b.size) / 2;
              if (a.i < b.i && Math.abs(a.x - b.x) < sum && Math.abs(a.y - b.y) < sum) {
                overlaps++;
                first ||= l + ':' + a.i + '/' + b.i;
              }
            }
        }
        return { levels: limit, overlaps, first };
      }
      if (mode === 'campaign') {
        let cleared = 0,
          startedClean = book.data.clearedMask === 0 && book.open === 1;
        for (let n = 1; n <= limit && book.open >= n; n++) {
          if (sim.level !== n || book.wins !== n - 1) break;
          clear();
          if (book.wins !== n || sim.end !== 'win') break;
          cleared++;
          settleScene(4050);
          if (n < limit) {
            paint();
            const next = buttons.find((b) => b.name === 'Continue');
            if (!next) break;
            down(next.x, next.y);
            up(next.x, next.y);
            settleScene(1680);
            if (screenId === 'countdown' && intro()) {
              paint();
              down(180, 446);
              up(180, 446);
              settleScene(1900);
            }
          }
        }
        return { cleared, startedClean };
      }
      if (mode === 'pause') {
        let init = book.data.dew;
        clear();
        const before = elapsed;
        setSuspended(true);
        settleScene(1500);
        if (elapsed !== before || screenId !== 'celebration') throw Error('Victory advanced while suspended');
        setSuspended(false);
        settleScene(4050);
        book = new Journal(false, qaStore);
        let rewardPersisted = book.data.dew === init + boards[0].firstClearDew && book.data.clearedMask === 1;
        start(1);
        enter();
        clear();
        return { grants: (book.data.dew - init) / boards[0].firstClearDew, rewardPersisted };
      }
      if (mode === 'sandbox') {
        let initial = JSON.stringify(book.data);
        switchMode();
        settleScene(740);
        let allUnlocked = book.open === boards.length && book.data.clearedMask === 255;
        start(8);
        enter();
        power('beam');
        down(180, 400);
        up(180, 400);
        settleScene(1800);
        power('shower');
        shoot(15);
        toggle('music');
        switchMode();
        settleScene(740);
        return { allUnlocked, campaignUnchanged: initial === JSON.stringify(book.data) };
      }
      throw Error('Unknown replay');
    } finally {
      fast = false;
      stamp = 0;
      paint();
    }
  }
  async function show(id, stressTest = false) {
    reset();
    stress = stressTest;
    const phase = id;
    // Comparison poses use the same stage and progress as their study moment.
    // Keep additional, mismatched examples separate for tooling and art review.
    const alias = {
      partial: 'hud',
      reveal: 'countdown',
      victory: 'results',
      drillGuide: 'beam',
      lesson4: 'countdown',
      clear3: 'results',
      clear5: 'results',
      clear6: 'results',
      gift4: 'results',
      gift7: 'results',
      clear8: 'results',
      clear9: 'results',
      poster2: 'results',
      replay7: 'results',
      sandbox8: 'results',
      home4: 'home',
      returnHome: 'home',
      firstWin: 'results',
    };
    const ready = /^ready([1-8])$/.exec(phase);
    id = ready ? 'hud' : alias[phase] || id;
    const l =
      ready ? Number(ready[1]) : {
        lesson4: 4,
        clear3: 3,
        clear5: 5,
        clear6: 6,
        gift4: 4,
        gift7: 7,
        clear8: 8,
        clear9: 9,
        replay7: 7,
        sandbox8: 8,
        poster2: 2,
        home4: 4,
        row: 12,
        blast: 17,
        beam: 8,
        shower: 5,
        guide: 1,
        opening: 1,
        pause: 2,
        confirm: 2,
        out: 3,
        failed: 3,
        hud: 1,
        results: 1,
        countdown: 1,
        home: 2,
        settings: 2,
        celebration: 2,
      }[phase] ??
      { beam: 8, hud: 1, results: 1, countdown: 1, home: 2 }[id] ??
      4;
    if (phase === 'sandbox8') book = new Journal(true, qaStore);
    for (let i = 1; i < l; i++) book.win(i);
    if (phase === 'replay7') book.win(7);
    start(l);
    if (id !== 'countdown') enter();
    for (let i = 0; i < 87 && live(); i++) sim.tick();
    if (['shop', 'tools'].includes(id)) {
      home();
      page = previousPage = 0;
      id = 'home';
    }
    if ((id === 'home' && !['shop', 'tools'].includes(phase)) || localPages.includes(id)) {
      if (l === 2) book.lose();
      home();
    }
    if (id === 'pause' || id === 'confirm') {
      pause();
      discard = 'Leave';
    }
    if (id === 'out' || id === 'failed') {
      while (live() && sim.volley) {
        shoot(0);
        settle();
      }
    }
    if (!ready && id === 'hud' && l === 1) {
      for (const degrees of [-15, -25]) {
        shoot(degrees);
        settle();
      }
    }
    if (id === 'celebration' || id === 'results') clear();
    if (powers.some((p) => p.key === id)) power(id);
    else setScene(id);
    elapsed = id === 'countdown' ? (l === 1 ? 320 : 730) : id === 'celebration' ? 875 : 1800;
    if (phase === 'reveal') elapsed = 685;
    clock += 1600;
    pose = phase !== 'drillGuide';
    fast = false;
    stamp = 0;
    paint();
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }
  async function dense() {
    reset();
    start(8);
    enter();
    power('shower');
    shoot(-30);
    settleScene(510);
    shoot(38);
    fast = false;
    stamp = 0;
    paint();
  }
  window.sonarQA = {
    play,
    dense,
    show,
    get frames() {
      return frames;
    },
  };
}
boot();
