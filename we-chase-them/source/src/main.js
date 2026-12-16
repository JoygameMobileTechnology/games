import '@fontsource/lilita-one';
import './style.css';
import { World } from './world.js'; import { Fx } from './fx.js'; import { GameAudio } from './audio.js'; import { UI } from './ui.js'; import { Game } from './game.js'; import { Input } from './input.js';

const KEY = 'we-chase-them-v1', q = new URLSearchParams(location.search), save = { level: 1, coins: 0, meta: { ram: 0, hp: 0, engine: 0, nitro: 0 } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { save.level = s.level; save.coins = s.coins; Object.assign(save.meta, s.meta); } } catch { /* private mode: play without a save */ }
save.write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
if (q.has('level')) save.level = Math.max(1, +q.get('level') || 1); if (q.has('coins')) save.coins = +q.get('coins') || 0; // ?level=5&coins=500 for testing

document.fonts?.load('40px "Lilita One"');
const app = document.getElementById('app'), world = new World(document.getElementById('gl'), app), audio = new GameAudio(), ui = new UI(document.getElementById('ui'), audio), game = new Game(world, new Fx(world.scene), audio, ui, save);
game.input = new Input(app, { keys: game.keys, nitro: () => game.nitro(), tap: () => { if (game.state === 'menu') game.start(); }, pause: () => ui.togglePause() });
let last = performance.now();
const loop = (t) => { requestAnimationFrame(loop); if (window.__manual) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; world.quality(dt); game.frame(dt); world.render(); };
requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden && ['run', 'bridge'].includes(game.state) && !game.paused) ui.togglePause(); if (document.hidden) audio.ctx?.suspend(); else audio.ctx?.resume(); });
window.__game = game;
