'use strict';
function fresh(full = false) {
  return {
    version: 1,
    visited: full,
    completed: full ? boards.length : 0,
    clearedMask: full ? 255 : 0,
    dew: full ? 999999 : 1000,
    lives: full ? 5 : 3,
    nextLife: 0,
    vibration: true,
    banked: full ? boards.length * 100 : 0,
    awards: 0,
    packs: 0,
    noAds: false,
    unlimitedUntil: 0,
    replayBank: 0,
    avatar: 0,
    frame: 0,
    alias: 'Castle guard',
    claimed: 0,
    sound: true,
    music: true,
    seenHints: [],
    boosters: [0, 0, 0, 0],
  };
}
class Journal {
  constructor(full = false, store) {
    this.key = 'lantern-orchard.v1' + (full ? '.full' : '');
    this.full = full;
    this.store = store;
    this.data = fresh(full);
    try {
      const d = JSON.parse(store ? store.get(this.key) || 'null' : localStorage.getItem(this.key));
      if (d && d.version === 1) {
        for (const k of ['visited', 'sound', 'music', 'vibration', 'noAds'])
          if (typeof d[k] === 'boolean') this.data[k] = d[k];
        if (Number.isInteger(d.dew)) this.data.dew = clamp(d.dew, 0, Number.MAX_SAFE_INTEGER);
        if (Array.isArray(d.seenHints))
          this.data.seenHints = d.seenHints.filter(
            (n, i, a) => boards[n - 1] && Number.isInteger(n) && a.indexOf(n) === i,
          );
        if (!full) for (let i = 1; i <= 128 && d.clearedMask & i; i *= 2) this.data.clearedMask |= i;
        if (!full) {
          const legacy = Math.round(Math.log2(this.data.clearedMask + 1));
          this.data.completed = legacy === 8 ? clamp(d.completed | 0, 8, boards.length) : legacy;
        }
        if (Number.isInteger(d.nextLife)) {
          this.data.lives = clamp(d.lives | 0, 0, 5);
          this.data.nextLife = clamp(d.nextLife, 0, Date.now() + 1800000);
        }
        this.data.replayBank = Number.isSafeInteger(d.replayBank) ? Math.max(0, d.replayBank) : 0;
        this.data.banked = this.wins * 100 + this.data.replayBank;
        this.data.packs = (d.packs | 0) & coinMask;
        this.data.unlimitedUntil = Number.isSafeInteger(d.unlimitedUntil) ? d.unlimitedUntil : 0;
        this.data.awards = clamp(d.awards | 0, 0, this.wins);
        this.data.avatar = clamp(d.avatar | 0, 0, 3);
        this.data.frame = clamp(d.frame | 0, 0, 2);
        if (typeof d.alias === 'string' && d.alias.trim()) this.data.alias = d.alias.trim().slice(0, 18);
        this.data.claimed = clamp(d.claimed | 0, 0, this.data.banked);
        if (Array.isArray(d.boosters))
          for (let i = 0; i < powers.length; i++) this.data.boosters[i] = clamp(d.boosters[i] | 0, 0, 99);
      }
      this.refresh();
    } catch {
      this.warning = true;
    }
  }
  get wins() {
    return this.data.completed;
  }
  get pig() {
    return this.data.banked - this.data.claimed;
  }
  refresh(now = Date.now()) {
    const d = this.data;
    if (d.lives === 5) return;
    if (!d.nextLife) d.nextLife = now + 1800000;
    if (d.nextLife > now) return;
    const count = 1 + Math.floor((now - d.nextLife) / 1800000);
    d.lives = Math.min(5, d.lives + count);
    d.nextLife = d.lives === 5 ? 0 : d.nextLife + count * 1800000;
    this.write();
  }
  get unlimited() {
    return Date.now() < this.data.unlimitedUntil;
  }
  redeem(i) {
    const p = coinPacks[i],
      d = this.data;
    if (!Number.isInteger(i) || !p || this.wins < p.wins || d.packs & p.bit) return false;
    d.packs |= p.bit;
    d.dew += p.coins;
    this.write();
    return true;
  }
  lose() {
    if (this.full || this.unlimited) return;
    this.refresh();
    this.data.lives = Math.max(0, this.data.lives - 1);
    this.refresh();
    this.write();
  }
  get open() {
    return Math.min(boards.length, this.wins + 1);
  }
  write() {
    let s = JSON.stringify(this.data);
    try {
      if (this.store) this.store.set(this.key, s);
      else localStorage.setItem(this.key, s);
      this.warning = false;
    } catch {
      this.warning = true;
    }
  }
  seen(n) {
    if (!this.data.seenHints.includes(n)) {
      this.data.seenHints.push(n);
      this.write();
    }
  }
  get bonus() {
    return (this.wins - this.data.awards) * 350;
  }
  collect(awards = false) {
    const value = awards ? this.bonus : this.pig;
    if (!value) return 0;
    if (awards) this.data.awards = this.wins;
    else this.data.claimed += value;
    this.data.dew += value;
    this.write();
    return value;
  }
  loadTools(court) {
    for (const [i, { key }] of powers.entries())
      if (court[key]) court[key] += Number(this.full) + this.data.boosters[i];
  }
  spendTool(court, i) {
    const left = court[powers[i].key];
    if (left < this.data.boosters[i]) {
      this.data.boosters[i] = left;
      this.write();
    }
  }
  freeLife() {
    this.data.lives = Math.min(5, this.data.lives + 1);
    if (this.data.lives === 5) this.data.nextLife = 0;
    this.write();
  }
  beginRound(n) {
    this.round = n;
  }
  win(n) {
    if (!boards[n - 1]) return 0;
    if (n > this.open) return 0;
    const replay = this.round === n;
    this.round = 0;
    if (n <= this.wins) {
      if (replay && !this.full) {
        const bank = boards[n - 1].replayBank;
        this.data.replayBank += bank;
        this.data.banked += bank;
        this.write();
      }
      return 0;
    }
    this.data.completed = n;
    if (n <= 8) this.data.clearedMask |= 1 << (n - 1);
    const dew = boards[n - 1].firstClearDew;
    this.data.dew += dew;
    this.data.banked += 100;
    // One stored sample is granted on reaching each tool's gate.
    const i = powers.findIndex((p) => p.gate === n + 1);
    if (i >= 0) {
      this.data.boosters[i] = Math.min(99, this.data.boosters[i] + 1);
    }
    if (n === 1) {
      this.data.lives = 5;
      this.data.nextLife = 0;
    }
    if (!this.data.seenHints.includes(n)) this.data.seenHints.push(n);
    this.write();
    return dew;
  }
}
