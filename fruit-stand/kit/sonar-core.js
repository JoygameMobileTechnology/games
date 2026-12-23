// Sonar Recreate Kit · Core Runtime (fixed-dt clock, input, save/sandbox, tween, particles, canvas, sonarQA)
// Offline classic script — exposes window.SonarCore (zero dependencies, file:// safe).
(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  const ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    outBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    outElastic: (t) => {
      if (t <= 0 || t >= 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    },
    outBounce: (t) => {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
  };

  function createRng(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      range: (lo, hi) => lo + (hi - lo) * next(),
      int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
    };
  }

  /** Fixed-timestep simulation loop with rAF + synchronous fast-forward for sonarQA. */
  function createClock(opts) {
    const fixedDt = (opts && opts.dt) || 1 / 60;
    const maxFrameDt = (opts && opts.maxFrameDt) || 0.05;
    const onStep = (opts && opts.onStep) || (() => {});
    const onRender = (opts && opts.onRender) || (() => {});
    let rafId = 0;
    let lastTs = 0;
    let acc = 0;
    let paused = false;
    let running = false;
    let simTime = 0;
    let frames = 0;
    let hitstop = 0;

    function stepOnce(dt) {
      if (hitstop > 0) {
        hitstop = Math.max(0, hitstop - dt);
        return;
      }
      simTime += dt;
      onStep(dt, simTime);
    }

    function tick(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const elapsed = clamp((ts - lastTs) / 1000, 0, maxFrameDt);
      lastTs = ts;
      if (!paused) {
        acc += elapsed;
        let guard = 0;
        while (acc >= fixedDt && guard < 8) {
          stepOnce(fixedDt);
          acc -= fixedDt;
          guard++;
        }
      }
      const alpha = clamp(acc / fixedDt, 0, 1);
      onRender(alpha, simTime);
      frames++;
      if (global.sonarQA) global.sonarQA.frames = frames;
      rafId = global.requestAnimationFrame(tick);
    }

    return {
      start() {
        if (running) return;
        running = true;
        lastTs = 0;
        rafId = global.requestAnimationFrame(tick);
      },
      stop() {
        running = false;
        if (rafId) global.cancelAnimationFrame(rafId);
        rafId = 0;
      },
      setPaused(v) {
        paused = !!v;
        if (!paused) lastTs = 0;
      },
      isPaused: () => paused,
      freeze(sec) {
        hitstop = Math.max(hitstop, sec || 0);
      },
      /** Advance the exact same simulation deterministically without waiting wall time. */
      fastForward(seconds, shouldStop) {
        const steps = Math.max(1, Math.round(seconds / fixedDt));
        let done = 0;
        for (let i = 0; i < steps; i++) {
          stepOnce(fixedDt);
          done++;
          if (shouldStop && shouldStop(done * fixedDt, simTime)) break;
        }
        onRender(1, simTime);
        return done * fixedDt;
      },
      resetTime() {
        simTime = 0;
        acc = 0;
        hitstop = 0;
      },
      get time() {
        return simTime;
      },
      get frames() {
        return frames;
      },
      get dt() {
        return fixedDt;
      },
    };
  }

  /** Lightweight tween manager driven by simulation dt. */
  function createTweens() {
    const active = [];
    return {
      to(target, props, duration, opts) {
        const o = opts || {};
        const easeFn = typeof o.ease === "function" ? o.ease : ease[o.ease || "outCubic"] || ease.outCubic;
        const from = {};
        const keys = Object.keys(props);
        for (const k of keys) from[k] = Number(target[k]) || 0;
        const tw = {
          target,
          from,
          to: props,
          keys,
          duration: Math.max(0.001, duration),
          delay: o.delay || 0,
          t: 0,
          easeFn,
          onUpdate: o.onUpdate,
          onDone: o.onDone,
          cancelled: false,
        };
        active.push(tw);
        return { cancel() { tw.cancelled = true; } };
      },
      update(dt) {
        for (let i = active.length - 1; i >= 0; i--) {
          const tw = active[i];
          if (tw.cancelled) {
            active.splice(i, 1);
            continue;
          }
          if (tw.delay > 0) {
            tw.delay -= dt;
            continue;
          }
          tw.t += dt;
          const u = clamp(tw.t / tw.duration, 0, 1);
          const e = tw.easeFn(u);
          for (const k of tw.keys) tw.target[k] = lerp(tw.from[k], tw.to[k], e);
          if (tw.onUpdate) tw.onUpdate(u, e);
          if (u >= 1) {
            active.splice(i, 1);
            if (tw.onDone) tw.onDone();
          }
        }
      },
      clear() {
        active.length = 0;
      },
      get count() {
        return active.length;
      },
    };
  }

  /** Screen shake with trauma falloff. */
  function createShake() {
    let trauma = 0;
    let x = 0;
    let y = 0;
    let phase = 0;
    return {
      add(amount) {
        trauma = clamp(trauma + (amount || 0.35), 0, 1);
      },
      update(dt, maxPx) {
        const amp = (maxPx || 8) * trauma * trauma;
        phase += dt * 52;
        x = Math.sin(phase * 1.7) * amp;
        y = Math.cos(phase * 2.3) * amp;
        trauma = Math.max(0, trauma - dt * 2.8);
        return { x, y };
      },
      get x() { return x; },
      get y() { return y; },
      reset() { trauma = 0; x = 0; y = 0; },
    };
  }

  /** Reusable 2D particle & floating text pool (zero GC churn in dense scenes). */
  function createParticles(maxCount) {
    const cap = maxCount || 320;
    const list = [];
    const texts = [];
    return {
      burst(x, y, opts) {
        const o = opts || {};
        const count = o.count || 12;
        const speedMin = o.speedMin ?? 40;
        const speedMax = o.speedMax ?? 160;
        const colors = Array.isArray(o.colors) ? o.colors : [o.color || "#ffe066"];
        const life = o.life || 0.45;
        const size = o.size || 4;
        const gravity = o.gravity ?? 260;
        const shape = o.shape || "circle";
        for (let i = 0; i < count; i++) {
          if (list.length >= cap) list.shift();
          const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread ?? 0.9) : Math.random() * Math.PI * 2;
          const sp = speedMin + Math.random() * (speedMax - speedMin);
          list.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: size * (0.65 + Math.random() * 0.7),
            life,
            maxLife: life,
            gravity,
            drag: o.drag ?? 0.94,
            color: colors[i % colors.length],
            shape,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 10,
          });
        }
      },
      ring(x, y, opts) {
        const o = opts || {};
        if (list.length >= cap) list.shift();
        list.push({
          x,
          y,
          vx: 0,
          vy: 0,
          r0: o.r0 || 6,
          r1: o.r1 || 46,
          life: o.life || 0.32,
          maxLife: o.life || 0.32,
          color: o.color || "#ffffff",
          lineWidth: o.lineWidth || 3,
          shape: "ring",
        });
      },
      popup(x, y, text, opts) {
        const o = opts || {};
        if (texts.length > 48) texts.shift();
        texts.push({
          x,
          y,
          vy: o.vy ?? -54,
          text: String(text),
          color: o.color || "#fff7d6",
          stroke: o.stroke || "rgba(0,0,0,0.65)",
          font: o.font || "700 15px system-ui, sans-serif",
          life: o.life || 0.7,
          maxLife: o.life || 0.7,
        });
      },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life -= dt;
          if (p.life <= 0) {
            list.splice(i, 1);
            continue;
          }
          if (p.shape !== "ring") {
            p.vy += p.gravity * dt;
            const d = Math.pow(p.drag, dt * 60);
            p.vx *= d;
            p.vy *= d;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vrot * dt;
          }
        }
        for (let i = texts.length - 1; i >= 0; i--) {
          const t = texts[i];
          t.life -= dt;
          if (t.life <= 0) {
            texts.splice(i, 1);
            continue;
          }
          t.y += t.vy * dt;
          t.vy *= Math.pow(0.95, dt * 60);
        }
      },
      draw(ctx) {
        ctx.save();
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const u = 1 - p.life / p.maxLife;
          ctx.globalAlpha = clamp(1 - u, 0, 1);
          if (p.shape === "ring") {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.lineWidth * (1 - u * 0.6);
            ctx.beginPath();
            ctx.arc(p.x, p.y, lerp(p.r0, p.r1, ease.outCubic(u)), 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === "rect") {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
            ctx.restore();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(0.5, p.size * (1 - u * 0.55)), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (let i = 0; i < texts.length; i++) {
          const t = texts[i];
          const u = 1 - t.life / t.maxLife;
          ctx.globalAlpha = u < 0.7 ? 1 : clamp((1 - u) / 0.3, 0, 1);
          ctx.font = t.font;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.lineWidth = 3;
          ctx.strokeStyle = t.stroke;
          ctx.strokeText(t.text, t.x, t.y);
          ctx.fillStyle = t.color;
          ctx.fillText(t.text, t.x, t.y);
        }
        ctx.restore();
      },
      clear() {
        list.length = 0;
        texts.length = 0;
      },
    };
  }

  /** DPR-aware Canvas2D stage fitted cleanly to logical game coordinates. */
  function createCanvas(canvas, logicalW, logicalH, opts) {
    const ctx = canvas.getContext("2d", (opts && opts.context) || undefined);
    const maxDpr = (opts && opts.maxDpr) || 2;
    let width = logicalW || 360;
    let height = logicalH || 740;
    let dpr = 1;

    function resize(w, h) {
      const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: global.innerWidth, height: global.innerHeight };
      width = w || Math.max(1, Math.round(rect.width)) || logicalW || 360;
      height = h || Math.max(1, Math.round(rect.height)) || logicalH || 740;
      dpr = Math.min(global.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height, dpr };
    }

    return {
      canvas,
      ctx,
      resize,
      get width() { return width; },
      get height() { return height; },
      get dpr() { return dpr; },
      clear(color) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, width, height);
        } else {
          ctx.clearRect(0, 0, width, height);
        }
      },
    };
  }

  /** Normalized pointer & touch input mapped to an element's logical coordinates. */
  function bindInput(el, handlers, opts) {
    const o = opts || {};
    const logical = () => {
      const rect = el.getBoundingClientRect();
      const w = o.logicalWidth || rect.width || 360;
      const h = o.logicalHeight || rect.height || 740;
      return { rect, w, h };
    };
    let activeId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let startAt = 0;
    let moved = false;

    function toPoint(clientX, clientY) {
      const { rect, w, h } = logical();
      const x = rect.width ? ((clientX - rect.left) / rect.width) * w : clientX;
      const y = rect.height ? ((clientY - rect.top) / rect.height) * h : clientY;
      return { x: clamp(x, 0, w), y: clamp(y, 0, h) };
    }

    function onDown(e) {
      if (activeId !== null) return;
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      activeId = e.pointerId ?? (e.touches ? pt.identifier : 1);
      const p = toPoint(pt.clientX, pt.clientY);
      startX = lastX = p.x;
      startY = lastY = p.y;
      startAt = performance.now();
      moved = false;
      if (handlers.onDown) handlers.onDown({ x: p.x, y: p.y, event: e });
    }

    function onMove(e) {
      if (activeId === null) return;
      const pt = e.touches ? Array.from(e.touches).find((t) => t.identifier === activeId) || e.touches[0] : e;
      if (!pt) return;
      if (e.pointerId !== undefined && e.pointerId !== activeId) return;
      const p = toPoint(pt.clientX, pt.clientY);
      const dx = p.x - lastX;
      const dy = p.y - lastY;
      const totalDx = p.x - startX;
      const totalDy = p.y - startY;
      if (Math.hypot(totalDx, totalDy) > (o.dragThreshold ?? 6)) moved = true;
      lastX = p.x;
      lastY = p.y;
      if (handlers.onMove) handlers.onMove({ x: p.x, y: p.y, dx, dy, totalDx, totalDy, moved, event: e });
    }

    function onUp(e) {
      if (activeId === null) return;
      if (e.pointerId !== undefined && e.pointerId !== activeId) return;
      const pt = e.changedTouches ? e.changedTouches[0] : e;
      const p = pt ? toPoint(pt.clientX, pt.clientY) : { x: lastX, y: lastY };
      const totalDx = p.x - startX;
      const totalDy = p.y - startY;
      const ms = performance.now() - startAt;
      const wasTap = !moved && ms < 450;
      activeId = null;
      if (handlers.onUp) handlers.onUp({ x: p.x, y: p.y, totalDx, totalDy, ms, isTap: wasTap, event: e });
      if (wasTap && handlers.onTap) handlers.onTap({ x: p.x, y: p.y, event: e });
    }

    el.addEventListener("pointerdown", onDown);
    global.addEventListener("pointermove", onMove);
    global.addEventListener("pointerup", onUp);
    global.addEventListener("pointercancel", onUp);
    return {
      destroy() {
        el.removeEventListener("pointerdown", onDown);
        global.removeEventListener("pointermove", onMove);
        global.removeEventListener("pointerup", onUp);
        global.removeEventListener("pointercancel", onUp);
      },
      isDown: () => activeId !== null,
    };
  }

  /** Atomic campaign + isolated Full Power sandbox persistence with once-only reward guard. */
  function createSave(namespace, createDefaultState, createSandboxState) {
    const qaPrefix = new URLSearchParams(global.location ? global.location.search : "").get("sonarQA") === "1" ? "qa." : "";
    const prefix = `${namespace}.${qaPrefix}`;
    const memory = Object.create(null);
    let mode = "campaign";

    function storageGet(key) {
      try {
        const raw = global.localStorage && global.localStorage.getItem(prefix + key);
        if (raw != null) return raw;
      } catch {}
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    }

    function storageSet(key, val) {
      memory[key] = val;
      try {
        if (global.localStorage) global.localStorage.setItem(prefix + key, val);
      } catch {}
    }

    function storageDel(key) {
      delete memory[key];
      try {
        if (global.localStorage) global.localStorage.removeItem(prefix + key);
      } catch {}
    }

    function clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function load(which) {
      const m = which || mode;
      const raw = storageGet(m);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") return parsed;
        } catch {}
      }
      const base = m === "sandbox" && createSandboxState ? createSandboxState() : createDefaultState();
      if (!base.__claimed) base.__claimed = {};
      return clone(base);
    }

    let state = load("campaign");

    function persist() {
      storageSet(mode, JSON.stringify(state));
    }

    return {
      get mode() { return mode; },
      get state() { return state; },
      save() {
        persist();
        return state;
      },
      reload() {
        state = load(mode);
        return state;
      },
      reset(which) {
        const m = which || mode;
        storageDel(m);
        const fresh = m === "sandbox" && createSandboxState ? createSandboxState() : createDefaultState();
        if (!fresh.__claimed) fresh.__claimed = {};
        if (m === mode) state = clone(fresh);
        storageSet(m, JSON.stringify(fresh));
        return clone(fresh);
      },
      setMode(nextMode) {
        if (nextMode !== "campaign" && nextMode !== "sandbox") throw new Error("Mode must be campaign or sandbox");
        if (mode === nextMode) return state;
        persist();
        mode = nextMode;
        state = load(mode);
        persist();
        return state;
      },
      /** Atomic once-only reward grant (prevents duplicate or lost rewards across pause/reload). */
      claimOnce(claimKey, applyFn) {
        if (!state.__claimed) state.__claimed = {};
        if (state.__claimed[claimKey]) return false;
        state.__claimed[claimKey] = true;
        applyFn(state);
        persist();
        return true;
      },
      snapshot(which) {
        return JSON.stringify(load(which || mode));
      },
    };
  }

  /** Standard window.sonarQA contract wiring (play, dense, show, frames). */
  function installQA(impl) {
    const qa = {
      frames: 0,
      async play(mode) {
        if (typeof impl.play === "function") return await impl.play(mode);
        const fn = impl[mode];
        if (typeof fn !== "function") throw new Error("Unsupported sonarQA mode: " + mode);
        return await fn();
      },
      async dense() {
        if (typeof impl.dense === "function") return await impl.dense();
      },
      async show(screenId, stress) {
        if (typeof impl.show === "function") return await impl.show(screenId, !!stress);
      },
    };
    global.sonarQA = qa;
    return qa;
  }

  global.SonarCore = {
    version: "1.0.0",
    clamp,
    lerp,
    invLerp,
    dist,
    ease,
    createRng,
    createClock,
    createTweens,
    createShake,
    createParticles,
    createCanvas,
    bindInput,
    createSave,
    installQA,
  };
})(typeof window !== "undefined" ? window : globalThis);
