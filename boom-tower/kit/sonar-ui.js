// Sonar Recreate Kit · Mobile UI Shell, Zero-Overflow Text Fitting, Tab/Modal Transitions & Reward Flight
// Offline classic script — exposes window.SonarUI (zero dependencies, file:// safe).
(function (global) {
  "use strict";

  /** Shrinks font-size (down to minPx) inside a button/label so scrollWidth/Height never overflow its box. */
  function fitText(el, opts) {
    if (!el || !el.clientWidth || !el.clientHeight) return false;
    const o = opts || {};
    const minPx = o.minPx || 9;
    const cs = global.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    if (!el.dataset.skBaseFont) el.dataset.skBaseFont = cs.fontSize;
    let size = parseFloat(el.dataset.skBaseFont) || parseFloat(cs.fontSize) || 14;
    el.style.fontSize = size + "px";
    let guard = 0;
    while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && size > minPx && guard < 18) {
      size = Math.max(minPx, size - 0.75);
      el.style.fontSize = size + "px";
      guard++;
    }
    if (el.scrollWidth > el.clientWidth + 1) {
      el.style.overflow = "hidden";
      el.style.textOverflow = "ellipsis";
    }
    return true;
  }

  /** Fits every visible button, label and [data-qa-text] element inside root (defaults to document). */
  function fitAll(root, opts) {
    const scope = root || global.document;
    if (!scope || !scope.querySelectorAll) return 0;
    const nodes = scope.querySelectorAll("button, label, [data-qa-text], [data-sk-fit]");
    let fitted = 0;
    for (let i = 0; i < nodes.length; i++) {
      if (fitText(nodes[i], opts)) fitted++;
    }
    return fitted;
  }

  /** Format large balances cleanly (supports stress 9,999,999,999 without overflowing pills). */
  function formatCount(n, opts) {
    const num = Number(n) || 0;
    const compact = opts && opts.compact;
    const locale = (opts && opts.locale) || "en-US";
    if (compact) {
      const abs = Math.abs(num);
      if (abs >= 1e9) return (num / 1e9).toFixed(abs >= 1e10 ? 0 : 1).replace(/\.0$/, "") + "B";
      if (abs >= 1e6) return (num / 1e6).toFixed(abs >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
      if (abs >= 1e4) return (num / 1e3).toFixed(abs >= 1e5 ? 0 : 1).replace(/\.0$/, "") + "K";
    }
    try {
      return Math.round(num).toLocaleString(locale);
    } catch {
      return String(Math.round(num));
    }
  }

  /** Animated numeric counter tick-up on a DOM element. */
  function tickNumber(el, from, to, opts) {
    const o = opts || {};
    const duration = o.durationMs ?? 420;
    const fmt = o.format || ((v) => formatCount(v, o));
    if (!el) return Promise.resolve();
    if (duration <= 0 || from === to) {
      el.textContent = fmt(to);
      fitText(el);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const start = performance.now();
      function step(now) {
        const u = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - u, 3);
        el.textContent = fmt(from + (to - from) * eased);
        if (u < 1) global.requestAnimationFrame(step);
        else {
          el.textContent = fmt(to);
          fitText(el);
          resolve();
        }
      }
      global.requestAnimationFrame(step);
    });
  }

  /** Flies N reward tokens from (fromX, fromY) to a target element or (toX, toY) inside stage. */
  function flyReward(stageEl, opts) {
    const o = opts || {};
    if (!stageEl || !global.document) return Promise.resolve();
    let layer = stageEl.querySelector(".sk-fly-layer");
    if (!layer) {
      layer = global.document.createElement("div");
      layer.className = "sk-fly-layer";
      stageEl.appendChild(layer);
    }
    const stageRect = stageEl.getBoundingClientRect();
    let toX = o.toX ?? stageRect.width * 0.78;
    let toY = o.toY ?? 26;
    if (o.targetEl && o.targetEl.getBoundingClientRect) {
      const r = o.targetEl.getBoundingClientRect();
      toX = r.left - stageRect.left + r.width / 2;
      toY = r.top - stageRect.top + r.height / 2;
    }
    const fromX = o.fromX ?? stageRect.width * 0.5;
    const fromY = o.fromY ?? stageRect.height * 0.52;
    const count = Math.min(16, Math.max(1, o.count || 6));
    const durationMs = o.durationMs ?? 480;
    const staggerMs = o.staggerMs ?? 38;
    const promises = [];

    for (let i = 0; i < count; i++) {
      promises.push(
        new Promise((resolve) => {
          const item = global.document.createElement("div");
          item.className = "sk-fly-item";
          if (typeof o.renderItem === "function") {
            o.renderItem(item, i);
          } else {
            item.textContent = o.symbol || "★";
            item.style.cssText = `font:800 18px/1 system-ui;color:${o.color || "#ffd84d"};text-shadow:0 2px 4px rgba(0,0,0,0.45);`;
          }
          layer.appendChild(item);
          const spreadX = (Math.random() - 0.5) * 44;
          const spreadY = (Math.random() - 0.5) * 32;
          const ctrlX = (fromX + toX) * 0.5 + spreadX * 1.4;
          const ctrlY = Math.min(fromY, toY) - 40 - Math.random() * 35;
          const startAt = performance.now() + i * staggerMs;

          function frame(now) {
            if (now < startAt) {
              item.style.opacity = "0";
              global.requestAnimationFrame(frame);
              return;
            }
            const u = Math.min(1, (now - startAt) / durationMs);
            const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
            const inv = 1 - e;
            const x = inv * inv * (fromX + spreadX * 0.3) + 2 * inv * e * ctrlX + e * e * toX;
            const y = inv * inv * (fromY + spreadY * 0.3) + 2 * inv * e * ctrlY + e * e * toY;
            const sc = u < 0.2 ? 0.6 + (u / 0.2) * 0.55 : 1.15 - (u - 0.2) * 0.45;
            item.style.left = x + "px";
            item.style.top = y + "px";
            item.style.opacity = u > 0.88 ? String((1 - u) / 0.12) : "1";
            item.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)})`;
            if (u < 1) global.requestAnimationFrame(frame);
            else {
              item.remove();
              if (o.onEachArrive) o.onEachArrive(i);
              resolve();
            }
          }
          global.requestAnimationFrame(frame);
        }),
      );
    }
    return Promise.all(promises);
  }

  /**
   * Screen & Modal Router with reversible 320ms horizontal tab slides (pinned chrome stays fixed)
   * and instant-settle support for sonarQA.show(screenId, stress).
   */
  function createRouter(opts) {
    const o = opts || {};
    const stage = o.stage || (global.document && global.document.querySelector(".sk-stage"));
    const tabs = Array.isArray(o.tabs) ? o.tabs : [];
    const screens = new Map();
    const modals = new Map();
    const onShow = o.onShow || (() => {});
    const tabMs = o.tabMs ?? 320;
    let current = null;
    let openModal = null;
    let stress = false;
    let timer = 0;

    function registerScreen(id, el) {
      if (el) screens.set(id, el);
    }
    function registerModal(id, backdropEl) {
      if (backdropEl) modals.set(id, backdropEl);
    }

    if (stage && o.autoDiscover !== false) {
      stage.querySelectorAll("[data-screen]").forEach((el) => registerScreen(el.dataset.screen, el));
      stage.querySelectorAll("[data-modal]").forEach((el) => registerModal(el.dataset.modal, el));
    }

    function updateNav(id) {
      if (!stage) return;
      stage.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.nav === id);
      });
    }

    function closeModal(instant) {
      if (!openModal) return;
      const el = modals.get(openModal);
      if (el) {
        if (instant && stage) stage.classList.add("sk-instant");
        el.classList.remove("is-open");
        if (instant && stage) stage.classList.remove("sk-instant");
      }
      openModal = null;
    }

    function showModal(id, opts2) {
      const el = modals.get(id);
      if (!el) return false;
      const instant = !!(opts2 && opts2.instant);
      closeModal(true);
      openModal = id;
      if (instant && stage) stage.classList.add("sk-instant");
      el.classList.add("is-open");
      if (instant && stage) {
        void el.offsetWidth;
        stage.classList.remove("sk-instant");
      }
      fitAll(el);
      return true;
    }

    function go(nextId, opts2) {
      const opt = opts2 || {};
      const instant = !!opt.instant;
      if (modals.has(nextId)) {
        if (opt.underlay && screens.has(opt.underlay)) go(opt.underlay, { instant: true, stress: opt.stress });
        stress = opt.stress !== undefined ? !!opt.stress : stress;
        showModal(nextId, { instant });
        onShow(nextId, { isModal: true, stress, instant });
        if (stage) fitAll(stage);
        return Promise.resolve();
      }

      closeModal(true);
      const nextEl = screens.get(nextId);
      if (!nextEl) return Promise.resolve();
      const prevId = current;
      const prevEl = prevId ? screens.get(prevId) : null;
      stress = opt.stress !== undefined ? !!opt.stress : stress;
      current = nextId;
      updateNav(nextId);

      const prevTab = tabs.indexOf(prevId);
      const nextTab = tabs.indexOf(nextId);
      const shouldSlide = !instant && prevEl && prevEl !== nextEl && prevTab >= 0 && nextTab >= 0;

      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }

      if (!shouldSlide) {
        screens.forEach((el, id) => {
          el.classList.remove("is-sliding");
          el.style.transform = "";
          el.style.opacity = "";
          el.classList.toggle("is-active", id === nextId);
        });
        onShow(nextId, { isModal: false, stress, instant });
        if (stage) fitAll(stage);
        return Promise.resolve();
      }

      const dir = nextTab > prevTab ? 1 : -1;
      screens.forEach((el, id) => {
        if (id !== prevId && id !== nextId) {
          el.classList.remove("is-active", "is-sliding");
          el.style.transform = "";
        }
      });

      nextEl.classList.remove("is-sliding");
      nextEl.classList.add("is-active");
      nextEl.style.transform = `translate3d(${dir * 100}%, 0, 0)`;
      prevEl.classList.remove("is-sliding");
      prevEl.classList.add("is-active");
      prevEl.style.transform = "translate3d(0, 0, 0)";
      void nextEl.offsetWidth;

      prevEl.classList.add("is-sliding");
      nextEl.classList.add("is-sliding");
      prevEl.style.transform = `translate3d(${-dir * 100}%, 0, 0)`;
      nextEl.style.transform = "translate3d(0, 0, 0)";

      onShow(nextId, { isModal: false, stress, instant: false });
      if (stage) fitAll(stage);

      return new Promise((resolve) => {
        timer = setTimeout(() => {
          prevEl.classList.remove("is-active", "is-sliding");
          prevEl.style.transform = "";
          nextEl.classList.remove("is-sliding");
          nextEl.style.transform = "";
          timer = 0;
          resolve();
        }, tabMs + 24);
      });
    }

    return {
      registerScreen,
      registerModal,
      go,
      showModal,
      closeModal,
      get current() { return current; },
      get openModal() { return openModal; },
      get stress() { return stress; },
    };
  }

  /** Applies palette CSS custom properties from spec/art-layout-manifest.json artDirection.palette. */
  function applyPalette(palette, rootEl) {
    if (!palette) return;
    const el = rootEl || (global.document && global.document.documentElement);
    if (!el || !el.style) return;
    if (palette.background) el.style.setProperty("--sk-bg", palette.background);
    if (palette.uiSurface) el.style.setProperty("--sk-surface", palette.uiSurface);
    if (palette.uiAccent) el.style.setProperty("--sk-accent", palette.uiAccent);
    if (palette.textPrimary) el.style.setProperty("--sk-text", palette.textPrimary);
  }

  global.SonarUI = {
    version: "1.0.0",
    fitText,
    fitAll,
    formatCount,
    tickNumber,
    flyReward,
    createRouter,
    applyPalette,
  };
})(typeof window !== "undefined" ? window : globalThis);
