// Draws one level: cells, chip stacks, tray and obstacles, and plays what the simulation reports. All motion runs on the game clock.
(function (W) {
  'use strict';
  const G = W.Gfx, T = G.T, { top, run } = W.Decide;
  const CHIP = 0.13, WELL = 0.39, BASE = 0.203, TRAY_Z = -4.375, TRAY_X = 1.05, TRAY_BASE = 0.2, MID = -0.425;
  // animation preset 0 of the game
  const FLIP = 0.45, STAG = 0.043, SHRINK = 0.25;
  const FXCOL = ['#ee0f3c', '#43de00', '#0074ff', '#ffae00', '#b700fa', '#00f2ff', '#ff80fd', '#46507b', '#e76440', '#dbedff'];
  const ease = window.SonarCore.ease;

  function create(stage, fx, sfx, goalPoint) {
    const scene = stage.scene, root = new T.Group(); root.position.z = MID; scene.add(root);
    const tw = window.SonarCore.createTweens(); let timers = [], now = 0;
    const at = (t, f) => timers.push({ t: now + t, f });
    const inst = W.Level.COLORS.map((_, c) => { const m = new T.InstancedMesh(G.geo('CHIP'), G.chipMat(c), 420); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(420 * 3), 3); m.count = 0; m.frustumCulled = false; m.layers.enable(1); scene.add(m); return m; });
    let sim = null, cells = [], tray = [null, null, null], trayG = null, loose = [], loose3d = [], busy = {}, crown = null, wand = null, angle = 0, hi = -1;
    const mBase = G.mat('HexagonCell'), mHi = (() => { const m = G.mat('HexagonCell').clone(), h = G.mat('HexagonCellHighlighted'); Object.keys(m.uniforms).forEach(k => { m.uniforms[k] = /^(tMain|tMask|sMain|sGrad|tGrad)/.test(k) ? G.mat('HexagonCell').uniforms[k] : h.uniforms[k]; }); return m; })();
    const mDim = (() => { const m = G.mat('StackGeneratorDim'); return m; })();

    const mkStack = (cols, pos, inBoard) => ({ chips: cols.map(c => ({ c, x: 0, y: 0, z: 0, s: 1, q: null, w: 0 })), x: pos[0], y: pos[1], z: pos[2], s: 1, sy: 1, dim: 1, pad: 0, board: inBoard, tx: 0, tz: 0 });
    const cellPos = i => [sim.level.pos[i][0], 0, sim.level.pos[i][1] - MID];
    const world = (i, y = 0.2) => root.localToWorld(new T.Vector3(cellPos(i)[0], y, cellPos(i)[2]));
    const px = (i, y) => stage.project(world(i, y));

    function clear() { root.clear(); loose = []; loose3d.forEach(r => scene.remove(r)); loose3d = []; if (trayG) scene.remove(trayG); if (crown) scene.remove(crown.g); if (wand) scene.remove(wand); wand = null; crown = null; trayG = null; cells = []; tray = [null, null, null]; tw.clear(); timers = []; busy = {}; hi = -1; angle = 0; root.rotation.y = 0; fx.clear(); }

    function load(s) {
      clear(); sim = s;
      sim.cells.forEach(c => {
        const p = cellPos(c.i), g = new T.Group(); g.position.set(p[0], 0, p[2]);
        const b = G.prefab('HexagonCell'); g.add(b); root.add(g);
        cells[c.i] = { g, base: b, mesh: b.userData.get('hexagon_base'), dim: b.userData.get('CellDim'), shadow: b.userData.get('AmbientShadow'), st: mkStack(c.s, p, true), ob: null, cur: null, s: 1 };
      });
      sim.cells.forEach(c => { if (c.curtain) { cells[c.i].cur = obstacle('curtain', c, c.curtain); cells[c.i].hidden = true; } if (c.well) { cells[c.i].well = obstacle('well', c); cells[c.i].st.pad = WELL; } if (c.ob) { cells[c.i].ob = obstacle(c.ob.type, c, c.ob.n); if (c.curtain && cells[c.i].ob) cells[c.i].ob.g.visible = false; } });
      sim.fronts().forEach(i => { cells[i].mesh.userData.mesh.material = mDim; });
      trayG = G.prefab('SpawnPointsParent'); trayG.position.set(0, 0, TRAY_Z); scene.add(trayG);
      sim.tray.forEach((t, k) => { tray[k] = t ? mkStack(t, [(k - 1) * TRAY_X, 0, TRAY_Z], false) : null; });
      setTrayMarks(); chipsUpdate();
    }
    const hideBase = i => { cells[i].mesh.visible = false; };
    function setTrayMarks() { if (!trayG) return; ['empty_stack_left', 'empty_stack_middle', 'empty_stack_right'].forEach((n, k) => { trayG.userData.get(n).visible = true; trayG.userData.get('SpawnPoint-' + k).visible = !!tray[k]; }); }

    // ---- obstacles
    const NAMES = { lock: 'CellLockObstacle', coin: 'CoinLockObstacle', well: 'ChipGeneratorObstacle', curtain: 'CurtainObstacle', crate: 'CrateObstacle', chicken: 'ChickenObstacle', gen: 'StackGeneratorObstacle', ice: 'IceObstacle', firework: 'FireworkObstacle', wood: 'WoodMachineObstacle' };
    function obstacle(type, c, n) {
      if (type === 'wood' && c.ob.order !== 1) { cells[c.i].dim.visible = true; return { type, g: new T.Group(), tail: true }; }
      const g = G.prefab(NAMES[type]), u = g.userData, cell = cells[c.i]; cell.g.add(g); const o = { type, g, u, n, i: c.i };
      if (type !== 'curtain' && type !== 'chicken' && type !== 'wood') hideBase(c.i);
      if (type === 'lock' || type === 'curtain') u.number(String(n));
      if (type === 'coin') u.number('50');
      if (type === 'well' || type === 'gen') cell.shadow.visible = false;
      if (type === 'crate') crateLook(o);
      if (type === 'ice') iceLook(o);
      if (type === 'gen') {
        g.rotation.y = c.ob.dir * Math.PI / 3; u.number(String(n)); const cnt = u.get('CountParent'); cnt.rotation.y = -g.rotation.y; o.spin = -g.rotation.y;
        cell.gst = mkStack(c.ob.next || [], cellPos(c.i), true); cell.gst.dim = 0.72; cell.gst.y = -0.02;
      }
      if (type === 'firework') { o.rockets = []; for (let k = 1; k <= 4; k++) { const h = u.get('Firework_Container_' + k), r = rocket(); r.visible = k <= n; h.add(r); o.rockets.push(r); } }
      if (type === 'wood') { g.rotation.y = c.ob.dir * Math.PI / 3; const m = sim.wood[c.ob.id]; o.v = m.n; woodLook(o, m.n); }
      return o;
    }
    function rocket() { return G.prefab('FireworkEffect'); }
    function crateLook(o) { o.u.get('piece_left').visible = o.n >= 3; o.u.get('piece_right').visible = o.n >= 2; }
    function iceLook(o) { for (let k = 1; k <= 3; k++) o.u.get('IceStateParentView_' + k).visible = k === 4 - o.n; }
    function woodLook(o, v) {
      const h = o.u.get('wood_holder'); h.position.z = v * 0.4535;
      h.children.forEach(p => { if (!/^WoodPiece/.test(p.name)) { return; } p.children.forEach(q => { q.visible = h.position.z + p.position.z + q.position.z > -0.12; }); });
      const len = Math.max(0.05, v * 0.4535), sh = o.u.get('ContactShadow').userData.sprite, sd = o.u.get('Shadow').userData.sprite;
      sh.scale.y = sd.scale.y = len; sh.position.y = sd.position.y = -len / 2;
    }
    function removeObstacle(i, keepBase) {
      const c = cells[i], o = c.ob; if (!o) return; c.ob = null; cells[i].g.remove(o.g); if (!keepBase) { c.mesh.visible = true; c.shadow.visible = true; }
      c.dim.visible = false;
    }
    const popIn = (o, from = 0.6, d = 0.3) => { o.scale.setScalar(from); tw.to(o.scale, { x: 1, y: 1, z: 1 }, d, { ease: 'outBack' }); };
    const punch = (o, a = 1.12) => { o.scale.setScalar(a); tw.to(o.scale, { x: 1, y: 1, z: 1 }, 0.25, { ease: 'outBack' }); };

    // ---- chips to the GPU
    const M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
    function chipsUpdate() {
      inst.forEach(m => { m.count = 0; }); root.updateMatrixWorld();
      const draw = (st, gone) => {
        if (!st || !st.chips.length || st.hide) return;
        E.set(st.tx, 0, st.tz); Q.setFromEuler(E); M2.compose(P.set(st.x, st.y + st.pad, st.z), Q, S.set(st.s, st.s * st.sy, st.s)); if (st.board) M2.premultiply(root.matrixWorld);
        const base = st.board === false ? TRAY_BASE : BASE;
        for (let k = 0; k < st.chips.length; k++) {
          const c = st.chips[k]; if (c.s <= 0.001) continue; const m = inst[c.c]; if (m.count >= 420) continue;
          M.compose(P.set(c.x, base + k * CHIP + c.y, c.z), c.q || Q.identity(), S.set(c.s, c.s, c.s)).premultiply(M2); m.setMatrixAt(m.count, M);
          const a = m.instanceColor.array, j = m.count * 3; a[j] = st.dim; a[j + 1] = c.w; a[j + 2] = 0; m.count++;
        }
      };
      cells.forEach(c => { if (c.cur && !c.cur.open) return; draw(c.st); if (c.gst) draw(c.gst); }); tray.forEach(s => draw(s)); loose.forEach(s => draw(s));
      inst.forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.visible = m.count > 0; });
    }

    // ---- moves reported by the simulation. Each returns how long it takes.
    function sound(n, o) { sfx.play(n, o); }
    function merge(ev, step) {
      const a = cells[ev.from].st, b = cells[ev.to].st, dx = a.x - b.x, dz = a.z - b.z, len = Math.hypot(dx, dz), dir = new T.Vector3(-dx / len, 0, -dz / len), ax = new T.Vector3(dir.z, 0, -dir.x);
      const moved = a.chips.splice(a.chips.length - ev.n, ev.n).reverse(), from0 = a.chips.length + ev.n - 1; busy[ev.from] = busy[ev.to] = 1;
      moved.forEach((c, k) => {
        const i1 = b.chips.length; b.chips.push(c); const y0 = (from0 - k - i1) * CHIP + a.pad - b.pad, peak = Math.max(0, y0) + 0.5 + Math.min(0.2, ev.n * 0.02), q = new T.Quaternion(), o = { t: 0 };
        c.x = dx; c.z = dz; c.y = y0;
        tw.to(o, { t: 1 }, FLIP, { delay: k * STAG, ease: 'linear', onUpdate: () => {
          const t = o.t, h = ease.inOutQuad ? ease.inOutQuad(t) : t, up = t < 0.5 ? 1 - (1 - t * 2) ** 2 : 1 - (t * 2 - 1) ** 2;
          c.x = dx * (1 - h); c.z = dz * (1 - h); c.y = t < 0.5 ? y0 + (peak - y0) * up : peak * up; c.q = q.setFromAxisAngle(ax, Math.PI * Math.min(1, h * 1.04));
        }, onDone: () => { c.x = c.z = c.y = 0; c.q = null; b.sy = 0.985; tw.to(b, { sy: 1 }, 0.1); } });
        at(k * STAG + FLIP * 0.9, () => sound('flip', { pitch: Math.min(2, 1.0595 ** (k + step * 2)), volume: 0.8 }));
      });
      const d = FLIP + STAG * (ev.n - 1); at(d, () => { delete busy[ev.from]; delete busy[ev.to]; }); return d + 0.06;
    }
    function shrinkChips(list, d0 = 0) {
      let t = d0, gap = 0.03; const order = list.slice().reverse();
      order.forEach(c => { tw.to(c, { s: 0 }, SHRINK, { delay: t, ease: 'inBack' }); t += gap; gap = Math.max(0.018, gap - 0.0015); }); return t + SHRINK;
    }
    function rays(p, color, big = 1) {
      fx.burst({ img: 'vfx_light_ray', c: '#ffe14a', x: p.x, y: p.y, n: 12, even: true, align: true, r0: 0.42, v0: 0.5, v1: 0.9, size: 0.16 * big, life: 0.42, s0: 1, s1: 0.2, stretch: 1.6 });
      fx.burst({ img: ['vfx_star_01', 'vfx_smooth_circle'], c: [color, '#fff6c8'], x: p.x, y: p.y, n: 12, v0: 0.6, v1: 2, g: 1.5, size: 0.15, sizeV: 0.12, life: 0.55, s1: 0, drag: 2 });
    }
    function sparkToGoal(p, type, color, n, delay, arrive, icon) {
      const g = goalPoint(type); if (!g) { if (arrive) at(delay, arrive); return; }
      for (let k = 0; k < n; k++) fx.fly({ img: icon || 'vfx_star_01', c: icon ? null : color, x: p.x + (fx.rnd() - 0.5) * 24, y: p.y + (fx.rnd() - 0.5) * 18, tx: g.x, ty: g.y, bx: (fx.rnd() - 0.5) * 120, by: 20, size: icon ? 0.55 : 0.24, life: 0.55 + fx.rnd() * 0.12, delay: delay + k * 0.03, trail: icon ? '#fff2b0' : color, s1: icon ? 0.7 : 0.8, vr: icon ? 0 : 5 });
      at(delay + 0.6, arrive || (() => {}));
    }

    function collect(ev, ui) {
      let end = 0; const early = ev.list.filter(l => !l.late);
      const doStack = (l, d0) => {
        const c = cells[l.cell], st = c.st, gone = st.chips.splice(st.chips.length - l.n, l.n), hold = Object.assign({}, st, { chips: gone, y: st.y + st.chips.length * CHIP, pad: st.pad }); loose.push(hold); busy[l.cell] = 1;
        gone.forEach(x => { tw.to(x, { w: 0.35 }, 0.06, { delay: d0 }); }); tw.to(hold, { sy: 0.92 }, 0.08, { delay: d0 });
        const d = shrinkChips(gone, d0 + 0.09), p = px(l.cell, 0.2 + (st.chips.length + l.n * 0.6) * CHIP);
        at(d0 + 0.02, () => { sound('collect', { pitch: 1 + (l.n - 10) * 0.02 }); }); at(d0 + 0.14, () => rays(p, FXCOL[l.color], 1 + Math.min(0.5, l.n * 0.02)));
        if (ui.popup) at(d0 + 0.12, () => ui.popup(p, l.n));
        sparkToGoal(p, 'hex', FXCOL[l.color], Math.min(9, 3 + (l.n >> 1)), d0 + 0.25, () => ui.goal('hex', l.goal));
        at(d, () => { loose.splice(loose.indexOf(hold), 1); delete busy[l.cell]; }); end = Math.max(end, d);
        ev.fx.filter(f => f.by === l.cell && f.type !== 'rocket').forEach(f => { end = Math.max(end, d0 + 0.3 + hit(f, d0 + 0.3, ui)); });
      };
      early.forEach((l, k) => doStack(l, k * 0.12));
      if (ev.wand !== undefined && !early.length) ev.fx.filter(f => f.type !== 'rocket' && f.by === ev.wand).forEach((f, k) => { end = Math.max(end, hit(f, k * 0.16, ui) + k * 0.16); });
      let r = 0; ev.fx.forEach((f, k) => {
        if (f.type !== 'rocket') return; const t0 = 0.4 + r * 0.22; r++; const land = t0 + launch(f, t0);
        const late = f.stack && ev.list.find(l => l.late && l.cell === f.cell && !l.shown); if (late) { late.shown = 1; doStack(late, land); }
        const nx = ev.fx[k + 1]; if (!f.stack && nx && nx.type !== 'rocket' && nx.by === f.from) end = Math.max(end, land + hit(nx, land, ui)); end = Math.max(end, land + 0.15);
      });
      (ev.ticks || []).forEach(k => { const c = cells[k.cell], o = k.type === 'curtain' ? c.cur : c.ob; if (!o) return; at(0.45, () => { o.u.number(String(k.left)); punch(o.u.get('info'), 1.18); }); });
      ev.opened.forEach(k => { at(0.6, () => k.type === 'curtain' ? openCurtain(k.cell) : openLock(k.cell)); end = Math.max(end, 1.0); });
      return end + 0.05;
    }

    function hit(f, t, ui) {
      const c = cells[f.cell], p = px(f.cell, 0.7);
      if (f.type === 'crate') {
        const o = c.ob; at(t, () => {
          if (!o) return; sound('crate' + Math.max(1, Math.min(3, 3 - f.left))); o.n = f.left;
          fx.burst({ img: 'obstacle_wood_machine_leaf_01', c: '#c98142', x: p.x, y: p.y, n: 9, v0: 1, v1: 3, g: 9, size: 0.12, sizeV: 0.1, life: 0.6, s1: 0.4, vr: 14 }); fx.burst({ img: 'obstacle_crate_screw', x: p.x, y: p.y, n: 4, v0: 1.4, v1: 2.6, g: 9, size: 0.1, life: 0.6, s1: 0.8, vr: 12 });
          fx.burst({ img: 'vfx_smoke_01', c: '#f1d8b5', x: p.x, y: p.y, n: 5, v0: 0.3, v1: 0.9, size: 0.4, life: 0.4, s0: 0.5, s1: 1.2, a: 0.7 });
          if (f.left > 0) { crateLook(o); punch(o.g, 1.14); } else { sparkToGoal(p, 'crate', null, 1, 0, () => ui.goal('crate', f.goal), 'obstacle_crate_collect_image'); shrinkOut(o.g, () => { removeObstacle(f.cell); popIn(c.base, 0.94); }, f.cell); }
        }); return 0.35;
      }
      if (f.type === 'ice') {
        const o = c.ob; at(t, () => {
          if (!o) return; sound('ice'); o.n = f.left; fx.burst({ img: 'obstacle_ice_collect_sprite', x: p.x, y: p.y, n: 9, v0: 1, v1: 3, g: 8, size: 0.1, sizeV: 0.12, life: 0.6, s1: 0.2, vr: 10 }); fx.burst({ img: 'vfx_smoke_01', c: '#c9f6ff', x: p.x, y: p.y, n: 5, v0: 0.3, v1: 0.8, size: 0.4, life: 0.4, s0: 0.5, s1: 1.2, a: 0.7 });
          if (f.left > 0) { iceLook(o); punch(o.g, 1.08); } else { sparkToGoal(p, 'ice', null, 1, 0, () => ui.goal('ice', f.goal), 'ingame_objective_ice'); removeObstacle(f.cell, !!c.well); popIn(c.base, 0.8); c.st.s = 1.1; tw.to(c.st, { s: 1 }, 0.25, { ease: 'outBack' }); }
        }); return 0.35;
      }
      if (f.type === 'chicken') {
        at(t, () => { sound('egg'); chickenHop(c.ob); fx.burst({ img: 'vfx_chicken_feather', x: p.x, y: p.y, n: 6, v0: 0.6, v1: 1.7, g: 2, size: 0.16, sizeV: 0.08, life: 0.9, s1: 0.7, vr: 6, drag: 1.5 }); sparkToGoal(p, 'egg', null, 1, 0.05, () => ui.goal('egg', f.goal), 'obstacle_chicken_collect'); if (f.asleep) at(0.7, sleepChickens); }); return 0.3;
      }
      if (f.type === 'firework') { const o = c.ob; at(t, () => { if (o) { punch(o.g, 1.1); if (f.left <= 0) at(0.35, () => shrinkOut(o.g, () => { removeObstacle(f.cell); popIn(c.base, 0.94); }, f.cell)); } }); return f.left <= 0 ? 0.7 : 0.2; }
      if (f.type === 'wood') {
        const head = cells.find(k => k.ob && k.ob.type === 'wood' && !k.ob.tail && sim.level.cells[k.ob.i].ob.id === f.id); if (!head) return 0; const o = head.ob, hp = px(o.i, 1.0);
        at(t, () => {
          sound('wood'); const s = { v: o.v }; o.v = f.left; tw.to(s, { v: f.left }, 0.5, { ease: 'inOutQuad', onUpdate: () => woodLook(o, s.v) }); punch(o.g, 1.05);
          fx.burst({ img: 'obstacle_wood_machine_leaf_01', c: '#d79a5b', x: hp.x, y: hp.y, n: 10, v0: 1, v1: 2.6, a0: 1.57, spread: 2, g: 8, size: 0.08, sizeV: 0.08, life: 0.6, s1: 0.4, vr: 14 });
          sparkToGoal(hp, 'wood', null, 1, 0.15, () => ui.goal('wood', f.goal), 'obstacle_wood_machine_collect_icon');
          at(0.45, () => f.freed.forEach(i => { if (i !== o.i) { removeObstacle(i); popIn(cells[i].base, 0.85); } else shrinkOut(o.g, () => { removeObstacle(i); popIn(cells[i].base, 0.94); }, i); }));
        }); return 0.75;
      }
      return 0;
    }
    function shrinkOut(g, done, i) { if (i !== undefined) cells[i].mesh.visible = true; /* the cell shows under the shrinking piece */ tw.to(g.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.22, { ease: 'inBack', onDone: done }); }
    function launch(f, t0) {
      const o = cells[f.from].ob, a = world(f.from, 0.6), b = f.cell >= 0 ? world(f.cell, 0.4) : a.clone().add(new T.Vector3(0, 3, 2)), life = 0.62;
      const mid = a.clone().add(b).multiplyScalar(0.5).add(new T.Vector3(0.25, 3.2, 0.3)); let r = null, e = 0;
      at(t0, () => {
        if (o && o.rockets) { const x = o.rockets.filter(k => k.visible).pop(); if (x) x.visible = false; }
        sound('rocket'); r = rocket(); scene.add(r); loose3d.push(r); const s = { t: 0 }, p0 = a.clone(), up = new T.Vector3(0, 1, 0);
        tw.to(s, { t: 1 }, life, { ease: 'inOutQuad', onUpdate: () => {
          const t = s.t, q = 1 - t, p = new T.Vector3().addScaledVector(a, q * q).addScaledVector(mid, 2 * q * t).addScaledVector(b, t * t), d = p.clone().sub(p0); if (d.lengthSq() > 1e-6) r.quaternion.setFromUnitVectors(up, d.normalize()); p0.copy(p); r.position.copy(p); r.scale.setScalar(1.15);
          const c = stage.project(p); if (e++ % 2 === 0) fx.burst({ img: ['vfx_star_01', 'vfx_smooth_circle'], c: ['#ffd23c', '#ff8a2a', '#ffffff'], x: c.x, y: c.y, n: 2, v0: 0.1, v1: 0.5, size: 0.13, life: 0.35 });
        }, onDone: () => { scene.remove(r); loose3d.splice(loose3d.indexOf(r), 1); } });
      });
      at(t0 + life, () => { const c = stage.project(b); sound('boom'); fx.ring(c.x, c.y, 0.8, '#fff3b0'); fx.burst({ img: ['vfx_star_01', 'vfx_star_03'], c: ['#ff4f6d', '#ffd23c', '#4fd0ff', '#7dff6a'], x: c.x, y: c.y, n: 20, even: true, v0: 1.2, v1: 3, g: 2, size: 0.16, sizeV: 0.1, life: 0.6, drag: 1.5, vr: 8 }); });
      return life;
    }
    function chickenHop(o) { if (!o) return; const k = o.u.get('Chicken'), b = o.u.get('Body'), s = { t: 0 }, y0 = -0.04; tw.to(s, { t: 1 }, 0.4, { ease: 'linear', onUpdate: () => { const h = Math.sin(Math.PI * s.t); b.position.y = y0 + h * 0.18; k.scale.set(1 + 0.08 * Math.cos(s.t * 6.28), 1.18 - 0.12 * Math.cos(s.t * 6.28) + 0.0, 1); o.u.get('wings_left').rotation.z = -h * 0.9; o.u.get('wings_right').rotation.z = h * 0.9; }, onDone: () => { k.scale.set(1, 1, 1.18); b.position.y = y0; } }); }
    function sleepChickens() { sound('sleep'); cells.forEach(c => { if (c.ob && c.ob.type === 'chicken') { const u = c.ob.u; u.get('EyesClosed').visible = true; u.get('Eyes').visible = false; const z = u.get('SleepIcons'); z.visible = true; z.children.forEach(k => tw.to(k.scale, { x: 1, y: 1, z: 1 }, 0.4, { ease: 'outBack' })); c.ob.asleep = true; } }); }
    function openLock(i) {
      const c = cells[i], o = c.ob; if (!o) return; const p = px(i, 0.2); sound(o.type === 'coin' ? 'coinopen' : 'unlock');
      fx.burst({ img: 'vfx_star_01', c: ['#ffe14a', '#ffffff'], x: p.x, y: p.y, n: 14, even: true, r0: 0.3, v0: 0.8, v1: 1.8, size: 0.14, sizeV: 0.1, life: 0.5 }); fx.ring(p.x, p.y, 0.55, '#ffe58a'); shrinkOut(o.g, () => { removeObstacle(i); popIn(c.base, 0.94); }, i);
    }
    function openCurtain(i) {
      const c = cells[i], o = c.cur; if (!o) return; o.open = true; if (c.ob) c.ob.g.visible = true; const p = px(i, 0.6); sound('curtain');
      fx.burst({ img: 'vfx_star_01', c: ['#ffd23c', '#d9b3ff'], x: p.x, y: p.y, n: 16, v0: 0.8, v1: 2.2, g: 2, size: 0.13, sizeV: 0.1, life: 0.6 });
      o.u.get('info').visible = false; tw.to(o.g.position, { y: 1.1 }, 0.4, { ease: 'inOutQuad' }); tw.to(o.g.scale, { x: 0.05, y: 0.35, z: 0.05 }, 0.42, { ease: 'inBack', onDone: () => { c.g.remove(o.g); c.cur = null; } });
    }
    function grow(i, cols, ev) { // hex well: the stack rises out of the hole
      const st = mkStack(cols, cellPos(i), true); cells[i].st = st; busy[i] = 1; st.pad = WELL; st.y = -0.8; st.s = 0.27; sound('well'); tw.to(st, { y: 0.4 }, 0.23, { ease: 'outQuad', onDone: () => tw.to(st, { y: 0 }, 0.15, { ease: 'inQuad' }) }); tw.to(st, { s: 1 }, 0.23);
      const p = px(i, 0.4); at(0.15, () => { fx.burst({ img: 'vfx_light_ray', c: '#fff0a0', x: p.x, y: p.y, n: 9, even: true, align: true, r0: 0.4, v0: 0.4, v1: 0.8, size: 0.12, life: 0.35, stretch: 1.5 }); }); at(0.36, () => { delete busy[i]; }); return 0.42;
    }
    function push(ev) {
      const c = cells[ev.cell], d = cells[ev.to], g = c.gst, o = c.ob, a = cellPos(ev.cell), b = cellPos(ev.to); d.st = mkStack(ev.stack, a, true); d.st.dim = 0.72; g.chips = []; busy[ev.to] = 1; sound('gen'); punch(o.g, 1.06);
      tw.to(d.st, { x: b[0], z: b[2] }, 0.34, { ease: 'inOutQuad' }); tw.to(d.st, { dim: 1 }, 0.3); const h = { t: 0 }; tw.to(h, { t: 1 }, 0.34, { ease: 'linear', onUpdate: () => { d.st.y = Math.sin(Math.PI * h.t) * 0.12; } });
      at(0.34, () => { delete busy[ev.to]; });
      if (ev.left > 0) { o.u.number(String(ev.left)); at(0.2, () => { g.chips = mkStack(ev.nextStack, a, true).chips; g.s = 0.2; tw.to(g, { s: 1 }, 0.25, { ease: 'outBack' }); }); }
      else { o.u.number('0'); at(0.3, () => shrinkOut(o.g, () => { removeObstacle(ev.cell); c.gst = null; popIn(c.base, 0.94); d.mesh.userData.mesh.material = mBase; }, ev.cell)); return 0.75; }
      return 0.5;
    }
    function place(ev) {
      const st = tray[ev.slot], b = cellPos(ev.cell), v = root.worldToLocal(new T.Vector3(st.x, st.y, st.z)); tray[ev.slot] = null; st.board = true; st.x = v.x; st.y = v.y - 0.03; st.z = v.z; st.tx = st.tz = 0; cells[ev.cell].st = st; busy[ev.cell] = 1;
      tw.to(st, { x: b[0], z: b[2] }, 0.1, { ease: 'outQuad' }); tw.to(st, { y: 0 }, 0.13, { ease: 'inQuad', onDone: () => { sound('drop'); st.sy = 0.93; tw.to(st, { sy: 1 }, 0.16, { ease: 'outBack' }); delete busy[ev.cell]; const p = px(ev.cell, 0.1); fx.burst({ img: 'vfx_smoke_01', c: '#fff1dc', x: p.x, y: p.y, n: 8, even: true, r0: 0.4, v0: 0.3, v1: 0.6, size: 0.18, life: 0.3, s0: 0.6, s1: 1.1, a: 0.6 }); } });
      highlight(-1); setTrayMarks(); return 0.16;
    }
    // new tray: whole stacks slide in from the right, slot 1, 2, 3
    function dealTray(stacks, d0 = 0) {
      stacks.forEach((t, k) => { if (!t) return; const st = mkStack(t, [(k - 1) * TRAY_X + 4.2, 0, TRAY_Z], false); st.incoming = true; tray[k] = st; tw.to(st, { x: (k - 1) * TRAY_X }, 0.36, { delay: d0 + k * 0.27, ease: 'outBack', onDone: () => { st.incoming = false; st.home = true; } }); at(d0 + k * 0.27 + 0.2, () => sound('slide', { volume: 0.5 })); }); setTrayMarks(); return d0 + 0.9;
    }
    function hideTray(d = 0.2) { tray.forEach((s, k) => { if (s) { tw.to(s, { s: 0 }, d, { ease: 'inBack', onDone: () => { if (tray[k] === s) tray[k] = null; setTrayMarks(); } }); } }); return d; }

    // ---- drag
    let drag = null;
    function pick(x, y) {
      const g = stage.ground(x, y, 0.35); let best = -1, bd = 1.2; // the game's tray pick range
      tray.forEach((s, k) => { if (!s || s.incoming || s.back) return; const d = Math.hypot(g.x - (k - 1) * TRAY_X, g.z - TRAY_Z); if (d < bd) { bd = d; best = k; } }); return best;
    }
    function lift(slot, x, y) { drag = { slot, st: tray[slot], tx: 0, tz: 0, ty: 0 }; sound('pickup'); move(x, y); drag.st.lifted = true; }
    function move(x, y) {
      if (!drag) return -1; const g = stage.ground(x, y); drag.gx = g.x; drag.gz = g.z + 0.5; drag.gy = 1.5;
      let best = -1, bd = 0.62; const v = root.worldToLocal(new T.Vector3(drag.gx, 0, drag.gz)), fr = sim.fronts();
      cells.forEach((c, i) => { const p = cellPos(i), d = Math.hypot(v.x - p[0], v.z - p[2]); if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && (!sim.canPlace(best, fr) || busy[best])) best = -1; highlight(best); return best;
    }
    function drop(ok) { const d = drag; drag = null; if (!d) return; d.st.lifted = false; if (ok) return; highlight(-1); const st = d.st; st.back = true; sound('cancel'); tw.to(st, { x: (d.slot - 1) * TRAY_X, y: 0, z: TRAY_Z, tx: 0, tz: 0 }, 0.2, { ease: 'outCubic', onDone: () => { st.back = false; st.sy = 0.95; tw.to(st, { sy: 1 }, 0.12); } }); }
    function highlight(i) { if (hi === i) return; if (hi >= 0 && cells[hi]) cells[hi].mesh.userData.mesh.material = mBase; hi = i; if (i >= 0) cells[i].mesh.userData.mesh.material = mHi; }

    // ---- turning the board
    let rot = null;
    const upright = () => { cells.forEach(c => { [c.ob, c.cur].forEach(o => { if (!o || !o.u) return; const n = o.type === 'chicken' ? 'Anchor' : 'info', k = o.u.get(n); if (k) k.rotation.y = -angle; if (o.type === 'gen') { const g = o.u.get('CountParent'); g.rotation.y = o.spin - angle; } }); }); };
    const setAngle = a => { angle = a; root.rotation.y = a; upright(); };
    function rotStart(x, y) { const g = stage.ground(x, y); const dx = g.x, dz = g.z - MID; if (Math.hypot(dx, dz) < 0.4) return false; rot = { a0: Math.atan2(dx, dz), base: angle, moved: 0 }; return true; }
    function rotMove(x, y) { if (!rot) return; const g = stage.ground(x, y), a = Math.atan2(g.x, g.z - MID); let d = a - rot.a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; rot.a0 = a; rot.base += d; rot.moved += Math.abs(d); setAngle(rot.base); }
    function rotEnd() { if (!rot) return; const o = { a: angle }, to = Math.round(angle / (Math.PI / 3)) * Math.PI / 3; rot = null; if (Math.abs(to - angle) > 0.001) sound('slide', { volume: 0.4 }); tw.to(o, { a: to }, 0.22, { ease: 'outBack', onUpdate: () => setAngle(o.a), onDone: () => setAngle(Math.abs(to % (2 * Math.PI)) < 1e-6 ? 0 : to) }); }
    function cellAt(x, y) { const g = stage.ground(x, y, 0.35), v = root.worldToLocal(new T.Vector3(g.x, 0, g.z)); let b = -1, bd = 0.6; cells.forEach((c, i) => { const p = cellPos(i), h = c.st.chips.length * CHIP * 0.35, d = Math.hypot(v.x - p[0], v.z - h - p[2]); if (d < bd) { bd = d; b = i; } }); return b; }

    // ---- level end
    function winOut() {
      highlight(-1); let t = 0; cells.forEach(c => { if (c.cur) shrinkOut(c.cur.g); if (c.st.chips.length) { shrinkChips(c.st.chips, 0); const p = stage.project(c.g.getWorldPosition(new T.Vector3())); fx.burst({ img: 'vfx_star_01', c: '#ffffff', x: p.x, y: p.y - 14, n: 6, v0: 0.4, v1: 1.3, size: 0.12, life: 0.5, jit: 0.2 }); } if (c.gst) c.gst.chips = []; });
      hideTray(0.25); tw.to(trayG.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.25, { delay: 0.2, ease: 'inBack' });
      cells.forEach(c => { const p = c.g.getWorldPosition(new T.Vector3()), row = (p.z + 3) / 0.4535; const d = 0.55 + Math.max(0, row) * 0.04; tw.to(c.g.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.18, { delay: d, ease: 'inBack', onDone: () => { c.g.visible = false; } }); t = Math.max(t, d + 0.18); }); return t;
    }
    function showCrown() {
      const g = G.prefab('LevelWinCrown'); scene.add(g); crown = { g, spin: g.userData.get('sm_crown') };
      // as recorded: the base grows from a dot while the crown hangs above it, then the crown drops, dips into the base and settles
      const b = g.userData.get('crown_bottom_anchor'), c = g.userData.get('crown_anchor'), y0 = c.position.y, z0 = c.position.z, s0 = c.scale.x, o = { h: 1, s: 0.55, q: 1 }, put = () => { c.position.set(c.position.x, y0 + 1.25 * o.h, z0 + 1.27 * o.h); c.scale.set(s0 * o.s * (2 - o.q), s0 * o.s * o.q, s0 * o.s * (2 - o.q)); }; put();
      b.scale.setScalar(0.2); tw.to(b.scale, { x: 1, y: 1, z: 1 }, 0.3, { ease: 'linear' }); tw.to(o, { s: 1 }, 0.2, { ease: 'outQuad', onUpdate: put });
      at(0.2, () => tw.to(o, { h: -0.16 }, 0.2, { ease: 'inQuad', onUpdate: put, onDone: () => { tw.to(o, { q: 0.86 }, 0.06, { ease: 'outQuad', onUpdate: put, onDone: () => { tw.to(o, { q: 1 }, 0.2, { ease: 'outBack', onUpdate: put }); tw.to(o, { h: 0 }, 0.18, { ease: 'outQuad', onUpdate: put }); } }); } }));
      cells.forEach(c => { c.g.visible = false; }); if (trayG) trayG.visible = false; tray = [null, null, null];
    }
    function useWand(i, done) {
      const w = wand = G.prefab('MagicWandBoosterVisualController'), p = world(i, 0), h = cells[i].st.chips.length * CHIP; scene.add(w); w.position.set(p.x, h * 0.6, p.z - 0.4); w.scale.setScalar(0.1); const a = w.userData.get('anchor'), r0 = a.rotation.z;
      tw.to(w.scale, { x: 1, y: 1, z: 1 }, 0.25, { ease: 'outBack' }); const s = { t: 0 }; tw.to(s, { t: 1 }, 0.5, { delay: 0.25, ease: 'inOutQuad', onUpdate: () => { a.rotation.z = r0 + Math.sin(s.t * Math.PI * 1.5) * 0.7; } }); sound('wand');
      at(0.62, () => { const q = px(i, 0.3 + h); fx.burst({ img: ['magic_wand_use_star_01', 'magic_wand_use_star_02'], x: q.x, y: q.y, n: 16, v0: 0.8, v1: 2.4, g: 1, size: 0.16, sizeV: 0.16, life: 0.7, vr: 6 }); done(); });
      at(0.75, () => tw.to(w.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.2, { ease: 'inBack', onDone: () => { scene.remove(w); if (wand === w) wand = null; } })); return 0.62;
    }
    function removeStacks(gone) { let end = 0; gone.forEach((g, k) => { const d0 = 0.35 + k * 0.05; end = Math.max(end, shrinkChips(cells[g.cell].st.chips, d0)); const st = cells[g.cell].st; at(d0 + 0.05, () => { const p = px(g.cell, 0.5); rays(p, '#ffffff'); sound('collect'); }); at(end, () => { if (cells[g.cell].st === st) st.chips = []; }); }); return end; }

    let idle = 0;
    function step(dt) {
      now += dt; idle += dt; tw.update(dt); for (let i = 0; i < timers.length; i++) if (timers[i].t <= now) { const f = timers[i].f; timers.splice(i--, 1); f(); }
      if (drag) { const s = drag.st, k = 1 - Math.exp(-dt * 34), ox = s.x; s.x += (drag.gx - s.x) * k; s.z += (drag.gz - s.z) * k; s.y += (drag.gy - s.y) * k; s.tz += (Math.max(-0.05, Math.min(0.05, -(s.x - ox) * 0.5)) - s.tz) * 0.2; }
      if (crown) crown.spin.rotation.y += dt * Math.PI / 2;
      cells.forEach((c, i) => { const o = c.ob; if (!o || !o.u) return;
        if (o.type === 'chicken' && !o.asleep) { const b = o.u.get('Body'); const s = 1 + Math.sin(idle * 2.6 + i) * 0.02; b.scale.set(1 / s, s, 1); } else if (o.type === 'chicken') o.u.get('SleepIcons').children.forEach((z, k) => { z.position.y = [0.35, 0.26][k] + Math.sin(idle * 2 + k) * 0.04; });
        if (o.type === 'wood') for (let k = 1; k < 5; k++) { const g = o.u.get('GearParent_' + k); if (g) g.rotation.x = (k & 1 ? 1 : -1) * idle * 0.4; } });
      fx.update(dt);
    }
    return {
      load, clear, step, draw: chipsUpdate, merge, collect, grow, push, place, dealTray, hideTray, pick, lift, move, drop, rotStart, rotMove, rotEnd, cellAt, winOut, showCrown, useWand, removeStacks, openLock, highlight, at, tw,
      isBusy: i => !!busy[i], anyBusy: () => Object.keys(busy).length > 0, dragging: () => !!drag, rotating: () => rot, trayReady: () => tray.every(s => !s || (!s.incoming && !s.back)), cellPx: px, cells: () => cells, tray: () => tray, slotPx: (k, y = 0.6) => stage.project(new T.Vector3((k - 1) * TRAY_X, y, TRAY_Z)), root, trayObj: () => trayG, dropPx: i => { const p = root.localToWorld(new T.Vector3(cellPos(i)[0], 0, cellPos(i)[2])); return stage.project(new T.Vector3(p.x, 0, p.z - 0.5)); }, spotPx: i => { const p = cellPos(i), h = cells[i].st.chips.length * CHIP * 0.35, v = root.localToWorld(new T.Vector3(p[0], 0, p[2] + h)); return stage.project(new T.Vector3(v.x, 0.35, v.z)); }, angle: () => angle, setAngle, world
    };
  }
  W.Board = { create };
})(window.WTH);
