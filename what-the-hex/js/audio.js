// The game's own sounds. Clips are decoded on first use; music runs through two looping players.
(function (W) {
  'use strict';
  const MAP = {
    flip: 'hexa_flip', collect: ['hexa_collect_progress_bar_hit_1', 'hexa_collect_progress_bar_hit_2', 'hexa_collect_progress_bar_hit_3', 'hexa_collect_progress_bar_hit_4', 'hexa_collect_progress_bar_hit_5'], crate1: 'obstacle_crate_1', crate2: 'obstacle_crate_2', crate3: 'obstacle_crate_3', ice: 'obstacle_ice_hit', egg: 'sfx_chicken_collect', wood: 'obstacle_crate_2',
    rocket: 'firework_loop', boom: 'firework_explosion_1', sleep: 'obstacle_chicken_sleep', coinopen: 'obstacle_coin_grid_opening', unlock: 'obstacle_locked_grid_opening', curtain: 'obstacle_locked_grid_opening', well: 'obstacle_chip_generator_generation', gen: 'obstacle_hex_generator_generation', genend: 'obstacle_hex_generator_collect', drop: 'hexa_drop', slide: 'hexa_generation', pickup: 'hexa_pickup', cancel: 'hexa_move_end', wand: 'booster_magic_wand',
    tap: 'ui_click_instant_open', back: 'ui_click_instant_close', open: 'ui_click_slide_open', close: 'ui_click_slide_close', intro: 'level_intro_popup_in', outro: 'level_intro_popup_out', win: 'well_done_screen', coin: 'coin_currency_collect', hexes: 'meta_currency_collect', crown: 'crown_currency_collect', lose: 'out_of_space_screen', resume: 'resume_lost_game', obstacle: 'new_obstacle_intro', area: 'area_complete_screen', hammer1: 'building_hammer_1', hammer2: 'building_hammer_2', reward: 'meta_substep_reward_popup_show', take: 'meta_substep_reward_collect', newarea: 'new_area_creation_empty_space'
  };
  const kit = window.SonarAudio.createAudio({ storageKey: 'whatthehex.muted', volume: 0.7 });
  const loaded = {}, set = { music: 1, sound: 1 }; let quiet = false, armed = false, want = null, wait = false; const tracks = {};
  function warm(id) { if (loaded[id] || !armed || !W.AUDIO || !W.AUDIO[id]) return loaded[id]; loaded[id] = kit.loadSample(id, W.AUDIO[id]); return loaded[id]; }
  function play(name, o = {}) {
    if (quiet || !set.sound || !armed || document.hidden) return; let id = MAP[name] || name;
    if (Array.isArray(id)) id = id[Math.min(id.length - 1, o.step === undefined ? Math.floor(Math.random() * id.length) : o.step)];
    const p = warm(id), go = () => kit.play(id, { pitch: o.pitch || 1, volume: o.volume === undefined ? 0.85 : o.volume, minGapMs: o.gap === undefined ? 24 : o.gap, jitter: 0.03 }); if (p) p.then(go); else if (!W.AUDIO) kit.play(({ tap: 'tap', back: 'tap', open: 'pop', close: 'whoosh' })[name] || 'pop', { volume: 0.4 });
  }
  function sync() { for (const k in tracks) { const t = tracks[k], on = armed && !quiet && set.music && want === k && !document.hidden; if (on && t.paused) { const p = t.play(); if (p) p.catch(() => {}); } else if (!on && !t.paused) t.pause(); } }
  function music(k) { if (want !== k) { want = k; if (k && !tracks[k]) { const a = tracks[k] = new Audio(`audio/music_${k}_loop.m4a`); a.loop = true; a.volume = 0.32; a.preload = 'auto'; } if (k && tracks[k]) tracks[k].currentTime = 0; } sync(); }
  function arm() { if (armed) return; armed = true; kit.unlock(); kit.setMuted(!set.sound); if (!W.AUDIO && !wait) { wait = true; const s = document.createElement('script'); s.src = 'data/audio.js'; s.onload = () => ['flip', 'drop', 'pickup', 'tap'].forEach(n => warm(MAP[n])); document.head.appendChild(s); } sync(); }
  window.addEventListener('pointerdown', arm, true); window.addEventListener('keydown', arm, true); document.addEventListener('visibilitychange', sync);
  W.Sound = { play, music, arm, set(s) { set.music = s.music; set.sound = s.sound; kit.setMuted(!s.sound); sync(); }, quiet(v) { quiet = v; sync(); }, vibrate(on, ms) { if (on && navigator.vibrate && !quiet) try { navigator.vibrate(ms); } catch (e) { /* not allowed */ } }, get playing() { return want; } };
})(window.WTH);
