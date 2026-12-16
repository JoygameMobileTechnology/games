'use strict';
const tabs = ['shop', 'home', 'settings'],
  avatars = Object.keys(files).filter((k) => k.startsWith('AvatarIcon'));
const prices = ['119.99', '479.99', '899.99', '1,809.99', '3,619.99', '6,029.99'].map(
  (x) => 'TRY ' + x,
);
const secondsLeft = () => Math.ceil(Math.max(0, profile.lifeAt - Date.now()) / 1000);
function lifeText() {
  let n = secondsLeft();
  return profile.hearts === 5
    ? tr('Full', 'Dolu')
    : [Math.floor(n / 60), n % 60].map((i) => ('0' + i).slice(-2)).join(':');
}
function btn(id, str, x, y, w, h, fn, color = 'green', size = 23, icon = '') {
  let press = hot(id, x, y, w, h, fn),
    blue = color === 'blue',
    red = color === 'red';
  local(x, y, 1, 1, 0, () => {
    half(
      red ? 'QuitButtonBackground' : blue ? 'PlayButtonPackLevelBackground' : 'PlayButtonBackground',
      0,
      1,
      w - 6,
      h - 7,
    );
    half(
      red ? 'QuitButton' : blue ? 'PopUpButtonBlue' : 'PlayButton',
      0,
      press ? 3 : -2,
      w - 9,
      h - (press ? 16 : 12),
    );
    half('PlayButtonFrame', 0, 0, w, h);
    const off = icon ? h * 0.25 : 0;
    local(0, press ? 3 : -1, 1, 1, 0, () => {
      if (icon) pic(icon, -w * 0.5 + 20 + h * 0.21, 0, h * 0.42, h * 0.4);
      txt(
        str,
        off,
        0,
        size,
        w - 28 - off * 2.55,
        '#fffdf3',
        red ? '#681420' : blue ? '#064380' : '#14580b',
        Math.max(1.6, size * 0.135),
      );
    });
  });
}
function cross(x, y, fn = closePanel, frame = true) {
  const down = hot('close', x, y, 52, 52, fn);
  if (frame) half('CloseButtonFrame', x, y, 53, 53);
  half('CloseButtonBackground', x, y + 1, 41, 41);
  half('CloseButton', x, y + (down ? 2 : -1), 40, 40);
  pic('CloseIcon', x, y + (down ? 2 : -1), 20, 21);
}
function plus(x, y) {
  half('CoinGreenBadge', x, y, 27, 27);
  pic('PlusIcon', x, y, 13, 14);
}
function wallet(x, y, fn) {
  let elapsed = pay ? clock - pay.t : 100,
    credit = pay ? Math.round(pay.amount * clamp((elapsed - 1.32) / 1.78)) : 0;
  let value = stress ? '9,999,999,999' : profile.coins - (pay ? pay.amount - credit : 0),
    s = elapsed > 1.31 && elapsed < 3.15 ? 1 + 0.12 * Math.abs(Math.sin(elapsed * 30)) : 1;
  half('TextInputField', x + 9, y, 101, 33);
  dark(String(value), x + 20, y, String(value).length > 8 ? 13 : 21, 70);
  if (s > 1) glow(x - 37, y, 65, 65, '#ffe663');
  pic('CoinIcon', x - 37, y, 45 * s, 45 * s);
  if (fn) {
    plus(x - 20, y + 18);
    hot('wallet', x, y, 122, 62, fn);
  }
}
function homeHeader() {
  const y = 65 * ratio;
  pic(profile.avatar, 39, 60 * ratio, 55);
  half('ProfileFrameBlue', 39, 60 * ratio, 67, 67);
  hot('profile', 39, 60 * ratio, 76, 79, () =>
    profile.name
      ? openPanel('profile', { avatar: profile.avatar, name: profile.name, scroll: 0 })
      : enterName(),
  );
  half('TextInputField', 152, y, 99, 33);
  pic('MainMenuHeart256', 110, y, 61);
  txt(String(profile.hearts), 110, y, 21, 27, '#fffffa', '#560207', 2.7);
  dark(lifeText(), 165, y + 1, 20, 62);
  if (profile.hearts < 5) plus(129, y + 18);
  hot('lives', 144, y, 121, 67, () => openPanel('lives'));
  wallet(273, y, () => navigate('shop'));
}
function navigate(id) {
  if (id === route) return;
  let from = route;
  page(id);
  tabSlide = { t: clock, from, dir: Math.sign(tabs.indexOf(id) - tabs.indexOf(from)) };
  sound.play('slide');
}
function navigation() {
  let current = tabs.indexOf(route),
    t = tabSlide ? ease((clock - tabSlide.t) / 0.2) : 1,
    prev = tabSlide ? tabs.indexOf(tabSlide.from) : current;
  ctx.drawImage(art.NavigationBarDefault, 14, 0, 5, 282, 0, H - 65, 360, 67);
  let x = 0;
  tabs.forEach((id, i) => {
    let v = mix(+(prev === i), +(current === i), t),
      w = 105 + 45 * v,
      c = x + w / 2;
    if (v > 0) fade(v, () => half('NavigationBarSelected', c, H - 38, w + 13, 88));
    let sz = 47 + 23 * v;
    pic(
      ['ShopIcon', 'HomeIcon', 'SettingsIcon'][i],
      c,
      H - 32 - 28 * v,
      sz,
      sz * (i === 2 ? 1 : 0.87),
    );
    if (v > 0)
      fade(v, () =>
        txt(
          [tr('Shop', 'Mağaza'), tr('Home', 'Ana Sayfa'), tr('Settings', 'Ayarlar')][i],
          c,
          H - 19,
          17,
          w - 12,
        ),
      );
    hot('nav' + i, c, H - 35, w, 84, () => navigate(id));
    x += w;
  });
}
function switches(y, words = false) {
  ['music', 'sound', 'haptic', 'hints'].forEach((key, i) => {
    let x = 75 + i * 70;
    if (words)
      txt(
        [tr('Music', 'Müzik'), tr('Sound', 'Ses'), tr('Haptic', 'Titreşim'), tr('Hints', 'İpucu')][i],
        x,
        y - 46,
        16,
        67,
      );
    let down = hot(key, x, y, 67, 71, () => {
      profile[key] = !profile[key];
      sound.levels();
      commit();
    });
    half('BoosterButtonGreenBackground', x, y + 1, 62, 62);
    half('BoosterButtonGreen', x, y + (down ? 2 : -1), 60, 60);
    half('BoosterButtonFrame', x, y, 67, 68);
    let icon = ['MusicIcon', 'SoundIcon', 'VibrationIcon', 'HintsIcon'][i];
    pic(icon, x, y, 33, (33 * art[icon].height) / art[icon].width);
    if (!profile[key]) pic('RedLine', x, y, 46);
  });
}
function shopGrid(y0) {
  rules.coin_shop.forEach((n, i) => {
    let x = 61 + 119 * (i % 3),
      y = y0 + Math.floor(i / 3) * 154 * ratio;
    half('PlayButtonPackLevelBackground', x, y, 118, 157, 0.26);
    half('PlayButtonFrame', x, y, 122, 158, 0.32);
    half('TextInputField', x, y - 24, 106, 98, 0.16);
    pic(i > 3 ? 'CoinPileBig256' : 'CoinPile256', x, y - 29, 71, 62);
    txt(n.toLocaleString('en-US').replaceAll(',', ' '), x, y + 6, 20, 100);
    btn('pack' + i, prices[i], x, y + 46, 104, 43, () => openPanel('purchase', { i }), 'green', 14);
  });
}
function service(title) {
  openPanel('info', { title });
}
function tabContent(id) {
  if (id === 'home') {
    pic('street', 180, H / 2, Math.max(360, H * 0.45), Math.max(H, 800));
    let text = stress
      ? 'Çiçekçi Şöleni ğ ş ı İ ö ü ç'
      : profile.won >= 3
        ? tr('Replay', 'Tekrar Oyna')
        : tr('Level ', 'Bölüm ') + (profile.won + 1);
    btn(
      'start',
      text,
      180,
      571 * ratio,
      198,
      92,
      () => (profile.won >= 3 ? openPanel('replay') : start(profile.won + 1)),
      'green',
      stress ? 15 : 34,
    );
    return;
  }
  rect(0, 0, 360, H, '#042365');
  fade(0.024, () => {
    for (let u = 0; u < 4; u++)
      for (let v = 0; v < 9; v++) pic('StarPattern', u * 112 + 35, v * 112, 112);
  });
  if (id === 'shop') {
    shopGrid(192 * ratio);
    return;
  }
  half('SettingsPanelBackground', 180, 202 * ratio, 338, 187 * ratio, 0.5);
  switches(186 * ratio, true);
  pic('NavigationBarLine', 180, 228 * ratio, 282, 2);
  txt(tr('Notifications', 'Bildirimler'), 112, 254 * ratio, 18, 175);
  half('NotificationButton', 267, 254 * ratio, 103, 38);
  let on = profile.notifications;
  txt(on ? tr('On', 'Açık') : tr('Off', 'Kapalı'), on ? 242 : 293, 254 * ratio, 15, 44);
  half('SettingsPanelBackground', on ? 291 : 243, 254 * ratio, 51, 33);
  hot('notifications', 268, 254 * ratio, 111, 47, () => openPanel('permission'));
  const save = tr('Save Your Progress', 'İlerlemeyi Kaydet'),
    support = tr('Support', 'Destek');
  btn('save', save, 180, 332 * ratio, 239, 65, () => service(save), 'blue', 18, 'SaveProgressIcon');
  btn(
    'support',
    support,
    180,
    397 * ratio,
    239,
    65,
    () => service(support),
    'green',
    22,
    'SupportIcon',
  );
  btn(
    'language',
    tr('Language', 'Dil'),
    180,
    462 * ratio,
    239,
    65,
    () => openPanel('language', { scroll: 0 }),
    'blue',
    22,
    'LanguageIcon',
  );
  [
    tr('Terms', 'Koşullar'),
    tr('Privacy', 'Gizlilik'),
    tr('Restore Purchases', 'Satın Alımları Geri Yükle'),
  ].forEach((s, i) => {
    let x = [135, 220, 180][i],
      y = (514 + Math.floor(i / 2) * 33) * ratio;
    fade(0.55, () => txt(s, x, y, 16));
    hot('service' + i, x, y, i < 2 ? 80 : 245, 32, () => service(s));
  });
  const lab = profile.full
    ? tr('Test profile • Full Power', 'Test profili • Tam Güç')
    : tr('Prototype options', 'Prototip seçenekleri');
  fade(0.7, () => txt(lab, 180, 615 * ratio, 15, 248));
  hot('prototype', 180, 615 * ratio, 230, 48, () => openPanel('prototype'));
}
function homePaint() {
  let p = tabSlide ? ease((clock - tabSlide.t) / 0.09) : 1;
  if (p < 1) local(-360 * p * tabSlide.dir, 0, 1, 1, 0, () => tabContent(tabSlide.from));
  controls = [];
  local(p < 1 ? 360 * (1 - p) * tabSlide.dir : 0, 0, 1, 1, 0, () => tabContent(route));
  if (route === 'home') homeHeader();
  else {
    rect(0, 0, 360, 94 * ratio, '#004ee8');
    pic('MainHeaderBackgroundBlue', 180, 94 * ratio, 360, 23 * ratio);
    if (route === 'shop') wallet(58, 71 * ratio);
    arched(
      route === 'shop' ? tr('Shop', 'Mağaza') : tr('Settings', 'Ayarlar'),
      route === 'shop' ? 199 : 180,
      69 * ratio,
      192,
      31,
      true,
    );
  }
  navigation();
  if (pay) {
    let a = clock - pay.t;
    fade(Math.min(a * 4, (1.7 - a) * 2), () =>
      txt('+' + pay.amount, 180, 468 * ratio - 45 * a, 36, 150, '#fff678', '#873b09', 4),
    );
    for (let i = 0; i < 20; i++) {
      let v = (a - 0.58 - i * 0.092) / 0.78;
      if (v < 0 || v > 1) continue;
      let x = mix(180, 236, v) + Math.sin(v * Math.PI) * (52 * Math.sin(i * 7.24) - 23),
        y = mix(466, 65, v * v) * ratio - 40 * Math.sin(v * Math.PI);
      glow(x, y, 68, 68, '#ffe148');
      pic('CoinIcon', x, y, 34 * (0.24 + 0.76 * Math.abs(Math.cos(v * 8))), 35);
    }
    controls = [];
  }
}
function loading() {
  pic('splash', 180, H / 2, Math.max(360, H * 0.46), Math.max(783, H));
  glow(180, 170 * ratio, 450, 310, '#ffc963', 0.68);
  pic('sign', 180, 170 * ratio, 276, 138);
  txt(tr('Loading...', 'Yükleniyor...'), 180, 698 * ratio, 25, 240, '#fffffb', '#183876', 4);
  local(99, 698 * ratio, 1, 1, clock * 3, () => pic('loading_2x', 0, 0, 23));
}
function panel(title, top, bottom, onX = closePanel, closeAt) {
  const y = top * ratio,
    end = bottom * ratio,
    h = end - y;
  half('PopUpBackground', 180, y + h * 0.5, 366, h + 24, 0.8);
  half('PopUpHeader', 180, y + 9, 363, 129);
  txt(title, 180, y - 2, 33, 264, '#fffdf2', '#09275c', 4);
  if (closeAt) cross(closeAt[0], closeAt[1] * ratio, onX);
  else cross(324, y - 27, onX);
}
function reward(key, accept) {
  openPanel('rewarded', { key, accept });
}
function finishReward() {
  let p = panels.at(-1);
  if (p?.id !== 'rewarded') return;
  closePanel();
  p.accept();
  sound.play('confirm');
  commit();
}
function enterName() {
  nameField.value = panels.at(-1)?.name ?? profile.name;
  openPanel('name');
  nameField.hidden = false;
  nameField.focus();
}
function saveName() {
  let name = nameField.value.trim();
  if (!name) {
    sound.play('error');
    return;
  }
  closePanel();
  if (topPanel() === 'profile') panels.at(-1).name = name;
  else {
    profile.name = name;
    commit();
    openPanel('profile', { name, avatar: profile.avatar, scroll: 0 });
  }
}
function infoPanel(p) {
  if (p.id === 'purchase') {
    panel(tr('Coin Pack', 'Altın Paketi'), 214, 540);
    pic('CoinPileBig256', 180, 318 * ratio, 114, 99);
    txt(rules.coin_shop[p.i].toLocaleString('en-US') + '   ' + prices[p.i], 180, 391 * ratio, 21, 286);
    txt(tr('Purchases are offline', 'Satın alımlar çevrimdışı'), 180, 427 * ratio, 17, 275);
  } else if (p.id === 'rewarded') {
    const unlock = p.key === 'slot' || p.key === 'unlock';
    panel(
      unlock
        ? p.key === 'slot'
          ? tr('Open slot', 'Yuva aç')
          : tr('Unlock order', 'Sipariş aç')
        : tr('Reward Preview', 'Ödül Önizleme'),
      215,
      504,
      closePanel,
      [323, 188],
    );
    pic('GameplayWatchAdIcon', 180, 308 * ratio, 61);
    const titles = {
      double: tr('Double your coins', 'İki kat altın'),
      life: tr('Get one life', 'Bir can al'),
      rescue: tr('Make room', 'Yer aç'),
      fill: tr('Fill order', 'Siparişi doldur'),
      slot: tr('Open slot', 'Yuva aç'),
      unlock: tr('Unlock order', 'Sipariş aç'),
    };
    txt(unlock ? tr('Watch to unlock', 'Açmak için izle') : titles[p.key], 180, 359 * ratio, 22, 277);
    txt(tr('Local simulation', 'Yerel simülasyon'), 180, 388 * ratio, 16, 274);
    btn('finish', tr('Finish', 'Tamamla'), 180, 450 * ratio, 208, 74, finishReward, 'blue');
    return;
  } else {
    panel(p.title, 250, 540);
    pic('SaveProgressIcon', 180, 336 * ratio, 65, 57);
    txt(
      tr('Progress is saved on this device.', 'İlerleme bu cihazda kaydedilir.'),
      180,
      394 * ratio,
      18,
      301,
    );
    txt(
      tr('Online services are unavailable.', 'Çevrimiçi hizmetler kullanılamıyor.'),
      180,
      426 * ratio,
      17,
      299,
    );
  }
  btn('ok', tr('OK', 'Tamam'), 180, 483 * ratio, 165, 63, closePanel);
}
function lives() {
  panel(tr('More Lives', 'Daha Fazla Can'), 180, 585);
  wallet(63, 74 * ratio, () => openPanel('shopOverlay'));
  half('PopUpBackgroundLt', 180, 301 * ratio, 310, 144);
  glow(180, 280 * ratio, 241, 142);
  pic('Heart', 180, 280 * ratio, 103, 88);
  txt(String(profile.hearts), 180, 279 * ratio, 31, 60);
  txt(lifeText(), 180, 334 * ratio, 23, 142);
  if (profile.hearts === 5) {
    btn('ok', tr('OK', 'Tamam'), 180, 467 * ratio, 200, 80, closePanel);
    return;
  }
  btn(
    'refill',
    tr('Refill  900', 'Doldur  900'),
    180,
    414 * ratio,
    241,
    83,
    () => {
      if (profile.coins < 900) return openPanel('shopOverlay');
      profile.coins -= 900;
      profile.hearts = 5;
      regen();
      closePanel();
      sound.play('unlock');
      commit();
    },
    'green',
    26,
    'CoinIcon',
  );
  btn(
    'life',
    tr('Watch Ad  +1', 'Reklam İzle  +1'),
    180,
    504 * ratio,
    241,
    83,
    () =>
      reward('life', () => {
        profile.hearts = Math.min(5, profile.hearts + 1);
        regen();
        closePanel();
      }),
    'blue',
    23,
    'HeartIcon',
  );
}
function fullPanel(p) {
  if (peek) {
    const radius = p.peekAt == null ? 1 : ease((clock - p.peekAt) / 0.2);
    let g = ctx.createRadialGradient(
      180,
      H * 0.56,
      107 * radius,
      180,
      H * 0.56,
      1 + H * 0.62 * radius,
    );
    g.addColorStop(0, '#00000000');
    g.addColorStop(1, '#000000d9');
    rect(0, 0, 360, H, g);
    txt(tr('Release to return', 'Dönmek için bırak'), 180, 637 * ratio, 23, 318);
    return;
  }
  wallet(68, 57 * ratio, () => openPanel('shopOverlay'));
  cross(332, 57 * ratio, fail, false);
  arched(tr('Tray is full!', 'Tepsi dolu!'), 180, 144 * ratio, 303, 47);
  const g = game,
    n = g.slots,
    a = clock - (p.demoAt ?? p.t),
    jump = clamp((a - 0.56) / 0.41, 0, 3),
    y = 303 * ratio;
  glow(180, 371 * ratio, 243, 150, '#ffc047', 0.7);
  half('ItemBackground', 180, y, 42 + n * 34, 52);
  pic('GameplayItemBox', 180, 372 * ratio, 64, 70);
  for (let j = 0; j < n; j++) {
    let x = 180 + (j - (n - 1) * 0.5) * 34,
      v = clamp(jump - (n - 1 - j));
    pic('TraySlot', x, y, 34);
    if (v < 1)
      sprite(
        items()[g.tray[j]],
        mix(x, 180, v),
        mix(y, 369 * ratio, v) - 24 * Math.sin(v * Math.PI),
        29 * (1 - v * 0.38),
      );
  }
  for (let j = 0; j < Math.floor(jump); j++) {
    const p = items()[g.tray[n - 1 - j]];
    sprite(p, 166 + 14 * j, (349 + 2 * (j % 2)) * ratio, 21, (j - 1) * 0.23);
  }
  pic('GameplayItemBoxFront', 180, 372 * ratio, 64, 70);
  txt(String(g.reserve.length + Math.floor(jump)), 180, 377 * ratio, 20);
  local(121 + 3 * Math.sin(a * 5), 360 * ratio, 1, -1, 0.15 * Math.sin(a * 5), () =>
    pic('ArrowGreen', 0, 0, 47, 38),
  );
  [rescueCount(false), rescueCount(true)].forEach((v, i) => {
    let x = 88 + i * 181;
    half('ButtonTag', x, 525 * ratio, 129, 34);
    txt(
      tr('Clear ' + v + (v === 1 ? ' slot' : ' slots'), v + ' yer aç'),
      x,
      524 * ratio,
      15,
      116,
      '#fffbee',
      '#753312',
    );
    btn(
      'rescue' + i,
      '',
      x,
      575 * ratio,
      175,
      89,
      () => (i ? reward('rescue', () => rescue(true)) : rescue(false)),
      i ? 'blue' : 'green',
    );
    txt(tr('Play On', 'Devam'), x - 29, 575 * ratio, 19, 73);
    pic(i ? 'GameplayWatchAdIcon' : 'CoinIcon', x + (i ? 49 : 17), 575 * ratio, i ? 30 : 21);
    if (!i) txt(String(rescuePrice()), x + 51, 575 * ratio, 20, 43);
  });
  txt(tr('Hold to see the room', 'Odayı görmek için basılı tut'), 180, 637 * ratio, 22, 338);
  hot('peek', 180, 637 * ratio, 345, 48, () => {}, true);
}
function profileDialog(p) {
  panel(tr('Edit Profile', 'Profili Düzenle'), 165, 643);
  half('PopUpBackgroundLt', 180, 262 * ratio, 310, 99);
  pic(p.avatar, 76, 262 * ratio, 65);
  half('ProfileFrameBlue', 76, 262 * ratio, 74, 74);
  half('TextInputField', 216, 262 * ratio, 182, 41);
  dark(stress ? 'Çığ Şöleni ğ ş ı İ ö ü ç' : p.name, 200, 262 * ratio, 19, 132);
  pic('TextEditButton', 286, 262 * ratio, 31);
  pic('TextEditIcon', 286, 262 * ratio, 21, 22);
  hot('edit', 215, 262 * ratio, 193, 53, enterName);
  half('EditProfileAvatarBackground', 180, 424 * ratio, 306, 218 * ratio);
  clip(30, 320 * ratio, 300, 205 * ratio, () =>
    avatars.forEach((a, i) => {
      let x = 86 + (i % 3) * 94,
        y = (366 + Math.floor(i / 3) * 87 - p.scroll) * ratio;
      if (a === p.avatar) rect(x - 40, y - 40, 80, 80, '#97ff21', 20);
      pic(a, x, y, 72);
      if (y > 320 * ratio && y < 525 * ratio) hot(a, x, y, 84, 84, () => (p.avatar = a));
    }),
  );
  btn('save', tr('Save', 'Kaydet'), 180, 582 * ratio, 194, 84, () => {
    profile.name = p.name;
    profile.avatar = p.avatar;
    commit();
    closePanel();
  });
}
function dialog(p) {
  let id = p.id;
  if (id === 'notice') {
    const y = 396 * ratio;
    rect(24, 328 * ratio, 312, 135 * ratio, '#fff', 1);
    txt(tr('Notice', 'Bilgilendirme'), 79, y - 45, 17, 93, '#222', '', 0, 'Nunito');
    dark(
      tr('By tapping “Agree”, you accept the', 'Kabul ederek kullanım koşullarını ve'),
      168,
      y - 17,
      12,
      268,
    );
    dark(
      tr('Terms of Service and Privacy Policy.', 'gizlilik politikasını onaylarsın.'),
      170,
      y + 1,
      12,
      267,
    );
    for (let [x, s] of [
      [111, tr('Terms', 'Koşullar')],
      [192, tr('Privacy', 'Gizlilik')],
    ]) {
      txt(s, x, y + 25, 12, 75, '#207bbb', '', 0, 'Nunito');
      hot(s, x, y + 25, 77, 35, () => service(s));
    }
    txt(tr('AGREE', 'KABUL ET'), 293, 437 * ratio, 13, 72, '#087b72', '', 0, 'Nunito');
    hot('agree', 292, 437 * ratio, 85, 46, () => {
      profile.agreed = true;
      commit();
      start(1, true);
    });
  } else if (id === 'permission') {
    rect(20, 270 * ratio, 320, 212 * ratio, '#f6f5ff', 25);
    dark(
      tr('Allow Mahalle to send you', 'Mahalle bildirim gönderebilsin mi?'),
      180,
      316 * ratio,
      16,
      292,
    );
    dark(tr('notifications?', 'Yalnızca yerel tercih'), 180, 337 * ratio, 16);
    [tr('Allow', 'İzin ver'), tr('Don’t allow', 'İzin verme')].forEach((s, i) => {
      let y = (389 + 47 * i) * ratio;
      rect(39, y - 21, 282, 42, '#dfe6ff', 12);
      dark(s, 180, y, 15);
      hot('allow' + i, 180, y, 282, 45, () => {
        profile.notified = true;
        profile.notifications = !i;
        closePanel();
        commit();
      });
    });
  } else if (id === 'prototype') {
    panel(tr('Prototype', 'Prototip'), 192, 542);
    txt(
      tr('Full Power uses a separate save.', 'Tam Güç ayrı bir kayıt kullanır.'),
      180,
      271 * ratio,
      17,
      290,
    );
    txt(
      tr('All shops and coins unlocked.', 'Tüm dükkânlar ve altınlar açık.'),
      180,
      297 * ratio,
      16,
      286,
    );
    btn(
      'sandbox',
      profile.full ? tr('Campaign', 'Hikâye') : tr('Full Power', 'Tam Güç'),
      180,
      365 * ratio,
      234,
      76,
      swapProfile,
      'green',
      21,
    );
    btn(
      'mute',
      profile.muted ? tr('Unmute', 'Sesi aç') : tr('Mute All', 'Sessiz'),
      180,
      451 * ratio,
      234,
      76,
      sound.mute,
      'blue',
      20,
    );
  } else if (id === 'pause') {
    panel(tr('Paused', 'Duraklatıldı'), 222, 505);
    half('PopUpBackgroundLt', 180, 336 * ratio, 314, 108);
    switches(336 * ratio);
    btn('continue', tr('Continue', 'Devam'), 102, 435 * ratio, 156, 84, closePanel, 'green', 26);
    btn(
      'quit',
      tr('Quit', 'Çık'),
      258,
      435 * ratio,
      156,
      84,
      () => {
        closePanel();
        openPanel('quit');
      },
      'red',
      26,
    );
  } else if (id === 'quit') {
    panel(tr('Quit Level', 'Bölümden Çık'), 195, 537);
    txt(tr('You will lose:', 'Kaybedeceğin'), 180, 265 * ratio, 22);
    half('PopUpBackgroundLt', 180, 350 * ratio, 314, 141);
    glow(180, 350 * ratio, 221, 142);
    pic('Heart', 180, 350 * ratio, 115, 99);
    btn('stay', tr('Stay', 'Kal'), 102, 467 * ratio, 156, 84, closePanel, 'green', 29);
    btn('leave', tr('Quit', 'Çık'), 258, 467 * ratio, 156, 84, fail, 'red', 29);
  } else if (id === 'failed') {
    cross(332, 61 * ratio, () => goHome(), false);
    arched(tr('Level Failed', 'Bölüm Başarısız'), 180, 143 * ratio, 299, 42);
    glow(180, 279 * ratio, 230, 215, '#fb2c21');
    for (let j = 0; j < 17; j++) {
      const u = (clock - p.t + j * 0.153) % 1.8;
      glow(
        180 + Math.sin(j * 71) * (74 + u * 14),
        350 * ratio - u * 91,
        7 + (j % 6),
        8,
        '#ff5e42',
        Math.sin((u * Math.PI) / 1.8) * 0.88,
      );
    }
    pic('BrokenHeartLevelEnd', 180, 278 * ratio, 161, 133);
    txt(tr('You lost a life', 'Bir can kaybettin'), 180, 440 * ratio, 26, 302);
    btn(
      'retry',
      tr('Try Again', 'Tekrar Dene'),
      180,
      560 * ratio,
      214,
      94,
      () => start(game.level, false, true),
      'green',
      31,
    );
  } else if (id === 'trayFull') fullPanel(p);
  else if (id === 'reserve') {
    let rows = Math.ceil(Math.min(14, game.reserve.length) / 7),
      w = 40 * Math.min(7, game.reserve.length) + 26;
    half('CreamTooltipBackground', 348 - w / 2, 211 * ratio + 21 * rows, w, 21 + 42 * rows);
    pic('CreamTooltipTopArrow', 334, 197 * ratio, 20, 17);
    game.reserve.slice(0, 14).forEach((i, j) => {
      let x = 382 - w + (j % 7) * 40,
        y = 232 * ratio + 42 * Math.floor(j / 7);
      if (j === 13 && game.reserve.length > 14) dark('+' + (game.reserve.length - 13), x, y, 14);
      else sprite(items()[i], x, y, 34);
    });
    hot('dismiss', 180, H / 2, 360, H, closePanel);
  } else if (id === 'lives') lives();
  else if (id === 'replay') {
    panel(tr('Little Shops', 'Mahalle'), 177, 583);
    shops.forEach((s, i) => {
      let x = 180,
        y = (289 + 106 * i) * ratio;
      btn(
        'shop' + i,
        tr(['Florist', 'Bakery', 'Ceramics Studio'][i], s.title),
        x,
        y,
        285,
        87,
        () => start(i + 1),
        i === 2 ? 'green' : 'blue',
        23,
        'CheckIcon',
      );
    });
  } else if (id === 'shopOverlay') {
    rect(0, 96 * ratio, 360, 444 * ratio, '#04236a', 20);
    wallet(63, 144 * ratio);
    arched(tr('Shop', 'Mağaza'), 203, 146 * ratio, 113, 31, true);
    cross(329, 139 * ratio);
    shopGrid(278 * ratio);
  } else if (id === 'language') {
    panel(tr('Language', 'Dil'), 117, 693);
    let lang = [
      'Čeština',
      'Dansk',
      'Deutsch',
      'Eesti',
      'English',
      'Español',
      'Filipino',
      'Français',
      'Hrvatski',
      'Italiano',
      'Nederlands',
      'Polski',
      'Português',
      'Türkçe',
    ];
    clip(36, 185 * ratio, 288, 474 * ratio, () =>
      lang.forEach((l, i) => {
        let y = (193 + 58 * i - p.scroll) * ratio,
          code = i === 4 ? 'en' : i === 13 ? 'tr' : null,
          on = code === profile.lang;
        half(on ? 'ListElementBackgroundGreen' : 'ListElementBackground', 180, y, 277, 49);
        fade(code ? 1 : 0.56, () => {
          dark(l, 113, y, 18, 125);
          if (on) pic('CheckIcon', 285, y, 27, 23);
        });
        if (code && y > 185 * ratio && y < 659 * ratio)
          hot(l, 180, y, 275, 50, () => {
            if (!on) openPanel('languageConfirm', { code });
          });
      }),
    );
  } else if (id === 'languageConfirm') {
    panel(tr('Language', 'Dil'), 263, 494, closePanel, [322, 236]);
    txt(p.code === 'tr' ? 'Türkçe' : 'English', 180, 357 * ratio, 28);
    btn('confirm', tr('Confirm', 'Onayla'), 103, 441 * ratio, 148, 68, () => {
      profile.lang = p.code;
      commit();
      dissolve();
      panels = [];
    });
    btn('cancel', tr('Cancel', 'İptal'), 257, 441 * ratio, 148, 68, closePanel, 'red');
  } else if (id === 'name') {
    panel(tr('Enter Name', 'İsim Gir'), 265, 529);
    half('PopUpBackgroundLt', 180, 371 * ratio, 310, 123);
    txt(tr('What is your name?', 'Adın ne?'), 180, 342 * ratio, 20);
    Object.assign(nameField.style, { left: '14%', width: '72%', top: '49%', height: '5.7%' });
    btn('enter', tr('Enter', 'Tamam'), 180, 471 * ratio, 191, 81, saveName);
  } else if (id === 'profile') profileDialog(p);
  else infoPanel(p);
}
