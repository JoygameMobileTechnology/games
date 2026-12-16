import { C, META, metaCost } from './config.js';
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const COIN = '<i class="coin"></i>', RAR = ['common', 'rare', 'epic'];

export class UI {
  constructor(root, audio) {
    this.root = root; this.audio = audio;
    root.innerHTML = `<div class="vig"></div><div class="floats"></div>
      <div class="hud"><div class="top"><button class="pause ui-block" aria-label="Pause">II</button><div class="mid"><b class="lvl"></b><div class="bar prog"><i></i><span></span></div><div class="bar xp"><i></i></div></div><div class="purse">${COIN}<b></b></div></div>
      <div class="combo"></div><button class="nitro ui-block" aria-label="Nitro"><span>NITRO</span></button></div>
      <div class="php"><i></i></div><div class="power"></div><div class="ehp"></div><div class="banner"></div><div class="hint"></div><div class="panel"></div>`;
    const q = (s) => root.querySelector(s);
    Object.assign(this, { hud: q('.hud'), panel: q('.panel'), floats: q('.floats'), vig: q('.vig'), php: q('.php'), pw: q('.power'), ehp: q('.ehp'), bn: q('.banner'), hn: q('.hint'), lvl: q('.lvl'), prog: q('.prog'), xp: q('.xp i'), purse: q('.purse'), cb: q('.combo'), nb: q('.nitro'), pb: q('.pause') });
    this.nb.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.nitro(); });
    this.pb.addEventListener('click', () => this.togglePause()); this.bars = new Map();
  }
  replay(e, cls) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  open(html, cls) { this.panel.className = 'panel on ' + cls; this.panel.innerHTML = html; }
  close() { this.panel.className = 'panel'; this.panel.innerHTML = ''; }
  menu(g) {
    this.game = g; this.hud.classList.remove('on'); this.bridge(false); this.hn.textContent = ''; const s = g.save;
    this.open(`<div class="purse big ui-block">${COIN}<b>${s.coins}</b></div><h1><span>WE CHASE</span><span>THEM!</span></h1><p class="sub">LEVEL ${s.level}${s.level % 5 === 0 ? ' · BOSS' : ''}</p><div class="tap">TAP TO CHASE</div>
      <div class="ups ui-block">${META.map((m) => { const n = s.meta[m.id], c = metaCost(n); return `<button class="up${s.coins < c ? ' off' : ''}" data-id="${m.id}"><em>${m.icon}</em><b>${m.name}</b><small>Lv ${n + 1} · ${m.text()}</small><span>${COIN}${c}</span></button>`; }).join('')}</div>`, 'menu');
    this.panel.querySelectorAll('.up').forEach((b) => b.addEventListener('click', () => g.buy(b.dataset.id)));
  }
  run(g) { this.close(); this.hud.classList.add('on'); this.lvl.textContent = 'LEVEL ' + g.save.level; this.game = g; }
  togglePause() {
    const g = this.game; if (!['run', 'bridge'].includes(g.state)) return; g.paused = !g.paused; if (!g.paused) return this.close();
    this.open(`<div class="card-title">PAUSED</div><div class="btns ui-block"><button class="btn go">RESUME</button><button class="btn mute">${this.audio.enabled ? 'SOUND ON' : 'SOUND OFF'}</button><button class="btn quit">QUIT</button></div>`, 'dim');
    const q = (s) => this.panel.querySelector(s); q('.go').onclick = () => this.togglePause(); q('.mute').onclick = (e) => { this.audio.setEnabled(!this.audio.enabled); e.target.textContent = this.audio.enabled ? 'SOUND ON' : 'SOUND OFF'; }; q('.quit').onclick = () => { g.paused = false; g.clearBridge(); g.menu(); };
  }
  cards(list, owned, cb) {
    this.open(`<div class="card-title">LEVEL UP!</div><p class="sub">Pick a card</p><div class="cards ui-block">${list.map((c, i) => `<button class="card ${RAR[c.rar]}" style="--i:${i}"><h3>${RAR[c.rar]}</h3><em>${c.icon}</em><b>${c.name}</b><small>${c.text}</small><span>${(owned[c.id] || 0) + 1}/${c.max}</span></button>`).join('')}</div>`, 'dim');
    const t = performance.now(); let done = false; this.panel.querySelectorAll('.card').forEach((b, i) => b.addEventListener('click', () => { if (done || performance.now() - t < 350) return; done = true; b.classList.add('picked'); setTimeout(() => { this.close(); cb(list[i]); }, 180); }));
  }
  end(r, next) {
    this.hud.classList.remove('on'); this.bridge(false);
    this.open(`<div class="card-title ${r.win ? '' : 'bad'}">${r.win ? 'ROAD CLEARED!' : 'WRECKED!'}</div><p class="sub">Level ${r.level}</p><div class="sheet"><div><span>Cars wrecked</span><b>${r.kills}/${r.total}</b></div><div><span>Coins</span><b>${r.base}</b></div>${r.win ? `<div><span>Roadblock rows</span><b>${r.rows}/${C.bridge.rows} · ×${r.mult.toFixed(1)}</b></div>` : ''}<div class="sum">${COIN}<b>+${r.got}</b></div></div><div class="btns ui-block"><button class="btn go">${r.win ? 'NEXT' : 'TRY AGAIN'}</button></div>`, 'dim');
    this.panel.querySelector('.go').onclick = next;
  }
  float(p, s, cls) { if (!p.ok || this.mute) return; const e = el('f ' + (cls || ''), s); e.style.left = p.x + 'px'; e.style.top = Math.max(90, p.y) + 'px'; e.style.setProperty('--r', (Math.random() * 40 - 20) + 'px'); this.floats.append(e); e.onanimationend = () => e.remove(); if (this.floats.children.length > 26) this.floats.firstChild.remove(); }
  banner(s, cls) { this.bn.textContent = s; this.bn.className = 'banner ' + cls; this.replay(this.bn, 'show'); }
  hint(s) { this.hn.textContent = s || ''; if (s) this.replay(this.hn, 'show'); }
  combo(n) { this.cb.textContent = 'COMBO ×' + n; this.replay(this.cb, 'show'); }
  hurt() { this.replay(this.vig, 'hit'); }
  coinPop() { this.replay(this.purse, 'pop'); }
  nitroReady() { this.replay(this.nb, 'pop'); }
  bridge(on) { this.pw.classList.toggle('on', on); this.nb.style.display = on ? 'none' : ''; }
  frame(g) {
    const p = g.p, live = ['run', 'bridge', 'cards'].includes(g.state), w = g.world; this.php.style.display = live && g.state !== 'bridge' ? '' : 'none';
    if (live) {
      const a = w.project(p.x, 0, p.z - 2.5), k = Math.max(0, p.hp / g.s.maxHp); this.php.style.transform = `translate(${a.x}px,${a.y}px) translate(-50%,0)`; this.php.firstChild.style.width = k * 100 + '%'; this.php.firstChild.style.background = k > 0.5 ? '#3fdc2c' : k > 0.25 ? '#ffb52a' : '#ff3a26';
      this.prog.firstChild.style.width = g.kills / g.total * 100 + '%'; this.prog.lastChild.textContent = g.state === 'bridge' ? 'ROADBLOCK' : `${g.kills} / ${g.total} WRECKED`; this.xp.style.width = Math.min(100, g.xp / (2 + g.lv * 2) * 100) + '%'; this.purse.lastChild.textContent = Math.round(g.coinsRun);
      this.nb.style.setProperty('--p', (p.nt > 0 ? p.nt / g.s.nitroTime : p.nitro / 100) * 360 + 'deg'); this.nb.classList.toggle('ready', p.nitro >= 100); this.nb.classList.toggle('active', p.nt > 0);
      if (g.state === 'bridge') { const b = w.project(p.x, 2.6, p.z); this.pw.textContent = Math.max(0, g.bridge.power); this.pw.style.transform = `translate(${b.x}px,${b.y}px) translate(-50%,-50%)`; }
    }
    const seen = new Set(); if (g.state === 'run' || g.state === 'cards') for (const e of g.enemies) { if (e.hp >= e.max && !e.boss) continue; seen.add(e); let b = this.bars.get(e); if (!b) { b = el(e.boss ? 'eb boss' : 'eb', '<i></i>'); this.ehp.append(b); this.bars.set(e, b); } b.firstChild.style.width = Math.max(0, e.hp / e.max) * 100 + '%'; if (!e.boss) { const a = w.project(e.x, 2.3, e.z); b.style.display = a.ok && e.z > p.z - 4 ? '' : 'none'; b.style.transform = `translate(${a.x}px,${a.y}px) translate(-50%,-50%)`; } }
    for (const [e, b] of this.bars) if (!seen.has(e)) { b.remove(); this.bars.delete(e); }
  }
}
