'use strict';
const localPages = ['settings', 'profile', 'customize', 'atlas', 'piggy', 'refill'];
function lifeClock() {
  if (book.unlimited) return Math.ceil((book.data.unlimitedUntil - Date.now()) / 60000) + ' min';
  const t = Math.max(0, Math.ceil((book.data.nextLife - Date.now()) / 1000));
  return book.data.lives === 5 ? 'MAX' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}
let atlasPage = 0;
const slateInk = '#534459';
function homeResources() {
  press(
    'Profile',
    37,
    52,
    54,
    55,
    () => setScene('profile', 220),
    (v) => {
      sprite(framesArt[book.data.frame], 0, 0, 54, 55);
      insetIcon(v);
      fit(portraits[book.data.avatar], 1, -1, 47);
    },
  );
  for (const isLife of [true, false]) {
    const icon = isLife ? 'heart' : 'coin',
      value = isLife ? lifeClock() : stress ? '9,999,999,999' : String(walletAmount());
    press(
      isLife ? 'Lives' : 'Coin shop',
      isLife ? 123 : 238,
      52,
      108,
      48,
      () => (isLife ? setScene('refill', 220) : changeTab(0)),
      (v) => {
        sprite('sugar', 6, 0, 98, 36);
        insetIcon(v);
        fit(icon, -34, 0, isLife ? 41 : 35);
        if (isLife) text(book.unlimited ? '∞' : book.data.lives, -34, -1, 17, cream, 16, 3);
        sprite('stock', -21, 10, 18, 20);
        text('+', -21, 10, 13, cream, 11, 1.4);
        text(value, 16, -1, value.length > 8 ? 15 : 18, slateInk, 65);
      },
    );
  }
  circle('Settings', 322, 52, 'gear', () => setScene('settings', 220), 49);
}
function sideButtons() {
  press(
    'Piggy bank',
    317,
    166,
    66,
    78,
    () => setScene('piggy', 235),
    (v) => {
      sprite('bankFrame', 0, -4, 65, 68);
      sprite('sugar', 0, 23, 67, 30);
      insetIcon(v);
      fit('pig', 0, -9, 56, reduced ? 0 : sin(clock * 0.003) * 0.035);
      fit('coin', -17, 23, 15);
      text(book.pig, 7, 22, 14, slateInk, 34);
    },
  );
}
let payout = null;
function walletAmount() {
  if (!payout || payout.book !== book || reduced) return book.data.dew;
  const fraction = ease((clock - payout.at - 340) / 480);
  return book.data.dew - Math.round(payout.coins * (1 - fraction));
}
function flyingGold() {
  if (!payout || payout.book !== book || reduced) return;
  const age = clock - payout.at;
  if (age > 840) return;
  for (let i = 0; i < 7; i++) {
    const t = (age - i * 48) / 480;
    if (t < 0 || t > 1) continue;
    const x = lerp(payout.x, 204, t) + (28 - 9 * i) * sin(pi * t);
    const y = lerp(payout.y, 52, t * t) - 63 * sin(pi * t);
    fit('coin', x, y, 21 + 6 * sin(pi * t), t * 4);
  }
}
function shopPage() {
  backdrop('hall');
  const bob = reduced ? 0 : sin(clock * 0.003) * 2;
  fit('champion', 180, 165 + bob, 167, bob * 0.018);
  for (const side of [-1, 1]) {
    sprite('treasure', 180 + side * 116, 151, 156, 102);
    sprite('treasure', 180 + side * 65, 183, 104, 66);
  }
  panel('garnet', 180, 437, width + 36, 516, 130, 20);
  panel('scarlet', 180, 236, 336, 90, 130, 24);
  fit('buckler', 59, 234, 62);
  text('No Ads', 136, 234, 23, cream, 97, 3.7);
  press(
    'No Ads',
    261,
    236,
    128,
    48,
    () => {
      if (book.data.noAds) return say('No Ads is active');
      toast = null;
      book.data.noAds = true;
      book.write();
      sound.play('reward');
      vibrate(20);
    },
    (v) =>
      keycap(book.data.noAds ? 'slate' : 'lime', 135, 57, v, () =>
        text(book.data.noAds ? 'Active' : 'Free', 0, -3, 19, cream, 101, 3),
      ),
  );
  coinPacks.forEach((p, i) => {
    const x = 69 + (i % 3) * 111,
      y = 367 + Math.floor(i / 3) * 172;
    panel('parchment', x, y, 110, 171, 130, 18);
    const pile = ['mint0', 'mint2', 'mint5', 'coffer', 'cauldron', 'wagon'][i];
    const width = [65, 78, 90, 97, 88, 97][i];
    dot(x, y - 14, width * 0.36, '#803b13', 0.12, 0.18);
    fit(pile, x, y - 35, width);
    text(p.coins.toLocaleString('en-US'), x, y + 12, 20, sienna, 94);
    const claimed = !!(book.data.packs & p.bit);
    const ready = book.wins >= p.wins;
    press(
      'Claim ' + p.name,
      x,
      y + 51,
      100,
      45,
      () => {
        if (claimed) return say('Already collected');
        if (!ready) return say('Clear ' + p.wins + ' levels to collect');
        if (!book.redeem(i)) return;
        toast = null;
        payout = { book, coins: p.coins, at: clock, x, y };
        sound.play('reward');
        vibrate(28);
      },
      (v) =>
        keycap(claimed ? 'slate' : ready ? 'lime' : 'pool', 94, 48, v, () =>
          text(claimed ? 'Claimed' : ready ? 'Collect' : p.wins + ' wins', 0, -2, 16, cream, 74, 3),
        ),
    );
  });
}
function atlas() {
  for (let i = 0; i < 25; i++) {
    const l = 25 * atlasPage + i + 1,
      x = 76 + (i % 5) * 52,
      y = 248 + Math.floor(i / 5) * 50;
    press(
      'Level ' + l,
      x,
      y,
      49,
      49,
      () => {
        select(l);
        if (l <= book.open) {
          page = previousPage = 1;
          changedAt = -999;
          back();
        }
      },
      (v) => {
        sprite(l === selected ? 'selected' : l <= book.open ? 'active' : 'steel', 0, 0, 47, 47);
        insetIcon(v);
        text(l, 0, -2, 16, cream, 34, 3);
      },
    );
  }
  for (const dir of [-1, 1]) {
    const next = atlasPage + dir;
    if (next < 0 || next >= 6) continue;
    press(
      dir < 0 ? 'Previous levels' : 'Next levels',
      180 + dir * 95,
      523,
      65,
      55,
      () => {
        atlasPage = next;
        sound.play('slide');
      },
      (v) => {
        sprite('medal', 0, 0, 51, 54);
        insetIcon(v);
        text(dir < 0 ? '‹' : '›', 0, -4, 32);
      },
    );
  }
  text(25 * atlasPage + 1 + ' – ' + (25 * atlasPage + 25), 180, 523, 18, sienna);
}
const titles = {
  restock: 'Extra power',
  settings: 'Settings',
  pause: 'Paused',
  confirm: 'Leave level?',
  out: 'Out of shots',
  failed: 'Level failed',
  profile: 'Profile',
  customize: 'Edit profile',
  refill: 'Refill lives',
  atlas: 'Choose level',
  piggy: 'Piggy bank',
};
function sheetContents(id) {
  const d = book.data;

  text(titles[id], 180, 174, 28, cream, 216, 4);
  if (localPages.includes(id) || id === 'restock') circle('Close', 308, 166, 'close', back, 44);
  if (id === 'restock') {
    const { icon, name, price } = powers.find((p) => p.key === discard);
    keeper(icon, 180, 277, 105);
    text(name + '  +1', 180, 354, 23, sienna);
    text('Balance   ' + d.dew, 180, 391, 16, ink);
    button('Buy extra', 452, restock, d.dew >= price ? 'primary' : 'disabled', 'coin', 'Buy for ' + price);
    button('Cancel', 528, back, 'secondary');
  } else if (id === 'customize') {
    profileGallery();
  } else if (id === 'profile') {
    press(
      'Change avatar',
      180,
      281,
      111,
      111,
      () => editProfile('avatar'),
      (v) => {
        sprite(framesArt[d.frame], 0, 0, 108, 108);
        insetIcon(v);
        fit(portraits[d.avatar], 0, -4, 95);
      },
    );
    circle('Change frame', 252, 305, 'shield', () => editProfile('frame'));
    text('Tap your portrait to customize', 180, 355, 14, ink, 240);
    press(
      'Edit name',
      180,
      399,
      244,
      48,
      () => editProfile('alias'),
      (v) => {
        panel('ribbon', 0, 0, 240, 44, 72, 18);
        insetIcon(v);
        text(d.alias, -23, -1, 18, gold, 151);
        text('Edit', 77, -1, 14, mint, 42);
      },
    );
    text(book.wins + ' of ' + boards.length + ' cleared', 180, 446, 18, ink);
    button(
      'Choose level',
      525,
      () => {
        atlasPage = Math.floor((selected - 1) / 25);
        setScene('atlas', 200);
      },
      'primary',
      'map',
    );
  } else if (id === 'atlas') {
    atlas();
  } else if (id === 'refill') {
    keeper('heart', 180, 269, 88);
    if (book.unlimited) {
      text('∞', 180, 267, 32);
      text('Unlimited lives • ' + lifeClock(), 180, 350, 19, ink);
      button('Done', 462, back);
      return;
    }
    text(d.lives + ' / 5', 180, 270, 21, cream, 76, 4);
    text(d.lives === 5 ? 'Lives are full' : 'Next life in ' + lifeClock(), 180, 343, 19, ink);
    if (d.lives === 5) button('Done', 462, back);
    else button('Free life', 462, refillLives, 'primary', 'heart', '+1 Free');
  } else if (id === 'piggy') {
    keeper('pig', 180, 284, 126);
    text('First clear +100 • Replay +25', 180, 363, 15, ink, 242);
    button('Collect', 419, claim, book.pig ? 'primary' : 'disabled', 'coin', 'Collect ' + book.pig);
    button(
      'Collect star bonus',
      500,
      () => claim(true),
      book.bonus ? 'secondary' : 'disabled',
      'star',
      'Bonus ' + book.bonus,
    );
  }
}
// Keep the balance outside the choice. The corner control always backs out.
function choiceBalance(offer, spent) {
  const d = book.data;
  const balance = stress ? '9,999,999,999' : (d.dew + spent).toLocaleString('en-US');
  const w = offer && stress ? 186 : 129;
  panel('parchment', 180, 49, w, 44, 130, 14);
  fit(offer ? 'coin' : 'heart', 198 - w / 2, 48, 43);
  if (!offer) text(d.lives, 198 - w / 2, 47, 19, cream, 23, 3);
  text(offer ? balance : lifeClock(), 196, 48, 19, ink, w - 54);
}
function choiceContents(id, p, opacity) {
  const offer = id === 'out',
    failed = id === 'failed';
  // A successful purchase is already journaled while the shots fly to the reserve.
  const bought = swap?.type === 'refill';
  const cost = rules.cost[sim.offers - Number(bought)] ?? 0;
  const short = !bought && cost > book.data.dew;
  const title = stress
    ? offer
      ? 'Atışların tükendi'
      : failed
        ? 'Bölüm geçilemedi'
        : 'Bölümden çıkılsın mı?'
    : titles[id];
  group(0, 0, opacity, 1, () => {
    choiceBalance(offer, bought ? cost : 0);
    text(title, 180, 173, stress ? 21 : 26, cream, 202, 4);
    const lift = reduced ? 0 : 16 * (1 - ease(p));
    if (offer) {
      keeper('refillSeed', 180, 257 + lift, 61);
      text('+' + rules.extra, 180, 258 + lift, 26, cream, 55, 4);
      text('Hold here to see the board', 180, 342, 14, ink, 224);
      const pulse = short && toast && !reduced ? sin(pi * clamp((clock - toast.at) / 175)) : 0;
      text(
        short
          ? 'Need ' + (cost - book.data.dew) + ' more coins'
          : 'Add ' + rules.extra + ' shots to keep playing',
        180,
        309,
        17 + pulse * 3,
        ink,
        233,
      );
    } else {
      const warning = book.unlimited
        ? 'Unlimited lives active'
        : book.full
          ? failed
            ? 'Full Power'
            : 'Discard this attempt?'
          : failed
            ? 'You lost one life'
            : 'You’ll lose one life';
      text(warning, 180, 245, 19, ink, 231);
      const lost = !book.full && !book.unlimited;
      keeper(lost ? 'broken' : book.unlimited ? 'heart' : failed ? 'downed' : 'retry', 180, 298 + lift, 84);
      if (lost) text('−1', 180, 298 + lift, 30, cream, 50, 4);
    }
  });
  const name = offer ? 'Refill' : failed ? 'Retry' : discard;
  const action = offer ? buy : failed ? () => transition(() => start(selected)) : leaveAttempt;
  press(name, 180, 410, 191, 68, action, (v) =>
    keycap(offer && short ? 'slate' : offer || failed ? 'lime' : 'rose', 195, 72, v, () => {
      group(0, 0, opacity, 1, () => {
        if (offer && cost) {
          fit('coin', -40, -4, 36);
          text(cost.toLocaleString('en-US'), 20, -4, 27, cream, 83, 4);
        } else {
          const label = offer
            ? 'Free refill'
            : failed
              ? book.data.lives
                ? 'Try again'
                : 'Refill lives'
              : discard;
          text(label, 0, -4, 24, cream, 153, 4);
        }
      });
    }),
  );
}
function sheet(id, p) {
  if (['confirm', 'out', 'failed'].includes(id)) {
    panel('garnet', 180, 318, 318, 310, 130, 31);
    panel('scarlet', 180, 176, 240, 74, 130, 27);
    panel('parchment', 180, 288, 270, 145, 130, 23);
    const replacing = id === 'failed' && sim.end === 'out' && p < 1;
    // Fade the two messages in sequence so amounts never print over one another.
    const leaving = replacing && p < 0.5;
    const opacity = replacing ? ease(Math.abs(2 * p - 1)) : 1;
    choiceContents(leaving ? 'out' : id, leaving ? 1 : replacing ? 2 * p - 1 : p, opacity);
    if (leaving) buttons = [];
    const closeName = { confirm: 'Cancel', out: 'Decline', failed: 'Home' }[id];
    circle(closeName, 316, 173, 'close', back, 46);
    return;
  }
  if (id === 'settings' || id === 'pause') {
    const paused = id === 'pause';
    const title = paused ? 'Level ' + sim.level : 'Settings';
    panel('garnet', 180, 380, 312, 290, 130, 31);
    panel('scarlet', 180, 243, 221, 69, 130, 27);
    text(stress ? 'Güneşli Şövalyenin Gücü' : title, 180, 241, 25, cream, 183, 4);
    circle(paused ? 'Resume' : 'Close', 312, 246, 'close', back, 45);
    ['music', 'sound', 'vibration'].forEach((key, i) => {
      const x = 96 + 84 * i;
      switches(key, x, 334);
      text(['Music', 'Sound', 'Vibrate'][i], x, 381, 15, cream, 79, 3);
    });
    if (paused) button('Quit', 464, () => confirmLeave('Leave'), 'ember', '', 'Quit', 173);
    else
      button('Change mode', 464, switchMode, 'primary', 'bolt', book.full ? 'Campaign' : 'Full Power', 205);
    return;
  }
  panel('garnet', 180, 370, 309, 443, 130, 28);
  panel('parchment', 180, 388, 280, 371, 130, 21);
  panel('scarlet', 180, 176, 247, 74, 130, 27);
  sheetContents(id);
}
function modal() {
  const id = screenId,
    slide = id === 'confirm' || (id === 'pause' && backward),
    replacing = id === 'failed' && sim.end === 'out',
    p = clamp(elapsed / (slide ? 210 : replacing ? 240 : id === 'failed' ? 280 : id === 'out' ? 265 : 230));
  const q =
    swap?.type === 'off' || swap?.type === 'refill' ? clamp((clock - swap.at) / Math.min(230, swap.ms)) : 0;
  if (peek && id === 'out' && clock - peek.at > 160) {
    panel('ribbon', 180, 103, 250, 34, 72, 14);
    text('Release to return • ' + sim.goals + ' left', 180, 101, 15, cream, 220);
    buttons = [];
    return;
  }
  const entering = !slide && !replacing;
  shade(0.68 * (entering ? ease(p) : 1) * (1 - q));
  group(
    180,
    369,
    (entering ? ease(p) : 1) * (1 - q),
    (!entering || reduced ? 1 : 0.72 + 0.28 * spring(p)) * (1 - 0.15 * q),
    () => {
      ctx.translate(-180, -369);
      if (slide && p < 1 && !reduced) {
        const dir = backward ? -1 : 1,
          t = 0.5 - 0.5 * cos(pi * p);
        group(-dir * t * 360, 0, 1, 1, () => sheet(backward ? 'confirm' : 'pause', 1));
        buttons = [];
        group(dir * (1 - t) * 360, 0, 1, 1, () => sheet(id, p));
      } else sheet(id, p);
    },
  );
  if (swap?.type === 'refill')
    for (let i = 0; i < rules.extra; i++) {
      let t = clamp((clock - swap.at - i * 98) / 628);
      if (t === 0 || t === 1) continue;
      fit('refillSeed', lerp(180, 64, t) + (i - 2) * 27 * sin(pi * t), lerp(275, 572, t * t), 18, 5 * t);
    }
}
const fireworkTints = [mint, gold, '#ff8974', cream];
function fireworks() {
  if (reduced) return;
  ctx.save();
  const baseAlpha = ctx.globalAlpha;
  for (const side of [-1, 1]) {
    const u = ((elapsed + 140 + (side + 1) * 146) % 1410) / 1410;
    const alpha = (1 - u) * (1 - u);
    if (alpha <= 0.004) continue;
    const ox = 180 + side * 117,
      oy = 183 + side * 18;
    const radScale = ease(u * 1.5);
    const drop = 76 * u * u;
    for (let i = 0; i < 26; i++) {
      const a = (2 * pi * i) / 26,
        r = (76 + (i % 4) * 9) * radScale,
        tint = fireworkTints[i & 3];
      const x = ox + r * cos(a),
        y = oy + r * sin(a) + drop;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = tint;
      ctx.globalAlpha = baseAlpha * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, pi * 2);
      ctx.fill();
      ctx.globalAlpha = baseAlpha * alpha * 0.66;
      ctx.beginPath();
      ctx.ellipse(-6, 0, 7, 1.4, 0, 0, pi * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = baseAlpha * alpha * 0.85;
      ctx.drawImage(glowSprite(tint), -13, -13, 26, 26);
      ctx.restore();
    }
  }
  ctx.restore();
}
function salute() {
  const p = reduced ? 1 : ease((elapsed - 160) / 520),
    cycle = reduced ? 0 : sin((elapsed - 520) * 0.005);
  group(180, 510, p, 1.28 * (0.92 + 0.08 * p), () => {
    group(
      0,
      0,
      1,
      1,
      () => {
        fit('champion', 0, -106, 215);
        group(
          -65,
          -108,
          1,
          1,
          () => {
            fit('sword', 0, -34, 108);
            light(0, -85, 18, cream, 0.43 + 0.42 * cycle);
          },
          -0.38 + 0.33 * cycle,
        );
        fit('buckler', 63, -96 + cycle * 5, 80, 0.17 - 0.13 * cycle);
      },
      cycle * 0.043,
      1 + 0.024 * cycle,
    );
  });
}
let goldFaceGrad = null,
  resultRimGrad = null,
  resultBlueGrad = null;
function victoryTitle(title) {
  if (!goldFaceGrad) {
    goldFaceGrad = ctx.createLinearGradient(0, -17, 0, 17);
    goldFaceGrad.addColorStop(0, '#ffffbc');
    goldFaceGrad.addColorStop(0.48, '#ffdf39');
    goldFaceGrad.addColorStop(1, '#ff9b0b');
  }
  text(title, 0, 4, 42, '#bb5516', 309, 13, '#fff4cb');
  text(title, 0, 4, 42, '#bb5516', 309, 7, '#88330e');
  text(title, 0, 0, 42, goldFaceGrad, 309, 6, '#88330e');
}

function resultRewards(time) {
  if (book.full) {
    text('Full Power', 180, 180, 22, gold, 205, 4);
    return;
  }
  const rewards = earned
    ? [['coin', earned], ['pig', 100], ['star', 350]]
    : [['pig', sim.board.replayBank]];
  if (sim.gift) rewards.push([sim.gift.icon, 1]);
  const gap = rewards.length > 3 ? 74 : 88;
  rewards.forEach(([icon, amount], i) => {
    const x = 180 + (i - (rewards.length - 1) / 2) * gap;
    const t = reduced ? 1 : clamp((time - 200 - 90 * i) / 290);
    group(x, 180, ease(t), spring(t), () => {
      light(0, 0, 40, '#ffe691', .24);
      fit(icon, 0, 0, 44);
      text('+' + amount, 0, 30, 21, cream, gap - 7, 4);
    });
  });
}

function resultMeter(time) {
  const { next, n, total } = resultProgress(book.wins, earned);
  const old = n - Number(!!earned);
  const t = clamp((time - 620) / 740);
  const ratio = lerp(old, n, .5 - .5 * cos(t * pi)) / total;
  const done = n === total && t === 1;
  const pop = earned && done && !reduced ? sin(pi * clamp((time - 1360) / 355)) : 0;
  const label = next ? next.name + (done ? ' unlocked!' : '') : 'Levels cleared';
  resultFrame();
  text(label, 148, 485, 19, cream, 200, 3, '#162269');
  resultTrack(ratio, (t === 1 ? n : old) + ' / ' + total);
  resultIcon(next?.icon || 'map', time, done, pop);
}

function resultFrame() {
  ctx.save();
  if (!resultRimGrad) {
    resultRimGrad = ctx.createLinearGradient(0, 453, 0, 560);
    resultRimGrad.addColorStop(0, '#fff49c');
    resultRimGrad.addColorStop(0.25, '#ffc72e');
    resultRimGrad.addColorStop(0.72, '#fba521');
    resultRimGrad.addColorStop(1, '#c4610b');
    resultBlueGrad = ctx.createLinearGradient(0, 453, 0, 545);
    resultBlueGrad.addColorStop(0, '#4266d4');
    resultBlueGrad.addColorStop(1, '#202f85');
  }
  ctx.fillStyle = resultRimGrad;
  ctx.strokeStyle = '#793612';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(21, 452, 318, 109, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = resultBlueGrad;
  ctx.strokeStyle = '#182464';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(29, 460, 302, 90, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function resultTrack(ratio, counter) {
  panel('ribbon', 146, 521, 205, 36, 72, 15);
  // Clip a full-width fill so its bevel stays round even on the first frame.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(51, 509, 190, 23, 10);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(51, 509, 190 * ratio, 23);
  ctx.clip();
  sprite('primary', 146, 520, 208, 35);
  ctx.restore();
  text(counter, 146, 520, 17, cream, 118, 3);
}

function resultIcon(icon, time, done, pop) {
  group(285, 505, 1, 1 + .12 * pop, () => {
    sprite('medal', 0, 0, 66, 69);
    if (icon === 'bar') {
      const slide = reduced ? 0 : 4 * sin(time / 345);
      fit('bar', slide, -2, 44);
      text('◀   ▶', slide, -3, 9, gold, 33, 1);
    } else fit(icon, 0, -3, 46);
    if (done) text('✓', 20, 17, 30, '#91ff41', 32, 5, '#0c652f');
    else fit('lock', 20, 17, 25);
  });
}

function results() {
  victoryHall();
  fireworks();
  const final = selected === boards.length;
  const time = reduced ? 1800 : elapsed;
  const remaining = 1 - clamp((time - 765) / 900);
  wallet(book.data.dew - Math.round(remaining * earned));
  group(180, 110, ease(time / 310), .87 + .13 * spring(time / 485), () => {
    victoryTitle(final ? 'Castle complete!' : 'Well done!');
  });
  resultRewards(time);
  salute();
  const entry = ease((time - 240) / 340);
  group(0, 14 * (1 - entry), entry, 1, () => resultMeter(time));
  group(0, 0, ease((time - 1515) / 185), 1, () => {
    const primary = final ? 'Home' : 'Continue';
    press(primary, 180, 614, 184, 76, () => transition(final ? home : () => start(selected + 1)), (v) =>
      keycap('lime', 190, 85, v, () => text(primary, 0, -4, 25, cream, 155, 4, '#084915')),
    );
    circle(final ? 'Replay' : 'Home', 316, 48, final ? 'retry' : 'home',
      () => transition(final ? () => start(boards.length) : home), 50);
  });
}

// Lessons are independent of gameplay time. Reopening one freezes the live court.
function lessonPanel() {
  const l = sim.level;
  const [title, icon, line1, line2] =
    [
      [],
      [
        'First flight',
        'cannon',
        'Drag toward the boxes. Let go to fire.',
        'Aim again as the barrel settles.',
      ],
      ['Bank shots', 'brassBank', 'Aim at the wall to reach the sides.', 'Follow the dots past the bounce.'],
      ['Chain hits', 'redGem', 'Break the middle 10 with two shots.', 'Fire through the gap to break crowns.'],
      ['Moving barrier', 'bar', 'Time shots through the moving gap.', 'Each volley spends one of your 35.'],
      ['Turbo', 'shower', 'Tap Turbo, then aim and release.', 'Fire freely for three seconds.'],
      ['Cross traffic', 'bar', 'Watch the two sliding guards.', 'Bank behind one as it rises.'],
      ['Treasure chest', 'chest', 'Hit once to lift the lid.', 'Hit all four gems to clear it.'],
      ['Drill', 'drill', 'Tap Drill, then choose a column.', 'Hold to compare HP. Release to clear.'],
    ][l] ||
    (l === 12
      ? ['Glove', 'glove', 'Tap Glove, then pick a row.', 'Sweep every box on that row.']
      : l === 17
        ? ['TNT', 'powder', 'Choose the center of a blast.', 'Clear a three by three area.']
        : [sim.board.name, ...sim.board.lesson]);
  panel('garnet', 180, 332, 310, 316, 130, 27);
  panel('scarlet', 180, 180, 265, 70, 130, 25);
  text(title, 180, 177, 24, cream, 222, 4);
  panel('parchment', 180, 297, 273, 159, 130, 22);
  const a = reduced ? 0 : sin(elapsed * 0.003);
  const land = reduced || review ? 1 : ease((elapsed - 170) / 480);
  if (!review && discoveries.some((d) => d.gate === l)) {
    const x = lerp(287, 180, land),
      y = lerp(500, 264, land);
    light(x, y, 60, gold, 0.8 * sin(pi * land));
    if (l === 4) sprite('bar', x + a * 63 * land, y, 82 + 23 * land, 22);
    else fit(icon, x, y, 48 + 28 * land, 0.22 * sin(pi * land) + 0.085 * a);
    if (land < 1) text('✓', x - 35, y, 20, cream, 25, 3);
  } else if (l === 6) {
    fit('aqua', 180, 264, 58);
    text('5', 180, 260, 22, cream, 26, 3);
    for (let sign of [-1, 1]) sprite('bar', 180 + sign * 53, 265 + sign * 14 * a, 61, 15, pi / 2);
  } else if (l === 4) sprite('bar', 180 + a * 63, 264, 105, 22);
  else fit(icon, 180, 264, 76, 0.085 * a);
  // Leave the flight path clear until the icon has passed the instructions.
  ctx.save();
  if (!review && !reduced && discoveries.some((d) => d.gate === l)) ctx.globalAlpha *= ease((elapsed - 460) / 135);
  text(line1, 180, 322, 15, ink, 248);
  text(line2, 180, 346, 15, ink, 248);
  const idx = powers.findIndex((p) => p.gate === l);
  if (idx >= 0) {
    const id = powers[idx].key;
    const count = sim[id];
    const free = count - book.data.boosters[idx];
    text(
      free + (review ? ' free left' : ' free per try') + ' • ' + (count - free) + ' saved',
      180,
      394,
      14,
      gold,
      272,
    );
  } else text('Tap ? to review', 180, 394, 14, gold, 250);
  ctx.restore();
  button('Got it', 446, closeLesson, 'primary', '', review ? 'Back to game' : 'Got it', 202);
}
const portraits = ['dragon', 'champion', 'keep', 'cannon'],
  framesArt = ['active', 'well', 'steel'];
const nameField = document.querySelector('#alias');
let draft;
function beginProfile() {
  const { avatar, frame, alias } = book.data;
  draft = { avatar, frame };
  nameField.value = alias;
  nameField.hidden = true;
}
function editProfile(field) {
  setScene('customize', 210);
  if (field === 'alias') {
    nameField.hidden = false;
    nameField.focus({ preventScroll: true });
    nameField.select();
  }
}
function commitProfile() {
  const name = nameField.value.trim();
  if (!name) return say('Enter a name first', true);
  Object.assign(book.data, draft, { alias: name });
  book.write();
  sound.play('confirm');
  setScene('profile', 180);
}
nameField.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.isComposing && clock >= lock) commitProfile();
};
function profileGallery() {
  nameField.hidden = elapsed < 160 && document.activeElement !== nameField;
  sprite(framesArt[draft.frame], 98, 252, 74, 74);
  fit(portraits[draft.avatar], 98, 250, 64);
  text('Up to 18 characters', 222, 287, 13, sienna, 161);
  for (const [key, list, y] of [
    ['avatar', portraits, 350],
    ['frame', framesArt, 442],
  ]) {
    text(key === 'avatar' ? 'Portrait' : 'Frame', 180, y - 41, 16, ink);
    list.forEach((asset, i) => {
      const x = 180 + (i - (list.length - 1) / 2) * 62;
      const on = i === draft[key];
      press(
        key + ' ' + (i + 1),
        x,
        y,
        58,
        58,
        () => {
          draft[key] = i;
          sound.play('confirm');
        },
        (v) => {
          sprite(on ? 'selected' : 'disabled', 0, 0, 57, 57);
          insetIcon(v);
          fit(asset, 0, -2, 44);
          if (on) {
            fit('stock', 20, 18, 21);
            text('✓', 20, 18, 14, cream, 15, 2);
          }
        },
      );
    });
  }
  button('Save profile', 526, commitProfile);
}
